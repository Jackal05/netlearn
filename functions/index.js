/**
 * functions/index.js — Cloud Functions para NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  ① onUserCreated      Auth trigger — crea el doc Firestore al registrarse
 *  ② onUserDeleted      Auth trigger — limpia Firestore al borrar la cuenta
 *  ③ validatePlanUpgrade  Callable  — sube el plan a "pro" de forma segura
 *  ④ syncStreak           Callable  — calcula y valida la racha en el servidor
 *  ⑭ checkExpiredSubscriptions  Scheduled (daily) — baja a Free usuarios expirados y envía avisos
 *  ⑯ sendDailyReminders         Scheduled (daily 20:00 UTC) — recordatorios de racha por email
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { auth } = require('firebase-functions/v1');  // auth triggers solo en v1
const admin = require('firebase-admin');
require('dotenv').config();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const nodemailer = require('nodemailer');
const { Logtail } = require('@logtail/node');

admin.initializeApp();
const db = admin.firestore();

// Orígenes permitidos para todas las funciones callable (CORS)
const ALLOWED_ORIGINS = [
  'https://netlearn.net',
  'https://netlearn-net-f0a15.web.app',
  'http://localhost:5500',
  'http://127.0.0.1:5500'
];

// ═════════════════════════════════════════════════════════════════════════════
//  LOGGER — Better Stack (Logtail)
//  Si el token no está configurado, cae silenciosamente a console.
// ═════════════════════════════════════════════════════════════════════════════
let logger;
if (process.env.BETTER_STACK_TOKEN) {
  try {
    logger = new Logtail(process.env.BETTER_STACK_TOKEN);
  } catch (e) {
    logger = console;
  }
} else {
  // Sin token configurado, usar console explícitamente: un Logtail sin token
  // puede construirse sin error y descartar los logs silenciosamente.
  logger = console;
}

// ═════════════════════════════════════════════════════════════════════════════
//  ESQUEMA POR DEFECTO (igual que en firebase-service.js)
// ═════════════════════════════════════════════════════════════════════════════

const SCHEMA_VERSION = 1;

function defaultData(name, email) {
  return {
    user: {
      name: name || null,
      email: email || null,
      joinedDate: Date.now(),
      lastLogin: Date.now(),
      hasTakenPlacementTest: false,
      plan: 'free',
      nameChanges: 0,  // Contador de cambios de nombre (1 gratis, luego 1000 nodos c/u)
      emailNotifications: true
    },
    stats: {
      points: 0,
      nodes: 500,
      streak: 0,
      lives: 5,
      nextLifeRegen: null,
      lastLoginDate: null
    },
    progress: {
      completedLessons: [],
      placementUnlockedLessons: [],
      unlockedModules: [0],
      claimedAchievements: []
    },
    inventory: {
      streakFreezes: 0,
      xpMultiplierActiveUntil: null
    },
    meta: {
      version: SCHEMA_VERSION
    }
  };
}

// ═════════════════════════════════════════════════════════════════════════════
//  ① onUserCreated
//  Trigger: se ejecuta cuando Firebase Auth crea un usuario nuevo.
//  Crea el documento en Firestore con el esquema por defecto.
//  Ventaja: el cliente NUNCA necesita tener permisos de create en Firestore
//  para su propio documento (se puede bloquear en las reglas).
// ═════════════════════════════════════════════════════════════════════════════

exports.onUserCreated = auth.user().onCreate(async (user) => {
  const { uid, email, displayName } = user;

  // Derivar nombre base a partir del displayName o del prefijo del email
  let baseName = displayName || (email ? email.split('@')[0] : `usuario_${uid.slice(0, 6)}`);
  // Normalizar: convertir a minúsculas, reemplazar caracteres inválidos
  baseName = baseName.toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 28);

  // ── Reservar nombre atómicamente ────────────────────────────────────────
  // La colección `usernames` usa el nombre de usuario como ID de documento.
  // Firestore garantiza que dos escrituras simultáneas con el mismo ID
  // solo pueden tener éxito una vez → eliminación total de la race condition.
  //
  // Si el nombre base ya está tomado, añadimos un sufijo numérico y reintentamos
  // hasta MAX_ATTEMPTS veces.
  const MAX_ATTEMPTS = 5;
  let finalName = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const candidate = attempt === 0
      ? baseName
      : `${baseName}_${Math.floor(Math.random() * 9000) + 1000}`;

    const usernameRef = db.collection('usernames').doc(candidate);
    const userRef = db.collection('users').doc(uid);
    const data = defaultData(candidate, email);

    try {
      await db.runTransaction(async (tx) => {
        const usernameSnap = await tx.get(usernameRef);
        const userSnap = await tx.get(userRef);

        if (!usernameSnap.exists) {
          // Reservar el nombre y crear el documento de usuario
          // en una sola operación atómica
          tx.create(usernameRef, { uid, reservedAt: Date.now() });

          if (!userSnap.exists) {
            tx.create(userRef, data);
          } else {
            // Documento ya existe (ej. creado por el cliente antes):
            // solo actualizar el nombre si no estaba confirmado
            tx.update(userRef, { 'user.name': candidate });
          }
        } else {
          // Nombre ocupado: lanzar error para que el bucle reintente
          throw Object.assign(new Error('USERNAME_TAKEN'), { code: 'USERNAME_TAKEN' });
        }
      });

      // Transacción exitosa
      finalName = candidate;
      break;

    } catch (e) {
      if (e.code !== 'USERNAME_TAKEN') {
        // Error inesperado de Firestore
        logger.error('Error en transacción onUserCreated', { uid, attempt: attempt + 1, error: e?.message });
        break;
      }
      // Si es USERNAME_TAKEN, continúa al siguiente intento
    }
  }

  if (finalName) {
    logger.info('Usuario creado en Firestore', { uid, email, name: finalName });
  } else {
    logger.error('No se pudo reservar nombre único en onUserCreated', { uid, email, attempts: MAX_ATTEMPTS });
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  ② onUserDeleted
//  Trigger: se ejecuta cuando se elimina un usuario de Firebase Auth.
//  Borra el documento de Firestore para no dejar datos huérfanos.
// ═════════════════════════════════════════════════════════════════════════════

exports.onUserDeleted = auth.user().onDelete(async (user) => {
  const { uid, email } = user;

  try {
    // Obtener el nombre de usuario antes de borrar el documento,
    // para poder liberar también la entrada en la colección 'usernames'
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    const username = userSnap.exists ? userSnap.data()?.user?.name : null;

    const ops = [userRef.delete()];
    if (username) {
      ops.push(db.collection('usernames').doc(username).delete());
    }

    await Promise.all(ops);
    logger.info('Usuario eliminado de Firestore', { uid, email, releasedUsername: username || null });
  } catch (e) {
    logger.error('Error al eliminar docs en onUserDeleted', { uid, email, error: e?.message });
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  ③ validatePlanUpgrade
//  Callable: el cliente llama esta función para subir su plan a "pro".
//
//  FLUJO:
//   1. Cliente envía { paymentToken } (token de Stripe / otro proveedor)
//   2. La función valida el token con el proveedor de pagos
//   3. Si es válido, actualiza user.plan = 'pro' en Firestore
//   4. Devuelve { success: true } al cliente
//
//  SEGURIDAD: el campo user.plan en Firestore NO puede ser modificado
//  desde el cliente (ver firestore.rules). Solo esta función puede hacerlo
//  usando el Admin SDK (que omite las reglas).
// ═════════════════════════════════════════════════════════════════════════════

exports.validatePlanUpgrade = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  // El usuario debe estar autenticado
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Debes iniciar sesión para actualizar tu plan.');
  }

  const uid = request.auth.uid;
  const paymentToken = request.data?.paymentToken;

  if (!paymentToken || typeof paymentToken !== 'string' || !/^pi_[A-Za-z0-9_]+$/.test(paymentToken)) {
    throw new HttpsError('invalid-argument', 'Se requiere un token de pago válido.');
  }

  // Rate limit: protege contra escaneo de PaymentIntents ajenos por fuerza bruta
  await assertRateLimit(`planUpgrade:${uid}`, 10, 3600);

  // ── VALIDAR PAGO CON STRIPE ──────────────────────────────────────────
  // paymentToken debe ser el ID de un PaymentIntent de Stripe (pi_...)
  if (!process.env.STRIPE_SECRET_KEY) {
    logger.error('STRIPE_SECRET_KEY no configurada en variables de entorno');
    throw new HttpsError('internal', 'El sistema de pagos no está configurado correctamente.');
  }

  let paymentIntent;
  try {
    paymentIntent = await stripe.paymentIntents.retrieve(paymentToken);
  } catch (stripeErr) {
    logger.error('Error al verificar PaymentIntent con Stripe', { uid, error: stripeErr.message });
    throw new HttpsError('invalid-argument', 'Token de pago inválido o no encontrado.');
  }

  if (paymentIntent.status !== 'succeeded') {
    throw new HttpsError('failed-precondition', `El pago no fue completado (estado: ${paymentIntent.status}).`);
  }

  // Validar monto y moneda: un pago de menor valor (ej. paquete de nodos)
  // no debe poder canjearse como plan Pro.
  const PRO_MONTHLY_CENTS = 499;
  const PRO_ANNUAL_CENTS = 3999;
  if (paymentIntent.currency !== 'usd' || paymentIntent.amount < PRO_MONTHLY_CENTS) {
    logger.warn('PaymentIntent con monto/moneda insuficiente para Pro', {
      uid, paymentToken, amount: paymentIntent.amount, currency: paymentIntent.currency
    });
    throw new HttpsError('failed-precondition', 'El pago no corresponde a un plan Pro.');
  }
  const isAnnual = paymentIntent.amount >= PRO_ANNUAL_CENTS;
  const proSince = Date.now();
  const proExpiresAt = proSince + (isAnnual ? 365 : 30) * 24 * 60 * 60 * 1000;

  try {
    const userRef = db.collection('users').doc(uid);
    const usedRef = db.collection('_usedPayments').doc(paymentToken);

    // ── PROTECCIÓN CONTRA REPLAY (atómica) ─────────────────────────────
    // tx.create() falla si el documento ya existe, por lo que dos llamadas
    // concurrentes con el mismo PaymentIntent no pueden canjearlo dos veces
    // (el antiguo get()+batch tenía una ventana de carrera entre ambos pasos).
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado en la base de datos.');
      }
      if (snap.data().user?.plan === 'pro') {
        return { alreadyPro: true };
      }

      tx.create(usedRef, { uid, redeemedAt: Date.now(), type: 'plan', source: 'stripe-pi' });
      tx.update(userRef, {
        'user.plan': 'pro',
        'user.proSince': proSince,
        'user.proExpiresAt': proExpiresAt,
        'user.productId': isAnnual ? 'pro_annual' : 'pro_monthly',
        'user.paymentProvider': 'stripe',
      });
      return { alreadyPro: false };
    });

    if (result.alreadyPro) {
      return { success: true, alreadyPro: true, message: 'El usuario ya tiene plan Pro.' };
    }

    logger.info('Plan Pro activado via validatePlanUpgrade', { uid, paymentToken, proExpiresAt: new Date(proExpiresAt).toISOString() });
    return { success: true, alreadyPro: false, message: '¡Plan Pro activado correctamente!' };

  } catch (e) {
    if (e instanceof HttpsError) throw e;
    // ALREADY_EXISTS de tx.create → el PaymentIntent ya fue canjeado
    if (e?.code === 6 || /already exists/i.test(e?.message || '')) {
      throw new HttpsError('already-exists', 'Este pago ya fue aplicado previamente.');
    }
    logger.error('Error al actualizar plan en validatePlanUpgrade', { uid, error: e?.message });
    throw new HttpsError('internal', 'Error interno al procesar la actualización de plan.');
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  ④ syncStreak
//  Callable: el cliente llama esta función al hacer login para que el servidor
//  calcule y actualice la racha de días de forma fiable.
//
//  VENTAJA: evita que el cliente manipule su propia racha desde el navegador.
//  El servidor es la única fuente de verdad para esta métrica.
// ═════════════════════════════════════════════════════════════════════════════

exports.syncStreak = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Debes iniciar sesión.');
  }

  const uid = request.auth.uid;

  // Rate limit: la racha solo cambia una vez al día — 30 llamadas / 10 min es de sobra
  await assertRateLimit(`syncStreak:${uid}`, 30, 600);

  try {
    const userRef = db.collection('users').doc(uid);

    // Transacción: la lectura y la escritura del contador de congeladores son
    // atómicas — dos llamadas concurrentes (multi-pestaña) no pueden consumir
    // el mismo congelador dos veces ni duplicar el incremento de racha.
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);

      if (!snap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado.');
      }

      const data = snap.data();
      const stats = data.stats || {};
      const inventory = data.inventory || { streakFreezes: 0, xpMultiplierActiveUntil: null };
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD (UTC)
      const lastLogin = stats.lastLoginDate || null;

      // Si ya se sincronizó hoy, devolver sin cambios
      if (lastLogin === today) {
        return {
          changed: false,
          streak: stats.streak || 0,
          lastLogin: today,
          freezesUsed: 0,
          previousStreak: stats.streak
        };
      }

      let newStreak;
      let freezesUsed = 0;

      if (!lastLogin) {
        newStreak = 1;
      } else {
        // Calcular días exactos transcurridos desde el último login
        const MS_PER_DAY = 86400000;
        const daysSince = Math.round(
          (new Date(today).getTime() - new Date(lastLogin).getTime()) / MS_PER_DAY
        );

        if (daysSince === 1) {
          // Consecutivo: ayer → hoy
          newStreak = (stats.streak || 0) + 1;
        } else {
          // Faltó al menos un día
          const daysMissed = daysSince - 1;
          const availableFreezes = inventory.streakFreezes || 0;

          if (availableFreezes >= daysMissed && (stats.streak || 0) > 0) {
            // Tiene suficientes congeladores para cubrir TODOS los días perdidos
            freezesUsed = daysMissed;
            inventory.streakFreezes -= freezesUsed;
            newStreak = (stats.streak || 0) + 1;
          } else {
            // No alcanza → resetear racha
            newStreak = 1;
          }
        }
      }

      const updates = {
        'stats.streak': newStreak,
        'stats.lastLoginDate': today
      };
      if (freezesUsed > 0) {
        updates['inventory.streakFreezes'] = inventory.streakFreezes;
      }

      tx.update(userRef, updates);

      return {
        changed: true,
        streak: newStreak,
        lastLogin: today,
        freezesUsed,
        previousStreak: stats.streak
      };
    });

    if (result.changed) {
      logger.info('Racha sincronizada', { uid, newStreak: result.streak, previousStreak: result.previousStreak, freezesUsed: result.freezesUsed });
    }
    return {
      success: true,
      changed: result.changed,
      streak: result.streak,
      lastLogin: result.lastLogin,
      freezesUsed: result.freezesUsed
    };

  } catch (e) {
    if (e instanceof HttpsError) throw e;
    logger.error('Error en syncStreak', { uid, error: e?.message });
    throw new HttpsError('internal', 'Error al sincronizar la racha.');
  }
});

// Patrón permitido para nombres de usuario: letras, números, guion bajo y guion.
// Mínimo 3, máximo 30 caracteres.
const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,30}$/;

// ═════════════════════════════════════════════════════════════════════════════
//  RATE LIMITER
//  Uso: await assertRateLimit(key, maxRequests, windowSeconds)
//  Lanza HttpsError('resource-exhausted') si se supera el límite.
//
//  Estrategia: ventana deslizante basada en Firestore (_rateLimits/{key}).
//  • Atómico: usa runTransaction para evitar race conditions entre instancias.
//  • key        — identificador único del límite, p. ej. `login:username`
//  • maxRequests — máx. intentos permitidos dentro del periodo
//  • windowSeconds — duración de la ventana en segundos
// ═════════════════════════════════════════════════════════════════════════════

async function assertRateLimit(key, maxRequests, windowSeconds) {
  const ref = db.collection('_rateLimits').doc(key);
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  // `expiresAt` es un Timestamp para poder activar la política TTL de Firestore
  // (Console → Firestore → TTL → colección `_rateLimits`, campo `expiresAt`)
  // y que los documentos viejos se borren solos en lugar de acumularse.
  const expiresAt = admin.firestore.Timestamp.fromMillis(now + windowMs);

  const allowed = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);

    if (!snap.exists || now - snap.data().windowStart > windowMs) {
      // Primera petición o ventana expirada → reiniciar contador
      tx.set(ref, { count: 1, windowStart: now, expiresAt });
      return true;
    }

    const { count } = snap.data();
    if (count >= maxRequests) return false;

    tx.update(ref, { count: count + 1 });
    return true;
  });

  if (!allowed) {
    throw new HttpsError(
      'resource-exhausted',
      `Demasiados intentos. Espera ${Math.ceil(windowSeconds / 60)} minuto(s) y vuelve a intentarlo.`
    );
  }
}

/**
 * Devuelve la IP del cliente de una petición onCall (v2) de forma segura.
 * Se usa como segunda dimensión de rate limiting en endpoints sin autenticación,
 * donde limitar solo por el dato consultado (email/username) no impide que un
 * mismo atacante enumere muchos valores distintos.
 */
