/**
 * auth.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Autenticación, registro, sesión de usuario y flujos de login.
 * Depende de: firebase-config.js (auth), firebase-service.js (DB),
 *             app.js (escapeHTML, showCustomAlert)
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── SVG Icons ───────────────────────────────────────────────────────────────

const _SVG_EYE_OPEN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="17" height="17" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const _SVG_EYE_CLOSED = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="17" height="17" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

// ─── Validación de calidad del correo ──────────────────────────────────────────

// Dominios desechables/temporales conocidos: se bloquean en el registro para
// mantener una base de usuarios real y reducir rebotes.
const DISPOSABLE_EMAIL_DOMAINS = new Set([
    'dolofan.com', 'him6.com', 'mailinator.com', 'guerrillamail.com',
    'tempmail.com', 'temp-mail.org', '10minutemail.com', 'yopmail.com',
    'trashmail.com', 'sharklasers.com', 'getnada.com', 'maildrop.cc',
    'dispostable.com', 'fakeinbox.com', 'throwawaymail.com', 'mohmal.com'
]);

// Typos frecuentes de dominios populares → corrección sugerida.
const COMMON_DOMAIN_TYPOS = {
    'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com',
    'gmail.om': 'gmail.com', 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com',
    'gnail.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.comm': 'gmail.com',
    'hotmail.con': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
    'hotmal.com': 'hotmail.com', 'outlook.con': 'outlook.com', 'outlok.com': 'outlook.com',
    'outloo.com': 'outlook.com', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com', 'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com'
};

/**
 * Valida la calidad de un correo más allá del formato: detecta typos de dominios
 * comunes (gmail.con → gmail.com) y bloquea dominios desechables.
 * @returns {{ ok: boolean, reason: string }}
 */
function validateEmailQuality(email) {
    const v = (email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        return { ok: false, reason: 'Correo no válido' };
    }
    const domain = v.split('@')[1];
    if (COMMON_DOMAIN_TYPOS[domain]) {
        return { ok: false, reason: `¿Quisiste decir @${COMMON_DOMAIN_TYPOS[domain]}?` };
    }
    if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
        return { ok: false, reason: 'No se permiten correos temporales o desechables' };
    }
    return { ok: true, reason: '' };
}

// ─── Password helpers ─────────────────────────────────────────────────────────

/**
 * Alterna visibilidad del campo de contraseña en el formulario de registro.
 */
function toggleRegisterPw(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.innerHTML = isHidden ? _SVG_EYE_CLOSED : _SVG_EYE_OPEN;
    btn.setAttribute('aria-label', isHidden ? 'Ocultar contraseña' : 'Mostrar contraseña');
}

/**
 * Calcula la fortaleza de la contraseña (0 = vacía, 1-4 = débil → fuerte).
 */
function getPasswordStrength(pw) {
    const rules = {
        len: pw.length >= 8,
        upper: /[A-Z]/.test(pw),
        num: /[0-9]/.test(pw),
        special: /[^A-Za-z0-9]/.test(pw)
    };
    const score = Object.values(rules).filter(Boolean).length;
    return { score: pw.length === 0 ? 0 : score, rules };
}

/** Actualiza la etiqueta de fortaleza de contraseña. */
function updateRegisterStrengthBar(pw) {
    const wrap = document.getElementById('reg-strength-wrap');
    const label = document.getElementById('reg-strength-label');
    if (!wrap || !label) return;

    const { score } = getPasswordStrength(pw);

    if (pw.length === 0) {
        wrap.classList.remove('visible');
        return;
    }

    wrap.classList.add('visible');

    const levels = [
        null,
        { text: 'Muy débil', cls: 's1' },
        { text: 'Débil', cls: 's2' },
        { text: 'Segura', cls: 's3' },
        { text: 'Muy segura', cls: 's4' },
    ];
    if (levels[score]) {
        label.textContent = levels[score].text;
        label.className = `reg-strength-label ${levels[score].cls}`;
    }
}

/**
 * Muestra un mensaje de hint inline bajo un campo del registro.
 */
