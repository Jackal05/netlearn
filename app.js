// Variables de estado del juego (Visual / Session)
let currentModule = 0;
// Points, Streak, Lives, CompletedLessons, UserName are now managed by DB

/**
 * Escapa caracteres HTML para prevenir XSS cuando se inyecta texto
 * de fuentes externas (lecciones, Firestore) via innerHTML.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Muestra una alerta personalizada con un diseño moderno y consistente.
 * @param {string} title - Título de la alerta
 * @param {string} text - Mensaje de la alerta
 * @param {string} type - 'success', 'error', 'warning', 'info'
 */
function showCustomAlert(title, text, type = 'info') {
    const config = {
        success: { icon: 'fa-check', color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.2)' },
        error:   { icon: 'fa-exclamation-triangle', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.2)' },
        warning: { icon: 'fa-exclamation', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.2)' },
        info:    { icon: 'fa-info', color: '#049FD9', bg: 'rgba(4, 159, 217, 0.1)', border: 'rgba(4, 159, 217, 0.2)' }
    };
    
    const style = config[type] || config.info;
    
    return Swal.fire({
        html: `
            <div style="text-align: center; padding: 10px 0;">
                <div style="width: 70px; height: 70px; background: ${style.bg}; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; border: 2px solid ${style.border};">
                    <i class="fas ${style.icon}" style="font-size: 30px; color: ${style.color};"></i>
                </div>
                <h2 style="font-size: 24px; font-weight: 800; color: var(--heading-color); margin-bottom: 12px; letter-spacing: -0.5px;">${title}</h2>
                <p style="font-size: 15px; color: var(--text-muted); line-height: 1.6; margin-bottom: 0;">${text}</p>
            </div>
        `,
        showConfirmButton: type !== 'success',
        confirmButtonText: 'Entendido',
        confirmButtonColor: style.color,
        timer: type === 'success' ? 2500 : undefined,
        customClass: {
            popup: 'manage-pro-popup'
        }
    });
}

// --- Placement Test Logic ---
const PLACEMENT_QUESTIONS = [
    // --- Fundamentos (M1) ---
    {
        question: "¿Qué capa del modelo OSI se encarga del enrutamiento lógico (IP)?",
        options: ["Capa 2 (Enlace)", "Capa 3 (Red)", "Capa 4 (Transporte)", "Capa 7 (Aplicación)"],
        correct: 1,
        moduleWeight: 1
    },
    {
        question: "¿Cuál es la PDU (Unidad de Datos) de la Capa 2?",
        options: ["Paquete", "Segmento", "Trama (Frame)", "Bit"],
        correct: 2,
        moduleWeight: 1
    },
    {
        question: "¿Qué dispositivo trabaja principalmente en la Capa 1 (Física)?",
        options: ["Switch", "Router", "Hub", "Firewall"],
        correct: 2,
        moduleWeight: 1
    },
    {
        question: "¿Qué topología de red conecta todos los dispositivos a un cable central?",
        options: ["Estrella", "Bus", "Anillo", "Malla"],
        correct: 1,
        moduleWeight: 1
    },
    {
        question: "¿Cuál es la función principal de la capa de Presentación?",
        options: ["Direccionamiento físico", "Cifrado y formato de datos", "Control de flujo", "Enrutamiento"],
        correct: 1,
        moduleWeight: 1
    },

    // --- Protocolos (M2) ---
    {
        question: "¿Qué protocolo de transporte es orientado a conexión y fiable?",
        options: ["UDP", "IP", "TCP", "ICMP"],
        correct: 2,
        moduleWeight: 2
    },
    {
        question: "¿Qué puerto utiliza por defecto el protocolo HTTPS?",
        options: ["80", "443", "22", "53"],
        correct: 1,
        moduleWeight: 2
    },
    {
        question: "¿Qué protocolo traduce nombres de dominio (ej: google.com) a direcciones IP?",
        options: ["DHCP", "ARP", "DNS", "FTP"],
        correct: 2,
        moduleWeight: 2
    },
    {
        question: "¿Qué protocolo asigna dinámicamente direcciones IP a los dispositivos?",
        options: ["DNS", "NAT", "DHCP", "HTTP"],
        correct: 2,
        moduleWeight: 2
    },
    {
        question: "¿Cuál es la dirección de Loopback (Localhost) en IPv4?",
        options: ["192.168.1.1", "10.0.0.1", "127.0.0.1", "255.255.255.0"],
        correct: 2,
        moduleWeight: 2
    },

    // --- Direccionamiento (M3) ---
    {
        question: "¿Cuántos bits tiene una dirección IPv4?",
        options: ["32", "64", "128", "16"],
        correct: 0,
        moduleWeight: 3
    },
    {
        question: "¿Cuál de estas es una dirección IP privada (Clase C)?",
        options: ["8.8.8.8", "172.16.0.1", "192.168.1.50", "10.0.0.1"],
        correct: 2,
        moduleWeight: 3
    },
    {
        question: "¿Qué máscara de subred corresponde al prefijo /24?",
        options: ["255.0.0.0", "255.255.0.0", "255.255.255.0", "255.255.255.128"],
        correct: 2,
        moduleWeight: 3
    },
    {
        question: "¿Qué es la dirección MAC?",
        options: ["Una dirección lógica cambiable", "La dirección física única de la tarjeta de red", "La dirección del router", "Una dirección de correo"],
        correct: 1,
        moduleWeight: 3
    },
    {
        question: "¿Cuántos hosts utilizables caben en una red /24?",
        options: ["256", "255", "254", "512"],
        correct: 2,
        moduleWeight: 3
    },

    // --- Hardware y Seguridad (M4) ---
    {
        question: "¿Qué dispositivo separa dominios de broadcast?",
        options: ["Switch", "Hub", "Router", "Repetidor"],
        correct: 2,
        moduleWeight: 4
    },
    {
        question: "¿Qué tipo de cable utiliza luz para transmitir datos?",
        options: ["Par trenzado (UTP)", "Coaxial", "Fibra Óptica", "Cable Telefónico"],
        correct: 2,
        moduleWeight: 4
    },
    {
        question: "¿Qué estándar de cableado termina en Blanco-Naranja?",
        options: ["T568A", "T568B", "Ambos", "Ninguno"],
        correct: 1,
        moduleWeight: 4
    },
    {
        question: "¿Qué dispositivo bloquea tráfico no autorizado entre redes?",
        options: ["Switch", "Modem", "Firewall", "Access Point"],
        correct: 2,
        moduleWeight: 4
    },
    {
        question: "¿Qué comando se usa para verificar la conectividad con otro host?",
        options: ["ipconfig", "ping", "netstat", "nslookup"],
        correct: 1,
        moduleWeight: 4
    }
];

let placementScore = 0;
let currentPlacementQuestion = 0;

// function checkPlacementStatus() {
//     if (!DB.hasTakenPlacementTest()) {
//         document.getElementById('placement-view').style.display = 'flex';
//         // ...
//     }
// }

function checkPlacementStatus() {
    // Called after dashboard load
    if (!DB.hasTakenPlacementTest()) {
        const placementView = document.getElementById('placement-view');
        placementView.style.display = 'flex';
        placementView.classList.add('fade-in');

        document.getElementById('placement-intro').style.display = 'block';
        document.getElementById('placement-questions').style.display = 'none';
        document.getElementById('placement-results').style.display = 'none';
        return true;
    }
    return false;
}

function startPlacementTest() {
    document.getElementById('placement-intro').style.display = 'none';
    const questions = document.getElementById('placement-questions');
    questions.style.display = 'block';
    questions.classList.add('fade-scale-in');

    currentPlacementQuestion = 0;
    placementScore = 0;
    showPlacementQuestion();
}

function skipPlacementTest() {
    try {
        DB.setPlacementTestStatus(true);

        // Mostrar pantalla de carga
        const intro = document.getElementById('placement-intro');
        if (intro) intro.style.display = 'none';

        const loading = document.getElementById('placement-loading');
        if (loading) loading.style.display = 'block';

        // En lugar de recargar la página, ocultamos el test y mostramos el dashboard
        setTimeout(() => {
            const placementView = document.getElementById('placement-view');
            const dashboard = document.getElementById('app-dashboard');

            if (placementView) {
                placementView.classList.add('fade-out');

                // Mostrar dashboard debajo mientras se desvanece el overlay
                if (dashboard) {
                    dashboard.style.display = 'block';
                    dashboard.classList.add('fade-in');
                    
                    // Asegurar que el header esté visible al mostrar el dashboard
                    const dashboardHeader = document.getElementById('dashboard-header');
                    if (dashboardHeader) dashboardHeader.style.display = 'flex';
                }

                setTimeout(() => {
                    placementView.style.display = 'none';
                    placementView.classList.remove('fade-out');

                    // Refresh lesson list to show content
                    renderLessonList();
                    updateStatsDisplay();
                    updateUserInterface(); // Actualizar nombres en la UI

                    // Asegurar dashboard visible
                    if (dashboard) {
                        dashboard.style.display = 'block';
                        dashboard.classList.remove('fade-in');
                    }
                }, 500);
            }
        }, 1500);
    } catch (e) {
        console.error("Error in skip:", e);
        // Fallback inmediato
        const placementView = document.getElementById('placement-view');
        if (placementView) placementView.style.display = 'none';
        document.getElementById('app-dashboard').style.display = 'block';
        
        // Asegurar que el header esté visible
        const dashboardHeader = document.getElementById('dashboard-header');
        if (dashboardHeader) dashboardHeader.style.display = 'flex';
    }
}

function showPlacementQuestion() {
    try {
        const q = PLACEMENT_QUESTIONS[currentPlacementQuestion];
        if (!q) {
            console.error("No question found index:", currentPlacementQuestion);
            showPlacementResults();
            return;
        }

        const container = document.getElementById('placement-question-container');
        if (!container) return;

        let html = `<p class="question-text" style="font-size: 18px; margin-bottom: 20px;">${escapeHTML(q.question)}</p>`;
        html += `<div class="options-grid">`;
        q.options.forEach((opt, idx) => {
            // Añadido type="button" para evitar recargas
            html += `<button type="button" class="option-btn" onclick="answerPlacement(${idx})">${escapeHTML(opt)}</button>`;
        });
        html += `</div>`;

        container.innerHTML = html;

        // Asegurar visibilidad correcta
        document.getElementById('placement-intro').style.display = 'none';
        document.getElementById('placement-questions').style.display = 'block';
        document.getElementById('placement-results').style.display = 'none';
    } catch (e) {
        console.error("Error showing question:", e);
        // Intentar recuperar mostrando resultados si falla
        showPlacementResults();
    }
}

function answerPlacement(selectedIdx) {
    try {
        const q = PLACEMENT_QUESTIONS[currentPlacementQuestion];
        if (selectedIdx === q.correct) {
            placementScore++;
        }

        currentPlacementQuestion++;
        if (currentPlacementQuestion < PLACEMENT_QUESTIONS.length) {
            showPlacementQuestion();
        } else {
            showPlacementResults();
        }
    } catch (e) {
        console.error("Error answering:", e);
        showPlacementResults();
    }
}

function showPlacementResults() {
    document.getElementById('placement-questions').style.display = 'none';
    document.getElementById('placement-results').style.display = 'block';

    const percentage = (placementScore / PLACEMENT_QUESTIONS.length) * 100;
    let message = "";

    if (percentage >= 80) {
        message = "¡Increíble! Tienes conocimientos avanzados. Hemos desbloqueado el Módulo 1 y 2 para ti.";
        unlockModule(1);
        unlockModule(2);
    } else if (percentage >= 40) {
        message = "¡Bien hecho! Tienes una buena base. Hemos desbloqueado el Módulo 1.";
        unlockModule(1);
    } else {
        message = "Gracias por hacer el test. Te recomendamos empezar desde el principio para asentar bases.";
    }

    document.getElementById('placement-result-message').innerText = message;
    DB.setPlacementTestStatus(true);
}

function unlockModule(moduleNum) {
    // Logic to unlock lessons based on module string match
    // Simplified: unlock lessons 1-4 for Mod 1, etc.
    // In a real app, lessons would have accurate module IDs

    lessons.forEach(l => {
        // Very basic string matching for this prototype
        if (l.module.includes(`Módulo ${moduleNum}`)) {
            // No desbloquear lecciones que requieran Pro si el usuario no es Pro
            if (l.requiresPro && !DB.isPro()) {
                return;
            }
            DB.completeLesson(l.id);
        }
    });
    DB.save();
}

function finishPlacementTest() {
    try {
        // Mostrar pantalla de carga
        const results = document.getElementById('placement-results');
        if (results) results.style.display = 'none';

        const loading = document.getElementById('placement-loading');
        if (loading) loading.style.display = 'block';

        // Después de 1.5 segundos, cerrar el placement test
        setTimeout(() => {
            const placementView = document.getElementById('placement-view');
            const dashboard = document.getElementById('app-dashboard');

            if (placementView) {
                placementView.classList.add('fade-out');

                // Mostrar dashboard debajo mientras se desvanece el overlay
                if (dashboard) {
                    dashboard.style.display = 'block';
                    dashboard.classList.add('fade-in');
                }

                setTimeout(() => {
                    try {
                        placementView.style.display = 'none';
                        placementView.classList.remove('fade-out');

                        // Refresh lesson list to show unlocked content
                        renderLessonList();
                        updateStatsDisplay();
                        updateUserInterface();

                        // Asegurar dashboard visible
                        if (dashboard) {
                            dashboard.style.display = 'block';
                            dashboard.classList.remove('fade-in');
                        }
                    } catch (e) {
                        console.error("Error UI update:", e);
                        if (placementView) placementView.style.setProperty('display', 'none', 'important');
                        if (dashboard) dashboard.style.display = 'block';
                    }
                }, 500);
            }
        }, 1500);
    } catch (e) {
        console.error("Error in finish:", e);
        const placementView = document.getElementById('placement-view');
        if (placementView) placementView.style.display = 'none';
        document.getElementById('app-dashboard').style.display = 'block';
    }
}