function getClientIp(request) {
  try {
    const raw = request.rawRequest;
    const fwd = raw?.headers?.['x-forwarded-for'];
    const ip = (typeof fwd === 'string' && fwd.split(',')[0].trim()) || raw?.ip || 'unknown';
    // Firestore no permite '/' en IDs de documento
    return ip.replace(/\//g, '_');
  } catch (_) {
    return 'unknown';
  }
}

//  Callable: verifica si un nombre de usuario ya está en uso.
//  Solo retorna un booleano — nunca expone datos del usuario existente.
//  No requiere autenticación (se usa durante el registro antes de crear cuenta).
// ═════════════════════════════════════════════════════════════════════════════

exports.checkUsernameAvailability = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  const raw = request.data?.username;

  // Normalizar a minúsculas — los nombres se almacenan en lowercase
  // Esto hace la verificación case-insensitive: "Bryan" == "bryan"
  const username = typeof raw === 'string' ? raw.trim().toLowerCase() : '';

  // Validación estricta de formato
  if (!username || !USERNAME_REGEX.test(username)) {
    throw new HttpsError(
      'invalid-argument',
      'Nombre de usuario inválido. Solo letras, números, _ y - (3-30 carácteres).'
    );
  }

  // Rate limit: máx. 20 consultas del mismo nombre por minuto
  // + límite por IP para impedir enumeración masiva de nombres distintos
  await assertRateLimit(`checkUsername:${username}`, 20, 60);
  await assertRateLimit(`checkUsernameIp:${getClientIp(request)}`, 60, 60);

  try {
    const snap = await db.collection('usernames').doc(username).get();
    return { available: !snap.exists };
  } catch (e) {
    logger.error('Error en checkUsernameAvailability', { username, error: e?.message });
    throw new HttpsError('internal', 'Error interno al verificar nombre.');
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
//  checkEmailAvailability
//  Callable: verifica si un email ya está registrado en Firebase Auth.
//  Devuelve solo { available: boolean } — nunca expone datos del usuario.
//  No requiere autenticación (se usa durante el registro).
// ═══════════════════════════════════════════════════════════════════════════════

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.checkEmailAvailability = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  const email = typeof request.data?.email === 'string'
    ? request.data.email.trim().toLowerCase()
    : '';

  if (!email || !EMAIL_REGEX.test(email)) {
    throw new HttpsError('invalid-argument', 'Correo electrónico inválido.');
  }

  // Rate limit: máx. 10 consultas del mismo correo por minuto
  // + límite por IP: sin esto, un atacante podría enumerar emails registrados
  // simplemente variando el correo consultado en cada petición.
  await assertRateLimit(`checkEmail:${email}`, 10, 60);
  await assertRateLimit(`checkEmailIp:${getClientIp(request)}`, 30, 60);

  try {
    await admin.auth().getUserByEmail(email);
    // Si no lanza error, el email ya está registrado
    return { available: false };
  } catch (e) {
    if (e.code === 'auth/user-not-found') {
      return { available: true };
    }
    // Cualquier otro error de Firebase Auth
    logger.error('Error en checkEmailAvailability', { error: e?.message });
    throw new HttpsError('internal', 'Error interno al verificar el correo.');
  }
});


