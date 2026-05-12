/**
 * ui.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Renderizado del dashboard, estadísticas, roadmap de lecciones,
 * sistema de energía visual y gestión del tema claro/oscuro.
 * Depende de: firebase-service.js (DB), lessons.js (lessons[])
 * ─────────────────────────────────────────────────────────────────────────────
 */

// --- User Interface ---

// ── Indicador de sincronización ───────────────────────────────────────────────
// Escucha los eventos que dispara _flushToFirestore para mostrar/ocultar el banner.
window.addEventListener('netlearn:syncfailed', () => {
    const banner = document.getElementById('sync-warning-banner');
    if (banner) banner.style.display = 'flex';
    const profileBtn = document.getElementById('profile-sync-btn');
    if (profileBtn) profileBtn.style.display = 'inline-flex';
});

window.addEventListener('netlearn:syncsuccess', () => {
    const banner = document.getElementById('sync-warning-banner');
    if (banner) banner.style.display = 'none';
    const profileBtn = document.getElementById('profile-sync-btn');
    if (profileBtn) profileBtn.style.display = 'none';
});

// ── Notificación de congelador de racha usado ─────────────────────────────────
window.addEventListener('netlearn:freezeused', (e) => {
    const { freezesUsed, streak } = e.detail || {};
    const used = freezesUsed || 1;
    Swal.fire({
        html: `
            <div style="text-align:center;padding:8px 0;">
                <div style="font-size:44px;margin-bottom:10px;">🧊</div>
                <div style="font-size:1.1rem;font-weight:800;color:var(--text-color);margin-bottom:6px;">
                    ¡Congelador${used > 1 ? 'es' : ''} usado${used > 1 ? 's' : ''}!
                </div>
                <div style="font-size:0.9rem;color:var(--text-muted);line-height:1.5;">
                    ${used === 1
                        ? 'Un congelador protegió tu racha mientras no podías entrar.'
                        : `${used} congeladores protegieron tu racha mientras no podías entrar.`}
                    <br>Tu racha de <strong style="color:#f97316;">${streak} días</strong> sigue intacta. 🔥
                </div>
            </div>`,
        showConfirmButton: true,
        confirmButtonText: '¡Genial!',
        confirmButtonColor: '#3b82f6',
        background: 'var(--card-bg)',
        color: 'var(--text-color)',
        customClass: { popup: 'swal-themed' },
        timer: 8000,
        timerProgressBar: true
    });
    updateStatsDisplay();
});

/**
 * Fuerza un reintento de sincronización con Firestore.
 * @param {boolean} fromProfile - Si la llamada viene del perfil (feedback con Swal)
 */
async function forceSyncNow(fromProfile = false) {
    const btn = document.getElementById(fromProfile ? 'profile-sync-btn' : 'sync-retry-btn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sincronizando...'; }
    try {
        await DB.forceSave();
        // El evento netlearn:syncsuccess ocultará el banner automáticamente
        if (fromProfile) showCustomAlert('¡Sincronizado!', 'Tu progreso se ha guardado correctamente.', 'success');
    } catch (e) {
        if (btn) { btn.disabled = false; btn.innerHTML = fromProfile ? '<i class="fas fa-sync-alt"></i> Sincronizar progreso' : '<i class="fas fa-sync-alt"></i> Reintentar'; }
        if (fromProfile) showCustomAlert('Error', 'No se pudo sincronizar. Verifica tu conexión o desactiva el bloqueador de anuncios para netlearn.net.', 'warning');
    }
}

/**
 * Actualiza el nombre de usuario en el header y en el mensaje de bienvenida.
 */
function updateUserInterface() {
    const name = DB.getUserName() || auth.currentUser?.displayName || 'Usuario';

    const headerName = document.getElementById('header-username');
    if (headerName) headerName.textContent = name;

    const welcomeMsg = document.getElementById('welcome-message');
    if (welcomeMsg) welcomeMsg.textContent = `Hola, ${name}!`;

    const profileName = document.getElementById('profile-name');
    if (profileName) profileName.textContent = name;
}

