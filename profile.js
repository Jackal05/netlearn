/**
 * profile.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Vista de perfil del usuario: estadísticas, edición de nombre/email y
 * navegación entre vista de lecciones y perfil.
 * Depende de: firebase-service.js (DB), ui.js (updateStatsDisplay, updateUserInterface),
 *             app.js (showCustomAlert), store.js (showUpgradeModal)
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Alterna entre la vista de lista de lecciones y la vista de perfil.
 * Si hay una lección activa, pide confirmación antes de salir.
 */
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
        const dashboardHeader = document.getElementById('dashboard-header');
        if (dashboardHeader) dashboardHeader.style.display = 'none';
    } else {
        profileView.style.display = 'none';
        lessonListView.style.display = 'block';
        const dashboardHeader = document.getElementById('dashboard-header');
        if (dashboardHeader) dashboardHeader.style.display = 'flex';
    }
}

/** Actualiza todos los datos visibles en la vista de perfil. */
function updateProfileStats() {
    const stats = DB.getStats();
    const inventory = DB.getInventory ? DB.getInventory() : { streakFreezes: 0, xpMultiplierActiveUntil: null };
    const completed = DB.data.progress.completedLessons.length;
    const user = DB.data.user;

    document.getElementById('profile-points').textContent = stats.points;
    document.getElementById('profile-lessons').textContent = completed;

    const profileFreezes = document.getElementById('profile-freezes');
    if (profileFreezes) profileFreezes.textContent = inventory.streakFreezes || 0;

    const profileMultiplier = document.getElementById('profile-multiplier');
    if (profileMultiplier) {
        if (inventory.xpMultiplierActiveUntil && Date.now() < inventory.xpMultiplierActiveUntil) {
            const hoursLeft = Math.ceil((inventory.xpMultiplierActiveUntil - Date.now()) / (1000 * 60 * 60));
            profileMultiplier.innerHTML = `<span style="color: #10b981; font-weight: 800;">Activo (${hoursLeft}h)</span>`;
            profileMultiplier.parentElement.parentElement.style.borderColor = '#10b981';
        } else {
            profileMultiplier.textContent = 'Inactivo';
            profileMultiplier.parentElement.parentElement.style.borderColor = 'var(--input-border)';
        }
    }

    let displayName = user.name;
    let displayEmail = user.email;

    if (typeof auth !== 'undefined' && auth.currentUser) {
        if (!displayName) displayName = auth.currentUser.displayName || auth.currentUser.email.split('@')[0];
        if (!displayEmail) displayEmail = auth.currentUser.email;
    }

    const profileName = document.getElementById('profile-name');
    const profileEmail = document.getElementById('profile-email');
    if (profileName) profileName.textContent = displayName || 'Usuario';
    if (profileEmail) profileEmail.textContent = displayEmail || 'Sin correo registrado';

    // Toggle de notificaciones email
    const emailToggle = document.getElementById('email-notif-toggle');
    if (emailToggle) emailToggle.checked = DB.getEmailNotifications();

    // Badge de plan
    const planBadge = document.getElementById('profile-plan-badge');
    if (planBadge) {
        if (DB.isPro()) {
            planBadge.innerHTML = `<span class="plan-badge plan-badge-pro"><i class="fas fa-crown"></i> NetLearn Pro</span>`;
        } else {
            planBadge.innerHTML = `<span class="plan-badge plan-badge-free">Plan Gratuito <a href="#" class="plan-upgrade-link"><i class="fas fa-arrow-right" style="font-size: 10px;"></i> Mejorar</a></span>`;
            // Bind vía JS: el CSP sin 'unsafe-inline' bloquea los onclick inline
            planBadge.querySelector('.plan-upgrade-link')?.addEventListener('click', (e) => {
                e.preventDefault();
                showUpgradeModal();
            });
        }
    }
}

/**
 * Abre un modal para editar nombre y correo del usuario.
 */
