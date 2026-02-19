# 🚀 NetLearn - Mejoras Propuestas

> **Documento de planificación de mejoras para el proyecto NetLearn**
> 
> Fecha: 18 de febrero de 2026
> Autor: Análisis del proyecto actual
> Versión actual: 1.2

---

## 📋 Tabla de Contenidos

1. [Mejoras Críticas (Alta Prioridad)](#-mejoras-críticas-alta-prioridad)
2. [Mejoras Importantes (Media Prioridad)](#-mejoras-importantes-media-prioridad)
3. [Mejoras de UX/UI](#-mejoras-de-uxui-media-baja-prioridad)
4. [Mejoras Técnicas](#-mejoras-técnicas)
5. [Mejoras de Contenido](#-mejoras-de-contenido)
6. [Bugs Potenciales a Revisar](#-bugs-potenciales-a-revisar)
7. [Ideas Innovadoras](#-ideas-innovadoras)
8. [Roadmap de Implementación](#-roadmap-de-implementación)

---

## 🔴 MEJORAS CRÍTICAS (Alta Prioridad)

### 1. Backend y Base de Datos Real

**Problema Actual:**
- Todo está almacenado en localStorage
- Los datos se pierden al limpiar caché
- No hay sincronización entre dispositivos
- Sin backup automático

**Solución Propuesta:**
- **Opción A - Firebase** (Recomendado para MVP)
  - Firebase Authentication (Google, Email/Password)
  - Firestore para datos de usuario
  - Hosting gratuito
  - Setup rápido y sin servidor
  
- **Opción B - Supabase** (Alternativa open-source)
  - PostgreSQL real-time
  - Auth integrado
  - API REST automática
  - Self-hosted opcional

**Implementación:**
```javascript
// firebase-config.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "netlearn.firebaseapp.com",
  projectId: "netlearn",
  storageBucket: "netlearn.appspot.com",
  messagingSenderId: "123456789",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
```

**Estimación:** 2-3 días
**Impacto:** 🔥 Crítico - Permite escalabilidad y persistencia real

---

### 2. Seguridad de Autenticación

**Problema Actual:**
```javascript
// db.js - Línea ~115
password: password  // ⚠️ Contraseña en texto plano
```

**Solución Propuesta:**
- **Corto plazo** (sin backend): Usar Web Crypto API para hashear
```javascript
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
```

- **Largo plazo** (con backend): 
  - Usar Firebase Auth (maneja todo automáticamente)
  - O bcrypt/Argon2 en backend propio

**Estimación:** 1 día (sin backend) / Incluido en Firebase
**Impacto:** 🔥 Crítico - Seguridad de usuarios

---

### 3. Sistema de Recuperación de Contraseña Funcional

**Problema Actual:**
```javascript
// app.js - Línea ~1563
function forgotPassword() {
    Swal.fire({
        title: 'Recuperar Contraseña',
        text: 'Esta función estará disponible próximamente...',
        // ⚠️ No hace nada real
    });
}
```

**Solución Propuesta:**
- **Con Firebase:**
```javascript
import { sendPasswordResetEmail } from 'firebase/auth';

async function forgotPassword() {
  const { value: email } = await Swal.fire({
    title: 'Recuperar Contraseña',
    input: 'email',
    inputPlaceholder: 'Ingresa tu email'
  });
  
  if (email) {
    await sendPasswordResetEmail(auth, email);
    Swal.fire('Email enviado', 'Revisa tu bandeja de entrada', 'success');
  }
}
```

- **Sin backend:** Email template con token temporal en localStorage (menos seguro)

**Estimación:** 1 día (con Firebase)
**Impacto:** 🔥 Alto - Mejora experiencia de usuario

---

## 🟡 MEJORAS IMPORTANTES (Media Prioridad)

### 4. Progressive Web App (PWA) Completa

**Estado Actual:**
- ✅ Manifest presente (`site.webmanifest`)
- ✅ Meta tags viewport
- ❌ Service Worker ausente
- ❌ No instalable
- ❌ Sin funcionamiento offline

**Implementación:**
```javascript
// service-worker.js
const CACHE_NAME = 'netlearn-v1.2';
const urlsToCache = [
  '/',
  '/index.html',
  '/app.js',
  '/lessons.js',
  '/db.js',
  '/styles.css',
  '/assets/img/netlearn-sin-fondo.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});
```

```javascript
// Registrar en app.js
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js')
    .then(reg => console.log('SW registrado', reg))
    .catch(err => console.log('SW error', err));
}
```

**Beneficios:**
- 📱 Instalable en home screen
- 🔌 Funciona sin internet
- ⚡ Carga más rápida
- 🔔 Notificaciones push (futuro)

**Estimación:** 1-2 días
**Impacto:** 🟡 Alto - Mejora accesibilidad y engagement

---

### 5. Más Tipos de Ejercicios Interactivos

**Tipos Actuales:**
- ✅ Theory (texto informativo)
- ✅ Multiple Choice (4 opciones)
- ✅ Input (texto/número)

**Nuevos Tipos Propuestos:**

#### 5.1 Drag & Drop
```javascript
{
  type: "drag-drop",
  question: "Ordena las capas del modelo OSI de arriba hacia abajo",
  items: [
    "Aplicación", "Presentación", "Sesión", "Transporte",
    "Red", "Enlace de Datos", "Física"
  ],
  correctOrder: [0, 1, 2, 3, 4, 5, 6]
}
```

**HTML:**
```html
<div class="drag-container">
  <div class="drop-zone" data-index="0"></div>
  <div class="draggable-item" draggable="true">Aplicación</div>
</div>
```

#### 5.2 Matching (Emparejar)
```javascript
{
  type: "matching",
  question: "Conecta cada protocolo con su puerto predeterminado",
  pairs: [
    { left: "HTTP", right: "80" },
    { left: "HTTPS", right: "443" },
    { left: "SSH", right: "22" },
    { left: "DNS", right: "53" }
  ]
}
```

#### 5.3 Fill in the Blanks
```javascript
{
  type: "fill-blanks",
  question: "Completa la frase",
  text: "La dirección IP {blank} es conocida como {blank} y se utiliza para pruebas locales.",
  answers: ["127.0.0.1", "localhost"],
  acceptAlternatives: true
}
```

#### 5.4 Subnet Calculator
```javascript
{
  type: "subnet-calculator",
  question: "Dada la IP 192.168.1.0/26, calcula:",
  fields: [
    { label: "Máscara de subred", answer: "255.255.255.192" },
    { label: "Hosts utilizables", answer: "62" },
    { label: "Dirección de broadcast", answer: "192.168.1.63" }
  ]
}
```

**Estimación:** 3-5 días (1 día por tipo)
**Impacto:** 🟡 Alto - Mejora engagement y aprendizaje

---

### 6. Sistema de Logros e Insignias

**Implementación:**

```javascript
// achievements.js
const ACHIEVEMENTS = {
  firstLesson: {
    id: 'first-lesson',
    title: 'Primer Paso',
    description: 'Completa tu primera lección',
    icon: '🎓',
    condition: (stats) => stats.completedLessons >= 1
  },
  perfectModule: {
    id: 'perfect-module',
    title: 'Perfeccionista',
    description: 'Completa un módulo sin fallar ninguna pregunta',
    icon: '💯',
    condition: (stats) => stats.perfectLessonsInRow >= 4
  },
  weekStreak: {
    id: 'week-streak',
    title: 'Dedicado',
    description: 'Mantén una racha de 7 días',
    icon: '🔥',
    condition: (stats) => stats.streak >= 7
  },
  monthStreak: {
    id: 'month-streak',
    title: 'Imparable',
    description: 'Mantén una racha de 30 días',
    icon: '🚀',
    condition: (stats) => stats.streak >= 30
  },
  speedster: {
    id: 'speedster',
    title: 'Velocista',
    description: 'Completa 5 lecciones en un día',
    icon: '⚡',
    condition: (stats) => stats.lessonsCompletedToday >= 5
  },
  nightOwl: {
    id: 'night-owl',
    title: 'Búho Nocturno',
    description: 'Completa lecciones después de las 00:00',
    icon: '🦉',
    condition: (stats) => {
      const hour = new Date().getHours();
      return hour >= 0 && hour < 6 && stats.lessonsCompleted >= 1;
    }
  },
  thousandPoints: {
    id: 'thousand-points',
    title: 'Coleccionista',
    description: 'Alcanza 1000 puntos',
    icon: '💰',
    condition: (stats) => stats.points >= 1000
  },
  allModules: {
    id: 'all-modules',
    title: 'Maestro de Redes',
    description: 'Completa todos los módulos',
    icon: '👑',
    condition: (stats) => stats.completedLessons >= 15
  }
};

function checkAchievements(stats) {
  const newAchievements = [];
  const earned = DB.getUserAchievements() || [];
  
  for (const [key, achievement] of Object.entries(ACHIEVEMENTS)) {
    if (!earned.includes(key) && achievement.condition(stats)) {
      newAchievements.push(achievement);
      earned.push(key);
      showAchievementUnlocked(achievement);
    }
  }
  
  if (newAchievements.length > 0) {
    DB.saveAchievements(earned);
  }
}

function showAchievementUnlocked(achievement) {
  Swal.fire({
    title: '🏆 ¡Logro Desbloqueado!',
    html: `
      <div style="font-size: 60px; margin: 20px 0;">${achievement.icon}</div>
      <h3>${achievement.title}</h3>
      <p>${achievement.description}</p>
    `,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    backdrop: `
      rgba(0,123,255,0.4)
      url("/assets/img/confetti.gif")
      center center
      no-repeat
    `
  });
}
```

**UI de Logros:**
```html
<!-- Agregar en perfil -->
<div class="achievements-section">
  <h3>🏆 Logros</h3>
  <div class="achievements-grid">
    <!-- Cada logro -->
    <div class="achievement-card earned">
      <div class="achievement-icon">🎓</div>
      <div class="achievement-name">Primer Paso</div>
    </div>
    <div class="achievement-card locked">
      <div class="achievement-icon">🔒</div>
      <div class="achievement-name">???</div>
    </div>
  </div>
</div>
```

**Estimación:** 2-3 días
**Impacto:** 🟡 Alto - Gamificación y retención

---

### 7. Gráficos de Progreso

**Librería Recomendada:** Chart.js (ligera, sin dependencias)

**Implementación:**

```html
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
```

```javascript
// Gráfico de progreso de puntos
function renderPointsChart() {
  const ctx = document.getElementById('pointsChart').getContext('2d');
  const history = DB.getPointsHistory(); // Nuevo método
  
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: history.dates, // ['1/2', '2/2', '3/2', ...]
      datasets: [{
        label: 'Puntos',
        data: history.points, // [10, 30, 45, ...]
        borderColor: '#049FD9',
        backgroundColor: 'rgba(4, 159, 217, 0.1)',
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false }
      }
    }
  });
}

// Gráfico de progreso por módulo
function renderModuleProgressChart() {
  const ctx = document.getElementById('moduleChart').getContext('2d');
  
  new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Fundamentos', 'Protocolos', 'Seguridad', 'Avanzadas'],
      datasets: [{
        label: 'Progreso',
        data: [100, 75, 50, 0], // Calcular dinámicamente
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.2)'
      }]
    }
  });
}

// Gráfico de precisión
function renderAccuracyChart() {
  const ctx = document.getElementById('accuracyChart').getContext('2d');
  const stats = DB.getDetailedStats();
  
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Correctas', 'Incorrectas'],
      datasets: [{
        data: [stats.correctAnswers, stats.incorrectAnswers],
        backgroundColor: ['#10b981', '#ef4444']
      }]
    }
  });
}
```

**Estimación:** 2 días
**Impacto:** 🟡 Medio - Visualización motivacional

---

### 8. Sistema de Repaso Inteligente (Spaced Repetition)

**Algoritmo Propuesto:** Implementación simplificada de SM-2 (SuperMemo)

```javascript
class SpacedRepetition {
  constructor() {
    this.cards = DB.getReviewCards() || [];
  }
  
  // Calcular próxima revisión
  calculateNextReview(cardId, quality) {
    // quality: 0-5 (0=olvido total, 5=perfecto)
    const card = this.cards.find(c => c.id === cardId);
    
    if (quality < 3) {
      // Falló: revisar hoy
      card.interval = 1;
      card.easeFactor = Math.max(1.3, card.easeFactor - 0.2);
    } else {
      // Acertó: aumentar intervalo
      if (card.repetitions === 0) {
        card.interval = 1;
      } else if (card.repetitions === 1) {
        card.interval = 6;
      } else {
        card.interval = Math.round(card.interval * card.easeFactor);
      }
      
      card.easeFactor += (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
      card.repetitions++;
    }
    
    card.nextReview = new Date();
    card.nextReview.setDate(card.nextReview.getDate() + card.interval);
    
    DB.saveReviewCards(this.cards);
  }
  
  // Obtener lecciones que necesitan repaso
  getDueForReview() {
    const today = new Date();
    return this.cards.filter(card => 
      new Date(card.nextReview) <= today
    );
  }
}

// Integración en app
function showReviewNotification() {
  const sr = new SpacedRepetition();
  const due = sr.getDueForReview();
  
  if (due.length > 0) {
    showBadge('review-badge', due.length);
  }
}
```

**Estimación:** 3-4 días
**Impacto:** 🟡 Alto - Retención de conocimiento

---

## 💅 MEJORAS DE UX/UI (Media-Baja Prioridad)

### 9. Animaciones y Feedback Visual Mejorado

**Librería:** Confetti.js para celebraciones

```javascript
// Confetti cuando completas un módulo
function celebrateModuleComplete() {
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 }
  });
  
  Swal.fire({
    title: '🎉 ¡Módulo Completado!',
    html: '<h3>¡Eres increíble!</h3>',
    showConfirmButton: false,
    timer: 3000
  });
}

// Sonidos opcionales (Web Audio API)
const sounds = {
  correct: new Audio('assets/sounds/correct.mp3'),
  incorrect: new Audio('assets/sounds/wrong.mp3'),
  levelUp: new Audio('assets/sounds/levelup.mp3')
};

function playSound(type) {
  const soundEnabled = DB.getSetting('sounds') !== false;
  if (soundEnabled && sounds[type]) {
    sounds[type].currentTime = 0;
    sounds[type].play();
  }
}

// Vibración háptica
function vibrate(pattern = [100]) {
  if ('vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
}

// Usar en respuestas
function handleAnswer(isCorrect) {
  if (isCorrect) {
    playSound('correct');
    vibrate([50, 100, 50]);
  } else {
    playSound('incorrect');
    vibrate([200]);
  }
}
```

**CSS para animaciones mejoradas:**
```css
@keyframes confetti {
  0% { transform: translateY(0) rotate(0deg); opacity: 1; }
  100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
}

.confetti-piece {
  position: fixed;
  width: 10px;
  height: 10px;
  background: var(--primary-color);
  animation: confetti 3s ease-out forwards;
}

@keyframes level-up {
  0% { transform: scale(0) rotate(-180deg); opacity: 0; }
  50% { transform: scale(1.2) rotate(10deg); }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}

.level-up-badge {
  animation: level-up 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}
```

**Estimación:** 2-3 días
**Impacto:** 🟢 Medio - Mejora experiencia

---

### 10. Modo Práctica Libre

**Implementación:**

```javascript
// Nuevo botón en cada lección completada
function renderLessonCard(lesson) {
  // ... código existente ...
  
  if (isCompleted) {
    cardHTML += `
      <button class="btn-practice" onclick="practiceLesson(${lesson.id})">
        <i class="fas fa-repeat"></i> Practicar
      </button>
    `;
  }
}

function practiceLesson(lessonId) {
  // Modo práctica: sin perder vidas, sin puntos, solo aprendizaje
  isPracticeMode = true;
  startLesson(lessonId);
}

function checkAnswer(selectedIndex) {
  // ... lógica existente ...
  
  if (!isPracticeMode) {
    // Lógica normal con vidas y puntos
    if (!isCorrect) deductLive();
    else addPoints(10);
  } else {
    // Modo práctica: solo feedback
    showFeedback(isCorrect, explanation);
  }
}

// Modo repaso express (5 preguntas aleatorias)
function startQuickReview() {
  const allExercises = lessons.flatMap(l => l.exercises)
    .filter(e => e.type === 'multiple-choice');
  
  const randomExercises = shuffleArray(allExercises).slice(0, 5);
  
  isPracticeMode = true;
  currentExerciseQueue = randomExercises;
  showNextExercise();
}
```

**UI:**
```html
<button class="btn-quick-review" onclick="startQuickReview()">
  <i class="fas fa-bolt"></i> Repaso Express (5 min)
</button>
```

**Estimación:** 1-2 días
**Impacto:** 🟢 Medio - Flexibilidad de aprendizaje

---

### 11. Ranking y Leaderboard

**Requiere:** Backend (Firebase Firestore)

```javascript
// firestore-leaderboard.js
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';

async function getGlobalLeaderboard(period = 'all-time') {
  const q = query(
    collection(db, 'leaderboard'),
    orderBy('points', 'desc'),
    limit(100)
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
}

async function getWeeklyLeaderboard() {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  
  const q = query(
    collection(db, 'users'),
    orderBy('weeklyPoints', 'desc'),
    limit(50)
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data());
}

// UI
function renderLeaderboard(users) {
  const container = document.getElementById('leaderboard');
  
  container.innerHTML = users.map((user, index) => `
    <div class="leaderboard-entry ${user.id === currentUserId ? 'current-user' : ''}">
      <div class="rank">${index + 1}</div>
      <div class="user-info">
        <img src="${user.avatar}" alt="${user.name}">
        <span>${user.name}</span>
      </div>
      <div class="points">${user.points} pts</div>
    </div>
  `).join('');
}
```

**CSS:**
```css
.leaderboard-entry {
  display: flex;
  align-items: center;
  padding: 15px;
  background: var(--card-bg);
  border-radius: 10px;
  margin-bottom: 10px;
}

.leaderboard-entry.current-user {
  background: linear-gradient(135deg, #049FD9 0%, #1E3A8A 100%);
  color: white;
}

.rank {
  font-size: 24px;
  font-weight: bold;
  margin-right: 15px;
}

.rank:nth-child(1)::before { content: '🥇'; }
.rank:nth-child(2)::before { content: '🥈'; }
.rank:nth-child(3)::before { content: '🥉'; }
```

**Estimación:** 3 días (con Firebase)
**Impacto:** 🟢 Medio - Competitividad y motivación

---

### 12. Personalización de Perfil

```javascript
// Avatar personalizado
const AVATAR_OPTIONS = [
  '👨‍💻', '👩‍💻', '🦊', '🐱', '🐶', '🐼', '🦁', '🐸',
  '🤖', '👾', '🦄', '🐲', '🦉', '🦈', '🐙', '🦇'
];

function showAvatarPicker() {
  Swal.fire({
    title: 'Elige tu avatar',
    html: `
      <div class="avatar-grid">
        ${AVATAR_OPTIONS.map(emoji => `
          <button class="avatar-option" onclick="selectAvatar('${emoji}')">
            ${emoji}
          </button>
        `).join('')}
      </div>
    `,
    showConfirmButton: false
  });
}

function selectAvatar(emoji) {
  DB.setUserAvatar(emoji);
  document.getElementById('user-avatar').textContent = emoji;
  Swal.close();
}

// Temas adicionales
const THEMES = {
  classic: { primary: '#049FD9', secondary: '#1E3A8A' },
  forest: { primary: '#10b981', secondary: '#065f46' },
  sunset: { primary: '#f59e0b', secondary: '#dc2626' },
  purple: { primary: '#8b5cf6', secondary: '#6d28d9' },
  ocean: { primary: '#06b6d4', secondary: '#0e7490' }
};

function applyTheme(themeName) {
  const theme = THEMES[themeName];
  document.documentElement.style.setProperty('--primary-color', theme.primary);
  document.documentElement.style.setProperty('--secondary-color', theme.secondary);
  DB.setUserTheme(themeName);
}
```

**Estimación:** 2 días
**Impacto:** 🟢 Bajo-Medio - Personalización

---

## 🔧 MEJORAS TÉCNICAS

### 13. Optimización del Código

**Refactoring propuesto:**

```javascript
// utils.js - Crear archivo de utilidades
const $ = (id) => document.getElementById(id);
const $$ = (selector) => document.querySelectorAll(selector);
const $1 = (selector) => document.querySelector(selector);

const Utils = {
  // Debounce para búsquedas
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },
  
  // Throttle para scroll
  throttle(func, limit) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  },
  
  // Formatear fechas
  formatDate(date) {
    return new Intl.DateTimeFormat('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(date);
  },
  
  // Validaciones centralizadas
  validate: {
    email: (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    password: (pwd) => pwd.length >= 6,
    username: (name) => name.length >= 3,
    ip: (ip) => /^(\d{1,3}\.){3}\d{1,3}$/.test(ip)
  },
  
  // Sanitizar input
  sanitize(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};

// Exportar para módulos
export default Utils;
```

**Uso:**
```javascript
// Antes
document.getElementById('user-name').textContent = userName;

// Después
$('user-name').textContent = userName;
```

**Estimación:** 2-3 días (refactoring gradual)
**Impacto:** 🟢 Medio - Mantenibilidad

---

### 14. Manejo de Errores Robusto

```javascript
// error-handler.js
class ErrorHandler {
  constructor() {
    this.setupGlobalHandlers();
  }
  
  setupGlobalHandlers() {
    // Errores no capturados
    window.addEventListener('error', (event) => {
      this.logError({
        type: 'runtime',
        message: event.message,
        file: event.filename,
        line: event.lineno,
        column: event.colno,
        stack: event.error?.stack
      });
    });
    
    // Promesas rechazadas
    window.addEventListener('unhandledrejection', (event) => {
      this.logError({
        type: 'promise',
        message: event.reason,
        stack: event.reason?.stack
      });
    });
  }
  
  logError(error) {
    console.error('Error capturado:', error);
    
    // Enviar a servicio de logging (opcional)
    // this.sendToSentry(error);
    
    // Mostrar error amigable al usuario
    this.showUserFriendlyError(error);
  }
  
  showUserFriendlyError(error) {
    Swal.fire({
      icon: 'error',
      title: 'Oops...',
      text: 'Algo salió mal. Estamos trabajando en ello.',
      footer: '<a href="#" onclick="ErrorHandler.reportBug()">Reportar problema</a>'
    });
  }
  
  static reportBug() {
    // Abrir formulario de reporte
    window.open('https://github.com/Jackal05/netlearn/issues/new', '_blank');
  }
}

// Inicializar
const errorHandler = new ErrorHandler();

// Try-catch wrapper para funciones críticas
function safeExecute(fn, fallback = null) {
  try {
    return fn();
  } catch (error) {
    errorHandler.logError(error);
    return fallback;
  }
}
```

**Estimación:** 1-2 días
**Impacto:** 🟡 Alto - Estabilidad

---

### 15. Testing Automatizado

**Configuración Jest:**

```json
// package.json
{
  "name": "netlearn",
  "version": "1.2.0",
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  },
  "devDependencies": {
    "jest": "^29.0.0",
    "@testing-library/dom": "^9.0.0",
    "@testing-library/jest-dom": "^6.0.0"
  }
}
```

```javascript
// __tests__/db.test.js
import { LocalDB } from '../db.js';

describe('LocalDB', () => {
  let db;
  
  beforeEach(() => {
    localStorage.clear();
    db = new LocalDB();
  });
  
  test('debe inicializar con valores por defecto', () => {
    expect(db.data.stats.points).toBe(0);
    expect(db.data.stats.lives).toBe(5);
  });
  
  test('debe agregar puntos correctamente', () => {
    db.addPoints(10);
    expect(db.data.stats.points).toBe(10);
  });
  
  test('debe deducir vida correctamente', () => {
    db.deductLife();
    expect(db.data.stats.lives).toBe(4);
  });
  
  test('no debe permitir vidas negativas', () => {
    for (let i = 0; i < 10; i++) {
      db.deductLife();
    }
    expect(db.data.stats.lives).toBe(0);
  });
});

// __tests__/validation.test.js
import { Utils } from '../utils.js';

describe('Validaciones', () => {
  test('debe validar emails correctos', () => {
    expect(Utils.validate.email('test@example.com')).toBe(true);
    expect(Utils.validate.email('invalid-email')).toBe(false);
  });
  
  test('debe validar direcciones IP', () => {
    expect(Utils.validate.ip('192.168.1.1')).toBe(true);
    expect(Utils.validate.ip('999.999.999.999')).toBe(false);
  });
});
```

**Tests E2E con Playwright:**

```javascript
// e2e/auth.spec.js
const { test, expect } = require('@playwright/test');

test('flujo de registro y login', async ({ page }) => {
  await page.goto('http://localhost:8000');
  
  // Registrarse
  await page.click('text=Registrarse');
  await page.fill('#register-name', 'Test User');
  await page.fill('#register-email', 'test@example.com');
  await page.fill('#register-password', 'password123');
  await page.click('button:has-text("Crear Cuenta")');
  
  // Verificar dashboard
  await expect(page.locator('.header')).toContainText('Test User');
  
  // Logout
  await page.click('#profile-icon');
  await page.click('text=Cerrar Sesión');
  
  // Login nuevamente
  await page.fill('#login-email', 'test@example.com');
  await page.fill('#login-password', 'password123');
  await page.click('button:has-text("Ingresar")');
  
  await expect(page.locator('.header')).toContainText('Test User');
});
```

**Estimación:** 3-5 días
**Impacto:** 🟡 Alto - Confiabilidad

---

### 16. Accesibilidad Mejorada (WCAG AAA)

**Auditoría y mejoras:**

```javascript
// a11y.js - Utilidades de accesibilidad
const A11y = {
  // Anunciar cambios a screen readers
  announce(message, priority = 'polite') {
    const liveRegion = document.createElement('div');
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', priority);
    liveRegion.className = 'sr-only';
    liveRegion.textContent = message;
    document.body.appendChild(liveRegion);
    
    setTimeout(() => liveRegion.remove(), 1000);
  },
  
  // Gestionar foco
  trapFocus(container) {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    container.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    });
    
    firstElement.focus();
  },
  
  // Skip links
  addSkipLinks() {
    const skipLink = document.createElement('a');
    skipLink.href = '#main-content';
    skipLink.className = 'skip-link';
    skipLink.textContent = 'Saltar al contenido principal';
    document.body.insertBefore(skipLink, document.body.firstChild);
  }
};

// CSS para skip links
```css
.skip-link {
  position: absolute;
  top: -40px;
  left: 0;
  background: #000;
  color: white;
  padding: 8px;
  text-decoration: none;
  z-index: 100;
}

.skip-link:focus {
  top: 0;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}
```

**Alto contraste:**
```css
@media (prefers-contrast: high) {
  :root {
    --text-color: #000;
    --bg-color: #fff;
  }
  
  .dark-mode {
    --text-color: #fff;
    --bg-color: #000;
  }
  
  .btn {
    border: 2px solid currentColor;
  }
}
```

**Estimación:** 2-3 días
**Impacto:** 🟡 Medio-Alto - Inclusión

---

### 17. Internacionalización (i18n)

```javascript
// i18n.js
const translations = {
  es: {
    welcome: 'Bienvenido',
    login: 'Iniciar Sesión',
    register: 'Registrarse',
    points: 'Puntos',
    streak: 'Racha',
    lives: 'Vidas',
    // ... más traducciones
  },
  en: {
    welcome: 'Welcome',
    login: 'Login',
    register: 'Sign Up',
    points: 'Points',
    streak: 'Streak',
    lives: 'Lives',
    // ... más traducciones
  },
  pt: {
    welcome: 'Bem-vindo',
    login: 'Entrar',
    register: 'Cadastrar',
    points: 'Pontos',
    streak: 'Sequência',
    lives: 'Vidas',
    // ... más traducciones
  }
};

class I18n {
  constructor() {
    this.currentLang = localStorage.getItem('lang') || 'es';
    this.translations = translations;
  }
  
  t(key) {
    return this.translations[this.currentLang][key] || key;
  }
  
  setLanguage(lang) {
    this.currentLang = lang;
    localStorage.setItem('lang', lang);
    this.updateUI();
  }
  
  updateUI() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = this.t(key);
    });
  }
}

const i18n = new I18n();

// Uso en HTML
```html
<h1 data-i18n="welcome">Bienvenido</h1>
<button data-i18n="login">Iniciar Sesión</button>

<!-- Selector de idioma -->
<select id="language-selector" onchange="i18n.setLanguage(this.value)">
  <option value="es">🇪🇸 Español</option>
  <option value="en">🇺🇸 English</option>
  <option value="pt">🇧🇷 Português</option>
</select>
```

**Estimación:** 4-5 días
**Impacto:** 🟢 Medio - Alcance global

---

## 📚 MEJORAS DE CONTENIDO

### 18. Expandir Lecciones

**Módulo 5: Cloud y Virtualización (Nuevo)**
1. Introducción a Cloud Computing
2. Redes Definidas por Software (SDN)
3. Virtualización de Redes (NFV)
4. Contenedores y Docker Networking

**Módulo 6: IoT y Tecnologías Emergentes (Nuevo)**
1. Protocolos IoT (MQTT, CoAP)
2. Redes de Sensores
3. Edge Computing
4. 5G y redes móviles

**Certificaciones al final:**
```javascript
function generateCertificate(userName, moduleName) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  canvas.width = 800;
  canvas.height = 600;
  
  // Diseño del certificado
  ctx.fillStyle = '#049FD9';
  ctx.fillRect(0, 0, 800, 600);
  
  ctx.fillStyle = 'white';
  ctx.font = 'bold 48px Poppins';
  ctx.textAlign = 'center';
  ctx.fillText('Certificado de Finalización', 400, 150);
  
  ctx.font = '32px Poppins';
  ctx.fillText(userName, 400, 250);
  
  ctx.font = '24px Poppins';
  ctx.fillText(`Ha completado exitosamente`, 400, 320);
  ctx.fillText(moduleName, 400, 360);
  
  ctx.font = '18px Poppins';
  ctx.fillText(new Date().toLocaleDateString(), 400, 450);
  
  // Descargar
  const link = document.createElement('a');
  link.download = `NetLearn_${moduleName}_Certificate.png`;
  link.href = canvas.toDataURL();
  link.click();
}
```

**Estimación:** 5-7 días por módulo nuevo
**Impacto:** 🟡 Alto - Valor educativo

---

### 19. Contenido Multimedia

**Videos Explicativos:**
```html
<!-- Incrustar videos de YouTube -->
<div class="video-container">
  <iframe 
    src="https://www.youtube.com/embed/VIDEO_ID"
    frameborder="0"
    allowfullscreen>
  </iframe>
</div>
```

**Diagramas Interactivos:**
```javascript
// Usar Mermaid.js para diagramas
{
  type: "theory",
  content: {
    title: "Flujo de un paquete TCP/IP",
    diagram: `
      graph LR
      A[Aplicación] --> B[Transporte TCP]
      B --> C[Red IP]
      C --> D[Enlace Ethernet]
      D --> E[Física Cable]
    `
  }
}

function renderDiagram(diagram) {
  mermaid.render('diagram', diagram, (svg) => {
    document.getElementById('diagram-container').innerHTML = svg;
  });
}
```

**Simulaciones:**
- Packet Tracer embebido (si es posible)
- Simulador de subnetting visual
- Herramienta de creación de topologías

**Estimación:** 3-4 días
**Impacto:** 🟡 Alto - Comprensión visual

---

### 20. Modo Examen de Certificación

```javascript
const EXAM_MODES = {
  ccna: {
    name: 'CCNA 200-301',
    questions: 50,
    duration: 90, // minutos
    passingScore: 825, // de 1000
    topics: ['networking-fundamentals', 'ip-connectivity', 'security', 'automation']
  },
  networkPlus: {
    name: 'CompTIA Network+',
    questions: 90,
    duration: 90,
    passingScore: 720, // de 900
    topics: ['fundamentals', 'implementations', 'operations', 'security', 'troubleshooting']
  }
};

class ExamMode {
  constructor(examType) {
    this.config = EXAM_MODES[examType];
    this.currentQuestion = 0;
    this.answers = [];
    this.startTime = null;
  }
  
  start() {
    this.startTime = Date.now();
    this.showExamInterface();
    this.startTimer();
  }
  
  startTimer() {
    const duration = this.config.duration * 60 * 1000;
    const endTime = this.startTime + duration;
    
    this.timerInterval = setInterval(() => {
      const remaining = endTime - Date.now();
      
      if (remaining <= 0) {
        this.submitExam();
      } else {
        this.updateTimerDisplay(remaining);
      }
    }, 1000);
  }
  
  updateTimerDisplay(remaining) {
    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    document.getElementById('exam-timer').textContent = 
      `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
  
  submitExam() {
    clearInterval(this.timerInterval);
    const score = this.calculateScore();
    this.showResults(score);
  }
  
  calculateScore() {
    // Lógica de puntuación según el examen
    const correct = this.answers.filter(a => a.isCorrect).length;
    const total = this.config.questions;
    return Math.round((correct / total) * 1000);
  }
  
  showResults(score) {
    const passed = score >= this.config.passingScore;
    
    Swal.fire({
      title: passed ? '✅ ¡Aprobado!' : '❌ No Aprobado',
      html: `
        <h2>${score} / 1000</h2>
        <p>${passed ? '¡Felicitaciones!' : 'Sigue practicando'}</p>
        <p>Puntaje requerido: ${this.config.passingScore}</p>
      `,
      icon: passed ? 'success' : 'error'
    });
  }
}

// Uso
function startCCNAExam() {
  const exam = new ExamMode('ccna');
  exam.start();
}
```

**Estimación:** 4-5 días
**Impacto:** 🟡 Alto - Preparación profesional

---

## 🐛 BUGS POTENCIALES A REVISAR

### 21. Edge Cases y Límites

**Casos a probar:**

```javascript
// Test Suite Manual
const EdgeCases = {
  // 1. Usuario completa todas las lecciones
  testAllLessonsComplete() {
    // ¿Qué muestra el roadmap?
    // ¿Hay mensaje de congratulaciones?
    // ¿Se puede resetear el progreso?
  },
  
  // 2. Múltiples tabs abiertas
  testMultipleTabs() {
    // ¿Se sincroniza el localStorage?
    // ¿Hay conflictos de escritura?
    // Considerar usar Storage Events
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        DB.reload();
        updateUI();
      }
    });
  },
  
  // 3. Vidas = 0 durante mucho tiempo
  testLifeRegeneration() {
    // ¿Se regenera correctamente después de días?
    // ¿Qué pasa si cambia la hora del sistema?
  },
  
  // 4. Racha muy larga (>365 días)
  testLongStreak() {
    // ¿Hay overflow en el display?
    // ¿Se muestra correctamente?
  },
  
  // 5. Nombres/emails muy largos
  testLongStrings() {
    // ¿Se truncan correctamente en la UI?
    // ¿Hay overflow en las tarjetas?
  },
  
  // 6. Caracteres especiales en input
  testSpecialChars() {
    // ¿Se sanitizan correctamente?
    // ¿Hay riesgo de XSS?
  },
  
  // 7. LocalStorage lleno
  testStorageLimits() {
    try {
      localStorage.setItem('test', 'data');
    } catch (e) {
      if (e.name === 'QuotaExceededError') {
        alert('Almacenamiento lleno. Considera limpiar datos antiguos.');
      }
    }
  }
};
```

**Estimación:** 2-3 días
**Impacto:** 🟡 Alto - Robustez

---

### 22. Sincronización de Estado

```javascript
// state-sync.js
class StateSync {
  constructor() {
    this.setupStorageListener();
    this.setupVisibilityListener();
  }
  
  setupStorageListener() {
    // Detectar cambios de otras tabs
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        console.log('Datos actualizados en otra tab');
        this.handleExternalUpdate(e.newValue);
      }
    });
  }
  
  setupVisibilityListener() {
    // Recargar cuando la tab vuelve a estar activa
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        const latestData = DB.load();
        this.checkForConflicts(latestData);
      }
    });
  }
  
  handleExternalUpdate(newData) {
    try {
      const parsed = JSON.parse(newData);
      
      // Resolver conflictos (usar timestamp más reciente)
      if (parsed.meta.lastModified > DB.data.meta.lastModified) {
        DB.data = parsed;
        updateAllUI();
      }
    } catch (e) {
      console.error('Error sincronizando:', e);
    }
  }
  
  checkForConflicts(remoteData) {
    // Comparar versiones y mergear si es necesario
    const localTimestamp = DB.data.meta.lastModified;
    const remoteTimestamp = remoteData.meta.lastModified;
    
    if (remoteTimestamp > localTimestamp) {
      // Datos remotos más recientes
      Swal.fire({
        title: 'Datos actualizados',
        text: 'Se han cargado cambios recientes',
        icon: 'info',
        timer: 2000
      });
      DB.data = remoteData;
      updateAllUI();
    }
  }
}