// --- Stats Display ---



/**
 * Actualiza todos los contadores del header (puntos, nodos, racha, energia, lecciones)
 * y muestra/oculta los botones de upgrade/gestion de plan.
 */
function updateStatsDisplay() {
    const stats = DB.getStats();

    const completed = DB.data.progress.completedLessons.length;

    const pointsEl = document.getElementById('total-points');
    if (pointsEl) pointsEl.textContent = stats.points;

    const nodesDisplay = document.getElementById('nodes-display');
    if (nodesDisplay) nodesDisplay.textContent = stats.nodes;

    const streakEl = document.getElementById('streak');
    if (streakEl) streakEl.textContent = DB.getEffectiveStreak();

    const livesDisplay = document.getElementById('energy-display');
    if (livesDisplay) livesDisplay.textContent = DB.isPro() ? '\u221e' : stats.lives;

    const lessonsEl = document.getElementById('completed-lessons');
    if (lessonsEl) lessonsEl.textContent = completed;

    const upgradeBtn = document.getElementById('upgrade-pro-btn');
    const profileManageBtn = document.getElementById('profile-manage-pro-btn');

    if (upgradeBtn) upgradeBtn.style.display = DB.isPro() ? 'none' : 'flex';
    if (profileManageBtn) profileManageBtn.style.display = DB.isPro() ? 'flex' : 'none';

    const energyContainer = document.querySelector('.stat-energy');
    if (energyContainer) {
        if (stats.lives >= MAX_LIVES) {
            energyContainer.classList.add('full-energy');
        } else {
            energyContainer.classList.remove('full-energy');
        }
    }

    renderLessonEnergy(stats.lives);
    updateXPBoostBadge();
}

/** Muestra u oculta el badge de boost XP en el header con el tiempo restante. */
function updateXPBoostBadge() {
    const badge = document.getElementById('xp-boost-badge');
    const timer = document.getElementById('xp-boost-timer');
    if (!badge) return;

    const inv = DB.getInventory();
    const activeUntil = inv.xpMultiplierActiveUntil;

    if (!activeUntil || Date.now() >= activeUntil) {
        badge.style.display = 'none';
        return;
    }

    badge.style.display = 'flex';
    const msLeft = activeUntil - Date.now();
    const hLeft  = Math.floor(msLeft / 3600000);
    const mLeft  = Math.floor((msLeft % 3600000) / 60000);
    if (timer) timer.textContent = hLeft > 0 ? `${hLeft}h` : `${mLeft}m`;
}

// --- Energy (Lives) Visual ---

/** Renderiza las baterias individuales en la vista de leccion. */
function renderLessonEnergy(lives) {
    const container = document.getElementById('lesson-energy-container');
    if (!container) return;

    if (DB.isPro()) {
        container.innerHTML = '<span style="font-size:22px; font-weight:900; color:#f59e0b; letter-spacing:-1px;" title="Vidas ilimitadas">\u221e</span>';
        return;
    }

    const MAX = 5;
    container.innerHTML = '';

    const duoSvgTemplate = `
        <svg class="duo-energy-svg" viewBox="0 0 100 100" aria-hidden="true" width="100%" height="100%">
            <rect class="duo-bg" x="10" y="25" width="70" height="50" rx="12"></rect>
            <path class="duo-cap" d="M80 40 Q 86 40 86 45 L86 55 Q 86 60 80 60" fill="none" stroke-linecap="round"></path>
            <path class="duo-bolt" d="M45 35 L35 50 L48 50 L42 65 L60 45 L45 45 Z" fill="#FFFFFF"></path>
            <path class="duo-highlight" d="M14 38 L76 38" stroke-linecap="round"></path>
        </svg>
    `;

    for (let i = 0; i < MAX; i++) {
        const energyUnit = document.createElement('div');
        energyUnit.setAttribute('data-energy-index', i);
        energyUnit.innerHTML = duoSvgTemplate;
        energyUnit.className = i < lives ? 'lesson-energy energy-active' : 'lesson-energy energy-lost';
        container.appendChild(energyUnit);
    }
}

