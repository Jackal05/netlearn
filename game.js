/**
 * game.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Sistema de lecciones y ejercicios: iniciar lección, renderizar ejercicios,
 * comprobar respuestas, sistema de vidas y pantalla de completación.
 * Depende de: firebase-service.js (DB), ui.js (updateStatsDisplay, animateEnergyLoss,
 *             animateEnergyGain, renderLessonList), app.js (escapeHTML, showCustomAlert)
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_LIVES = 5;
const LIFE_REGEN_TIME = 30 * 60 * 1000; // 30 minutos en ms

// ─── Game State ───────────────────────────────────────────────────────────────

let currentActiveLesson = null;
let currentExerciseIndex = 0;
let currentLessonPoints = 0;

// Stats State
let lessonStartTime = 0;
let initialExerciseCount = 0;
let correctFirstTryCount = 0;

// ─── Sin energía / Recarga ──────────────────────────────────────────────────

/**
 * Muestra el modal de "sin energía" con la opción de recargar las 5 energías
 * por 100 nodos. Reutilizable desde el dashboard (al intentar abrir una lección
 * o al pulsar el contador de energía) y desde dentro de una lección.
 *
 * @param {Object}   [opts]
 * @param {boolean}  [opts.fromLesson=false] - Si se invoca dentro de una lección
 *                   (el botón secundario vuelve al inicio); en el dashboard cierra.
 * @param {Function} [opts.onRecharged]      - Callback tras recargar con éxito.
 */
function showOutOfEnergyModal(opts = {}) {
    if (typeof Swal === 'undefined') return;
    const currentNodes = DB.getStats().nodes || 0;
    const RECHARGE_COST = 100;
    const canAfford = currentNodes >= RECHARGE_COST;

    return Swal.fire({
        html: `
            <div class="nrg-modal">
                <div class="nrg-icon"><i class="fas fa-battery-empty"></i></div>
                <h2 class="nrg-title">¡Te quedaste sin energía!</h2>
                <p class="nrg-sub">Espera a que se recargue, o restáurala al instante con tus nodos.</p>
                <div class="nrg-card">
                    <div class="nrg-card-head"><i class="fas fa-bolt"></i> Recarga instantánea</div>
                    <div class="nrg-card-desc">Restaura tus 5 energías ahora mismo</div>
                    <div class="nrg-price">
                        <span class="nrg-cost">100 <span class="nrg-nodes">Nodos</span></span>
                        <i class="fas fa-arrow-right nrg-arrow"></i>
                        <span class="nrg-gain">+5 <i class="fas fa-bolt"></i></span>
                    </div>
                    <div class="nrg-balance ${canAfford ? 'ok' : 'no'}">
                        Tu saldo: <b>${currentNodes} Nodos</b>
                        ${canAfford ? '<i class="fas fa-circle-check"></i>' : '· saldo insuficiente'}
                    </div>
                </div>
            </div>`,
        showDenyButton: canAfford,
        confirmButtonText: opts.fromLesson ? 'Volver al inicio' : 'Cerrar',
        denyButtonText: '<i class="fas fa-bolt"></i> Recargar (100 Nodos)',
        buttonsStyling: false,
        reverseButtons: true,
        allowOutsideClick: !opts.fromLesson,
        customClass: {
            popup: 'swal-themed nrg-popup',
            actions: 'nrg-actions',
            confirmButton: 'nrg-btn nrg-btn--ghost',
            denyButton: 'nrg-btn nrg-btn--primary'
        }
    }).then(async (result) => {
        if (result.isDenied) {
            // ── Economía server-authoritative (H-1) ──────────────
            // La recarga pasa por la CF purchaseStoreItem, que descuenta nodos
            // y setea lives = 5 atómicamente.
            const purchaseResult = await DB.purchaseStoreItemOnServer('life_recharge');
            if (purchaseResult.success) {
                updateStatsDisplay();
                Swal.fire({
                    html: `
                        <div class="nrg-modal">
                            <div class="nrg-icon nrg-icon--success"><i class="fas fa-battery-full"></i></div>
                            <h2 class="nrg-title">¡Energía recargada!</h2>
                            <p class="nrg-sub">Recuperaste tus <b>5 energías</b>. ¡A seguir aprendiendo!</p>
                            <div class="nrg-balance-pill"><i class="fas fa-gem"></i> Saldo: <b>${purchaseResult.remaining} Nodos</b></div>
                        </div>`,
                    buttonsStyling: false,
                    confirmButtonText: '¡Genial!',
                    allowOutsideClick: false,
                    customClass: {
                        popup: 'swal-themed nrg-popup',
                        actions: 'nrg-actions',
                        confirmButton: 'nrg-btn nrg-btn--success'
                    }
                }).then(() => {
                    if (typeof opts.onRecharged === 'function') opts.onRecharged();
                });
            } else {
                showCustomAlert('Error', purchaseResult.error || 'No se pudo recargar la energía.', 'error');
            }
        } else if (opts.fromLesson) {
            returnToLessons();
        }
    });
}

