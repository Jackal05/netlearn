/**
 * notify.js — Sistema de notificaciones emergentes (toasts) de NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Construido sobre el modo *toast* de SweetAlert2 (ya cargado, con SRI y aprobado
 * por la CSP). Objetivo: un sistema sólido y consistente para feedback transitorio.
 *
 * Robustez:
 *   • API unificada: notify.success/.error/.warning/.info(text, title?)
 *   • Anti-duplicados: ignora un toast idéntico repetido en una ventana corta.
 *   • Accesibilidad: role + aria-live (assertive en errores, polite en el resto).
 *   • Tema claro/oscuro vía variables CSS, barra de progreso y pausa al pasar el cursor.
 *   • Fallback de DOM puro si SweetAlert2 no está disponible (CDN caído / offline).
 *
 * Compatibilidad: showCustomAlert(title, text, type) delega aquí (ver app.js), así
 * que los ~40 call sites existentes siguen funcionando sin cambios.
 * ─────────────────────────────────────────────────────────────────────────────
 */
(function () {
    'use strict';

    // Config por tipo: ícono Font Awesome 6 y duración (ms). Los errores duran
    // más porque suelen requerir lectura; success es el más breve.
    const TYPE_CONFIG = {
        success: { icon: 'fa-circle-check', timer: 3000 },
        error: { icon: 'fa-circle-xmark', timer: 5000 },
        warning: { icon: 'fa-triangle-exclamation', timer: 4500 },
        info: { icon: 'fa-circle-info', timer: 4000 },
    };

    // ── Anti-duplicados ─────────────────────────────────────────────────────────
    const recent = new Map(); // clave -> timestamp del último envío
    const DEDUP_WINDOW = 1500; // ms

    function isDuplicate(key) {
        const now = Date.now();
        if (recent.size > 50) {
            for (const [k, t] of recent) if (now - t > DEDUP_WINDOW) recent.delete(k);
        }
        const last = recent.get(key) || 0;
        if (now - last < DEDUP_WINDOW) return true;
        recent.set(key, now);
        return false;
    }

    // ── Fallback sin SweetAlert2 ────────────────────────────────────────────────
    function fallbackToast(type, title, text) {
        let host = document.getElementById('nl-fallback-toasts');
        if (!host) {
            host = document.createElement('div');
            host.id = 'nl-fallback-toasts';
            host.setAttribute('aria-live', 'polite');
            host.className = 'nl-fallback-host';
            document.body.appendChild(host);
        }
        const el = document.createElement('div');
        el.className = 'nl-toast-fallback ' + type;
        // Sin HTML: se aplana el texto para evitar inyección en el fallback.
        const plain = (text || '').replace(/<[^>]*>/g, '');
        el.textContent = title ? `${title}: ${plain}` : plain;
        host.appendChild(el);
        const ms = (TYPE_CONFIG[type] || TYPE_CONFIG.info).timer;
        setTimeout(() => {
            el.classList.add('out');
            setTimeout(() => el.remove(), 300);
        }, ms);
    }

    // ── Núcleo ──────────────────────────────────────────────────────────────────
    function show(type, title, text) {
        type = TYPE_CONFIG[type] ? type : 'info';
        const cfg = TYPE_CONFIG[type];

        const key = `${type}|${title || ''}|${text || ''}`;
        if (isDuplicate(key)) return Promise.resolve({ dismissed: true, duplicate: true });

        if (typeof Swal === 'undefined') {
            fallbackToast(type, title, text);
            return Promise.resolve({ dismissed: true, fallback: true });
        }

        const body = `
            <div class="nl-toast-body">
                <span class="nl-toast-icon ${type}"><i class="fas ${cfg.icon}" aria-hidden="true"></i></span>
                <div class="nl-toast-content">
                    ${title ? `<div class="nl-toast-title">${title}</div>` : ''}
                    ${text ? `<div class="nl-toast-text">${text}</div>` : ''}
                </div>
            </div>`;

        return Swal.fire({
            toast: true,
            position: 'top-end',
            html: body,
            showConfirmButton: false,
            showCloseButton: true,
            timer: cfg.timer,
            timerProgressBar: true,
            customClass: {
                popup: `nl-toast nl-toast--${type}`,
                timerProgressBar: `nl-toast-progress nl-toast-progress--${type}`,
                closeButton: 'nl-toast-close',
            },
            didOpen: (toast) => {
                // Accesibilidad: los errores se anuncian de inmediato.
                toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
                toast.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
                // Pausar el temporizador al pasar el cursor (no se va mientras se lee).
                toast.addEventListener('mouseenter', Swal.stopTimer);
                toast.addEventListener('mouseleave', Swal.resumeTimer);
            },
        });
    }

    // ── API pública ──────────────────────────────────────────────────────────────
    const notify = {
        success: (text, title) => show('success', title || '¡Listo!', text),
        error: (text, title) => show('error', title || 'Error', text),
        warning: (text, title) => show('warning', title || 'Atención', text),
        info: (text, title) => show('info', title || '', text),
        // Firma flexible para usos avanzados: notify.show(type, title, text)
        show,
    };

    if (typeof window !== 'undefined') window.notify = notify;
})();
