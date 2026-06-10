/**
 * store.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Tienda de nodos, modal de upgrade a Pro, procesamiento de pagos,
 * gestión de suscripción y verificación de estado de pago post-redirección.
 * Depende de: firebase-service.js (DB), ui.js (updateStatsDisplay, renderLessonList),
 *             profile.js (updateProfileStats), app.js (showCustomAlert)
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── Store View ───────────────────────────────────────────────────────────────

function showStoreView() {
    ['lesson-list-view', 'profile-view'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
    const header = document.getElementById('dashboard-header');
    if (header) header.style.display = 'none';

    // Mostrar/ocultar sección Pro según plan del usuario
    const proSection = document.getElementById('store-pro-section');
    if (proSection) proSection.style.display = DB.isPro() ? 'none' : 'block';

    updateStoreBalance();
    document.getElementById('store-view').style.display = 'block';
}

function hideStoreView() {
    document.getElementById('store-view').style.display = 'none';
    document.getElementById('lesson-list-view').style.display = 'block';
    const header = document.getElementById('dashboard-header');
    if (header) header.style.display = 'flex';
}

function updateStoreBalance() {
    const el = document.getElementById('store-balance-display');
    if (el) el.textContent = DB.data.stats.nodes ?? 0;
}

// Alias para compatibilidad con el botón del header
function showStoreModal() { showStoreView(); }

function buyStoreItem(itemType, cost) {
    Swal.fire({
        title: 'Confirmar compra',
        text: `¿Quieres adquirir este artículo por ${cost} Nodos?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, comprar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#3b82f6',
        cancelButtonColor: '#64748b',
        customClass: { popup: 'swal-themed' }
    }).then(async (result) => {
        if (result.isConfirmed) {
            // ── Economía server-authoritative (H-1) ──────────────────────
            // La CF purchaseStoreItem valida saldo, descuenta nodos y
            // aplica el efecto (freeze/multiplier) de forma atómica.
            // purchaseStoreItemOnServer() recarga desde Firestore al éxito.
            const purchaseResult = await DB.purchaseStoreItemOnServer(itemType);
            if (purchaseResult.success) {
                let msg = '';
                if (itemType === 'streak_freeze') {
                    msg = `Has adquirido un <b>Congelador de Racha</b>.<br><span style="color:#00C8FF;">Nodos restantes: <b>${purchaseResult.remaining}</b></span>`;
                } else if (itemType === 'xp_multiplier') {
                    msg = `¡Has activado el <b>Multiplicador XP (24h)</b>!<br><span style="color:#00C8FF;">Nodos restantes: <b>${purchaseResult.remaining}</b></span>`;
                } else {
                    msg = `Compra exitosa.<br><span style="color:#00C8FF;">Nodos restantes: <b>${purchaseResult.remaining}</b></span>`;
                }
                showCustomAlert('¡Compra Exitosa!', msg, 'success');

                // Actualizar interfaz para reflejar los nuevos cambios
                updateStatsDisplay();
                updateStoreBalance();
                if (typeof updateProfileStats === 'function') updateProfileStats();
            } else {
                const errorMsg = purchaseResult.error || 'No se pudo completar la compra.';
                if (errorMsg.includes('insuficientes') || errorMsg.includes('Necesitas')) {
                    showCustomAlert('Nodos insuficientes', errorMsg, 'error');
                } else {
                    showCustomAlert('Error', errorMsg, 'error');
                }
            }
        }
    });
}

function buyNodes(amount, price) {
    Swal.fire({
        html: `
            <div class="checkout-modal">
                <div class="checkout-header">
                    <div class="checkout-icon" style="background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);"><i class="fas fa-gem"></i></div>
                    <h2>Comprar Nodos</h2>
                    <p>Estás a un paso de adquirir ${amount} Nodos</p>
                </div>

                <div class="checkout-summary">
                    <div class="summary-row">
                        <span class="summary-label">Paquete seleccionado</span>
                        <span class="summary-value">${amount} Nodos</span>
                    </div>
                    <div class="summary-row total-row">
                        <span class="summary-label">Total a pagar</span>
                        <span class="summary-value highlight">$${price} <small>USD</small></span>
                    </div>
                </div>

                <div class="checkout-methods">
                    <p class="methods-title">Selecciona tu método de pago</p>
                    <label class="payment-method">
                        <input type="radio" name="payment-nodes" value="paypal" checked>
                        <div class="method-content">
                            <div class="method-info">
                                <i class="fab fa-paypal method-icon" style="color: #00457C;"></i>
                                <span>PayPal</span>
                            </div>
                        </div>
                    </label>
                </div>

                <div class="checkout-footer">
                    <button class="btn-checkout-pay" style="background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);">
                        <i class="fas fa-shield-check"></i> Pagar de forma segura
                    </button>
                    <button class="btn-checkout-cancel">Cancelar</button>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: { popup: 'checkout-popup' },
        width: '550px',
        padding: '0',
        background: 'transparent',
        // Bind vía JS: el CSP sin 'unsafe-inline' bloquea los onclick inline
        didOpen: (popup) => {
            popup.querySelector('.btn-checkout-pay')?.addEventListener('click', () => processNodesPayment(amount));
            popup.querySelector('.btn-checkout-cancel')?.addEventListener('click', () => Swal.close());
        }
    });
}

async function processNodesPayment(amount) {
    // BUG FIX: usar optional chaining para evitar crash si por alguna razón
    // ningún radio está seleccionado (el modal fue manipulado o cerrado parcialmente).
    const paymentMethod = document.querySelector('input[name="payment-nodes"]:checked')?.value || 'paypal';

    let productId;
    if (amount === 250) productId = 'nodes_250';
    else if (amount === 800) productId = 'nodes_800';
    else if (amount === 1500) productId = 'nodes_1500';
    else { showCustomAlert('Error', 'Paquete de nodos no válido.', 'error'); return; }

    Swal.fire({
        title: 'Redirigiendo...',
        html: 'Preparando pasarela de pago segura...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const createCheckoutSession = firebase.functions().httpsCallable('createCheckoutSession');
        const result = await createCheckoutSession({
            productId,
            provider: paymentMethod === 'card' ? 'stripe' : 'paypal'
        });

        if (result.data && result.data.url) {
            window.location.href = result.data.url;
        } else {
            throw new Error('No se recibió URL de pago');
        }
    } catch (error) {
        console.error('Error al crear sesión de pago de nodos:', error);
        showCustomAlert('Error', 'No se pudo iniciar la sesión de pago. Inténtalo de nuevo.', 'error');
    }
}

// ─── Pro Plan ─────────────────────────────────────────────────────────────────

function showUpgradeModal() {
    Swal.fire({
        html: `
        <div class="pm-wrap">
            <!-- ── Columna izquierda: hero + beneficios ── -->
            <div class="pm-left">
                <div class="pm-left-glow"></div>
                <div class="pm-crown"><i class="fas fa-crown"></i></div>
                <h2 class="pm-title">NetLearn <span>Pro</span></h2>
                <p class="pm-subtitle">Desbloquea tu potencial completo.<br>Sin límites, sin esperas.</p>

                <ul class="pm-benefits">
                    <li>
                        <span class="pm-ben-icon" style="--c:#818cf8;--bg:rgba(129,140,248,0.15)"><i class="fas fa-infinity"></i></span>
                        <span class="pm-ben-text"><strong>Vidas ilimitadas</strong> — aprende sin pausas</span>
                    </li>
                    <li>
                        <span class="pm-ben-icon" style="--c:#34d399;--bg:rgba(52,211,153,0.15)"><i class="fas fa-unlock-alt"></i></span>
                        <span class="pm-ben-text"><strong>Acceso total</strong> — módulos y contenido exclusivo</span>
                    </li>
                    <li>
                        <span class="pm-ben-icon" style="--c:#f59e0b;--bg:rgba(245,158,11,0.15)"><i class="fas fa-certificate"></i></span>
                        <span class="pm-ben-text"><strong>Certificado oficial</strong> — diploma verificable</span>
                    </li>
                    <li>
                        <span class="pm-ben-icon" style="--c:#60a5fa;--bg:rgba(96,165,250,0.15)"><i class="fas fa-snowflake"></i></span>
                        <span class="pm-ben-text"><strong>Protector de racha</strong> — congela días ocupados</span>
                    </li>
                </ul>
            </div>

            <!-- ── Columna derecha: precios ── -->
            <div class="pm-right">
                <button class="pm-close" aria-label="Cerrar"><i class="fas fa-times"></i></button>

                <p class="pm-right-label">Elige tu plan</p>
                <p class="pm-right-sub">Cancela cuando quieras</p>

                <div class="pm-plans">
                    <label class="pm-plan pm-plan--featured" id="pm-plan-annual">
                        <input type="radio" name="billing" value="annual" checked>
                        <div class="pm-plan-badge">AHORRA 33%</div>
                        <div class="pm-plan-top">
                            <span class="pm-plan-name">Anual</span>
                            <div class="pm-plan-price"><span>$3.33</span><small>/mes</small></div>
                        </div>
                        <div class="pm-plan-total">Facturado $39.99 al año</div>
                        <div class="pm-plan-radio"><i class="fas fa-check"></i></div>
                    </label>

                    <label class="pm-plan" id="pm-plan-monthly">
                        <input type="radio" name="billing" value="monthly">
                        <div class="pm-plan-top">
                            <span class="pm-plan-name">Mensual</span>
                            <div class="pm-plan-price"><span>$4.99</span><small>/mes</small></div>
                        </div>
                        <div class="pm-plan-total">Facturado cada mes</div>
                        <div class="pm-plan-radio"><i class="fas fa-check"></i></div>
                    </label>
                </div>

                <button class="pm-cta">
                    <i class="fas fa-crown"></i>
                    Continuar con Pro
                    <i class="fas fa-arrow-right"></i>
                </button>

                <p class="pm-secure"><i class="fas fa-lock"></i> Pago seguro · Stripe &amp; PayPal</p>
            </div>
        </div>`,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: { popup: 'pm-popup' },
        width: '860px',
        padding: '0',
        background: 'transparent',
        // Bind vía JS: el CSP sin 'unsafe-inline' bloquea los onclick/onchange inline
        didOpen: (popup) => {
            popup.querySelector('.pm-close')?.addEventListener('click', () => Swal.close());
            popup.querySelector('.pm-cta')?.addEventListener('click', () => activateProFromModal());
            popup.querySelectorAll('input[name="billing"]').forEach(radio => {
                radio.addEventListener('change', (e) => pmSelectPlan(e.target.value));
            });
        }
    });
}

function activateProFromModal() {
    const plan = document.querySelector('input[name="billing"]:checked')?.value || 'annual';
    activateProWithPlan(plan);
}

function pmSelectPlan(plan) {
    const annual  = document.getElementById('pm-plan-annual');
    const monthly = document.getElementById('pm-plan-monthly');
    if (!annual || !monthly) return;
    annual.classList.toggle('pm-plan--featured', plan === 'annual');
    monthly.classList.toggle('pm-plan--featured', plan === 'monthly');
}

function activateProWithPlan(selectedPlan) {
    const planName   = selectedPlan === 'annual' ? 'Pro Anual' : 'Pro Mensual';
    const planPrice  = selectedPlan === 'annual' ? '$39.99' : '$4.99';
    const planPeriod = selectedPlan === 'annual' ? 'por año' : 'por mes';

    Swal.fire({
        html: `
            <div class="checkout-modal">
                <button class="modal-close-btn" aria-label="Cerrar">&times;</button>
                <div class="checkout-header">
                    <div class="checkout-icon"><i class="fas fa-lock"></i></div>
                    <h2>Pago Seguro</h2>
                    <p>Estás a un paso de desbloquear NetLearn Pro</p>
                </div>

                <div class="checkout-summary">
                    <div class="summary-row">
                        <span class="summary-label">Plan seleccionado</span>
                        <span class="summary-value">${planName}</span>
                    </div>
                    <div class="summary-row total-row">
                        <span class="summary-label">Total a pagar</span>
                        <span class="summary-value highlight">${planPrice} <small>${planPeriod}</small></span>
                    </div>
                </div>

                <div class="checkout-methods">
                    <p class="methods-title">Selecciona tu método de pago</p>
                    <label class="payment-method">
                        <input type="radio" name="payment" value="paypal" checked>
                        <div class="method-content">
                            <div class="method-info">
                                <i class="fab fa-paypal method-icon" style="color: #00457C;"></i>
                                <span>PayPal</span>
                            </div>
                        </div>
                    </label>
                    <label class="payment-method">
                        <input type="radio" name="payment" value="promo">
                        <div class="method-content">
                            <div class="method-info">
                                <i class="fas fa-ticket-alt method-icon" style="color: #f59e0b;"></i>
                                <span>Tengo un código promocional</span>
                            </div>
                        </div>
                    </label>
                </div>

                <div id="promo-container" class="promo-container" style="display: none;">
                    <input id="promo-input" class="promo-input" placeholder="Ingresa tu código promocional">
                </div>

                <div class="checkout-footer">
                    <button class="btn-checkout-pay">
                        <i class="fas fa-shield-check"></i> Pagar de forma segura
                    </button>
                    <button class="btn-checkout-cancel">Cancelar</button>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: { popup: 'checkout-popup' },
        width: '550px',
        padding: '0',
        background: 'transparent',
        didOpen: (popup) => {
            const radios = popup.querySelectorAll('input[name="payment"]');
            const promoContainer = popup.querySelector('#promo-container');
            const payBtn = popup.querySelector('.btn-checkout-pay');

            radios.forEach(radio => {
                radio.addEventListener('change', (e) => {
                    if (e.target.value === 'promo') {
                        promoContainer.style.display = 'block';
                        payBtn.innerHTML = '<i class="fas fa-check-circle"></i> Canjear código';
                    } else {
                        promoContainer.style.display = 'none';
                        payBtn.innerHTML = '<i class="fas fa-shield-check"></i> Pagar de forma segura';
                    }
                });
            });

            // Bind vía JS: el CSP sin 'unsafe-inline' bloquea los onclick inline
            payBtn?.addEventListener('click', () => processPayment());
            popup.querySelector('.btn-checkout-cancel')?.addEventListener('click', () => Swal.close());
            popup.querySelector('.modal-close-btn')?.addEventListener('click', () => Swal.close());
        }
    });
}

async function processPayment() {
    // BUG FIX: optional chaining para evitar TypeError si no hay radio seleccionado.
    const paymentMethod = document.querySelector('input[name="payment"]:checked')?.value || 'paypal';
    const selectedPlan = document.querySelector('input[name="billing"]:checked')?.value || 'annual';
    const productId = selectedPlan === 'annual' ? 'pro_annual' : 'pro_monthly';

    if (paymentMethod === 'promo') {
        const code = document.getElementById('promo-input').value.trim().toUpperCase();
        if (!code) { Swal.showValidationMessage('Por favor ingresa un código'); return; }

        Swal.showLoading();
        try {
            const redeemCF = firebase.functions().httpsCallable('redeemPromoCode');
            const result = await redeemCF({ code });

            if (result.data?.success) {
                await DB._loadFromFirestore();
                updateStatsDisplay();
                updateProfileStats();
                renderLessonList();
                Swal.fire({
                    html: `
                        <div style="text-align: center; padding: 10px 0;">
                            <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 25px rgba(245, 158, 11, 0.4); animation: floatCrown 3s ease-in-out infinite;">
                                <i class="fas fa-crown" style="font-size: 40px; color: white;"></i>
                            </div>
                            <h2 style="font-size: 28px; font-weight: 900; color: #1e293b; margin: 0 0 12px; letter-spacing: -0.5px;">¡Bienvenido a Pro!</h2>
                            <p style="font-size: 16px; color: #64748b; margin: 0 0 24px; line-height: 1.6;">Has desbloqueado acceso ilimitado a todos los módulos y funciones premium.</p>
                            <div style="background: #f8fafc; border-radius: 16px; padding: 16px; display: inline-block; border: 1px solid #e2e8f0;">
                                <span style="font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 1px;">Estado de cuenta:</span>
                                <span style="display: inline-block; margin-left: 8px; background: #dcfce7; color: #15803d; padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: 800;">ACTIVA</span>
                            </div>
                        </div>
                    `,
                    showConfirmButton: true,
                    confirmButtonText: '¡Empezar a aprender!',
                    confirmButtonColor: '#f59e0b',
                    customClass: { popup: 'premium-success-popup', confirmButton: 'btn-premium-success' },
                    width: '450px',
                    padding: '30px'
                });
            }
        } catch (cfErr) {
            const msg = cfErr.code === 'functions/not-found'
                ? 'El código ingresado no es válido.'
                : 'No se pudo procesar el código. Inténtalo de nuevo.';
            showCustomAlert('Error', msg, 'error');
        }
    } else {
        // Redirección a Stripe/PayPal
        Swal.fire({
            title: 'Redirigiendo...',
            html: 'Preparando pasarela de pago segura...',
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        try {
            const createCheckoutSession = firebase.functions().httpsCallable('createCheckoutSession');
            const result = await createCheckoutSession({
                productId,
                provider: paymentMethod === 'card' ? 'stripe' : 'paypal'
            });

            if (result.data && result.data.url) {
                window.location.href = result.data.url;
            } else {
                throw new Error('No se recibió URL de pago');
            }
        } catch (error) {
            console.error('Error al crear sesión de pago:', error);
            showCustomAlert('Error', 'No se pudo iniciar la sesión de pago. Inténtalo de nuevo.', 'error');
        }
    }
}

// ─── Manage Pro ───────────────────────────────────────────────────────────────

function showManageProModal() {
    const u = DB.data.user;

    const planName = u.productId === 'pro_monthly' ? 'Pro Mensual' : 'Pro Anual';
    const sinceStr = u.proSince ? new Date(u.proSince).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
    const expiresStr = u.proExpiresAt ? new Date(u.proExpiresAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
    const providerLabel = u.paymentProvider === 'paypal' ? 'PayPal'
        : u.paymentProvider === 'stripe' ? 'Tarjeta (Stripe)'
            : '—';

    Swal.fire({
        html: `
            <div style="text-align: center; padding: 10px 0;">
                <div style="width: 70px; height: 70px; background: rgba(16, 185, 129, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; border: 2px solid rgba(16, 185, 129, 0.2);">
                    <i class="fas fa-check-circle" style="font-size: 32px; color: #10b981;"></i>
                </div>
                <h2 style="font-size: 26px; font-weight: 900; color: var(--heading-color); margin: 0 0 12px; letter-spacing: -0.5px;">Suscripción Activa</h2>
                <p style="font-size: 15px; color: var(--text-muted); margin: 0 0 24px; line-height: 1.6;">Actualmente disfrutas de todos los beneficios de NetLearn Pro.</p>
                
                <div style="background: var(--input-bg); border-radius: 16px; padding: 20px; text-align: left; border: 1px solid var(--input-border); margin-bottom: 24px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Plan actual</span>
                        <span style="color: var(--heading-color); font-weight: 800; font-size: 14px;">${planName}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Activo desde</span>
                        <span style="color: var(--heading-color); font-weight: 800; font-size: 14px;">${sinceStr}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Expira el</span>
                        <span style="color: var(--heading-color); font-weight: 800; font-size: 14px;">${expiresStr}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Pago realizado con</span>
                        <span style="color: var(--heading-color); font-weight: 800; font-size: 14px;">${providerLabel}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <span style="color: var(--text-muted); font-weight: 600; font-size: 14px;">Estado</span>
                        <span style="color: #10b981; font-weight: 800; font-size: 14px;">Activo</span>
                    </div>
                </div>
            </div>
        `,
        showCancelButton: true,
        showConfirmButton: true,
        confirmButtonText: 'Cerrar',
        cancelButtonText: 'Cancelar suscripción',
        confirmButtonColor: '#049FD9',
        cancelButtonColor: 'transparent',
        customClass: { popup: 'manage-pro-popup', cancelButton: 'btn-cancel-sub' },
        width: '450px',
        padding: '30px'
    }).then((result) => {
        if (result.dismiss === Swal.DismissReason.cancel) {
            confirmCancelSubscription();
        }
    });
}

function confirmCancelSubscription() {
    Swal.fire({
        title: '¿Estás seguro?',
        html: `
            <p style="color: var(--text-muted); margin-bottom: 16px;">Si cancelas tu suscripción, perderás acceso a:</p>
            <ul style="text-align: left; color: var(--text-color); font-weight: 500; margin-bottom: 20px; padding-left: 20px;">
                <li style="margin-bottom: 8px;">Vidas ilimitadas</li>
                <li style="margin-bottom: 8px;">Módulos avanzados</li>
                <li style="margin-bottom: 8px;">Certificados de finalización</li>
            </ul>
            <p style="color: #ef4444; font-weight: 700; font-size: 14px;">Esta acción no se puede deshacer.</p>
        `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Sí, cancelar suscripción',
        cancelButtonText: 'Mantener mi plan',
        reverseButtons: true
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const cancelCF = firebase.functions().httpsCallable('cancelSubscription');
                await cancelCF();

                // Recargar datos desde Firestore para obtener el estado
                // actualizado por la CF. Evita escribir campos protegidos
                // (plan, proSince, etc.) directamente desde el cliente.
                await DB._loadFromFirestore();

                updateStatsDisplay();
                updateProfileStats();
                renderLessonList();
                showCustomAlert('Suscripción Cancelada', 'Tu plan ha vuelto a la versión gratuita. Esperamos verte de nuevo pronto en NetLearn Pro.', 'info');
            } catch (cfErr) {
                showCustomAlert('Error', 'No se pudo procesar la cancelación. Inténtalo de nuevo.', 'error');
            }
        }
    });
}

// ─── Payment Status (post-redirect) ──────────────────────────────────────────

function checkPaymentStatus() {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');
    // 'subscription' (Pro) o 'nodes' (paquetes). Las CFs incluyen &type= en las
    // URLs de retorno; default a subscription por compatibilidad con enlaces viejos.
    const paymentType = urlParams.get('type') === 'nodes' ? 'nodes' : 'subscription';

    if (paymentStatus === 'success') {
        window.history.replaceState({}, document.title, window.location.pathname);

        async function waitForPlanActivation(timeoutMs = 20000) {
            const interval = 2000;
            const start = Date.now();
            const initialNodes = DB.data?.stats?.nodes ?? 0;
            while (Date.now() - start < timeoutMs) {
                await new Promise(r => setTimeout(r, interval));
                try { await DB._loadFromFirestore(); } catch (_) { /* ignorar errores de red durante polling */ }
                if (paymentType === 'nodes') {
                    // El webhook acredita los nodos: detectar el cambio de saldo.
                    if ((DB.data?.stats?.nodes ?? 0) !== initialNodes) return true;
                } else if (DB.isPro()) {
                    return true;
                }
            }
            return paymentType === 'nodes' ? false : DB.isPro();
        }

        Swal.fire({
            html: `
                <div style="text-align: center; padding: 10px 0;">
                    <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 25px rgba(16, 185, 129, 0.4);">
                        <i class="fas fa-check" style="font-size: 40px; color: white;"></i>
                    </div>
                    <h2 style="font-size: 28px; font-weight: 900; color: #1e293b; margin: 0 0 12px; letter-spacing: -0.5px;">¡Pago Exitoso!</h2>
                    <p style="font-size: 16px; color: #64748b; margin: 0 0 24px; line-height: 1.6;">Tu transacción se ha completado correctamente. Activando tu plan…</p>
                </div>
            `,
            allowOutsideClick: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
                waitForPlanActivation().then(activated => {
                    let icon, title, message;
                    if (paymentType === 'nodes') {
                        icon = activated ? 'gem' : 'check';
                        title = activated ? '¡Nodos acreditados!' : '¡Pago recibido!';
                        message = activated
                            ? `Tu compra se acreditó correctamente. Saldo actual: <b>${DB.data?.stats?.nodes ?? 0} Nodos</b>.`
                            : 'Tu pago fue procesado. Los nodos se acreditarán en unos minutos; si no aparecen, recarga la página.';
                    } else {
                        icon = activated ? 'crown' : 'check';
                        title = activated ? '¡Bienvenido a Pro!' : '¡Pago recibido!';
                        message = activated
                            ? 'Tu plan Pro ya está activo. ¡Disfruta el acceso ilimitado!'
                            : 'Tu pago fue procesado. Si los cambios no se reflejan en unos minutos, recarga la página.';
                    }
                    Swal.fire({
                        html: `
                            <div style="text-align: center; padding: 10px 0;">
                                <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 25px rgba(16, 185, 129, 0.4);">
                                    <i class="fas fa-${icon}" style="font-size: 40px; color: white;"></i>
                                </div>
                                <h2 style="font-size: 28px; font-weight: 900; color: #1e293b; margin: 0 0 12px; letter-spacing: -0.5px;">${title}</h2>
                                <p style="font-size: 16px; color: #64748b; margin: 0 0 24px; line-height: 1.6;">${message}</p>
                            </div>
                        `,
                        showConfirmButton: true,
                        confirmButtonText: activated ? '¡Empezar a aprender!' : 'Continuar',
                        confirmButtonColor: '#10b981',
                        customClass: { popup: 'premium-success-popup', confirmButton: 'btn-premium-success' },
                        width: '450px',
                        padding: '30px'
                    }).then(() => {
                        updateStatsDisplay();
                        updateStoreBalance();
                        updateProfileStats();
                        renderLessonList();
                    });
                });
            },
            width: '450px',
            padding: '30px'
        });

    } else if (paymentStatus === 'cancel') {
        window.history.replaceState({}, document.title, window.location.pathname);
        showCustomAlert('Pago Cancelado', 'Has cancelado el proceso de pago.', 'info');
    }
}

// ─── Global exposure ──────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
    window.showStoreModal = showStoreModal;
    window.showStoreView = showStoreView;
    window.hideStoreView = hideStoreView;
    window.updateStoreBalance = updateStoreBalance;
    window.buyNodes = buyNodes;
    window.processNodesPayment = processNodesPayment;
    window.showUpgradeModal      = showUpgradeModal;
    window.pmSelectPlan          = pmSelectPlan;
    window.activateProFromModal  = activateProFromModal;
    window.activateProWithPlan   = activateProWithPlan;
    window.processPayment = processPayment;
    window.showManageProModal = showManageProModal;
    window.confirmCancelSubscription = confirmCancelSubscription;
}
