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
        icon: 'fa-seedling',
        iconColor: '#4ADE80',
        iconBg: 'rgba(74,222,128,0.12)',
        reward: 50,
        condition: (stats, progress) => {
            try { return (progress?.completedLessons || []).length >= 1; } catch (e) { return false; }
        },
        progressFn: (stats, progress) => ({ value: Math.min((progress?.completedLessons || []).length, 1), max: 1 })
    },
    {
        id: 'streak_3',
        title: 'Estudiante Constante',
        description: 'Alcanza una racha de 3 días seguidos.',
        icon: 'fa-fire',
        iconColor: '#f97316',
        iconBg: 'rgba(249,115,22,0.12)',
        reward: 100,
        condition: (stats, progress) => {
            try { return (stats?.streak || 0) >= 3; } catch (e) { return false; }
        },
        progressFn: (stats, progress) => ({ value: Math.min(stats?.streak || 0, 3), max: 3 })
    },
    {
        id: 'streak_7',
        title: 'Imparable',
        description: 'Alcanza una racha de 7 días seguidos.',
        icon: 'fa-fire-alt',
        iconColor: '#ef4444',
        iconBg: 'rgba(239,68,68,0.12)',
        reward: 300,
        condition: (stats, progress) => {
            try { return (stats?.streak || 0) >= 7; } catch (e) { return false; }
        },
        progressFn: (stats, progress) => ({ value: Math.min(stats?.streak || 0, 7), max: 7 })
    },
    {
        id: 'accumulator',
        title: 'Acumulador',
        description: 'Consigue tener 1,000 Nodos en saldo.',
        icon: 'fa-gem',
        iconColor: '#8b5cf6',
        iconBg: 'rgba(139,92,246,0.12)',
        reward: 150,
        condition: (stats, progress) => {
            try { return (stats?.nodes || 0) >= 1000; } catch (e) { return false; }
        },
        progressFn: (stats, progress) => ({ value: Math.min(stats?.nodes || 0, 1000), max: 1000 })
    },
    {
        id: 'module_1',
        title: 'Erudito — Módulo 1',
        description: 'Completa todas las lecciones del Módulo 1.',
        icon: 'fa-book-open',
        iconColor: '#3b82f6',
        iconBg: 'rgba(59,130,246,0.12)',
        reward: 500,
        condition: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return false;
                const m = lessons.filter(l => l.module && l.module.includes('1'));
                return m.length > 0 && m.every(l => (progress?.completedLessons || []).includes(l.id));
            } catch (e) { return false; }
        },
        progressFn: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return { value: 0, max: 1 };
                const m = lessons.filter(l => l.module && l.module.includes('1'));
                const done = m.filter(l => (progress?.completedLessons || []).includes(l.id)).length;
                return { value: done, max: m.length || 1 };
            } catch (e) { return { value: 0, max: 1 }; }
        }
    },
    {
        id: 'module_2',
        title: 'Erudito — Módulo 2',
        description: 'Completa todas las lecciones del Módulo 2.',
        icon: 'fa-graduation-cap',
        iconColor: '#6366f1',
        iconBg: 'rgba(99,102,241,0.12)',
        reward: 800,
        condition: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return false;
                const m = lessons.filter(l => l.module && l.module.includes('2'));
                return m.length > 0 && m.every(l => (progress?.completedLessons || []).includes(l.id));
            } catch (e) { return false; }
        },
        progressFn: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return { value: 0, max: 1 };
                const m = lessons.filter(l => l.module && l.module.includes('2'));
                const done = m.filter(l => (progress?.completedLessons || []).includes(l.id)).length;
                return { value: done, max: m.length || 1 };
            } catch (e) { return { value: 0, max: 1 }; }
        }
    },
    {
        id: 'module_3',
        title: 'Erudito — Módulo 3',
        description: 'Completa todas las lecciones del Módulo 3.',
        icon: 'fa-network-wired',
        iconColor: '#8b5cf6',
        iconBg: 'rgba(139,92,246,0.12)',
        reward: 1000,
        condition: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return false;
                const m = lessons.filter(l => l.module && l.module.includes('3'));
                return m.length > 0 && m.every(l => (progress?.completedLessons || []).includes(l.id));
            } catch (e) { return false; }
        },
        progressFn: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return { value: 0, max: 1 };
                const m = lessons.filter(l => l.module && l.module.includes('3'));
                const done = m.filter(l => (progress?.completedLessons || []).includes(l.id)).length;
                return { value: done, max: m.length || 1 };
            } catch (e) { return { value: 0, max: 1 }; }
        }
    },
    {
        id: 'module_4',
        title: 'Erudito — Módulo 4',
        description: 'Completa todas las lecciones del Módulo 4.',
        icon: 'fa-cloud',
        iconColor: '#0ea5e9',
        iconBg: 'rgba(14,165,233,0.12)',
        reward: 1500,
        condition: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return false;
                const m = lessons.filter(l => l.module && l.module.includes('4'));
                return m.length > 0 && m.every(l => (progress?.completedLessons || []).includes(l.id));
            } catch (e) { return false; }
        },
        progressFn: (stats, progress) => {
            try {
                if (typeof lessons === 'undefined') return { value: 0, max: 1 };
                const m = lessons.filter(l => l.module && l.module.includes('4'));
                const done = m.filter(l => (progress?.completedLessons || []).includes(l.id)).length;
                return { value: done, max: m.length || 1 };
            } catch (e) { return { value: 0, max: 1 }; }
        }
    }
];

