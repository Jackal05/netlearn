/**
 * scripts/seed-emulator.js — Crea usuarios de prueba en los Firebase Emulators
 * ─────────────────────────────────────────────────────────────────────────────
 * Uso (con los emuladores corriendo):  node scripts/seed-emulator.js
 *
 * Crea (idempotente) un usuario principal de prueba ya verificado + algunos
 * usuarios dummy para poblar el leaderboard. NO toca producción: usa el Admin
 * SDK apuntado a los emuladores vía las variables de entorno de abajo.
 * ─────────────────────────────────────────────────────────────────────────────
 */

process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';

const path = require('path');
const admin = require(path.join(__dirname, '..', 'functions', 'node_modules', 'firebase-admin'));

admin.initializeApp({ projectId: 'netlearn-net-f0a15' });
const auth = admin.auth();
const db = admin.firestore();

const SCHEMA_VERSION = 1;

function userDoc(name, email, over = {}) {
    return {
        user: {
            name, email,
            joinedDate: Date.now(), lastLogin: Date.now(),
            hasTakenPlacementTest: true,   // salta el placement → entra directo al dashboard
            plan: 'free', nameChanges: 0, emailNotifications: true,
            ...(over.user || {}),
        },
        stats: {
            points: 0, nodes: 500, streak: 0, lives: 5,
            nextLifeRegen: null, lastLoginDate: null,
            ...(over.stats || {}),
        },
        progress: {
            completedLessons: [], placementUnlockedLessons: [],
            unlockedModules: [0], claimedAchievements: [],
            ...(over.progress || {}),
        },
        inventory: { streakFreezes: 0, xpMultiplierActiveUntil: null, ...(over.inventory || {}) },
        meta: { version: SCHEMA_VERSION },
    };
}

async function ensureUser(email, password, name, over = {}) {
    let u;
    try { u = await auth.getUserByEmail(email); }
    catch { u = await auth.createUser({ email, password, displayName: name }); }
    await auth.updateUser(u.uid, { emailVerified: true });
    await db.collection('users').doc(u.uid).set(userDoc(name, email, over), { merge: true });
    await db.collection('usernames').doc(name).set({ uid: u.uid, reservedAt: Date.now() });
    return u.uid;
}

(async () => {
    const before = await auth.listUsers();
    console.log(`\nUsuarios existentes antes del seed: ${before.users.length}`);
    before.users.forEach(u => console.log('  -', u.email, '| verificado:', u.emailVerified));

    // Usuario principal — con progreso para que el modal de Logros tenga tarjetas reclamables
    const mainUid = await ensureUser('tester@example.test', 'Test1234', 'tester', {
        stats: { points: 250, nodes: 1200, streak: 3, lastLoginDate: new Date().toISOString().split('T')[0] },
        progress: { completedLessons: [1, 2, 3, 4] },  // Módulo 1 completo
    });

    // Usuarios dummy para poblar el Leaderboard (uno Pro legacy para ver la corona)
    await ensureUser('ana_dev@example.test', 'Test1234', 'ana_dev', { user: { plan: 'pro' }, stats: { points: 980, streak: 12 } });
    await ensureUser('carlos99@example.test', 'Test1234', 'carlos99', { stats: { points: 540, streak: 5 } });
    await ensureUser('lucia_net@example.test', 'Test1234', 'lucia_net', { stats: { points: 320, streak: 2 } });

    const after = await auth.listUsers();
    console.log(`\nUsuarios tras el seed: ${after.users.length}`);
    after.users.forEach(u => console.log('  -', u.email, '| uid:', u.uid, '| verif:', u.emailVerified));

    const snap = await db.collection('users').doc(mainUid).get();
    console.log('\nDoc Firestore del tester (stats):', JSON.stringify(snap.data().stats));
    console.log('\n✅ Listo. Inicia sesión con:');
    console.log('   email:    tester@example.test');
    console.log('   usuario:  tester');
    console.log('   password: Test1234');
    process.exit(0);
})().catch(e => { console.error('\n❌ SEED ERROR:', e); process.exit(1); });