// ═════════════════════════════════════════════════════════════════════════════
//  ⑥ claimUsername
//  Callable: reserva el nombre elegido por el usuario de forma atómica
//  tras crear la cuenta con Firebase Auth.
//
//  FLUJO:
//   1. onUserCreated reserva un nombre derivado del email como fallback.
//   2. El cliente llama esta función inmediatamente después del registro
//      pasando el nombre que el usuario eligió en el formulario.
//   3. Se hace una transacción Firestore que:
//      a. Comprueba que el nombre deseado no está tomado.
//      b. Crea usernames/{desired} → {uid, reservedAt}.
//      c. Borra la reserva anterior (nombre derivado del email).
//      d. Actualiza users/{uid}.user.name.
//
//  GARANTÍA: dos clientes que llamen claimUsername("john") simultáneamente
//  solo uno tendrá éxito — la transacción Firestore es atómica.
// ═════════════════════════════════════════════════════════════════════════════

exports.claimUsername = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Debes iniciar sesión para reclamar un nombre.');
  }
  const uid = request.auth.uid;
  const username = request.data?.username?.trim().toLowerCase();

  if (!username || !USERNAME_REGEX.test(username)) {
    throw new HttpsError(
      'invalid-argument',
      'Nombre inválido. Solo letras, números, _ y - (3-30 caracteres).'
    );
  }

  // Rate limit: máx. 10 cambios de nombre por hora por UID
  await assertRateLimit(`claimUsername:${uid}`, 10, 3600);

  // ── Esperar a que onUserCreated termine (puede haber latencia de triggers) ─
  const userRef = db.collection('users').doc(uid);
  const MAX_WAIT = 6;
  let userSnap;
  for (let i = 0; i < MAX_WAIT; i++) {
    userSnap = await userRef.get();
    if (userSnap.exists) break;
    if (i < MAX_WAIT - 1) {
      await new Promise(r => setTimeout(r, 800 * (i + 1))); // 800, 1600, 2400…
    }
  }

  if (!userSnap || !userSnap.exists) {
    throw new HttpsError('not-found', 'Perfil de usuario no disponible. Intenta de nuevo en unos segundos.');
  }

  const userData = userSnap.data();
  const currentName = userData?.user?.name || null;
  const nameChanges = userData?.user?.nameChanges ?? 0;
  const desiredRef = db.collection('usernames').doc(username);
  const oldUsernameRef = currentName ? db.collection('usernames').doc(currentName) : null;

  // Si ya tiene este nombre, no hay nada que hacer
  if (currentName === username) {
    return { success: true, nodesCost: 0 };
  }

  // ── Reclamo de configuración inicial vs. cambio deliberado ───────────────
  // Durante el registro, onUserCreated reserva un nombre derivado del email y
  // el cliente llama claimUsername para sustituirlo por el elegido. Ese reclamo
  // NO debe contar como "cambio de nombre": antes incrementaba el contador a 1
  // y consumía el único cambio gratuito sin que el usuario cambiara nada.
  const email = userData?.user?.email || '';
  let emailBase = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 28);
  const emailBaseEscaped = emailBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const isAutoName = !!currentName && !!emailBase &&
    (currentName === emailBase || new RegExp(`^${emailBaseEscaped}_\\d{4}$`).test(currentName));
  const isSetupClaim = nameChanges === 0 && isAutoName;

  // ── Control de costo por cambio de nombre ────────────────────────────────
  const FREE_CHANGES = 1;
  const NODE_COST = 1000;
  const requiresPayment = !isSetupClaim && nameChanges >= FREE_CHANGES;

  if (requiresPayment) {
    const currentNodes = userData?.stats?.nodes ?? 0;
    if (currentNodes < NODE_COST) {
      throw new HttpsError(
        'failed-precondition',
        `Necesitas ${NODE_COST} nodos para cambiar tu nombre. Tienes ${currentNodes}.`
      );
    }
  }
  // ─────────────────────────────────────────────────────────────────────────

  try {
    await db.runTransaction(async (tx) => {
      const desiredSnap = await tx.get(desiredRef);

      // Solo bloqueamos si existe Y le pertenece a otro usuario
      if (desiredSnap.exists && desiredSnap.data()?.uid !== uid) {
        throw new HttpsError('already-exists', 'Este nombre de usuario ya está en uso.');
      }

      // Reservar el nombre deseado
      tx.set(desiredRef, { uid, reservedAt: Date.now() });

      // Actualizar nombre, incrementar contador y descontar nodos si aplica.
      // El reclamo de configuración inicial no incrementa el contador.
      const userUpdate = { 'user.name': username };
      if (!isSetupClaim) {
        userUpdate['user.nameChanges'] = admin.firestore.FieldValue.increment(1);
      }
      if (requiresPayment) {
        userUpdate['stats.nodes'] = admin.firestore.FieldValue.increment(-NODE_COST);
      }
      tx.update(userRef, userUpdate);

      // Liberar la reserva del nombre anterior (si era diferente)
      if (oldUsernameRef && currentName !== username) {
        tx.delete(oldUsernameRef);
      }
    });

    return { success: true, nodesCost: requiresPayment ? NODE_COST : 0 };

  } catch (e) {
    if (e instanceof HttpsError) throw e;
    logger.error('Error en claimUsername', { uid, username, error: e?.message });
    throw new HttpsError('internal', 'Error interno al reservar el nombre de usuario.');
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  ⑦ loginWithUsername
//  Callable: permite iniciar sesión con nombre de usuario + contraseña.
//
//  SEGURIDAD: el email NUNCA sale del servidor. El flujo es:
//   1. Buscar el email asociado al username en Firestore (servidor).
//   2. Verificar las credenciales contra Firebase Auth REST API (servidor).
//   3. Crear un Custom Token firmado con Admin SDK y devolverlo al cliente.
//   4. El cliente llama auth.signInWithCustomToken(token).
//
//  Esto evita completamente la exposición de emails a través de la API.
// ═════════════════════════════════════════════════════════════════════════════

exports.loginWithUsername = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  const { username, password } = request.data ?? {};

  if (!username || typeof username !== 'string' || !USERNAME_REGEX.test(username)) {
    throw new HttpsError('invalid-argument', 'Nombre de usuario inválido.');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    throw new HttpsError('invalid-argument', 'Contraseña inválida.');
  }

  // Rate limit: máx. 5 intentos de login por nombre de usuario en 15 minutos
  // Protección contra ataques de fuerza bruta. El límite por IP impide
  // ataques de "password spraying" (probar 1 contraseña en muchos usuarios).
  await assertRateLimit(`login:${username}`, 5, 900);
  await assertRateLimit(`loginIp:${getClientIp(request)}`, 20, 900);

  // 1. Buscar el UID en la colección 'usernames' (lookup O(1) por ID de documento)
  //    Luego obtener el email del documento de usuario.
  //    El email NUNCA sale del servidor.
  let email;
  try {
    const usernameSnap = await db.collection('usernames').doc(username).get();

    if (!usernameSnap.exists) {
      // Respuesta genérica para no confirmar ni negar la existencia del usuario
      throw new HttpsError('unauthenticated', 'Credenciales incorrectas.');
    }

    const uid = usernameSnap.data().uid;
    const userSnap = await db.collection('users').doc(uid).get();

    if (!userSnap.exists) {
      throw new HttpsError('internal', 'Error interno al procesar la solicitud.');
    }

    email = userSnap.data().user?.email;
    if (!email) {
      throw new HttpsError('internal', 'Error interno al procesar la solicitud.');
    }
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    console.error('Error buscando usuario por nombre:', e);
    throw new HttpsError('internal', 'Error interno al procesar la solicitud.');
  }

  // 2. Verificar credenciales contra Firebase Auth REST API
  //    El API key de Firebase es público por diseño, pero la verificación
  //    ocurre en el servidor — el email nunca llega al cliente.
  const apiKey = process.env.WEBAPP_API_KEY;
  if (!apiKey) {
    console.error('WEBAPP_API_KEY no configurada en variables de entorno.');
    throw new HttpsError('internal', 'El sistema de autenticación no está configurado.');
  }

  try {
    const authRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: false }),
      }
    );

    if (!authRes.ok) {
      // No revelar si el error es de email o contraseña
      throw new HttpsError('unauthenticated', 'Credenciales incorrectas.');
    }

    const authData = await authRes.json();
    const uid = authData.localId;

    // 3. Crear Custom Token firmado con Admin SDK
    const customToken = await admin.auth().createCustomToken(uid);
    return { token: customToken };

  } catch (e) {
    if (e instanceof HttpsError) throw e;
    console.error('Error verificando credenciales en Firebase Auth:', e);
    throw new HttpsError('unauthenticated', 'Credenciales incorrectas.');
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  ⑩ redeemPromoCode
//  Callable: valida un código promocional en el servidor y activa Pro.
//
//  SEGURIDAD: el código se valida SIEMPRE con Admin SDK. Las Firestore Rules
//  declaran `user.plan` como inmutable desde el cliente, por lo que esta CF
//  es el único camino para activar Pro vía código.
//
//  Configuración: definir PROMO_CODE_PRO en Firebase Functions config:
//    firebase functions:config:set app.promo_code_pro="TUNE_CODE"
//  o como variable de entorno en .env.local (Functions Emulator).
// ═════════════════════════════════════════════════════════════════════════════

exports.redeemPromoCode = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Debes iniciar sesión para canjear un código.');
  }

  const uid = request.auth.uid;
  const code = (request.data?.code || '').trim().toUpperCase();

  if (!code) {
    throw new HttpsError('invalid-argument', 'Debes ingresar un código promocional.');
  }

  // Rate limiting: máx 5 intentos por usuario cada hora
  // (previene brute-force aunque el código no sea visible en el cliente)
  await assertRateLimit(`redeemPromo:${uid}`, 5, 3600);

  // El código válido SOLO puede venir de la variable de entorno.
  // Antes existía un fallback hardcodeado ('NETLPRO') que, si el .env no se
  // cargaba en producción, dejaba un código público adivinable activo.
  const validCode = (process.env.PROMO_CODE_PRO || '').toUpperCase();
  if (!validCode) {
    logger.error('PROMO_CODE_PRO no configurado — canje de códigos deshabilitado');
    throw new HttpsError('failed-precondition', 'Los códigos promocionales no están disponibles por el momento.');
  }
  if (code !== validCode) {
    throw new HttpsError('not-found', 'El código ingresado no es válido.');
  }

  const userRef = db.collection('users').doc(uid);
  const snap = await userRef.get();

  if (!snap.exists) {
    throw new HttpsError('not-found', 'Usuario no encontrado.');
  }

  if (snap.data().user?.plan === 'pro') {
    return { success: true, alreadyPro: true };
  }

  await userRef.update({
    'user.plan': 'pro',
    'user.proSince': Date.now()
  });

  logger.info('Código promocional canjeado', { uid });
  return { success: true, alreadyPro: false };
});

