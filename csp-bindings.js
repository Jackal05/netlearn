/**
 * csp-bindings.js — Event Listeners para CSP sin unsafe-inline
 * ─────────────────────────────────────────────────────────────────────────────
 * Este archivo centraliza TODOS los event listeners que anteriormente eran
 * atributos inline (onclick, onchange, onmouseover, onmouseout) en index.html.
 *
 * Esto permite eliminar 'unsafe-inline' de la directiva script-src del CSP,
 * cerrando vectores de XSS que dependen de inyectar atributos de eventos.
 *
 * Se carga con defer DESPUÉS de todos los módulos de la aplicación pero
 * ANTES de app.js (el entry point). Todas las funciones referenciadas aquí
 * (startPlacementTest, toggleProfile, etc.) ya están definidas cuando este
 * archivo se ejecuta.
 * ─────────────────────────────────────────────────────────────────────────────
 */

document.addEventListener('DOMContentLoaded', () => {

    // ── Helpers ────────────────────────────────────────────────────────────
    /** Registra un click listener por ID, ignorando si el elemento no existe. */
    function bindClick(id, handler) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', handler);
    }

    /** Registra un click listener que previene la navegación por defecto. */
    function bindLinkClick(id, handler) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', (e) => { e.preventDefault(); handler(e); });
    }

    // ═══════════════════════════════════════════════════════════════════════
    //  PLACEMENT TEST
    // ═══════════════════════════════════════════════════════════════════════
    bindClick('btn-start-placement', () => startPlacementTest());
    bindClick('btn-skip-placement', () => skipPlacementTest());
    bindClick('btn-finish-placement', () => finishPlacementTest());

    // ═══════════════════════════════════════════════════════════════════════
    //  LOGIN / REGISTER
    // ═══════════════════════════════════════════════════════════════════════
    bindLinkClick('link-forgot-password', (e) => forgotPassword(e));
    bindLinkClick('link-show-register', (e) => showRegister(e));
    bindClick('btn-google-login', () => loginWithGoogle());
    bindLinkClick('link-terms', (e) => showTermsAndConditions(e));
    bindLinkClick('link-show-login', (e) => showLogin(e));

    // Toggle visibility contraseña en registro
    bindClick('btn-toggle-pw-register', function () {
        toggleRegisterPw('register-password', this);
    });
    bindClick('btn-toggle-pw-confirm', function () {
        toggleRegisterPw('register-confirm', this);
    });

    // ═══════════════════════════════════════════════════════════════════════
    //  VERIFY EMAIL
    // ═══════════════════════════════════════════════════════════════════════
    bindClick('btn-check-verified', () => checkEmailVerified());
    bindClick('btn-resend-verification', () => resendVerificationEmail());
    bindClick('btn-logout-verify', () => logoutUser());

    // ═══════════════════════════════════════════════════════════════════════
    //  STREAK REMINDER
    // ═══════════════════════════════════════════════════════════════════════
    bindClick('btn-close-streak', () => closeStreakReminder());
    bindClick('btn-practice-now', () => {
        document.querySelector('.lesson-card:not(.locked):not(.completed)')?.click();
        closeStreakReminder();
    });

    // ═══════════════════════════════════════════════════════════════════════
    //  SYNC WARNING
    // ═══════════════════════════════════════════════════════════════════════
    bindClick('sync-retry-btn', () => forceSyncNow());

    // ═══════════════════════════════════════════════════════════════════════
    //  DASHBOARD HEADER
    // ═══════════════════════════════════════════════════════════════════════
    bindClick('btn-achievements', () => showAchievementsModal());
    bindClick('btn-leaderboard', () => showLeaderboard());

    // Profile header button (with hover effects)
    const profileHeader = document.getElementById('btn-profile-header');
    if (profileHeader) {
        profileHeader.addEventListener('click', () => toggleProfile());
        profileHeader.addEventListener('mouseover', () => {
            profileHeader.style.background = 'var(--surface-bg)';
            profileHeader.style.borderColor = 'var(--surface-border)';
        });
        profileHeader.addEventListener('mouseout', () => {
            profileHeader.style.background = 'transparent';
            profileHeader.style.borderColor = 'transparent';
        });
    }

    bindClick('store-btn', () => showStoreModal());

    // Contador de energía: si está a 0 ofrece recargar; si no, informa el estado.
    bindClick('btn-header-energy', () => {
        if (typeof DB === 'undefined') return;
        if (!DB.isPro() && DB.getLives() <= 0) {
            if (typeof showOutOfEnergyModal === 'function') showOutOfEnergyModal();
        } else if (typeof notify !== 'undefined') {
            const lives = DB.isPro() ? '∞' : DB.getLives();
            notify.info(`Te quedan <b>${lives}</b> de 5 energías.`, '⚡ Energía');
        }
    });

    // ═══════════════════════════════════════════════════════════════════════
    //  LESSON VIEW
    // ═══════════════════════════════════════════════════════════════════════
    bindClick('btn-exit-lesson', () => exitLesson());
    bindClick('btn-return-lessons', () => returnToLessons());

    // ═══════════════════════════════════════════════════════════════════════
    //  STORE VIEW
    // ═══════════════════════════════════════════════════════════════════════
    bindClick('btn-store-back', () => hideStoreView());

    // Compra de nodos — delegación por data-attributes
    bindClick('btn-buy-250', () => buyNodes(250, 0.99));
    bindClick('btn-buy-800', () => buyNodes(800, 2.99));
    bindClick('btn-buy-1500', () => buyNodes(1500, 4.99));

    // Bazar de artículos
    bindClick('btn-buy-freeze', () => buyStoreItem('streak_freeze', 200));
    bindClick('btn-buy-multiplier', () => buyStoreItem('xp_multiplier', 150));

    // ═══════════════════════════════════════════════════════════════════════
    //  PROFILE VIEW
    // ═══════════════════════════════════════════════════════════════════════
    bindClick('btn-edit-profile', () => editProfile());
    bindClick('profile-sync-btn', () => forceSyncNow(true));
    bindClick('btn-reset-password-profile', () => resetPasswordLoggedIn());

    // Email notifications toggle
    const emailToggle = document.getElementById('email-notif-toggle');
    if (emailToggle) {
        emailToggle.addEventListener('change', function () {
            DB.setEmailNotifications(this.checked);
        });
    }

    // Profile actions
    bindClick('btn-logout-profile', () => logoutUser());
    bindClick('btn-profile-back', () => toggleProfile());
});