// ─── Lesson Start / Exit ──────────────────────────────────────────────────────

/**
 * Inicia una lección y muestra su primer ejercicio.
 * @param {Object} lesson           - Objeto de lección con sus ejercicios
 * @param {number} [startIndex=0]   - Índice del ejercicio desde donde reanudar
 *                                    (usado al recuperar sesión interrumpida)
 * @param {number} [startPoints=0]  - Puntos acumulados de la sesión anterior
 */
function startLesson(lesson, startIndex = 0, startPoints = 0) {
    if (!DB.isPro() && DB.getLives() <= 0) {
        // En vez de un mensaje sin salida, ofrecemos recargar; si recarga con
        // éxito, la lección arranca automáticamente.
        showOutOfEnergyModal({ onRecharged: () => startLesson(lesson, startIndex, startPoints) });
        return;
    }

    // Deep copy para evitar mutar el estado global
    currentActiveLesson = JSON.parse(JSON.stringify(lesson));
    // BUG FIX: respetar el índice de reanudación en lugar de siempre empezar en 0.
    // Antes, app.js llamaba startLesson(lesson, state.index) pero el segundo
    // argumento era ignorado, haciendo que "Continuar lección" siempre empezara
    // desde el ejercicio 1 en lugar del punto guardado.
    currentExerciseIndex = (typeof startIndex === 'number' && startIndex > 0)
        ? Math.min(startIndex, lesson.exercises.length - 1)
        : 0;
    // BUG FIX: preservar los puntos de la sesión anterior al reanudar.
    // Antes se forzaba a 0 aquí, por lo que app.js asignaba currentLessonPoints
    // antes de la llamada pero startLesson() lo sobreescribía.
    currentLessonPoints = (typeof startPoints === 'number' && startPoints > 0) ? startPoints : 0;

    // Stats init
    lessonStartTime = Date.now();
    initialExerciseCount = lesson.exercises.filter(ex => ex.type !== 'theory').length;
    currentActiveLesson.originalTotal = lesson.exercises.length;
    correctFirstTryCount = 0;

    // Switching Views
    document.getElementById('lesson-list-view').style.display = 'none';
    document.getElementById('lesson-view').style.display = 'block';

    const dashboardHeader = document.getElementById('dashboard-header');
    if (dashboardHeader) dashboardHeader.style.display = 'none';

    const titleNav = document.getElementById('lesson-title-nav');
    if (titleNav) titleNav.textContent = lesson.title;

    updateStatsDisplay();

    document.getElementById('completion-screen').classList.remove('show');
    document.getElementById('exercise-content').style.display = 'block';

    sessionStorage.setItem('activeLessonState', JSON.stringify({
        lessonId: currentActiveLesson.id,
        index: currentExerciseIndex,
        points: currentLessonPoints
    }));
    // BUG FIX: lessonSessionStart no se inicializaba aquí, solo en nextExercise().
    // Si el usuario cerraba la pestaña en el primer ejercicio (antes de avanzar),
    // la condición de recuperación en app.js (que requiere AMBOS sessionStorage)
    // nunca se cumplía y la lección no se restauraba.
    if (!sessionStorage.getItem('lessonSessionStart')) {
        sessionStorage.setItem('lessonSessionStart', Date.now().toString());
    }

    renderExercise();
    updateProgress();
    updateExerciseCounter();
}

/**
 * Sale de la lección actual con confirmación del usuario.
 */
