// Variables de estado del juego (Visual / Session)
let currentModule = 0;
// Points, Streak, Lives, CompletedLessons, UserName are now managed by DB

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

        // Recargar la página automáticamente después de 1.5 segundos
        // Esto asegura que el estado se limpie y el dashboard cargue correctamente
        setTimeout(() => {
            window.location.reload();
        }, 1500);
    } catch (e) {
        console.error("Error in skip:", e);
        // Fallback inmediato
        window.location.reload();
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

        let html = `<p class="question-text" style="font-size: 18px; margin-bottom: 20px;">${q.question}</p>`;
        html += `<div class="options-grid">`;
        q.options.forEach((opt, idx) => {
            // Añadido type="button" para evitar recargas
            html += `<button type="button" class="option-btn" onclick="answerPlacement(${idx})">${opt}</button>`;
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
    // DB is already initialized by db.js inclusion
    checkUserSession();
    updateStatsDisplay(); // Load initial stats from DB
    renderLessonList();

    // Start life regeneration timer loop
    setInterval(checkLifeRegeneration, 1000);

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
    const name = DB.getUserName();
    const loginView = document.getElementById('login-view');

    // Verificar si el usuario cerró sesión explícitamente
    const userLoggedOut = sessionStorage.getItem('userLoggedOut');

    if (name && !userLoggedOut) {
        // Valid session and user didn't explicitly logout
        loginView.style.display = 'none';
        startLoadingSequence();
    } else {
        // No session or user logged out
        loginView.style.display = 'flex';
        document.getElementById('loading-view').style.display = 'none';
        document.getElementById('app-dashboard').style.display = 'none';

        // Clear the logout flag if it exists
        if (userLoggedOut) {
            sessionStorage.removeItem('userLoggedOut');
        }
    }
}

/**
 * Maneja el envío del formulario de login
 * Valida campos y realiza autenticación contra la base de datos local
 */
function submitLogin() {
    const identifierInput = document.getElementById('login-identifier');
    const passwordInput = document.getElementById('login-password');

    const identifier = identifierInput.value.trim();
    const password = passwordInput.value.trim();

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
        const result = DB.loginUser(identifier, password);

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

function submitRegister() {
    const nameInput = document.getElementById('register-name');
    const emailInput = document.getElementById('register-email');
    const passwordInput = document.getElementById('register-password');

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    // Validación de campos vacíos primero
    if (!name || !email || !password) {
        if (!name) nameInput.classList.add('input-error');
        if (!email) emailInput.classList.add('input-error');
        if (!password) passwordInput.classList.add('input-error');

        setTimeout(() => {
            document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
        }, 2000);
        return;
    }

    // Validación de nombre
    if (name.length < 3) {
        nameInput.classList.add('input-error');
        setTimeout(() => nameInput.classList.remove('input-error'), 2000);
        return;
    }

    // Validación de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        emailInput.classList.add('input-error');
        setTimeout(() => emailInput.classList.remove('input-error'), 2000);
        return;
    }

    // Validación de contraseña
    if (password.length < 6) {
        passwordInput.classList.add('input-error');
        setTimeout(() => passwordInput.classList.remove('input-error'), 2000);
        return;
    }

    // Intentar registro - las validaciones de formato ya se hicieron arriba
    const result = DB.registerUser(name, email, password);

    if (result.success) {
        // Registro exitoso - limpiar y cambiar a login
        nameInput.value = '';
        emailInput.value = '';
        passwordInput.value = '';

        showLogin();

        // Pre-llenar email
        setTimeout(() => {
            const loginIdentifier = document.getElementById('login-identifier');
            const loginPassword = document.getElementById('login-password');

            if (loginIdentifier) {
                loginIdentifier.value = email;
                loginIdentifier.classList.remove('input-error');
            }
            if (loginPassword) {
                loginPassword.value = '';
                loginPassword.classList.remove('input-error');
            }
        }, 100);
    } else {
        // Error de duplicados - solo feedback visual
        if (result.errorCode === 'EMAIL_EXISTS') {
            emailInput.classList.add('input-error');
            emailInput.focus();
            setTimeout(() => emailInput.classList.remove('input-error'), 2000);
        } else if (result.errorCode === 'NAME_EXISTS') {
            nameInput.classList.add('input-error');
            nameInput.focus();
            setTimeout(() => nameInput.classList.remove('input-error'), 2000);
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
    const loginCard = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');

    loginCard.style.display = 'none';
    registerCard.style.display = 'block';

    // Add animation class if not present
    registerCard.classList.add('fade-in');

    // Limpiar cualquier estado de error residual en los campos
    const registerName = document.getElementById('register-name');
    const registerEmail = document.getElementById('register-email');
    const registerPassword = document.getElementById('register-password');

    if (registerName) registerName.classList.remove('input-error');
    if (registerEmail) registerEmail.classList.remove('input-error');
    if (registerPassword) registerPassword.classList.remove('input-error');
}

function showLogin(e) {
    if (e) e.preventDefault();
    const loginCard = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');

    registerCard.style.display = 'none';
    loginCard.style.display = 'block';

    // Add animation class
    loginCard.classList.add('fade-in');

    // Limpiar cualquier estado de error residual en los campos
    const loginIdentifier = document.getElementById('login-identifier');
    const loginPassword = document.getElementById('login-password');

    if (loginIdentifier) loginIdentifier.classList.remove('input-error');
    if (loginPassword) loginPassword.classList.remove('input-error');
}

function forgotPassword(e) {
    if (e) e.preventDefault();
    Swal.fire({
        title: 'Recuperar Contraseña',
        text: 'Ingresa tu correo electrónico y te enviaremos las instrucciones.',
        input: 'email',
        inputPlaceholder: 'tu@email.com',
        showCancelButton: true,
        confirmButtonText: 'Enviar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9',
        validationMessage: 'Por favor ingresa un correo válido'
    }).then((result) => {
        if (result.isConfirmed) {
            Swal.fire({
                icon: 'success',
                title: '¡Correo enviado!',
                text: `Hemos enviado un enlace de recuperación a ${result.value}`,
                confirmButtonColor: '#10B981'
            });
        }
    });
}

function resetPasswordLoggedIn() {
    const user = DB.data.user;
    if (!user || !user.email) {
        Swal.fire('Error', 'No se pudo obtener el correo del usuario.', 'error');
        return;
    }

    Swal.fire({
        title: '¿Restablecer contraseña?',
        text: `Enviaremos un enlace de recuperación a ${user.email}`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Enviar enlace',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9'
    }).then((result) => {
        if (result.isConfirmed) {
            Swal.fire({
                icon: 'success',
                title: '¡Enlace enviado!',
                text: 'Revisa tu bandeja de entrada para continuar.',
                confirmButtonColor: '#10B981'
            });
        }
    });
}

function startLoadingSequence() {
    const loadingView = document.getElementById('loading-view');
    const dashboard = document.getElementById('app-dashboard');

    loadingView.style.display = 'flex';
    loadingView.classList.add('fade-in');

    updateUserInterface(); // Set names

    // Simulate network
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

            // Asegurar que el header esté visible al mostrar el dashboard
            const dashboardHeader = document.getElementById('dashboard-header');
            if (dashboardHeader) dashboardHeader.style.display = 'flex';
        }, 500);
    }, 1500); // 1.5s loading
}