// ═════════════════════════════════════════════════════════════════════════════
//  ⑪ cancelSubscription
//  Callable: baja el plan del usuario de “pro” a “free” de forma segura.
//  Solo el propio usuario puede cancelar su suscripción.
// ═════════════════════════════════════════════════════════════════════════════

exports.cancelSubscription = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Debes iniciar sesión para cancelar tu suscripción.');
  }

  const uid = request.auth.uid;
  const userRef = db.collection('users').doc(uid);
  const snap = await userRef.get();

  if (!snap.exists) {
    throw new HttpsError('not-found', 'Usuario no encontrado.');
  }

  const userData = snap.data().user || {};
  const paymentProvider = userData.paymentProvider;
  const paypalSubscriptionId = userData.paypalSubscriptionId;

  // Si es PayPal, cancelar la suscripción recurrente antes de limpiar Firestore
  if (paymentProvider === 'paypal' && paypalSubscriptionId) {
    try {
      await cancelPayPalSubscription(paypalSubscriptionId);
      console.log(`✅ Suscripción PayPal ${paypalSubscriptionId} cancelada para uid: ${uid}`);
    } catch (e) {
      console.error(`⚠️ Error cancelando suscripción PayPal ${paypalSubscriptionId}:`, e.message);
    }
  }

  await userRef.update({
    'user.plan': 'free',
    'user.cancelledAt': Date.now(),
    'user.proSince': null,
    'user.proExpiresAt': null,
    'user.productId': null,
    'user.paymentProvider': null,
    'user.paypalSubscriptionId': null,
  });

  return { success: true };
});

