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
    const completed = DB.data.progress.completedLessons.length;
    const user = DB.data.user;

    document.getElementById('profile-points').textContent = stats.points;
    document.getElementById('profile-lessons').textContent = completed;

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

    // Badge de plan
    const planBadge = document.getElementById('profile-plan-badge');
    if (planBadge) {
        if (DB.isPro()) {
            planBadge.innerHTML = `<span style="background:linear-gradient(135deg,#f59e0b,#d97706);color:white;padding:5px 18px;border-radius:20px;font-weight:800;font-size:14px;letter-spacing:0.5px;box-shadow:0 3px 10px rgba(245,158,11,0.4)"><i class="fas fa-crown"></i> NetLearn Pro</span>`;
        } else {
            planBadge.innerHTML = `<span style="background:#f1f5f9;color:#64748b;padding:5px 16px;border-radius:20px;font-weight:700;font-size:13px;">Plan Gratuito &nbsp;<a href="#" onclick="showUpgradeModal();return false;" style="color:#f59e0b;font-weight:800;">→ Mejorar</a></span>`;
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

    Swal.fire({
        title: 'Editar Perfil',
        html: `
            <div style="text-align: left; margin-top: 10px;">
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: var(--text-color); font-size: 14px;">Nombre completo</label>
                <input id="edit-name" class="swal2-input" style="width: 100%; margin: 0 0 20px; box-sizing: border-box;" value="${displayName || ''}" placeholder="Tu nombre">
                
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: var(--text-color); font-size: 14px;">Correo electrónico</label>
                <input id="edit-email" type="email" class="swal2-input" style="width: 100%; margin: 0; box-sizing: border-box;" value="${displayEmail || ''}" placeholder="tu@email.com">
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

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (email && !emailRegex.test(email)) { Swal.showValidationMessage('Por favor ingresa un correo válido'); return false; }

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
            showCustomAlert('¡Perfil actualizado!', 'Tus datos se han guardado correctamente.', 'success');
        }
    });
}

// ─── Global exposure ──────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
    window.toggleProfile = toggleProfile;
    window.editProfile = editProfile;
    window.updateProfileStats = updateProfileStats;
}