function setRegHint(hintId, msg, type = '') {
    const el = document.getElementById(hintId);
    if (!el) return;

    if (hintId === 'hint-confirm') {
        if (!msg) {
            el.textContent = '';
            el.className = 'reg-field-hint reg-match-hint';
            return;
        }
        const icon = type === 'success' ? '✓' : '✕';
        el.textContent = `${icon} ${msg}`;
        el.className = `reg-field-hint reg-match-hint ${type} visible`;
    } else {
        el.textContent = msg;
        el.className = 'reg-field-hint' + (type ? ` ${type}` : '');
    }
}

/** Inicializa los listeners de validación en tiempo real del formulario de registro. */
function initRegisterListeners() {
    const nameInput = document.getElementById('register-name');
    const emailInput = document.getElementById('register-email');
    const passwordInput = document.getElementById('register-password');
    const confirmInput = document.getElementById('register-confirm');
    if (!nameInput) return;

    // ── Timers de debounce ────────────────────────────────────────────────────
    let nameTimer = null;
    let emailTimer = null;

    // ── Nombre de usuario ─────────────────────────────────────────────────────
    nameInput.addEventListener('input', () => {
        const v = nameInput.value.trim();
        clearTimeout(nameTimer);

        if (!v) { setRegHint('hint-name', '', ''); return; }
        if (v.length < 3) { setRegHint('hint-name', 'Mínimo 3 caracteres', 'error'); return; }
        if (v.length > 30) { setRegHint('hint-name', 'Máximo 30 caracteres', 'error'); return; }
        if (!/^[a-zA-Z0-9_-]+$/.test(v)) {
            setRegHint('hint-name', 'Solo letras, números, _ y - (sin espacios ni tildes)', 'error');
            return;
        }

        // Formato válido → verificar disponibilidad tras 700ms de pausa
        setRegHint('hint-name', '⏳ Comprobando disponibilidad...', '');

        nameTimer = setTimeout(async () => {
            try {
                const checkCF = firebase.functions().httpsCallable('checkUsernameAvailability');
                const result = await checkCF({ username: v });
                if (result.data.available) {
                    setRegHint('hint-name', '✓ Nombre disponible', 'success');
                    nameInput.classList.remove('input-error');
                } else {
                    setRegHint('hint-name', '✗ Ese nombre ya está en uso', 'error');
                    nameInput.classList.add('input-error');
                }
            } catch (e) {
                // Si la CF falla, no bloquear al usuario — se validará al enviar
                setRegHint('hint-name', '✓ Formato válido', 'success');
                nameInput.classList.remove('input-error');
            }
        }, 700);
    });

    // ── Correo electrónico ────────────────────────────────────────────────────
    emailInput.addEventListener('input', () => {
        const v = emailInput.value.trim();
        clearTimeout(emailTimer);

        if (!v) { setRegHint('hint-email', '', ''); return; }

        const quality = validateEmailQuality(v);
        if (!quality.ok) {
            setRegHint('hint-email', quality.reason, 'error');
            return;
        }

        // Formato válido → verificar disponibilidad tras 700ms de pausa
        setRegHint('hint-email', '⏳ Comprobando disponibilidad...', '');

        emailTimer = setTimeout(async () => {
            try {
                const checkCF = firebase.functions().httpsCallable('checkEmailAvailability');
                const result = await checkCF({ email: v });
                if (result.data.available) {
                    setRegHint('hint-email', '✓ Correo disponible', 'success');
                    emailInput.classList.remove('input-error');
                } else {
                    setRegHint('hint-email', '✗ Este correo ya está registrado', 'error');
                    emailInput.classList.add('input-error');
                }
            } catch (e) {
                setRegHint('hint-email', '✓ Formato válido', 'success');
                emailInput.classList.remove('input-error');
            }
        }, 700);
    });

    // ── Contraseña ────────────────────────────────────────────────────────────
    passwordInput.addEventListener('input', () => {
        const v = passwordInput.value;
        updateRegisterStrengthBar(v);
        if (confirmInput && confirmInput.value) {
            const match = v === confirmInput.value;
            setRegHint('hint-confirm', match ? 'Las contraseñas coinciden' : 'Las contraseñas no coinciden', match ? 'success' : 'error');
        }
    });

    confirmInput.addEventListener('input', () => {
        const pw = passwordInput.value;
        const v = confirmInput.value;
        if (!v) { setRegHint('hint-confirm', '', ''); return; }
        const match = pw === v;
        setRegHint('hint-confirm', match ? 'Las contraseñas coinciden' : 'Las contraseñas no coinciden', match ? 'success' : 'error');
        if (match) confirmInput.classList.remove('input-error');
    });
}