// ─── Helper: Consulta el estado de una suscripción PayPal ─────────────────────
// Devuelve el status ('ACTIVE', 'CANCELLED', 'SUSPENDED', 'EXPIRED', ...) o
// null si la API no responde (en cuyo caso el llamador decide el fallback).
async function getPayPalSubscriptionStatus(subscriptionId) {
  const credentials = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString('base64');

  const tokenRes = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!tokenRes.ok) return null;
  const { access_token } = await tokenRes.json();

  const subRes = await fetch(
    `https://api-m.paypal.com/v1/billing/subscriptions/${subscriptionId}`,
    { headers: { 'Authorization': `Bearer ${access_token}` } }
  );
  if (!subRes.ok) return null;
  const sub = await subRes.json();
  return sub.status || null;
}

// ─── Helper: Cancela suscripción PayPal vía REST API ──────────────────────────
async function cancelPayPalSubscription(subscriptionId) {
  const credentials = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString('base64');

  const tokenRes = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const { access_token } = await tokenRes.json();

  const cancelRes = await fetch(
    `https://api-m.paypal.com/v1/billing/subscriptions/${subscriptionId}/cancel`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason: 'Cancelled by user request' }),
    }
  );
  // 422 = ya estaba cancelada — no es error fatal
  if (!cancelRes.ok && cancelRes.status !== 422) {
    throw new Error(`PayPal cancel API returned ${cancelRes.status}`);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
//  ⑫ createCheckoutSession
//  Callable: crea una sesión de pago con Stripe o PayPal.
// ═════════════════════════════════════════════════════════════════════════════

const payments = require('./payments');
exports.createCheckoutSession = payments.createCheckoutSession;
exports.stripeWebhook = payments.stripeWebhook;
exports.paypalWebhook = payments.paypalWebhook;
// loginWithUsername ya está definido y exportado arriba en este mismo archivo.

// ═════════════════════════════════════════════════════════════════════════════
//  ⑬ sendPasswordResetEmail
//  Callable: genera el link de restablecimiento de contraseña con Admin SDK
//  y envía un email HTML profesional de marca NetLearn via Gmail SMTP.
//
//  Variables de entorno requeridas en functions/.env:
//    GMAIL_USER=tu@gmail.com
//    GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx  (contraseña de aplicación de Google)
// ═════════════════════════════════════════════════════════════════════════════

// Transporter reutilizable (se crea una sola vez al arrancar la función)
function getMailTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

function buildPasswordResetHtml(resetLink) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Restablece tu contraseña – NetLearn</title>
</head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#049FD9 0%,#1B3B5F 100%);padding:36px 40px;text-align:center;">
              <div style="color:#ffffff;font-size:28px;font-weight:800;letter-spacing:-0.5px;">NetLearn</div>
              <div style="color:rgba(255,255,255,0.80);font-size:13px;margin-top:4px;letter-spacing:1px;text-transform:uppercase;">Conecta con el Conocimiento</div>
            </td>
          </tr>

          <!-- Icon -->
          <tr>
            <td style="padding:36px 40px 0;text-align:center;">
              <div style="display:inline-block;background:#e8f5fd;border-radius:50%;width:72px;height:72px;line-height:72px;font-size:32px;text-align:center;">🔑</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:24px 40px 8px;text-align:center;">
              <h1 style="margin:0 0 12px;font-size:24px;font-weight:700;color:#1B3B5F;">Restablece tu contraseña</h1>
              <p style="margin:0 0 8px;font-size:15px;color:#475569;line-height:1.6;">
                Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>NetLearn</strong>.
              </p>
              <p style="margin:0 0 28px;font-size:15px;color:#475569;line-height:1.6;">
                Haz clic en el botón de abajo para crear una nueva contraseña. El enlace expira en <strong>1 hora</strong>.
              </p>
            </td>
          </tr>

          <!-- CTA Button -->
          <tr>
            <td style="padding:0 40px 28px;text-align:center;">
              <a href="${resetLink}" style="display:inline-block;background:linear-gradient(135deg,#049FD9 0%,#0077b6 100%);color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:16px 40px;border-radius:10px;letter-spacing:0.3px;box-shadow:0 4px 14px rgba(4,159,217,0.40);">
                Restablecer contraseña
              </a>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:0 40px;">
              <hr style="border:none;border-top:1px solid #e2e8f0;margin:0;">
            </td>
          </tr>

          <!-- Security note -->
          <tr>
            <td style="padding:20px 40px;text-align:center;">
              <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.6;">
                Si no solicitaste este cambio, puedes ignorar este correo.<br>Tu contraseña no será modificada.
              </p>
            </td>
          </tr>

          <!-- Fallback link -->
          <tr>
            <td style="padding:0 40px 28px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#cbd5e1;">
                Si el botón no funciona, copia y pega este enlace en tu navegador:<br>
                <a href="${resetLink}" style="color:#049FD9;word-break:break-all;font-size:11px;">${resetLink}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="margin:0;font-size:12px;color:#94a3b8;">
                © ${new Date().getFullYear()} <strong>NetLearn</strong> · Desarrollado por Lama IT Solutions<br>
                <a href="https://netlearn.net" style="color:#049FD9;text-decoration:none;">netlearn.net</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

exports.sendPasswordResetEmail = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  const email = (request.data?.email || '').trim().toLowerCase();

  // Validación básica de formato
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError('invalid-argument', 'Correo electrónico no válido.');
  }

  // Rate limit: máx. 3 envíos por correo cada 15 minutos
  // + límite por IP para evitar spam masivo a correos distintos
  await assertRateLimit(`pwdReset:${email}`, 3, 900);
  await assertRateLimit(`pwdResetIp:${getClientIp(request)}`, 10, 3600);

  // Verificar que la cuenta existe antes de generar el link
  // (evita revelar si un email existe o no — devuelve éxito en ambos casos)
  let resetLink;
  try {
    resetLink = await admin.auth().generatePasswordResetLink(email, {
      url: `${process.env.FRONTEND_URL || 'https://netlearn.net'}/`,
    });
  } catch (e) {
    if (e.code === 'auth/user-not-found') {
      // No revelar que el email no existe — respuesta silenciosa
      return { success: true };
    }
    console.error('Error generando link de reset:', e);
    throw new HttpsError('internal', 'No se pudo generar el enlace. Intenta de nuevo.');
  }

  // Configurar credenciales
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.error('GMAIL_USER o GMAIL_APP_PASSWORD no configurados en .env');
    throw new HttpsError('internal', 'El servicio de correo no está configurado.');
  }

  const transporter = getMailTransporter();

  try {
    await transporter.sendMail({
      from: `"NetLearn" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: 'Restablece tu contraseña de NetLearn',
      html: buildPasswordResetHtml(resetLink),
      text: `Hola,\n\nRecibimos una solicitud para restablecer la contraseña de tu cuenta en NetLearn.\n\nUsa el siguiente enlace (válido por 1 hora):\n${resetLink}\n\nSi no solicitaste este cambio, ignora este correo.\n\nEl equipo de NetLearn`,
    });

    console.log(`📧 Email de reset enviado a: ${email}`);
    return { success: true };

  } catch (e) {
    console.error('Error enviando email:', e);
    throw new HttpsError('internal', 'No se pudo enviar el correo. Intenta de nuevo más tarde.');
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  ⑭ checkExpiredSubscriptions
//  Scheduled: se ejecuta diariamente a medianoche UTC.
//  - Busca usuarios Pro cuya suscripción ya expiró → los baja a Free + envía email.
//  - Busca usuarios Pro que expiran en los próximos 7 días → envía aviso previo.
// ═════════════════════════════════════════════════════════════════════════════

function buildExpirationHtml(name, expiresAt) {
  const expiresStr = new Date(expiresAt).toLocaleDateString('es-DO', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tu suscripción Pro ha expirado – NetLearn</title>
</head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">
        <tr>
          <td style="background:linear-gradient(135deg,#049FD9 0%,#1B3B5F 100%);padding:36px 40px;text-align:center;">
            <div style="color:#ffffff;font-size:28px;font-weight:800;letter-spacing:-0.5px;">NetLearn</div>
            <div style="color:rgba(255,255,255,0.80);font-size:13px;margin-top:4px;letter-spacing:1px;text-transform:uppercase;">Conecta con el Conocimiento</div>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 40px 0;text-align:center;">
            <div style="display:inline-block;background:#fff3e0;border-radius:50%;width:72px;height:72px;line-height:72px;font-size:32px;text-align:center;">⏰</div>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 40px 8px;text-align:center;">
            <h1 style="margin:0 0 12px;font-size:24px;font-weight:700;color:#1B3B5F;">Tu suscripción Pro ha expirado</h1>
            <p style="margin:0 0 8px;font-size:15px;color:#475569;line-height:1.6;">
              Hola <strong>${name}</strong>, tu plan <strong>Pro</strong> expiró el <strong>${expiresStr}</strong>.
            </p>
            <p style="margin:0 0 28px;font-size:15px;color:#475569;line-height:1.6;">
              Tu cuenta ha sido cambiada al plan <strong>Free</strong>. Puedes renovar en cualquier momento para recuperar el acceso a todo el contenido.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:0 40px 28px;text-align:center;">
            <a href="https://netlearn.net" style="display:inline-block;background:linear-gradient(135deg,#049FD9 0%,#0077b6 100%);color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:16px 40px;border-radius:10px;letter-spacing:0.3px;box-shadow:0 4px 14px rgba(4,159,217,0.40);">
              Renovar mi suscripción
            </a>
          </td>
        </tr>
        <tr>
          <td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="margin:0;font-size:12px;color:#94a3b8;">
              © ${new Date().getFullYear()} <strong>NetLearn</strong> · Desarrollado por Lama IT Solutions<br>
              <a href="https://netlearn.net" style="color:#049FD9;text-decoration:none;">netlearn.net</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function buildExpiryWarningHtml(name, expiresAt) {
  const expiresStr = new Date(expiresAt).toLocaleDateString('es-DO', { day: 'numeric', month: 'long', year: 'numeric' });
  const daysLeft = Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000));
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Tu suscripción Pro expira pronto – NetLearn</title>
</head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">
        <tr>
          <td style="background:linear-gradient(135deg,#049FD9 0%,#1B3B5F 100%);padding:36px 40px;text-align:center;">
            <div style="color:#ffffff;font-size:28px;font-weight:800;letter-spacing:-0.5px;">NetLearn</div>
            <div style="color:rgba(255,255,255,0.80);font-size:13px;margin-top:4px;letter-spacing:1px;text-transform:uppercase;">Conecta con el Conocimiento</div>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 40px 0;text-align:center;">
            <div style="display:inline-block;background:#e8f4fd;border-radius:50%;width:72px;height:72px;line-height:72px;font-size:32px;text-align:center;">🔔</div>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 40px 8px;text-align:center;">
            <h1 style="margin:0 0 12px;font-size:24px;font-weight:700;color:#1B3B5F;">Tu suscripción expira en ${daysLeft} día${daysLeft === 1 ? '' : 's'}</h1>
            <p style="margin:0 0 8px;font-size:15px;color:#475569;line-height:1.6;">
              Hola <strong>${name}</strong>, tu plan <strong>Pro</strong> expirará el <strong>${expiresStr}</strong>.
            </p>
            <p style="margin:0 0 28px;font-size:15px;color:#475569;line-height:1.6;">
              Renueva ahora para seguir disfrutando de acceso ilimitado a todos los cursos sin interrupciones.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:0 40px 28px;text-align:center;">
            <a href="https://netlearn.net" style="display:inline-block;background:linear-gradient(135deg,#049FD9 0%,#0077b6 100%);color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:16px 40px;border-radius:10px;letter-spacing:0.3px;box-shadow:0 4px 14px rgba(4,159,217,0.40);">
              Renovar mi suscripción
            </a>
          </td>
        </tr>
        <tr>
          <td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="margin:0;font-size:12px;color:#94a3b8;">
              © ${new Date().getFullYear()} <strong>NetLearn</strong> · Desarrollado por Lama IT Solutions<br>
              <a href="https://netlearn.net" style="color:#049FD9;text-decoration:none;">netlearn.net</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

exports.checkExpiredSubscriptions = onSchedule(
  { schedule: 'every 24 hours', region: 'us-central1', timeZone: 'UTC' },
  async () => {
    const now = Date.now();
    const in7Days = now + 7 * 24 * 60 * 60 * 1000;
    const transporter = getMailTransporter();
    const usersRef = db.collection('users');

    // ── 1. Usuarios expirados ────────────────────────────────────────────
    const expiredSnap = await usersRef
      .where('user.plan', '==', 'pro')
      .where('user.proExpiresAt', '<=', now)
      .get();

    let downgradeCount = 0;
    let renewalRescueCount = 0;
    for (const doc of expiredSnap.docs) {
      // Aislar cada usuario: un fallo individual no debe abortar el resto del cron
      try {
        const data = doc.data();
        const email = data.user?.email;
        const name = data.user?.name || 'usuario';
        const exAt = data.user?.proExpiresAt;
        const paypalSubId = data.user?.paypalSubscriptionId;

        // ── Suscripciones recurrentes de PayPal ──────────────────────────
        // Si la suscripción sigue ACTIVA en PayPal, el usuario pagó (o pagará)
        // la renovación y simplemente se perdió/retrasó el webhook. Antes el
        // cron lo bajaba a Free y BORRABA paypalSubscriptionId, con lo cual el
        // webhook de renovación posterior ya no encontraba al usuario y este
        // quedaba pagando sin recibir Pro. Ahora: extender el plan y no tocar
        // la suscripción.
        if (data.user?.paymentProvider === 'paypal' && paypalSubId) {
          let subStatus = null;
          try {
            subStatus = await getPayPalSubscriptionStatus(paypalSubId);
          } catch (e) {
            console.error(`Error consultando suscripción PayPal ${paypalSubId}:`, e.message);
          }

          if (subStatus === 'ACTIVE') {
            const isAnnual = data.user?.productId === 'pro_annual';
            const newExpiry = Date.now() + (isAnnual ? 365 : 30) * 24 * 60 * 60 * 1000;
            await doc.ref.update({ 'user.proExpiresAt': newExpiry });
            renewalRescueCount++;
            console.log(`🔄 Suscripción PayPal activa, plan extendido para uid ${doc.id} (webhook de renovación perdido)`);
            continue;
          }

          if (subStatus === null) {
            // API de PayPal inaccesible: no degradar a ciegas — reintentar mañana
            console.warn(`⏭ No se pudo verificar la suscripción PayPal de uid ${doc.id}; se reintentará en el próximo cron.`);
            continue;
          }
          // CANCELLED / SUSPENDED / EXPIRED → proceder con el downgrade normal
        }

        // Bajar a plan Free
        await doc.ref.update({
          'user.plan': 'free',
          'user.proSince': null,
          'user.proExpiresAt': null,
          'user.productId': null,
          'user.paymentProvider': null,
          'user.paypalSubscriptionId': null,
        });
        downgradeCount++;

        // Enviar email de expiración
        if (email && data.user?.emailNotifications !== false) {
          try {
            await transporter.sendMail({
              from: `"NetLearn" <${process.env.GMAIL_USER}>`,
              to: email,
              subject: 'Tu suscripción Pro de NetLearn ha expirado',
              html: buildExpirationHtml(name, exAt || now),
              text: `Hola ${name},\n\nTu plan Pro expiró el ${new Date(exAt || now).toLocaleDateString('es-DO')}. Puedes renovar en netlearn.net`,
            });
            console.log(`📧 Email de expiración enviado a: ${email}`);
          } catch (e) {
            console.error(`Error enviando email de expiración a ${email}:`, e);
          }
        }
      } catch (userErr) {
        console.error(`Error procesando expiración de uid ${doc.id}:`, userErr);
      }
    }

    // ── 2. Usuarios que expiran en los próximos 7 días ───────────────────
    const soonSnap = await usersRef
      .where('user.plan', '==', 'pro')
      .where('user.proExpiresAt', '>', now)
      .where('user.proExpiresAt', '<=', in7Days)
      .get();

    let warningCount = 0;
    for (const doc of soonSnap.docs) {
      const data = doc.data();
      const email = data.user?.email;
      const name = data.user?.name || 'usuario';
      const exAt = data.user?.proExpiresAt;

      // No repetir el aviso cada día: máximo uno cada 3 días por usuario
      // (antes se enviaban hasta 7 correos seguidos durante la ventana).
      const lastWarn = data.user?.lastExpiryWarningAt || 0;
      if (now - lastWarn < 3 * 24 * 60 * 60 * 1000) continue;

      if (email && data.user?.emailNotifications !== false) {
        try {
          await transporter.sendMail({
            from: `"NetLearn" <${process.env.GMAIL_USER}>`,
            to: email,
            subject: `Tu suscripción Pro de NetLearn expira pronto`,
            html: buildExpiryWarningHtml(name, exAt),
            text: `Hola ${name},\n\nTu plan Pro expirará el ${new Date(exAt).toLocaleDateString('es-DO')}. Renueva en netlearn.net`,
          });
          await doc.ref.update({ 'user.lastExpiryWarningAt': now });
          console.log(`📧 Aviso de expiración enviado a: ${email}`);
          warningCount++;
        } catch (e) {
          console.error(`Error enviando aviso de expiración a ${email}:`, e);
        }
      }
    }

    console.log(`✅ checkExpiredSubscriptions: ${downgradeCount} bajados a Free, ${renewalRescueCount} renovaciones rescatadas, ${warningCount} avisos enviados.`);
  }
);

// =============================================================================
//  ⑮·bis sendDailyReminders
//  Scheduled (daily 20:00 UTC) — envía recordatorios de racha a usuarios
//  que no han iniciado sesión hoy pero tienen una racha activa y no la
//  han perdido todavía.  Respeta la preferencia user.emailNotifications.
// =============================================================================

function buildStreakReminderHtml(name, streak, freezes) {
  const freezeNote = freezes > 0
    ? `<p style="margin:8px 0 0;font-size:14px;color:#64748b;">
         Tienes <strong>${freezes} congelador${freezes === 1 ? '' : 'es'} de racha</strong> disponible${freezes === 1 ? '' : 's'} — te protegen si no puedes entrar un día.
       </p>`
    : '';
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>No pierdas tu racha – NetLearn</title>
</head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 0;">
    <tr><td align="center">
      <table width="580" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#f97316 0%,#ef4444 100%);padding:32px 40px;text-align:center;">
            <div style="font-size:48px;margin-bottom:8px;">🔥</div>
            <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;letter-spacing:-0.5px;">
              ¡Tu racha está en peligro!
            </h1>
            <p style="margin:8px 0 0;color:rgba(255,255,255,0.9);font-size:15px;">
              Hoy es el último día para mantenerla
            </p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px 40px;">
            <p style="margin:0 0 20px;font-size:16px;color:#1e293b;">
              Hola, <strong>${name}</strong> 👋
            </p>
            <p style="margin:0 0 24px;font-size:15px;color:#475569;line-height:1.6;">
              Llevas <strong style="color:#f97316;">${streak} día${streak === 1 ? '' : 's'} de racha</strong> estudiando redes en NetLearn.
              Si no completas al menos una lección hoy, perderás todo ese progreso.
            </p>

            <!-- Streak badge -->
            <table cellpadding="0" cellspacing="0" style="margin:0 auto 28px;">
              <tr>
                <td style="background:linear-gradient(135deg,rgba(249,115,22,0.1),rgba(239,68,68,0.08));border:1px solid rgba(249,115,22,0.3);border-radius:12px;padding:16px 32px;text-align:center;">
                  <div style="font-size:36px;font-weight:900;color:#f97316;">${streak}</div>
                  <div style="font-size:13px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">días de racha</div>
                  ${freezeNote}
                </td>
              </tr>
            </table>

            <!-- CTA -->
            <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
              <tr>
                <td style="background:linear-gradient(135deg,#f97316,#ef4444);border-radius:10px;text-align:center;">
                  <a href="https://netlearn.net" style="display:inline-block;padding:14px 36px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;letter-spacing:0.3px;">
                    ⚡ Hacer una lección ahora
                  </a>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center;">
            <p style="margin:0;font-size:12px;color:#94a3b8;">
              Recibes este correo porque tienes los recordatorios activados en NetLearn.<br>
              Puedes desactivarlos desde <a href="https://netlearn.net" style="color:#049FD9;">tu perfil</a>.
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

exports.sendDailyReminders = onSchedule(
  { schedule: '0 20 * * *', region: 'us-central1', timeZone: 'UTC' },
  async () => {
    const today     = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const transporter = getMailTransporter();
    const usersRef    = db.collection('users');

    // Usuarios con racha > 0 que podrían estar en riesgo
    const snap = await usersRef.where('stats.streak', '>', 0).get();

    let sent = 0;
    for (const doc of snap.docs) {
      const data = doc.data();
      const lastLogin = data.stats?.lastLoginDate;

      // Solo interesa quien NO entró hoy (lastLogin < today)
      if (!lastLogin || lastLogin >= today) continue;

      // Si lastLogin < yesterday → racha ya perdida (o cubierta por freezes, pero
      // no enviamos si ya pasaron más de 2 días para no bombardear)
      if (lastLogin < yesterday) continue;

      // Respetar preferencia del usuario (default: true)
      if (data.user?.emailNotifications === false) continue;

      const email  = data.user?.email;
      const name   = data.user?.name || 'estudiante';
      const streak = data.stats?.streak || 0;
      const freezes = data.inventory?.streakFreezes || 0;

      if (!email) continue;

      try {
        await transporter.sendMail({
          from:    `"NetLearn" <${process.env.GMAIL_USER}>`,
          to:      email,
          subject: `🔥 Tu racha de ${streak} días acaba hoy, ${name}`,
          html:    buildStreakReminderHtml(name, streak, freezes),
          text:    `Hola ${name},\n\nLlevas ${streak} días de racha en NetLearn. Entra hoy y completa una lección para no perderla: https://netlearn.net`,
        });
        console.log(`📧 Recordatorio enviado a: ${email} (racha: ${streak})`);
        sent++;
      } catch (e) {
        console.error(`Error enviando recordatorio a ${email}:`, e);
      }
    }

    console.log(`✅ sendDailyReminders: ${sent} recordatorios enviados.`);
  }
);

