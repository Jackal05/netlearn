/**
 * notifications.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Sistema de notificaciones in-app: detecta si el usuario tiene una racha
 * activa y no ha completado ninguna lección hoy, y muestra un banner de
 * recordatorio persistente hasta que lo descarte o complete una lección.
 *
 * Depende de: firebase-service.js (DB, auth)
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Revisa si hay que mostrar el banner de recordatorio de racha.
 * Se llama desde app.js después de que DB.onReady() confirma que el usuario
 * está autenticado y los datos están cargados.
 */
function checkInAppNotification() {
    if (typeof DB === 'undefined' || !DB.data) return;

    const streak = DB.getEffectiveStreak();
    if (streak === 0) {
        hideStreakBanner();
        return;
    }

    const uid = typeof auth !== 'undefined' && auth.currentUser ? auth.currentUser.uid : 'guest';
    const today = new Date().toISOString().split('T')[0];

    // Si ya completó una lección hoy → ocultar banner
    if (localStorage.getItem(`nl_lesson_${uid}_${today}`)) {
        hideStreakBanner();
        return;
    }

    // Si ya descartó el banner en esta sesión → no molestar
    if (sessionStorage.getItem(`nl_reminder_dismissed_${today}`)) {
        return;
    }

    showStreakBanner(streak);
}

function showStreakBanner(streak) {
    const banner   = document.getElementById('streak-reminder-banner');
    const text     = document.getElementById('streak-reminder-text');
    const numEl    = document.getElementById('srb-streak-num');
    if (!banner || !text) return;

    const hour = new Date().getHours();
    let urgency = '';
    let msg;

    if (hour >= 21) {
        urgency = 'urgent';
        const hoursLeft = 24 - hour;
        msg = hoursLeft <= 1
            ? '¡Queda menos de 1 hora antes de la medianoche! ¡No dejes que se rompa!'
            : `Solo quedan ${hoursLeft}h antes de la medianoche. ¡No dejes que se rompa!`;
    } else if (hour >= 17) {
        urgency = 'warning';
        msg = 'La tarde avanza. Haz al menos una lección para mantenerla.';
    } else {
        msg = 'Completa una lección hoy y sigue adelante.';
    }

    if (numEl) numEl.textContent = streak;
    text.textContent = msg;
    banner.className = `srb-card${urgency ? ' ' + urgency : ''}`;
    banner.style.display = 'block';
}

function hideStreakBanner() {
    const banner = document.getElementById('streak-reminder-banner');
    if (!banner) return;
    banner.style.opacity  = '0';
    banner.style.transform = 'translateY(20px)';
    banner.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    setTimeout(() => {
        banner.style.display   = 'none';
        banner.style.opacity   = '';
        banner.style.transform = '';
        banner.style.transition = '';
    }, 260);
}

/**
 * Llámado desde el botón ✕ del banner.
 * Descarta el banner solo para esta sesión.
 */
function closeStreakReminder() {
    const today = new Date().toISOString().split('T')[0];
    sessionStorage.setItem(`nl_reminder_dismissed_${today}`, '1');
    hideStreakBanner();
}

/**
 * Se llama cuando el usuario termina una lección exitosamente.
 * Oculta el banner si estaba visible.
 */
function onLessonCompletedNotification() {
    hideStreakBanner();
}

// ── Expose to global window ──────────────────────────────────────────────────
if (typeof window !== 'undefined') {
    window.checkInAppNotification    = checkInAppNotification;
    window.closeStreakReminder       = closeStreakReminder;
    window.onLessonCompletedNotification = onLessonCompletedNotification;
}