/**
 * Actualiza todos los elementos de la interfaz con stats del usuario actual
 * - Puntos totales
 * - Racha de días
 * - Vidas disponibles
 * - Lecciones completadas
 */
function updateUserInterface() {
    const name = DB.getUserName();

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
            confirmButtonText: 'Sí, salir'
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

    document.getElementById('profile-points').textContent = stats.points;
    document.getElementById('profile-lessons').textContent = completed;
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
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            // Set flag to indicate explicit logout
            sessionStorage.setItem('userLoggedOut', 'true');
            DB.logout();
            location.reload();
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
    document.getElementById('energy-display').textContent = stats.lives;
    document.getElementById('completed-lessons').textContent = completed;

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

        // Icono del nodo según estado y módulo
        const moduleIcons = {
            1: 'fa-network-wired',
            2: 'fa-exchange-alt',
            3: 'fa-shield-alt',
            4: 'fa-rocket'
        };

        if (!isUnlocked) {
            node.innerHTML = '<i class="fas fa-lock"></i>';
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

        if (isUnlocked) {
            card.onclick = () => startLesson(lesson);
        }

        card.innerHTML = `
            <div class="lesson-header">
                <div class="lesson-title">${lesson.title}</div>
                <div class="lesson-status">
                    ${!isUnlocked ? '<i class="fas fa-lock"></i>' : isCompleted ? '<i class="fas fa-check-circle"></i>' : `<i class="fas ${moduleIcons[moduleNumber]}"></i>`}
                </div>
            </div>
            <div class="lesson-description">${lesson.description}</div>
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
 * Inicia una lección y muestra su primer ejercicio
 * @param {Object} lesson - Objeto de lección con sus ejercicios
 */
function startLesson(lesson) {
    if (DB.getLives() <= 0) {
        Swal.fire({
            title: '¡Sin vidas!',
            text: 'Espera a que se recarguen para seguir aprendiendo 💔',
            icon: 'error',
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#049FD9'
        });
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

    // Add retry banner if applicable
    // console.log("Render Exercise:", exercise.question, "isRetry:", exercise.isRetry);
    if (exercise.isRetry) {
        contentHTML += `
            <div class="retry-banner">
                <i class="fas fa-history"></i> Repasando error anterior
            </div>
        `;
    }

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
                <h3 class="question-text">${exercise.question}</h3>
                <div class="options-grid">
                    ${exercise.options.map((opt, i) => `
                        <button class="option-btn" onclick="selectOption(${i})" data-index="${i}">${opt}</button>
                    `).join('')}
                </div>
            </div>
        `;
    } else if (exercise.type === 'input') {
        contentHTML = `
            <div class="question-container">
                <h3 class="question-text">${exercise.question}</h3>
                <input type="text" id="answer-input" class="exercise-input" placeholder="Tu respuesta..." autocomplete="off">
            </div>
        `;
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

    // Force banner render if needed (Emergency fix)
    if (exercise.isRetry) {
        // console.log("Forcing retry banner render");
        const banner = document.createElement('div');
        banner.className = 'retry-banner';
        banner.innerHTML = '<i class="fas fa-history"></i> Repasando error anterior';

        // Insert before the question text or theory card
        const qContainer = contentDiv.querySelector('.question-container') || contentDiv.querySelector('.theory-card');
        if (qContainer) {
            qContainer.parentNode.insertBefore(banner, qContainer);
        } else {
            contentDiv.prepend(banner);
        }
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
        feedback.innerHTML = `<i class="fas fa-check-circle"></i> <strong style="color: #15803d;">¡Correcto!</strong> <span style="color: #334155;">${explanation}</span>`;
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
        feedback.innerHTML = `<i class="fas fa-times-circle"></i> <strong style="color: #b91c1c;">Incorrecto.</strong> <span style="color: #334155;">${explanation}</span>${retryMsg}`;
        // playSound('wrong');

        // Solo descontar vida si NO es un reintento (Bug Fix)
        // Dificultad aumentada: Descontar vida SIEMPRE, incluso en reintentos
        const currentLives = DB.getStats().lives;
        DB.deductLife();

        // Animar la desaparición del corazón perdido
        animateHeartLoss(currentLives - 1);

        updateStatsDisplay();

        const livesDisplay = document.getElementById('lives-display');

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
                            Swal.fire({
                                title: '¡Energía recargada!',
                                html: `<p>⚡ Tienes 5 energías de nuevo.</p><p style="color:#00C8FF;">Te quedan <b>${spend.remaining} Nodos</b>.</p>`,
                                icon: 'success',
                                confirmButtonText: 'Continuar',
                                confirmButtonColor: '#00C8FF',
                                timer: 2500,
                                timerProgressBar: true
                            });
                        }
                    } else {
                        returnToLessons();
                    }
                });
            }, 1000); // Give time to see feedback
            return;
        }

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
        renderExercise();
        updateProgress();
        updateExerciseCounter();
    } else {
        completeLesson();
    }
}

function completeLesson() {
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
document.addEventListener('DOMContentLoaded', initTheme);