function editProfile() {
    const user = DB.data.user;

    let displayName = user.name;
    let displayEmail = user.email;

    if (typeof auth !== 'undefined' && auth.currentUser) {
        if (!displayName) displayName = auth.currentUser.displayName || auth.currentUser.email.split('@')[0];
        if (!displayEmail) displayEmail = auth.currentUser.email;
    }

    const nameChanges = DB.data.user.nameChanges ?? 0;
    const userNodes = DB.data.stats?.nodes ?? 0;
    const NAME_CHANGE_COST = 1000;
    const nameChangeFree = nameChanges < 1;
    const nameCostNotice = nameChangeFree
        ? `<div style="display:flex; align-items:center; gap:8px; margin: 4px 0 16px; padding: 8px 12px; border-radius: 8px; background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.25);">
               <i class="fas fa-gift" style="color: #10b981; font-size: 13px; flex-shrink:0;"></i>
               <span style="font-size: 12px; color: #10b981; line-height: 1.4;">Tienes <strong>1 cambio de nombre gratuito</strong> disponible.</span>
           </div>`
        : `<div style="display:flex; align-items:center; gap:8px; margin: 4px 0 16px; padding: 8px 12px; border-radius: 8px; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.25);">
               <i class="fas fa-coins" style="color: #f59e0b; font-size: 13px; flex-shrink:0;"></i>
               <span style="font-size: 12px; color: #f59e0b; line-height: 1.4;">Cambiar el nombre costará <strong>${NAME_CHANGE_COST} nodos</strong> (tienes ${userNodes}). Cambiar solo el correo es gratis.</span>
           </div>`;

    Swal.fire({
        title: 'Editar Perfil',
        html: `
            <div style="text-align: left; margin-top: 10px;">
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: var(--text-color); font-size: 14px;">Nombre completo</label>
                <input id="edit-name" class="swal2-input" style="width: 100%; margin: 0 0 6px; box-sizing: border-box;" value="${escapeHTML(displayName || '')}" placeholder="Tu nombre">
                ${nameCostNotice}
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: var(--text-color); font-size: 14px;">Correo electrónico</label>
                <input id="edit-email" type="email" class="swal2-input" style="width: 100%; margin: 0; box-sizing: border-box;" value="${escapeHTML(displayEmail || '')}" placeholder="tu@email.com">
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Guardar cambios',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9',
        cancelButtonColor: 'transparent',
        customClass: { cancelButton: 'btn-cancel-sub' },
        preConfirm: () => {
            const name = document.getElementById('edit-name').value.trim();
            const email = document.getElementById('edit-email').value.trim();

            if (!name) { Swal.showValidationMessage('El nombre no puede estar vacío'); return false; }

            const usernameRegex = /^[a-zA-Z0-9_-]{3,30}$/;
            if (!usernameRegex.test(name)) { Swal.showValidationMessage('Solo letras, números, _ y - (3-30 caracteres)'); return false; }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (email && !emailRegex.test(email)) { Swal.showValidationMessage('Por favor ingresa un correo válido'); return false; }

            // Verificar nodos suficientes si el nombre cambia y ya usó el cambio gratis
            const normalizedNew = name.toLowerCase();
            const nameActuallyChanges = normalizedNew !== (DB.data.user.name || '').toLowerCase();
            if (nameActuallyChanges && nameChanges >= 1 && userNodes < NAME_CHANGE_COST) {
                Swal.showValidationMessage(`Necesitas ${NAME_CHANGE_COST} nodos para cambiar tu nombre. Tienes ${userNodes}.`);
                return false;
            }

            return { name, email };
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            const updateResult = await DB.updateUserProfile(result.value.name, result.value.email);

            if (!updateResult.success) {
                showCustomAlert('No se pudo actualizar', updateResult.error, 'error');
                return;
            }

            updateProfileStats();
            updateUserInterface();

            if (updateResult.pendingEmailVerification) {
                showCustomAlert('¡Perfil actualizado!', updateResult.message, 'info');
            } else {
                showCustomAlert('¡Perfil actualizado!', 'Tus datos se han guardado correctamente.', 'success');
            }
        }
    });
}

// ─── Global exposure ──────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
    window.toggleProfile = toggleProfile;
    window.editProfile = editProfile;
    window.updateProfileStats = updateProfileStats;
}