// Configuración
const MAX_LIVES = 5;
const LIFE_REGEN_TIME = 30 * 60 * 1000; // 30 minutos

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    // Esperar a que Firebase Auth resuelva el estado antes de inicializar la UI
    DB.onReady(() => {
        checkUserSession();
        updateStatsDisplay();
        renderLessonList();
        checkPaymentStatus(); // Verificar si venimos de un pago exitoso

        // Start life regeneration timer loop
        setInterval(checkLifeRegeneration, 1000);
    });

    // Inicializar validación en tiempo real del formulario de registro
    initRegisterListeners();

    // Usar delegación de eventos para capturar submits de formularios
    // Esto funciona incluso si los formularios están ocultos inicialmente
    document.addEventListener('submit', (e) => {
        const form = e.target;

        // Verificar qué formulario fue enviado
        if (form.id === 'login-form') {
            e.preventDefault();
            e.stopPropagation();
            submitLogin();
        } else if (form.id === 'register-form') {
            e.preventDefault();
            e.stopPropagation();
            submitRegister();
        }
    }, true); // Usar capture phase para asegurar que se ejecute primero
});

// --- User Session Management & Views ---

/**
 * Verifica si existe una sesión de usuario activa
 * Redirige al dashboard si hay sesión válida, o muestra login si no
 */
function checkUserSession() {
    const loginView = document.getElementById('login-view');
    const loadingView = document.getElementById('loading-view');

    // Con Firebase Auth, DB.isLoggedIn() es la fuente de verdad
    if (DB.isLoggedIn()) {
        // Ocultar login inmediatamente sin animaciones para evitar parpadeos
        loginView.style.display = 'none';
        loginView.style.opacity = '0';
        
        // Mostrar pantalla de carga inmediatamente
        loadingView.style.display = 'flex';
        
        startLoadingSequence();
    } else {
        loginView.style.display = 'flex';
        loginView.style.opacity = '1';
        loadingView.style.display = 'none';
        document.getElementById('app-dashboard').style.display = 'none';
    }
}

/**
 * Maneja el envío del formulario de login
 * Valida campos y realiza autenticación contra la base de datos local
 */
async function submitLogin() {
    const identifierInput = document.getElementById('login-identifier');
    const passwordInput = document.getElementById('login-password');

    const identifier = identifierInput.value.trim();
    const password = passwordInput.value; // No hacer trim() — las contraseñas pueden tener espacios intencionales

    // Validación básica antes de intentar login
    if (!identifier) {
        identifierInput.classList.add('input-error');
        setTimeout(() => identifierInput.classList.remove('input-error'), 2000);
        return;
    }

    if (!password) {
        passwordInput.classList.add('input-error');
        setTimeout(() => passwordInput.classList.remove('input-error'), 2000);
        return;
    }

    if (identifier && password) {
        const result = await DB.loginUser(identifier, password);

        if (result.success) {
            handleSuccessfulLogin();
        } else {
            // Solo feedback visual - sin notificaciones
            if (result.field === 'identifier') {
                identifierInput.classList.add('input-error');
                setTimeout(() => identifierInput.classList.remove('input-error'), 2000);
            } else if (result.field === 'password') {
                passwordInput.classList.add('input-error');
                setTimeout(() => passwordInput.classList.remove('input-error'), 2000);
            } else {
                identifierInput.classList.add('input-error');
                passwordInput.classList.add('input-error');
                setTimeout(() => {
                    identifierInput.classList.remove('input-error');
                    passwordInput.classList.remove('input-error');
                }, 2000);
            }
        }
    } else {
        if (!identifier) identifierInput.classList.add('input-error');
        if (!password) passwordInput.classList.add('input-error');
        setTimeout(() => {
            identifierInput.classList.remove('input-error');
            passwordInput.classList.remove('input-error');
        }, 2000);
    }
}

// ─── Register helpers ───────────────────────────────────────────────────────

/**
 * Alterna visibilidad del campo de contraseña en el formulario de registro.
 * @param {string} inputId - ID del input password
 * @param {HTMLButtonElement} btn - Botón que dispara el toggle
 */
const _SVG_EYE_OPEN   = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="17" height="17" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const _SVG_EYE_CLOSED = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="17" height="17" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

function toggleRegisterPw(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.innerHTML = isHidden ? _SVG_EYE_CLOSED : _SVG_EYE_OPEN;
    btn.setAttribute('aria-label', isHidden ? 'Ocultar contraseña' : 'Mostrar contraseña');
}

/**
 * Calcula la fortaleza de la contraseña (0 = vacía, 1-4 = débil → fuerte).
 * @param {string} pw
 * @returns {{score: number, rules: {len: boolean, upper: boolean, num: boolean, special: boolean}}}
 */
function getPasswordStrength(pw) {
    const rules = {
        len:     pw.length >= 8,
        upper:   /[A-Z]/.test(pw),
        num:     /[0-9]/.test(pw),
        special: /[^A-Za-z0-9]/.test(pw)
    };
    const score = Object.values(rules).filter(Boolean).length;
    return { score: pw.length === 0 ? 0 : score, rules };
}

/** Actualiza la etiqueta de fortaleza de contraseña. */
function updateRegisterStrengthBar(pw) {
    const wrap  = document.getElementById('reg-strength-wrap');
    const label = document.getElementById('reg-strength-label');
    if (!wrap || !label) return;

    const { score } = getPasswordStrength(pw);

    if (pw.length === 0) {
        wrap.classList.remove('visible');
        return;
    }

    wrap.classList.add('visible');

    const levels = [
        null,
        { text: 'Muy débil',  cls: 's1' },
        { text: 'Débil',      cls: 's2' },
        { text: 'Segura',     cls: 's3' },
        { text: 'Muy segura', cls: 's4' },
    ];
    if (levels[score]) {
        label.textContent = levels[score].text;
        label.className   = `reg-strength-label ${levels[score].cls}`;
    }
}

/**
 * Muestra un mensaje de hint inline bajo un campo del registro.
 * Para hint-confirm usa estilo pastilla con ícono.
 * @param {string} hintId - ID del span de hint
 * @param {string} msg    - Mensaje a mostrar (vacío para limpiar)
 * @param {'error'|'success'|''} type
 */
function setRegHint(hintId, msg, type = '') {
    const el = document.getElementById(hintId);
    if (!el) return;

    if (hintId === 'hint-confirm') {
        if (!msg) {
            el.textContent = '';
            el.className = 'reg-field-hint reg-match-hint';
            return;
        }
        const icon = type === 'success' ? '✓' : '✕';
        el.textContent = `${icon} ${msg}`;
        el.className = `reg-field-hint reg-match-hint ${type} visible`;
    } else {
        el.textContent = msg;
        el.className = 'reg-field-hint' + (type ? ` ${type}` : '');
    }
}

/** Inicializa los listeners de validación en tiempo real del formulario de registro. */
function initRegisterListeners() {
    const nameInput     = document.getElementById('register-name');
    const emailInput    = document.getElementById('register-email');
    const passwordInput = document.getElementById('register-password');
    const confirmInput  = document.getElementById('register-confirm');
    if (!nameInput) return;

    nameInput.addEventListener('input', () => {
        const v = nameInput.value.trim();
        if (!v) { setRegHint('hint-name', '', ''); return; }
        if (v.length < 3)  { setRegHint('hint-name', 'Mínimo 3 caracteres', 'error'); return; }
        if (v.length > 30) { setRegHint('hint-name', 'Máximo 30 caracteres', 'error'); return; }
        if (!/^[a-zA-Z0-9_-]+$/.test(v)) { setRegHint('hint-name', 'Solo letras, números, _ y - (sin espacios ni tildes)', 'error'); return; }
        setRegHint('hint-name', '✓ Nombre válido', 'success');
        nameInput.classList.remove('input-error');
    });

    emailInput.addEventListener('input', () => {
        const v = emailInput.value.trim();
        if (!v) { setRegHint('hint-email', '', ''); return; }
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        if (!ok) { setRegHint('hint-email', 'Correo no válido', 'error'); }
        else { setRegHint('hint-email', '✓ Correo válido', 'success'); emailInput.classList.remove('input-error'); }
    });

    passwordInput.addEventListener('input', () => {
        const v = passwordInput.value;
        updateRegisterStrengthBar(v);
        if (confirmInput && confirmInput.value) {
            const match = v === confirmInput.value;
            setRegHint('hint-confirm', match ? 'Las contraseñas coinciden' : 'Las contraseñas no coinciden', match ? 'success' : 'error');
        }
    });

    confirmInput.addEventListener('input', () => {
        const pw = passwordInput.value;
        const v  = confirmInput.value;
        if (!v) { setRegHint('hint-confirm', '', ''); return; }
        const match = pw === v;
        setRegHint('hint-confirm', match ? 'Las contraseñas coinciden' : 'Las contraseñas no coinciden', match ? 'success' : 'error');
        if (match) confirmInput.classList.remove('input-error');
    });
}

// ─────────────────────────────────────────────────────────────────────────────

async function submitRegister() {
    const nameInput     = document.getElementById('register-name');
    const emailInput    = document.getElementById('register-email');
    const passwordInput = document.getElementById('register-password');
    const confirmInput  = document.getElementById('register-confirm');

    const name     = nameInput.value.trim();
    const email    = emailInput.value.trim();
    const password = passwordInput.value;
    const confirm  = confirmInput ? confirmInput.value : password;

    // --- Validaciones con mensajes inline ---
    let hasError = false;

    if (!name) {
        setRegHint('hint-name', 'El nombre de usuario es obligatorio', 'error');
        nameInput.classList.add('input-error');
        hasError = true;
    } else if (name.length < 3) {
        setRegHint('hint-name', 'Mínimo 3 caracteres', 'error');
        nameInput.classList.add('input-error');
        hasError = true;
    } else if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
        setRegHint('hint-name', 'Solo letras, números, _ y - (sin espacios ni tildes)', 'error');
        nameInput.classList.add('input-error');
        hasError = true;
    }

    if (!email) {
        setRegHint('hint-email', 'El correo electrónico es obligatorio', 'error');
        emailInput.classList.add('input-error');
        hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setRegHint('hint-email', 'Ingresa un correo válido', 'error');
        emailInput.classList.add('input-error');
        hasError = true;
    }

    const { score } = getPasswordStrength(password);
    if (!password) {
        passwordInput.classList.add('input-error');
        hasError = true;
    } else if (score < 2) {
        passwordInput.classList.add('input-error');
        setRegHint('hint-confirm', 'La contraseña es demasiado débil', 'error');
        hasError = true;
    }

    if (confirmInput && password !== confirm) {
        setRegHint('hint-confirm', 'Las contraseñas no coinciden', 'error');
        confirmInput.classList.add('input-error');
        hasError = true;
    }

    if (hasError) {
        setTimeout(() => {
            document.querySelectorAll('#register-form .input-error').forEach(el => el.classList.remove('input-error'));
        }, 3000);
        return;
    }

    // Deshabilitar botón mientras se procesa
    const submitBtn = document.querySelector('#register-form button[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Creando cuenta...'; }

    const result = await DB.registerUser(name, email, password);

    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Crear cuenta'; }

    if (result.success) {
        // Auto-login: iniciar sesión directamente sin pasar por el formulario de login
        const loginResult = await DB.loginUser(email, password);
        if (loginResult.success) {
            handleSuccessfulLogin();
        } else {
            // Fallback: redirigir a login pre-rellenado
            nameInput.value = emailInput.value = passwordInput.value = '';
            if (confirmInput) confirmInput.value = '';
            showLogin();
            setTimeout(() => {
                const li = document.getElementById('login-identifier');
                if (li) li.value = email;
            }, 100);
        }
    } else {
        if (result.errorCode === 'EMAIL_EXISTS') {
            setRegHint('hint-email', 'Este correo ya está registrado', 'error');
            emailInput.classList.add('input-error');
            emailInput.focus();
        } else if (result.errorCode === 'NAME_EXISTS') {
            setRegHint('hint-name', 'Este nombre de usuario ya está en uso', 'error');
            nameInput.classList.add('input-error');
            nameInput.focus();
        } else {
            showCustomAlert('Error al registrarse', 'Ocurrió un problema. Inténtalo de nuevo.', 'error');
        }
    }
}

function handleSuccessfulLogin() {
    // Clear logout flag since user is now logging in
    sessionStorage.removeItem('userLoggedOut');

    const loginView = document.getElementById('login-view');
    loginView.classList.add('fade-out'); // Ensure CSS has this class or animation

    // Force transition manually if class is missing or to match CSS
    loginView.style.transition = 'opacity 0.5s';
    loginView.style.opacity = '0';

    setTimeout(() => {
        loginView.style.display = 'none';
        loginView.style.opacity = '1'; // Reset for next time
        loginView.classList.remove('fade-out');
        startLoadingSequence();
    }, 500);
}

