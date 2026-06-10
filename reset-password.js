/**
 * reset-password.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Lógica de reset-password.html: verificación de email, restablecimiento de
 * contraseña con indicador de fortaleza y validaciones.
 *
 * Extraído del <script> inline para poder eliminar 'unsafe-inline' del CSP
 * (script-src) en Firebase Hosting.
 * Depende de: firebase-config.js (auth)
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ── Helpers ───────────────────────────────────────────────────────
function showState(id) {
    ['state-loading', 'state-form', 'state-success', 'state-error', 'state-verified']
        .forEach(s => document.getElementById(s).classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function togglePw(inputId, btn) {
    const input = document.getElementById(inputId);
    const isText = input.type === 'text';
    input.type = isText ? 'password' : 'text';
    btn.innerHTML = isText
        ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="17" height="17"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="17" height="17"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
}

// ── Password strength ─────────────────────────────────────────────
function getStrength(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score; // 0-4
}

const strengthLevels = [
    { text: 'Muy débil', cls: 's1' },
    { text: 'Débil', cls: 's2' },
    { text: 'Aceptable', cls: 's3' },
    { text: 'Segura', cls: 's4' },
];

document.getElementById('new-password').addEventListener('input', () => {
    const val = document.getElementById('new-password').value;
    const score = getStrength(val);
    const wrap = document.getElementById('strength-wrap');
    const label = document.getElementById('strength-label');

    if (val.length && score > 0) {
        label.textContent = strengthLevels[score - 1].text;
        label.className = `strength-label ${strengthLevels[score - 1].cls}`;
        wrap.classList.add('visible');
    } else {
        label.textContent = '';
        label.className = 'strength-label';
        wrap.classList.remove('visible');
    }
    checkMatch();
});

document.getElementById('confirm-password').addEventListener('input', checkMatch);

// Toggle de visibilidad de contraseña
document.getElementById('toggle-pw-new')?.addEventListener('click', function () {
    togglePw('new-password', this);
});
document.getElementById('toggle-pw-confirm')?.addEventListener('click', function () {
    togglePw('confirm-password', this);
});

function checkMatch() {
    const pw1 = document.getElementById('new-password').value;
    const pw2 = document.getElementById('confirm-password').value;
    const hint = document.getElementById('hint-confirm');
    if (!pw2) { hint.textContent = ''; hint.className = 'field-hint'; return; }
    if (pw1 === pw2) {
        hint.textContent = '✓ Las contraseñas coinciden';
        hint.className = 'field-hint success';
    } else {
        hint.textContent = '✗ Las contraseñas no coinciden';
        hint.className = 'field-hint error';
    }
}

// ── Init ──────────────────────────────────────────────────────────
const params = new URLSearchParams(window.location.search);
const mode = params.get('mode');
const oobCode = params.get('oobCode');

if (!oobCode) {
    document.getElementById('error-title').textContent = 'Enlace inválido';
    document.getElementById('error-text').textContent =
        'Este enlace no es válido o ya fue utilizado. Solicita uno nuevo desde la aplicación.';
    showState('state-error');

} else if (mode === 'verifyEmail') {
    // ── Verificar correo electrónico ──────────────────────────────
    auth.applyActionCode(oobCode)
        .then(() => {
            showState('state-verified');
        })
        .catch(err => {
            console.error('verifyEmail error:', err);
            if (err.code === 'auth/invalid-action-code') {
                document.getElementById('error-title').textContent = 'Enlace expirado';
                document.getElementById('error-text').textContent =
                    'Este enlace ya fue utilizado o expiró. Inicia sesión y solicita un nuevo correo de verificación desde tu perfil.';
            } else {
                document.getElementById('error-title').textContent = 'Error al verificar';
                document.getElementById('error-text').textContent =
                    'No se pudo verificar tu correo. Inténtalo de nuevo más tarde.';
            }
            showState('state-error');
        });

} else if (mode === 'resetPassword') {
    // ── Restablecer contraseña ────────────────────────────────────
    auth.verifyPasswordResetCode(oobCode)
        .then(email => {
            document.getElementById('user-email-display').textContent = email;
            showState('state-form');
        })
        .catch(() => {
            document.getElementById('error-title').textContent = 'Enlace expirado';
            document.getElementById('error-text').textContent =
                'Este enlace ha expirado o ya fue utilizado. Los enlaces son válidos por 1 hora. Solicita uno nuevo desde la aplicación.';
            showState('state-error');
        });

} else {
    document.getElementById('error-title').textContent = 'Enlace inválido';
    document.getElementById('error-text').textContent =
        'Este enlace no es válido. Solicita uno nuevo desde la aplicación.';
    showState('state-error');
}

// ── Form submit ───────────────────────────────────────────────────
document.getElementById('reset-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const pw1 = document.getElementById('new-password').value;
    const pw2 = document.getElementById('confirm-password').value;
    const btn = document.getElementById('submit-btn');

    // Validaciones (alineadas con la política del registro: mínimo 8)
    if (pw1.length < 8) {
        document.getElementById('new-password').classList.add('input-error');
        const lbl = document.getElementById('strength-label');
        const wrp = document.getElementById('strength-wrap');
        lbl.textContent = 'Mínimo 8 caracteres';
        lbl.className = 'strength-label s1';
        wrp.classList.add('visible');
        return;
    }
    document.getElementById('new-password').classList.remove('input-error');

    if (pw1 !== pw2) {
        document.getElementById('confirm-password').classList.add('input-error');
        return;
    }
    document.getElementById('confirm-password').classList.remove('input-error');

    // Submit
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

    try {
        await auth.confirmPasswordReset(oobCode, pw1);
        showState('state-success');
    } catch (err) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-lock"></i> Guardar nueva contraseña';

        let msg = 'Ocurrió un error al actualizar la contraseña. Intenta de nuevo.';
        if (err.code === 'auth/expired-action-code') {
            msg = 'El enlace expiró. Solicita uno nuevo desde la aplicación.';
        } else if (err.code === 'auth/weak-password') {
            msg = 'La contraseña es demasiado débil. Usa al menos 8 caracteres.';
        }

        document.getElementById('error-title').textContent = 'No se pudo actualizar';
        document.getElementById('error-text').textContent = msg;
        showState('state-error');
    }
});
