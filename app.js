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
 * Muestra una alerta personalizada con diseño moderno y consistente.
 * Usada por: auth.js, game.js, store.js, profile.js
 * @param {string} title
 * @param {string} text
 * @param {'success'|'error'|'warning'|'info'} type
 */
function showCustomAlert(title, text, type = 'info') {
    const config = {
        success: { icon: 'fa-check', color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.2)' },
        error: { icon: 'fa-exclamation-triangle', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.2)' },
        warning: { icon: 'fa-exclamation', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.2)' },
        info: { icon: 'fa-info', color: '#049FD9', bg: 'rgba(4, 159, 217, 0.1)', border: 'rgba(4, 159, 217, 0.2)' }
    };

    const style = config[type] || config.info;

    return Swal.fire({
        html: `
            <div style="text-align: center; padding: 10px 0;">
                <div style="width: 70px; height: 70px; background: ${style.bg}; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; border: 2px solid ${style.border};">
                    <i class="fas ${style.icon}" style="font-size: 30px; color: ${style.color};"></i>
                </div>
                <h2 style="font-size: 24px; font-weight: 800; color: var(--heading-color); margin-bottom: 12px; letter-spacing: -0.5px;">${title}</h2>
                <p style="font-size: 15px; color: var(--text-muted); line-height: 1.6; margin-bottom: 0;">${text}</p>
            </div>
        `,
        showConfirmButton: type !== 'success',
        confirmButtonText: 'Entendido',
        confirmButtonColor: style.color,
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

        // Iniciar loop de regeneración de vidas (cada segundo)
        setInterval(checkLifeRegeneration, 1000);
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