// ─── Login ────────────────────────────────────────────────────────────────────

/**
 * Verifica si existe una sesión de usuario activa y redirige al dashboard o login.
 */
function checkUserSession() {
    const loginView = document.getElementById('login-view');
    const loadingView = document.getElementById('loading-view');

    if (DB.isLoggedIn()) {
        loginView.style.display = 'none';
        loginView.style.opacity = '0';
        loadingView.style.display = 'flex';
        startLoadingSequence();
    } else {
        loginView.style.display = 'flex';
        loginView.style.opacity = '1';
        loadingView.style.display = 'none';
        document.getElementById('app-dashboard').style.display = 'none';
    }
}

/**
 * Maneja el envío del formulario de login.
 */
async function submitLogin() {
    const identifierInput = document.getElementById('login-identifier');
    const passwordInput = document.getElementById('login-password');

    const identifier = identifierInput.value.trim();
    const password = passwordInput.value;

    if (!identifier) {
        identifierInput.classList.add('input-error');
        setTimeout(() => identifierInput.classList.remove('input-error'), 2000);
        return;
    }
    if (!password) {
        passwordInput.classList.add('input-error');
        setTimeout(() => passwordInput.classList.remove('input-error'), 2000);
        return;
    }

    const result = await DB.loginUser(identifier, password);

    if (result.success) {
        handleSuccessfulLogin();
    } else {
        if (result.field === 'identifier') {
            identifierInput.classList.add('input-error');
            setTimeout(() => identifierInput.classList.remove('input-error'), 2000);
        } else if (result.field === 'password') {
            passwordInput.classList.add('input-error');
            setTimeout(() => passwordInput.classList.remove('input-error'), 2000);
        } else {
            identifierInput.classList.add('input-error');
            passwordInput.classList.add('input-error');
            setTimeout(() => {
                identifierInput.classList.remove('input-error');
                passwordInput.classList.remove('input-error');
            }, 2000);
        }
    }
}

async function submitRegister() {
    const nameInput = document.getElementById('register-name');
    const emailInput = document.getElementById('register-email');
    const passwordInput = document.getElementById('register-password');
    const confirmInput = document.getElementById('register-confirm');

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirm = confirmInput ? confirmInput.value : password;

    let hasError = false;

    if (!name) {
        setRegHint('hint-name', 'El nombre de usuario es obligatorio', 'error');
        nameInput.classList.add('input-error');
        hasError = true;
    } else if (name.length < 3) {
        setRegHint('hint-name', 'Mínimo 3 caracteres', 'error');
        nameInput.classList.add('input-error');
        hasError = true;
    } else if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
        setRegHint('hint-name', 'Solo letras, números, _ y - (sin espacios ni tildes)', 'error');
        nameInput.classList.add('input-error');
        hasError = true;
    }

    if (!email) {
        setRegHint('hint-email', 'El correo electrónico es obligatorio', 'error');
        emailInput.classList.add('input-error');
        hasError = true;
    } else {
        const emailQuality = validateEmailQuality(email);
        if (!emailQuality.ok) {
            setRegHint('hint-email', emailQuality.reason === 'Correo no válido' ? 'Ingresa un correo válido' : emailQuality.reason, 'error');
            emailInput.classList.add('input-error');
            hasError = true;
        }
    }

    const { score } = getPasswordStrength(password);
    if (!password) {
        passwordInput.classList.add('input-error');
        hasError = true;
    } else if (password.length < 8) {
        passwordInput.classList.add('input-error');
        setRegHint('hint-confirm', 'La contraseña debe tener al menos 8 caracteres', 'error');
        hasError = true;
    } else if (score < 2) {
        passwordInput.classList.add('input-error');
        setRegHint('hint-confirm', 'La contraseña es demasiado débil — añade mayúsculas, números o símbolos', 'error');
        hasError = true;
    }

    if (confirmInput && password !== confirm) {
        setRegHint('hint-confirm', 'Las contraseñas no coinciden', 'error');
        confirmInput.classList.add('input-error');
        hasError = true;
    }

    if (hasError) {
        setTimeout(() => {
            document.querySelectorAll('#register-form .input-error').forEach(el => el.classList.remove('input-error'));
        }, 3000);
        return;
    }

    const submitBtn = document.querySelector('#register-form button[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Creando cuenta...'; }

    const result = await DB.registerUser(name, email, password);

    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Crear cuenta'; }

    if (result.success) {
        // El usuario ya está autenticado tras registerUser (createUserWithEmailAndPassword
        // inicia sesión automáticamente). NO llamar loginUser() de nuevo — causaría
        // un doble onAuthStateChanged y doble carga de Firestore.
        handleSuccessfulLogin();
    } else {
        if (result.errorCode === 'EMAIL_EXISTS') {
            setRegHint('hint-email', 'Este correo ya está registrado', 'error');
            emailInput.classList.add('input-error');
            emailInput.focus();
        } else if (result.errorCode === 'NAME_EXISTS') {
            setRegHint('hint-name', 'Este nombre de usuario ya está en uso', 'error');
            nameInput.classList.add('input-error');
            nameInput.focus();
        } else {
            showCustomAlert('Error al registrarse', 'Ocurrió un problema. Inténtalo de nuevo.', 'error');
        }
    }
}