/** Anima la desaparicion de una bateria cuando se pierde energia. */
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

/** Anima la aparicion de una bateria cuando se regenera energia. */
function animateEnergyGain(gainedEnergyIndex) {
    const container = document.getElementById('lesson-energy-container');
    if (!container) return;

    const energyUnits = container.querySelectorAll('.lesson-energy');
    if (energyUnits[gainedEnergyIndex]) {
        const unit = energyUnits[gainedEnergyIndex];
        unit.className = 'lesson-energy energy-active energy-appear';
        setTimeout(() => unit.classList.remove('energy-appear'), 600);
    }
}

// --- Life Regeneration Timer ---

function checkLifeRegeneration() {
    if (DB.isPro()) return;

    const stats = DB.getStats();
    const timerElement = document.getElementById('energy-timer');

    if (stats.lives < MAX_LIVES && stats.nextLifeRegen) {
        const now = Date.now();
        const timeLeft = stats.nextLifeRegen - now;

        if (timerElement) {
            timerElement.style.display = 'inline-flex';
            if (timeLeft > 0) {
                const minutes = Math.floor(timeLeft / 60000);
                const seconds = Math.floor((timeLeft % 60000) / 1000);
                timerElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            } else {
                timerElement.textContent = '0:00';
            }
        }

        if (now >= stats.nextLifeRegen) {
            const previousLives = stats.lives;
            DB.regenerateLife();
            animateEnergyGain(previousLives);
            updateStatsDisplay();

            const energyDisplay = document.getElementById('energy-display');
            if (energyDisplay && previousLives < DB.getStats().lives) {
                energyDisplay.classList.add('life-regen-pulse');
                setTimeout(() => energyDisplay.classList.remove('life-regen-pulse'), 1000);
            }
        }
    } else {
        if (timerElement) timerElement.style.display = 'none';
    }
}

// --- Lesson List (Roadmap) ---

let lessonObserver = null;

/**
 * Renderiza la lista de lecciones disponibles como roadmap vertical.
 * Distingue 3 estados de cada leccion:
 *   1. Completada por el usuario (marca de verificacion verde)
 *   2. Desbloqueada por el placement test (icono de modulo, badge "Desbloqueada")
 *   3. Bloqueada (candado)
 */
