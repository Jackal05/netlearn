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

const DEFAULT_DATA = {
    user: {
        name: null,
        email: null,
        joinedDate: null,
        lastLogin: null,
        hasTakenPlacementTest: false,
        plan: 'free'   // 'free' | 'pro'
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
        unlockedModules: [0]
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
        this.data    = this._deepCopy(DEFAULT_DATA);
        this._uid    = null;          // UID del usuario autenticado
        this._ready  = false;         // true cuando los datos están cargados
        this._onReadyCallbacks = [];
        this._saveTimer = null;       // Debounce timer para escrituras Firestore

        // Escucha cambios de autenticación
        auth.onAuthStateChanged(user => this._handleAuthChange(user));
    }

    // ───────────── Init helpers ─────────────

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
        if (user) {
            this._uid = user.uid;
            try {
                await this._loadFromFirestore();
                
                // Update last login timestamp
                this.data.user.lastLogin = Date.now();
                this._scheduleSave();
            } catch (e) {
                console.error('Error crítico cargando datos, cerrando sesión:', e);
                await auth.signOut();
                this._uid = null;
                this.data = this._deepCopy(DEFAULT_DATA);
            }
        } else {
            this._uid = null;
            this.data  = this._deepCopy(DEFAULT_DATA);
        }
        this._markReady();
    }

    // ───────────── Firestore sync ─────────────

    _userRef() {
        if (!this._uid) return null;
        return db.collection('users').doc(this._uid);
    }

    async _loadFromFirestore() {
        const ref  = this._userRef();
        if (!ref) return;
        const snap = await ref.get();
        
        // Guardar el nombre pre-configurado por registerUser (si existe)
        const pendingName = this.data.user.name;

        if (snap.exists) {
            const remote = snap.data();
            // Merge con el schema por defecto para garantizar todos los campos
            this.data = this._mergeWithDefault(remote);
            
            // Sincronizar vidas regeneradas mientras el usuario estuvo offline
            this.syncOfflineLives();
            
            // Si teníamos un nombre pendiente (de registerUser) y es diferente al remoto,
            // significa que onUserCreated se adelantó y puso un nombre por defecto.
            // Debemos sobreescribirlo con el nombre real que eligió el usuario.
            if (pendingName && pendingName !== this.data.user.name) {
                this.data.user.name = pendingName;
                await ref.update({ 'user.name': pendingName });
            }
        } else {
            // Primer login: guardar datos iniciales
            const currentUser = auth.currentUser;
            if (currentUser) {
                let finalName = pendingName; // Puede venir pre-configurado por registerUser
                
                if (!finalName) {
                    let baseName = currentUser.displayName || (currentUser.email ? currentUser.email.split('@')[0] : 'Usuario');
                    finalName = baseName;

                    // Check uniqueness
                    try {
                        const checkUsername = functions.httpsCallable('checkUsernameAvailability');
                        const result = await checkUsername({ username: baseName });
                        if (!result.data.available) {
                            finalName = `${baseName}_${Math.floor(Math.random() * 10000)}`;
                        }
                    } catch (e) {
                        console.warn("No se pudo verificar unicidad del nombre", e);
                    }
                }

                this.data.user.name = finalName;
                this.data.user.email = this.data.user.email || currentUser.email;
                this.data.user.joinedDate = this.data.user.joinedDate || Date.now();
                this.data.user.lastLogin = Date.now();
            }
            await ref.set(this.data, { merge: true });
        }
    }

    /** Guarda this.data en Firestore con debounce de 800ms. */
    _scheduleSave() {
        if (this._saveTimer) clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => this._flushToFirestore(), 800);
    }

    async _flushToFirestore() {
        try {
            const ref = this._userRef();
            if (!ref) return;
            // Usar merge: true para no sobreescribir campos actualizados por Cloud Functions (ej. racha, plan)
            await ref.set(this.data, { merge: true });
        } catch (e) {
            console.error('Error guardando en Firestore:', e);
        }
    }

    // ───────────── Utilidades ─────────────

    _deepCopy(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    _mergeWithDefault(remote) {
        return {
            user:     { ...DEFAULT_DATA.user,     ...remote.user },
            stats:    { ...DEFAULT_DATA.stats,    ...remote.stats },
            progress: {
                completedLessons: remote.progress?.completedLessons ?? [],
                unlockedModules:  remote.progress?.unlockedModules  ?? [0]
            },
            meta:     { ...DEFAULT_DATA.meta, ...(remote.meta || {}) }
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

        // Verificar nombre duplicado (Cloud Function)
        try {
            const checkUsername = functions.httpsCallable('checkUsernameAvailability');
            const result = await checkUsername({ username: name });
            if (!result.data.available) {
                return { success: false, errorCode: 'NAME_EXISTS', field: 'name' };
            }
        } catch (e) {
            console.warn("No se pudo verificar unicidad del nombre", e);
            // Si falla la query, continuar (las reglas de Firestore lo validarán)
        }

        try {
            // Pre-configurar el nombre en memoria para que _loadFromFirestore lo use
            this.data.user.name = name;
            
            await auth.createUserWithEmailAndPassword(email, password);
            // _handleAuthChange se dispara automáticamente y cargará los datos
            
            return { success: true };

        } catch (e) {
            this.data.user.name = null; // Limpiar en caso de error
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

        // Si parece un nombre (no contiene @), buscar email en Firestore
        if (!identifier.includes('@')) {
            try {
                const getEmail = functions.httpsCallable('getUserEmailByUsername');
                const result = await getEmail({ username: identifier });
                if (!result.data.found) {
                    return { success: false, errorCode: 'USER_NOT_FOUND', field: 'identifier' };
                }
                email = result.data.email;
            } catch (e) {
                console.error("Error buscando email por nombre de usuario", e);
                return { success: false, errorCode: 'USER_NOT_FOUND', field: 'identifier' };
            }
        }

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
        await auth.signOut();
        this.data = this._deepCopy(DEFAULT_DATA);
        this._uid  = null;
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
            // Verificar si el nuevo nombre ya existe (si cambió)
            if (newName !== this.data.user.name) {
                try {
                    const checkUsername = functions.httpsCallable('checkUsernameAvailability');
                    const result = await checkUsername({ username: newName });
                    if (!result.data.available) {
                        return { success: false, error: 'El nombre de usuario ya está en uso.' };
                    }
                } catch (e) {
                    console.warn("No se pudo verificar unicidad del nombre", e);
                    return { success: false, error: 'No se pudo verificar el nombre de usuario.' };
                }
            }

            // Actualizar email en Firebase Auth si cambió
            if (newEmail && newEmail !== currentUser.email) {
                await currentUser.updateEmail(newEmail);
            }

            // Actualizar en memoria y Firestore
            this.data.user.name  = newName;
            this.data.user.email = newEmail;
            this._scheduleSave();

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
        this.data.user.name       = name;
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
        this.data.stats.points += amount;
        this._scheduleSave();
        return this.data.stats.points;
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

    /**
     * Sincroniza la racha llamando a la Cloud Function syncStreak.
     * El servidor es la fuente de verdad para evitar manipulación del cliente.
     */
    async updateStreak() {
        try {
            const syncStreakFn = functions.httpsCallable('syncStreak');
            const result       = await syncStreakFn();
            const { changed, streak, lastLogin } = result.data;

            if (changed) {
                this.data.stats.streak        = streak;
                this.data.stats.lastLoginDate = lastLogin;
                // No hace falta _scheduleSave: el servidor ya actualizó Firestore
            }
        } catch (e) {
            console.warn('syncStreak CF no disponible, usando cálculo local —', e.message);
            // Fallback local (útil en desarrollo con emuladores apagados)
            const today     = new Date().toISOString().split('T')[0];
            const lastLogin = this.data.stats.lastLoginDate;
            if (lastLogin !== today) {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toISOString().split('T')[0];
                this.data.stats.streak = (!lastLogin)
                    ? 1
                    : (lastLogin === yesterdayStr ? this.data.stats.streak + 1 : 1);
                this.data.stats.lastLoginDate = today;
                this._scheduleSave();
            }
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
        return this.getPlan() === 'pro';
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
            const result    = await upgradeFn({ paymentToken });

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

    /** Comprueba si un usuario existe por email (usado en algunos flujos de UI). */
    async userExists(email) {
        try {
            const methods = await auth.fetchSignInMethodsForEmail(email);
            return methods.length > 0;
        } catch {
            return false;
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Singleton global — mismo nombre que antes para máxima compatibilidad
// ─────────────────────────────────────────────────────────────────────────────
const DB = new FirebaseDB();