function handleSuccessfulLogin() {
    sessionStorage.removeItem('userLoggedOut');

    const loginView = document.getElementById('login-view');
    loginView.classList.add('fade-out');
    loginView.style.transition = 'opacity 0.5s';
    loginView.style.opacity = '0';

    setTimeout(() => {
        loginView.style.display = 'none';
        loginView.style.opacity = '1';
        loginView.classList.remove('fade-out');
        startLoadingSequence();
    }, 500);
}

function showRegister(e) {
    if (e) e.preventDefault();
    const loginCard = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');

    loginCard.style.display = 'none';
    registerCard.style.display = 'block';
    registerCard.classList.add('fade-in');

    const fields = ['register-name', 'register-email', 'register-password', 'register-confirm'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.value = ''; el.classList.remove('input-error'); }
        if ((id === 'register-password' || id === 'register-confirm') && el) el.type = 'password';
    });

    document.querySelectorAll('#register-form .reg-toggle-pw').forEach(btn => {
        btn.innerHTML = _SVG_EYE_OPEN;
        btn.setAttribute('aria-label', 'Mostrar contraseña');
    });

    ['hint-name', 'hint-email', 'hint-confirm'].forEach(id => setRegHint(id, '', ''));
    const wrap = document.getElementById('reg-strength-wrap');
    const label = document.getElementById('reg-strength-label');
    if (wrap) wrap.classList.remove('visible');
    if (label) { label.textContent = ''; label.className = 'reg-strength-label'; }
}

function showLogin(e) {
    if (e) e.preventDefault();
    const loginCard = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');

    registerCard.style.display = 'none';
    loginCard.style.display = 'block';
    loginCard.classList.add('fade-in');

    const regFields = ['register-name', 'register-email', 'register-password', 'register-confirm'];
    regFields.forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.value = ''; el.classList.remove('input-error'); }
        if ((id === 'register-password' || id === 'register-confirm') && el) el.type = 'password';
    });
    ['hint-name', 'hint-email', 'hint-confirm'].forEach(id => setRegHint(id, '', ''));
    const wrap = document.getElementById('reg-strength-wrap');
    if (wrap) wrap.classList.remove('visible');

    const loginIdentifier = document.getElementById('login-identifier');
    const loginPassword = document.getElementById('login-password');
    if (loginIdentifier) loginIdentifier.classList.remove('input-error');
    if (loginPassword) loginPassword.classList.remove('input-error');
}

async function loginWithGoogle() {
    const result = await DB.loginWithGoogle();

    if (result.success) {
        handleSuccessfulLogin();
        return;
    }

    if (result.errorCode === 'POPUP_CLOSED') return;

    let msg = 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.';
    if (result.errorCode === 'ACCOUNT_EXISTS_DIFFERENT_CREDENTIAL') {
        msg = 'Ya existe una cuenta con este correo. Usa tu contraseña para iniciar sesión.';
    } else if (result.errorCode === 'POPUP_BLOCKED') {
        msg = 'El navegador bloqueó la ventana emergente. Permite las ventanas emergentes para este sitio e inténtalo de nuevo.';
    }

    showCustomAlert('Error con Google', msg, 'error');
}

