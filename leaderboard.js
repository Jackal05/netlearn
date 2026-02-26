/**
 * leaderboard.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Lógica para visualizar el ranking general de usuarios.
 * Consola via Cloud Function `getLeaderboard`.
 * Depende de: firebase-service.js (auth), app.js (showCustomAlert)
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Llama a la Cloud Function `getLeaderboard` y muestra el modal con los resultados.
 */
async function showLeaderboard() {
    if (!auth || !auth.currentUser) {
        showCustomAlert('Acceso denegado', 'Debes iniciar sesión para ver el ranking.', 'warning');
        return;
    }

    // Modal de carga inicial
    Swal.fire({
        title: 'Cargando Leaderboard...',
        html: `
            <div style="margin: 20px 0;">
                <svg viewBox="0 0 100 100" width="60" height="60" style="animation: spin 2s linear infinite;">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="var(--primary-color)" stroke-width="8" stroke-dasharray="160" stroke-dashoffset="80" stroke-linecap="round"></circle>
                </svg>
            </div>
            <p style="color: var(--text-secondary); font-size: 14px;">Buscando a los mejores estudiantes...</p>
        `,
        showConfirmButton: false,
        allowOutsideClick: false,
        background: 'var(--card-bg)',
        customClass: { popup: 'swal-themed' }
    });

    try {
        const getLeaderboardFn = firebase.functions().httpsCallable('getLeaderboard');
        const response = await getLeaderboardFn();

        if (!response.data || !response.data.success) {
            throw new Error('Respuesta inválida del servidor');
        }

        const leaderboard = response.data.leaderboard;
        const currentUserRank = response.data.currentUserRank || null;
        renderLeaderboardModal(leaderboard, currentUserRank);

    } catch (error) {
        console.error('Error al cargar Leaderboard:', error);

        let errorMsg = 'No pudimos conectar con los servidores.';
        if (error.code === 'functions/resource-exhausted') {
            errorMsg = 'Demasiadas solicitudes. Por favor, espera un minuto.';
        }

        showCustomAlert('Oups!', errorMsg, 'error');
    }
}

/**
 * Renderiza el modal final con la tabla de posiciones
 * @param {Array} users - Lista de usuarios devuelta por el servidor
 * @param {Object|null} currentUserRank - Posición del usuario actual si está fuera del top 20
 */