// Agregar timestamp a cada guardado
DB.prototype.save = function() {
  this.data.meta.lastModified = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
};
```

**Estimación:** 2 días
**Impacto:** 🟡 Medio - Consistencia

---

## 🎁 IDEAS INNOVADORAS

### 23. Modo Competitivo en Tiempo Real

**Requiere:** Firebase Realtime Database + Cloud Functions

```javascript
// battle-mode.js
class BattleMode {
  constructor() {
    this.matchmaking = null;
    this.currentBattle = null;
  }
  
  async findMatch() {
    Swal.fire({
      title: 'Buscando oponente...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });
    
    // Matchmaking por nivel similar
    const userRating = DB.getUserRating();
    const matchRef = ref(db, `matchmaking/${userRating}`);
    
    onValue(matchRef, async (snapshot) => {
      const waiting = snapshot.val();
      
      if (waiting && waiting.uid !== currentUser.uid) {
        // Encontrado oponente
        await this.startBattle(waiting.uid);
      } else {
        // Esperar oponente
        await set(matchRef, {
          uid: currentUser.uid,
          name: currentUser.name,
          rating: userRating,
          timestamp: Date.now()
        });
      }
    });
  }
  
  async startBattle(opponentId) {
    Swal.close();
    
    // Crear sala de batalla
    const battleId = `battle_${Date.now()}`;
    const battleRef = ref(db, `battles/${battleId}`);
    
    await set(battleRef, {
      players: {
        [currentUser.uid]: { name: currentUser.name, score: 0 },
        [opponentId]: { name: 'Oponente', score: 0 }
      },
      questions: this.generateBattleQuestions(),
      status: 'active',
      startTime: Date.now()
    });
    
    this.renderBattleUI(battleId);
  }
  
  generateBattleQuestions() {
    // 10 preguntas aleatorias de dificultad similar
    return shuffleArray(allQuestions).slice(0, 10);
  }
  
  renderBattleUI(battleId) {
    // UI de batalla en tiempo real
    const battleRef = ref(db, `battles/${battleId}`);
    
    onValue(battleRef, (snapshot) => {
      const battle = snapshot.val();
      this.updateBattleScores(battle);
    });
  }
  
  async submitBattleAnswer(battleId, questionIndex, answer) {
    const isCorrect = this.checkAnswer(answer);
    
    if (isCorrect) {
      await update(ref(db, `battles/${battleId}/players/${currentUser.uid}`), {
        score: increment(10),
        progress: questionIndex + 1
      });
    }
  }
}

// UI de batalla
```html
<div class="battle-arena">
  <div class="player-panel">
    <h3>Tú</h3>
    <div class="score" id="your-score">0</div>
    <div class="progress-bar" id="your-progress"></div>
  </div>
  
  <div class="battle-question">
    <!-- Pregunta actual -->
  </div>
  
  <div class="opponent-panel">
    <h3>Oponente</h3>
    <div class="score" id="opponent-score">0</div>
    <div class="progress-bar" id="opponent-progress"></div>
  </div>
</div>
```

**Estimación:** 5-7 días
**Impacto:** 🟡 Alto - Engagement social

---

### 24. IA Tutor Integrado

**Opción A: OpenAI API**

```javascript
// ai-tutor.js
class AITutor {
  constructor() {
    this.apiKey = 'YOUR_OPENAI_KEY'; // Usar variables de entorno
    this.conversationHistory = [];
  }
  
  async askQuestion(userQuestion, context = {}) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `Eres un tutor experto en redes de computadoras. 
                      Explica conceptos de forma clara y con ejemplos prácticos.
                      El estudiante está en: ${context.currentLesson}`
          },
          {
            role: 'user',
            content: userQuestion
          }
        ]
      })
    });
    
    const data = await response.json();
    return data.choices[0].message.content;
  }
  
  async explainAnswer(question, correctAnswer, userAnswer) {
    const prompt = `
      Pregunta: ${question}
      Respuesta correcta: ${correctAnswer}
      Respuesta del estudiante: ${userAnswer}
      
      Explica por qué la respuesta correcta es correcta y ayuda al estudiante
      a entender su error (si lo hubo).
    `;
    
    return await this.askQuestion(prompt);
  }
  
  renderChatbot() {
    return `
      <div class="ai-tutor-chat">
        <button class="ai-tutor-toggle" onclick="toggleAITutor()">
          <i class="fas fa-robot"></i> Pregunta al tutor IA
        </button>
        
        <div class="chat-window" id="ai-chat" style="display: none;">
          <div class="chat-header">
            <h4>🤖 Tutor IA</h4>
            <button onclick="toggleAITutor()">×</button>
          </div>
          <div class="chat-messages" id="ai-messages"></div>
          <div class="chat-input">
            <input type="text" id="ai-input" placeholder="Pregunta algo..." />
            <button onclick="sendToAI()">Enviar</button>
          </div>
        </div>
      </div>
    `;
  }
}

async function sendToAI() {
  const input = $('#ai-input');
  const question = input.value;
  
  if (!question.trim()) return;
  
  // Mostrar pregunta del usuario
  appendMessage('user', question);
  input.value = '';
  
  // Mostrar indicador de carga
  appendMessage('ai', '...', 'typing');
  
  // Obtener respuesta
  const tutor = new AITutor();
  const answer = await tutor.askQuestion(question, {
    currentLesson: lessons[currentLessonId].title
  });
  
  // Mostrar respuesta
  removeTypingIndicator();
  appendMessage('ai', answer);
}

function appendMessage(sender, text, className = '') {
  const messages = $('#ai-messages');
  const msg = document.createElement('div');
  msg.className = `chat-message ${sender}-message ${className}`;
  msg.textContent = text;
  messages.appendChild(msg);
  messages.scrollTop = messages.scrollHeight;
}
```

**Opción B: Local con Hugging Face Transformers**
- Usar modelos pequeños ejecutables en el navegador
- TensorFlow.js + Universal Sentence Encoder
- Respuestas pre-generadas con búsqueda semántica

**Estimación:** 5-7 días (con API) / 10+ días (local)
**Impacto:** 🟡 Muy Alto - Personalización extrema

---

### 25. Gamificación Social

```javascript
// social-features.js
class SocialFeatures {
  // Compartir logros en redes sociales
  async shareAchievement(achievement) {
    const text = `¡Acabo de desbloquear "${achievement.title}" en NetLearn! ${achievement.icon}`;
    const url = 'https://netlearn.app';
    
    if (navigator.share) {
      // API nativa de compartir (móviles)
      await navigator.share({
        title: 'NetLearn',
        text: text,
        url: url
      });
    } else {
      // Fallback: botones de redes sociales
      this.showShareButtons(text, url);
    }
  }
  
  showShareButtons(text, url) {
    const encodedText = encodeURIComponent(text);
    const encodedUrl = encodeURIComponent(url);
    
    Swal.fire({
      title: 'Compartir',
      html: `
        <div class="share-buttons">
          <a href="https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}" 
             target="_blank" class="share-btn twitter">
            <i class="fab fa-twitter"></i> Twitter
          </a>
          <a href="https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}" 
             target="_blank" class="share-btn facebook">
            <i class="fab fa-facebook"></i> Facebook
          </a>
          <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}" 
             target="_blank" class="share-btn linkedin">
            <i class="fab fa-linkedin"></i> LinkedIn
          </a>
        </div>
      `,
      showConfirmButton: false
    });
  }
  
  // Sistema de referidos
  generateReferralCode() {
    const code = btoa(currentUser.uid).slice(0, 8).toUpperCase();
    return code;
  }
  
  async applyReferralCode(code) {
    // Verificar código válido
    const referrer = await this.findUserByReferralCode(code);
    
    if (referrer) {
      // Dar recompensas
      DB.addPoints(50); // Para el nuevo usuario
      await this.rewardReferrer(referrer.uid, 100); // Para quien refirió
      
      Swal.fire({
        icon: 'success',
        title: '¡Código aplicado!',
        text: 'Has ganado 50 puntos de bienvenida'
      });
    }
  }
  
  async rewardReferrer(referrerId, points) {
    // Actualizar puntos del referidor en Firebase
    await update(ref(db, `users/${referrerId}/stats`), {
      points: increment(points),
      referrals: increment(1)
    });
  }
  
  // Modo cooperativo
  async createStudyGroup(name) {
    const groupId = `group_${Date.now()}`;
    
    await set(ref(db, `study-groups/${groupId}`), {
      name: name,
      creator: currentUser.uid,
      members: [currentUser.uid],
      createdAt: Date.now(),
      stats: {
        totalPoints: 0,
        lessonsCompleted: 0
      }
    });
    
    return groupId;
  }
  
  async joinStudyGroup(inviteCode) {
    const groupRef = ref(db, `study-groups/${inviteCode}`);
    
    await update(groupRef, {
      members: arrayUnion(currentUser.uid)
    });
    
    // Sincronizar progreso del grupo
    this.syncGroupProgress(inviteCode);
  }
}
```

**UI de grupos de estudio:**
```html
<div class="study-group-panel">
  <h3>👥 Mi Grupo de Estudio</h3>
  <div class="group-members">
    <div class="member">
      <img src="avatar1.png" />
      <span>Usuario 1</span>
      <span class="member-progress">75%</span>
    </div>
    <!-- Más miembros -->
  </div>
  <div class="group-stats">
    <div class="stat">
      <span>Total de puntos</span>
      <strong>5,420</strong>
    </div>
    <div class="stat">
      <span>Lecciones completadas</span>
      <strong>38</strong>
    </div>
  </div>
  <button onclick="inviteToGroup()">Invitar miembros</button>
</div>
```

**Estimación:** 6-8 días
**Impacto:** 🟡 Alto - Retención y viralidad

---

## 📊 ROADMAP DE IMPLEMENTACIÓN

### Fase 1: Fundamentos (Semanas 1-2)
**Prioridad:** 🔴 Crítica

- [ ] Migración a Firebase (Backend)
- [ ] Autenticación real y segura
- [ ] Recuperación de contraseña funcional
- [ ] Refactoring y utilidades (utils.js)
- [ ] Manejo de errores robusto

**Estimación:** 10-12 días
**Resultado:** App estable y escalable

---

### Fase 2: Engagement (Semanas 3-4)
**Prioridad:** 🟡 Alta

- [ ] PWA completa (Service Worker)
- [ ] Sistema de logros
- [ ] Nuevos tipos de ejercicios (Drag & Drop, Matching)
- [ ] Gráficos de progreso
- [ ] Modo práctica libre

**Estimación:** 12-15 días
**Resultado:** Mayor engagement y retención

---

### Fase 3: Contenido (Semanas 5-6)
**Prioridad:** 🟡 Alta

- [ ] Módulos 5 y 6 (Cloud, IoT)
- [ ] Videos y diagramas interactivos
- [ ] Modo examen de certificación
- [ ] Repaso inteligente (Spaced Repetition)

**Estimación:** 12-14 días
**Resultado:** Valor educativo premium

---

### Fase 4: Social (Semanas 7-8)
**Prioridad:** 🟢 Media

- [ ] Leaderboard y ranking
- [ ] Modo competitivo 1v1
- [ ] Sistema de referidos
- [ ] Grupos de estudio
- [ ] Compartir en redes sociales

**Estimación:** 12-15 días
**Resultado:** Comunidad activa

---

### Fase 5: IA y Avanzado (Semanas 9-10)
**Prioridad:** 🟢 Media-Baja

- [ ] IA Tutor integrado
- [ ] Personalización avanzada
- [ ] Internacionalización (i18n)
- [ ] Testing completo (Jest + Playwright)
- [ ] Accesibilidad AAA

**Estimación:** 15-18 días
**Resultado:** App de clase mundial

---

## 📈 MÉTRICAS DE ÉXITO

### KPIs a Monitorear:

1. **Retención**
   - DAU/MAU (Daily/Monthly Active Users)
   - Retención D1, D7, D30

2. **Engagement**
   - Lecciones completadas por usuario
   - Tiempo promedio en app
   - Racha promedio

3. **Progreso de Aprendizaje**
   - Tasa de completación de módulos
   - Precisión promedio en ejercicios
   - Curva de mejora

4. **Viral/Crecimiento**
   - Tasa de referidos
   - Compartidos en redes sociales
   - Nuevos usuarios orgánicos

---

## 🎯 PRIORIZACIÓN FINAL

Si solo puedes implementar **5 mejoras**, estas son las más impactantes:

### Top 5 Mejoras (Máximo ROI):

1. **🔴 Migrar a Firebase** 
   - Impacto: ★★★★★
   - Esfuerzo: ★★★☆☆
   - Prioridad: **CRÍTICA**

2. **🟡 PWA + Service Worker**
   - Impacto: ★★★★☆
   - Esfuerzo: ★★☆☆☆
   - Prioridad: **ALTA**

3. **🟡 Sistema de Logros**
   - Impacto: ★★★★★
   - Esfuerzo: ★★☆☆☆
   - Prioridad: **ALTA**

4. **🟡 Nuevos Tipos de Ejercicios**
   - Impacto: ★★★★☆
   - Esfuerzo: ★★★☆☆
   - Prioridad: **ALTA**

5. **🟡 Repaso Inteligente (Spaced Repetition)**
   - Impacto: ★★★★★
   - Esfuerzo: ★★★☆☆
   - Prioridad: **ALTA**

---

## 📝 NOTAS FINALES

### Consideraciones Técnicas:

- **Mantener Vanilla JS**: No agregar frameworks pesados (React, Vue) a menos que sea absolutamente necesario
- **Progressive Enhancement**: Todas las mejoras deben funcionar en navegadores antiguos (con fallbacks)
- **Performance**: Mantener bundle size < 500KB, tiempo de carga < 3s
- **Mobile First**: Priorizar experiencia móvil en todas las nuevas features

### Recursos Necesarios:

- **Desarrollo**: 1 desarrollador full-time = ~3 meses para Fases 1-4
- **Diseño**: Mockups para nuevas features (Figma)
- **Contenido**: Creador de contenido educativo para módulos nuevos
- **Testing**: Beta testers (mínimo 10 usuarios)

### Costos Estimados:

- Firebase (Plan Blaze): ~$25-50/mes (primeros 1000 usuarios)
- OpenAI API (Tutor IA): ~$0.002 por pregunta = $20/mes (10,000 preguntas)
- Dominio + Hosting: ~$15/año
- **Total año 1**: ~$400-700

---

## 🚀 ¿Listo para empezar?

Este documento es una guía viva. Prioriza según tus objetivos:

- 🎓 **Enfoque Educativo**: Fases 1, 3, 5
- 💰 **Enfoque Comercial**: Fases 1, 2, 4
- 🏆 **Enfoque Competitivo**: Fases 1, 2, 4

**Próximo paso sugerido:** Implementar Firebase (Mejora #1) como base para el resto de features.

---

*Documento generado el 18 de febrero de 2026*
*NetLearn v1.2 → v2.0*