// ─── Email Verification ───────────────────────────────────────────────────────

/**
 * Reenvía el correo de verificación de cuenta al usuario actual.
 * Llama a la Cloud Function sendVerificationEmail.
 */
async function resendVerificationEmail() {
    try {
        const sendVerif = firebase.functions().httpsCallable('sendVerificationEmail');
        const result = await sendVerif({});

        if (result.data?.alreadyVerified) {
            showCustomAlert('Ya verificado', 'Tu correo ya está verificado. ¡Todo listo!', 'success');
        } else {
            showCustomAlert('¡Correo enviado!', 'Revisa tu bandeja de entrada y haz clic en el enlace de verificación.', 'success');
        }
    } catch (err) {
        console.error('Error reenviando verificación:', err);
        if (err.code === 'functions/resource-exhausted') {
            showCustomAlert('Demasiados intentos', 'Espera unos minutos antes de volver a solicitar el correo.', 'warning');
        } else {
            showCustomAlert('Error', 'No se pudo enviar el correo. Inténtalo de nuevo más tarde.', 'error');
        }
    }
}

// ─── Password Recovery ────────────────────────────────────────────────────────

function forgotPassword(e) {
    if (e) e.preventDefault();
    Swal.fire({
        title: 'Recuperar Contraseña',
        html: `
            <div style="text-align:center; margin-bottom:16px;">
                <div style="display:inline-flex; align-items:center; justify-content:center; width:64px; height:64px; background:#e8f5fd; border-radius:50%; margin-bottom:12px;">
                    <i class="fas fa-lock" style="font-size:28px; color:#049FD9;"></i>
                </div>
                <p style="font-size:14px; color:#6b7280; line-height:1.6; margin:0;">
                    Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
                </p>
            </div>`,
        input: 'email',
        inputPlaceholder: 'tu@correo.com',
        inputAttributes: { autocomplete: 'email', 'aria-label': 'Correo electrónico' },
        showCancelButton: true,
        confirmButtonText: '<i class="fas fa-paper-plane" style="margin-right:6px;"></i> Enviar enlace',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9',
        reverseButtons: true,
        customClass: { input: 'swal-email-input' },
        preConfirm: (email) => {
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                Swal.showValidationMessage('Por favor ingresa un correo electrónico válido');
                return false;
            }
            return email;
        }
    }).then(async (result) => {
        if (result.isConfirmed && result.value) {
            const emailValue = result.value;

            Swal.fire({
                title: 'Enviando...',
                html: `<p style="color:#6b7280; font-size:14px;">Estamos procesando tu solicitud.</p>`,
                allowOutsideClick: false,
                allowEscapeKey: false,
                didOpen: () => Swal.showLoading()
            });

            try {
                const sendReset = firebase.functions().httpsCallable('sendPasswordResetEmail');
                await sendReset({ email: emailValue });

                Swal.fire({
                    title: '¡Correo enviado!',
                    html: `
                        <div style="text-align:center; padding:4px 0;">
                            <div style="display:inline-flex; align-items:center; justify-content:center; width:64px; height:64px; background:#d1fae5; border-radius:50%; margin-bottom:16px;">
                                <i class="fas fa-envelope-open-text" style="font-size:26px; color:#059669;"></i>
                            </div>
                            <p style="font-size:15px; color:#374151; line-height:1.7; margin:0 0 10px;">
                                Hemos enviado un enlace de recuperación a
                            </p>
                            <p style="font-size:14px; font-weight:700; color:#049FD9; background:#f0f9ff; border-radius:8px; padding:8px 16px; display:inline-block; margin:0 0 14px; word-break:break-all;">
                                ${escapeHTML(emailValue)}
                            </p>
                            <p style="font-size:13px; color:#9ca3af; margin:0;">
                                <i class="fas fa-clock" style="margin-right:4px;"></i> El enlace expira en <strong>1 hora</strong>.<br>
                                Revisa también tu carpeta de <strong>spam</strong>.
                            </p>
                        </div>`,
                    confirmButtonText: 'Entendido',
                    confirmButtonColor: '#049FD9',
                    showClass: { popup: 'swal2-show' },
                });

            } catch (err) {
                console.error('Error al enviar correo de recuperación:', err);
                let msg = 'No se pudo enviar el correo. Inténtalo de nuevo más tarde.';
                if (err.code === 'functions/resource-exhausted') {
                    msg = 'Demasiados intentos. Por favor espera unos minutos antes de volver a intentarlo.';
                }
                Swal.fire({
                    title: 'Error al enviar',
                    html: `
                        <div style="text-align:center; padding:4px 0;">
                            <div style="display:inline-flex; align-items:center; justify-content:center; width:64px; height:64px; background:#fee2e2; border-radius:50%; margin-bottom:16px;">
                                <i class="fas fa-exclamation-triangle" style="font-size:26px; color:#dc2626;"></i>
                            </div>
                            <p style="font-size:15px; color:#374151; line-height:1.6; margin:0 0 12px;">${msg}</p>
                            <p style="font-size:13px; color:#9ca3af; margin:0;">
                                Si el problema persiste, escríbenos a<br>
                                <a href="mailto:netlearnapp@gmail.com" style="color:#049FD9; font-weight:600; text-decoration:none;">netlearnapp@gmail.com</a>
                            </p>
                        </div>`,
                    confirmButtonText: 'Entendido',
                    confirmButtonColor: '#049FD9',
                });
            }
        }
    });
}

