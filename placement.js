/**
 * placement.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Test de nivel inicial (Placement Test): preguntas, respuestas, resultados
 * y desbloqueo de módulos según el desempeño del usuario.
 * Depende de: firebase-service.js (DB), lessons.js (lessons[]),
 *             ui.js (renderLessonList, updateStatsDisplay, updateUserInterface),
 *             app.js (escapeHTML)
 * ─────────────────────────────────────────────────────────────────────────────
 */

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

// ─── Placement Lifecycle ──────────────────────────────────────────────────────

function checkPlacementStatus() {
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

        const intro = document.getElementById('placement-intro');
        if (intro) intro.style.display = 'none';

        const loading = document.getElementById('placement-loading');
        if (loading) loading.style.display = 'block';

        setTimeout(() => {
            const placementView = document.getElementById('placement-view');
            const dashboard = document.getElementById('app-dashboard');

            if (placementView) {
                placementView.classList.add('fade-out');

                if (dashboard) {
                    dashboard.style.display = 'block';
                    dashboard.classList.add('fade-in');
                    const dashboardHeader = document.getElementById('dashboard-header');
                    if (dashboardHeader) dashboardHeader.style.display = 'flex';
                }

                setTimeout(() => {
                    placementView.style.display = 'none';
                    placementView.classList.remove('fade-out');
                    renderLessonList();
                    updateStatsDisplay();
                    updateUserInterface();
                    if (dashboard) { dashboard.style.display = 'block'; dashboard.classList.remove('fade-in'); }
                }, 500);
            }
        }, 1500);
    } catch (e) {
        console.error("Error in skip:", e);
        const placementView = document.getElementById('placement-view');
        if (placementView) placementView.style.display = 'none';
        document.getElementById('app-dashboard').style.display = 'block';
        const dashboardHeader = document.getElementById('dashboard-header');
        if (dashboardHeader) dashboardHeader.style.display = 'flex';
    }
}

function showPlacementQuestion() {
    try {
        const q = PLACEMENT_QUESTIONS[currentPlacementQuestion];
        if (!q) { showPlacementResults(); return; }

        const container = document.getElementById('placement-question-container');
        if (!container) return;

        let html = `<p class="question-text">${escapeHTML(q.question)}</p>`;
        html += `<div class="options-grid">`;
        q.options.forEach((opt, idx) => {
            html += `<button type="button" class="option-btn" data-index="${idx}">` +
                `<span class="option-letter">${String.fromCharCode(65 + idx)}</span>` +
                `<span class="option-text">${escapeHTML(opt)}</span>` +
                `</button>`;
        });
        html += `</div>`;

        container.innerHTML = html;

        // Bind vía JS: el CSP sin 'unsafe-inline' bloquea los onclick inline
        container.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', () => answerPlacement(parseInt(btn.dataset.index, 10)));
        });

        document.getElementById('placement-intro').style.display = 'none';
        document.getElementById('placement-questions').style.display = 'block';
        document.getElementById('placement-results').style.display = 'none';
    } catch (e) {
        console.error("Error showing question:", e);
        showPlacementResults();
    }
}

function answerPlacement(selectedIdx) {
    try {
        const q = PLACEMENT_QUESTIONS[currentPlacementQuestion];
        if (selectedIdx === q.correct) placementScore++;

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

    // Mapeo de puntaje → módulos desbloqueados. Con 4 módulos, escalamos el
    // desbloqueo para que el usuario avanzado no tenga que repetir contenido.
    // El Módulo 4 (nube/avanzado) nunca se desbloquea por placement: se gana.
    if (percentage >= 85) {
        message = "¡Excelente! Dominas los fundamentos. Hemos desbloqueado los Módulos 1, 2 y 3 para ti.";
        unlockModule(1);
        unlockModule(2);
        unlockModule(3);
    } else if (percentage >= 60) {
        message = "¡Muy bien! Tienes una base sólida. Hemos desbloqueado los Módulos 1 y 2 para ti.";
        unlockModule(1);
        unlockModule(2);
    } else if (percentage >= 35) {
        message = "¡Bien hecho! Tienes una buena base. Hemos desbloqueado el Módulo 1 para ti.";
        unlockModule(1);
    } else {
        message = "Gracias por hacer el test. Te recomendamos empezar desde el principio para asentar bases.";
    }

    document.getElementById('placement-result-message').innerText = message;
    DB.setPlacementTestStatus(true);
}

function unlockModule(moduleNum) {
    lessons.forEach(l => {
        if (l.module.includes(`Módulo ${moduleNum}`)) {
            // BUG FIX: usar placementUnlockLesson() en lugar de completeLesson()
            // para NO marcar las lecciones como completadas (✅) — solo desbloquearlas.
            if (l.requiresPro && !DB.isPro()) return;
            DB.placementUnlockLesson(l.id);
        }
    });
    DB.save();
}

function finishPlacementTest() {
    try {
        const results = document.getElementById('placement-results');
        if (results) results.style.display = 'none';

        const loading = document.getElementById('placement-loading');
        if (loading) loading.style.display = 'block';

        setTimeout(() => {
            const placementView = document.getElementById('placement-view');
            const dashboard = document.getElementById('app-dashboard');

            if (placementView) {
                placementView.classList.add('fade-out');

                if (dashboard) { dashboard.style.display = 'block'; dashboard.classList.add('fade-in'); }

                setTimeout(() => {
                    try {
                        placementView.style.display = 'none';
                        placementView.classList.remove('fade-out');
                        renderLessonList();
                        updateStatsDisplay();
                        updateUserInterface();
                        if (dashboard) { dashboard.style.display = 'block'; dashboard.classList.remove('fade-in'); }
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

// ─── Global exposure ──────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
    window.startPlacementTest = startPlacementTest;
    window.skipPlacementTest = skipPlacementTest;
    window.answerPlacement = answerPlacement;
    window.finishPlacementTest = finishPlacementTest;
}