/**
 * Muestra la vista de registro y oculta la de login
 * @param {Event} e - Evento del click
 */
function showRegister(e) {
    if (e) e.preventDefault();
    const loginCard    = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');

    loginCard.style.display    = 'none';
    registerCard.style.display = 'block';
    registerCard.classList.add('fade-in');

    // Limpiar el formulario completo al entrar
    const fields = ['register-name', 'register-email', 'register-password', 'register-confirm'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.value = ''; el.classList.remove('input-error'); }
        // Restaurar type password por si estaba visible
        if ((id === 'register-password' || id === 'register-confirm') && el) el.type = 'password';
    });

    // Restaurar iconos de ojo
    document.querySelectorAll('#register-form .reg-toggle-pw').forEach(btn => {
        btn.innerHTML = _SVG_EYE_OPEN;
        btn.setAttribute('aria-label', 'Mostrar contraseña');
    });

    // Limpiar hints y fortaleza
    ['hint-name', 'hint-email', 'hint-confirm'].forEach(id => setRegHint(id, '', ''));
    const wrap = document.getElementById('reg-strength-wrap');
    const label = document.getElementById('reg-strength-label');
    if (wrap)  wrap.classList.remove('visible');
    if (label) { label.textContent = ''; label.className = 'reg-strength-label'; }
}

function showLogin(e) {
    if (e) e.preventDefault();
    const loginCard    = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');

    registerCard.style.display = 'none';
    loginCard.style.display    = 'block';
    loginCard.classList.add('fade-in');

    // Limpiar formulario de registro por seguridad
    const regFields = ['register-name', 'register-email', 'register-password', 'register-confirm'];
    regFields.forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.value = ''; el.classList.remove('input-error'); }
        if ((id === 'register-password' || id === 'register-confirm') && el) el.type = 'password';
    });
    ['hint-name', 'hint-email', 'hint-confirm'].forEach(id => setRegHint(id, '', ''));
    const wrap = document.getElementById('reg-strength-wrap');
    if (wrap) wrap.classList.remove('visible');

    // Limpiar errores del login
    const loginIdentifier = document.getElementById('login-identifier');
    const loginPassword   = document.getElementById('login-password');
    if (loginIdentifier) loginIdentifier.classList.remove('input-error');
    if (loginPassword)   loginPassword.classList.remove('input-error');
}

/**
 * Inicia sesión con Google mediante popup de Firebase Auth
 */
async function loginWithGoogle() {
    const result = await DB.loginWithGoogle();

    if (result.success) {
        handleSuccessfulLogin();
        return;
    }

    // El usuario simplemente cerró el popup — no mostrar error
    if (result.errorCode === 'POPUP_CLOSED') return;

    let msg = 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.';
    if (result.errorCode === 'ACCOUNT_EXISTS_DIFFERENT_CREDENTIAL') {
        msg = 'Ya existe una cuenta con este correo. Usa tu contraseña para iniciar sesión.';
    } else if (result.errorCode === 'POPUP_BLOCKED') {
        msg = 'El navegador bloqueó la ventana emergente. Permite las ventanas emergentes para este sitio e inténtalo de nuevo.';
    }

    showCustomAlert('Error con Google', msg, 'error');
}

// Exponer al scope global para los onclick del HTML
if (typeof window !== 'undefined') {
    window.loginWithGoogle        = loginWithGoogle;
    window.forgotPassword         = forgotPassword;
    window.showTermsAndConditions = showTermsAndConditions;
    window.showRegister           = showRegister;
    window.showLogin              = showLogin;
    window.toggleRegisterPw       = toggleRegisterPw;
}

function forgotPassword(e) {
    if (e) e.preventDefault();
    Swal.fire({
        title: 'Recuperar Contraseña',
        html: `
            <div style="text-align:center; margin-bottom:16px;">
                <div style="display:inline-flex; align-items:center; justify-content:center; width:64px; height:64px; background:#e8f5fd; border-radius:50%; margin-bottom:12px;">
                    <i class="fas fa-lock" style="font-size:28px; color:#049FD9;"></i>
                </div>
                <p style="font-size:14px; color:#6b7280; line-height:1.6; margin:0;">
                    Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
                </p>
            </div>`,
        input: 'email',
        inputPlaceholder: 'tu@correo.com',
        inputAttributes: { autocomplete: 'email', 'aria-label': 'Correo electrónico' },
        showCancelButton: true,
        confirmButtonText: '<i class="fas fa-paper-plane" style="margin-right:6px;"></i> Enviar enlace',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9',
        reverseButtons: true,
        customClass: { input: 'swal-email-input' },
        preConfirm: (email) => {
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                Swal.showValidationMessage('Por favor ingresa un correo electrónico válido');
                return false;
            }
            return email;
        }
    }).then(async (result) => {
        if (result.isConfirmed && result.value) {
            const emailValue = result.value;

            // Mostrar loading mientras se envía
            Swal.fire({
                title: 'Enviando...',
                html: `<p style="color:#6b7280; font-size:14px;">Estamos procesando tu solicitud.</p>`,
                allowOutsideClick: false,
                allowEscapeKey: false,
                didOpen: () => Swal.showLoading()
            });

            try {
                // Llamar a la Cloud Function que envía el correo de marca NetLearn
                const sendReset = firebase.functions().httpsCallable('sendPasswordResetEmail');
                await sendReset({ email: emailValue });

                // Notificación de éxito mejorada
                Swal.fire({
                    title: '¡Correo enviado!',
                    html: `
                        <div style="text-align:center; padding:4px 0;">
                            <div style="display:inline-flex; align-items:center; justify-content:center; width:64px; height:64px; background:#d1fae5; border-radius:50%; margin-bottom:16px;">
                                <i class="fas fa-envelope-open-text" style="font-size:26px; color:#059669;"></i>
                            </div>
                            <p style="font-size:15px; color:#374151; line-height:1.7; margin:0 0 10px;">
                                Hemos enviado un enlace de recuperación a
                            </p>
                            <p style="font-size:14px; font-weight:700; color:#049FD9; background:#f0f9ff; border-radius:8px; padding:8px 16px; display:inline-block; margin:0 0 14px; word-break:break-all;">
                                ${emailValue}
                            </p>
                            <p style="font-size:13px; color:#9ca3af; margin:0;">
                                <i class="fas fa-clock" style="margin-right:4px;"></i> El enlace expira en <strong>1 hora</strong>.<br>
                                Revisa también tu carpeta de <strong>spam</strong>.
                            </p>
                        </div>`,
                    confirmButtonText: 'Entendido',
                    confirmButtonColor: '#049FD9',
                    showClass: { popup: 'swal2-show' },
                });

            } catch (err) {
                console.error('Error al enviar correo de recuperación:', err);
                let msg = 'No se pudo enviar el correo. Inténtalo de nuevo más tarde.';
                if (err.code === 'functions/resource-exhausted') {
                    msg = 'Demasiados intentos. Por favor espera unos minutos antes de volver a intentarlo.';
                }
                Swal.fire({
                    title: 'Error al enviar',
                    html: `
                        <div style="text-align:center; padding:4px 0;">
                            <div style="display:inline-flex; align-items:center; justify-content:center; width:64px; height:64px; background:#fee2e2; border-radius:50%; margin-bottom:16px;">
                                <i class="fas fa-exclamation-triangle" style="font-size:26px; color:#dc2626;"></i>
                            </div>
                            <p style="font-size:15px; color:#374151; line-height:1.6; margin:0 0 12px;">${msg}</p>
                            <p style="font-size:13px; color:#9ca3af; margin:0;">
                                Si el problema persiste, escríbenos a<br>
                                <a href="mailto:netlearnapp@gmail.com" style="color:#049FD9; font-weight:600; text-decoration:none;">netlearnapp@gmail.com</a>
                            </p>
                        </div>`,
                    confirmButtonText: 'Entendido',
                    confirmButtonColor: '#049FD9',
                });
            }
        }
    });
}

function showTermsAndConditions(e) {
    if (e) e.preventDefault();
    Swal.fire({
        title: '',
        html: `
        <div style="text-align:left; font-family:'Nunito',sans-serif; max-height:65vh; overflow-y:auto; padding:0 4px;">

            <div style="text-align:center; margin-bottom:20px; padding-bottom:16px; border-bottom:2px solid #e5e7eb;">
                <img src="${new URL('assets/img/netlearn-sin-fondo.png', window.location.href).href}" alt="NetLearn" style="height:50px; margin-bottom:8px;">
                <h2 style="font-size:20px; font-weight:800; color:#1e3a8a; margin:0;">Términos y Condiciones</h2>
                <p style="font-size:12px; color:#9ca3af; margin:4px 0 0;">Última actualización: 22 de febrero de 2026</p>
            </div>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">1. Aceptación de los Términos</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Al acceder a NetLearn, crear una cuenta o utilizar cualquiera de nuestros servicios, aceptas estar legalmente vinculado por estos Términos y Condiciones. Si no estás de acuerdo, debes abstenerte de usar la plataforma.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">2. Descripción del Servicio</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">NetLearn es una plataforma educativa en línea especializada en tecnologías de redes y comunicaciones (Cisco CCNA, redes TCP/IP, seguridad de redes, entre otros). Ofrecemos lecciones interactivas, evaluaciones y seguimiento de progreso tanto en planes gratuitos como de pago.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">3. Elegibilidad y Registro</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Para usar NetLearn debes tener al menos 13 años de edad. Al registrarte, te comprometes a proporcionar información veraz, actualizada y completa. Eres responsable de mantener la confidencialidad de tus credenciales y de toda actividad realizada bajo tu cuenta.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">4. Planes y Suscripciones</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;"><strong>Plan Gratuito:</strong> Acceso limitado a módulos y lecciones seleccionadas sin costo alguno.<br><strong>Plan Pro:</strong> Acceso completo a todos los contenidos, lecciones avanzadas y funciones premium mediante suscripción de pago. Los precios, períodos y condiciones específicas se detallan en la sección de planes dentro de la plataforma. Los pagos son procesados de forma segura a través de plataformas certificadas (Stripe). No se realizan reembolsos salvo en los casos expresamente previstos por la ley.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">5. Propiedad Intelectual</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Todo el contenido de NetLearn —incluyendo textos, gráficos, logotipos, íconos, imágenes, videos, audio y código fuente— es propiedad exclusiva de NetLearn o de sus licenciantes y está protegido por las leyes de propiedad intelectual aplicables. Queda prohibida su reproducción, distribución o uso comercial sin autorización expresa por escrito.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">6. Uso Aceptable</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Al usar la plataforma, te comprometes a no:</p>
                <ul style="font-size:13px; color:#4b5563; line-height:1.8; padding-left:18px; margin-top:4px;">
                    <li>Compartir, revender o distribuir el acceso a tu cuenta.</li>
                    <li>Copiar, descargar o extraer contenido protegido.</li>
                    <li>Intentar vulnerar la seguridad, los sistemas o los datos de la plataforma.</li>
                    <li>Usar la plataforma para actividades ilegales o que infrinjan derechos de terceros.</li>
                    <li>Publicar contenido ofensivo, engañoso o que viole derechos de autor.</li>
                </ul>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">7. Privacidad y Datos Personales</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Recopilamos y procesamos tus datos personales de conformidad con nuestra Política de Privacidad vigente. Los datos se utilizan exclusivamente para la prestación del servicio, mejora de la plataforma y comunicación relacionada con tu cuenta. No vendemos ni cedemos tus datos a terceros sin tu consentimiento, salvo los casos requeridos por ley.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">8. Limitación de Responsabilidad</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">NetLearn no garantiza que el servicio esté disponible de forma ininterrumpida, libre de errores o completamente seguro. En ningún caso seremos responsables por daños indirectos, incidentales, especiales o consecuentes derivados del uso o la imposibilidad de uso del servicio, incluyendo pérdida de datos o ganancias.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">9. Modificaciones al Servicio y Términos</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">NetLearn se reserva el derecho de modificar estos Términos y Condiciones en cualquier momento. Los cambios sustanciales serán notificados mediante correo electrónico o aviso visible en la plataforma. El uso continuado del servicio tras la notificación implica la aceptación de los cambios.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">10. Terminación de Cuenta</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">NetLearn puede suspender o cancelar tu acceso en caso de incumplimiento de estos términos, actividad fraudulenta o por decisión editorial, con o sin previo aviso. También puedes solicitar la eliminación de tu cuenta en cualquier momento contactando al soporte.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">11. Ley Aplicable y Jurisdicción</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Estos Términos se rigen por las leyes de la República Dominicana. Cualquier disputa será sometida a los tribunales competentes de dicha jurisdicción, sin perjuicio de las normativas de protección al consumidor que pudieran aplicarse.</p>
            </section>

            <section style="margin-bottom:8px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">12. Contacto</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Para consultas sobre estos Términos, escríbenos a: <a href="mailto:netlearnapp@gmail.com" style="color:#049FD9; text-decoration:none; font-weight:600;">netlearnapp@gmail.com</a></p>
            </section>

            <div style="text-align:center; margin-top:16px; padding-top:14px; border-top:1px solid #e5e7eb;">
                <p style="font-size:11px; color:#9ca3af;">© 2026 NetLearn. Todos los derechos reservados.</p>
            </div>
        </div>`,
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#049FD9',
        width: '600px',
        showClass: { popup: 'swal2-show' },
        customClass: { popup: 'terms-modal-popup' }
    });
}