function resetPasswordLoggedIn() {
    const user = DB.data.user;
    const email = (user && user.email) ? user.email : (auth.currentUser ? auth.currentUser.email : null);

    if (!email) {
        showCustomAlert('Error', 'No se pudo obtener el correo del usuario.', 'error');
        return;
    }

    Swal.fire({
        title: '¿Restablecer contraseña?',
        text: `Enviaremos un enlace de recuperación a ${email}`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Enviar enlace',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#049FD9'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const sendReset = firebase.functions().httpsCallable('sendPasswordResetEmail');
                await sendReset({ email });
                showCustomAlert('¡Enlace enviado!', 'Revisa tu bandeja de entrada para continuar.', 'success');
            } catch (e) {
                showCustomAlert('Error', 'No se pudo enviar el correo. Intenta de nuevo más tarde.', 'error');
            }
        }
    });
}

// ─── Terms ────────────────────────────────────────────────────────────────────

function showTermsAndConditions(e) {
    if (e) e.preventDefault();
    Swal.fire({
        title: '',
        html: `
        <div style="text-align:left; font-family:'Nunito',sans-serif; max-height:65vh; overflow-y:auto; padding:0 4px;">

            <div style="text-align:center; margin-bottom:20px; padding-bottom:16px; border-bottom:2px solid #e5e7eb;">
                <img src="${new URL('assets/img/netlearn-sin-fondo.png', window.location.href).href}" alt="NetLearn" style="height:50px; margin-bottom:8px;">
                <h2 style="font-size:20px; font-weight:800; color:#1e3a8a; margin:0;">Términos y Condiciones</h2>
                <p style="font-size:12px; color:#9ca3af; margin:4px 0 0;">Última actualización: 22 de febrero de 2026</p>
            </div>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">1. Aceptación de los Términos</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Al acceder a NetLearn, crear una cuenta o utilizar cualquiera de nuestros servicios, aceptas estar legalmente vinculado por estos Términos y Condiciones. Si no estás de acuerdo, debes abstenerte de usar la plataforma.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">2. Descripción del Servicio</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">NetLearn es una plataforma educativa en línea especializada en tecnologías de redes y comunicaciones (Cisco CCNA, redes TCP/IP, seguridad de redes, entre otros). Ofrecemos lecciones interactivas, evaluaciones y seguimiento de progreso tanto en planes gratuitos como de pago.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">3. Elegibilidad y Registro</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Para usar NetLearn debes tener al menos 13 años de edad. Al registrarte, te comprometes a proporcionar información veraz, actualizada y completa. Eres responsable de mantener la confidencialidad de tus credenciales y de toda actividad realizada bajo tu cuenta.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">4. Planes y Suscripciones</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;"><strong>Plan Gratuito:</strong> Acceso limitado a módulos y lecciones seleccionadas sin costo alguno.<br><strong>Plan Pro:</strong> Acceso completo a todos los contenidos, lecciones avanzadas y funciones premium mediante suscripción de pago. Los pagos son procesados de forma segura a través de plataformas certificadas (Stripe). No se realizan reembolsos salvo en los casos expresamente previstos por la ley.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">5. Propiedad Intelectual</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Todo el contenido de NetLearn —incluyendo textos, gráficos, logotipos, íconos, imágenes, videos, audio y código fuente— es propiedad exclusiva de NetLearn o de sus licenciantes y está protegido por las leyes de propiedad intelectual aplicables. Queda prohibida su reproducción, distribución o uso comercial sin autorización expresa por escrito.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">6. Uso Aceptable</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Al usar la plataforma, te comprometes a no:</p>
                <ul style="font-size:13px; color:#4b5563; line-height:1.8; padding-left:18px; margin-top:4px;">
                    <li>Compartir, revender o distribuir el acceso a tu cuenta.</li>
                    <li>Copiar, descargar o extraer contenido protegido.</li>
                    <li>Intentar vulnerar la seguridad, los sistemas o los datos de la plataforma.</li>
                    <li>Usar la plataforma para actividades ilegales o que infrinjan derechos de terceros.</li>
                    <li>Publicar contenido ofensivo, engañoso o que viole derechos de autor.</li>
                </ul>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">7. Privacidad y Datos Personales</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Recopilamos y procesamos tus datos personales de conformidad con nuestra Política de Privacidad vigente. Los datos se utilizan exclusivamente para la prestación del servicio, mejora de la plataforma y comunicación relacionada con tu cuenta. No vendemos ni cedemos tus datos a terceros sin tu consentimiento, salvo los casos requeridos por ley.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">8. Limitación de Responsabilidad</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">NetLearn no garantiza que el servicio esté disponible de forma ininterrumpida, libre de errores o completamente seguro. En ningún caso seremos responsables por daños indirectos, incidentales, especiales o consecuentes derivados del uso o la imposibilidad de uso del servicio, incluyendo pérdida de datos o ganancias.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">9. Modificaciones al Servicio y Términos</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">NetLearn se reserva el derecho de modificar estos Términos y Condiciones en cualquier momento. Los cambios sustanciales serán notificados mediante correo electrónico o aviso visible en la plataforma. El uso continuado del servicio tras la notificación implica la aceptación de los cambios.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">10. Terminación de Cuenta</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">NetLearn puede suspender o cancelar tu acceso en caso de incumplimiento de estos términos, actividad fraudulenta o por decisión editorial, con o sin previo aviso. También puedes solicitar la eliminación de tu cuenta en cualquier momento contactando al soporte.</p>
            </section>

            <section style="margin-bottom:18px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">11. Ley Aplicable y Jurisdicción</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Estos Términos se rigen por las leyes de la República Dominicana. Cualquier disputa será sometida a los tribunales competentes de dicha jurisdicción, sin perjuicio de las normativas de protección al consumidor que pudieran aplicarse.</p>
            </section>

            <section style="margin-bottom:8px;">
                <h3 style="font-size:15px; font-weight:700; color:#049FD9; margin-bottom:6px;">12. Contacto</h3>
                <p style="font-size:13px; color:#4b5563; line-height:1.6;">Para consultas sobre estos Términos, escríbenos a: <a href="mailto:netlearnapp@gmail.com" style="color:#049FD9; text-decoration:none; font-weight:600;">netlearnapp@gmail.com</a></p>
            </section>

            <div style="text-align:center; margin-top:16px; padding-top:14px; border-top:1px solid #e5e7eb;">
                <p style="font-size:11px; color:#9ca3af;">© 2026 NetLearn. Todos los derechos reservados.</p>
            </div>
        </div>`,
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#049FD9',
        width: '600px',
        showClass: { popup: 'swal2-show' },
        customClass: { popup: 'terms-modal-popup' }
    });
}

