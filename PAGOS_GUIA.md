# Guía de Integración de Pagos (Stripe y PayPal)

Se ha implementado la arquitectura base para procesar pagos de forma segura utilizando **Firebase Cloud Functions**, **Stripe** y **PayPal**.

## Arquitectura

El flujo de pago utiliza el patrón de **Checkout Sessions** y **Webhooks**:

1. **Frontend (`app.js`)**: El usuario selecciona un plan (Pro) o un paquete de nodos y hace clic en pagar.
2. **Cloud Function (`createCheckoutSession`)**: El frontend llama a esta función, la cual se comunica con Stripe o PayPal para crear una sesión de pago segura.
3. **Redirección**: La función devuelve una URL a la que el frontend redirige al usuario. El usuario ingresa sus datos de pago en la página alojada por Stripe o PayPal.
4. **Retorno**: Tras el pago (o cancelación), el usuario es redirigido de vuelta a NetLearn (`/?payment=success` o `/?payment=cancel`).
5. **Webhook (`stripeWebhook` / `paypalWebhook`)**: Stripe o PayPal envían una notificación (webhook) al servidor (Cloud Functions) confirmando que el pago fue exitoso.
6. **Actualización de Base de Datos**: El webhook verifica la firma de seguridad y actualiza el documento del usuario en Firestore (otorgando el plan Pro o sumando los nodos).

## Archivos Modificados/Creados

*   `functions/payments.js`: Contiene toda la lógica de pagos (`createCheckoutSession`, `stripeWebhook`, `paypalWebhook`).
*   `functions/index.js`: Exporta las funciones de `payments.js` para que Firebase las despliegue.
*   `functions/.env`: Archivo para almacenar las claves secretas (no se sube al repositorio).
*   `app.js`: Se actualizaron las funciones `processPayment` y `processNodesPayment` para llamar a la Cloud Function. Se añadió `checkPaymentStatus` para manejar el retorno a la página.

## Pasos para Completar la Integración

Para que los pagos funcionen en producción, debes realizar los siguientes pasos:

### 1. Configurar Cuentas de Desarrollador

*   **Stripe**: Crea una cuenta en [Stripe](https://stripe.com/) y obtén tus claves de prueba (Test API keys).
*   **PayPal**: Crea una cuenta en [PayPal Developer](https://developer.paypal.com/) y crea una App para obtener tu `Client ID` y `Client Secret`.

### 2. Configurar Variables de Entorno

Abre el archivo `functions/.env` y reemplaza los valores de prueba con tus claves reales:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_WEBHOOK_ID=...  # ID del webhook en el PayPal Developer Dashboard
FRONTEND_URL=https://tu-dominio.com # URL de tu aplicación en producción
```

*Nota: Para obtener el `STRIPE_WEBHOOK_SECRET`, configura un endpoint de webhook en el dashboard de Stripe apuntando a la URL de tu Cloud Function `stripeWebhook`.*

*Para obtener el `PAYPAL_WEBHOOK_ID`, ve a tu App en el PayPal Developer Dashboard → Webhooks, crea el endpoint y copia el **Webhook ID** que aparece en el listado (no es la URL, es el ID alfanumérico).*

### 3. Desplegar las Cloud Functions

Una vez configuradas las variables, despliega las funciones a Firebase:

```bash
cd functions
firebase deploy --only functions
```

### 4. Configurar Webhooks en los Dashboards

*   **Stripe**: Ve a Developers > Webhooks y añade un endpoint apuntando a la URL de tu función `stripeWebhook` (ej. `https://us-central1-tu-proyecto.cloudfunctions.net/stripeWebhook`). Selecciona el evento `checkout.session.completed`.
*   **PayPal**: Ve a tu App en el Developer Dashboard, añade un Webhook apuntando a la URL de tu función `paypalWebhook` y selecciona el evento `Checkout order approved`.

### 5. Pruebas

Utiliza las tarjetas de prueba de Stripe y las cuentas Sandbox de PayPal para realizar compras de prueba y verificar que la base de datos se actualiza correctamente.