function renderLessonList() {
    const container = document.getElementById('lesson-list');
    container.innerHTML = '';

    let currentModule = null;

    lessons.forEach((lesson, index) => {
        const isCompleted = DB.isLessonCompleted(lesson.id);
        // BUG FIX: placement-unlocked vs actually-completed son distintos
        const isPlacementUnlocked = DB.isLessonPlacementUnlocked ? DB.isLessonPlacementUnlocked(lesson.id) : false;

        const previousLesson = index > 0 ? lessons[index - 1] : null;
        const isPreviousCompleted = previousLesson
            ? (DB.isLessonCompleted(previousLesson.id) ||
                (DB.isLessonPlacementUnlocked ? DB.isLessonPlacementUnlocked(previousLesson.id) : false))
            : true;

        // Una leccion esta disponible si es la primera, la anterior esta completada/desbloqueada,
        // o si fue desbloqueada directamente por el placement test.
        const isUnlocked = index === 0 || isPreviousCompleted || isPlacementUnlocked;

        const moduleNumber = lesson.module.includes('1') ? 1 :
            lesson.module.includes('2') ? 2 :
                lesson.module.includes('3') ? 3 : 4;

        // Badge de modulo al cambiar de modulo
        if (lesson.module !== currentModule) {
            currentModule = lesson.module;

            const badgeContainer = document.createElement('div');
            badgeContainer.className = 'module-badge-container';

            const moduleBadge = document.createElement('div');
            moduleBadge.className = `module-badge module-${moduleNumber}`;
            moduleBadge.textContent = lesson.module;

            badgeContainer.appendChild(moduleBadge);
            container.appendChild(badgeContainer);
        }

        const roadmapItem = document.createElement('div');
        roadmapItem.className = `roadmap-item ${index % 2 === 0 ? 'left' : 'right'}`;
        roadmapItem.style.animationDelay = `${index * 0.1}s`;

        // Nodo circular
        const node = document.createElement('div');
        node.className = `lesson-node module-${moduleNumber}`;
        if (!isUnlocked) node.classList.add('locked');
        if (isCompleted) node.classList.add('completed');
        // BUG FIX: las lecciones placement-desbloqueadas NO tienen clase 'completed'

        const isPremiumLocked = lesson.requiresPro && !DB.isPro();
        if (isPremiumLocked) node.classList.add('premium-node');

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

        // Linea conectora: solo verde si el USUARIO completo la leccion (no placement)
        const connector = document.createElement('div');
        connector.className = 'lesson-connector';
        if (isCompleted) connector.classList.add('completed');

        // Tarjeta de leccion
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

        // Icono de estado en la tarjeta
        let statusIcon;
        if (isPremiumLocked) {
            statusIcon = '<span class="pro-badge-card"><i class="fas fa-crown"></i> PRO</span>';
        } else if (!isUnlocked) {
            statusIcon = '<i class="fas fa-lock"></i>';
        } else if (isCompleted) {
            statusIcon = '<i class="fas fa-check-circle"></i>';
        } else {
            statusIcon = `<i class="fas ${moduleIcons[moduleNumber]}"></i>`;
        }

        // Badge de "desbloqueada por tu nivel" para lecciones placement-unlocked no completadas
        const placementBadgeHTML = (isPlacementUnlocked && !isCompleted)
            ? '<div class="placement-badge"><i class="fas fa-bolt"></i> Desbloqueada por tu nivel</div>'
            : '';

        card.innerHTML = `
            <div class="lesson-header">
                <div class="lesson-title">${lesson.title}</div>
                <div class="lesson-status">${statusIcon}</div>
            </div>
            <div class="lesson-description">${lesson.description}</div>
            ${placementBadgeHTML}
            ${isPremiumLocked ? '<div class="premium-overlay-text">Desbloquea con NetLearn Pro</div>' : ''}
        `;

        roadmapItem.appendChild(node);
        roadmapItem.appendChild(connector);
        roadmapItem.appendChild(card);
        container.appendChild(roadmapItem);
    });

    // IntersectionObserver para animaciones al scroll
    if (lessonObserver) lessonObserver.disconnect();
    
    lessonObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                lessonObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    container.querySelectorAll('.roadmap-item, .module-badge-container').forEach((el, i) => {
        el.style.transitionDelay = `${i * 0.06}s`;
        lessonObserver.observe(el);
    });
}

// --- Theme ---

function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.body.classList.add('dark-mode');
    }

    if (themeToggle) {
        const updateThemeToggleUI = () => {
            const isDark = document.body.classList.contains('dark-mode');
            themeToggle.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
            themeToggle.innerHTML = isDark
                ? '<i class="fas fa-sun" style="font-size: 24px; color: #f59e0b;"></i>'
                : '<i class="fas fa-moon" style="font-size: 24px; color: #a855f7;"></i>';
            themeToggle.style.background = isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(168, 85, 247, 0.15)';
            themeToggle.style.borderColor = isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(168, 85, 247, 0.3)';
        };

        // Inicializar UI web
        updateThemeToggleUI();

        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            const isDarkNow = document.body.classList.contains('dark-mode');
            localStorage.setItem('theme', isDarkNow ? 'dark' : 'light');
            updateThemeToggleUI();
        });
    }
}