// =============================================================================
//  ⑮ sendVerificationEmail
//  Callable: genera el link de verificación de correo con Admin SDK
//  y envía un email HTML de marca NetLearn desde Gmail SMTP.
//
//  Variables de entorno requeridas en functions/.env:
//    GMAIL_USER=netlearnapp@gmail.com
//    GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
// =============================================================================

function buildVerificationHtml(verifyLink) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verifica tu correo – NetLearn</title>
</head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0"
             style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#049FD9 0%,#1B3B5F 100%);padding:36px 40px;text-align:center;">
            <div style="color:#ffffff;font-size:28px;font-weight:800;letter-spacing:-0.5px;">NetLearn</div>
            <div style="color:rgba(255,255,255,0.80);font-size:13px;margin-top:4px;letter-spacing:1px;text-transform:uppercase;">
              Conecta con el Conocimiento
            </div>
          </td>
        </tr>

        <!-- Icon -->
        <tr>
          <td style="padding:36px 40px 0;text-align:center;">
            <div style="display:inline-block;background:#e8f5fd;border-radius:50%;width:72px;height:72px;line-height:72px;font-size:36px;">
              📧
            </div>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:24px 40px 8px;text-align:center;">
            <h1 style="margin:0 0 12px;font-size:24px;font-weight:700;color:#1B3B5F;">
              Verifica tu correo electrónico
            </h1>
            <p style="margin:0 0 8px;font-size:15px;color:#475569;line-height:1.6;">
              Gracias por registrarte en <strong>NetLearn</strong>. Solo falta un paso para activar tu cuenta.
            </p>
            <p style="margin:0 0 28px;font-size:15px;color:#475569;line-height:1.6;">
              Haz clic en el botón de abajo para verificar tu correo. El enlace expira en <strong>24 horas</strong>.
            </p>
          </td>
        </tr>

        <!-- Button -->
        <tr>
          <td style="padding:0 40px 32px;text-align:center;">
            <a href="${verifyLink}"
               style="display:inline-block;background:linear-gradient(135deg,#049FD9 0%,#1B3B5F 100%);
                      color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;
                      padding:16px 36px;border-radius:12px;
                      box-shadow:0 4px 15px rgba(4,159,217,0.35);">
              ✅ Verificar mi correo
            </a>
          </td>
        </tr>

        <!-- Note -->
        <tr>
          <td style="padding:0 40px 24px;text-align:center;">
            <p style="font-size:13px;color:#94a3b8;margin:0;">
              Si no creaste una cuenta en NetLearn, puedes ignorar este correo con seguridad.
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
            <p style="margin:0;font-size:12px;color:#94a3b8;">
              © 2026 NetLearn ·
              <a href="mailto:netlearnapp@gmail.com" style="color:#049FD9;text-decoration:none;">
                netlearnapp@gmail.com
              </a>
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

