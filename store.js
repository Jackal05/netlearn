/**
 * store.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Tienda de nodos, modal de upgrade a Pro, procesamiento de pagos,
 * gestión de suscripción y verificación de estado de pago post-redirección.
 * Depende de: firebase-service.js (DB), ui.js (updateStatsDisplay, renderLessonList),
 *             profile.js (updateProfileStats), app.js (showCustomAlert)
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── Node Store ───────────────────────────────────────────────────────────────

function showStoreModal() {
    const currentNodes = DB.data.stats.nodes || 0;

    Swal.fire({
        html: `
            <div class="store-modal-container">
                <button class="modal-close-btn" onclick="Swal.close()" aria-label="Cerrar">&times;</button>
                <div class="store-header">
                    <h2>Tienda de <span style="color: #00D4E8;">Nodos</span></h2>
                    <p>Adquiere nodos para desbloquear lecciones y personalizar tu experiencia.</p>
                </div>
                
                <div class="store-balance">
                    <svg class="store-balance-icon" viewBox="0 0 100 100" aria-hidden="true">
                        <polygon points="50,95 85,75 85,35 50,15 15,35 15,75" fill="#2D0060"></polygon>
                        <polygon points="50,90 85,70 85,30 50,10 15,30 15,70" fill="#00D4E8"></polygon>
                        <circle cx="50" cy="50" r="6" fill="#0D1B2A"></circle>
                        <circle cx="30" cy="40" r="4" fill="#0D1B2A"></circle>
                        <circle cx="70" cy="40" r="4" fill="#0D1B2A"></circle>
                        <circle cx="50" cy="75" r="4" fill="#0D1B2A"></circle>
                        <path d="M30 40 L50 50 L70 40 M50 50 L50 75" stroke="#0D1B2A" stroke-width="3" fill="none"></path>
                    </svg>
                    <div class="store-balance-text">Tu saldo actual:</div>
                    <div class="store-balance-amount">${currentNodes}</div>
                </div>

                <div class="store-grid">
                    <!-- Paquete Básico -->
                    <div class="store-item">
                        <svg class="store-item-icon" viewBox="0 0 100 100" aria-hidden="true">
                            <polygon points="50,90 85,70 85,30 50,10 15,30 15,70" fill="#00D4E8"></polygon>
                            <circle cx="50" cy="50" r="10" fill="#0D1B2A"></circle>
                        </svg>
                        <div class="store-item-title">Paquete Básico</div>
                        <div class="store-item-amount">250 Nodos</div>
                        <button class="store-item-btn" onclick="buyNodes(250, 0.99)">$0.99 USD</button>
                    </div>

                    <!-- Paquete Popular -->
                    <div class="store-item popular">
                        <svg class="store-item-icon" viewBox="0 0 100 100" aria-hidden="true">
                            <polygon points="50,90 85,70 85,30 50,10 15,30 15,70" fill="#00D4E8"></polygon>
                            <polygon points="50,80 75,65 75,35 50,20 25,35 25,65" fill="#2D0060"></polygon>
                            <circle cx="50" cy="50" r="15" fill="#00D4E8"></circle>
                        </svg>
                        <div class="store-item-title">Paquete Avanzado</div>
                        <div class="store-item-amount">800 Nodos</div>
                        <button class="store-item-btn" onclick="buyNodes(800, 2.99)">$2.99 USD</button>
                    </div>

                    <!-- Paquete Experto -->
                    <div class="store-item">
                        <svg class="store-item-icon" viewBox="0 0 100 100" aria-hidden="true">
                            <polygon points="50,90 85,70 85,30 50,10 15,30 15,70" fill="#00D4E8"></polygon>
                            <polygon points="50,85 80,68 80,32 50,15 20,32 20,68" fill="#2D0060"></polygon>
                            <polygon points="50,75 70,60 70,40 50,25 30,40 30,60" fill="#00D4E8"></polygon>
                            <circle cx="50" cy="50" r="10" fill="#0D1B2A"></circle>
                        </svg>
                        <div class="store-item-title">Paquete Experto</div>
                        <div class="store-item-amount">1,500 Nodos</div>
                        <button class="store-item-btn" onclick="buyNodes(1500, 4.99)">$4.99 USD</button>
                    </div>
                </div>

                <div class="store-header" style="margin-top: 30px;">
                    <h2>Bazar de <span style="color: #f59e0b;">Artículos</span></h2>
                    <p>Usa tus nodos para ventajas exclusivas.</p>
                </div>
                
                <div class="store-grid" style="margin-bottom: 20px;">
                    <!-- Congelador de Racha -->
                    <div class="store-item">
                        <div style="font-size: 40px; color: #3b82f6; text-shadow: 0 0 15px rgba(59, 130, 246, 0.4); margin-bottom: 10px;">
                            <i class="fas fa-snowflake"></i>
                        </div>
                        <div class="store-item-title">Congelador de Racha</div>
                        <div class="store-item-amount" style="font-size: 13px; font-weight: 500;">Protege tu racha si un día no puedes estudiar.</div>
                        <button class="store-item-btn" style="background: var(--surface-bg); border: 1px solid var(--input-border); color: var(--text-color);" onclick="buyStoreItem('streak_freeze', 200)">
                            <span style="color: #00D4E8; font-weight: 800; margin-right: 5px;">200</span> Nodos
                        </button>
                    </div>

                    <!-- Multiplicador de XP -->
                    <div class="store-item">
                        <div style="font-size: 40px; color: #f59e0b; text-shadow: 0 0 15px rgba(245, 158, 11, 0.4); margin-bottom: 10px;">
                            <i class="fas fa-bolt"></i>
                        </div>
                        <div class="store-item-title">Multiplicador XP (24h)</div>
                        <div class="store-item-amount" style="font-size: 13px; font-weight: 500;">Gana el doble de puntos de experiencia todo el día.</div>
                        <button class="store-item-btn" style="background: var(--surface-bg); border: 1px solid var(--input-border); color: var(--text-color);" onclick="buyStoreItem('xp_multiplier', 150)">
                            <span style="color: #00D4E8; font-weight: 800; margin-right: 5px;">150</span> Nodos
                        </button>
                    </div>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        width: '850px',
        background: 'var(--card-bg)',
        color: 'var(--text-color)',
        customClass: { popup: 'store-popup' }
    });
}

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
    }).then((result) => {
        if (result.isConfirmed) {
            const spend = DB.spendNodes(cost);
            if (spend.success) {
                if (itemType === 'streak_freeze') {
                    DB.addStreakFreeze(1);
                    showCustomAlert('¡Compra Exitosa!', `Has adquirido un <b>Congelador de Racha</b>.<br><span style="color:#00C8FF;">Nodos restantes: <b>${spend.remaining}</b></span>`, 'success');
                } else if (itemType === 'xp_multiplier') {
                    DB.activateXPMultiplier();
                    showCustomAlert('¡Multiplicador Activo!', `¡Has activado el <b>Multiplicador XP (24h)</b>!<br><span style="color:#00C8FF;">Nodos restantes: <b>${spend.remaining}</b></span>`, 'success');
                }

                // Forzar guardado inmediato para evitar que un reload/sync
                // posterior (ej. completeLesson → forceSave → updateStreak)
                // sobrescriba el descuento de nodos con datos previos.
                DB.forceSave();

                // Actualizar interfaz para reflejar los nuevos cambios
                updateStatsDisplay();
                if (typeof updateProfileStats === 'function') updateProfileStats();

            } else {
                showCustomAlert('Nodos insuficientes', `No tienes suficientes Nodos. Te faltan <b>${cost - spend.remaining} Nodos</b>.`, 'error');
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
                    <button class="btn-checkout-pay" onclick="processNodesPayment(${amount})" style="background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);">
                        <i class="fas fa-shield-check"></i> Pagar de forma segura
                    </button>
                    <button class="btn-checkout-cancel" onclick="showStoreModal()">Cancelar</button>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: { popup: 'checkout-popup' },
        width: '550px',
        padding: '0',
        background: 'transparent'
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
            <div class="premium-modal-container">
                <button class="modal-close-btn" onclick="Swal.close()" aria-label="Cerrar">&times;</button>
                <!-- Lado Izquierdo: Beneficios -->
                <div class="premium-features-section">
                    <div class="premium-header-left">
                        <div class="premium-crown-icon"><i class="fas fa-crown"></i></div>
                        <h2>NetLearn <span class="text-gradient">Pro</span></h2>
                        <p>Lleva tu aprendizaje al siguiente nivel con herramientas exclusivas diseñadas para acelerar tu progreso.</p>
                    </div>
                    
                    <div class="premium-benefits">
                        <div class="benefit-item">
                            <div class="benefit-icon"><i class="fas fa-infinity"></i></div>
                            <div class="benefit-text">
                                <h4>Vidas Ilimitadas</h4>
                                <p>Aprende sin pausas ni interrupciones. Equivócate y sigue practicando.</p>
                            </div>
                        </div>
                        <div class="benefit-item">
                            <div class="benefit-icon"><i class="fas fa-unlock-alt"></i></div>
                            <div class="benefit-text">
                                <h4>Acceso Total</h4>
                                <p>Desbloquea el módulo de Redes Avanzadas y contenido exclusivo.</p>
                            </div>
                        </div>
                        <div class="benefit-item">
                            <div class="benefit-icon"><i class="fas fa-certificate"></i></div>
                            <div class="benefit-text">
                                <h4>Certificado Oficial</h4>
                                <p>Obtén un diploma verificable al finalizar tu ruta de aprendizaje.</p>
                            </div>
                        </div>
                        <div class="benefit-item">
                            <div class="benefit-icon"><i class="fas fa-snowflake"></i></div>
                            <div class="benefit-text">
                                <h4>Protector de Racha</h4>
                                <p>Congela tu racha hasta 2 veces por mes para esos días ocupados.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Lado Derecho: Precios -->
                <div class="premium-pricing-section">
                    <div class="pricing-header">
                        <h3>Elige tu plan</h3>
                        <p>Cancela en cualquier momento</p>
                    </div>

                    <div class="pricing-options">
                        <label class="pricing-card recommended">
                            <input type="radio" name="billing" value="annual" checked>
                            <div class="pricing-card-content">
                                <div class="discount-badge">AHORRA 33%</div>
                                <div class="pricing-info">
                                    <span class="plan-name">Anual</span>
                                    <div class="plan-price-box">
                                        <span class="plan-price">$3.33</span>
                                        <span class="plan-period">/mes</span>
                                    </div>
                                </div>
                                <div class="plan-total">Facturado $39.99 anualmente</div>
                            </div>
                        </label>

                        <label class="pricing-card">
                            <input type="radio" name="billing" value="monthly">
                            <div class="pricing-card-content">
                                <div class="pricing-info">
                                    <span class="plan-name">Mensual</span>
                                    <div class="plan-price-box">
                                        <span class="plan-price">$4.99</span>
                                        <span class="plan-period">/mes</span>
                                    </div>
                                </div>
                                <div class="plan-total">Facturado mensualmente</div>
                            </div>
                        </label>
                    </div>

                    <div class="pricing-footer">
                        <button class="btn-premium-cta" onclick="activatePro()">
                            <span>Continuar</span>
                            <i class="fas fa-arrow-right"></i>
                        </button>
                        <p class="premium-guarantee"><i class="fas fa-shield-alt"></i> Pago 100% seguro y encriptado</p>
                    </div>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: { popup: 'premium-popup' },
        width: '980px',
        padding: '0',
        background: 'transparent'
    });
}

function activatePro() {
    const selectedPlan = document.querySelector('input[name="billing"]:checked')?.value || 'annual';
    const planName = selectedPlan === 'annual' ? 'Pro Anual' : 'Pro Mensual';
    const planPrice = selectedPlan === 'annual' ? '$39.99' : '$4.99';
    const planPeriod = selectedPlan === 'annual' ? 'por año' : 'por mes';

    Swal.fire({
        html: `
            <div class="checkout-modal">
                <button class="modal-close-btn" onclick="Swal.close()" aria-label="Cerrar">&times;</button>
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
                    <button class="btn-checkout-pay" onclick="processPayment()">
                        <i class="fas fa-shield-check"></i> Pagar de forma segura
                    </button>
                    <button class="btn-checkout-cancel" onclick="Swal.close()">Cancelar</button>
                </div>
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: false,
        customClass: { popup: 'checkout-popup' },
        width: '550px',
        padding: '0',
        background: 'transparent',
        didOpen: () => {
            const radios = document.querySelectorAll('input[name="payment"]');
            const promoContainer = document.getElementById('promo-container');
            const payBtn = document.querySelector('.btn-checkout-pay');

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
                DB.data.user.plan = 'pro';
                DB.data.user.proSince = Date.now();
                DB.save();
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

                DB.data.user.plan = 'free';
                DB.data.user.proSince = null;
                DB.data.user.proExpiresAt = null;
                DB.data.user.productId = null;
                DB.data.user.paymentProvider = null;
                DB.data.user.paypalSubscriptionId = null;
                DB.save();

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

    if (paymentStatus === 'success') {
        window.history.replaceState({}, document.title, window.location.pathname);

        async function waitForPlanActivation(timeoutMs = 20000) {
            const interval = 2000;
            const start = Date.now();
            while (Date.now() - start < timeoutMs) {
                await new Promise(r => setTimeout(r, interval));
                try { await DB._loadFromFirestore(); } catch (_) { /* ignorar errores de red durante polling */ }
                if (DB.isPro()) return true;
            }
            return DB.isPro();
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
                    Swal.fire({
                        html: `
                            <div style="text-align: center; padding: 10px 0;">
                                <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 25px rgba(16, 185, 129, 0.4);">
                                    <i class="fas fa-${activated ? 'crown' : 'check'}" style="font-size: 40px; color: white;"></i>
                                </div>
                                <h2 style="font-size: 28px; font-weight: 900; color: #1e293b; margin: 0 0 12px; letter-spacing: -0.5px;">${activated ? '¡Bienvenido a Pro!' : '¡Pago recibido!'}</h2>
                                <p style="font-size: 16px; color: #64748b; margin: 0 0 24px; line-height: 1.6;">${activated ? 'Tu plan Pro ya está activo. ¡Disfruta el acceso ilimitado!' : 'Tu pago fue procesado. Si los cambios no se reflejan en unos minutos, recarga la página.'}</p>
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
    window.buyNodes = buyNodes;
    window.processNodesPayment = processNodesPayment;
    window.showUpgradeModal = showUpgradeModal;
    window.activatePro = activatePro;
    window.processPayment = processPayment;
    window.showManageProModal = showManageProModal;
    window.confirmCancelSubscription = confirmCancelSubscription;
}
