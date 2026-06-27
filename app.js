/**
 * app.js — NetLearn (Entry Point)
 * ─────────────────────────────────────────────────────────────────────────────
 * Punto de entrada de la aplicación. Contiene utilidades compartidas y el
 * listener DOMContentLoaded que inicializa todos los módulos.
 *
 * Módulos cargados antes de este archivo (ver index.html):
 *   firebase-config.js → firebase-service.js → lessons.js →
 *   ui.js → auth.js → placement.js → game.js → store.js → profile.js
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── State ──────────────────────────────────────────────────────────────────

let lifeRegenInterval = null;

// ─── Shared Utilities ─────────────────────────────────────────────────────────

/**
 * Escapa caracteres HTML para prevenir XSS al inyectar texto via innerHTML.
 * Usada por: game.js, placement.js, auth.js
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Muestra una notificación emergente (toast) con diseño consistente.
 * Usada por: auth.js, game.js, store.js, profile.js, etc.
 *
 * Delega en el sistema de notificaciones (notify.js, sobre el modo toast de
 * SweetAlert2). Se mantiene la firma original para no tocar los call sites.
 * Si notify.js no cargó, cae a un modal SweetAlert2 (y este a su vez tiene su
 * propio fallback de DOM si SweetAlert2 tampoco está disponible).
 * @param {string} title
 * @param {string} text
 * @param {'success'|'error'|'warning'|'info'} type
 */
function showCustomAlert(title, text, type = 'info') {
    if (window.notify && typeof window.notify.show === 'function') {
        return window.notify.show(type, title, text);
    }

    // ── Fallback: notify.js no disponible ──────────────────────────────────────
    if (typeof Swal === 'undefined') {
        alert(`${title}\n\n${String(text || '').replace(/<[^>]*>/g, '')}`);
        return Promise.resolve({ dismissed: true });
    }

    const icons = { success: 'fa-check', error: 'fa-exclamation-triangle', warning: 'fa-exclamation', info: 'fa-info' };
    const colors = { success: '#10b981', error: '#ef4444', warning: '#f59e0b', info: '#049FD9' };
    const iconClass = icons[type] || icons.info;
    const btnColor = colors[type] || colors.info;

    return Swal.fire({
        html: `
            <div class="custom-alert-container">
                <div class="custom-alert-icon-wrap ${type}">
                    <i class="fas ${iconClass} custom-alert-icon"></i>
                </div>
                <h2 class="custom-alert-title">${title}</h2>
                <p class="custom-alert-text">${text}</p>
            </div>
        `,
        showConfirmButton: type !== 'success',
        confirmButtonText: 'Entendido',
        confirmButtonColor: btnColor,
        timer: type === 'success' ? 2500 : undefined,
        customClass: { popup: 'manage-pro-popup' }
    });
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    // Inicializar tema (claro/oscuro)
    initTheme();

    // Inicializar validación en tiempo real del formulario de registro
    initRegisterListeners();

    // Esperar a que Firebase Auth resuelva el estado antes de inicializar la UI
    DB.onReady(() => {
        checkUserSession();
        updateStatsDisplay();
        renderLessonList();
        checkPaymentStatus(); // Verificar si venimos de un pago exitoso
        if (typeof checkInAppNotification === 'function') checkInAppNotification();

        // Iniciar loop de regeneración de vidas (cada segundo)
        if (lifeRegenInterval) clearInterval(lifeRegenInterval);
        lifeRegenInterval = setInterval(checkLifeRegeneration, 1000);
    });

    // Delegación de eventos para formularios (funciona con elementos ocultos)
    // Manejo del Back-Forward Cache (bfcache) para Safari/iOS
    // Si la página se recupera de la caché hacia atrás (ej. al cancelar pago), forzamos
    // la recarga para re-evaluar BFCache timeouts (streak/vidas)
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            // Un pequeño retraso asegura que el UI state se resetee bien.
            setTimeout(() => {
                window.location.reload();
            }, 10);
        }
    });

    document.addEventListener('submit', (e) => {
        const form = e.target;
        if (form.id === 'login-form') {
            e.preventDefault();
            e.stopPropagation();
            submitLogin();
        } else if (form.id === 'register-form') {
            e.preventDefault();
            e.stopPropagation();
            submitRegister();
        }
    }, true); // capture phase

    // Manejar recuperación de lección abandonada (solo si tiene menos de 2 horas de vida)
    const savedState = sessionStorage.getItem('activeLessonState');
    const sessionStartTime = sessionStorage.getItem('lessonSessionStart');
    const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
    const now = Date.now();

    if (savedState && sessionStartTime && (now - parseInt(sessionStartTime)) < TWO_HOURS_MS) {
        try {
            const state = JSON.parse(savedState);
            DB.onReady((isLoggedIn) => {
                if (isLoggedIn) {
                    const lessonToResume = lessons.find(l => l.id === state.lessonId) ?? null;
                    if (lessonToResume) {
                        Swal.fire({
                            title: 'Lección en pausa',
                            text: 'Tienes una lección iniciada anteriormente. ¿Deseas continuar desde donde te quedaste?',
                            icon: 'info',
                            showCancelButton: true,
                            confirmButtonText: 'Continuar lección',
                            cancelButtonText: 'Empezar de nuevo',
                            confirmButtonColor: '#00C8FF',
                            cancelButtonColor: '#64748b'
                        }).then((r) => {
                            if (r.isConfirmed) {
                                // BUG FIX: pasar puntos como 3er argumento para que startLesson
                                // no los sobreescriba con 0 internamente.
                                startLesson(lessonToResume, state.index, state.points || 0);
                            } else {
                                sessionStorage.removeItem('activeLessonState');
                                sessionStorage.removeItem('lessonSessionStart');
                            }
                        });
                    }
                }
            });
        } catch (e) {
            console.error("Error resuming lesson", e);
            sessionStorage.removeItem('activeLessonState');
            sessionStorage.removeItem('lessonSessionStart');
        }
    } else if (savedState) {
        sessionStorage.removeItem('activeLessonState');
        sessionStorage.removeItem('lessonSessionStart');
    }
});
