/**
 * LocalDB - Servicio de Persistencia de Datos
 * Gestiona el almacenamiento local de forma robusta y centralizada via localStorage.
 */

const DB_VERSION = 2; // Incremented for new schema
const STORAGE_KEY = 'netLearnData_v1';
const USERS_DB_KEY = 'netLearnUsers_v1';

/**
 * Hashea una contraseña usando SHA-256 (Web Crypto API nativa)
 * @param {string} password - Contraseña en texto plano
 * @returns {Promise<string>} Hash hexadecimal de 64 caracteres
 */
async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}

/**
 * Verifica si una cadena ya es un hash SHA-256 válido (64 caracteres hex)
 * @param {string} str
 * @returns {boolean}
 */
function isHashed(str) {
    return typeof str === 'string' && /^[0-9a-f]{64}$/.test(str);
}

const DEFAULT_SCHEMA = {
    user: {
        name: null,
        email: null,
        password: null,
        joinedDate: null,
        lastLogin: null,
        hasTakenPlacementTest: false,
        plan: 'free' // 'free' | 'pro'
    },
    stats: {
        points: 0,
        nodes: 500,
        streak: 0,
        lives: 5,
        nextLifeRegen: null,
        lastLoginDate: null // String YYYY-MM-DD for streak calc
    },
    progress: {
        completedLessons: [], // Array of Lesson IDs
        unlockedModules: [0]
    },
    meta: {
        version: DB_VERSION
    }
};

class LocalDB {
    constructor() {
        this.data = this.load();
    }

    /**
     * Carga los datos del localStorage o inicializa con valores por defecto.
     */
    load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return this.initialize();