exports.sendVerificationEmail = onCall(
  {
    region: 'us-central1',
    cors: ALLOWED_ORIGINS
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Debes iniciar sesión para verificar tu correo.');
    }

    const uid = request.auth.uid;

    // Rate limit: máx. 3 solicitudes por UID cada 10 minutos
    await assertRateLimit(`verifyEmail:${uid}`, 3, 600);

    // Obtener datos del usuario desde Firebase Auth
    let userRecord;
    try {
      userRecord = await admin.auth().getUser(uid);
    } catch (e) {
      throw new HttpsError('not-found', 'Usuario no encontrado.');
    }

    const email = userRecord.email;
    if (!email) {
      throw new HttpsError('invalid-argument', 'El usuario no tiene correo electrónico registrado.');
    }

    // Si ya está verificado no es necesario reenviar
    if (userRecord.emailVerified) {
      return { success: true, alreadyVerified: true };
    }

    // Generar el link oficial de verificación con Admin SDK
    // (Firebase valida el token automáticamente cuando el usuario lo abre)
    let verifyLink;
    try {
      verifyLink = await admin.auth().generateEmailVerificationLink(email, {
        url: 'https://netlearn.net'  // Redirige aquí tras verificar
      });
    } catch (e) {
      console.error('Error generando link de verificación:', e);
      throw new HttpsError('internal', 'No se pudo generar el enlace de verificación.');
    }

    // Enviar desde Gmail SMTP
    const transporter = getMailTransporter();
    try {
      await transporter.sendMail({
        from: `"NetLearn" <${process.env.GMAIL_USER}>`,
        to: email,
        subject: 'Verifica tu correo en NetLearn ✅',
        html: buildVerificationHtml(verifyLink),
        text: `Verifica tu cuenta en NetLearn:\n\n${verifyLink}\n\nEl enlace expira en 24 horas.`,
      });

      console.log(`📧 Correo de verificación enviado a: ${email}`);
      return { success: true, alreadyVerified: false };

    } catch (mailErr) {
      console.error('Error enviando correo de verificación:', mailErr);
      throw new HttpsError('internal', 'No se pudo enviar el correo de verificación.');
    }
  }
);

