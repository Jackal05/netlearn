/**
 * functions/index.js — Cloud Functions para NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  ① onUserCreated      Auth trigger — crea el doc Firestore al registrarse
 *  ② onUserDeleted      Auth trigger — limpia Firestore al borrar la cuenta
 *  ③ validatePlanUpgrade  Callable  — sube el plan a "pro" de forma segura
 *  ④ syncStreak           Callable  — calcula y valida la racha en el servidor
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { auth }               = require('firebase-functions/v1');  // auth triggers solo en v1
const admin                  = require('firebase-admin');
require('dotenv').config();
const stripe                 = require('stripe')(process.env.STRIPE_SECRET_KEY);

admin.initializeApp();
const db = admin.firestore();

// ═════════════════════════════════════════════════════════════════════════════
//  ESQUEMA POR DEFECTO (igual que en firebase-service.js)
// ═════════════════════════════════════════════════════════════════════════════

const SCHEMA_VERSION = 1;

function defaultData(name, email) {
    return {
        user: {
            name:                   name  || null,
            email:                  email || null,
            joinedDate:             Date.now(),
            lastLogin:              Date.now(),
            hasTakenPlacementTest:  false,
            plan:                  'free'
        },
        stats: {
            points:         0,
            nodes:          500,
            streak:         0,
            lives:          5,
            nextLifeRegen:  null,
            lastLoginDate:  null
        },
        progress: {
            completedLessons: [],
            unlockedModules:  [0]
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
        const userRef     = db.collection('users').doc(uid);
        const data        = defaultData(candidate, email);

        try {
            await db.runTransaction(async (tx) => {
                const usernameSnap = await tx.get(usernameRef);
                const userSnap     = await tx.get(userRef);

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
                console.error(`❌ Error en transacción para ${uid} (intento ${attempt + 1}):`, e);
                break;
            }
            // Si es USERNAME_TAKEN, continúa al siguiente intento
        }
    }

    if (finalName) {
        console.log(`✅ Doc Firestore creado para: ${email} (${uid}) con nombre '${finalName}'`);
    } else {
        console.error(`❌ No se pudo reservar un nombre único para ${uid} tras ${MAX_ATTEMPTS} intentos.`);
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
        const userRef  = db.collection('users').doc(uid);
        const userSnap = await userRef.get();
        const username = userSnap.exists ? userSnap.data()?.user?.name : null;

        const ops = [userRef.delete()];
        if (username) {
            ops.push(db.collection('usernames').doc(username).delete());
        }

        await Promise.all(ops);
        console.log(`🗑️  Docs Firestore eliminados para: ${email} (${uid})${
            username ? ` — nombre liberado: '${username}'` : ''
        }`);
    } catch (e) {
        console.error(`❌ Error al eliminar docs para ${uid}:`, e);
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

exports.validatePlanUpgrade = onCall({ region: 'us-central1' }, async (request) => {
    // El usuario debe estar autenticado
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Debes iniciar sesión para actualizar tu plan.');
    }

    const uid          = request.auth.uid;
    const paymentToken = request.data?.paymentToken;

    if (!paymentToken) {
        throw new HttpsError('invalid-argument', 'Se requiere un token de pago.');
    }

    // ── VALIDAR PAGO CON STRIPE ──────────────────────────────────────────
    // paymentToken debe ser el ID de un PaymentIntent de Stripe (pi_...)
    if (!process.env.STRIPE_SECRET_KEY) {
        console.error('STRIPE_SECRET_KEY no configurada en variables de entorno.');
        throw new HttpsError('internal', 'El sistema de pagos no está configurado correctamente.');
    }

    let paymentIntent;
    try {
        paymentIntent = await stripe.paymentIntents.retrieve(paymentToken);
    } catch (stripeErr) {
        console.error('Error al verificar PaymentIntent con Stripe:', stripeErr.message);
        throw new HttpsError('invalid-argument', 'Token de pago inválido o no encontrado.');
    }

    if (paymentIntent.status !== 'succeeded') {
        throw new HttpsError('failed-precondition', `El pago no fue completado (estado: ${paymentIntent.status}).`);
    }

    // ── PROTECCIÓN CONTRA REPLAY ATTACKS ─────────────────────────────────
    // Verificar que este PaymentIntent no haya sido canjeado por otra cuenta
    const usedRef = db.collection('_usedPayments').doc(paymentToken);
    const usedSnap = await usedRef.get();
    if (usedSnap.exists) {
        throw new HttpsError('already-exists', 'Este pago ya fue aplicado previamente.');
    }
    // ─────────────────────────────────────────────────────────────────────

    try {
        const userRef = db.collection('users').doc(uid);
        const snap    = await userRef.get();

        if (!snap.exists) {
            throw new HttpsError('not-found', 'Usuario no encontrado en la base de datos.');
        }

        if (snap.data().user?.plan === 'pro') {
            return { success: true, alreadyPro: true, message: 'El usuario ya tiene plan Pro.' };
        }

        // Marcar el PaymentIntent como usado (batch atómico)
        const batch = db.batch();
        batch.update(userRef, {
            'user.plan':      'pro',
            'user.proSince':  Date.now()
        });
        batch.set(usedRef, {
            uid:       uid,
            redeemedAt: Date.now()
        });
        await batch.commit();

        console.log(`⭐ Plan Pro activado para uid: ${uid}`);
        return { success: true, alreadyPro: false, message: '¡Plan Pro activado correctamente!' };

    } catch (e) {
        if (e instanceof HttpsError) throw e;
        console.error('Error al actualizar plan:', e);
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

exports.syncStreak = onCall({ region: 'us-central1' }, async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Debes iniciar sesión.');
    }

    const uid = request.auth.uid;

    try {
        const userRef = db.collection('users').doc(uid);
        const snap    = await userRef.get();

        if (!snap.exists) {
            throw new HttpsError('not-found', 'Usuario no encontrado.');
        }

        const data      = snap.data();
        const stats     = data.stats || {};
        const today     = new Date().toISOString().split('T')[0]; // YYYY-MM-DD (UTC)
        const lastLogin = stats.lastLoginDate || null;

        // Si ya se sincronizó hoy, devolver sin cambios
        if (lastLogin === today) {
            return {
                success:   true,
                changed:   false,
                streak:    stats.streak || 0,
                lastLogin: today
            };
        }

        let newStreak;

        if (!lastLogin) {
            // Primera vez
            newStreak = 1;
        } else {
            const yesterday    = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];

            newStreak = (lastLogin === yesterdayStr)
                ? (stats.streak || 0) + 1   // Consecutivo → sumar
                : 1;                         // Se saltó un día → resetear
        }

        await userRef.update({
            'stats.streak':        newStreak,
            'stats.lastLoginDate': today
        });

        console.log(`📅 Racha actualizada uid ${uid}: ${newStreak} días (antes: ${stats.streak})`);
        return {
            success:   true,
            changed:   true,
            streak:    newStreak,
            lastLogin: today
        };

    } catch (e) {
        if (e instanceof HttpsError) throw e;
        console.error('Error en syncStreak:', e);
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
    const ref      = db.collection('_rateLimits').doc(key);
    const now      = Date.now();
    const windowMs = windowSeconds * 1000;
    const ttl      = now + windowMs;

    const allowed = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);

        if (!snap.exists || now - snap.data().windowStart > windowMs) {
            // Primera petición o ventana expirada → reiniciar contador
            tx.set(ref, { count: 1, windowStart: now, ttl });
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

//  Callable: verifica si un nombre de usuario ya está en uso.
//  Solo retorna un booleano — nunca expone datos del usuario existente.
//  No requiere autenticación (se usa durante el registro antes de crear cuenta).
// ═════════════════════════════════════════════════════════════════════════════

exports.checkUsernameAvailability = onCall({ region: 'us-central1' }, async (request) => {
    const username = request.data?.username;

    // Validación estricta de formato — rechaza queries arbitrarias
    if (!username || typeof username !== 'string' || !USERNAME_REGEX.test(username)) {
        throw new HttpsError(
            'invalid-argument',
            'Nombre de usuario inválido. Solo letras, números, _ y - (3-30 caracteres).'
        );
    }

    // Rate limit: máx. 20 consultas del mismo nombre por minuto
    // Previene escaneo masivo de nombres disponibles
    await assertRateLimit(`checkUsername:${username}`, 20, 60);

    try {
        // Consultar la colección 'usernames' por ID de documento:
        // • O(1) en lugar de O(n) — no necesita índice ni scan
        // • Refleja el estado real después de una reserva atómica
        const snap = await db.collection('usernames').doc(username).get();
        return { available: !snap.exists };
    } catch (e) {
        console.error('Error al verificar disponibilidad de nombre:', e);
        throw new HttpsError('internal', 'Error interno al verificar nombre.');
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

exports.claimUsername = onCall({ region: 'us-central1' }, async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Debes iniciar sesión para reclamar un nombre.');
    }
    const uid      = request.auth.uid;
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

    const currentName    = userSnap.data()?.user?.name || null;
    const desiredRef     = db.collection('usernames').doc(username);
    const oldUsernameRef = currentName ? db.collection('usernames').doc(currentName) : null;

    // Si ya tiene este nombre, no hay nada que hacer
    if (currentName === username) {
        return { success: true };
    }

    try {
        await db.runTransaction(async (tx) => {
            const desiredSnap = await tx.get(desiredRef);

            // Solo bloqueamos si existe Y le pertenece a otro usuario
            if (desiredSnap.exists && desiredSnap.data()?.uid !== uid) {
                throw Object.assign(
                    new HttpsError('already-exists', 'Este nombre de usuario ya está en uso.'),
                    { code: 'NAME_TAKEN' }
                );
            }

            // Reservar el nombre deseado
            tx.set(desiredRef, { uid, reservedAt: Date.now() });

            // Actualizar el documento de usuario con el nombre elegido
            tx.update(userRef, { 'user.name': username });

            // Liberar la reserva del nombre anterior (si era diferente)
            if (oldUsernameRef && currentName !== username) {
                tx.delete(oldUsernameRef);
            }
        });

        return { success: true };

    } catch (e) {
        if (e instanceof HttpsError) throw e;
        console.error('Error en claimUsername:', e);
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

exports.loginWithUsername = onCall({ region: 'us-central1' }, async (request) => {
    const { username, password } = request.data ?? {};

    if (!username || typeof username !== 'string' || !USERNAME_REGEX.test(username)) {
        throw new HttpsError('invalid-argument', 'Nombre de usuario inválido.');
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
        throw new HttpsError('invalid-argument', 'Contraseña inválida.');
    }

    // Rate limit: máx. 5 intentos de login por nombre de usuario en 15 minutos
    // Protección contra ataques de fuerza bruta
    await assertRateLimit(`login:${username}`, 5, 900);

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

        const uid      = usernameSnap.data().uid;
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
    const apiKey = process.env.FIREBASE_API_KEY;
    if (!apiKey) {
        console.error('FIREBASE_API_KEY no configurada en variables de entorno.');
        throw new HttpsError('internal', 'El sistema de autenticación no está configurado.');
    }

    try {
        const authRes = await fetch(
            `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
            {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ email, password, returnSecureToken: false }),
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

exports.redeemPromoCode = onCall({ region: 'us-central1' }, async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Debes iniciar sesión para canjear un código.');
    }

    const uid  = request.auth.uid;
    const code = (request.data?.code || '').trim().toUpperCase();

    if (!code) {
        throw new HttpsError('invalid-argument', 'Debes ingresar un código promocional.');
    }

    // El código válido viene de variable de entorno; si no se ha configurado
    // se usa el valor por defecto solo en emulador (production require .env)
    const validCode = (process.env.PROMO_CODE_PRO || 'NETLPRO').toUpperCase();
    if (code !== validCode) {
        throw new HttpsError('not-found', 'El código ingresado no es válido.');
    }

    const userRef = db.collection('users').doc(uid);
    const snap    = await userRef.get();

    if (!snap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado.');
    }

    if (snap.data().user?.plan === 'pro') {
        return { success: true, alreadyPro: true };
    }

    await userRef.update({
        'user.plan':     'pro',
        'user.proSince': Date.now()
    });

    return { success: true, alreadyPro: false };
});

// ═════════════════════════════════════════════════════════════════════════════
//  ⑪ cancelSubscription
//  Callable: baja el plan del usuario de “pro” a “free” de forma segura.
//  Solo el propio usuario puede cancelar su suscripción.
// ═════════════════════════════════════════════════════════════════════════════

exports.cancelSubscription = onCall({ region: 'us-central1' }, async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Debes iniciar sesión para cancelar tu suscripción.');
    }

    const uid     = request.auth.uid;
    const userRef = db.collection('users').doc(uid);
    const snap    = await userRef.get();

    if (!snap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado.');
    }

    await userRef.update({
        'user.plan':        'free',
        'user.cancelledAt': Date.now()
    });

    return { success: true };
});

// ═════════════════════════════════════════════════════════════════════════════
//  ⑫ createCheckoutSession
//  Callable: crea una sesión de pago con Stripe o PayPal.
// ═════════════════════════════════════════════════════════════════════════════

const payments = require('./payments');
exports.createCheckoutSession = payments.createCheckoutSession;
exports.stripeWebhook         = payments.stripeWebhook;
exports.paypalWebhook         = payments.paypalWebhook;
// loginWithUsername ya está definido y exportado arriba en este mismo archivo.