// ─── Loading & Logout ─────────────────────────────────────────────────────────

function showVerifyEmailView() {
    const verifyView = document.getElementById('verify-email-view');
    const loadingView = document.getElementById('loading-view');
    if (loadingView) loadingView.style.display = 'none';

    // Mostrar el correo del usuario actual
    const emailEl = document.getElementById('verify-email-display');
    if (emailEl && auth.currentUser?.email) {
        emailEl.textContent = auth.currentUser.email;
    }

    if (verifyView) verifyView.style.display = 'flex';
}

/**
 * Recarga el token del usuario para ver si ya verificó el correo.
 * Si sí, continúa al dashboard. Si no, notifica que aún no.
 */
async function checkEmailVerified() {
    try {
        await auth.currentUser.reload();
        if (auth.currentUser.emailVerified) {
            // Ocultar verify-email-view ANTES de llamar startLoadingSequence
            const verifyView = document.getElementById('verify-email-view');
            if (verifyView) verifyView.style.display = 'none';
            startLoadingSequence();
        } else {
            showCustomAlert(
                'Correo no verificado',
                'Aún no hemos recibido tu verificación. Revisa tu bandeja de entrada (y spam).',
                'info'
            );
        }
    } catch (e) {
        showCustomAlert('Error', 'No se pudo verificar el estado. Inténtalo de nuevo.', 'error');
    }
}