function showAchievementsModal() {
    if (typeof DB === 'undefined' || !DB || !DB.data) {
        if (typeof showCustomAlert === 'function') {
            showCustomAlert('Cargando...', 'Los datos de tus logros se están sincronizando, inténtalo de nuevo en unos segundos.', 'info');
        }
        return;
    }

    const stats    = DB.getStats() || {};
    const progress = DB.data.progress || { completedLessons: [], unlockedModules: [] };
    const claimed  = DB.getClaimedAchievements() || [];

    const totalClaimed   = ACHIEVEMENTS.filter(a => claimed.includes(a.id)).length;
    const totalClaimable = ACHIEVEMENTS.filter(a => !claimed.includes(a.id) && a.condition(stats, progress)).length;
    const overallPct     = Math.round((totalClaimed / ACHIEVEMENTS.length) * 100);

    let cards = '';

    ACHIEVEMENTS.forEach(ach => {
        const isCompleted = ach.condition(stats, progress);
        const isClaimed   = claimed.includes(ach.id);
        const prog        = ach.progressFn ? ach.progressFn(stats, progress) : null;
        const progPct     = prog ? Math.round((prog.value / prog.max) * 100) : 0;

        let cardClass = 'ach-card';
        let actionHtml = '';
        let progressHtml = '';

        if (isClaimed) {
            cardClass  += ' ach-card--claimed';
            actionHtml  = `<span class="ach-status ach-status--claimed"><i class="fas fa-check-circle"></i> Obtenido</span>`;
        } else if (isCompleted) {
            cardClass  += ' ach-card--claimable';
            actionHtml  = `<button class="ach-btn-claim" data-ach-id="${ach.id}"><i class="fas fa-gem"></i> Reclamar +${ach.reward}</button>`;
        } else {
            cardClass  += ' ach-card--locked';
            actionHtml  = `<span class="ach-status ach-status--locked"><i class="fas fa-lock"></i> Pendiente</span>`;
        }

        if (prog && !isClaimed) {
            const label = prog.max >= 1000
                ? `${prog.value.toLocaleString()} / ${prog.max.toLocaleString()}`
                : `${prog.value} / ${prog.max}`;
            progressHtml = `
                <div class="ach-progress-wrap">
                    <div class="ach-progress-track">
                        <div class="ach-progress-fill ${isCompleted ? 'ach-progress-fill--done' : ''}" style="width:${progPct}%"></div>
                    </div>
                    <span class="ach-progress-label">${label}</span>
                </div>`;
        }

        cards += `
            <div class="${cardClass}">
                <div class="ach-icon-wrap" style="--ach-icon-color:${ach.iconColor}; --ach-icon-bg:${ach.iconBg}">
                    <i class="fas ${ach.icon}"></i>
                </div>
                <div class="ach-title">${ach.title}</div>
                <div class="ach-desc">${ach.description}</div>
                ${progressHtml}
                <div class="ach-card-footer">
                    <span class="ach-reward-pill"><i class="fas fa-gem"></i> +${ach.reward}</span>
                    ${actionHtml}
                </div>
            </div>`;
    });

    const html = `
        <div class="achievements-modal-container">
            <button class="ach-close-btn" aria-label="Cerrar">
                <i class="fas fa-times"></i>
            </button>

            <div class="ach-header">
                <div class="ach-header-trophy"><i class="fas fa-trophy"></i></div>
                <h2 class="ach-header-title">Tus <span>Logros</span></h2>
                <p class="ach-header-sub">Cumple metas y gana Nodos gratis</p>
                <div class="ach-stats-row">
                    <div class="ach-stat-item">
                        <span class="ach-stat-num">${totalClaimed}</span>
                        <span class="ach-stat-lbl">Obtenidos</span>
                    </div>
                    <div class="ach-stat-sep"></div>
                    <div class="ach-stat-item">
                        <span class="ach-stat-num ach-stat-num--alert">${totalClaimable}</span>
                        <span class="ach-stat-lbl">Por reclamar</span>
                    </div>
                    <div class="ach-stat-sep"></div>
                    <div class="ach-stat-item">
                        <span class="ach-stat-num">${ACHIEVEMENTS.length}</span>
                        <span class="ach-stat-lbl">Total</span>
                    </div>
                </div>
                <div class="ach-overall-bar-wrap">
                    <div class="ach-overall-bar">
                        <div class="ach-overall-fill" style="width:${overallPct}%"></div>
                    </div>
                    <span class="ach-overall-label">${overallPct}% completado</span>
                </div>
            </div>

            <div class="achievements-grid">${cards}</div>
        </div>`;

    Swal.fire({
        html,
        showConfirmButton: false,
        showCloseButton: false,
        width: '640px',
        background: 'var(--card-bg)',
        color: 'var(--text-color)',
        customClass: { popup: 'swal-themed achievements-popup' },
        // Bind vía JS: el CSP sin 'unsafe-inline' bloquea los onclick inline
        didOpen: (popup) => {
            popup.querySelector('.ach-close-btn')?.addEventListener('click', () => Swal.close());
            popup.querySelectorAll('.ach-btn-claim').forEach(btn => {
                btn.addEventListener('click', () => claimReward(btn.dataset.achId));
            });
        }
    });
}

