/**
 * store.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Tienda de nodos: artículos (gastar nodos), compra de paquetes de nodos con
 * dinero real (Stripe/PayPal) y verificación de estado de pago post-redirección.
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

// ─── Payment Status (post-redirect) ──────────────────────────────────────────

function checkPaymentStatus() {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');

    if (paymentStatus === 'success') {
        window.history.replaceState({}, document.title, window.location.pathname);

        // Espera a que el webhook acredite los nodos comprados (cambio de saldo).
        async function waitForNodesCredited(timeoutMs = 20000) {
            const interval = 2000;
            const start = Date.now();
            const initialNodes = DB.data?.stats?.nodes ?? 0;
            while (Date.now() - start < timeoutMs) {
                await new Promise(r => setTimeout(r, interval));
                try { await DB._loadFromFirestore(); } catch (_) { /* ignorar errores de red durante polling */ }
                if ((DB.data?.stats?.nodes ?? 0) !== initialNodes) return true;
            }
            return false;
        }

        Swal.fire({
            html: `
                <div style="text-align: center; padding: 10px 0;">
                    <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 10px 25px rgba(16, 185, 129, 0.4);">
                        <i class="fas fa-check" style="font-size: 40px; color: white;"></i>
                    </div>
                    <h2 style="font-size: 28px; font-weight: 900; color: #1e293b; margin: 0 0 12px; letter-spacing: -0.5px;">¡Pago Exitoso!</h2>
                    <p style="font-size: 16px; color: #64748b; margin: 0 0 24px; line-height: 1.6;">Tu transacción se ha completado correctamente. Acreditando tus nodos…</p>
                </div>
            `,
            allowOutsideClick: false,
            showConfirmButton: false,
            didOpen: () => {
                Swal.showLoading();
                waitForNodesCredited().then(credited => {
                    const icon = credited ? 'gem' : 'check';
                    const title = credited ? '¡Nodos acreditados!' : '¡Pago recibido!';
                    const message = credited
                        ? `Tu compra se acreditó correctamente. Saldo actual: <b>${DB.data?.stats?.nodes ?? 0} Nodos</b>.`
                        : 'Tu pago fue procesado. Los nodos se acreditarán en unos minutos; si no aparecen, recarga la página.';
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
}
