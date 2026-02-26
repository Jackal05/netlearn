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
            try { return (progress?.unlockedModules || []).includes(1); } catch (e) { return false; }
        }
    },
    {
        id: 'module_2',
        title: 'Erudito (Módulo 2)',
        description: 'Completa todas las lecciones del Módulo 2.',
        icon: '<i class="fas fa-graduation-cap" style="color: #6366f1;"></i>',
        reward: 800,
        condition: (stats, progress) => {
            try { return (progress?.unlockedModules || []).includes(2); } catch (e) { return false; }
        }
    },
    {
        id: 'module_3',
        title: 'Erudito (Módulo 3)',
        description: 'Completa todas las lecciones del Módulo 3.',
        icon: '<i class="fas fa-network-wired" style="color: #8b5cf6;"></i>',
        reward: 1000,
        condition: (stats, progress) => {
            try { return (progress?.unlockedModules || []).includes(3); } catch (e) { return false; }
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

    let htmlContent = `
        <div class="achievements-modal-container">
            <button class="modal-close-btn" onclick="Swal.close()" aria-label="Cerrar">&times;</button>
            <div class="store-header">
                <h2>Tus <span style="color: #f59e0b;">Logros</span> 🏆</h2>
                <p>Cumple metas para ganar abundantes Nodos gratis.</p>
            </div>
            <div class="achievements-list" style="max-height: 60vh; overflow-y: auto; padding: 10px; margin-top: 15px;">
    `;

    ACHIEVEMENTS.forEach(ach => {
        const isCompleted = ach.condition(stats, progress);
        const isClaimed = claimed.includes(ach.id);

        let statusHtml = '';
        let cardStyle = 'background: var(--surface-bg); border: 1px solid var(--surface-border); box-shadow: 0 4px 6px rgba(0,0,0,0.05);';

        if (isClaimed) {
            statusHtml = `<div style="font-weight: bold; color: #10b981; font-size: 14px;"><i class="fas fa-check-circle"></i> Completado</div>`;
            cardStyle += ' opacity: 0.7; border-color: #10b981;';
        } else if (isCompleted) {
            statusHtml = `<button class="button primary" style="padding: 8px 16px; font-size: 13px; font-weight: bold; animation: pulse 2s infinite;" onclick="claimReward('${ach.id}')">Reclamar +${ach.reward}</button>`;
            cardStyle += ' border-color: #00C8FF; box-shadow: 0 0 15px rgba(0, 200, 255, 0.2);';
        } else {
            statusHtml = `<div style="color: var(--text-muted); font-size: 13px; display:flex; align-items:center; gap:5px;"><i class="fas fa-lock" style="font-size:11px;"></i> Incompleto</div>`;
        }

        htmlContent += `
            <div style="${cardStyle} border-radius: 12px; padding: 15px; margin-bottom: 12px; display: flex; align-items: center; gap: 15px; transition: transform 0.2s ease;">
                <div style="font-size: 32px; width: 50px; text-align: center; ${!isCompleted && !isClaimed ? 'filter: grayscale(100%) opacity(50%);' : ''}">
                    ${ach.icon}
                </div>
                <div style="flex: 1; text-align: left;">
                    <div style="font-weight: 800; font-size: 16px; color: var(--heading-color); margin-bottom: 2px;">${ach.title}</div>
                    <div style="font-size: 13px; color: var(--text-muted); line-height: 1.3;">${ach.description}</div>
                    <div style="margin-top: 6px; font-size: 12px; font-weight: 700; color: #00C8FF;"><i class="fas fa-gem"></i> +${ach.reward} Nodos</div>
                </div>
                <div style="min-width: 100px; text-align: right;">
                    ${statusHtml}
                </div>
            </div>
        `;
    });

    htmlContent += `</div></div>`;

    Swal.fire({
        html: htmlContent,
        showConfirmButton: false,
        showCloseButton: false,
        width: '600px',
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
            title: '¡Felicidades!',
            html: `
                <div style="font-size: 50px; margin-bottom: 15px; animation: bounce 1s ease;">${ach.icon}</div>
                <p>Acabas de reclamar <strong>${ach.reward} Nodos</strong> por el logro: <br><b style="color:var(--heading-color);">${ach.title}</b></p>
            `,
            icon: 'success',
            confirmButtonText: 'Genial',
            confirmButtonColor: '#00C8FF',
            background: 'var(--card-bg)',
            color: 'var(--text-color)',
            customClass: { popup: 'swal-themed' }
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