function renderLeaderboardModal(users, currentUserRank = null) {
    if (!users || users.length === 0) {
        showCustomAlert('Ranking Vacío', 'Aún no hay usuarios con puntos. ¡Sé el primero!', 'info');
        return;
    }

    let rowsHtml = '';

    users.forEach((u, index) => {
        const position = index + 1;
        let rankIcon = `<span class="rank-number">${position}</span>`;
        let rowClass = 'leaderboard-row';

        // Estilos especiales para el Top 3
        if (position === 1) {
            rankIcon = `<span class="rank-medal rank-1">🥇</span>`;
            rowClass += ' row-top1';
        } else if (position === 2) {
            rankIcon = `<span class="rank-medal rank-2">🥈</span>`;
            rowClass += ' row-top2';
        } else if (position === 3) {
            rankIcon = `<span class="rank-medal rank-3">🥉</span>`;
            rowClass += ' row-top3';
        }

        // Resaltar al usuario actual
        if (u.isCurrentUser) {
            rowClass += ' row-current-user';
        }

        const proBadge = u.isPro
            ? `<span class="lb-pro-badge" title="Usuario Pro"><i class="fas fa-crown"></i></span>`
            : '';

        // Sanitizar el nombre de usuario contra XSS moderno antes de inyectarlo al DOM
        let safeName;
        if (typeof DOMPurify !== 'undefined') {
            safeName = DOMPurify.sanitize(u.name);
        } else if (typeof escapeHTML === 'function') {
            safeName = escapeHTML(u.name);
        } else {
            // Fallback simple si no hay DOMPurify ni escapeHTML
            safeName = u.name.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }

        // BUG FIX: u.points puede ser undefined si el doc de Firestore es legacy.
        // Normalizar a 0 antes de llamar toLocaleString().
        const safePoints = (u.points ?? 0).toLocaleString();

        rowsHtml += `
            <div class="${rowClass}">
                <div class="lb-rank">${rankIcon}</div>
                <div class="lb-user">
                    <div class="lb-avatar"><i class="fas fa-user-circle"></i></div>
                    <div class="lb-name">${safeName} ${proBadge}</div>
                </div>
                <div class="lb-points">${safePoints} pts</div>
            </div>
        `;
    });

    Swal.fire({
        html: `
            <div class="leaderboard-container">
                <div class="lb-header">
                    <div class="lb-icon-wrap" style="transform: scale(1.2); margin-bottom: 16px;">
                        <svg viewBox="0 0 120 120" aria-hidden="true" width="60" height="60" style="filter: drop-shadow(0 6px 8px rgba(245, 158, 11, 0.35));">
                            <defs>
                                <linearGradient id="modal-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stop-color="#FEF08A"></stop>
                                    <stop offset="40%" stop-color="#F59E0B"></stop>
                                    <stop offset="100%" stop-color="#92400E"></stop>
                                </linearGradient>
                                <linearGradient id="modal-base" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stop-color="#D97706"></stop>
                                    <stop offset="100%" stop-color="#78350F"></stop>
                                </linearGradient>
                            </defs>
                            <!-- Base inferior -->
                            <path d="M35 105 L85 105 L90 115 L30 115 Z" fill="url(#modal-base)"></path>
                            <path d="M45 85 L75 85 L85 105 L35 105 Z" fill="#92400E"></path>
                            <!-- Tallo -->
                            <rect x="52" y="75" width="16" height="15" fill="#B45309"></rect>
                            <!-- Copa -->
                            <path d="M25 30 Q60 95 95 30 L85 15 L35 15 Z" fill="url(#modal-gold)"></path>
                            <ellipse cx="60" cy="15" rx="25" ry="6" fill="#FFFBEB" opacity="0.9"></ellipse>
                            <!-- Asas -->
                            <path d="M28 35 Q5 30 15 55 Q25 70 38 60" fill="none" stroke="url(#modal-gold)" stroke-width="8" stroke-linecap="round"></path>
                            <path d="M92 35 Q115 30 105 55 Q95 70 82 60" fill="none" stroke="url(#modal-gold)" stroke-width="8" stroke-linecap="round"></path>
                            <!-- Estrella brillante central -->
                            <polygon points="60,35 63,45 73,47 65,53 67,63 60,58 53,63 55,53 47,47 57,45" fill="#FFFFFF"></polygon>
                        </svg>
                    </div>
                    <h2 class="lb-title">Salón de la Fama</h2>
                    <p class="lb-subtitle">Los mejores estudiantes de NetLearn</p>
                </div>
                
                <div class="lb-list">
                    ${rowsHtml}
                </div>
                ${currentUserRank ? `
                <div class="lb-your-rank">
                    <div class="lb-your-rank-divider"><span>Tu posición</span></div>
                    <div class="leaderboard-row row-current-user">
                        <div class="lb-rank"><span class="rank-number">${currentUserRank.position}</span></div>
                        <div class="lb-user">
                            <div class="lb-avatar"><i class="fas fa-user-circle"></i></div>
                            <div class="lb-name">
                                ${typeof DOMPurify !== 'undefined' ? DOMPurify.sanitize(currentUserRank.name) : currentUserRank.name.replace(/</g,'&lt;').replace(/>/g,'&gt;')}
                                ${currentUserRank.isPro ? '<span class="lb-pro-badge" title="Usuario Pro"><i class="fas fa-crown"></i></span>' : ''}
                            </div>
                        </div>
                        <div class="lb-points">${(currentUserRank.points ?? 0).toLocaleString()} pts</div>
                    </div>
                </div>` : ''}
                ${currentUserRank ? '<p style="text-align:center;font-size:12px;color:var(--text-secondary);margin-top:8px;">* Tus puntos en tiempo real pueden ser más altos si tu conexión estaba interrumpida.</p>' : ''}
            </div>
        `,
        showConfirmButton: true,
        confirmButtonText: 'Cerrar',
        confirmButtonColor: 'var(--primary-color)',
        showDenyButton: true,
        denyButtonText: '<i class="fas fa-sync-alt"></i> Actualizar',
        denyButtonColor: '#475569',
        background: 'var(--card-bg)',
        customClass: {
            popup: 'swal-themed swal-leaderboard',
            htmlContainer: 'lb-swal-html-container'
        }
    }).then((result) => {
        // Si el usuario pulsa "Actualizar", recargar el leaderboard
        if (result.isDenied) {
            showLeaderboard();
        }
    });
}

// Global exposure
if (typeof window !== 'undefined') {
    window.showLeaderboard = showLeaderboard;
}
