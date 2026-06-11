/**
 * firebase-service.js — FirebaseDB
 * ─────────────────────────────────────────────────────────────────────────────
 * Reemplaza LocalDB (localStorage) usando Firebase Auth + Firestore.
 *
 * DISEÑO:
 *  • Mantiene una copia en memoria (this.data) con el mismo esquema de LocalDB.
 *  • Carga datos desde Firestore al autenticarse.
 *  • Los métodos de lectura (getStats, isLessonCompleted, etc.) operan sobre
 *    la copia en memoria para ser síncronos y rápidos.
 *  • Los métodos de escritura actualizan la memoria inmediatamente y guardan
 *    en Firestore de forma asíncrona (debounced para eficiencia).
 *  • Ofrece onReady(cb) para que app.js espere a que el usuario esté cargado.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const SCHEMA_VERSION = 1;

// Clave de localStorage para el respaldo local de datos de usuario.
// Se usa como red de seguridad cuando Firestore no puede recibir las escrituras
// (por un adblocker, pérdida de conexión, regla que rechaza temporalmente, etc.).
const BACKUP_KEY = 'netlearn_data_backup';

const DEFAULT_DATA = {
    user: {
        name: null,
        email: null,
        joinedDate: null,
        lastLogin: null,
        hasTakenPlacementTest: false,
        plan: 'free',              // 'free' | 'pro'
        proSince: null,            // timestamp de activación
        proExpiresAt: null,        // timestamp de expiración ms
        productId: null,           // 'pro_monthly' | 'pro_annual'
        paymentProvider: null,     // 'stripe' | 'paypal'
        paypalSubscriptionId: null, // ID de suscripción recurrente de PayPal
        nameChanges: 0             // Cambios de nombre (1 gratis, luego 1000 nodos c/u)
    },
    stats: {
        points: 0,
        nodes: 500,
        streak: 0,
        lives: 5,
        nextLifeRegen: null,
        lastLoginDate: null
    },
    progress: {
        completedLessons: [],
        placementUnlockedLessons: [], // Lecciones desbloqueadas por el placement test (no completadas por el usuario)
        unlockedModules: [0],
        claimedAchievements: [] // IDs de logros ya reclamados
    },
    inventory: {
        streakFreezes: 0,
        xpMultiplierActiveUntil: null
    },
    meta: {
        version: SCHEMA_VERSION
    }
};

// Referencia a Cloud Functions (se inicializa tras firebase-config.js)
const functions = firebase.functions();

// ─────────────────────────────────────────────────────────────────────────────

class FirebaseDB {
    constructor() {
        this.data = this._deepCopy(DEFAULT_DATA);
        this._uid = null;
        this._ready = false;
        this._onReadyCallbacks = [];
        this._saveTimer = null;
        this._loginListeners = [];   // Callbacks que esperan datos de usuario cargados
        this._fullyLoaded = false;   // true SOLO después de Firestore + backup recovery
        this._dataLoadedPromise = Promise.resolve();
        this._dataLoadedResolve = null;

        // Escucha cambios de autenticación
        auth.onAuthStateChanged(user => this._handleAuthChange(user));

        // Garantizar que cualquier guardado pendiente se persista si el usuario
        // cierra la pestaña antes de que se cumpla el debounce de 800ms.
        // localStorage es SÍNCRONO → se garantiza antes del unload.
        // ref.update() es asíncrono → best-effort; puede no completarse.
        window.addEventListener('beforeunload', () => {
            this._saveBackupToStorage(); // Síncrono y fiable
            if (this._saveTimer) {
                clearTimeout(this._saveTimer);
                const ref = this._userRef();
                if (ref) {
                    // Omitir campos del servidor (plan, joinedDate, etc.) para evitar
                    // permission-denied si el plan fue actualizado por una CF en esta sesión.
                    ref.update(this._buildUpdatePayload()); // Best-effort
                }
            }
        });
    }

    // ───────────── Init helpers ─────────────

    /**
     * Devuelve una Promise que se resuelve cuando los datos del usuario logueado
     * ya están cargados desde Firestore (incluyendo recuperación de backup).
     *
     * - Si el usuario ya está cargado (\_uid !== null), resuelve inmediatamente.
     * - Si \_handleAuthChange(user) aún no ha disparado, espera hasta que lo haga.
     *   Esto cubre la race condition del login: loginUser() puede retornar antes
     *   de que Firebase dispare onAuthStateChanged.
     */
    waitForDataLoaded() {
        // _fullyLoaded se activa SOLO al final de _handleAuthChange, después de
        // que Firestore y el backup recovery completaron — no al asignar _uid.
        if (this._fullyLoaded) return Promise.resolve();
        return new Promise(resolve => {
            this._loginListeners.push(resolve);
        });
    }

    /** Ejecuta cb cuando el estado de auth y los datos estén listos. */
    onReady(cb) {
        if (this._ready) {
            cb(this._uid !== null);
        } else {
            this._onReadyCallbacks.push(cb);
        }
    }

    _markReady() {
        this._ready = true;
        this._onReadyCallbacks.forEach(cb => cb(this._uid !== null));
        this._onReadyCallbacks = [];
    }

    async _handleAuthChange(user) {
        this._fullyLoaded = false;   // Resetear al inicio de cada ciclo de auth
        this._dataLoadedPromise = new Promise(r => { this._dataLoadedResolve = r; });

        if (user) {
            this._uid = user.uid;
            try {
                await this._loadFromFirestore();

                // Reparar documento corrupto: campos null que invalidan las Firestore Rules.
                // Esto ocurre cuando onUserCreated falla durante el registro y el documento
                // queda incompleto. El cliente lo repara silenciosamente en el siguiente login.
                if (!this.data.user.name) {
                    let fallback = (user.email || '').split('@')[0]
                        .toLowerCase()
                        .replace(/[^a-z0-9_-]/g, '_')
                        .slice(0, 28);
                    // Garantizar mínimo 3 chars (regla Firestore)
                    if (fallback.length < 3) fallback = `user_${user.uid.slice(0, 6)}`;
                    this.data.user.name = fallback;
                    console.warn(`[FirebaseDB] user.name era null, reparado a "${this.data.user.name}"`);
                }
                if (!this.data.user.email && user.email) {
                    this.data.user.email = user.email;
                    console.warn(`[FirebaseDB] user.email era null, reparado`);
                }
                if (!this.data.user.joinedDate) {
                    this.data.user.joinedDate = this.data.user.proSince || Date.now();
                    console.warn(`[FirebaseDB] user.joinedDate era null, reparado`);
                }

                // Update last login timestamp
                this.data.user.lastLogin = Date.now();
                this._scheduleSave();
            } catch (e) {
                // NO cerrar sesión por un error de red/permisos al cargar.
                // Usar el backup de localStorage como fallback para no perder el progreso.
                // El usuario sigue autenticado — en el próximo intento de sync los datos se recuperarán.
                console.error('[FirebaseDB] Error cargando datos, usando backup local:', e);
                const backup = this._loadBackupFromStorage();
                if (backup && backup._uid === this._uid) {
                    const { _uid, _savedAt, ...backupData } = backup;
                    // Solo restaurar stats y progress del backup; los campos de
                    // identidad (name, email, plan, etc.) no se tocan para evitar
                    // que null en el backup rompa las Firestore Rules en el siguiente write.
                    if (backupData.stats) this.data.stats = { ...this.data.stats, ...backupData.stats };
                    if (backupData.progress) this.data.progress = { ...this.data.progress, ...backupData.progress };
                    this.syncOfflineLives();
                }
                // Intentar guardar de nuevo con backoff para cuando se restaure la conexión
                setTimeout(() => this._flushToFirestore(), 3000);
            }
        } else {
            this._uid = null;
            this.data = this._deepCopy(DEFAULT_DATA);
        }
        this._markReady();
        // Marcar como completamente cargado y notificar listeners
        // SOLO si hay usuario — un logout no debe desbloquear la UI de loading.
        if (user) {
            this._fullyLoaded = true;
            if (this._loginListeners.length > 0) {
                this._loginListeners.forEach(r => r());
                this._loginListeners = [];
            }
        } else {
            this._fullyLoaded = false;
        }
        if (this._dataLoadedResolve) {
            this._dataLoadedResolve();
            this._dataLoadedResolve = null;
        }
    }

    // ───────────── Firestore sync ─────────────

    _userRef() {
        if (!this._uid) return null;
        return db.collection('users').doc(this._uid);
    }

    async _loadFromFirestore() {
        const ref = this._userRef();
        if (!ref) return;

        // onUserCreated (Cloud Function) crea el documento de forma atómica junto
        // con la reserva del nombre en 'usernames/'. Es posible que el trigger
        // aún no haya terminado cuando el cliente recibe el evento de Auth.
        // Reintentamos hasta 5 veces con espera exponencial.
        const MAX_RETRIES = 5;
        let snap;
        for (let i = 0; i < MAX_RETRIES; i++) {
            // En localhost el cache de enablePersistence (IndexedDB) es de un
            // origen diferente al de producción, por lo que puede contener datos
            // obsoletos. Forzamos lectura desde el servidor solo en desarrollo.
            // En producción el cache siempre está al día → usarlo es más rápido.
            const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
            try {
                snap = isLocal
                    ? await ref.get({ source: 'server' })
                    : await ref.get();
            } catch (_networkErr) {
                // Sin conexión o servidor inalcanzable → usar caché como fallback
                snap = await ref.get();
            }
            if (snap.exists) break;
            if (i < MAX_RETRIES - 1) {
                await new Promise(r => setTimeout(r, 800 * (i + 1))); // 800ms, 1.6s, 2.4s…
            }
        }

        if (snap.exists) {
            const remote = snap.data();
            // Merge con el schema por defecto para garantizar todos los campos
            this.data = this._mergeWithDefault(remote);
            // Sincronizar vidas regeneradas mientras el usuario estuvo offline
            this.syncOfflineLives();
        } else {
            // onUserCreated no terminó o falló: registrar en consola.
            // El usuario verá datos por defecto hasta recargar la página.
            console.warn('Documento de usuario no disponible tras el registro. ' +
                'Puede recargar la página si el perfil no aparece.');
        }

        // ── Recuperación desde respaldo local ───────────────────────────────
        // Si durante la sesión anterior Firestore no pudo recibir las escrituras
        // (adblocker, sin conexión, etc.), el respaldo de localStorage puede
        // contener progreso más reciente que el documento en Firestore.
        // Comparamos _savedAt (cuándo se guardó el backup) con user.lastLogin
        // (cuándo Firestore fue escrito por última vez exitosamente).
        const backup = this._loadBackupFromStorage();
        const firestoreLastLogin = snap.exists ? (snap.data().user?.lastLogin || 0) : 0;
        if (backup && backup._uid === this._uid) {
            const backupSavedAt = backup._savedAt || 0;
            if (backupSavedAt > firestoreLastLogin) {
                console.info('[FirebaseDB] Recuperando progreso desde respaldo local ' +
                    `(backup: ${new Date(backupSavedAt).toLocaleTimeString()}, ` +
                    `Firestore: ${new Date(firestoreLastLogin).toLocaleTimeString()})`);
                const { _uid, _savedAt, ...backupData } = backup;
                this.data = this._mergeWithDefault(backupData);
                // Preservar campos controlados por el servidor (Cloud Functions / Admin SDK)
                // que las Firestore Rules declaran como inmutables desde el cliente.
                // Si el backup tiene un valor distinto (ej: plan cambió vía CF mientras
                // el usuario estaba offline), el write sería rechazado con permission-denied.
                if (snap.exists) {
                    const remote = snap.data();
                    this.data.user.plan = remote.user?.plan ?? this.data.user.plan;
                    this.data.user.joinedDate = remote.user?.joinedDate ?? this.data.user.joinedDate;
                    this.data.user.proSince = remote.user?.proSince ?? this.data.user.proSince;
                    this.data.user.proExpiresAt = remote.user?.proExpiresAt ?? this.data.user.proExpiresAt;
                    this.data.user.productId = remote.user?.productId ?? this.data.user.productId;
                    this.data.user.paymentProvider = remote.user?.paymentProvider ?? this.data.user.paymentProvider;
                    this.data.user.paypalSubscriptionId = remote.user?.paypalSubscriptionId ?? this.data.user.paypalSubscriptionId;

                    // BUG FIX — Economía server-authoritative (H-1): el cliente ya
                    // no escribe points/nodes/streak/inventory, así que el backup
                    // local nunca puede ser más fiable que Firestore para estos
                    // campos. Restaurarlos del backup pisaba en memoria los valores
                    // frescos del servidor en cada _loadFromFirestore() a mitad de
                    // sesión (compras, canje de promo, polling post-pago): el saldo
                    // recién acreditado por el webhook "desaparecía" de la UI y
                    // checkPaymentStatus no detectaba los nodos acreditados.
                    const remoteStats = remote.stats || {};
                    this.data.stats.points = remoteStats.points ?? this.data.stats.points;
                    this.data.stats.nodes = remoteStats.nodes ?? this.data.stats.nodes;
                    this.data.stats.streak = remoteStats.streak ?? this.data.stats.streak;
                    this.data.stats.lastLoginDate = remoteStats.lastLoginDate ?? this.data.stats.lastLoginDate;
                    this.data.inventory = { ...DEFAULT_DATA.inventory, ...(remote.inventory || {}) };
                    // completedLessons / claimedAchievements también son server-only,
                    // pero el backup puede contener avances hechos sin conexión que
                    // la CF aún no registró — unión para no perderlos de la UI.
                    this.data.progress.completedLessons = [...new Set([
                        ...(remote.progress?.completedLessons || []),
                        ...this.data.progress.completedLessons
                    ])];
                    this.data.progress.claimedAchievements = [...new Set([
                        ...(remote.progress?.claimedAchievements || []),
                        ...this.data.progress.claimedAchievements
                    ])];
                }
                this.syncOfflineLives();
                // Re-intentar sincronizar el progreso recuperado con Firestore.
                // El backup se eliminará en la próxima sesión solo cuando Firestore
                // confirme haber recibido estos datos (firestoreLastLogin >= backupSavedAt).
                this._scheduleSave();
            } else {
                // Firestore tiene datos iguales o más recientes que el backup.
                // El backup ya no es necesario — limpiarlo.
                try { localStorage.removeItem(BACKUP_KEY); } catch (e) { /* ignorar */ }
            }
        }
        // ────────────────────────────────────────────────────────────────────
    }

    /** Guarda this.data en Firestore con debounce de 800ms. */
    _scheduleSave() {
        if (this._saveTimer) clearTimeout(this._saveTimer);
        // Respaldo síncrono inmediato en localStorage: si Firestore falla
        // (adblocker, sin conexión, etc.) este respaldo sirve para recuperar
        // el progreso en la próxima sesión.
        this._saveBackupToStorage();
        this._saveTimer = setTimeout(() => this._flushToFirestore(), 800);
    }

    /** Persiste this.data en localStorage como respaldo local. */
    _saveBackupToStorage() {
        if (!this._uid) return;
        try {
            localStorage.setItem(BACKUP_KEY, JSON.stringify({
                ...this.data,
                _uid: this._uid,
                _savedAt: Date.now()
            }));
        } catch (e) {
            // localStorage lleno (muy raro) o deshabilitado en este navegador
        }
    }

    /** Lee el respaldo de localStorage. Devuelve null si no existe o está corrupto. */
    _loadBackupFromStorage() {
        try {
            const raw = localStorage.getItem(BACKUP_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    /**
     * Fuerza el guardado inmediato en Firestore sin esperar el debounce
     * y sin cancelar el temporizador anterior.
     */
    async forceSave() {
        if (this._saveTimer) clearTimeout(this._saveTimer);
        await this._flushToFirestore();
    }

    /**
     * Construye el objeto de actualización para Firestore.
     *
     * • Usa dot-notation para campos de usuario → solo actualiza los especificados;
     *   los campos controlados por CF (plan, joinedDate, proSince, proExpiresAt, etc.)
     *   NO se incluyen, así Firestore los preserva y las reglas nunca ven un cambio de plan.
     *   Esto elimina la raíz del error permission-denied: la regla
     *   `request.resource.data.user.plan == resource.data.user.plan` siempre es true
     *   porque el cliente no toca ese campo.
     *
     * • Usa arrayUnion para los arrays de progreso → las escrituras concurrentes
     *   (multi-pestaña / multi-dispositivo) se fusionan en lugar de pisarse mutuamente
     *   (old last-writer-wins → nuevo merge semántico; correcto porque estos arrays
     *   solo crecen: completedLessons, placementUnlockedLessons, etc.).
     */
    _buildUpdatePayload() {
        const FieldValue = firebase.firestore.FieldValue;
        const p = this.data.progress;

        // Solo los arrays de progreso NO monetarios (placement / módulos).
        // completedLessons y claimedAchievements son server-only (economía H-1):
        // los escriben las Cloud Functions completeLessonReward / claimAchievementReward.
        const progressFields = {};
        if ((p.placementUnlockedLessons || []).length)
            progressFields['progress.placementUnlockedLessons'] = FieldValue.arrayUnion(...p.placementUnlockedLessons);
        if ((p.unlockedModules || []).length)
            progressFields['progress.unlockedModules'] = FieldValue.arrayUnion(...p.unlockedModules);

        return {
            'user.name':                 this.data.user.name,
            'user.email':                this.data.user.email,
            'user.lastLogin':            this.data.user.lastLogin,
            'user.hasTakenPlacementTest': this.data.user.hasTakenPlacementTest,
            'user.nameChanges':          this.data.user.nameChanges ?? 0,
            'user.emailNotifications':   this.data.user.emailNotifications ?? true,
            // De stats el cliente SOLO controla las vidas (regeneración en tiempo
            // real). points, nodes, streak y lastLoginDate son server-only (economía
            // y racha) — escribirlos desde el cliente lo rechazan las Firestore Rules.
            'stats.lives':               this.data.stats.lives,
            'stats.nextLifeRegen':       this.data.stats.nextLifeRegen,
            ...progressFields,
            meta:                        this.data.meta
            // inventory NO se envía: lo controla purchaseStoreItem / syncStreak (server).
        };
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  ECONOMÍA SERVER-AUTHORITATIVE (H-1)
    //  points, nodes, inventory, completedLessons y claimedAchievements solo se
    //  modifican vía estas Cloud Functions. La memoria local se reconcilia con la
    //  respuesta autoritativa del servidor.
    // ═══════════════════════════════════════════════════════════════════════════

    /** Acredita la recompensa de una lección completada (puntos acotados + nodos). */
    async completeLessonOnServer(lessonId, pointsClaimed) {
        try {
            const fn = functions.httpsCallable('completeLessonReward');
            const res = await fn({ lessonId, pointsClaimed });
            const d = res.data;
            if (d?.success && !d.alreadyCompleted) {
                this.data.stats.points = d.points;
                this.data.stats.nodes = d.nodes;
                if (!this.data.progress.completedLessons.includes(lessonId)) {
                    this.data.progress.completedLessons.push(lessonId);
                }
            }
            return d || { success: false };
        } catch (e) {
            console.error('completeLessonReward falló:', e);
            // Degradación: marcar en memoria para la UI de la sesión (no persiste
            // sin conexión; se reconciliará si el usuario reintenta con red).
            if (!this.data.progress.completedLessons.includes(lessonId)) {
                this.data.progress.completedLessons.push(lessonId);
            }
            return { success: false, error: e?.message };
        }
    }

    /** Reclama un logro: el servidor verifica la condición antes de acreditar nodos. */
    async claimAchievementOnServer(achievementId) {
        try {
            const fn = functions.httpsCallable('claimAchievementReward');
            const res = await fn({ achievementId });
            const d = res.data;
            if (d?.success && !d.alreadyClaimed) {
                this.data.stats.nodes = d.nodes;
                if (!this.data.progress.claimedAchievements.includes(achievementId)) {
                    this.data.progress.claimedAchievements.push(achievementId);
                }
            }
            return d || { success: false };
        } catch (e) {
            console.error('claimAchievementReward falló:', e);
            return { success: false, error: e?.message, code: e?.code };
        }
    }

    /** Compra un artículo de la tienda: el servidor descuenta nodos y aplica el efecto. */
    async purchaseStoreItemOnServer(itemType) {
        try {
            const fn = functions.httpsCallable('purchaseStoreItem');
            const res = await fn({ itemType });
            const d = res.data;
            if (d?.success) {
                // Recargar para reflejar nodos + efecto (inventory / lives) autoritativos.
                await this._loadFromFirestore();
            }
            return d || { success: false };
        } catch (e) {
            console.error('purchaseStoreItem falló:', e);
            return { success: false, error: e?.message, code: e?.code };
        }
    }

    async _flushToFirestore(retryCount = 0) {
        try {
            const ref = this._userRef();
            if (!ref) return;

            // ref.update() con dot-notation + arrayUnion:
            //   • Solo actualiza los campos indicados — los campos del servidor
            //     (plan, joinedDate, proSince…) no se tocan → elimina permission-denied
            //     por mismatch de plan cuando una CF lo actualiza en mitad de sesión.
            //   • arrayUnion garantiza que un write concurrente desde otra pestaña
            //     o dispositivo fusione las lecciones en lugar de sobrescribirlas.
            try {
                await ref.update(this._buildUpdatePayload());
            } catch (notFoundErr) {
                // Documento no existe todavía (CF onUserCreated aún no terminó o falló).
                // Fallback a set() completo para crearlo.
                if (notFoundErr?.code === 'not-found') {
                    await ref.set(this.data, { merge: true });
                } else {
                    throw notFoundErr;
                }
            }

            // Write exitoso — Firestore es ahora la fuente de verdad.
            try { localStorage.removeItem(BACKUP_KEY); } catch (_) { /* ignorar */ }
            window.dispatchEvent(new CustomEvent('netlearn:syncsuccess'));
        } catch (e) {
            const code = e?.code || 'unknown';

            // permission-denied = alguna regla rechazó la escritura.
            // Con el nuevo _buildUpdatePayload() esto debería ser muy raro porque
            // los campos del servidor ya no se envían. Si ocurre (ej. user.name inválido),
            // preservamos el backup (puede tener progreso no guardado), recargamos los
            // campos autoritativos desde Firestore y fusionamos el progreso en memoria.
            if (code === 'permission-denied') {
                console.error('[FirebaseDB] Write rechazado por Firestore Rules:', e);
                console.warn('[FirebaseDB] Payload intentado (user/stats):', {
                    user: this.data?.user,
                    stats: this.data?.stats
                });
                try {
                    // Guardar el progreso actual ANTES de recargar desde Firestore
                    const progressSnapshot = this._deepCopy(this.data.progress);
                    await this._loadFromFirestore();
                    // Fusionar: preservar lecciones completadas que Firestore aún no tiene
                    this.data.progress.completedLessons = [
                        ...new Set([
                            ...this.data.progress.completedLessons,
                            ...progressSnapshot.completedLessons
                        ])
                    ];
                    this.data.progress.claimedAchievements = [
                        ...new Set([
                            ...this.data.progress.claimedAchievements,
                            ...(progressSnapshot.claimedAchievements || [])
                        ])
                    ];
                } catch (_) { /* ignorar errores de recarga */ }
                window.dispatchEvent(new CustomEvent('netlearn:syncfailed'));
                return;
            }

            // Para errores de red/adblocker (unavailable, ERR_BLOCKED_BY_CLIENT, etc.)
            // reintentamos con backoff exponencial: 2s, 4s, 8s (máx 3 reintentos).
            const MAX_RETRIES = 3;
            if (retryCount < MAX_RETRIES) {
                const delayMs = Math.pow(2, retryCount + 1) * 1000; // 2s, 4s, 8s
                console.warn(`[FirebaseDB] Error guardando (${code}), reintentando en ${delayMs / 1000}s...`);
                setTimeout(() => this._flushToFirestore(retryCount + 1), delayMs);
            } else {
                console.error(`[FirebaseDB] No se pudo guardar en Firestore tras ${MAX_RETRIES} intentos (${code}). ` +
                    'El progreso está respaldado en localStorage.');
                // Notificar a la UI para que muestre el aviso de sync pendiente
                window.dispatchEvent(new CustomEvent('netlearn:syncfailed'));
            }
        }
    }

    // ───────────── Utilidades ─────────────

    _deepCopy(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    _mergeWithDefault(remote) {
        return {
            user: { ...DEFAULT_DATA.user, ...remote.user },
            stats: { ...DEFAULT_DATA.stats, ...remote.stats },
            progress: {
                completedLessons: remote.progress?.completedLessons ?? [],
                // BUG FIX: este campo no se preservaba en el merge, lo que causaba que:
                // 1. Se descartara de memoria en cada login.
                // 2. El siguiente forceSave() borrara el campo de Firestore (set+merge
                //    reemplaza el mapa "progress" completo, no hace deep-merge).
                placementUnlockedLessons: remote.progress?.placementUnlockedLessons ?? [],
                unlockedModules: remote.progress?.unlockedModules ?? [0],
                claimedAchievements: remote.progress?.claimedAchievements ?? []
            },
            inventory: { ...DEFAULT_DATA.inventory, ...(remote.inventory || {}) },
            meta: { ...DEFAULT_DATA.meta, ...(remote.meta || {}) }
        };
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  AUTH — Registro y Login
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * Registra un nuevo usuario con Firebase Auth + Firestore.
     * @param {string} name
     * @param {string} email
     * @param {string} password
     * @returns {Promise<{success: boolean, errorCode?: string, field?: string}>}
     */
    async registerUser(name, email, password) {
        if (!name || !email || !password) {
            return { success: false, errorCode: 'EMPTY_FIELDS' };
        }

        // Verificar nombre duplicado antes de crear la cuenta.
        // La unicidad final se garantiza de forma atómica en onUserCreated
        // (transacción sobre la colección 'usernames'), pero esta verificación
        // previa mejora la experiencia de usuario evitando un registro innecesario.
        try {
            const checkUsername = functions.httpsCallable('checkUsernameAvailability');
            const result = await checkUsername({ username: name });
            if (!result.data.available) {
                return { success: false, errorCode: 'NAME_EXISTS', field: 'name' };
            }
        } catch (e) {
            console.warn("No se pudo verificar unicidad del nombre", e);
            // Si la CF falla, continuar: onUserCreated lo rechazará igualmente
        }

        try {
            await auth.createUserWithEmailAndPassword(email, password);

            // Reclamar el nombre elegido de forma atómica.
            // onUserCreated reserva un nombre derivado del email como fallback;
            // claimUsername lo reemplaza por el que el usuario eligió.
            const normalizedName = name.trim().toLowerCase();
            try {
                const claimCF = functions.httpsCallable('claimUsername');
                const result = await claimCF({ username: normalizedName });
                if (result.data?.success) {
                    // Actualizar en memoria INMEDIATAMENTE para evitar la race condition:
                    // onAuthStateChanged puede haber cargado el nombre del email antes
                    // de que claimUsername actualizara Firestore — sobreescribimos aquí.
                    if (this.data?.user) {
                        this.data.user.name = normalizedName;
                    }
                }
            } catch (claimErr) {
                if (claimErr.code === 'functions/already-exists') {
                    await auth.currentUser?.delete();
                    return { success: false, errorCode: 'NAME_EXISTS', field: 'name' };
                }
                console.warn('No se pudo reclamar el nombre elegido:', claimErr.message);
            }

            // Enviar correo de verificación desde netlearnapp@gmail.com via Cloud Function
            try {
                const sendVerif = functions.httpsCallable('sendVerificationEmail');
                await sendVerif({});
            } catch (verifErr) {
                console.warn('No se pudo enviar correo de verificación:', verifErr.message);
            }

            // Recargar desde Firestore para asegurar consistencia total
            // (por si hay latencia entre claimUsername y la lectura del trigger)
            try {
                if (auth.currentUser) {
                    await this._loadFromFirestore();
                }
            } catch (reloadErr) {
                console.warn('No se pudo recargar datos tras registro:', reloadErr.message);
            }

            return { success: true };

        } catch (e) {
            return this._mapAuthError(e, 'register');
        }
    }

    /**
     * Autentica un usuario existente con Firebase Auth.
     * @param {string} identifier  Email o nombre de usuario
     * @param {string} password
     * @returns {Promise<{success: boolean, errorCode?: string, field?: string}>}
     */
    async loginUser(identifier, password) {
        let email = identifier;

        // Si parece un nombre (no contiene @), usar Cloud Function que valida
        // credenciales en el servidor y devuelve un custom token.
        // El email NUNCA sale del servidor.
        if (!identifier.includes('@')) {
            try {
                const loginCF = functions.httpsCallable('loginWithUsername');
                const result = await loginCF({ username: identifier, password });
                if (!result.data?.token) {
                    return { success: false, errorCode: 'USER_NOT_FOUND', field: 'identifier' };
                }
                // Iniciar sesión con el Custom Token devuelto por el servidor
                await auth.signInWithCustomToken(result.data.token);
                return { success: true };
            } catch (e) {
                if (e.code === 'functions/not-found' || e.code === 'functions/unauthenticated') {
                    return { success: false, errorCode: 'INVALID_CREDENTIALS', field: 'identifier' };
                }
                console.error('Error en loginWithUsername:', e);
                return { success: false, errorCode: 'USER_NOT_FOUND', field: 'identifier' };
            }
        }

        // Login normal con email
        try {
            await auth.signInWithEmailAndPassword(email, password);
            // _handleAuthChange cargará los datos automáticamente
            return { success: true };
        } catch (e) {
            return this._mapAuthError(e, 'login');
        }
    }

    /**
     * Autentica al usuario mediante su cuenta de Google (popup).
     * Si es la primera vez, crea su documento en Firestore.
     * @returns {Promise<{success: boolean, errorCode?: string}>}
     */
    async loginWithGoogle() {
        const provider = new firebase.auth.GoogleAuthProvider();
        // Forzar selección de cuenta siempre (permite cambiar de cuenta Google)
        provider.setCustomParameters({ prompt: 'select_account' });

        try {
            await auth.signInWithPopup(provider);
            // _handleAuthChange se dispara automáticamente y cargará los datos
            return { success: true };

        } catch (e) {
            return this._mapAuthError(e, 'google');
        }
    }

    /**
     * Cierra la sesión del usuario actual.
     */
    async logout() {
        // Guardar backup síncrono antes de cualquier operación async.
        this._saveBackupToStorage();
        // Intentar flush a Firestore (best-effort).
        // IMPORTANTE: NO borrar el backup aquí aunque forceSave() resuelva sin error:
        // _flushToFirestore() puede fallar internamente y scheduling retries sin lanzar,
        // lo que haría que logout() creyera que el write fue exitoso cuando no lo fue.
        // El backup se limpia de forma segura y lazy en _loadFromFirestore() en el
        // próximo login, cuando Firestore confirma tener datos iguales o más recientes.
        try { await this.forceSave(); } catch (e) { /* ignorar */ }
        await auth.signOut();
        this.data = this._deepCopy(DEFAULT_DATA);
        this._uid = null;
    }

    /**
     * Actualiza nombre y/o email del perfil del usuario.
     * @param {string} newName
     * @param {string} newEmail
     * @returns {Promise<{success: boolean, error?: string}>}
     */
    async updateUserProfile(newName, newEmail) {
        const currentUser = auth.currentUser;
        if (!currentUser) return { success: false, error: 'No hay sesión activa.' };

        try {
            const normalizedNewName = newName.trim().toLowerCase();
            const nameChanged = normalizedNewName !== (this.data.user.name || '').toLowerCase();
            const emailChanged = newEmail && newEmail !== currentUser.email;

            // ── Cambio de nombre: claimUsername es atómico y gestiona también
            //    el borrado del nombre anterior en `usernames/` ──────────────────
            if (nameChanged) {
                try {
                    const claimCF = functions.httpsCallable('claimUsername');
                    const result = await claimCF({ username: normalizedNewName });
                    if (!result.data?.success) {
                        return { success: false, error: 'No se pudo reservar el nombre. Inténtalo de nuevo.' };
                    }
                    this.data.user.name = normalizedNewName; // Sincronizar memoria (siempre en minúsculas)
                    this.data.user.nameChanges = (this.data.user.nameChanges ?? 0) + 1;
                    if (result.data.nodesCost > 0) {
                        this.data.stats.nodes = Math.max(0, (this.data.stats.nodes ?? 0) - result.data.nodesCost);
                    }
                } catch (cfErr) {
                    if (cfErr.code === 'functions/already-exists') {
                        return { success: false, error: 'El nombre de usuario ya está en uso.' };
                    }
                    if (cfErr.code === 'functions/invalid-argument') {
                        return { success: false, error: 'Nombre inválido. Solo letras, números, _ y - (3-30 caracteres).' };
                    }
                    if (cfErr.code === 'functions/failed-precondition') {
                        return { success: false, error: cfErr.message.replace('3 INVALID_ARGUMENT: ', '').replace('9 FAILED_PRECONDITION: ', '') };
                    }
                    return { success: false, error: 'No se pudo actualizar el nombre. Inténtalo de nuevo.' };
                }
            }

            // ── Cambio de email: enviar verificación al nuevo correo ────────────
            //    updateEmail() fue deprecado en Firebase v10 y eliminado en v11.
            //    verifyBeforeUpdateEmail() envía un link al nuevo correo; el cambio
            //    se aplica solo cuando el usuario lo verifica.
            if (emailChanged) {
                await currentUser.verifyBeforeUpdateEmail(newEmail);
                // NO actualizamos this.data.user.email aquí: el cambio es pendiente
                // hasta que el usuario verifique el nuevo correo.
                return {
                    success: true,
                    pendingEmailVerification: true,
                    message: 'Se ha enviado un correo de verificación a tu nueva dirección. El cambio se aplicará cuando lo confirmes.'
                };
            }

            return { success: true };
        } catch (e) {
            return { success: false, error: e.message };
        }
    }

    /** Verifica si hay un usuario autenticado actualmente. */
    isLoggedIn() {
        return this._uid !== null;
    }

    /** Mapea errores de Firebase Auth a códigos internos del app. */
    _mapAuthError(error, context) {
        const code = error.code || '';
        if (code === 'auth/email-already-in-use')
            return { success: false, errorCode: 'EMAIL_EXISTS', field: 'email' };
        if (code === 'auth/user-not-found' || code === 'auth/invalid-credential')
            return { success: false, errorCode: 'USER_NOT_FOUND', field: 'identifier' };
        if (code === 'auth/wrong-password')
            return { success: false, errorCode: 'WRONG_PASSWORD', field: 'password' };
        if (code === 'auth/invalid-email')
            return { success: false, errorCode: 'INVALID_EMAIL', field: 'email' };
        if (code === 'auth/weak-password')
            return { success: false, errorCode: 'WEAK_PASSWORD', field: 'password' };
        if (code === 'auth/too-many-requests')
            return { success: false, errorCode: 'TOO_MANY_ATTEMPTS', field: 'identifier' };
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request')
            return { success: false, errorCode: 'POPUP_CLOSED' };
        if (code === 'auth/account-exists-with-different-credential')
            return { success: false, errorCode: 'ACCOUNT_EXISTS_DIFFERENT_CREDENTIAL' };
        if (code === 'auth/popup-blocked')
            return { success: false, errorCode: 'POPUP_BLOCKED' };
        return { success: false, errorCode: code || 'UNKNOWN_ERROR' };
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  USER
    // ═══════════════════════════════════════════════════════════════════════════

    getUserName() {
        return this.data.user.name;
    }

    setUserName(name) {
        this.data.user.name = name;
        this.data.user.joinedDate = this.data.user.joinedDate || Date.now();
        this._scheduleSave();
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  STATS
    // ═══════════════════════════════════════════════════════════════════════════

    getStats() {
        return this.data.stats;
    }

    addPoints(amount) {
        if (!this.data.inventory) {
            this.data.inventory = { streakFreezes: 0, xpMultiplierActiveUntil: null };
        }

        let finalAmount = amount;
        if (this.data.inventory.xpMultiplierActiveUntil && Date.now() < this.data.inventory.xpMultiplierActiveUntil) {
            finalAmount *= 2; // Aplicar multiplicador x2
        }

        this.data.stats.points += finalAmount;
        this._scheduleSave();
        return { total: this.data.stats.points, added: finalAmount };
    }

    addNodes(amount) {
        if (this.data.stats.nodes === undefined) this.data.stats.nodes = 500;
        this.data.stats.nodes += amount;
        this._scheduleSave();
        return this.data.stats.nodes;
    }

    spendNodes(amount) {
        if (this.data.stats.nodes === undefined) this.data.stats.nodes = 500;
        if (this.data.stats.nodes < amount) {
            return { success: false, remaining: this.data.stats.nodes };
        }
        this.data.stats.nodes -= amount;
        this._scheduleSave();
        return { success: true, remaining: this.data.stats.nodes };
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  INVENTORY
    // ═══════════════════════════════════════════════════════════════════════════

    getInventory() {
        if (!this.data.inventory) {
            this.data.inventory = { streakFreezes: 0, xpMultiplierActiveUntil: null };
        }
        return this.data.inventory;
    }

    addStreakFreeze(amount = 1) {
        if (!this.data.inventory) this.data.inventory = { streakFreezes: 0, xpMultiplierActiveUntil: null };
        if (this.data.inventory.streakFreezes === undefined) this.data.inventory.streakFreezes = 0;

        this.data.inventory.streakFreezes += amount;
        this._scheduleSave();
        return this.data.inventory.streakFreezes;
    }

    activateXPMultiplier() {
        if (!this.data.inventory) this.data.inventory = { streakFreezes: 0, xpMultiplierActiveUntil: null };

        // Activar por 24 horas (86400000 ms)
        this.data.inventory.xpMultiplierActiveUntil = Date.now() + (24 * 60 * 60 * 1000);
        this._scheduleSave();
        return this.data.inventory.xpMultiplierActiveUntil;
    }

    /**
     * Sincroniza la racha llamando a la Cloud Function syncStreak.
     * El servidor es la fuente de verdad para evitar manipulación del cliente.
     */
    /**
     * Devuelve la racha efectiva del usuario sin esperar al servidor.
     * Si el último login fue hace 2+ días y no hay congeladores suficientes,
     * devuelve 0 para reflejar que la racha está rota.
     */
    getEffectiveStreak() {
        const streak = this.data.stats.streak || 0;
        if (streak === 0) return 0;

        const lastLoginDate = this.data.stats.lastLoginDate;
        if (!lastLoginDate) return streak;

        const today = new Date().toISOString().split('T')[0];
        if (lastLoginDate >= today) return streak; // ya sincronizado hoy

        const MS_PER_DAY = 86400000;
        const daysSince = Math.round(
            (new Date(today).getTime() - new Date(lastLoginDate).getTime()) / MS_PER_DAY
        );

        if (daysSince <= 1) return streak; // consecutivo o de hoy

        const daysMissed = daysSince - 1;
        const freezes = this.data.inventory?.streakFreezes || 0;
        return freezes >= daysMissed ? streak : 0;
    }

    async updateStreak() {
        try {
            const syncStreakFn = functions.httpsCallable('syncStreak');
            const result = await syncStreakFn();
            const { changed, streak, lastLogin, freezesUsed } = result.data;

            if (changed) {
                this.data.stats.streak = streak;
                this.data.stats.lastLoginDate = lastLogin;
                // No hace falta _scheduleSave: el servidor ya actualizó Firestore
            }

            if (freezesUsed > 0) {
                // Actualizar el inventario local con lo que el servidor consumió
                if (this.data.inventory) {
                    this.data.inventory.streakFreezes = Math.max(0, (this.data.inventory.streakFreezes || 0) - freezesUsed);
                }
                window.dispatchEvent(new CustomEvent('netlearn:freezeused', {
                    detail: { freezesUsed, streak }
                }));
            }
        } catch (e) {
            // La racha es server-authoritative (stats.streak / lastLoginDate /
            // inventory los bloquean las Firestore Rules). Si syncStreak no está
            // disponible, NO escribimos localmente — se reintentará en el próximo
            // login. Antes el fallback escribía esos campos y ahora sería rechazado.
            console.warn('syncStreak CF no disponible; la racha se sincronizará en el próximo intento —', e.message);
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  LIVES
    // ═══════════════════════════════════════════════════════════════════════════

    getLives() {
        return this.data.stats.lives;
    }

    deductLife() {
        if (this.data.stats.lives > 0) {
            this.data.stats.lives--;
            if (this.data.stats.lives < 5 && !this.data.stats.nextLifeRegen) {
                this.data.stats.nextLifeRegen = Date.now() + (30 * 60 * 1000);
            }
            this._scheduleSave();
            return true;
        }
        return false;
    }

    regenerateLife() {
        if (this.data.stats.lives < 5) {
            this.data.stats.lives++;
            this.data.stats.nextLifeRegen = (this.data.stats.lives < 5)
                ? Date.now() + (30 * 60 * 1000)
                : null;
            this._scheduleSave();
            return true;
        }
        return false;
    }

    setNextLifeRegen(timestamp) {
        this.data.stats.nextLifeRegen = timestamp;
        this._scheduleSave();
    }

    syncOfflineLives() {
        if (this.data.stats.lives < 5 && this.data.stats.nextLifeRegen) {
            const now = Date.now();
            if (now >= this.data.stats.nextLifeRegen) {
                // Calcular cuántos intervalos de 30 min pasaron desde que inició el timer
                const timePassed = now - (this.data.stats.nextLifeRegen - 30 * 60 * 1000);
                const livesEarned = Math.floor(timePassed / (30 * 60 * 1000));

                this.data.stats.lives = Math.min(5, this.data.stats.lives + livesEarned);

                if (this.data.stats.lives < 5) {
                    const remainder = timePassed % (30 * 60 * 1000);
                    this.data.stats.nextLifeRegen = now + (30 * 60 * 1000) - remainder;
                } else {
                    this.data.stats.nextLifeRegen = null;
                }
                this._scheduleSave();
            }
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  PROGRESS
    // ═══════════════════════════════════════════════════════════════════════════

    isLessonCompleted(lessonId) {
        return this.data.progress.completedLessons.includes(lessonId);
    }

    completeLesson(lessonId) {
        if (!this.isLessonCompleted(lessonId)) {
            this.data.progress.completedLessons.push(lessonId);
            this._scheduleSave();
            return true;
        }
        return false;
    }

    /**
     * Desbloquea una lección via placement test, SIN marcarla como completada.
     * Permite que el roadmap la muestre como disponible (sin ✅).
     */
    placementUnlockLesson(lessonId) {
        if (!this.data.progress.placementUnlockedLessons) {
            this.data.progress.placementUnlockedLessons = [];
        }
        if (!this.isLessonCompleted(lessonId) && !this.isLessonPlacementUnlocked(lessonId)) {
            this.data.progress.placementUnlockedLessons.push(lessonId);
            this._scheduleSave();
            return true;
        }
        return false;
    }

    /** Retorna true si la lección fue desbloqueada por el placement test. */
    isLessonPlacementUnlocked(lessonId) {
        if (!this.data.progress.placementUnlockedLessons) return false;
        return this.data.progress.placementUnlockedLessons.includes(lessonId);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  LOGROS (ACHIEVEMENTS)
    // ═══════════════════════════════════════════════════════════════════════════

    getClaimedAchievements() {
        if (!this.data.progress.claimedAchievements) {
            this.data.progress.claimedAchievements = [];
        }
        return this.data.progress.claimedAchievements;
    }

    claimAchievement(id, rewardNodes) {
        const claimed = this.getClaimedAchievements();
        if (!claimed.includes(id)) {
            claimed.push(id);
            this.data.stats.nodes = (this.data.stats.nodes || 0) + rewardNodes;
            this._scheduleSave();
            return true;
        }
        return false;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  PLAN / PREMIUM
    // ═══════════════════════════════════════════════════════════════════════════

    getPlan() {
        return this.data.user.plan || 'free';
    }

    /** Uso interno. Para actualizar desde el cliente, usar upgradeToPro(). */
    setPlan(plan) {
        this.data.user.plan = plan;
        this._scheduleSave();
    }

    isPro() {
        if (this.getPlan() !== 'pro') return false;
        const expiresAt = this.data.user?.proExpiresAt;
        // If no expiry date is set (legacy), trust the plan flag
        if (!expiresAt) return true;
        return expiresAt > Date.now();
    }

    getEmailNotifications() {
        return this.data.user?.emailNotifications ?? true;
    }

    setEmailNotifications(value) {
        this.data.user.emailNotifications = !!value;
        this._scheduleSave();
    }

    /**
     * Sube el plan a 'pro' de forma segura via Cloud Function.
     * El cliente envía el token de pago; el servidor lo valida y escribe en Firestore.
     * @param {string} paymentToken — Token del proveedor de pagos (Stripe, etc.)
     * @returns {Promise<{success: boolean, message?: string, error?: string}>}
     */
    async upgradeToPro(paymentToken) {
        try {
            const upgradeFn = functions.httpsCallable('validatePlanUpgrade');
            const result = await upgradeFn({ paymentToken });

            if (result.data.success) {
                this.data.user.plan = 'pro';   // Sincronizar memoria
                return { success: true, message: result.data.message };
            }
            return { success: false, error: 'El pago no pudo ser confirmado.' };
        } catch (e) {
            const msg = e?.details || e?.message || 'Error al procesar el pago.';
            console.error('upgradeToPro error:', e);
            return { success: false, error: msg };
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  PLACEMENT TEST
    // ═══════════════════════════════════════════════════════════════════════════

    hasTakenPlacementTest() {
        return this.data.user.hasTakenPlacementTest;
    }

    setPlacementTestStatus(status) {
        this.data.user.hasTakenPlacementTest = status;
        this._scheduleSave();
    }

    // ═══════════════════════════════════════════════════════════════════════════
    //  LEGACY COMPAT (llamadas que existían en LocalDB)
    // ═══════════════════════════════════════════════════════════════════════════

    /** Mantiene compatibilidad con código que llame a DB.save() directamente. */
    save() {
        this._scheduleSave();
    }

}

// ─────────────────────────────────────────────────────────────────────────────
// Singleton global — mismo nombre que antes para máxima compatibilidad
// ─────────────────────────────────────────────────────────────────────────────
const DB = new FirebaseDB();
