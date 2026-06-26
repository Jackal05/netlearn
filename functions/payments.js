const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');
require('dotenv').config();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { Client, Environment, LogLevel, OrdersController } = require('@paypal/paypal-server-sdk');
const { Logtail } = require('@logtail/node');
const { ALLOWED_ORIGINS, assertRateLimit } = require('./security');

// ═══════════════════════════════════════════════════════════════════════
//  LOGGER — Better Stack (Logtail)
// ═══════════════════════════════════════════════════════════════════════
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

// Configuración de PayPal
const paypalClient = new Client({
    clientCredentialsAuthCredentials: {
        oAuthClientId: process.env.PAYPAL_CLIENT_ID,
        oAuthClientSecret: process.env.PAYPAL_CLIENT_SECRET
    },
    timeout: 0,
    environment: Environment.Production, // Producción activa
    logging: {
        logLevel: LogLevel.Info,
        logRequest: { logBody: true },
        logResponse: { logHeaders: true },
    },
});
const ordersController = new OrdersController(paypalClient);

const db = admin.firestore();

// Precios y productos
const PRODUCTS = {
    'nodes_250': {
        name: 'Paquete Básico - 250 Nodos',
        price: 0.99,
        type: 'nodes',
        amount: 250
    },
    'nodes_800': {
        name: 'Paquete Avanzado - 800 Nodos',
        price: 2.99,
        type: 'nodes',
        amount: 800
    },
    'nodes_1500': {
        name: 'Paquete Experto - 1500 Nodos',
        price: 4.99,
        type: 'nodes',
        amount: 1500
    }
};

exports.createCheckoutSession = onCall({ region: 'us-central1', cors: ALLOWED_ORIGINS }, async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Debes iniciar sesión para realizar una compra.');
    }

    const uid = request.auth.uid;

    // Rate limit: evita que un usuario genere decenas de sesiones de Stripe o
    // suscripciones PayPal pendientes (abuso de recursos y ruido en los dashboards).
    await assertRateLimit(`checkout:${uid}`, 10, 600);

    const { productId, provider } = request.data;

    if (!productId || !PRODUCTS[productId]) {
        throw new HttpsError('invalid-argument', 'Producto no válido.');
    }

    if (!provider || !['stripe', 'paypal'].includes(provider)) {
        throw new HttpsError('invalid-argument', 'Proveedor de pago no válido.');
    }

    const product = PRODUCTS[productId];
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado.');
    }

    const userEmail = userSnap.data().user?.email;

    try {
        if (provider === 'stripe') {
            // Crear sesión de Stripe
            const session = await stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                customer_email: userEmail,
                line_items: [
                    {
                        price_data: {
                            currency: 'usd',
                            product_data: {
                                name: product.name,
                            },
                            unit_amount: Math.round(product.price * 100), // Stripe usa centavos
                        },
                        quantity: 1,
                    },
                ],
                mode: 'payment',
                success_url: `${process.env.FRONTEND_URL}/?payment=success&type=${product.type}&session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${process.env.FRONTEND_URL}/?payment=cancel`,
                metadata: {
                    uid: uid,
                    productId: productId,
                    type: product.type,
                    amount: product.amount || 0
                }
            });

            return { url: session.url, sessionId: session.id };

        } else if (provider === 'paypal') {
            // ── Pago único vía PayPal Orders API (paquetes de Nodos) ─────
            const orderReq = {
                body: {
                    intent: 'CAPTURE',
                    purchaseUnits: [{
                        amount: { currencyCode: 'USD', value: product.price.toString() },
                        description: product.name,
                        customId: JSON.stringify({
                            uid, productId, type: product.type, amount: product.amount || 0,
                        }),
                    }],
                    applicationContext: {
                        returnUrl: `${process.env.FRONTEND_URL}/?payment=success&type=nodes`,
                        cancelUrl: `${process.env.FRONTEND_URL}/?payment=cancel`,
                        userAction: 'PAY_NOW',
                    },
                },
            };
            const response = await ordersController.createOrder(orderReq);
            const order = response.result;
            const approveLink = order.links.find(link => link.rel === 'approve');
            if (!approveLink) throw new Error('No se encontró el link de aprobación de PayPal');
            return { url: approveLink.href, orderId: order.id };
        }
    } catch (error) {
        logger.error('Error al crear sesión de pago', { uid, productId, provider, error: error?.message });
        throw new HttpsError('internal', 'Error al procesar la solicitud de pago.');
    }
});

// ═════════════════════════════════════════════════════════════════════════════
//  Webhook de Stripe
// ═════════════════════════════════════════════════════════════════════════════

exports.stripeWebhook = onRequest({ region: 'us-central1' }, async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
        event = stripe.webhooks.constructEvent(req.rawBody, sig, endpointSecret);
    } catch (err) {
        logger.error('Stripe webhook: signature verification failed', { error: err.message });
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Manejar el evento
    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;

        // Recuperar metadata
        const uid = session.metadata.uid;
        const type = session.metadata.type;
        const amount = parseInt(session.metadata.amount, 10);

        try {
            const userRef = db.collection('users').doc(uid);

            if (type === 'nodes') {
                // Anti-replay: verificar que este session_id no haya sido procesado antes.
                // Stripe puede reenviar webhooks por reintentos — sin esto se acreditarían nodos dobles.
                const usedRef = db.collection('_usedPayments').doc(session.id);
                const usedSnap = await usedRef.get();
                if (!usedSnap.exists) {
                    const batch = db.batch();
                    batch.update(userRef, { 'stats.nodes': FieldValue.increment(amount) });
                    batch.set(usedRef, { uid, redeemedAt: Date.now(), type: 'nodes', source: 'stripe' });
                    await batch.commit();
                    logger.info('Nodos añadidos via Stripe', { uid, amount, sessionId: session.id });
                } else {
                    logger.warn('Webhook Stripe duplicado ignorado', { sessionId: session.id, uid });
                }
            }
        } catch (error) {
            logger.error('Error actualizando Firestore desde Stripe Webhook', { error: error?.message, eventType: event.type });
            return res.status(500).send('Error actualizando base de datos');
        }
    }

    // Retornar un 200 para confirmar recepción
    res.json({ received: true });
});