function exitLesson() {
    if (typeof Swal === 'undefined') {
        if (confirm("¿Salir de la lección? (Backup confirm)")) returnToLessons();
        return;
    }

    // El botón resaltado es "Continuar aprendiendo" (acción positiva, incentiva
    // a quedarse). "Sí, salir" queda como secundario. Por eso confirm = continuar
    // y deny = salir; con focusConfirm + reverseButtons, Enter mantiene la lección.
    Swal.fire({
        title: '¿Salir de la lección?',
        text: "Perderás el progreso de esta lección si sales ahora.",
        icon: 'warning',
        showDenyButton: true,
        focusConfirm: true,
        reverseButtons: true,
        confirmButtonText: 'Continuar aprendiendo',
        denyButtonText: 'Sí, salir',
        buttonsStyling: false,
        customClass: {
            popup: 'swal-themed',
            actions: 'nrg-actions',
            confirmButton: 'nrg-btn nrg-btn--success',
            denyButton: 'nrg-btn nrg-btn--danger-ghost'
        }
    }).then((result) => {
        // Solo salir si el usuario eligió explícitamente "Sí, salir".
        if (result.isDenied) returnToLessons();
    });
}

function returnToLessons() {
    currentActiveLesson = null;
    sessionStorage.removeItem('activeLessonState');
    sessionStorage.removeItem('lessonSessionStart');
    document.getElementById('lesson-view').style.display = 'none';
    document.getElementById('lesson-list-view').style.display = 'block';

    const dashboardHeader = document.getElementById('dashboard-header');
    if (dashboardHeader) dashboardHeader.style.display = 'flex';

    updateStatsDisplay();
    renderLessonList();
}

// ─── Progress UI ──────────────────────────────────────────────────────────────

function updateExerciseCounter() {
    if (!currentActiveLesson) return;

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
    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = `${progress}%`;
}

// ─── Theory HTML Sanitizer ────────────────────────────────────────────────────

/**
 * Sanitizador de HTML para el contenido de teoria.
 * Solo permite un subconjunto seguro de etiquetas — previene XSS
 * en caso de que el contenido de las lecciones sea comprometido.
 *
 * Usa DOMPurify (cargado en index.html) como sanitizador principal: entiende
 * el HTML como lo hace el navegador, por lo que no es vulnerable a trucos de
 * parsing. El fallback regex (por si el CDN no cargó) reconstruye cada
 * etiqueta permitida SIN atributos — la versión anterior conservaba la
 * etiqueta completa, dejando pasar handlers como <span onmouseover=...>.
 * @param {string} html
 * @returns {string}
 */
const THEORY_ALLOWED_TAGS = ['b', 'strong', 'em', 'i', 'code', 'pre', 'br', 'ul', 'ol', 'li', 'p', 'h4', 'span'];

function sanitizeTheoryHTML(html) {
    if (!html) return '';

    if (typeof DOMPurify !== 'undefined') {
        return DOMPurify.sanitize(String(html), {
            ALLOWED_TAGS: THEORY_ALLOWED_TAGS,
            ALLOWED_ATTR: []
        });
    }

    // Fallback sin DOMPurify: conservar solo el nombre de la etiqueta permitida
    // (descartando cualquier atributo) y escapar todo lo demás.
    const TAG_RE = new RegExp(`^<(\\/?)(${THEORY_ALLOWED_TAGS.join('|')})(\\s[^>]*)?\\/?>$`, 'i');
    return String(html).replace(/<[^>]*>/g, (tag) => {
        const m = tag.match(TAG_RE);
        return m ? `<${m[1]}${m[2].toLowerCase()}>` : escapeHTML(tag);
    });
}

// ─── Exercise Rendering ───────────────────────────────────────────────────────

/**
 * Renderiza el ejercicio actual en pantalla.
 * Maneja los tipos: theory, multiple-choice, input.
 */
