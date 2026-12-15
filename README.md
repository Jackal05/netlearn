# NetLearn

Plataforma web gamificada para aprender redes de computadoras con lecciones interactivas, ejercicios y progreso sincronizado.

**Sitio del proyecto:** [netlearn.net](https://netlearn.net)

## Contenido y funciones

- 4 módulos con 19 lecciones y 192 ejercicios: teoría, opción múltiple y respuesta de texto.
- Prueba inicial de 20 preguntas para orientar el recorrido.
- Progreso, vidas, rachas, logros, ranking y modo oscuro.
- Inicio de sesión con correo o Google, verificación de correo y recuperación de contraseña.
- La formación no requiere suscripción. Se pueden comprar paquetes opcionales de nodos; los pagos son de una sola vez y se procesan con Stripe o PayPal.

## Tecnologías

- Frontend estático: HTML, CSS y JavaScript sin framework ni proceso de compilación.
- Firebase Authentication, Firestore y Firebase Hosting.
- Firebase Cloud Functions con Node.js 22.
- Stripe y PayPal para compras opcionales de nodos.

## Estructura

    index.html, reset-password.html   páginas de la aplicación
    styles.css, login.css             estilos
    app.js, auth.js, game.js, ui.js    inicio, autenticación, lecciones e interfaz
    lessons.js, placement.js          contenido y prueba inicial
    firebase-config.js                configuración del SDK web
    firebase-service.js               acceso a datos y servicios Firebase
    store.js, profile.js              tienda de nodos y perfil
    achievements.js, leaderboard.js   logros y ranking
    notifications.js, notify.js       notificaciones
    csp-bindings.js                   enlaces de eventos compatibles con CSP
    functions/                        Cloud Functions, pagos y economía
    firestore.rules                   reglas de seguridad de Firestore
    functions/.env.example            plantilla de variables de entorno
    scripts/, tests/                  herramientas y pruebas del proyecto

## Arquitectura

La aplicación carga sus módulos JavaScript desde index.html. firebase-service.js mantiene el estado del usuario y sincroniza los cambios con Firestore. Las Cloud Functions manejan operaciones que requieren autoridad del servidor, como el registro, la racha, recompensas, ranking y procesamiento de pagos. Las reglas de Firestore restringen las escrituras del cliente.

Los webhooks de Stripe y PayPal acreditan los nodos después de validar el pago y evitan procesar la misma compra dos veces.

## Seguridad

- Las reglas de Firestore protegen los campos controlados por el servidor y las colecciones internas.
- Las operaciones sensibles de Cloud Functions aplican límites de frecuencia.
- Los webhooks de pago validan los eventos y evitan acreditar una compra más de una vez.
- El contenido HTML de teoría se sanitiza antes de mostrarse; la política CSP de scripts no permite código inline.
## Desarrollo local

Requisitos: Node.js 22+, Firebase CLI y un proyecto de Firebase configurado.

    git clone https://github.com/Jackal05/netlearn.git
    cd netlearn
    npm install --prefix functions

Copia functions/.env.example a functions/.env y completa las variables necesarias para los servicios que vayas a usar. No publiques .env ni credenciales reales.

    # Aplicación web con Firebase Hosting local
    firebase serve

    # Emuladores configurados en firebase.json
    firebase emulators:start

    # Suite de pruebas del proyecto
    node tests/run-tests.js

Para desplegar servicios de forma individual:

    firebase deploy --only hosting
    firebase deploy --only functions
    firebase deploy --only firestore:rules

## Contribuciones

1. Crea un fork y una rama para tu cambio.
2. Mantén los comentarios en español y sigue el estilo JavaScript existente.
3. Abre un pull request con una descripción del cambio.

## Licencia

Este repositorio no incluye actualmente un archivo LICENSE.