            const parsed = JSON.parse(raw);
            // Aquí se podrían añadir migraciones si DB_VERSION cambia
            return { ...DEFAULT_SCHEMA, ...parsed, user: { ...DEFAULT_SCHEMA.user, ...parsed.user }, stats: { ...DEFAULT_SCHEMA.stats, ...parsed.stats }, progress: { ...DEFAULT_SCHEMA.progress, ...parsed.progress } };
        } catch (e) {
            console.error("Error cargando datos, reiniciando DB:", e);
            return this.initialize();
        }
    }

    /**
     * Guarda el estado actual en localStorage.
     */
    save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));

            // Sync with Users DB if user is logged in (has email)
            if (this.data.user.email) {
                this.updateUserInDB(this.data);
            }

            // Legacy support
            if (this.data.user.name) {
                localStorage.setItem('netLearnUser', this.data.user.name);
            }
        } catch (e) {
            console.error("Error guardando datos:", e);
        }
    }

    // --- User Database Methods (Multi-user Simulation) ---

    /**
     * Obtiene la base de datos de usuarios desde localStorage
     * @returns {Array} Array de objetos de usuario
     */
    getUsersDB() {
        try {
            const raw = localStorage.getItem(USERS_DB_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    }

    /**
     * Guarda la base de datos de usuarios en localStorage
     * @param {Array} users - Array de objetos de usuario
     */
    saveUsersDB(users) {
        localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
    }

    /**
     * Actualiza o agrega datos de usuario en la base de datos
     * @param {Object} userData - Objeto completo de datos del usuario
     */
    updateUserInDB(userData) {
        const users = this.getUsersDB();
        const index = users.findIndex(u => u.user.email && u.user.email.toLowerCase() === userData.user.email.toLowerCase());

        if (index !== -1) {
            // SAFEGUARD: Don't overwrite progress with empty data if meaningful progress exists
            const existingUser = users[index];
            const hasProgress = existingUser.progress && existingUser.progress.completedLessons && existingUser.progress.completedLessons.length > 0;
            const newHasProgress = userData.progress && userData.progress.completedLessons && userData.progress.completedLessons.length > 0;

            if (hasProgress && !newHasProgress) {
                console.warn("Recovered from accidental progress reset for user:", userData.user.email);
                // Merge strategies: keep existing progress, update other fields if needed
                userData.progress = existingUser.progress;
                userData.stats.points = Math.max(userData.stats.points, existingUser.stats.points);
            }

            users[index] = userData;
        } else {
            users.push(userData);
        }
        this.saveUsersDB(users);
    }

    /**
     * Actualiza el perfil del usuario actual (Nombre y Correo)
     * Maneja correctamente el cambio de correo en la base de datos de usuarios
     * @param {string} newName - Nuevo nombre
     * @param {string} newEmail - Nuevo correo
     * @returns {Object} {success: boolean, error?: string}
     */
    updateUserProfile(newName, newEmail) {
        const oldEmail = this.data.user.email || '';
        const users = this.getUsersDB();
        
        // Si el correo cambia, verificar que el nuevo no exista ya
        if (newEmail && oldEmail && newEmail.toLowerCase() !== oldEmail.toLowerCase()) {
            if (users.some(u => u.user.email && u.user.email.toLowerCase() === newEmail.toLowerCase())) {
                return { success: false, error: 'El correo electrónico ya está en uso por otra cuenta.' };
            }
        }
        
        // Actualizar en la base de datos de usuarios (buscando por el correo antiguo)
        if (oldEmail) {
            const index = users.findIndex(u => u.user.email && u.user.email.toLowerCase() === oldEmail.toLowerCase());
            if (index !== -1) {
                users[index].user.name = newName;
                users[index].user.email = newEmail;
                this.saveUsersDB(users);
            }
        }
        
        // Actualizar sesión actual
        this.data.user.name = newName;
        this.data.user.email = newEmail;
        
        // Guardar en localStorage
        this.save();
        
        return { success: true };
    }

    /**
     * Registra un nuevo usuario en el sistema
     * NOTA: Validaciones de formato (email, password, name) deben hacerse ANTES en la UI (app.js)
     * Esta función solo verifica duplicados en la base de datos
     * @param {string} name - Nombre de usuario
     * @param {string} email - Correo electrónico
     * @param {string} password - Contraseña
     * @returns {Object} {success: boolean, errorCode?: string, field?: string}
     */
    async registerUser(name, email, password) {
        // Solo verificar si los campos no están vacíos (validación mínima)
        if (!name || !email || !password) {
            return { success: false, errorCode: 'EMPTY_FIELDS' };
        }

        const users = this.getUsersDB();

        // Verificar duplicados - ÚNICA RESPONSABILIDAD DE LA DB
        if (users.some(u => u.user.email && u.user.email.toLowerCase() === email.toLowerCase())) {
            return { success: false, errorCode: 'EMAIL_EXISTS', field: 'email' };
        }

        if (users.some(u => u.user.name && u.user.name.toLowerCase() === name.toLowerCase())) {
            return { success: false, errorCode: 'NAME_EXISTS', field: 'name' };
        }

        // Crear nuevo usuario
        const newUser = JSON.parse(JSON.stringify(DEFAULT_SCHEMA));
        newUser.user.name = name;
        newUser.user.email = email;
        newUser.user.password = await hashPassword(password); // SHA-256
        newUser.user.joinedDate = Date.now();

        // Guardar en DB
        users.push(newUser);
        this.saveUsersDB(users);

        // NO establecer sesión activa (requiere login manual)
        return { success: true };
    }

    /**
     * Autentica un usuario existente
     * @param {string} identifier - Email o nombre de usuario
     * @param {string} password - Contraseña del usuario
     * @returns {Object} {success: boolean, errorCode?: string, field?: string}
     */
    async loginUser(identifier, password) {
        const users = this.getUsersDB();

        // Buscar usuario por email O nombre (Case Insensitive)
        const identifierLower = identifier.toLowerCase();
        const userIndex = users.findIndex(u => 
            (u.user.email && u.user.email.toLowerCase() === identifierLower) || 
            (u.user.name && u.user.name.toLowerCase() === identifierLower)
        );

        if (userIndex === -1) {
            return { success: false, errorCode: 'USER_NOT_FOUND', field: 'identifier' };
        }

        const user = users[userIndex];
        const hashedInput = await hashPassword(password);

        // Migración automática: si la contraseña guardada no está hasheada, comparar
        // en texto plano y luego migrarla a SHA-256 en el mismo acto
        if (!isHashed(user.user.password)) {
            if (user.user.password !== password) {
                return { success: false, errorCode: 'WRONG_PASSWORD', field: 'password' };
            }
            // Migrar a hash SHA-256
            users[userIndex].user.password = hashedInput;
            this.saveUsersDB(users);
        } else {
            if (user.user.password !== hashedInput) {
                return { success: false, errorCode: 'WRONG_PASSWORD', field: 'password' };
            }
        }

        // Login exitoso - establecer sesión activa
        this.data = users[userIndex];
        this.data.stats.lastLoginDate = new Date().toISOString().split('T')[0];
        this.save();
        return { success: true };
    }

    /**
     * Verifica si un usuario ya existe por email
     * @param {string} email - Correo electrónico a verificar
     * @returns {boolean} True si el usuario existe
     */
    userExists(email) {
        return this.getUsersDB().some(u => u.user.email && u.user.email.toLowerCase() === email.toLowerCase());
    }

    /**
     * Inicializa la base de datos con el esquema por defecto
     * Intenta migrar datos legacy si existen
     * @returns {Object} Objeto de datos inicializado
     */
    initialize() {
        const data = JSON.parse(JSON.stringify(DEFAULT_SCHEMA)); // Deep copy
        data.user.joinedDate = Date.now();

        // Migrar datos legacy si existen (localStorage antiguo)
        const oldUser = localStorage.getItem('netLearnUser');
        if (oldUser) {
            data.user.name = oldUser;
        }

        // Podríamos intentar migrar puntos/racha si estaban sueltos, pero 
        // asumiremos un reinicio limpio para garantizar consistencia si no hay estructura previa.

        this.data = data;
        this.save();
        return data;
    }

    // --- User Methods ---

    /**
     * Obtiene el nombre del usuario actual
     * @returns {string|null} Nombre de usuario o null si no hay sesión
     */
    getUserName() {
        return this.data.user.name;
    }

    setUserName(name) {
        this.data.user.name = name;
        this.data.user.joinedDate = this.data.user.joinedDate || Date.now();
        this.save();
    }

    /**
     * Cierra la sesión del usuario actual y resetea la base de datos
     */
    logout() {
        // Opción A: Borrar todo (Reset completo)
        // Opción B: Solo borrar usuario (Mantener progreso anónimo? No tiene sentido)
        // Vamos a hacer un reset completo de la DB para el nuevo usuario
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem('netLearnUser'); // Legacy cleanup
        this.data = this.initialize();
    }

    // --- Stats Methods ---

    /**
     * Obtiene el objeto de estadísticas del usuario
     * @returns {Object} Stats {points, streak, lives, nextLifeRegen, lastLoginDate}
     */
    getStats() {
        return this.data.stats;
    }

    /**
     * Añade puntos al total del usuario
     * @param {number} amount - Cantidad de puntos a añadir
     * @returns {number} Total de puntos después de la adición
     */
    addPoints(amount) {
        this.data.stats.points += amount;
        this.save();
        return this.data.stats.points;
    }

    /**
     * Añade Nodos al saldo del usuario.
     * @param {number} amount - Cantidad de Nodos a añadir
     * @returns {number} Total de Nodos después de la adición
     */
    addNodes(amount) {
        if (this.data.stats.nodes === undefined) this.data.stats.nodes = 500;
        this.data.stats.nodes += amount;
        this.save();
        return this.data.stats.nodes;
    }

    /**
     * Gasta Nodos del saldo del usuario.
     * @param {number} amount - Cantidad de Nodos a gastar
     * @returns {{ success: boolean, remaining: number }} Resultado de la operación
     */
    spendNodes(amount) {
        if (this.data.stats.nodes === undefined) this.data.stats.nodes = 500;
        if (this.data.stats.nodes < amount) {
            return { success: false, remaining: this.data.stats.nodes };
        }
        this.data.stats.nodes -= amount;
        this.save();
        return { success: true, remaining: this.data.stats.nodes };
    }

    /**
     * Actualiza la racha de días consecutivos del usuario
     * Incrementa si el login es consecutivo, resetea si se saltó un día
     */
    updateStreak() {
        const today = new Date().toISOString().split('T')[0];
        const lastLogin = this.data.stats.lastLoginDate;

        if (lastLogin !== today) {
            // Lógica simple de racha: si ayer no se conectó, resetear?
            // Por simplicidad, solo incrementamos si es un día nuevo consecutivo.
            // Para este prototipo, simplemente marcamos login hoy.
            // Una implementación real verificaría si lastLogin == yesterday.

            // Si lastLogin fue ayer, +1 racha.
            // Si lastLogin fue antes de ayer, reset a 1.
            // Si lastLogin es null, racha 1.

            if (!lastLogin) {
                this.data.stats.streak = 1;
            } else {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toISOString().split('T')[0];

                if (lastLogin === yesterdayStr) {
                    this.data.stats.streak++;
                } else {
                    this.data.stats.streak = 1;
                }
            }

            this.data.stats.lastLoginDate = today;
            this.save();
        }
    }

    // --- Lives Methods ---

    getLives() {
        return this.data.stats.lives;
    }

    deductLife() {
        if (this.data.stats.lives > 0) {
            this.data.stats.lives--;
            if (this.data.stats.lives < 5 && !this.data.stats.nextLifeRegen) {
                this.data.stats.nextLifeRegen = Date.now() + (30 * 60 * 1000);
            }
            this.save();
            return true;
        }
        return false;
    }

    regenerateLife() {
        if (this.data.stats.lives < 5) {
            this.data.stats.lives++;
            this.data.stats.nextLifeRegen = (this.data.stats.lives < 5) ? Date.now() + (30 * 60 * 1000) : null;
            this.save();
            return true;
        }
        return false;
    }

    setNextLifeRegen(timestamp) {
        this.data.stats.nextLifeRegen = timestamp;
        this.save();
    }

    // --- Progress Methods ---

    isLessonCompleted(lessonId) {
        return this.data.progress.completedLessons.includes(lessonId);
    }

    completeLesson(lessonId) {
        if (!this.isLessonCompleted(lessonId)) {
            this.data.progress.completedLessons.push(lessonId);
            this.save();
            return true;
        }
        return false;
    }

    // --- Plan / Premium ---

    /**
     * Obtiene el plan actual del usuario
     * @returns {'free'|'pro'}
     */
    getPlan() {
        return this.data.user.plan || 'free';
    }

    /**
     * Cambia el plan del usuario
     * @param {'free'|'pro'} plan
     */
    setPlan(plan) {
        this.data.user.plan = plan;
        this.save();
    }

    /**
     * Verifica si el usuario tiene plan Pro activo
     * @returns {boolean}
     */
    isPro() {
        return this.getPlan() === 'pro';
    }

    // --- Placement Test ---

    hasTakenPlacementTest() {
        return this.data.user.hasTakenPlacementTest;
    }

    setPlacementTestStatus(status) {
        this.data.user.hasTakenPlacementTest = status;
        this.save();
    }
}

// Export singleton instance
const DB = new LocalDB();