function resetPasswordLoggedIn() {
    const user = DB.data.user;
    const email = (user && user.email) ? user.email : (auth.currentUser ? auth.currentUser.email : null);

    if (!email) {
        showCustomAlert('Error', 'No se pudo obtener el correo del usuario.', 'error');
        return;
    }

    Swal.fire({
        title: '¿Restablecer contraseña?',
        text: `Enviaremos un enlace de recuperación a ${email}`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Enviar enlace',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const sendReset = firebase.functions().httpsCallable('sendPasswordResetEmail');
                await sendReset({ email });
                showCustomAlert('¡Enlace enviado!', 'Revisa tu bandeja de entrada para continuar.', 'success');
            } catch (e) {
                showCustomAlert('Error', 'No se pudo enviar el correo. Intenta de nuevo más tarde.', 'error');
            }
        }
    });
}

function startLoadingSequence() {
    const loadingView = document.getElementById('loading-view');
    const dashboard = document.getElementById('app-dashboard');

    loadingView.style.display = 'flex';
    loadingView.classList.add('fade-in');

    // Esperar a que Firestore cargue los datos antes de mostrar el dashboard
    setTimeout(() => {
        // Check for placement test BEFORE showing dashboard
        if (checkPlacementStatus()) {
            loadingView.style.display = 'none';
            loadingView.classList.remove('fade-in');
            return; // Stop loading sequence
        }

        // Check for daily streak update on load
        DB.updateStreak();
        updateStatsDisplay();

        loadingView.classList.add('fade-out');
        setTimeout(() => {
            loadingView.style.display = 'none';
            loadingView.classList.remove('fade-in', 'fade-out');
            dashboard.style.display = 'block';
            dashboard.classList.add('fade-in');

            // Los datos de Firestore ya están cargados aquí — actualizar UI con nombre real
            updateUserInterface();

            // Asegurar que el header esté visible al mostrar el dashboard
            const dashboardHeader = document.getElementById('dashboard-header');
            if (dashboardHeader) dashboardHeader.style.display = 'flex';
        }, 300);
    }, 500);
}

/**
 * Actualiza todos los elementos de la interfaz con stats del usuario actual
 * - Puntos totales
 * - Racha de días
 * - Vidas disponibles
 * - Lecciones completadas
 */
function updateUserInterface() {
    const name = DB.getUserName() || (auth.currentUser ? auth.currentUser.displayName : 'Usuario');

    const headerName = document.getElementById('header-username');
    if (headerName) headerName.textContent = name;

    const welcomeMsg = document.getElementById('welcome-message');
    if (welcomeMsg) welcomeMsg.textContent = `¡Hola, ${name}! 👋`;

    const profileName = document.getElementById('profile-name');
    if (profileName) profileName.textContent = name;
}

function toggleProfile() {
    const lessonListView = document.getElementById('lesson-list-view');
    const profileView = document.getElementById('profile-view');
    const lessonView = document.getElementById('lesson-view');

    if (lessonView.style.display !== 'none') {
        Swal.fire({
            title: '¿Salir de la lección?',
            text: "Si sales ahora perderás el progreso de esta lección.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sí, salir',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                returnToLessons();
                setTimeout(() => toggleProfile(), 100);
            }
        });
        return;
    }

    if (profileView.style.display === 'none') {
        lessonListView.style.display = 'none';
        profileView.style.display = 'block';
        updateProfileStats();

        // Ocultar header cuando se está en perfil
        const dashboardHeader = document.getElementById('dashboard-header');
        if (dashboardHeader) dashboardHeader.style.display = 'none';
    } else {
        profileView.style.display = 'none';
        lessonListView.style.display = 'block';

        // Mostrar header cuando se vuelve a la lista de lecciones
        const dashboardHeader = document.getElementById('dashboard-header');
        if (dashboardHeader) dashboardHeader.style.display = 'flex';
    }
}

function updateProfileStats() {
    const stats = DB.getStats();
    const completed = DB.data.progress.completedLessons.length;
    const user = DB.data.user;

    document.getElementById('profile-points').textContent = stats.points;
    document.getElementById('profile-lessons').textContent = completed;
    
    // Actualizar nombre y correo en el perfil
    const profileName = document.getElementById('profile-name');
    const profileEmail = document.getElementById('profile-email');
    
    // Obtener el nombre del usuario, si no existe en DB.data.user.name, intentar obtenerlo de auth.currentUser
    let displayName = user.name;
    let displayEmail = user.email;
    
    if (typeof auth !== 'undefined' && auth.currentUser) {
        if (!displayName) displayName = auth.currentUser.displayName || auth.currentUser.email.split('@')[0];
        if (!displayEmail) displayEmail = auth.currentUser.email;
    }
    
    if (profileName) profileName.textContent = displayName || 'Usuario';
    if (profileEmail) profileEmail.textContent = displayEmail || 'Sin correo registrado';

    // Mostrar badge de plan en perfil
    const planBadge = document.getElementById('profile-plan-badge');
    if (planBadge) {
        if (DB.isPro()) {
            planBadge.innerHTML = `<span style="background:linear-gradient(135deg,#f59e0b,#d97706);color:white;padding:5px 18px;border-radius:20px;font-weight:800;font-size:14px;letter-spacing:0.5px;box-shadow:0 3px 10px rgba(245,158,11,0.4)"><i class="fas fa-crown"></i> NetLearn Pro</span>`;
        } else {
            planBadge.innerHTML = `<span style="background:#f1f5f9;color:#64748b;padding:5px 16px;border-radius:20px;font-weight:700;font-size:13px;">Plan Gratuito &nbsp;<a href="#" onclick="showUpgradeModal();return false;" style="color:#f59e0b;font-weight:800;">→ Mejorar</a></span>`;
        }
    }
}

/**
 * Abre un modal para editar la información del perfil (Nombre y Correo)
 */
