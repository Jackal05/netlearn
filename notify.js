/**
 * notify.js — Sistema de notificaciones emergentes (pop ups) de NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Construido sobre SweetAlert2 (ya cargado, con SRI y aprobado por la CSP).
 * Las notificaciones aparecen como un *pop up centrado* con el mismo lenguaje
 * visual que los modales de energía / vidas (ícono circular grande, título en
 * negrita, botón estilizado) para que TODO el feedback de la app sea consistente.
 *
 * Robustez:
 *   • API unificada: notify.success/.error/.warning/.info(text, title?)
 *   • Anti-duplicados: ignora un pop up idéntico repetido en una ventana corta.
 *   • Auto-cierre con barra de progreso (pausa al pasar el cursor) + botón manual.
 *   • Accesibilidad: role + aria-live (assertive en errores, polite en el resto).
 *   • Tema claro/oscuro vía variables CSS (clase swal-themed).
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
            <div class="nl-pop-modal">
                <div class="nl-pop-icon nl-pop-icon--${type}"><i class="fas ${cfg.icon}" aria-hidden="true"></i></div>
                ${title ? `<h2 class="nl-pop-title">${title}</h2>` : ''}
                ${text ? `<p class="nl-pop-text">${text}</p>` : ''}
            </div>`;

        return Swal.fire({
            html: body,
            position: 'center',
            showConfirmButton: true,
            confirmButtonText: 'Entendido',
            buttonsStyling: false,
            // Se auto-cierra (como una notificación) pero también puede cerrarse
            // manualmente con el botón — un pop up igual que los de vidas.
            // Sin barra de progreso visible: el cierre automático es silencioso.
            timer: cfg.timer,
            allowOutsideClick: true,
            customClass: {
                popup: `swal-themed nl-pop nl-pop--${type}`,
                actions: 'nl-pop-actions',
                confirmButton: `nl-pop-btn nl-pop-btn--${type}`,
            },
            didOpen: (popup) => {
                // Accesibilidad: los errores se anuncian de inmediato.
                popup.setAttribute('role', type === 'error' ? 'alert' : 'status');
                popup.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
                // Pausar el temporizador al pasar el cursor (no se va mientras se lee).
                popup.addEventListener('mouseenter', Swal.stopTimer);
                popup.addEventListener('mouseleave', Swal.resumeTimer);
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
