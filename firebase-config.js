/**
 * firebase-config.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Configuración de Firebase para NetLearn.
 *
 * PASOS PARA COMPLETAR:
 *  1. Ve a https://console.firebase.google.com
 *  2. Crea un proyecto nuevo (ej: "netlearn-app")
 *  3. En la consola del proyecto → Configuración del proyecto (⚙️) → Tus Apps
 *  4. Haz clic en "</>" para agregar una app web
 *  5. Copia los valores de firebaseConfig y pégalos aquí abajo
 *  6. Activa los servicios:
 *       • Authentication  → Proveedor: Correo electrónico / contraseña
 *       • Firestore       → Crear base de datos → Modo producción
 *
 * NOTA SOBRE SEGURIDAD DE LA API KEY (INFORMATIVO):
 * ─────────────────────────────────────────────────
 * El campo `apiKey` de Firebase NO es un secreto en sentido tradicional.
 * Por diseño del SDK, es un identificador público que solo sirve para
 * asociar peticiones al proyecto Firebase correcto.
 *
 * La seguridad REAL se garantiza mediante:
 *   • Firestore Rules (quién puede leer/escribir qué)
 *   • Firebase Authentication (quién puede acceder al proyecto)
 *   • Firebase App Check (solo tu app web puede usar los servicios)
 *     https://firebase.google.com/docs/app-check
 *
 * ⚠️  Si este archivo fue publicado accidentalmente en un repositorio
 *     PÚBLICO antes de configurar restricciones, rota la API key en:
 *     Google Cloud Console → APIs & Services → Credentials
 *     y agrega restricciones de dominio (HTTP referrer).
 * ─────────────────────────────────────────────────────────────────────────────
 */

const firebaseConfig = {
    apiKey:            "AIzaSyB7Vh6z7DHy0OVoO7p6MLz0_A3bWc2mAM0",
    authDomain:        "netlearn.net",
    projectId:         "netlearn-net-f0a15",
    storageBucket:     "netlearn-net-f0a15.firebasestorage.app",
    messagingSenderId: "712407132181",
    appId:             "1:712407132181:web:c34a8337a558eab9bb461c"
};

// Inicializar Firebase (usa el módulo compat cargado en index.html)
firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();

// Detectar si estamos en desarrollo local
const __IS_LOCAL__ = location.hostname === 'localhost' || location.hostname === '127.0.0.1';

// Inicializar Firestore solo si el SDK está cargado (reset-password.html
// no lo necesita y no carga firebase-firestore-compat.js)
let db = null;
if (typeof firebase.firestore === 'function') {
    try {
        firebase.firestore().settings({
            cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED
        });
    } catch (e) { /* ya inicializado */ }

    db = firebase.firestore();

    // ─── Conectar a Firebase Emulators en desarrollo local ───────────────
    // Esto aísla completamente los datos locales de producción.
    // Los emuladores deben conectarse ANTES de enablePersistence.
    if (__IS_LOCAL__) {
        auth.useEmulator('http://localhost:9099');
        db.useEmulator('localhost', 8080);
        if (typeof firebase.functions === 'function') {
            firebase.app().functions().useEmulator('localhost', 5001);
        }
        console.log('🧪 Firebase Emulators conectados (datos 100% locales)');
    }

    // Habilitar persistencia offline solo en producción
    // (en emuladores no es necesario y puede causar conflictos)
    if (!__IS_LOCAL__) {
        db.enablePersistence({ synchronizeTabs: true }).catch(err => {
            if (err.code === 'failed-precondition') {
                // Múltiples pestañas abiertas — solo una puede tener persistencia activa
            } else if (err.code === 'unimplemented') {
                // Navegador no soporta IndexedDB (ej: modo incógnito en Safari)
            }
        });
    }
}

if (__IS_LOCAL__) {
    console.log('🔥 Firebase inicializado (modo desarrollo)');
}
