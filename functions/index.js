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

    // Extraer nombre del displayName o de la parte local del email
    let baseName = displayName || (email ? email.split('@')[0] : `usuario_${uid.slice(0, 6)}`);
    let finalName = baseName;

    try {
        // Check uniqueness
        const nameTaken = await db.collection('users').where('user.name', '==', baseName).limit(1).get();
        if (!nameTaken.empty) {
            finalName = `${baseName}_${Math.floor(Math.random() * 10000)}`;
        }
    } catch (e) {
        console.warn(`No se pudo verificar unicidad del nombre para ${uid}`, e);
    }

    const data = defaultData(finalName, email);

    try {
        const docRef = db.collection('users').doc(uid);
        // Usar create() en lugar de set() para que falle si el documento ya existe.
        // Esto evita condiciones de carrera donde el cliente y la Cloud Function
        // intentan crear el documento al mismo tiempo.
        await docRef.create(data);
        console.log(`✅ Doc Firestore creado para: ${email} (${uid}) con nombre ${finalName}`);
    } catch (e) {
        if (e.code === 6) { // ALREADY_EXISTS
            console.log(`ℹ️  Doc ya existe para ${email} (${uid}), saltando creación.`);
        } else {
            console.error(`❌ Error al crear doc para ${uid}:`, e);
        }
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
        await db.collection('users').doc(uid).delete();
        console.log(`🗑️  Doc Firestore eliminado para: ${email} (${uid})`);
    } catch (e) {
        console.error(`❌ Error al eliminar doc para ${uid}:`, e);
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

    // ── VALIDAR PAGO CON PROVEEDOR ────────────────────────────────────────
    // TODO: Reemplaza esta sección con tu proveedor real (Stripe, PayPal, etc.)
    //
    // Ejemplo con Stripe:
    //   const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    //   const paymentIntent = await stripe.paymentIntents.retrieve(paymentToken);
    //   if (paymentIntent.status !== 'succeeded') {
    //       throw new HttpsError('failed-precondition', 'El pago no fue confirmado.');
    //   }
    //
    // Por ahora validamos con un token de prueba:
    const VALID_TEST_TOKEN = 'netlearn_test_pro_token';
    if (paymentToken !== VALID_TEST_TOKEN) {
        throw new HttpsError('failed-precondition', 'Token de pago inválido o no confirmado.');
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

        await userRef.update({
            'user.plan':      'pro',
            'user.proSince':  Date.now()
        });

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

// ═════════════════════════════════════════════════════════════════════════════
//  ⑤ checkUsernameAvailability
//  Callable: verifica si un nombre de usuario ya está en uso.
//  Permite a los clientes validar nombres sin tener permisos de lectura globales.
// ═════════════════════════════════════════════════════════════════════════════

exports.checkUsernameAvailability = onCall({ region: 'us-central1' }, async (request) => {
    const username = request.data?.username;
    if (!username || typeof username !== 'string') {
        throw new HttpsError('invalid-argument', 'Se requiere un nombre de usuario válido.');
    }

    try {
        const snap = await db.collection('users')
            .where('user.name', '==', username)
            .limit(1)
            .get();
        
        return { available: snap.empty };
    } catch (e) {
        console.error('Error al verificar disponibilidad de nombre:', e);
        throw new HttpsError('internal', 'Error interno al verificar nombre.');
    }
});

// ═════════════════════════════════════════════════════════════════════════════
//  ⑥ getUserEmailByUsername
//  Callable: obtiene el email asociado a un nombre de usuario para el login.
//  Permite iniciar sesión con nombre de usuario sin exponer todos los emails.
// ═════════════════════════════════════════════════════════════════════════════

exports.getUserEmailByUsername = onCall({ region: 'us-central1' }, async (request) => {
    const username = request.data?.username;
    if (!username || typeof username !== 'string') {
        throw new HttpsError('invalid-argument', 'Se requiere un nombre de usuario válido.');
    }

    try {
        const snap = await db.collection('users')
            .where('user.name', '==', username)
            .limit(1)
            .get();
        
        if (snap.empty) {
            return { found: false };
        }
        
        const email = snap.docs[0].data().user?.email;
        return { found: true, email: email };
    } catch (e) {
        console.error('Error al buscar email por nombre de usuario:', e);
        throw new HttpsError('internal', 'Error interno al buscar usuario.');
    }
});

// ═════════════════════════════════════════════════════════════════════════════
//  ⑦ createCheckoutSession
//  Callable: crea una sesión de pago con Stripe o PayPal.
// ═════════════════════════════════════════════════════════════════════════════

const payments = require('./payments');
exports.createCheckoutSession = payments.createCheckoutSession;
exports.stripeWebhook = payments.stripeWebhook;
exports.paypalWebhook = payments.paypalWebhook;
