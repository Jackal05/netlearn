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
 * ─────────────────────────────────────────────────────────────────────────────
 */

const firebaseConfig = {
    apiKey:            "AIzaSyB7Vh6z7DHy8OVo07p6MLz0_A3bWc2mAM0",
    authDomain:        "netlearn-net-f0a15.firebaseapp.com",
    projectId:         "netlearn-net-f0a15",
    storageBucket:     "netlearn-net-f0a15.firebasestorage.app",
    messagingSenderId: "712407132181",
    appId:             "1:712407132181:web:c34a8337a558eab9bb461c"
};

// Inicializar Firebase (usa el módulo compat cargado en index.html)
firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db   = firebase.firestore();

// Habilitar persistencia offline (opcional pero recomendado)
db.enablePersistence({ synchronizeTabs: true }).catch(err => {
    if (err.code === 'failed-precondition') {
        console.warn('Persistencia offline deshabilitada: múltiples pestañas abiertas.');
    } else if (err.code === 'unimplemented') {
        console.warn('Persistencia offline no soportada en este navegador.');
    }
});

console.log('🔥 Firebase inicializado correctamente');
