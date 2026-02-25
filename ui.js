/**
 * ui.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Renderizado del dashboard, estadísticas, roadmap de lecciones,
 * sistema de energía visual y gestión del tema claro/oscuro.
 * Depende de: firebase-service.js (DB), lessons.js (lessons[])
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── User Interface ───────────────────────────────────────────────────────────

/**
 * Actualiza el nombre de usuario en el header y en el mensaje de bienvenida.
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

// ─── Stats Display ────────────────────────────────────────────────────────────

/** @deprecated DB gestiona el progreso automáticamente. */
function loadProgress() { }

/** @deprecated DB gestiona las vidas automáticamente. */
function loadLives() { }

/**
 * Actualiza todos los contadores del header (puntos, nodos, racha, energía, lecciones)
 * y muestra/oculta los botones de upgrade/gestión de plan.
 */
function updateStatsDisplay() {
    const stats = DB.getStats();

    if (stats.nodes === undefined) {
        stats.nodes = 500;
        DB.save();
    }

    const completed = DB.data.progress.completedLessons.length;

    document.getElementById('total-points').textContent = stats.points;

    const nodesDisplay = document.getElementById('nodes-display');
    if (nodesDisplay) nodesDisplay.textContent = stats.nodes;

    document.getElementById('streak').textContent = stats.streak;

    const livesDisplay = document.getElementById('energy-display');
    if (livesDisplay) livesDisplay.textContent = DB.isPro() ? '∞' : stats.lives;

    document.getElementById('completed-lessons').textContent = completed;

    // Mostrar/ocultar botón de upgrade según plan
    const upgradeBtn = document.getElementById('upgrade-pro-btn');
    const profileManageBtn = document.getElementById('profile-manage-pro-btn');

    if (upgradeBtn) upgradeBtn.style.display = DB.isPro() ? 'none' : 'flex';
    if (profileManageBtn) profileManageBtn.style.display = DB.isPro() ? 'flex' : 'none';

    // Estilo full-energy
    const energyContainer = document.querySelector('.stat-energy');
    if (energyContainer) {
        if (stats.lives >= MAX_LIVES) {
            energyContainer.classList.add('full-energy');
        } else {
            energyContainer.classList.remove('full-energy');
        }
    }

    renderLessonEnergy(stats.lives);
}

// ─── Energy (Lives) Visual ────────────────────────────────────────────────────

/** Renderiza las baterías individuales en la vista de lección. */
function renderLessonEnergy(lives) {
    const container = document.getElementById('lesson-energy-container');
    if (!container) return;

    if (DB.isPro()) {
        container.innerHTML = `<span style="font-size:22px; font-weight:900; color:#f59e0b; letter-spacing:-1px;" title="Vidas ilimitadas">∞</span>`;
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

/** Anima la desaparición de una batería cuando se pierde energía. */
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

/** Anima la aparición de una batería cuando se regenera energía. */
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

// ─── Life Regeneration Timer ──────────────────────────────────────────────────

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
                timerElement.textContent = `0:00`;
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

// ─── Lesson List (Roadmap) ────────────────────────────────────────────────────

/**
 * Renderiza la lista de lecciones disponibles como roadmap vertical.
 * Agrupa por módulo y aplica colores temáticos + animaciones al scroll.
 */
function renderLessonList() {
    const container = document.getElementById('lesson-list');
    container.innerHTML = '';

    let currentModule = null;

    lessons.forEach((lesson, index) => {
        const isCompleted = DB.isLessonCompleted(lesson.id);

        const previousLesson = index > 0 ? lessons[index - 1] : null;
        const isPreviousCompleted = previousLesson ? DB.isLessonCompleted(previousLesson.id) : true;
        const isUnlocked = index === 0 || isPreviousCompleted;

        const moduleNumber = lesson.module.includes('1') ? 1 :
            lesson.module.includes('2') ? 2 :
                lesson.module.includes('3') ? 3 : 4;

        // Badge de módulo al cambiar de módulo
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

        // Línea conectora
        const connector = document.createElement('div');
        connector.className = 'lesson-connector';
        if (isCompleted) connector.classList.add('completed');

        // Tarjeta de lección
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

        roadmapItem.appendChild(node);
        roadmapItem.appendChild(connector);
        roadmapItem.appendChild(card);
        container.appendChild(roadmapItem);
    });

    // IntersectionObserver para animaciones al scroll
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    container.querySelectorAll('.roadmap-item, .module-badge-container').forEach((el, i) => {
        el.style.transitionDelay = `${i * 0.06}s`;
        observer.observe(el);
    });
}

// ─── Theme ────────────────────────────────────────────────────────────────────

function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.body.classList.add('dark-mode');
    }

    if (themeToggle) {
        const isDark = document.body.classList.contains('dark-mode');
        themeToggle.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');

        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            const isDarkNow = document.body.classList.contains('dark-mode');
            localStorage.setItem('theme', isDarkNow ? 'dark' : 'light');
            themeToggle.setAttribute('aria-label', isDarkNow ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
        });
    }
}