function editProfile() {
    const user = DB.data.user;
    
    // Obtener el nombre del usuario, si no existe en DB.data.user.name, intentar obtenerlo de auth.currentUser
    let displayName = user.name;
    let displayEmail = user.email;
    
    if (typeof auth !== 'undefined' && auth.currentUser) {
        if (!displayName) displayName = auth.currentUser.displayName || auth.currentUser.email.split('@')[0];
        if (!displayEmail) displayEmail = auth.currentUser.email;
    }
    
    Swal.fire({
        title: 'Editar Perfil',
        html: `
            <div style="text-align: left; margin-top: 10px;">
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: var(--text-color); font-size: 14px;">Nombre completo</label>
                <input id="edit-name" class="swal2-input" style="width: 100%; margin: 0 0 20px; box-sizing: border-box;" value="${displayName || ''}" placeholder="Tu nombre">
                
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: var(--text-color); font-size: 14px;">Correo electrónico</label>
                <input id="edit-email" type="email" class="swal2-input" style="width: 100%; margin: 0; box-sizing: border-box;" value="${displayEmail || ''}" placeholder="tu@email.com">
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Guardar cambios',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9',
        cancelButtonColor: 'transparent',
        customClass: {
            cancelButton: 'btn-cancel-sub' // Reutilizamos la clase para que se vea gris/transparente
        },
        preConfirm: () => {
            const name = document.getElementById('edit-name').value.trim();
            const email = document.getElementById('edit-email').value.trim();
            
            if (!name) {
                Swal.showValidationMessage('El nombre no puede estar vacío');
                return false;
            }
            
            // Validación básica de email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (email && !emailRegex.test(email)) {
                Swal.showValidationMessage('Por favor ingresa un correo válido');
                return false;
            }
            
            return { name, email };
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            // Actualizar datos en la base de datos (await porque es async)
            const updateResult = await DB.updateUserProfile(result.value.name, result.value.email);
            
            if (!updateResult.success) {
                showCustomAlert('No se pudo actualizar', updateResult.error, 'error');
                return;
            }
            
            // Actualizar UI
            updateProfileStats();
            updateUserInterface(); // Actualiza el nombre en el header del dashboard
            
            showCustomAlert('¡Perfil actualizado!', 'Tus datos se han guardado correctamente.', 'success');
        }
    });
}

/**
 * Cierra sesión del usuario actual
 * - Limpia datos locales
 * - Redirige a pantalla de login
 */
function logoutUser() {
    Swal.fire({
        title: '¿Cerrar sesión?',
        text: "Tu progreso está guardado. Podrás volver cuando quieras.",
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Sí, cerrar sesión',
        cancelButtonText: 'Cancelar',
        customClass: {
            popup: 'manage-pro-popup'
        }
    }).then((result) => {
        if (result.isConfirmed) {
            DB.logout().then(() => location.reload());
        }
    });
}

// --- Data & Persistence (Now via DB) ---

function loadProgress() {
    // Deprecated: DB.load() is automatic.
    // This function acts as a refresher for the UI if needed, 
    // but renderLessonList() reads directly from DB data.
}

function loadLives() {
    // Deprecated: DB manages lives.
}

function updateStatsDisplay() {
    const stats = DB.getStats();
    
    // Inicializar nodos si no existen (para usuarios antiguos)
    if (stats.nodes === undefined) {
        stats.nodes = 500;
        DB.save();
    }
    
    const completed = DB.data.progress.completedLessons.length;

    document.getElementById('total-points').textContent = stats.points;
    
    const nodesDisplay = document.getElementById('nodes-display');
    if (nodesDisplay) {
        nodesDisplay.textContent = stats.nodes;
    }
    
    document.getElementById('streak').textContent = stats.streak;
    // Pro users tienen vidas ilimitadas
    const livesDisplay = document.getElementById('energy-display');
    if (livesDisplay) livesDisplay.textContent = DB.isPro() ? '∞' : stats.lives;
    document.getElementById('completed-lessons').textContent = completed;

    // Mostrar/ocultar botón de upgrade según plan
    const upgradeBtn = document.getElementById('upgrade-pro-btn');
    const profileManageBtn = document.getElementById('profile-manage-pro-btn');
    
    if (upgradeBtn) {
        upgradeBtn.style.display = DB.isPro() ? 'none' : 'flex';
    }
    if (profileManageBtn) {
        profileManageBtn.style.display = DB.isPro() ? 'flex' : 'none';
    }

    // Actualizar estilo premium del contenedor de energía en dashboard
    const energyContainer = document.querySelector('.stat-energy');
    if (energyContainer) {
        const currentMaxLives = typeof MAX_LIVES !== 'undefined' ? MAX_LIVES : 5;
        if (stats.lives >= currentMaxLives) {
            energyContainer.classList.add('full-energy');
        } else {
            energyContainer.classList.remove('full-energy');
        }
    }

    // Actualizar las baterías visuales en la lección si existe el contenedor
    renderLessonEnergy(stats.lives);
}

// Renderiza las baterías individuales en la vista de lección
function renderLessonEnergy(lives) {
    const container = document.getElementById('lesson-energy-container');
    if (!container) return;

    // Pro users: mostrar símbolo de infinito en lugar de baterías
    if (DB.isPro()) {
        container.innerHTML = `<span style="font-size:22px; font-weight:900; color:#f59e0b; letter-spacing:-1px;" title="Vidas ilimitadas">∞</span>`;
        return;
    }

    const MAX_LIVES = 5;
    container.innerHTML = '';

    const duoSvgTemplate = `
        <svg class="duo-energy-svg" viewBox="0 0 100 100" aria-hidden="true" width="100%" height="100%">
            <rect class="duo-bg" x="10" y="25" width="70" height="50" rx="12"></rect>
            <path class="duo-cap" d="M80 40 Q 86 40 86 45 L86 55 Q 86 60 80 60" fill="none" stroke-linecap="round"></path>
            <path class="duo-bolt" d="M45 35 L35 50 L48 50 L42 65 L60 45 L45 45 Z" fill="#FFFFFF"></path>
            <path class="duo-highlight" d="M14 38 L76 38" stroke-linecap="round"></path>
        </svg>
    `;

    for (let i = 0; i < MAX_LIVES; i++) {
        const energyUnit = document.createElement('div');
        energyUnit.setAttribute('data-energy-index', i);
        energyUnit.innerHTML = duoSvgTemplate;

        if (i < lives) {
            energyUnit.className = 'lesson-energy energy-active';
        } else {
            energyUnit.className = 'lesson-energy energy-lost';
        }

        container.appendChild(energyUnit);
    }
}

// Anima la desaparición de una batería cuando se pierde energía
function animateEnergyLoss(lostEnergyIndex) {
    const container = document.getElementById('lesson-energy-container');
    if (!container) return;

    const energyUnits = container.querySelectorAll('.lesson-energy');
    if (energyUnits[lostEnergyIndex]) {
        const unit = energyUnits[lostEnergyIndex];
        unit.classList.add('energy-disappear');

        setTimeout(() => {
            unit.className = 'lesson-energy energy-lost';
            unit.classList.remove('energy-disappear');
        }, 500);
    }
}

// Anima la aparición de una batería cuando se regenera energía
function animateEnergyGain(gainedEnergyIndex) {
    const container = document.getElementById('lesson-energy-container');
    if (!container) return;

    const energyUnits = container.querySelectorAll('.lesson-energy');
    if (energyUnits[gainedEnergyIndex]) {
        const unit = energyUnits[gainedEnergyIndex];
        unit.className = 'lesson-energy energy-active energy-appear';

        setTimeout(() => {
            unit.classList.remove('energy-appear');
        }, 600);
    }
}

// --- Lives System ---

function checkLifeRegeneration() {
    // Pro users tienen vidas ilimitadas, no necesitan regeneración
    if (DB.isPro()) return;

    const stats = DB.getStats();
    const timerElement = document.getElementById('energy-timer');

    if (stats.lives < MAX_LIVES && stats.nextLifeRegen) {
        const now = Date.now();
        const timeLeft = stats.nextLifeRegen - now;

        // Show timer
        if (timerElement) {
            timerElement.style.display = 'inline-flex';
            if (timeLeft > 0) {
                const minutes = Math.floor(timeLeft / 60000);
                const seconds = Math.floor((timeLeft % 60000) / 1000);
                timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            } else {
                timerElement.textContent = `0:00`;
            }
        }

        if (now >= stats.nextLifeRegen) {
            const previousLives = stats.lives;
            DB.regenerateLife();

            // Animar la aparición de la matriz de energía regenerada
            animateEnergyGain(previousLives);

            updateStatsDisplay();

            // Notificación visual sutil de regeneración en dashboard
            const energyDisplay = document.getElementById('energy-display');

            if (energyDisplay && previousLives < DB.getStats().lives) {
                energyDisplay.classList.add('life-regen-pulse');
                setTimeout(() => energyDisplay.classList.remove('life-regen-pulse'), 1000);
            }
        }
    } else {
        // Hide timer if max lives or no regen scheduled
        if (timerElement) {
            timerElement.style.display = 'none';
        }
    }
}

// --- Lesson System ---

// ... (renderLessonList needs to check DB.isLessonCompleted)

// --- FUNCIONES DEL JUEGO (Operaciones con DB) ---

// Renderizar lista de lecciones como roadmap
/**
 * Renderiza la lista de lecciones disponibles con estados (locked/active/completed)
 * Agrupa lecciones por módulo y aplica colores temáticos
 */
function renderLessonList() {
    const container = document.getElementById('lesson-list');
    container.innerHTML = '';

    let currentModule = null;

    lessons.forEach((lesson, index) => {
        const isCompleted = DB.isLessonCompleted(lesson.id);

        // Sistema de desbloqueo progresivo
        const previousLesson = index > 0 ? lessons[index - 1] : null;
        const isPreviousCompleted = previousLesson ? DB.isLessonCompleted(previousLesson.id) : true;
        const isUnlocked = index === 0 || isPreviousCompleted;

        // Determinar número de módulo (1-4)
        const moduleNumber = lesson.module.includes('1') ? 1 :
            lesson.module.includes('2') ? 2 :
                lesson.module.includes('3') ? 3 : 4;

        // Mostrar badge de módulo si es diferente al anterior
        if (lesson.module !== currentModule) {
            currentModule = lesson.module;

            // Crear contenedor que corta la línea
            const badgeContainer = document.createElement('div');
            badgeContainer.className = 'module-badge-container';

            const moduleBadge = document.createElement('div');
            moduleBadge.className = `module-badge module-${moduleNumber}`;
            moduleBadge.textContent = lesson.module;

            badgeContainer.appendChild(moduleBadge);
            container.appendChild(badgeContainer);
        }

        // Crear contenedor del item del roadmap
        const roadmapItem = document.createElement('div');
        roadmapItem.className = `roadmap-item ${index % 2 === 0 ? 'left' : 'right'}`;
        roadmapItem.style.animationDelay = `${index * 0.1}s`;

        // Crear nodo circular
        const node = document.createElement('div');
        node.className = `lesson-node module-${moduleNumber}`;
        if (!isUnlocked) node.classList.add('locked');
        if (isCompleted) node.classList.add('completed');
        const isPremiumLocked = lesson.requiresPro && !DB.isPro();
        if (isPremiumLocked) node.classList.add('premium-node');

        // Icono del nodo según estado y módulo
        const moduleIcons = {
            1: 'fa-network-wired',
            2: 'fa-exchange-alt',
            3: 'fa-shield-alt',
            4: 'fa-rocket'
        };

        if (!isUnlocked) {
            node.innerHTML = isPremiumLocked ? '<i class="fas fa-crown"></i>' : '<i class="fas fa-lock"></i>';
        } else if (isCompleted) {
            node.innerHTML = '<i class="fas fa-check-circle"></i>';
        } else {
            node.innerHTML = `<i class="fas ${moduleIcons[moduleNumber]}"></i>`;
        }

        // Crear línea conectora
        const connector = document.createElement('div');
        connector.className = 'lesson-connector';
        if (isCompleted) connector.classList.add('completed');

        // Crear tarjeta de lección
        const card = document.createElement('div');
        card.className = `lesson-card module-${moduleNumber}`;
        if (!isUnlocked) card.classList.add('locked');
        if (isCompleted) card.classList.add('completed');
        if (isPremiumLocked) card.classList.add('premium-locked');

        if (isUnlocked && !isPremiumLocked) {
            card.onclick = () => startLesson(lesson);
        } else if (isPremiumLocked) {
            card.onclick = () => showUpgradeModal();
        }

        card.innerHTML = `
            <div class="lesson-header">
                <div class="lesson-title">${lesson.title}</div>
                <div class="lesson-status">
                    ${isPremiumLocked
                        ? '<span class="pro-badge-card"><i class="fas fa-crown"></i> PRO</span>'
                        : !isUnlocked
                            ? '<i class="fas fa-lock"></i>'
                            : isCompleted
                                ? '<i class="fas fa-check-circle"></i>'
                                : `<i class="fas ${moduleIcons[moduleNumber]}"></i>`
                    }
                </div>
            </div>
            <div class="lesson-description">${lesson.description}</div>
            ${isPremiumLocked ? '<div class="premium-overlay-text">Desbloquea con NetLearn Pro</div>' : ''}
        `;

        // Ensamblar el roadmap item
        roadmapItem.appendChild(node);
        roadmapItem.appendChild(connector);
        roadmapItem.appendChild(card);

        container.appendChild(roadmapItem);
    });

    // --- IntersectionObserver para animaciones al scroll ---
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    // Observar todos los items y badges con stagger
    container.querySelectorAll('.roadmap-item, .module-badge-container').forEach((el, i) => {
        el.style.transitionDelay = `${i * 0.06}s`;
        observer.observe(el);
    });
}


// ===== LESSON DATA =====
// Las lecciones están definidas en lessons.js (archivo externo)
// Asegúrate de incluir <script src="lessons.js"></script> antes de app.js en el HTML

// --- Event Listeners ---

document.addEventListener('keydown', (e) => {
    // Only active if lesson view is visible
    const lessonView = document.getElementById('lesson-view');
    if (!lessonView || lessonView.style.display === 'none') return;

    // Prevenir navegación del navegador con flechas durante lecciones
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
    }

    // ESC to exit
    if (e.key === 'Escape') {
        exitLesson(); // exitLesson already has the Swal confirmation
    }

    // Arrow Left deshabilitado para evitar retroceder en ejercicios
    // if (e.key === 'ArrowLeft') {
    //     previousExercise();
    // }

    // Arrow Right to click continue/check if enabled
    if (e.key === 'ArrowRight') {
        const checkBtn = document.getElementById('check-button');
        if (checkBtn && !checkBtn.disabled && checkBtn.style.display !== 'none') {
            checkBtn.click();
        }
    }
});

// Explicit Event Listener for Exit Button (Fix for potential inline handler issues)
document.addEventListener('DOMContentLoaded', () => {
    const exitBtn = document.querySelector('.exit-button');
    // Also try to find it dynamically if it's not there yet, though in this HTML it is static.
    if (exitBtn) {
        exitBtn.addEventListener('click', (e) => {
            e.preventDefault();
            // console.log("Exit button clicked via listener");
            exitLesson();
        });
    }
});

// Expose to window for inline calls
if (typeof window !== 'undefined') {
    window.exitLesson = exitLesson;
}

// --- Game State (Ephemeral) ---
let currentActiveLesson = null;
let currentExerciseIndex = 0;
let currentLessonPoints = 0;

// Stats State
let lessonStartTime = 0;
let initialExerciseCount = 0;
let correctFirstTryCount = 0;

// --- Game Functions ---

/**
 * Muestra el modal de la tienda de nodos
 */
function showStoreModal() {
    const currentNodes = DB.data.stats.nodes || 0;
    
    Swal.fire({
        html: `
            <div class="store-modal-container">
                <button class="modal-close-btn" onclick="Swal.close()" aria-label="Cerrar">&times;</button>
                <div class="store-header">
                    <h2>Tienda de <span style="color: #00D4E8;">Nodos</span></h2>
                    <p>Adquiere nodos para desbloquear lecciones y personalizar tu experiencia.</p>
                </div>
                
                <div class="store-balance">
                    <svg class="store-balance-icon" viewBox="0 0 100 100" aria-hidden="true">
                        <polygon points="50,95 85,75 85,35 50,15 15,35 15,75" fill="#2D0060"></polygon>
                        <polygon points="50,90 85,70 85,30 50,10 15,30 15,70" fill="#00D4E8"></polygon>
                        <circle cx="50" cy="50" r="6" fill="#0D1B2A"></circle>
                        <circle cx="30" cy="40" r="4" fill="#0D1B2A"></circle>
                        <circle cx="70" cy="40" r="4" fill="#0D1B2A"></circle>
                        <circle cx="50" cy="75" r="4" fill="#0D1B2A"></circle>
                        <path d="M30 40 L50 50 L70 40 M50 50 L50 75" stroke="#0D1B2A" stroke-width="3" fill="none"></path>
                    </svg>
                    <div class="store-balance-text">Tu saldo actual:</div>
                    <div class="store-balance-amount">${currentNodes}</div>
                </div>

                <div class="store-grid">
                    <!-- Paquete Básico -->
                    <div class="store-item">
                        <svg class="store-item-icon" viewBox="0 0 100 100" aria-hidden="true">
                            <polygon points="50,90 85,70 85,30 50,10 15,30 15,70" fill="#00D4E8"></polygon>
                            <circle cx="50" cy="50" r="10" fill="#0D1B2A"></circle>
                        </svg>
                        <div class="store-item-title">Paquete Básico</div>
                        <div class="store-item-amount">500 Nodos</div>
                        <button class="store-item-btn" onclick="buyNodes(500, 0.99)">$0.99 USD</button>
                    </div>

                    <!-- Paquete Popular -->
                    <div class="store-item popular">
                        <svg class="store-item-icon" viewBox="0 0 100 100" aria-hidden="true">
                            <polygon points="50,90 85,70 85,30 50,10 15,30 15,70" fill="#00D4E8"></polygon>
                            <polygon points="50,80 75,65 75,35 50,20 25,35 25,65" fill="#2D0060"></polygon>
                            <circle cx="50" cy="50" r="15" fill="#00D4E8"></circle>
                        </svg>
                        <div class="store-item-title">Paquete Avanzado</div>
                        <div class="store-item-amount">2,000 Nodos</div>
                        <button class="store-item-btn" onclick="buyNodes(2000, 2.99)">$2.99 USD</button>
                    </div>

                    <!-- Paquete Experto -->
                    <div class="store-item">
                        <svg class="store-item-icon" viewBox="0 0 100 100" aria-hidden="true">
                            <polygon points="50,90 85,70 85,30 50,10 15,30 15,70" fill="#00D4E8"></polygon>
                            <polygon points="50,85 80,68 80,32 50,15 20,32 20,68" fill="#2D0060"></polygon>
                            <polygon points="50,75 70,60 70,40 50,25 30,40 30,60" fill="#00D4E8"></polygon>
                            <circle cx="50" cy="50" r="10" fill="#0D1B2A"></circle>
                        </svg>
                        <div class="store-item-title">Paquete Experto</div>
                        <div class="store-item-amount">5,000 Nodos</div>
                        <button class="store-item-btn" onclick="buyNodes(5000, 4.99)">$4.99 USD</button>
                    </div>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        width: '850px',
        background: 'var(--card-bg)',
        color: 'var(--text-color)',
        customClass: {
            popup: 'store-popup'
        }
    });
}

/**
 * Simula la compra de nodos
 */
