/**
 * achievements.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Lógica para el sistema de logros y recompensas estilo Duolingo.
 * Evalúa las estadísticas del usuario y muestra un modal de recompensas.
 * Depende de: firebase-service.js (DB), app.js (showCustomAlert, escapeHTML)
 * ─────────────────────────────────────────────────────────────────────────────
 */

const ACHIEVEMENTS = [
    {
        id: 'first_lesson',
        title: 'Primeros Pasos',
        description: 'Completa tu primera lección en NetLearn.',
        icon: '<i class="fas fa-seedling" style="color: #4ADE80;"></i>',
        reward: 50,
        condition: (stats, progress) => {
            try { return (progress?.completedLessons || []).length >= 1; } catch (e) { return false; }
        }
    },
    {
        id: 'streak_3',
        title: 'Estudiante Constante',
        description: 'Alcanza una racha de 3 días seguidos.',
        icon: '<i class="fas fa-fire" style="color: #f97316;"></i>',
        reward: 100,
        condition: (stats, progress) => {
            try { return (stats?.streak || 0) >= 3; } catch (e) { return false; }
        }
    },
    {
        id: 'streak_7',
        title: 'Imparable',
        description: 'Alcanza una racha de 7 días seguidos.',
        icon: '<i class="fas fa-fire-alt" style="color: #ef4444;"></i>',
        reward: 300,
        condition: (stats, progress) => {
            try { return (stats?.streak || 0) >= 7; } catch (e) { return false; }
        }
    },
    {
        id: 'accumulator',
        title: 'Acumulador',
        description: 'Consigue tener 1,000 Nodos en saldo en algún momento.',
        icon: '<i class="fas fa-gem" style="color: #8b5cf6;"></i>',
        reward: 150,
        condition: (stats, progress) => {
            try { return (stats?.nodes || 0) >= 1000; } catch (e) { return false; }
        }
    },
    {
        id: 'module_1',
        title: 'Erudito (Módulo 1)',
        description: 'Completa todas las lecciones del Módulo 1.',
        icon: '<i class="fas fa-book-open" style="color: #3b82f6;"></i>',
        reward: 500,
        condition: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return false;
                const modLessons = lessons.filter(l => l.module && l.module.includes('1'));
                return modLessons.length > 0 && modLessons.every(l => (progress?.completedLessons || []).includes(l.id));
            } catch (e) { return false; }
        }
    },
    {
        id: 'module_2',
        title: 'Erudito (Módulo 2)',
        description: 'Completa todas las lecciones del Módulo 2.',
        icon: '<i class="fas fa-graduation-cap" style="color: #6366f1;"></i>',
        reward: 800,
        condition: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return false;
                const modLessons = lessons.filter(l => l.module && l.module.includes('2'));
                return modLessons.length > 0 && modLessons.every(l => (progress?.completedLessons || []).includes(l.id));
            } catch (e) { return false; }
        }
    },
    {
        id: 'module_3',
        title: 'Erudito (Módulo 3)',
        description: 'Completa todas las lecciones del Módulo 3.',
        icon: '<i class="fas fa-network-wired" style="color: #8b5cf6;"></i>',
        reward: 1000,
        condition: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return false;
                const modLessons = lessons.filter(l => l.module && l.module.includes('3'));
                return modLessons.length > 0 && modLessons.every(l => (progress?.completedLessons || []).includes(l.id));
            } catch (e) { return false; }
        }
    }
];