async function claimReward(id) {
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return;

    // Desactivar el botón y mostrar un spinner mientras la CF procesa
    const btn = document.querySelector(`.ach-btn-claim[data-ach-id="${id}"]`);
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Reclamando...';
    }

    // ── Economía server-authoritative (H-1) ──────────────────────────────
    // La CF verifica la condición del logro contra los datos REALES del
    // servidor y acredita los nodos de forma atómica e idempotente.
    const result = await DB.claimAchievementOnServer(id);

    if (result.success && !result.alreadyClaimed) {
        Swal.fire({
            html: `
                <div class="ach-claim-popup-body">
                    <div class="ach-claim-icon-wrap" style="--ach-icon-color:${ach.iconColor}; --ach-icon-bg:${ach.iconBg}"><i class="fas ${ach.icon}"></i></div>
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
    } else if (result.code === 'functions/failed-precondition') {
        showCustomAlert('Condición no cumplida', 'Aún no cumples la condición de este logro.', 'warning');
    } else if (result.alreadyClaimed) {
        showCustomAlert('Ya reclamado', 'Ya habías reclamado este logro.', 'info');
    } else {
        showCustomAlert('Error', result.error || 'No se pudo reclamar el logro. Inténtalo de nuevo.', 'error');
    }
}

// ── Expose to global window ──
if (typeof window !== 'undefined') {
    window.showAchievementsModal = showAchievementsModal;
    window.claimReward = claimReward;
}