function buyNodes(amount, price) {
    Swal.fire({
        html: `
            <div class="checkout-modal">
                <div class="checkout-header">
                    <div class="checkout-icon" style="background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);"><i class="fas fa-gem"></i></div>
                    <h2>Comprar Nodos</h2>
                    <p>Estás a un paso de adquirir ${amount} Nodos</p>
                </div>

                <div class="checkout-summary">
                    <div class="summary-row">
                        <span class="summary-label">Paquete seleccionado</span>
                        <span class="summary-value">${amount} Nodos</span>
                    </div>
                    <div class="summary-row total-row">
                        <span class="summary-label">Total a pagar</span>
                        <span class="summary-value highlight">$${price} <small>USD</small></span>
                    </div>
                </div>

                <div class="checkout-methods">
                    <p class="methods-title">Selecciona tu método de pago</p>

                    <label class="payment-method">
                        <input type="radio" name="payment-nodes" value="paypal" checked>
                        <div class="method-content">
                            <div class="method-info">
                                <i class="fab fa-paypal method-icon" style="color: #00457C;"></i>
                                <span>PayPal</span>
                            </div>
                        </div>
                    </label>
                </div>

                <div class="checkout-footer">
                    <button class="btn-checkout-pay" onclick="processNodesPayment(${amount})" style="background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);">
                        <i class="fas fa-shield-check"></i> Pagar de forma segura
                    </button>
                    <button class="btn-checkout-cancel" onclick="showStoreModal()">Cancelar</button>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: {
            popup: 'checkout-popup'
        },
        width: '550px',
        padding: '0',
        background: 'transparent'
    });
}

/**
 * Procesa el pago de nodos
 */
async function processNodesPayment(amount) {
    const paymentMethod = document.querySelector('input[name="payment-nodes"]:checked').value;
    
    let productId;
    if (amount === 500) productId = 'nodes_500';
    else if (amount === 2000) productId = 'nodes_2000';
    else if (amount === 5000) productId = 'nodes_5000';
    else {
        showCustomAlert('Error', 'Paquete de nodos no válido.', 'error');
        return;
    }

    Swal.fire({
        title: 'Redirigiendo...',
        html: 'Preparando pasarela de pago segura...',
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    try {
        const createCheckoutSession = firebase.functions().httpsCallable('createCheckoutSession');
        const result = await createCheckoutSession({
            productId: productId,
            provider: paymentMethod === 'card' ? 'stripe' : 'paypal'
        });

        if (result.data && result.data.url) {
            window.location.href = result.data.url;
        } else {
            throw new Error('No se recibió URL de pago');
        }
    } catch (error) {
        console.error('Error al crear sesión de pago de nodos:', error);
        showCustomAlert('Error', 'No se pudo iniciar la sesión de pago. Inténtalo de nuevo.', 'error');
    }
}

// Expose to window for inline calls
if (typeof window !== 'undefined') {
    window.showStoreModal = showStoreModal;
    window.buyNodes = buyNodes;
    window.processNodesPayment = processNodesPayment;
}

/**
 * Muestra el modal de upgrade a Pro con comparación de planes
 */
function showUpgradeModal() {
    Swal.fire({
        html: `
            <div class="premium-modal-container">
                <button class="modal-close-btn" onclick="Swal.close()" aria-label="Cerrar">&times;</button>
                <!-- Lado Izquierdo: Beneficios -->
                <div class="premium-features-section">
                    <div class="premium-header-left">
                        <div class="premium-crown-icon"><i class="fas fa-crown"></i></div>
                        <h2>NetLearn <span class="text-gradient">Pro</span></h2>
                        <p>Lleva tu aprendizaje al siguiente nivel con herramientas exclusivas diseñadas para acelerar tu progreso.</p>
                    </div>
                    
                    <div class="premium-benefits">
                        <div class="benefit-item">
                            <div class="benefit-icon"><i class="fas fa-infinity"></i></div>
                            <div class="benefit-text">
                                <h4>Vidas Ilimitadas</h4>
                                <p>Aprende sin pausas ni interrupciones. Equivócate y sigue practicando.</p>
                            </div>
                        </div>
                        <div class="benefit-item">
                            <div class="benefit-icon"><i class="fas fa-unlock-alt"></i></div>
                            <div class="benefit-text">
                                <h4>Acceso Total</h4>
                                <p>Desbloquea el módulo de Redes Avanzadas y contenido exclusivo.</p>
                            </div>
                        </div>
                        <div class="benefit-item">
                            <div class="benefit-icon"><i class="fas fa-certificate"></i></div>
                            <div class="benefit-text">
                                <h4>Certificado Oficial</h4>
                                <p>Obtén un diploma verificable al finalizar tu ruta de aprendizaje.</p>
                            </div>
                        </div>
                        <div class="benefit-item">
                            <div class="benefit-icon"><i class="fas fa-snowflake"></i></div>
                            <div class="benefit-text">
                                <h4>Protector de Racha</h4>
                                <p>Congela tu racha hasta 2 veces por mes para esos días ocupados.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Lado Derecho: Precios y Checkout -->
                <div class="premium-pricing-section">
                    <div class="pricing-header">
                        <h3>Elige tu plan</h3>
                        <p>Cancela en cualquier momento</p>
                    </div>

                    <div class="pricing-options">
                        <label class="pricing-card recommended">
                            <input type="radio" name="billing" value="annual" checked>
                            <div class="pricing-card-content">
                                <div class="discount-badge">AHORRA 33%</div>
                                <div class="pricing-info">
                                    <span class="plan-name">Anual</span>
                                    <div class="plan-price-box">
                                        <span class="plan-price">$3.33</span>
                                        <span class="plan-period">/mes</span>
                                    </div>
                                </div>
                                <div class="plan-total">Facturado $39.99 anualmente</div>
                            </div>
                        </label>

                        <label class="pricing-card">
                            <input type="radio" name="billing" value="monthly">
                            <div class="pricing-card-content">
                                <div class="pricing-info">
                                    <span class="plan-name">Mensual</span>
                                    <div class="plan-price-box">
                                        <span class="plan-price">$4.99</span>
                                        <span class="plan-period">/mes</span>
                                    </div>
                                </div>
                                <div class="plan-total">Facturado mensualmente</div>
                            </div>
                        </label>
                    </div>

                    <div class="pricing-footer">
                        <button class="btn-premium-cta" onclick="activatePro()">
                            <span>Continuar</span>
                            <i class="fas fa-arrow-right"></i>
                        </button>
                        <p class="premium-guarantee"><i class="fas fa-shield-alt"></i> Pago 100% seguro y encriptado</p>
                    </div>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: {
            popup: 'premium-popup'
        },
        width: '980px',
        padding: '0',
        background: 'transparent'
    });
}

/**
 * Activa el plan Pro (placeholder hasta integrar Stripe)
 * Por ahora usa un código promocional para pruebas
 */