// ═════════════════════════════════════════════════════════════════════════════
//  Webhook de PayPal
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Obtiene un token OAuth de PayPal usando Client Credentials.
 * @returns {Promise<string>} access_token
 */
async function getPayPalAccessToken() {
    const credentials = Buffer.from(
        `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
    ).toString('base64');

    const response = await fetch(
        'https://api-m.paypal.com/v1/oauth2/token',
        {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${credentials}`,
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: 'grant_type=client_credentials',
        }
    );

    if (!response.ok) {
        throw new Error(`Error obteniendo token OAuth de PayPal: ${response.status}`);
    }

    const data = await response.json();
    return data.access_token;
}

/**
 * Verifica la firma del webhook de PayPal usando la API oficial.
 * https://developer.paypal.com/docs/api/webhooks/v1/#verify-webhook-signature_post
 *
 * @param {Object} headers  Headers de la petición HTTP
 * @param {Object} body     Body del evento (ya parseado)
 * @returns {Promise<boolean>}
 */
async function verifyPayPalWebhookSignature(headers, body) {
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;
    if (!webhookId) {
        throw new Error('PAYPAL_WEBHOOK_ID no configurado en variables de entorno.');
    }

    const accessToken = await getPayPalAccessToken();

    const verifyPayload = {
        auth_algo: headers['paypal-auth-algo'],
        cert_url: headers['paypal-cert-url'],
        transmission_id: headers['paypal-transmission-id'],
        transmission_sig: headers['paypal-transmission-sig'],
        transmission_time: headers['paypal-transmission-time'],
        webhook_id: webhookId,
        webhook_event: body,
    };

    const verifyResponse = await fetch(
        'https://api.paypal.com/v1/notifications/verify-webhook-signature',
        {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(verifyPayload),
        }
    );

    if (!verifyResponse.ok) {
        throw new Error(`Error en la API de verificación de PayPal: ${verifyResponse.status}`);
    }

    const result = await verifyResponse.json();
    return result.verification_status === 'SUCCESS';
}

exports.paypalWebhook = onRequest({ region: 'us-central1' }, async (req, res) => {
    // 1. Verificar la firma del webhook usando la API oficial de PayPal
    let signatureValid;
    try {
        signatureValid = await verifyPayPalWebhookSignature(req.headers, req.body);
    } catch (verifyErr) {
        logger.error('Error verificando firma del webhook de PayPal', { error: verifyErr.message });
        return res.status(500).send('Error interno al verificar la firma del webhook.');
    }

    if (!signatureValid) {
        logger.warn('Webhook de PayPal rechazado: firma inválida');
        return res.status(400).send('Webhook Error: firma inválida.');
    }

    const event = req.body;

    try {
        // ── Paquetes de Nodos (pago único, Orders API) ────────────────────────
        if (event.event_type === 'CHECKOUT.ORDER.APPROVED') {
            const orderId = event.resource.id;
            const usedRef = db.collection('_usedPayments').doc(`paypal_order_${orderId}`);

            // Anti-replay: PayPal reenvía webhooks. Sin esta marca, una
            // re-entrega del evento acreditaba los nodos por segunda vez.
            const usedSnap = await usedRef.get();
            if (usedSnap.exists) {
                logger.warn('Webhook PayPal (order) duplicado ignorado', { orderId });
            } else {
                let body = null;
                try {
                    const captureResponse = await ordersController.captureOrder({
                        id: orderId,
                        prefer: 'return=representation',
                    });
                    body = captureResponse.result;
                } catch (capErr) {
                    // ORDER_ALREADY_CAPTURED: la orden ya fue capturada en un intento
                    // anterior. Responder 200 — devolver 500 hacía que PayPal
                    // reintentara el webhook indefinidamente.
                    if (/ALREADY_CAPTURED/i.test(capErr?.message || '') || capErr?.statusCode === 422) {
                        logger.warn('Orden PayPal ya capturada previamente', { orderId });
                        return res.status(200).send('OK');
                    }
                    throw capErr;
                }

                if (body && body.status === 'COMPLETED') {
                    const customId = body.purchaseUnits[0].customId;
                    if (customId) {
                        const meta = JSON.parse(customId);
                        const amount = parseInt(meta.amount, 10);
                        if (meta.type === 'nodes' && meta.uid && Number.isFinite(amount) && amount > 0) {
                            const batch = db.batch();
                            batch.update(db.collection('users').doc(meta.uid), {
                                'stats.nodes': FieldValue.increment(amount),
                            });
                            batch.set(usedRef, { uid: meta.uid, redeemedAt: Date.now(), type: 'nodes', source: 'paypal' });
                            await batch.commit();
                            logger.info('Nodos añadidos via PayPal', { uid: meta.uid, amount, orderId });
                        }
                    }
                }
            }
        }

    } catch (error) {
        logger.error('Error procesando webhook de PayPal', { error: error?.message, eventType: event?.event_type });
        return res.status(500).send('Error procesando webhook');
    }

    res.status(200).send('OK');
});
