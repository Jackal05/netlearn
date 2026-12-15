# Guía de pagos de paquetes de nodos

NetLearn permite comprar paquetes de nodos con pagos únicos mediante Stripe o PayPal. No hay suscripciones ni compra de un plan Pro. Los nodos se acreditan en la cuenta después de que el servidor confirma el pago.

## Flujo

1. store.js solicita el checkout para el paquete seleccionado.
2. La Cloud Function createCheckoutSession en functions/payments.js crea una sesión de Stripe o una orden de PayPal.
3. El usuario completa el pago con el proveedor y vuelve a NetLearn.
4. El proveedor notifica el resultado a stripeWebhook o paypalWebhook.
5. El webhook valida el evento y acredita los nodos en Firestore. Los identificadores procesados se registran para evitar acreditar una compra dos veces.

Los productos y sus montos se definen en functions/payments.js; las opciones disponibles en la interfaz están en store.js. Si cambias los paquetes, revisa ambos lugares.

## Variables de entorno

Copia functions/.env.example a functions/.env y completa las credenciales correspondientes. El archivo .env está excluido del repositorio y no debe compartirse.

- STRIPE_SECRET_KEY: clave privada de Stripe.
- STRIPE_WEBHOOK_SECRET: secreto de firma del endpoint de Stripe.
- PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET: credenciales de la aplicación de PayPal.
- PAYPAL_WEBHOOK_ID: identificador del webhook de PayPal.
- FRONTEND_URL: URL pública de NetLearn, sin barra final.
- GMAIL_USER y GMAIL_APP_PASSWORD: envío de correos de autenticación.
- WEBAPP_API_KEY: clave web de Firebase que usa el inicio de sesión por nombre de usuario.
- BETTER_STACK_TOKEN: opcional, para registro externo de errores.

No uses credenciales reales en ejemplos, issues o pull requests.

## Configurar los webhooks

Después de desplegar las Cloud Functions, configura los endpoints de los proveedores. La URL sigue el formato:

    https://us-central1-<PROJECT_ID>.cloudfunctions.net/<FUNCTION_NAME>

- **Stripe:** endpoint stripeWebhook, evento checkout.session.completed.
- **PayPal:** endpoint paypalWebhook, evento CHECKOUT.ORDER.APPROVED. Copia el ID del webhook a PAYPAL_WEBHOOK_ID.

Despliega las funciones desde la raíz del repositorio:

    firebase deploy --only functions

**PayPal usa actualmente el entorno Production**, configurado en functions/payments.js. Para probar con Sandbox, cambia el entorno en el código y usa credenciales y webhooks de Sandbox antes de desplegar.