function activatePro() {
    const selectedPlan = document.querySelector('input[name="billing"]:checked')?.value || 'annual';
    const planName = selectedPlan === 'annual' ? 'Pro Anual' : 'Pro Mensual';
    const planPrice = selectedPlan === 'annual' ? '$39.99' : '$4.99';
    const planPeriod = selectedPlan === 'annual' ? 'por año' : 'por mes';

    Swal.fire({
        html: `
            <div class="checkout-modal">
                <button class="modal-close-btn" onclick="Swal.close()" aria-label="Cerrar">&times;</button>
                <div class="checkout-header">
                    <div class="checkout-icon"><i class="fas fa-lock"></i></div>
                    <h2>Pago Seguro</h2>
                    <p>Estás a un paso de desbloquear NetLearn Pro</p>
                </div>

                <div class="checkout-summary">
                    <div class="summary-row">
                        <span class="summary-label">Plan seleccionado</span>
                        <span class="summary-value">${planName}</span>
                    </div>
                    <div class="summary-row total-row">
                        <span class="summary-label">Total a pagar</span>
                        <span class="summary-value highlight">${planPrice} <small>${planPeriod}</small></span>
                    </div>
                </div>

                <div class="checkout-methods">
                    <p class="methods-title">Selecciona tu método de pago</p>

                    <label class="payment-method">
                        <input type="radio" name="payment" value="paypal" checked>
                        <div class="method-content">
                            <div class="method-info">
                                <i class="fab fa-paypal method-icon" style="color: #00457C;"></i>
                                <span>PayPal</span>
                            </div>
                        </div>
                    </label>

                    <label class="payment-method">
                        <input type="radio" name="payment" value="promo">
                        <div class="method-content">
                            <div class="method-info">
                                <i class="fas fa-ticket-alt method-icon" style="color: #f59e0b;"></i>
                                <span>Tengo un código promocional</span>
                            </div>
                        </div>
                    </label>
                </div>

                <div id="promo-container" class="promo-container" style="display: none;">
                    <input id="promo-input" class="promo-input" placeholder="Ingresa tu código promocional">
                </div>

                <div class="checkout-footer">
                    <button class="btn-checkout-pay" onclick="processPayment()">
                        <i class="fas fa-shield-check"></i> Pagar de forma segura
                    </button>
                    <button class="btn-checkout-cancel" onclick="Swal.close()">Cancelar</button>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: {
            popup: 'checkout-popup'
        },
        width: '550px',
        padding: '0',
        background: 'transparent',
        backdrop: false,
        didOpen: () => {
            // Lógica para mostrar/ocultar el input del código promocional
            const radios = document.querySelectorAll('input[name="payment"]');
            const promoContainer = document.getElementById('promo-container');
            const payBtn = document.querySelector('.btn-checkout-pay');

            radios.forEach(radio => {
                radio.addEventListener('change', (e) => {
                    if (e.target.value === 'promo') {
                        promoContainer.style.display = 'block';
                        payBtn.innerHTML = '<i class="fas fa-check-circle"></i> Canjear código';
                    } else {
                        promoContainer.style.display = 'none';
                        payBtn.innerHTML = '<i class="fas fa-shield-check"></i> Pagar de forma segura';
                    }
                });
            });
        }
    });
}

/**
 * Procesa el pago o el código promocional
 */
async function processPayment() {
    const paymentMethod = document.querySelector('input[name="payment"]:checked').value;
    const selectedPlan = document.querySelector('input[name="billing"]:checked')?.value || 'annual';
    const productId = selectedPlan === 'annual' ? 'pro_annual' : 'pro_monthly';
    
    if (paymentMethod === 'promo') {
        const code = document.getElementById('promo-input').value.trim().toUpperCase();
        if (!code) {
            Swal.showValidationMessage('Por favor ingresa un código');
            return;
        }
        
        // Validar el código en el servidor — Admin SDK actualiza user.plan (las
        // Firestore Rules bloquean que el cliente lo cambie directamente)
        Swal.showLoading();
        try {
            const redeemCF = firebase.functions().httpsCallable('redeemPromoCode');
            const result   = await redeemCF({ code });

            if (result.data?.success) {
                DB.data.user.plan = 'pro'; // Sincronizar memoria local
                updateStatsDisplay();
                updateProfileStats();
                renderLessonList();
                Swal.fire({
                    html: `
                        <div style="text-align: center; padding: 10px 0;">
                            <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 25px rgba(245, 158, 11, 0.4); animation: floatCrown 3s ease-in-out infinite;">
                                <i class="fas fa-crown" style="font-size: 40px; color: white;"></i>
                            </div>
                            <h2 style="font-size: 28px; font-weight: 900; color: #1e293b; margin: 0 0 12px; letter-spacing: -0.5px;">¡Bienvenido a Pro!</h2>
                            <p style="font-size: 16px; color: #64748b; margin: 0 0 24px; line-height: 1.6;">Has desbloqueado acceso ilimitado a todos los módulos y funciones premium.</p>
                            <div style="background: #f8fafc; border-radius: 16px; padding: 16px; display: inline-block; border: 1px solid #e2e8f0;">
                                <span style="font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 1px;">Estado de cuenta:</span>
                                <span style="display: inline-block; margin-left: 8px; background: #dcfce7; color: #15803d; padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: 800;">ACTIVA</span>
                            </div>
                        </div>
                    `,
                    showConfirmButton: true,
                    confirmButtonText: '¡Empezar a aprender!',
                    confirmButtonColor: '#f59e0b',
                    customClass: {
                        popup: 'premium-success-popup',
                        confirmButton: 'btn-premium-success'
                    },
                    width: '450px',
                    padding: '30px'
                });
            }
        } catch (cfErr) {
            const msg = cfErr.code === 'functions/not-found'
                ? 'El código ingresado no es válido.'
                : 'No se pudo procesar el código. Inténtalo de nuevo.';
            showCustomAlert('Error', msg, 'error');
        }
    } else {
        // Redirección a pasarela de pago (Stripe/PayPal)
        Swal.fire({
            title: 'Redirigiendo...',
            html: 'Preparando pasarela de pago segura...',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        try {
            const createCheckoutSession = firebase.functions().httpsCallable('createCheckoutSession');
            const result = await createCheckoutSession({
                productId: productId,
                provider: paymentMethod === 'card' ? 'stripe' : 'paypal'
            });

            if (result.data && result.data.url) {
                window.location.href = result.data.url;
            } else {
                throw new Error('No se recibió URL de pago');
            }
        } catch (error) {
            console.error('Error al crear sesión de pago:', error);
            showCustomAlert('Error', 'No se pudo iniciar la sesión de pago. Inténtalo de nuevo.', 'error');
        }
    }
}

/**
 * Muestra el modal para gestionar la suscripción Pro (Cancelar)
 */
function showManageProModal() {
    const u = DB.data.user;

    // Nombre del plan
    const planName = u.productId === 'pro_monthly' ? 'Pro Mensual' : 'Pro Anual';

    // Fecha de activación
    const sinceStr = u.proSince
        ? new Date(u.proSince).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
        : '—';

    // Fecha de próximo cobro / expiración
    const expiresStr = u.proExpiresAt
        ? new Date(u.proExpiresAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
        : '—';

    // Proveedor de pago
    const providerLabel = u.paymentProvider === 'paypal' ? 'PayPal'
        : u.paymentProvider === 'stripe' ? 'Tarjeta (Stripe)'
        : '—';

    Swal.fire({
        html: `
            <div style="text-align: center; padding: 10px 0;">
                <div style="width: 70px; height: 70px; background: rgba(16, 185, 129, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; border: 2px solid rgba(16, 185, 129, 0.2);">
                    <i class="fas fa-check-circle" style="font-size: 32px; color: #10b981;"></i>
                </div>
                <h2 style="font-size: 26px; font-weight: 900; color: var(--heading-color); margin: 0 0 12px; letter-spacing: -0.5px;">Suscripción Activa</h2>
                <p style="font-size: 15px; color: var(--text-muted); margin: 0 0 24px; line-height: 1.6;">Actualmente disfrutas de todos los beneficios de NetLearn Pro.</p>
                
                <div style="background: var(--input-bg); border-radius: 16px; padding: 20px; text-align: left; border: 1px solid var(--input-border); margin-bottom: 24px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Plan actual</span>
                        <span style="color: var(--heading-color); font-weight: 800; font-size: 14px;">${planName}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Activo desde</span>
                        <span style="color: var(--heading-color); font-weight: 800; font-size: 14px;">${sinceStr}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Expira el</span>
                        <span style="color: var(--heading-color); font-weight: 800; font-size: 14px;">${expiresStr}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Pago realizado con</span>
                        <span style="color: var(--heading-color); font-weight: 800; font-size: 14px;">${providerLabel}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Estado</span>
                        <span style="color: #10b981; font-weight: 800; font-size: 14px;">Activo</span>
                    </div>
                </div>
            </div>
        `,
        showCancelButton: true,
        showConfirmButton: true,
        confirmButtonText: 'Cerrar',
        cancelButtonText: 'Cancelar suscripción',
        confirmButtonColor: '#049FD9',
        cancelButtonColor: 'transparent',
        customClass: {
            popup: 'manage-pro-popup',
            cancelButton: 'btn-cancel-sub'
        },
        width: '450px',
        padding: '30px'
    }).then((result) => {
        if (result.dismiss === Swal.DismissReason.cancel) {
            confirmCancelSubscription();
        }
    });
}

/**
 * Confirmación de doble paso para cancelar la suscripción
 */
function confirmCancelSubscription() {
    Swal.fire({
        title: '¿Estás seguro?',
        html: `
            <p style="color: var(--text-muted); margin-bottom: 16px;">Si cancelas tu suscripción, perderás acceso a:</p>
            <ul style="text-align: left; color: var(--text-color); font-weight: 500; margin-bottom: 20px; padding-left: 20px;">
                <li style="margin-bottom: 8px;">Vidas ilimitadas</li>
                <li style="margin-bottom: 8px;">Módulos avanzados</li>
                <li style="margin-bottom: 8px;">Certificados de finalización</li>
            </ul>
            <p style="color: #ef4444; font-weight: 700; font-size: 14px;">Esta acción no se puede deshacer.</p>
        `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Sí, cancelar suscripción',
        cancelButtonText: 'Mantener mi plan',
        reverseButtons: true
    }).then(async (result) => {
        if (result.isConfirmed) {
            // Cancelar en el servidor — las Firestore Rules impiden que
            // el cliente baje user.plan directamente
            try {
                const cancelCF = firebase.functions().httpsCallable('cancelSubscription');
                await cancelCF();
                // Limpiar todos los campos pro en memoria
                DB.data.user.plan                 = 'free';
                DB.data.user.proSince              = null;
                DB.data.user.proExpiresAt          = null;
                DB.data.user.productId             = null;
                DB.data.user.paymentProvider       = null;
                DB.data.user.paypalSubscriptionId  = null;
                updateStatsDisplay();
                updateProfileStats();
                renderLessonList();
                showCustomAlert('Suscripción Cancelada', 'Tu plan ha vuelto a la versión gratuita. Esperamos verte de nuevo pronto en NetLearn Pro.', 'info');
            } catch (cfErr) {
                showCustomAlert('Error', 'No se pudo procesar la cancelación. Inténtalo de nuevo.', 'error');
            }
        }
    });
}

/**
 * Inicia una lección y muestra su primer ejercicio
 * @param {Object} lesson - Objeto de lección con sus ejercicios
 */
function startLesson(lesson) {
    // Bloquear acceso a lecciones premium para usuarios free
    if (lesson.requiresPro && !DB.isPro()) {
        showUpgradeModal();
        return;
    }

    if (!DB.isPro() && DB.getLives() <= 0) {
        showCustomAlert('¡Sin vidas!', 'Espera a que se recarguen para seguir aprendiendo 💔', 'error');
        return;
    }

    // Create a DEEP copy of the lesson to prevent any mutation of global state
    // structuredClone is a modern API perfect for this
    currentActiveLesson = structuredClone(lesson);
    currentExerciseIndex = 0;
    currentLessonPoints = 0;

    // Stats init
    lessonStartTime = Date.now();
    initialExerciseCount = lesson.exercises.filter(ex => ex.type !== 'theory').length;
    // Store original total for UI stability (includes theory)
    currentActiveLesson.originalTotal = lesson.exercises.length;
    correctFirstTryCount = 0;

    // Switching Views
    document.getElementById('lesson-list-view').style.display = 'none';
    document.getElementById('lesson-view').style.display = 'block';

    // Ocultar header del dashboard durante la lección
    const dashboardHeader = document.getElementById('dashboard-header');
    if (dashboardHeader) dashboardHeader.style.display = 'none';

    // Update Header
    const titleNav = document.getElementById('lesson-title-nav');
    if (titleNav) titleNav.textContent = lesson.title;

    // Actualizar vidas en el contador de la lección
    updateStatsDisplay();

    // Reset Screens
    document.getElementById('completion-screen').classList.remove('show');
    document.getElementById('exercise-content').style.display = 'block';

    sessionStorage.setItem('activeLessonState', JSON.stringify({ 
        lessonId: currentActiveLesson.id, 
        index: currentExerciseIndex,
        points: currentLessonPoints
    }));

    renderExercise();
    updateProgress();
    updateExerciseCounter();
}

/**
 * Sale de la lección actual con confirmación del usuario
 */
function exitLesson() {
    // console.log("exitLesson called");
    if (typeof Swal === 'undefined') {
        console.error("SweetAlert2 is not loaded!");
        if (confirm("¿Salir de la lección? (Backup confirm)")) {
            returnToLessons();
        }
        return;
    }

    Swal.fire({
        title: '¿Salir de la lección?',
        text: "Perderás el progreso de esta lección si sales ahora.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Sí, salir',
        cancelButtonText: 'Continuar aprendiendo',
        background: '#fff',
        borderRadius: '16px'
    }).then((result) => {
        if (result.isConfirmed) {
            // console.log("User confirmed exit");
            returnToLessons();
        }
    });
}

function returnToLessons() {
    currentActiveLesson = null;
    sessionStorage.removeItem('activeLessonState');
    document.getElementById('lesson-view').style.display = 'none';
    document.getElementById('lesson-list-view').style.display = 'block';

    // Mostrar header del dashboard nuevamente
    const dashboardHeader = document.getElementById('dashboard-header');
    if (dashboardHeader) dashboardHeader.style.display = 'flex';

    // Refresh stats and list in case of changes
    updateStatsDisplay();
    renderLessonList();
}

function updateExerciseCounter() {
    if (!currentActiveLesson) return;

    // UX Fix: Don't show "8 of 7". If we are past the original set, show "Repaso".
    const total = currentActiveLesson.originalTotal || currentActiveLesson.exercises.length;
    const current = currentExerciseIndex + 1;
    const counter = document.getElementById('exercise-counter');

    if (counter) {
        if (current > total) {
            counter.innerHTML = '<span style="color: #ef4444;"><i class="fas fa-sync-alt"></i> Repaso</span>';
        } else {
            counter.textContent = `Ejercicio ${current} de ${total}`;
        }
    }
}

function updateProgress() {
    if (!currentActiveLesson) return;
    const progress = ((currentExerciseIndex) / currentActiveLesson.exercises.length) * 100;
    // Usar siempre el ID correcto del HTML
    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = `${progress}%`;
}

/**
 * Renderiza el ejercicio actual en pantalla
 * Maneja theory, multiple-choice e input types
 */
function renderExercise() {
    const container = document.getElementById('exercise-container'); // Container for dynamic content
    // Note: In old code it was 'exercise-content'.
    // If 'exercise-container' doesn't exist, we might need to use 'exercise-content' or clear it.

    const contentDiv = document.getElementById('exercise-content');
    if (contentDiv) {
        contentDiv.style.display = 'block'; // Ensure visible
        // We'll use a specific inner container if possible, or clear contentDiv
        // Let's assume contentDiv is the container based on old code
        // But my previous 'renderLessonList' setup might expect 'exercise-container' inside.
        // Let's check IDs in a moment. safest is to use the existing 'exercise-content'.

        // Wait, the new `index.html` structure might differ. 
        // I will target 'exercise-content' as that is what I see in old code.
    }

    const exercise = currentActiveLesson.exercises[currentExerciseIndex];
    if (!exercise) return; // Should not happen

    // Helper to get or create container
    let exerciseBody = document.getElementById('exercise-body');
    if (!exerciseBody) {
        // Clear content and recreate structure if needed, or just append
        contentDiv.innerHTML = '';
        exerciseBody = document.createElement('div');
        exerciseBody.id = 'exercise-body';
        contentDiv.appendChild(exerciseBody);

        // Add footer/buttons if missing
        // For now, let's assume the HTML structure provides buttons and we just update them.
        // Or we re-render the WHOLE content div like the old code.
    }

    // Let's recreate the "Old Code" style of replacing innerHTML of 'exercise-content' 
    // but with my new styling classes if possible.

    const isFirst = currentExerciseIndex === 0;
    // We need to render buttons dynamically because their state changes

    let contentHTML = '';

    if (exercise.type === 'theory') {
        contentHTML = `
            <div class="theory-card">
                <h3>${exercise.content.title || ''}</h3>
                <div class="theory-text">${exercise.content.text || exercise.content}</div>
            </div>
        `;
    } else if (exercise.type === 'multiple-choice' || exercise.type === 'multiple_choice') {
        contentHTML = `
            <div class="question-container">
                <h3 class="question-text">${escapeHTML(exercise.question)}</h3>
                <div class="options-grid">
                    ${exercise.options.map((opt, i) => `
                        <button class="option-btn" onclick="selectOption(${i})" data-index="${i}">${escapeHTML(opt)}</button>
                    `).join('')}
                </div>
            </div>
        `;
    } else if (exercise.type === 'input') {
        contentHTML = `
            <div class="question-container">
                <h3 class="question-text">${escapeHTML(exercise.question)}</h3>
                <input type="text" id="answer-input" class="exercise-input" placeholder="Tu respuesta..." autocomplete="off">
            </div>
        `;
    }

    // Añadir banner de reintento al inicio del contenido (fuente única)
    if (exercise.isRetry) {
        contentHTML = `
            <div class="retry-banner">
                <i class="fas fa-history"></i> Repasando error anterior
            </div>
        ` + contentHTML;
    }

    // Render Logic
    contentDiv.innerHTML = `
        ${contentHTML}
        <div class="feedback" id="feedback-message" style="display:none;"></div>
        <div class="lesson-footer">
            <button class="action-btn primary" id="check-button" onclick="${exercise.type === 'theory' ? 'nextExercise()' : 'checkAnswer()'}" ${exercise.type === 'theory' ? '' : 'disabled'}>
                ${exercise.type === 'theory' ? 'Continuar' : 'Comprobar'}
            </button>
        </div>
    `;

    // Focus input if exists
    const input = document.getElementById('answer-input');
    if (input) {
        input.focus();
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') checkAnswer();
        });
        // Enable button on input
        input.addEventListener('input', (e) => {
            const btn = document.getElementById('check-button');
            if (btn) btn.disabled = e.target.value.trim().length === 0;
        });
    }

}

function selectOption(index) {
    const btns = document.querySelectorAll('.option-btn');
    btns.forEach(b => b.classList.remove('selected'));

    const selected = document.querySelector(`.option-btn[data-index="${index}"]`);
    if (selected) selected.classList.add('selected');

    const checkBtn = document.getElementById('check-button');
    if (checkBtn) checkBtn.disabled = false;
}

/**
 * Verifica la respuesta del usuario y proporciona feedback
 * - Maneja vida y reintentos
 * - Actualiza progreso y UI
 */
function checkAnswer() {
    const exercise = currentActiveLesson.exercises[currentExerciseIndex];
    let isCorrect = false;
    let explanation = exercise.explanation || "";

    if (exercise.type === 'multiple-choice' || exercise.type === 'multiple_choice') {
        const selected = document.querySelector('.option-btn.selected');
        if (!selected) return;
        const val = parseInt(selected.dataset.index);
        if (val === exercise.correctAnswer) isCorrect = true;

        // Visual feedback on options
        const btns = document.querySelectorAll('.option-btn');
        btns.forEach(b => {
            b.disabled = true;
            if (parseInt(b.dataset.index) === exercise.correctAnswer) b.classList.add('correct');
            else if (b.classList.contains('selected')) b.classList.add('incorrect');
        });
    } else if (exercise.type === 'input') {
        const input = document.getElementById('answer-input');
        if (!input) return;
        input.disabled = true;

        // Normalización para flexibilidad
        const normalize = (str) => str.trim().toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // Quitar acentos
            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "") // Quitar puntuación
            .replace(/\s{2,}/g, " "); // Espacios múltiples

        const userVal = normalize(input.value);
        const correctVal = normalize(exercise.correctAnswer);

        // Lógica de aceptación flexible
        // 1. Coincidencia exacta normalizada
        // 2. Si la respuesta correcta está contenida en la del usuario (para frases largas)
        // 3. Si la respuesta del usuario está contenida en la correcta (para respuestas cortas)
        if (userVal === correctVal ||
            (correctVal.length > 3 && userVal.includes(correctVal)) ||
            (userVal.length > 3 && correctVal.includes(userVal))) {
            isCorrect = true;
        } else {
            explanation = `Respuesta correcta: ${exercise.correctAnswer}. ` + explanation;
        }
    }

    const feedback = document.getElementById('feedback-message');
    const checkBtn = document.getElementById('check-button');

    feedback.style.display = 'block';

    if (isCorrect) {
        feedback.className = 'feedback success';
        // Estilo específico: "¡Correcto!" en verde oscuro, explicación en gris oscuro
        feedback.innerHTML = `<i class="fas fa-check-circle"></i> <strong style="color: #15803d;">¡Correcto!</strong> <span style="color: #334155;">${escapeHTML(explanation)}</span>`;
        // playSound('correct');
        currentLessonPoints += 10;

        // Track accuracy (only counts if it's the first attempt at this specific exercise ID/content)
        // Since we copy exercises, we check if it was marked as a retry
        if (!exercise.isRetry) {
            correctFirstTryCount++;
        }

        checkBtn.textContent = 'Continuar';
        checkBtn.onclick = nextExercise;
        checkBtn.className = 'action-btn success';
    } else {
        feedback.className = 'feedback error';

        // Re-queue the current exercise to retry at the end
        // Mark as retry so we can show a special header
        const retryExercise = { ...exercise, isRetry: true };
        currentActiveLesson.exercises.push(retryExercise);
        // console.log("Pushed retry exercise:", retryExercise);

        let retryMsg = "<br><small style='color: #ef4444; font-weight: 600;'>🔄 Repasaremos esto al final de la lección.</small>";
        // Estilo específico: "Incorrecto" en rojo oscuro, explicación en gris oscuro
        feedback.innerHTML = `<i class="fas fa-times-circle"></i> <strong style="color: #b91c1c;">Incorrecto.</strong> <span style="color: #334155;">${escapeHTML(explanation)}</span>${retryMsg}`;
        // playSound('wrong');

        // Solo descontar vida si NO es un reintento (Bug Fix)
        // Dificultad aumentada: Descontar vida SIEMPRE, incluso en reintentos
        if (!DB.isPro()) {
            const currentLives = DB.getStats().lives;
            DB.deductLife();

            // Animar la desaparición del corazón perdido
            animateEnergyLoss(currentLives - 1);

            updateStatsDisplay();

            const livesDisplay = document.getElementById('energy-display');

            if (livesDisplay) {
                livesDisplay.classList.add('shake');
                setTimeout(() => livesDisplay.classList.remove('shake'), 500);
            }

            if (DB.getLives() <= 0) {
            setTimeout(() => {
                const currentNodes = DB.getStats().nodes || 0;
                const RECHARGE_COST = 100;
                const canAfford = currentNodes >= RECHARGE_COST;

                Swal.fire({
                    title: '¡Te quedaste sin energía!',
                    html: `
                        <p style="margin-bottom:16px;">Vuelve más tarde para recuperar energías 💔</p>
                        <div style="background:#f1f5f9;border-radius:12px;padding:14px;margin-bottom:4px;">
                            <div style="font-weight:700;margin-bottom:6px;">⚡ Recarga instantánea</div>
                            <div style="font-size:13px;color:#64748b;">Restaura todas las energías</div>
                            <div style="margin-top:8px;font-weight:800;letter-spacing:1px;">100 <span style="color:#00C8FF;">Nodos</span> → +5 ⚡</div>
                            <div style="margin-top:4px;font-size:13px;color:${canAfford ? '#10b981' : '#ef4444'}">
                                Tu saldo: <b>${currentNodes} Nodos</b> ${canAfford ? '✔' : '(saldo insuficiente)'}
                            </div>
                        </div>`,
                    icon: 'error',
                    showDenyButton: canAfford,
                    confirmButtonText: 'Volver al inicio',
                    confirmButtonColor: '#64748b',
                    denyButtonText: '⚡ Recargar (100 Nodos)',
                    denyButtonColor: '#00C8FF',
                    allowOutsideClick: false
                }).then((result) => {
                    if (result.isDenied) {
                        // Gastar nodos y recargar energía
                        const spend = DB.spendNodes(RECHARGE_COST);
                        if (spend.success) {
                            // Rellenar todas las vidas
                            while (DB.getLives() < 5) {
                                DB.regenerateLife();
                            }
                            updateStatsDisplay();
                            showCustomAlert('¡Energía recargada!', `⚡ Tienes 5 energías de nuevo.<br><span style="color:#00C8FF;">Te quedan <b>${spend.remaining} Nodos</b>.</span>`, 'success');
                        }
                    } else {
                        returnToLessons();
                    }
                });
            }, 1000); // Give time to see feedback
            return;
        }
        } // end if (!DB.isPro())

        currentLessonPoints += 5; // Partial credit
        checkBtn.textContent = 'Continuar';
        checkBtn.onclick = nextExercise;
    }
}

function previousExercise() {
    if (currentExerciseIndex > 0) {
        currentExerciseIndex--;
        renderExercise();
        updateProgress();
    }
}

function nextExercise() {
    currentExerciseIndex++;
    if (currentExerciseIndex < currentActiveLesson.exercises.length) {
        sessionStorage.setItem('activeLessonState', JSON.stringify({ 
            lessonId: currentActiveLesson.id, 
            index: currentExerciseIndex,
            points: currentLessonPoints
        }));
        renderExercise();
        updateProgress();
        updateExerciseCounter();
    } else {
        completeLesson();
    }
}

function completeLesson() {
    sessionStorage.removeItem('activeLessonState');
    // Force progress bar to 100%
    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = '100%';

    document.getElementById('exercise-content').style.display = 'none';
    const completionScreen = document.getElementById('completion-screen');
    completionScreen.classList.add('show');

    // Save Data
    DB.addPoints(currentLessonPoints);
    const NODES_PER_LESSON = 50;
    DB.addNodes(NODES_PER_LESSON);
    DB.completeLesson(currentActiveLesson.id);
    DB.updateStreak();

    // Update UI
    const pointsDisplay = document.getElementById('lesson-points'); // Check ID
    if (pointsDisplay) pointsDisplay.textContent = currentLessonPoints;

    const nodesEarnedDisplay = document.getElementById('lesson-nodes-earned');
    if (nodesEarnedDisplay) nodesEarnedDisplay.textContent = NODES_PER_LESSON;

    // Calculate Stats
    const endTime = Date.now();
    const durationSeconds = Math.floor((endTime - lessonStartTime) / 1000);
    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    let accuracy = 0;
    if (initialExerciseCount > 0) {
        accuracy = Math.round((correctFirstTryCount / initialExerciseCount) * 100);
    }

    // Update Stats UI
    const timeEl = document.getElementById('lesson-time');
    const accEl = document.getElementById('lesson-accuracy');
    if (timeEl) timeEl.textContent = timeString;
    if (accEl) accEl.textContent = `${accuracy}%`;

    // Alternate ID check
    const pointsEarned = document.getElementById('lesson-points-earned');
    if (pointsEarned) pointsEarned.textContent = currentLessonPoints;

    updateStatsDisplay();
}

// --- Theme Management ---

function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    // Apply saved or system preference
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.body.classList.add('dark-mode');
    }

    if (themeToggle) {
        // Set initial aria-label
        const isDark = document.body.classList.contains('dark-mode');
        themeToggle.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');

        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            const isDarkNow = document.body.classList.contains('dark-mode');

            // Save preference
            localStorage.setItem('theme', isDarkNow ? 'dark' : 'light');
            themeToggle.setAttribute('aria-label', isDarkNow ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
        });
    }
}

// Initialize theme on load
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    
    // Resume lesson if page was refreshed
    const savedState = sessionStorage.getItem('activeLessonState');
    if (savedState) {
        try {
            const state = JSON.parse(savedState);
            // Wait for DB to be ready before resuming
            DB.onReady((isLoggedIn) => {
                if (isLoggedIn) {
                    // Find the lesson object — `lessons` es el array plano de lessons.js
                    let lessonToResume = lessons.find(l => l.id === state.lessonId) ?? null;
                    
                    if (lessonToResume) {
                        // Re-initialize lesson state
                        currentActiveLesson = structuredClone(lessonToResume);
                        currentExerciseIndex = state.index;
                        currentLessonPoints = state.points;
                        lessonStartTime = Date.now();
                        initialExerciseCount = lessonToResume.exercises.filter(ex => ex.type !== 'theory').length;
                        currentActiveLesson.originalTotal = lessonToResume.exercises.length;
                        correctFirstTryCount = 0; // Reset accuracy for resumed session
                        
                        // Switch views
                        document.getElementById('app-dashboard').style.display = 'block';
                        document.getElementById('lesson-list-view').style.display = 'none';
                        document.getElementById('lesson-view').style.display = 'block';
                        
                        const dashboardHeader = document.getElementById('dashboard-header');
                        if (dashboardHeader) dashboardHeader.style.display = 'none';
                        
                        const titleNav = document.getElementById('lesson-title-nav');
                        if (titleNav) titleNav.textContent = lessonToResume.title;
                        
                        document.getElementById('completion-screen').classList.remove('show');
                        document.getElementById('exercise-content').style.display = 'block';
                        
                        renderExercise();
                        updateProgress();
                        updateExerciseCounter();
                    }
                }
            });
        } catch (e) {
            console.error("Error resuming lesson", e);
            sessionStorage.removeItem('activeLessonState');
        }
    }
});

/**
 * Cuando el usuario regresa desde PayPal/Stripe usando el botón atrás,
 * el navegador restaura la página desde el bfcache con el modal de
 * "Redirigiendo..." aún abierto. Este listener lo cierra automáticamente.
 */
window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        // La página viene del bfcache (botón atrás desde PayPal/Stripe).
        // El DOM de Swal queda en estado corrupto, así que recargamos limpio.
        window.location.reload();
    }
});

/**
 * Verifica si la URL contiene parámetros de éxito o cancelación de pago
 */
function checkPaymentStatus() {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');

    if (paymentStatus === 'success') {
        // Limpiar la URL
        window.history.replaceState({}, document.title, window.location.pathname);

        // Con PayPal Subscriptions el webhook puede tardar varios segundos en
        // activar el plan. Hacemos polling a Firestore hasta 20 seg antes de
        // mostrar el modal de éxito, para que el usuario vea su estado actualizado.
        async function waitForPlanActivation(timeoutMs = 20000) {
            const interval = 2000;
            const start    = Date.now();
            while (Date.now() - start < timeoutMs) {
                await new Promise(r => setTimeout(r, interval));
                try {
                    // Refrescar datos desde Firestore
                    await DB._loadFromFirestore();
                } catch (_) { /* ignorar errores de red durante polling */ }
                if (DB.isPro()) return true;
            }
            return DB.isPro();
        }

        Swal.fire({
            html: `
                <div style="text-align: center; padding: 10px 0;">
                    <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 25px rgba(16, 185, 129, 0.4);">
                        <i class="fas fa-check" style="font-size: 40px; color: white;"></i>
                    </div>
                    <h2 style="font-size: 28px; font-weight: 900; color: #1e293b; margin: 0 0 12px; letter-spacing: -0.5px;">¡Pago Exitoso!</h2>
                    <p style="font-size: 16px; color: #64748b; margin: 0 0 24px; line-height: 1.6;">Tu transacción se ha completado correctamente. Activando tu plan…</p>
                </div>
            `,
            allowOutsideClick: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
                waitForPlanActivation().then(activated => {
                    Swal.fire({
                        html: `
                            <div style="text-align: center; padding: 10px 0;">
                                <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 25px rgba(16, 185, 129, 0.4);">
                                    <i class="fas fa-${activated ? 'crown' : 'check'}" style="font-size: 40px; color: white;"></i>
                                </div>
                                <h2 style="font-size: 28px; font-weight: 900; color: #1e293b; margin: 0 0 12px; letter-spacing: -0.5px;">${activated ? '¡Bienvenido a Pro!' : '¡Pago recibido!'}</h2>
                                <p style="font-size: 16px; color: #64748b; margin: 0 0 24px; line-height: 1.6;">${activated ? 'Tu plan Pro ya está activo. ¡Disfruta el acceso ilimitado!' : 'Tu pago fue procesado. Si los cambios no se reflejan en unos minutos, recarga la página.'}</p>
                            </div>
                        `,
                        showConfirmButton: true,
                        confirmButtonText: activated ? '¡Empezar a aprender!' : 'Continuar',
                        confirmButtonColor: '#10b981',
                        customClass: { popup: 'premium-success-popup', confirmButton: 'btn-premium-success' },
                        width: '450px',
                        padding: '30px'
                    }).then(() => {
                        updateStatsDisplay();
                        updateProfileStats();
                        renderLessonList();
                    });
                });
            },
            width: '450px',
            padding: '30px'
        });
    } else if (paymentStatus === 'cancel') {
        // Limpiar la URL
        window.history.replaceState({}, document.title, window.location.pathname);
        
        showCustomAlert('Pago Cancelado', 'Has cancelado el proceso de pago.', 'info');
    }
}
