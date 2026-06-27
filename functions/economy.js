/**
 * functions/economy.js — Economía server-authoritative
 * ─────────────────────────────────────────────────────────────────────────────
 * Mitigación de H-1 (economía manipulable desde el cliente).
 *
 * Antes, el cliente escribía stats.points / stats.nodes / completedLessons /
 * claimedAchievements / inventory directamente en Firestore, y las reglas solo
 * validaban rangos. Cualquiera podía darse 10M de nodos (que se venden por dinero
 * real), dominar el leaderboard o reclamar logros sin cumplir la condición.
 *
 * Ahora esos campos son **inmutables desde el cliente** (ver firestore.rules) y
 * solo se modifican aquí, vía Admin SDK, con validación y de forma idempotente:
 *
 *   • completeLessonReward  — acredita puntos (acotados al máximo de la lección)
 *                             y nodos una sola vez por lección.
 *   • claimAchievementReward — verifica la condición del logro server-side.
 *   • purchaseStoreItem      — descuenta nodos y aplica el efecto comprado.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { ALLOWED_ORIGINS, assertRateLimit } = require('./security');
const { NODES_PER_LESSON, LESSON_META, MODULE_LESSONS } = require('./lessons-meta');

const { FieldValue } = require('firebase-admin/firestore');

const db = admin.firestore();

// ── Definición de logros (debe coincidir con achievements.js del cliente) ──────
function moduleComplete(completed, moduleNum) {
  const ids = MODULE_LESSONS[moduleNum] || [];
  return ids.length > 0 && ids.every(id => completed.includes(id));
}

const ACHIEVEMENTS = {
  first_lesson: { reward: 50,   check: (d) => (d.completed.length) >= 1 },
  streak_3:     { reward: 100,  check: (d) => d.streak >= 3 },
  streak_7:     { reward: 300,  check: (d) => d.streak >= 7 },
  accumulator:  { reward: 150,  check: (d) => d.nodes >= 1000 },
  module_1:     { reward: 500,  check: (d) => moduleComplete(d.completed, 1) },
  module_2:     { reward: 800,  check: (d) => moduleComplete(d.completed, 2) },
  module_3:     { reward: 1000, check: (d) => moduleComplete(d.completed, 3) },
  module_4:     { reward: 1500, check: (d) => moduleComplete(d.completed, 4) },
};

// ── Catálogo de la tienda (precios fijos server-side) ──────────────────────────
const STORE_ITEMS = {
  streak_freeze: {
    cost: 200,
    apply: (updates) => { updates['inventory.streakFreezes'] = FieldValue.increment(1); },
  },
  xp_multiplier: {
    cost: 150,
    apply: (updates) => { updates['inventory.xpMultiplierActiveUntil'] = Date.now() + 24 * 60 * 60 * 1000; },
  },
  life_recharge: {
    cost: 100,
    apply: (updates) => { updates['stats.lives'] = 5; updates['stats.nextLifeRegen'] = null; },
  },
};

// ═════════════════════════════════════════════════════════════════════════════
//  completeLessonReward
// ═════════════════════════════════════════════════════════════════════════════
exports.completeLessonReward = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debes iniciar sesión.');
  const uid = request.auth.uid;

  // BUG FIX: normalizar lessonId a entero. LESSON_META["1"] y LESSON_META[1]
  // resuelven igual, pero completedLessons.includes() y arrayUnion() distinguen
  // tipos: enviar "1" y luego 1 acreditaba la misma lección dos veces y
  // contaminaba completedLessons con strings que el cliente no reconoce.
  const lessonId = Number(request.data?.lessonId);
  const pointsClaimed = Number(request.data?.pointsClaimed);

  if (!Number.isInteger(lessonId)) throw new HttpsError('invalid-argument', 'Lección no válida.');
  const meta = LESSON_META[lessonId];
  if (!meta) throw new HttpsError('invalid-argument', 'Lección no válida.');
  if (!Number.isFinite(pointsClaimed) || pointsClaimed < 0) {
    throw new HttpsError('invalid-argument', 'Puntos no válidos.');
  }

  // Rate limit holgado: un usuario completa pocas lecciones por sesión.
  await assertRateLimit(`completeLesson:${uid}`, 40, 600);

  const userRef = db.collection('users').doc(uid);

  try {
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) throw new HttpsError('not-found', 'Usuario no encontrado.');
      const data = snap.data();

      // Lección premium: solo usuarios Pro reciben recompensa.
      if (meta.requiresPro && data.user?.plan !== 'pro') {
        throw new HttpsError('permission-denied', 'Esta lección requiere plan Pro.');
      }

      const completed = data.progress?.completedLessons || [];
      if (completed.includes(lessonId)) {
        // Idempotente: ya completada → no se vuelve a acreditar.
        return { alreadyCompleted: true, points: data.stats?.points ?? 0, nodes: data.stats?.nodes ?? 0 };
      }

      // Acotar los puntos al máximo teórico de la lección (×2 si el multiplicador
      // XP está activo). Impide reportar millones de puntos.
      const multActive = (data.inventory?.xpMultiplierActiveUntil || 0) > Date.now();
      const cap = meta.maxPoints * (multActive ? 2 : 1);
      const pointsAwarded = Math.min(Math.floor(pointsClaimed), cap);

      tx.update(userRef, {
        'stats.points': FieldValue.increment(pointsAwarded),
        'stats.nodes': FieldValue.increment(NODES_PER_LESSON),
        'progress.completedLessons': FieldValue.arrayUnion(lessonId),
      });

      return {
        alreadyCompleted: false,
        pointsAwarded,
        nodesAwarded: NODES_PER_LESSON,
        points: (data.stats?.points ?? 0) + pointsAwarded,
        nodes: (data.stats?.nodes ?? 0) + NODES_PER_LESSON,
      };
    });

    return { success: true, ...result };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    console.error('completeLessonReward error:', e);
    throw new HttpsError('internal', 'No se pudo registrar la lección.');
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  claimAchievementReward
// ═════════════════════════════════════════════════════════════════════════════
exports.claimAchievementReward = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debes iniciar sesión.');
  const uid = request.auth.uid;

  const achievementId = request.data?.achievementId;
  const ach = ACHIEVEMENTS[achievementId];
  if (!ach) throw new HttpsError('invalid-argument', 'Logro no válido.');

  await assertRateLimit(`claimAch:${uid}`, 30, 600);

  const userRef = db.collection('users').doc(uid);

  try {
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) throw new HttpsError('not-found', 'Usuario no encontrado.');
      const data = snap.data();

      const claimed = data.progress?.claimedAchievements || [];
      if (claimed.includes(achievementId)) {
        return { alreadyClaimed: true, nodes: data.stats?.nodes ?? 0 };
      }

      // Verificar la condición del logro contra los datos REALES del servidor.
      const ctx = {
        completed: data.progress?.completedLessons || [],
        streak: data.stats?.streak || 0,
        nodes: data.stats?.nodes || 0,
      };
      if (!ach.check(ctx)) {
        throw new HttpsError('failed-precondition', 'Aún no cumples la condición de este logro.');
      }

      tx.update(userRef, {
        'stats.nodes': FieldValue.increment(ach.reward),
        'progress.claimedAchievements': FieldValue.arrayUnion(achievementId),
      });

      return { alreadyClaimed: false, reward: ach.reward, nodes: (data.stats?.nodes ?? 0) + ach.reward };
    });

    return { success: true, ...result };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    console.error('claimAchievementReward error:', e);
    throw new HttpsError('internal', 'No se pudo reclamar el logro.');
  }
});

// ═════════════════════════════════════════════════════════════════════════════
//  purchaseStoreItem
// ═════════════════════════════════════════════════════════════════════════════
exports.purchaseStoreItem = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Debes iniciar sesión.');
  const uid = request.auth.uid;

  const itemType = request.data?.itemType;
  const item = STORE_ITEMS[itemType];
  if (!item) throw new HttpsError('invalid-argument', 'Artículo no válido.');

  await assertRateLimit(`purchase:${uid}`, 30, 600);

  const userRef = db.collection('users').doc(uid);

  try {
    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) throw new HttpsError('not-found', 'Usuario no encontrado.');
      const data = snap.data();

      const currentNodes = data.stats?.nodes ?? 0;
      if (currentNodes < item.cost) {
        throw new HttpsError('failed-precondition', `Nodos insuficientes. Necesitas ${item.cost}, tienes ${currentNodes}.`);
      }

      const updates = { 'stats.nodes': FieldValue.increment(-item.cost) };
      item.apply(updates);
      tx.update(userRef, updates);

      return { remaining: currentNodes - item.cost };
    });

    return { success: true, ...result };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    console.error('purchaseStoreItem error:', e);
    throw new HttpsError('internal', 'No se pudo completar la compra.');
  }
});
