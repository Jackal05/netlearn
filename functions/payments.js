const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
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
    'pro_monthly': {
        name: 'NetLearn Pro (Mensual)',
        price: 4.99,
        type: 'subscription'
    },
    'pro_annual': {
        name: 'NetLearn Pro (Anual)',
        price: 39.99,
        type: 'subscription'
    },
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

// ═════════════════════════════════════════════════════════════════════════════
//  Plan IDs de PayPal — se crean automáticamente en el primer uso
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Crea (si no existen) el Product y los 2 Billing Plans de PayPal,
 * los guarda en Firestore `config/paypal` y los devuelve.
 * Idempotente: lecturas posteriores devuelven los IDs ya almacenados.
 */
async function initPayPalPlans() {
    const configRef = db.collection('config').doc('paypal');
    const snap = await configRef.get();
    if (snap.exists) {
        const d = snap.data();
        if (d.monthlyPlanId && d.annualPlanId) return d;
    }

    logger.info('Inicializando Plans de PayPal por primera vez');
    const token = await getPayPalAccessToken();

    // 1. Product
    const productRes = await fetch('https://api-m.paypal.com/v1/catalogs/products', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: 'NetLearn Pro',
            description: 'Acceso ilimitado a todos los cursos y contenido premium de NetLearn',
            type: 'SERVICE',
            category: 'EDUCATIONAL_AND_TEXTBOOKS',
        }),
    });
    const productData = await productRes.json();
    if (!productData.id) throw new Error(`PayPal product creation failed: ${JSON.stringify(productData)}`);
    const paypalProductId = productData.id;

    // 2. Plan Mensual
    const monthlyRes = await fetch('https://api-m.paypal.com/v1/billing/plans', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            product_id: paypalProductId,
            name: 'NetLearn Pro – Mensual',
            status: 'ACTIVE',
            billing_cycles: [{
                frequency: { interval_unit: 'MONTH', interval_count: 1 },
                tenure_type: 'REGULAR',
                sequence: 1,
                total_cycles: 0,
                pricing_scheme: { fixed_price: { value: '4.99', currency_code: 'USD' } },
            }],
            payment_preferences: {
                auto_bill_outstanding: true,
                setup_fee_failure_action: 'CONTINUE',
                payment_failure_threshold: 3,
            },
        }),
    });
    const monthlyData = await monthlyRes.json();
    if (!monthlyData.id) throw new Error(`PayPal monthly plan creation failed: ${JSON.stringify(monthlyData)}`);

    // 3. Plan Anual
    const annualRes = await fetch('https://api-m.paypal.com/v1/billing/plans', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            product_id: paypalProductId,
            name: 'NetLearn Pro – Anual',
            status: 'ACTIVE',
            billing_cycles: [{
                frequency: { interval_unit: 'YEAR', interval_count: 1 },
                tenure_type: 'REGULAR',
                sequence: 1,
                total_cycles: 0,
                pricing_scheme: { fixed_price: { value: '39.99', currency_code: 'USD' } },
            }],
            payment_preferences: {
                auto_bill_outstanding: true,
                setup_fee_failure_action: 'CONTINUE',
                payment_failure_threshold: 3,
            },
        }),
    });
    const annualData = await annualRes.json();
    if (!annualData.id) throw new Error(`PayPal annual plan creation failed: ${JSON.stringify(annualData)}`);

    const config = {
        paypalProductId,
        monthlyPlanId: monthlyData.id,
        annualPlanId: annualData.id,
        createdAt: Date.now(),
    };
    await configRef.set(config);
    logger.info('Plans de PayPal creados y guardados', { paypalProductId: config.paypalProductId, monthlyPlanId: config.monthlyPlanId, annualPlanId: config.annualPlanId });
    return config;
}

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
                mode: 'payment', // Cambiar a 'subscription' si es necesario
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
            if (product.type === 'subscription') {
                // ── Suscripción recurrente vía PayPal Billing API ─────────────
                const plans = await initPayPalPlans();
                const planId = productId === 'pro_annual' ? plans.annualPlanId : plans.monthlyPlanId;
                const ppToken = await getPayPalAccessToken();

                const subRes = await fetch('https://api-m.paypal.com/v1/billing/subscriptions', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${ppToken}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        plan_id: planId,
                        custom_id: `${uid}|${productId}`,
                        subscriber: { email_address: userEmail || '' },
                        application_context: {
                            return_url: `${process.env.FRONTEND_URL}/?payment=success&type=subscription`,
                            cancel_url: `${process.env.FRONTEND_URL}/?payment=cancel`,
                            user_action: 'SUBSCRIBE_NOW',
                            payment_method: {
                                payer_selected: 'PAYPAL',
                                payee_preferred: 'IMMEDIATE_PAYMENT_REQUIRED',
                            },
                        },
                    }),
                });
                const sub = await subRes.json();
                if (!sub.id) throw new Error(`Error creando suscripción PayPal: ${JSON.stringify(sub)}`);

                const approveLink = sub.links.find(l => l.rel === 'approve');
                if (!approveLink) throw new Error('No se encontró el link de aprobación de PayPal');

                return { url: approveLink.href, subscriptionId: sub.id };

            } else {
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

            if (type === 'subscription') {
                // Anti-replay: Stripe reintenta webhooks — sin esto, una re-entrega
                // tardía reiniciaría proSince/proExpiresAt con la fecha del reintento.
                const usedRef = db.collection('_usedPayments').doc(session.id);
                const usedSnap = await usedRef.get();
                if (usedSnap.exists) {
                    logger.warn('Webhook Stripe (subscription) duplicado ignorado', { sessionId: session.id, uid });
                } else {
                    const productId = session.metadata.productId;
                    const isAnnual = productId === 'pro_annual';
                    const proSince = Date.now();
                    const proExpiresAt = proSince + (isAnnual ? 365 : 30) * 24 * 60 * 60 * 1000;
                    const batch = db.batch();
                    batch.update(userRef, {
                        'user.plan': 'pro',
                        'user.proSince': proSince,
                        'user.proExpiresAt': proExpiresAt,
                        'user.productId': productId || 'pro_annual',
                        'user.paymentProvider': 'stripe',
                    });
                    batch.set(usedRef, { uid, redeemedAt: Date.now(), type: 'subscription', source: 'stripe' });
                    await batch.commit();
                    logger.info('Plan Pro activado via Stripe', { uid, productId, proExpiresAt: new Date(proExpiresAt).toISOString() });
                }
            } else if (type === 'nodes') {
                // Anti-replay: verificar que este session_id no haya sido procesado antes.
                // Stripe puede reenviar webhooks por reintentos — sin esto se acreditarían nodos dobles.
                const usedRef = db.collection('_usedPayments').doc(session.id);
                const usedSnap = await usedRef.get();
                if (!usedSnap.exists) {
                    const batch = db.batch();
                    batch.update(userRef, { 'stats.nodes': admin.firestore.FieldValue.increment(amount) });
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
                                'stats.nodes': admin.firestore.FieldValue.increment(amount),
                            });
                            batch.set(usedRef, { uid: meta.uid, redeemedAt: Date.now(), type: 'nodes', source: 'paypal' });
                            await batch.commit();
                            logger.info('Nodos añadidos via PayPal', { uid: meta.uid, amount, orderId });
                        }
                    }
                }
            }
        }

        // ── Suscripción activada (primer cobro aprobado) ──────────────────────
        else if (event.event_type === 'BILLING.SUBSCRIPTION.ACTIVATED') {
            const sub = event.resource;
            const [uid, productId] = (sub.custom_id || '').split('|');
            if (uid && productId) {
                const isAnnual = productId === 'pro_annual';
                const userRef = db.collection('users').doc(uid);
                const userSnap = await userRef.get();
                const currentExp = userSnap.exists ? (userSnap.data().user?.proExpiresAt || 0) : 0;
                const proSince = Date.now();
                // max(): si el evento llega duplicado o tarde (tras renovaciones),
                // no retrocede una expiración ya extendida.
                const proExpiresAt = Math.max(currentExp, proSince + (isAnnual ? 365 : 30) * 24 * 60 * 60 * 1000);
                await userRef.update({
                    'user.plan': 'pro',
                    'user.proSince': proSince,
                    'user.proExpiresAt': proExpiresAt,
                    'user.productId': productId,
                    'user.paymentProvider': 'paypal',
                    'user.paypalSubscriptionId': sub.id,
                });
                logger.info('Suscripción PayPal activada', { uid, productId, subscriptionId: sub.id, proExpiresAt: new Date(proExpiresAt).toISOString() });
            }
        }

        // ── Renovación automática (ambos posibles eventos de PayPal) ──────────
        else if (event.event_type === 'PAYMENT.SALE.COMPLETED' ||
            event.event_type === 'BILLING.SUBSCRIPTION.PAYMENT.COMPLETED') {
            // PAYMENT.SALE.COMPLETED usa billing_agreement_id
            // BILLING.SUBSCRIPTION.PAYMENT.COMPLETED usa id dentro de billing_info
            const subscriptionId =
                event.resource.billing_agreement_id ||
                event.resource.id ||
                null;
            if (subscriptionId) {
                const snap = await db.collection('users')
                    .where('user.paypalSubscriptionId', '==', subscriptionId)
                    .limit(1)
                    .get();
                if (!snap.empty) {
                    const userDoc = snap.docs[0];
                    const productId = userDoc.data().user?.productId || 'pro_monthly';
                    const isAnnual = productId === 'pro_annual';
                    const cycleMs = (isAnnual ? 365 : 30) * 24 * 60 * 60 * 1000;
                    const currentExp = userDoc.data().user?.proExpiresAt || 0;
                    // max(actual, ahora + ciclo): idempotente ante webhooks duplicados
                    // y corrige el doble crédito del primer cobro — antes ACTIVATED
                    // daba 30 días y el primer PAYMENT.SALE.COMPLETED sumaba otros 30
                    // (60 días por un solo pago mensual).
                    const newExpiry = Math.max(currentExp, Date.now() + cycleMs);
                    await userDoc.ref.update({
                        'user.plan': 'pro',
                        'user.proExpiresAt': newExpiry,
                    });
                    logger.info('Renovación PayPal procesada', { subscriptionId, newExpiry: new Date(newExpiry).toISOString() });
                }
            }
        }

        // ── Suscripción cancelada / suspendida por PayPal ─────────────────────
        else if (event.event_type === 'BILLING.SUBSCRIPTION.CANCELLED' ||
            event.event_type === 'BILLING.SUBSCRIPTION.SUSPENDED') {
            const subscriptionId = event.resource.id;
            const snap = await db.collection('users')
                .where('user.paypalSubscriptionId', '==', subscriptionId)
                .limit(1)
                .get();
            if (!snap.empty) {
                await snap.docs[0].ref.update({
                    'user.plan': 'free',
                    'user.proSince': null,
                    'user.proExpiresAt': null,
                    'user.productId': null,
                    'user.paymentProvider': null,
                    'user.paypalSubscriptionId': null,
                });
                logger.info('Suscripción PayPal cancelada/suspendida', { eventType: event.event_type, subscriptionId });
            }
        }

    } catch (error) {
        logger.error('Error procesando webhook de PayPal', { error: error?.message, eventType: event?.event_type });
        return res.status(500).send('Error procesando webhook');
    }

    res.status(200).send('OK');
});