function showAchievementsModal() {
    if (typeof DB === 'undefined' || !DB || !DB.data) {
        console.warn("DB no está definido o los datos aún no cargan.");
        if (typeof showCustomAlert === 'function') {
            showCustomAlert('Cargando...', 'Los datos de tus logros se están sincronizando, inténtalo de nuevo en unos segundos.', 'info');
        }
        return;
    }

    const stats = DB.getStats() || {};
    const progress = DB.data.progress || { completedLessons: [], unlockedModules: [] };
    const claimed = DB.getClaimedAchievements() || [];

    const totalClaimed    = ACHIEVEMENTS.filter(a => claimed.includes(a.id)).length;
    const totalClaimable  = ACHIEVEMENTS.filter(a => !claimed.includes(a.id) && a.condition(stats, progress)).length;

    let htmlContent = `
        <div class="achievements-modal-container">
            <button class="modal-close-btn" onclick="Swal.close()" aria-label="Cerrar">&times;</button>
            <div class="achievements-modal-header">
                <h2 class="achievements-modal-title">Tus <span>Logros</span> 🏆</h2>
                <p>Cumple metas para ganar Nodos gratis.</p>
            </div>
            <div class="achievements-progress-summary">
                <div class="ach-prog-item">
                    <span class="ach-prog-value">${totalClaimed}</span>
                    <span class="ach-prog-label">Obtenidos</span>
                </div>
                <div class="ach-prog-divider"></div>
                <div class="ach-prog-item">
                    <span class="ach-prog-value ach-prog-value--alert">${totalClaimable}</span>
                    <span class="ach-prog-label">Por reclamar</span>
                </div>
                <div class="ach-prog-divider"></div>
                <div class="ach-prog-item">
                    <span class="ach-prog-value">${ACHIEVEMENTS.length}</span>
                    <span class="ach-prog-label">Totales</span>
                </div>
            </div>
            <div class="achievements-list">
    `;

    ACHIEVEMENTS.forEach(ach => {
        const isCompleted = ach.condition(stats, progress);
        const isClaimed   = claimed.includes(ach.id);

        let cardClass  = 'ach-card';
        let statusHtml = '';

        if (isClaimed) {
            cardClass  += ' ach-card--claimed';
            statusHtml  = `<span class="ach-status ach-status--claimed"><i class="fas fa-check-circle"></i> Obtenido</span>`;
        } else if (isCompleted) {
            cardClass  += ' ach-card--claimable';
            statusHtml  = `<button class="ach-btn-claim" onclick="claimReward('${ach.id}')"><i class="fas fa-gem"></i> +${ach.reward}</button>`;
        } else {
            cardClass  += ' ach-card--locked';
            statusHtml  = `<span class="ach-status ach-status--locked"><i class="fas fa-lock"></i> Pendiente</span>`;
        }

        htmlContent += `
            <div class="${cardClass}">
                <div class="ach-icon-wrap">${ach.icon}</div>
                <div class="ach-body">
                    <div class="ach-title">${ach.title}</div>
                    <div class="ach-desc">${ach.description}</div>
                    <span class="ach-reward-pill"><i class="fas fa-gem"></i> +${ach.reward} Nodos</span>
                </div>
                <div class="ach-action">${statusHtml}</div>
            </div>
        `;
    });

    htmlContent += `</div></div>`;

    Swal.fire({
        html: htmlContent,
        showConfirmButton: false,
        showCloseButton: false,
        width: '580px',
        background: 'var(--card-bg)',
        color: 'var(--text-color)',
        customClass: { popup: 'swal-themed achievements-popup' }
    });
}

function claimReward(id) {
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return;

    if (DB.claimAchievement(id, ach.reward)) {
        Swal.fire({
            html: `
                <div class="ach-claim-popup-body">
                    <div class="ach-claim-icon-wrap">${ach.icon}</div>
                    <div class="ach-claim-title">¡Logro desbloqueado!</div>
                    <div class="ach-claim-name">${ach.title}</div>
                    <div class="ach-claim-desc">${ach.description}</div>
                    <div class="ach-claim-reward-badge">
                        <i class="fas fa-gem"></i>
                        <span>+${ach.reward} Nodos</span>
                    </div>
                </div>
            `,
            showConfirmButton: true,
            confirmButtonText: '¡Genial! 🎉',
            background: 'var(--card-bg)',
            color: 'var(--text-color)',
            customClass: {
                popup: 'swal-themed ach-claim-popup',
                confirmButton: 'ach-btn-confirm'
            }
        }).then(() => {
            updateStatsDisplay();
            // Re-renderizar el modal abierto para que el botón desaparezca
            showAchievementsModal();
        });
    } else {
        showCustomAlert('Error', 'Ya habías reclamado este logro o hubo un error.', 'error');
    }
}

// ── Expose to global window ──
if (typeof window !== 'undefined') {
    window.showAchievementsModal = showAchievementsModal;
    window.claimReward = claimReward;
}
