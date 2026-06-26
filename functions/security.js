/**
 * functions/security.js — Utilidades de seguridad compartidas
 * ─────────────────────────────────────────────────────────────────────────────
 * Centraliza CORS, rate limiting y obtención de IP del cliente para que tanto
 * index.js como payments.js usen la misma implementación (antes el rate limiter
 * vivía solo en index.js y createCheckoutSession quedaba sin protección).
 * ─────────────────────────────────────────────────────────────────────────────
 */

const admin = require('firebase-admin');
const { Timestamp } = require('firebase-admin/firestore');
const { HttpsError } = require('firebase-functions/v2/https');

const db = admin.firestore();

// Orígenes permitidos para todas las funciones callable (CORS)
const ALLOWED_ORIGINS = [
  'https://netlearn.net',
  'https://netlearn-net-f0a15.web.app'
];

/**
 * Rate limiter de ventana deslizante respaldado por Firestore (_rateLimits/{key}).
 * Atómico (runTransaction). Lanza HttpsError('resource-exhausted') al superar el límite.
 * Los documentos llevan `expiresAt` (Timestamp) para la política TTL de Firestore.
 */
async function assertRateLimit(key, maxRequests, windowSeconds) {
  const ref = db.collection('_rateLimits').doc(key);
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const expiresAt = Timestamp.fromMillis(now + windowMs);

  const allowed = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);

    if (!snap.exists || now - snap.data().windowStart > windowMs) {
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
 * Devuelve la IP del cliente de una petición onCall (v2 / Cloud Run).
 *
 * SEGURIDAD: `X-Forwarded-For` tiene el formato `<cliente>, <proxies…>, <LB de Google>`.
 * El PRIMER valor lo controla el cliente (es spoofeable), así que tomarlo permitía
 * evadir el rate limit por IP simplemente rotando esa cabecera. Google ANTEPONE el
 * IP real de conexión al final de la lista; por eso usamos el ÚLTIMO valor, que la
 * infraestructura de Google añade y el cliente no puede falsificar.
 */
function getClientIp(request) {
  try {
    const raw = request.rawRequest;
    const fwd = raw?.headers?.['x-forwarded-for'];
    let ip = 'unknown';
    if (typeof fwd === 'string' && fwd.length) {
      const parts = fwd.split(',').map(s => s.trim()).filter(Boolean);
      ip = parts[parts.length - 1] || raw?.ip || 'unknown';
    } else if (raw?.ip) {
      ip = raw.ip;
    }
    // Firestore no permite '/' en IDs de documento
    return ip.replace(/\//g, '_');
  } catch (_) {
    return 'unknown';
  }
}

module.exports = { ALLOWED_ORIGINS, assertRateLimit, getClientIp };
