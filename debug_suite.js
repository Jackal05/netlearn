/**
 * NetLearn Debug Suite
 * Herramienta de pruebas automatizadas para detectar fallos en tiempo real.
 * 
 * Uso:
 * 1. Abrir la consola del navegador (F12)
 * 2. Copiar y pegar este script (o cargarlo si está incluido)
 * 3. Ejecutar: NetLearnDebug.runAll()
 */

const NetLearnDebug = {
    results: [],

    log(msg, type = 'info') {
        const styles = {
            info: 'color: #3b82f6; font-weight: bold;',
            success: 'color: #22c55e; font-weight: bold;',
            error: 'color: #ef4444; font-weight: bold; background: #fee2e2; padding: 2px 4px; border-radius: 4px;',
            header: 'color: #1e293b; font-size: 14px; font-weight: 800; border-bottom: 2px solid #cbd5e1; padding-bottom: 4px; margin-top: 10px;'
        };
        console.log(`%c[NetLearn Debug] ${msg}`, styles[type]);
    },

    assert(condition, description) {
        if (condition) {
            this.log(`✅ PASS: ${description}`, 'success');
            this.results.push({ test: description, status: 'pass' });
        } else {
            this.log(`❌ FAIL: ${description}`, 'error');
            this.results.push({ test: description, status: 'fail' });
        }
    },

    async runAll() {
        this.results = [];
        this.log('Iniciando Suite de Pruebas...', 'header');

        await this.testLoginConsistency();
        await this.testDeepCopy();
        await this.testLivesDeduction();
        await this.testProgressPersistence();

        this.printSummary();
    },

    async testProgressPersistence() {
        this.log('--- Test: Protección de Progreso (Safeguard) ---', 'header');

        const testEmail = "safeguard@test.com";

        // 1. Setup Initial State with Progress
        const userWithProgress = {
            user: { name: "Safeguard User", email: testEmail, password: "123" },
            stats: { points: 100 },
            progress: { completedLessons: [1, 2], unlockedModules: [0, 1] },
            meta: { version: 1 }
        };

        // Directly manipulate DB to simulate existing user
        let users = DB.getUsersDB();
        users = users.filter(u => u.user.email !== testEmail); // Clean start
        users.push(userWithProgress);
        DB.saveUsersDB(users);

        // 2. Simulate "Empty" Update (e.g. erratic save)
        const emptyUpdate = {
            user: { name: "Safeguard User", email: testEmail, password: "123" },
            stats: { points: 0 }, // Should rely on max logic or be overwritten? Logic says max points
            progress: { completedLessons: [], unlockedModules: [0] }, // DANGER: Empty progress
            meta: { version: 1 }
        };

        // Trigger the safeguard
        DB.updateUserInDB(emptyUpdate);

        // 3. Verify Persistence
        const updatedUsers = DB.getUsersDB();
        const savedUser = updatedUsers.find(u => u.user.email === testEmail);

        this.assert(savedUser.progress.completedLessons.length === 2, "Progress should NOT be wiped");
        this.assert(savedUser.progress.completedLessons.includes(1), "Lesson 1 should remain completed");

        // Cleanup
        users = DB.getUsersDB().filter(u => u.user.email !== testEmail);
        DB.saveUsersDB(users);
        this.log('🧹 Limpieza de prueba de persistencia completada', 'info');
    },

    async testLoginConsistency() {
        this.log('--- Test: Consistencia de Login ---', 'header');

        // 1. Backup Current Session
        const currentUser = DB.data.user;
        const currentStats = DB.data.stats;
        this.log(`ℹ️ Respaldo de sesión actual: ${currentUser ? currentUser.email : 'Ninguna'}`, 'info');

        // Setup mock user
        const testEmail = "debug@test.com";
        const testUser = "DebugUser";

        // Clean previous
        const users = DB.getUsersDB();
        const cleanUsers = users.filter(u => u.user.email !== testEmail);
        DB.saveUsersDB(cleanUsers);

        // Register
        DB.registerUser(testUser, testEmail, "password123");

        // Try weird casing login
        const loginResult = DB.loginUser("DeBuGuSeR", "password123-WRONG"); // Wrong pass
        this.assert(loginResult.success === false, "Login should fail with wrong password");

        const loginSuccess = DB.loginUser(testEmail.toUpperCase(), "password123");
        this.assert(loginSuccess.success === true, "Login should succeed with UPPERCASE email");
        this.assert(DB.data.user.email === testEmail, "User data should match original email");

        // 2. Restore Original Session
        if (currentUser) {
            DB.data.user = currentUser;
            DB.data.stats = currentStats;
            DB.save();
            this.log('🔄 Sesión original restaurada', 'success');
        } else {
            // If no user was logged in, clear the debug user
            DB.logout();
            this.log('🧹 Limpieza de usuario de prueba completada', 'info');
        }
    },

    async testDeepCopy() {
        this.log('--- Test: Aislamiento de Estado (Deep Copy) ---', 'header');

        if (typeof structuredClone !== 'function') {
            this.log('⚠️ structuredClone no disponible en este entorno', 'error');
            return;
        }

        const originalLesson = lessons[0];
        const copy = structuredClone(originalLesson);

        // Mutate copy
        copy.title = "MUTATED TITLE";
        copy.exercises[0].answered = true;

        // Check original
        this.assert(originalLesson.title !== "MUTATED TITLE", "Original title should NOT change");
        this.assert(originalLesson.exercises[0].answered === undefined, "Original exercise should NOT be modified");
    },

    async testLivesDeduction() {
        this.log('--- Test: Deducción de Vidas ---', 'header');

        // Set lives to 5
        DB.data.stats.lives = 5;
        DB.save();

        DB.deductLife();

        this.assert(DB.getStats().lives === 4, "Lives should decrease by 1");

        // Test regeneration timer setup
        const stats = DB.getStats();
        this.assert(stats.nextLifeRegen !== null, "Regeneration timer should be set");
    },

    printSummary() {
        this.log('--- Resumen Final ---', 'header');
        const passed = this.results.filter(r => r.status === 'pass').length;
        const failed = this.results.filter(r => r.status === 'fail').length;

        console.table(this.results);

        if (failed === 0) {
            this.log(`🎉 TODOS LOS TEST PASARON (${passed}/${this.results.length})`, 'success');
        } else {
            this.log(`⚠️ SE ENCONTRARON FALLOS (${failed} fallos)`, 'error');
        }
    }
};

// Auto-expose to window
window.NetLearnDebug = NetLearnDebug;