function startLoadingSequence() {
    const loadingView = document.getElementById('loading-view');
    const dashboard = document.getElementById('app-dashboard');

    loadingView.style.display = 'flex';
    loadingView.classList.add('fade-in');

    // ── Safety timeout: si algo cuelga, resuelve el loading después de 7s ──────
    const safetyTimer = setTimeout(() => {
        console.warn('startLoadingSequence: safety timeout alcanzado, forzando resolución');
        loadingView.style.display = 'none';
        if (!checkPlacementStatus()) {
            dashboard.style.display = 'block';
            const h = document.getElementById('dashboard-header');
            if (h) h.style.display = 'flex';
        }
    }, 7000);

    setTimeout(async () => {
        try {
            // Esperar a que FirebaseDB termine de cargar datos desde Firestore.
            // Sin esto, updateStatsDisplay() corre en paralelo con _loadFromFirestore()
            // y pinta DEFAULT_DATA (0 puntos, sin lecciones) en lugar del progreso real.
            await DB.waitForDataLoaded();

            // ── Gate: verificación de correo ──────────────────────────────
            if (auth.currentUser && !auth.currentUser.emailVerified) {
                try { await auth.currentUser.reload(); } catch (_) { /* ignorar */ }

                if (!auth.currentUser.emailVerified) {
                    clearTimeout(safetyTimer);
                    showVerifyEmailView();
                    return;
                }
            }
            // ──────────────────────────────────────────────────────────────

            clearTimeout(safetyTimer);

            if (checkPlacementStatus()) {
                loadingView.style.display = 'none';
                loadingView.classList.remove('fade-in');
                return;
            }

            DB.updateStreak();
            updateStatsDisplay();
            renderLessonList();

            loadingView.classList.add('fade-out');
            setTimeout(() => {
                loadingView.style.display = 'none';
                loadingView.classList.remove('fade-in', 'fade-out');
                dashboard.style.display = 'block';
                dashboard.classList.add('fade-in');

                updateUserInterface();

                const dashboardHeader = document.getElementById('dashboard-header');
                if (dashboardHeader) dashboardHeader.style.display = 'flex';
            }, 300);

        } catch (err) {
            // Nunca dejar el loading colgado — siempre fallback al dashboard
            console.error('Error en startLoadingSequence:', err);
            clearTimeout(safetyTimer);
            loadingView.style.display = 'none';
            if (!checkPlacementStatus()) {
                dashboard.style.display = 'block';
                const h = document.getElementById('dashboard-header');
                if (h) h.style.display = 'flex';
            }
        }
    }, 500);
}

function logoutUser() {
    Swal.fire({
        title: '¿Cerrar sesión?',
        text: "Tu progreso está guardado. Podrás volver cuando quieras.",
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Sí, cerrar sesión',
        cancelButtonText: 'Cancelar',
        customClass: { popup: 'manage-pro-popup' }
    }).then((result) => {
        if (result.isConfirmed) {
            DB.logout().then(() => location.reload());
        }
    });
}

// ─── Global exposure ──────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
    window.loginWithGoogle = loginWithGoogle;
    window.forgotPassword = forgotPassword;
    window.showTermsAndConditions = showTermsAndConditions;
    window.showRegister = showRegister;
    window.showLogin = showLogin;
    window.toggleRegisterPw = toggleRegisterPw;
    window.logoutUser = logoutUser;
    window.resetPasswordLoggedIn = resetPasswordLoggedIn;
    window.resendVerificationEmail = resendVerificationEmail;
    window.checkEmailVerified = checkEmailVerified;
}
