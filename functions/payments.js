const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
require('dotenv').config();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { Client, Environment, LogLevel, OrdersController } = require('@paypal/paypal-server-sdk');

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
    'nodes_500': {
        name: 'Paquete Básico - 500 Nodos',
        price: 0.99,
        type: 'nodes',
        amount: 500
    },
    'nodes_2000': {
        name: 'Paquete Avanzado - 2000 Nodos',
        price: 2.99,
        type: 'nodes',
        amount: 2000
    },
    'nodes_5000': {
        name: 'Paquete Experto - 5000 Nodos',
        price: 4.99,
        type: 'nodes',
        amount: 5000
    }
};

exports.createCheckoutSession = onCall({ region: 'us-central1' }, async (request) => {
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'Debes iniciar sesión para realizar una compra.');
    }

    const uid = request.auth.uid;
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
                success_url: `${process.env.FRONTEND_URL}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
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
            // Crear orden de PayPal
            const request = {
                body: {
                    intent: 'CAPTURE',
                    purchaseUnits: [
                        {
                            amount: {
                                currencyCode: 'USD',
                                value: product.price.toString(),
                            },
                            description: product.name,
                            customId: JSON.stringify({
                                uid: uid,
                                productId: productId,
                                type: product.type,
                                amount: product.amount || 0
                            })
                        },
                    ],
                    applicationContext: {
                        returnUrl: `${process.env.FRONTEND_URL}/?payment=success`,
                        cancelUrl: `${process.env.FRONTEND_URL}/?payment=cancel`,
                        userAction: 'PAY_NOW'
                    }
                }
            };

            const response = await ordersController.createOrder(request);
            const order = response.result;
            
            // Encontrar el link de aprobación
            const approveLink = order.links.find(link => link.rel === 'approve');
            
            if (!approveLink) {
                throw new Error('No se encontró el link de aprobación de PayPal');
            }

            return { url: approveLink.href, orderId: order.id };
        }
    } catch (error) {
        console.error('Error al crear sesión de pago:', error);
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
        console.error(`⚠️  Webhook signature verification failed.`, err.message);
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
                await userRef.update({
                    'user.plan': 'pro',
                    'user.proSince': Date.now()
                });
                console.log(`⭐ Plan Pro activado para uid: ${uid} vía Stripe`);
            } else if (type === 'nodes') {
                // Usar FieldValue.increment para evitar condiciones de carrera
                await userRef.update({
                    'stats.nodes': admin.firestore.FieldValue.increment(amount)
                });
                console.log(`💎 ${amount} Nodos añadidos a uid: ${uid} vía Stripe`);
            }
        } catch (error) {
            console.error('Error actualizando Firestore desde Stripe Webhook:', error);
            return res.status(500).send('Error actualizando base de datos');
        }
    }

    // Retornar un 200 para confirmar recepción
    res.json({received: true});
});

// ═════════════════════════════════════════════════════════════════════════════
//  Webhook de PayPal
// ═════════════════════════════════════════════════════════════════════════════

const crypto = require('crypto');

exports.paypalWebhook = onRequest({ region: 'us-central1' }, async (req, res) => {
    // 1. Verificar la firma del webhook de PayPal (simplificado para el ejemplo)
    // En producción, debes usar la API de PayPal para verificar la firma:
    // https://developer.paypal.com/docs/api/webhooks/v1/#verify-webhook-signature_post
    
    const event = req.body;

    if (event.event_type === 'CHECKOUT.ORDER.APPROVED') {
        const orderId = event.resource.id;
        
        try {
            // Capturar el pago
            const request = {
                id: orderId,
                prefer: 'return=representation'
            };
            
            const captureResponse = await ordersController.captureOrder(request);
            const body = captureResponse.result;
            
            if (body.status === 'COMPLETED') {
                // Extraer metadata del custom_id
                const customId = body.purchaseUnits[0].customId;
                if (customId) {
                    const metadata = JSON.parse(customId);
                    const uid = metadata.uid;
                    const type = metadata.type;
                    const amount = parseInt(metadata.amount, 10);

                    const userRef = db.collection('users').doc(uid);
                    
                    if (type === 'subscription') {
                        await userRef.update({
                            'user.plan': 'pro',
                            'user.proSince': Date.now()
                        });
                        console.log(`⭐ Plan Pro activado para uid: ${uid} vía PayPal`);
                    } else if (type === 'nodes') {
                        await userRef.update({
                            'stats.nodes': admin.firestore.FieldValue.increment(amount)
                        });
                        console.log(`💎 ${amount} Nodos añadidos a uid: ${uid} vía PayPal`);
                    }
                }
            }
        } catch (error) {
            console.error('Error capturando orden de PayPal:', error);
            return res.status(500).send('Error procesando pago de PayPal');
        }
    }

    res.status(200).send('OK');
});