// ═════════════════════════════════════════════════════════════════════════════
//  ⑯ getLeaderboard
//  Callable: obtiene el ranking global de los top 20 usuarios.
// ═════════════════════════════════════════════════════════════════════════════

exports.getLeaderboard = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  // Requiere sesión: evita scraping anónimo del ranking y elimina la clave de
  // rate limit compartida `leaderboard:anon` (un atacante podía agotarla y
  // bloquear el ranking para todos los visitantes no autenticados).
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Debes iniciar sesión para ver el ranking.');
  }

  try {
    const uid = request.auth.uid;

    await assertRateLimit(`leaderboard:${uid}`, 15, 60);

    // Fetch top 20 users by points
    const usersSnapshot = await db.collection('users')
      .orderBy('stats.points', 'desc')
      .limit(20)
      .get();

    const leaderboard = [];
    let currentUserInTop20 = false;

    const todayLb = new Date().toISOString().split('T')[0];
    const MS_PER_DAY = 86400000;

    usersSnapshot.forEach(doc => {
      const data = doc.data();
      const stats = data.stats || {};
      const user = data.user || {};
      const inventory = data.inventory || {};
      const isCurrentUser = uid === doc.id;
      if (isCurrentUser) currentUserInTop20 = true;

      // Calcular racha efectiva: si el usuario lleva 2+ días sin entrar
      // y no tiene congeladores suficientes, mostrar 0
      let effectiveStreak = stats.streak || 0;
      const lastLoginDate = stats.lastLoginDate || null;
      if (effectiveStreak > 0 && lastLoginDate && lastLoginDate < todayLb) {
        const daysSince = Math.round(
          (new Date(todayLb).getTime() - new Date(lastLoginDate).getTime()) / MS_PER_DAY
        );
        if (daysSince > 1) {
          const daysMissed = daysSince - 1;
          const freezes = inventory.streakFreezes || 0;
          if (freezes < daysMissed) effectiveStreak = 0;
        }
      }

      // No exponer el uid de otros usuarios — el cliente solo necesita
      // nombre, puntos y la marca isCurrentUser.
      leaderboard.push({
        name: user.name || 'Usuario Anónimo',
        points: stats.points ?? 0,
        streak: effectiveStreak,
        isPro: user.plan === 'pro',
        isCurrentUser
      });
    });

    // Si el usuario autenticado no está en el top 20, obtener su posición real
    let currentUserRank = null;
    if (uid && !currentUserInTop20) {
      try {
        const userSnap = await db.collection('users').doc(uid).get();
        if (userSnap.exists) {
          const userData = userSnap.data();
          const userPoints = userData.stats?.points ?? 0;

          // Contar cuántos usuarios tienen más puntos para calcular la posición
          const aboveSnap = await db.collection('users')
            .where('stats.points', '>', userPoints)
            .get();

          currentUserRank = {
            name: userData.user?.name || 'Tú',
            points: userPoints,
            isPro: userData.user?.plan === 'pro',
            isCurrentUser: true,
            position: aboveSnap.size + 1
          };
        }
      } catch (e) {
        console.warn('No se pudo calcular la posición del usuario:', e.message);
      }
    }

    return { success: true, leaderboard, currentUserRank };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    console.error('Error obteniendo leaderboard:', e);
    throw new HttpsError('internal', 'Error obteniendo la tabla de líderes.');
  }
});
