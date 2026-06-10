# 🌐 NetLearn — Plataforma Educativa de Redes

[![Estado](https://img.shields.io/badge/Estado-En%20producción-success)](https://netlearn.net)
[![Firebase](https://img.shields.io/badge/Backend-Firebase-orange)](https://firebase.google.com)
[![Node.js](https://img.shields.io/badge/Functions-Node.js%2022-green)](https://nodejs.org)
[![Licencia](https://img.shields.io/badge/Licencia-MIT-blue)](LICENSE)

> **Experiencia de aprendizaje gamificada tipo Duolingo para dominar redes de computadoras**

🌍 **Sitio en vivo:** [netlearn.net](https://netlearn.net)

---

## ✨ Características

### 🎮 Gamificación
- **Puntos y nodos** — Gana puntos y nodos (moneda del juego) al completar lecciones
- **Sistema de vidas** — 5 vidas con regeneración automática cada 30 minutos
- **Racha diaria** — Racha sincronizada con Cloud Functions (no manipulable desde el cliente)
- **Test de nivel inicial** — 20 preguntas para personalizar el punto de partida
- **Leaderboard global** — Ranking en tiempo real por puntos via Cloud Function

### 📚 Contenido
- **4 módulos** con 15 lecciones estructuradas y progresión secuencial
- **150+ ejercicios** de tipo Theory, Multiple Choice e Input
- Módulos desbloqueables según resultado del placement test
- Reanudación de lección en el ejercicio exacto donde se dejó

### 🔒 Autenticación y Usuarios
- **Firebase Authentication** — Email/contraseña y Google Sign-In
- **Verificación de correo obligatoria** — Gate de acceso: sin verificar, no hay acceso al dashboard
- **Email de verificación personalizado** — HTML de marca desde `netlearnapp@gmail.com` vía Gmail SMTP
- **Nombres de usuario únicos** — Validación en tiempo real, case-insensitive, atómico con transacciones Firestore
- **Login por nombre de usuario** — El email nunca sale del servidor (Custom Token flow)
- **Emails únicos** — Verificados en tiempo real antes de registrar
- **Recuperación de contraseña** — Email HTML personalizado via Cloud Function
- **Cambio de nombre con costo** — 1 cambio gratuito, los siguientes cuestan 1,000 nodos

### 💎 Planes y Pagos
- **Plan Gratuito / Pro** — Gestión por Cloud Functions + Stripe / PayPal
- **Protección anti-replay** — Cada PaymentIntent solo puede canjearse una vez
- **Códigos promocionales** — Validación server-side con rate limiting
- **Cancelación de suscripción** — Directamente desde el perfil
- **Expiración automática** — Cron diario que baja a Free los planes vencidos

### � Logros
- **Sistema de logros completo** — 10+ logros desbloqueables por condiciones de juego
- **Recompensas reclamables** — Los logros otorgan nodos al ser reclamados manualmente
- **Modal premium** — Listado con tarjetas animadas, barra de progreso (reclamados / por reclamar / total)
- **Popup de recompensa** — Animación de ícono pop + badge de nodos obtenidos
- **Estados visuales** — Bloqueado, reclamable (shimmer animado) y reclamado

### 🎨 Diseño y Responsivididad
- **100% responsive** — Optimizado para 360px hasta 1440px+ con breakpoints dedicados
- **Tipografía fluida** — `clamp()` en todos los textos clave para escala perfecta entre dispositivos
- **Modo oscuro completo** — Variables CSS en todos los componentes, toggle persistente
- **Glassmorphism** — Header y tarjetas con backdrop-filter
- **SweetAlert2** — Todos los modales respetan el modo oscuro y el viewport
- **PWA** — Web App Manifest con iconos y soporte standalone

---

## 📁 Estructura del Proyecto

```
netlearn/
├── index.html              # Página principal (SPA)
├── reset-password.html     # Reset de contraseña y verificación de email
├── styles.css              # Sistema de diseño completo (~5,400 líneas)
├── login.css               # Estilos específicos del formulario de login/registro
├── firebase-config.js      # Inicialización Firebase + variables globales (auth, db)
├── firebase-service.js     # Clase FirebaseDB: cache en memoria, sync Firestore, auth, CFs
├── lessons.js              # Array estático de lecciones y ejercicios (150+)
├── ui.js                   # Renderizado del dashboard, roadmap, stats, tema
├── auth.js                 # Login, registro, Google auth, verificación email, sesión
├── placement.js            # Test de nivel inicial (20 preguntas)
├── game.js                 # Motor de lecciones y ejercicios, sistema de vidas
├── store.js                # Tienda de nodos, modal Pro, checkout Stripe/PayPal
├── profile.js              # Vista y edición de perfil, cambio de nombre con costo
├── leaderboard.js          # Modal de ranking global
├── app.js                  # Bootstrap DOMContentLoaded, reanudación de sesión
├── site.webmanifest        # PWA manifest
├── functions/
│   ├── index.js            # 16 Cloud Functions (Node.js 22)
│   ├── payments.js         # Lógica de pagos Stripe + PayPal
│   └── .env                # Variables de entorno (no commitear)
└── assets/img/             # Logos y favicons
```

---

## 🏗️ Arquitectura

```
Browser
  ├── firebase-config.js  → init Firebase SDK (compat 10.x)
  ├── firebase-service.js → FirebaseDB singleton
  │     ├── In-memory cache (this.data) → lecturas síncronas
  │     ├── Firestore sync con debounce 800ms + forceSave()
  │     └── Llamadas a Cloud Functions
  └── [10 módulos JS] → UI, auth, juego, tienda, perfil, leaderboard...

Firebase
  ├── Authentication  → email/pass + Google
  ├── Firestore       → datos de usuario (con offline persistence + IndexedDB)
  ├── Hosting         → netlearn.net
  └── Cloud Functions (us-central1, Node.js 22)
        ├── onUserCreated              → crea doc en Firestore al registrar (atómico)
        ├── onUserDeleted              → limpia Firestore al borrar cuenta
        ├── claimUsername              → reserva de nombre con costo de nodos
        ├── checkUsernameAvailability  → validación real-time (case-insensitive)
        ├── checkEmailAvailability     → validación real-time
        ├── sendVerificationEmail      → email HTML vía Gmail SMTP
        ├── sendPasswordResetEmail     → email HTML vía Gmail SMTP
        ├── loginWithUsername          → login por nombre (Custom Token, email nunca expuesto)
        ├── syncStreak                 → racha diaria (servidor es fuente de verdad)
        ├── validatePlanUpgrade        → upgrade a Pro con protección anti-replay
        ├── getLeaderboard             → ranking global por stats.points
        ├── redeemPromoCode            → códigos promo con rate limiting
        ├── cancelSubscription         → cancelar suscripción Stripe/PayPal
        ├── createCheckoutSession      → Stripe/PayPal checkout
        ├── stripeWebhook              → webhook de pagos Stripe
        ├── paypalWebhook              → webhook de pagos PayPal
        └── checkExpiredSubscriptions  → cron diario de downgrades automáticos
```

---

## 🛡️ Seguridad

- **Firestore Rules** — `plan`, `email`, `joinedDate` y todos los campos de monetización (`proSince`, `proExpiresAt`, `productId`, `paymentProvider`, `paypalSubscriptionId`…) son inmutables desde el cliente; solo Admin SDK puede escribirlos
- **Rate limiting** — Ventana deslizante con transacciones Firestore en todos los endpoints sensibles, con segunda dimensión **por IP** en los endpoints sin autenticación (anti-enumeración de emails/usuarios y anti password-spraying)
- **Anti-replay transaccional** — Colección `_usedPayments` con `tx.create()` atómico; webhooks de Stripe y PayPal idempotentes (incluidas renovaciones de suscripción)
- **XSS prevention** — `escapeHTML()` en todos los inputs; **DOMPurify** con allowlist estricta para el contenido de teoría
- **CSP** — `script-src` **sin `unsafe-inline`**: cero handlers inline; SRI con versiones fijadas en todos los CDNs
- **Login seguro por username** — Email nunca sale del servidor; flujo: username → UID → email (server) → Custom Token → cliente
- **Validación de montos** — Un pago de menor valor no puede canjearse como plan Pro (verificación de monto y moneda contra Stripe)

---

## 🛠️ Tecnologías

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Frontend | HTML5 + CSS3 + Vanilla JS | ES6+ |
| Auth + DB | Firebase Authentication + Firestore | SDK 10.14.1 |
| Backend | Firebase Cloud Functions (Node.js) | 22 |
| Email | Nodemailer + Gmail SMTP | 8.x |
| Pagos | Stripe + PayPal Server SDK | 20.x / 2.x |
| UI Modals | SweetAlert2 | 11.x |
| Icons | Font Awesome | 6.5.1 |
| Fonts | Google Fonts (Nunito, Inter, JetBrains Mono) | — |
| Hosting | Firebase Hosting | — |

---

## 🚀 Setup de Desarrollo

### Requisitos
- Node.js 22+
- Firebase CLI (`npm install -g firebase-tools`)
- Cuenta Firebase con proyecto configurado

### Variables de entorno (`functions/.env`)
```env
GMAIL_USER=netlearnapp@gmail.com
GMAIL_APP_PASSWORD=tu_app_password_de_16_chars
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
FRONTEND_URL=https://netlearn.net
```

### Instalación
```bash
git clone https://github.com/Jackal05/netlearn.git
cd netlearn
npm install --prefix functions

# Desarrollo local
firebase serve

# Deploy selectivo
firebase deploy --only hosting
firebase deploy --only functions
firebase deploy --only firestore:rules

# Deploy completo
firebase deploy
```

---

## 📋 Flujo de Usuario

```
1. Registro
   → Validación en tiempo real (nombre + email únicos, case-insensitive)
   → createUserWithEmailAndPassword
   → onUserCreated CF → crea doc Firestore con esquema por defecto (atómico)
   → claimUsername CF → reserva nombre en colección usernames (transacción)
   → sendVerificationEmail CF → email HTML desde Gmail

2. Verificación de correo
   → Usuario abre email → link a reset-password.html?mode=verifyEmail
   → applyActionCode(oobCode) → email marcado como verificado ✅
   → Regresa a index.html → gate levantado → accede al dashboard

3. Login
   → Con email/contraseña o nombre de usuario (CF loginWithUsername → Custom Token)
   → O con Google Sign-In (emailVerified = true automáticamente)
   → Si emailVerified=false → pantalla de verificación pendiente

4. Dashboard
   → Placement test (si es primer acceso) → desbloquea lecciones según resultado
   → Roadmap de lecciones con progresión secuencial
   → Reanudación automática si hay lección en progreso (sessionStorage)
   → Lecciones: teoría + ejercicios interactivos con sistema de vidas

5. Cambio de nombre de usuario
   → 1 cambio gratuito por cuenta
   → Cambios adicionales: 1,000 nodos c/u
   → Atómico: libera nombre anterior, reserva nuevo, descuenta nodos en una transacción
```

---

## 📊 Métricas del Proyecto

| Métrica | Valor |
|---------|-------|
| **Módulos JS** | 10 archivos |
| **Cloud Functions** | 16 funciones |
| **Lecciones** | 15 |
| **Ejercicios** | 150+ |
| **Preguntas Placement** | 20 |
| **Líneas CSS** | ~5,400 |
| **Breakpoints** | 6 (360 / 480 / 768 / 1024 / 1280 / 1440px) |
| **Logros** | 10+ |

---

## 🔮 Roadmap

### Completado ✅
- [x] Modularización completa (`app.js` → 10 módulos)
- [x] Firebase Auth + Firestore (reemplazó LocalStorage)
- [x] Verificación de correo obligatoria con email personalizado
- [x] Validación en tiempo real de nombre/email al registrar
- [x] Login por nombre de usuario (Custom Token, email nunca expuesto)
- [x] Sistema Pro (Stripe + PayPal + Cloud Functions)
- [x] Leaderboard global por puntos
- [x] Modo oscuro completo con variables CSS en todos los componentes
- [x] Reanudación de lección en el ejercicio exacto donde se dejó
- [x] Cambio de nombre con sistema de costo en nodos
- [x] Rate limiting con ventana deslizante en todas las CFs sensibles
- [x] Protección anti-replay en pagos
- [x] Sistema de logros con recompensas reclamables y modal premium
- [x] Diseño 100% responsive con `clamp()` y breakpoints 360–1440px
- [x] Auditoría profunda de seguridad, rendimiento y refactorización (Resolución de XSS, APIs deprecadas, fugas de memoria)
- [x] DOMPurify aplicado al contenido de teoría (allowlist de etiquetas, sin atributos)
- [x] CSP sin `unsafe-inline` en scripts (handlers migrados a `csp-bindings.js` y bindings programáticos)
- [x] SRI (Subresource Integrity) en todos los scripts de CDN con versiones fijadas
- [x] Anti-replay transaccional en pagos (Stripe + PayPal, webhooks idempotentes)
- [x] Campos de monetización inmutables desde el cliente en Firestore Rules
- [x] Rate limiting por IP en endpoints sin autenticación (anti-enumeración)
- [x] Suite de pruebas (`node tests/run-tests.js`): 33 tests de lógica, sanitización XSS e integridad de contenido

### Próximo
- [ ] Nuevos tipos de ejercicios (drag & drop, matching)
- [ ] Service Worker (PWA offline)
- [ ] Gráficos de progreso (Chart.js)
- [ ] Notificaciones push para rachas y logros

---

## 🤝 Contribuciones

1. Fork el proyecto
2. `git checkout -b feature/mi-feature`
3. `git commit -m 'feat: descripción'`
4. `git push origin feature/mi-feature`
5. Abre un Pull Request

**Convenciones:** ES6+, comentarios en español, camelCase, 4 espacios de indentación.

---

## 📄 Licencia

MIT — ver [LICENSE](LICENSE)

---

<div align="center">

**Hecho con ❤️ y mucho ☕**

</div>