function renderExercise() {
    const contentDiv = document.getElementById('exercise-content');
    if (contentDiv) contentDiv.style.display = 'block';

    const exercise = currentActiveLesson.exercises[currentExerciseIndex];
    if (!exercise) return;

    let contentHTML = '';

    if (exercise.type === 'theory') {
        // BUG FIX: sanitizar el HTML de teoria antes de inyectarlo
        const theoryTitle = escapeHTML(exercise.content.title || '');
        const theoryText = sanitizeTheoryHTML(exercise.content.text || exercise.content || '');
        contentHTML = `
            <div class="theory-card">
                <h3>${theoryTitle}</h3>
                <div class="theory-text">${theoryText}</div>
            </div>
        `;
    } else if (exercise.type === 'multiple-choice' || exercise.type === 'multiple_choice') {
        contentHTML = `
            <div class="question-container">
                <h3 class="question-text">${escapeHTML(exercise.question)}</h3>
                <div class="options-grid">
                    ${exercise.options.map((opt, i) => `
                        <button class="option-btn" data-index="${i}">
                            <span class="option-letter">${String.fromCharCode(65 + i)}</span>
                            <span class="option-text">${escapeHTML(opt)}</span>
                        </button>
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

    // Banner de reintento
    if (exercise.isRetry) {
        contentHTML = `
            <div class="retry-banner">
                <i class="fas fa-history"></i> Repasando error anterior
            </div>
        ` + contentHTML;
    }

    contentDiv.innerHTML = `
        ${contentHTML}
        <div class="feedback" id="feedback-message" style="display:none;"></div>
        <div class="lesson-footer">
            <button class="action-btn primary" id="check-button" ${exercise.type === 'theory' ? '' : 'disabled'}>
                ${exercise.type === 'theory' ? 'Continuar' : 'Comprobar'}
            </button>
        </div>
    `;

    // Bind de eventos vía JS (CSP sin 'unsafe-inline' bloquea los onclick del HTML)
    contentDiv.querySelectorAll('.option-btn').forEach(btn => {
        btn.addEventListener('click', () => selectOption(parseInt(btn.dataset.index, 10)));
    });
    const checkBtn = document.getElementById('check-button');
    if (checkBtn) checkBtn.onclick = (exercise.type === 'theory') ? nextExercise : checkAnswer;

    // Focus y listeners del input
    const input = document.getElementById('answer-input');
    if (input) {
        input.focus();
        input.addEventListener('keypress', (e) => { if (e.key === 'Enter') checkAnswer(); });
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

// ─── Answer Logic ─────────────────────────────────────────────────────────────

/**
 * Verifica la respuesta del usuario y proporciona feedback.
 * Maneja la pérdida de vidas en respuestas incorrectas y reintentos.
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

        document.querySelectorAll('.option-btn').forEach(b => {
            b.disabled = true;
            if (parseInt(b.dataset.index) === exercise.correctAnswer) {
                b.classList.add('correct');
                b.insertAdjacentHTML('beforeend', '<i class="fas fa-check option-status"></i>');
            } else if (b.classList.contains('selected')) {
                b.classList.add('incorrect');
                b.insertAdjacentHTML('beforeend', '<i class="fas fa-times option-status"></i>');
            }
        });

    } else if (exercise.type === 'input') {
        const input = document.getElementById('answer-input');
        if (!input) return;
        input.disabled = true;

        const normalize = (str) => str.trim().toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
            .replace(/\s{2,}/g, " ");

        const userVal = normalize(input.value);
        const correctVal = normalize(exercise.correctAnswer);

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
        feedback.className = 'feedback correct';
        feedback.innerHTML = `<i class="fas fa-check-circle"></i> <strong>¡Correcto!</strong> <span>${escapeHTML(explanation)}</span>`;
        currentLessonPoints += 10;

        if (!exercise.isRetry) correctFirstTryCount++;

        checkBtn.textContent = 'Continuar';
        checkBtn.onclick = nextExercise;
        checkBtn.className = 'action-btn success';

    } else {
        feedback.className = 'feedback incorrect';

        // Re-encolar el ejercicio para repaso al final
        const retryExercise = { ...exercise, isRetry: true };
        currentActiveLesson.exercises.push(retryExercise);

        const retryMsg = "<br><small class='feedback-retry-note'>🔄 Repasaremos esto al final de la lección.</small>";
        feedback.innerHTML = `<i class="fas fa-times-circle"></i> <strong>Incorrecto.</strong> <span>${escapeHTML(explanation)}</span>${retryMsg}`;

        // BUG FIX: dejar el botón en "Continuar" ANTES de la lógica de vidas.
        // Si el usuario se quedaba sin energía y la recargaba desde el modal,
        // el return temprano dejaba el botón en "Comprobar" → checkAnswer,
        // que re-evaluaba el mismo ejercicio: encolaba otro reintento duplicado
        // y descontaba otra vida.
        currentLessonPoints += 5; // Crédito parcial por intento
        checkBtn.textContent = 'Continuar';
        checkBtn.onclick = nextExercise;

        if (!DB.isPro()) {
            const currentLives = DB.getStats().lives;
            DB.deductLife();
            animateEnergyLoss(currentLives - 1);
            updateStatsDisplay();

            const livesDisplay = document.getElementById('energy-display');
            if (livesDisplay) {
                livesDisplay.classList.add('shake');
                setTimeout(() => livesDisplay.classList.remove('shake'), 500);
            }

            if (DB.getLives() <= 0) {
                // Tras la animación de pérdida, ofrecer recarga (modal reutilizable).
                setTimeout(() => showOutOfEnergyModal({ fromLesson: true }), 1000);
            }
        }
    }
}

// ─── Navigation ───────────────────────────────────────────────────────────────



function nextExercise() {
    currentExerciseIndex++;
    if (currentExerciseIndex < currentActiveLesson.exercises.length) {
        sessionStorage.setItem('activeLessonState', JSON.stringify({
            lessonId: currentActiveLesson.id,
            index: currentExerciseIndex,
            points: currentLessonPoints
        }));
        sessionStorage.setItem('lessonSessionStart', Date.now().toString());

        renderExercise();
        updateProgress();
        updateExerciseCounter();
    } else {
        completeLesson();
    }
}

// ─── Lesson Completion ────────────────────────────────────────────────────────

async function completeLesson() {
    sessionStorage.removeItem('activeLessonState');

    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = '100%';

    document.getElementById('exercise-content').style.display = 'none';
    document.getElementById('completion-screen').classList.add('show');

    // ── Modo práctica (repaso) ────────────────────────────────────────────
    // Si la lección ya estaba completada, repetirla NO otorga recompensa (la CF
    // es idempotente). Capturamos ese estado ANTES de la llamada para mostrar
    // una pantalla de "repaso" honesta en lugar de una recompensa falsa.
    const progressNow = (DB.data && DB.data.progress) ? DB.data.progress : { completedLessons: [] };
    const wasAlreadyCompleted = (progressNow.completedLessons || []).includes(currentActiveLesson.id);

    // ── Economía server-authoritative (H-1) ──────────────────────────────
    // La recompensa se acredita en el servidor: completeLessonReward valida
    // el lessonId, acota los puntos al máximo de la lección, y escribe
    // puntos + nodos + completedLessons de forma atómica e idempotente.
    const inv = DB.getInventory();
    const boostWasActive = !!(inv.xpMultiplierActiveUntil && Date.now() < inv.xpMultiplierActiveUntil);
    const NODES_PER_LESSON = 50;
    const serverResult = await DB.completeLessonOnServer(currentActiveLesson.id, currentLessonPoints);
    if (serverResult.success && !serverResult.alreadyCompleted) {
        currentLessonPoints = serverResult.pointsAwarded ?? currentLessonPoints;
    }

    // Es repaso: si el servidor respondió, ÉL es la autoridad (alreadyCompleted);
    // solo si la llamada falló (sin red) caemos al estado local capturado antes.
    // Así un reintento con red que SÍ acredita muestra la recompensa, no "repaso".
    const isPracticeReplay = serverResult.success
        ? serverResult.alreadyCompleted === true
        : wasAlreadyCompleted;

    // Marcar que el usuario completó una lección hoy y ocultar el banner in-app
    const uid = typeof auth !== 'undefined' && auth.currentUser ? auth.currentUser.uid : 'guest';
    const today = new Date().toISOString().split('T')[0];
    // Limpiar marcas de días anteriores: sin esto se acumulaba una clave nueva
    // en localStorage por cada día de uso, para siempre.
    try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key && key.startsWith('nl_lesson_') && !key.endsWith(today)) {
                localStorage.removeItem(key);
            }
        }
    } catch (e) { /* localStorage no disponible */ }
    localStorage.setItem(`nl_lesson_${uid}_${today}`, '1');
    if (typeof onLessonCompletedNotification === 'function') onLessonCompletedNotification();

    // Guardar datos no-económicos (hasTakenPlacementTest, vidas, etc.) y
    // sincronizar la racha. Los campos de economía ya los escribió la CF.
    DB.forceSave().then(() => {
        DB.updateStreak();
    });

    // Actualizar UI de la pantalla de completación
    const pointsDisplay = document.getElementById('lesson-points');
    if (pointsDisplay) pointsDisplay.textContent = currentLessonPoints;

    const boostBadge = document.getElementById('lesson-boost-badge');
    if (boostBadge) boostBadge.style.display = boostWasActive ? 'inline-flex' : 'none';

    const nodesEarnedDisplay = document.getElementById('lesson-nodes-earned');
    if (nodesEarnedDisplay) nodesEarnedDisplay.textContent = NODES_PER_LESSON;

    // ── Pantalla según sea primera vez o repaso ────────────────────────────
    const screen      = document.getElementById('completion-screen');
    const titleEl     = screen ? screen.querySelector('.completion-title') : null;
    const iconEl      = screen ? screen.querySelector('.completion-icon i') : null;
    const pointsBlock = screen ? screen.querySelector('.completion-points') : null;
    const nodesBlock  = screen ? screen.querySelector('.completion-nodes') : null;
    const practiceNote = document.getElementById('completion-practice-note');

    if (isPracticeReplay) {
        if (screen) screen.classList.add('is-practice');
        if (titleEl) titleEl.textContent = '¡Repaso completado!';
        if (iconEl) iconEl.className = 'fas fa-brain';
        if (pointsBlock) pointsBlock.style.display = 'none';
        if (nodesBlock) nodesBlock.style.display = 'none';
        if (practiceNote) {
            practiceNote.textContent = 'Ya dominabas esta lección, así que no hay recompensa esta vez. Pero repasar afianza lo aprendido. 💪';
            practiceNote.style.display = 'block';
        }
    } else {
        if (screen) screen.classList.remove('is-practice');
        if (titleEl) titleEl.textContent = '¡Lección completada!';
        if (iconEl) iconEl.className = 'fas fa-trophy';
        if (pointsBlock) pointsBlock.style.display = '';
        if (nodesBlock) nodesBlock.style.display = '';
        if (practiceNote) practiceNote.style.display = 'none';
    }

    // Calcular estadísticas de la sesión
    const durationSeconds = Math.floor((Date.now() - lessonStartTime) / 1000);
    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    let accuracy = 0;
    if (initialExerciseCount > 0) {
        accuracy = Math.round((correctFirstTryCount / initialExerciseCount) * 100);
    }

    const timeEl = document.getElementById('lesson-time');
    const accEl = document.getElementById('lesson-accuracy');
    if (timeEl) timeEl.textContent = timeString;
    if (accEl) accEl.textContent = `${accuracy}%`;

    const pointsEarned = document.getElementById('lesson-points-earned');
    if (pointsEarned) pointsEarned.textContent = currentLessonPoints;

    updateStatsDisplay();
}

// ─── Session Resume (bfcache) ─────────────────────────────────────────────────

/**
 * Cuando el usuario regresa desde PayPal/Stripe usando el botón atrás,
 * el navegador restaura la página desde el bfcache con el modal de
 * "Redirigiendo..." aún abierto. Este listener lo cierra automáticamente.
 */
// Nota: el handler de pageshow para bfcache está centralizado en app.js

// ─── Keyboard Shortcuts ───────────────────────────────────────────────────────

let isLessonKeydownBound = false;

function bindLessonKeyboardShortcuts() {
    if (isLessonKeydownBound) return;

    document.addEventListener('keydown', handleLessonKeydown);
    isLessonKeydownBound = true;
}

function handleLessonKeydown(e) {
    const lessonView = document.getElementById('lesson-view');
    // Si la vista de lección no está activa, o si hay un modal de SweetAlert2 abierto
    if (!lessonView || lessonView.style.display === 'none' || document.body.classList.contains('swal2-shown')) return;

    // BUG FIX: en la pantalla de completación no hay ejercicio activo.
    // ArrowRight pulsaba el check-button residual (onclick = nextExercise) y
    // re-ejecutaba completeLesson(); Escape mostraba el aviso engañoso de
    // "perderás el progreso" con la lección ya completada.
    const completionScreen = document.getElementById('completion-screen');
    if (completionScreen && completionScreen.classList.contains('show')) return;

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        // Ignorar si el foco está en un input
        if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;
        e.preventDefault();
    }

    if (e.key === 'Escape') exitLesson();

    if (e.key === 'ArrowRight') {
        const checkBtn = document.getElementById('check-button');
        if (checkBtn && !checkBtn.disabled && checkBtn.style.display !== 'none') checkBtn.click();
    }
}

// ─── Event listeners persistentes ─────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    bindLessonKeyboardShortcuts();

    // Exit button listener
    const exitBtn = document.querySelector('.exit-button');
    if (exitBtn) {
        exitBtn.addEventListener('click', (e) => { e.preventDefault(); exitLesson(); });
    }
});

// ─── Global exposure ──────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
    window.exitLesson = exitLesson;
    window.startLesson = startLesson;
    window.showOutOfEnergyModal = showOutOfEnergyModal;
    window.selectOption = selectOption;
    window.checkAnswer = checkAnswer;
    window.nextExercise = nextExercise;
    window.returnToLessons = returnToLessons;
}
