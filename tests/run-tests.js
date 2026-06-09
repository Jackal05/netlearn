/**
 * tests/run-tests.js — NetLearn
 * ─────────────────────────────────────────────────────────────────────────────
 * Suite de pruebas sin dependencias (solo Node.js incorporado).
 * Carga los módulos frontend en un sandbox `vm` con stubs del navegador y de
 * Firebase, y verifica la lógica pura: sanitización XSS, vidas, racha,
 * nodos/puntos, payload de Firestore e integridad del contenido de lecciones.
 *
 * Uso:  node tests/run-tests.js
 * ─────────────────────────────────────────────────────────────────────────────
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

// ─── Mini framework ───────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
    try {
        fn();
        passed++;
        console.log(`  ✔ ${name}`);
    } catch (e) {
        failed++;
        failures.push({ name, error: e });
        console.log(`  ✘ ${name}\n      → ${e.message}`);
    }
}

function assert(cond, msg) {
    if (!cond) throw new Error(msg || 'assertion failed');
}

function assertEqual(actual, expected, msg) {
    if (actual !== expected) {
        throw new Error(`${msg || 'assertEqual'}: esperado ${JSON.stringify(expected)}, obtenido ${JSON.stringify(actual)}`);
    }
}

// ─── Sandbox con stubs de navegador y Firebase ───────────────────────────────

function makeStorage() {
    const store = new Map();
    return {
        getItem: k => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: k => store.delete(k),
        key: i => [...store.keys()][i] ?? null,
        get length() { return store.size; },
        _store: store,
    };
}

function makeSandbox() {
    const noopEl = {
        style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        addEventListener() {}, setAttribute() {}, appendChild() {},
        innerHTML: '', textContent: '', value: '', disabled: false, dataset: {},
        querySelectorAll: () => [], querySelector: () => null,
    };
    const documentStub = {
        addEventListener() {},
        getElementById: () => null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: () => ({ ...noopEl }),
        body: { ...noopEl },
    };
    const sandbox = {
        console,
        Date,
        Math,
        JSON,
        Promise,
        setTimeout: (fn) => 0,   // no ejecutar timers en tests
        clearTimeout() {},
        setInterval: () => 0,
        clearInterval() {},
        URLSearchParams,
        RegExp,
        document: documentStub,
        localStorage: makeStorage(),
        sessionStorage: makeStorage(),
        location: { hostname: 'test.local', search: '', pathname: '/' },
        navigator: { userAgent: 'test' },
        CustomEvent: class CustomEvent { constructor(type, opts) { this.type = type; this.detail = opts?.detail; } },
        firebase: {
            functions: () => ({ httpsCallable: () => async () => ({ data: {} }) }),
            firestore: Object.assign(() => ({}), {
                FieldValue: { arrayUnion: (...args) => ({ __op: 'arrayUnion', values: args }) },
                CACHE_SIZE_UNLIMITED: -1,
            }),
            auth: Object.assign(() => ({}), { GoogleAuthProvider: class {} }),
        },
        auth: { onAuthStateChanged() {}, currentUser: null },
        db: { collection: () => ({ doc: () => ({}) }) },
    };
    sandbox.window = sandbox;
    sandbox.window.addEventListener = () => {};
    sandbox.window.dispatchEvent = () => {};
    sandbox.window.matchMedia = () => ({ matches: false });
    vm.createContext(sandbox);
    return sandbox;
}

function loadScript(sandbox, file) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(code, sandbox, { filename: file });
}

// ─── Carga de módulos ─────────────────────────────────────────────────────────

const sb = makeSandbox();
loadScript(sb, 'app.js');              // escapeHTML
loadScript(sb, 'firebase-service.js'); // FirebaseDB / DB
loadScript(sb, 'lessons.js');          // lessons[]
loadScript(sb, 'game.js');             // sanitizeTheoryHTML
loadScript(sb, 'auth.js');             // getPasswordStrength
loadScript(sb, 'placement.js');        // PLACEMENT_QUESTIONS
loadScript(sb, 'achievements.js');     // ACHIEVEMENTS

// Las declaraciones const/class de los scripts viven en el entorno léxico del
// contexto (no en el objeto global del sandbox) — se extraen evaluándolas.
const ref = (name) => vm.runInContext(name, sb);
const FirebaseDB = ref('FirebaseDB');
const lessons = ref('lessons');
const PLACEMENT_QUESTIONS = ref('PLACEMENT_QUESTIONS');
const ACHIEVEMENTS = ref('ACHIEVEMENTS');

// ═══ 1. escapeHTML ═══════════════════════════════════════════════════════════

console.log('\n— escapeHTML —');

test('escapa los 5 caracteres peligrosos', () => {
    assertEqual(sb.escapeHTML(`<img src="x" onerror='a&b'>`),
        '&lt;img src=&quot;x&quot; onerror=&#039;a&amp;b&#039;&gt;');
});

test('tolera null/undefined', () => {
    assertEqual(sb.escapeHTML(null), '');
    assertEqual(sb.escapeHTML(undefined), '');
});

// ═══ 2. sanitizeTheoryHTML (fallback sin DOMPurify) ═════════════════════════

console.log('\n— sanitizeTheoryHTML (fallback) —');

test('conserva etiquetas permitidas', () => {
    const out = sb.sanitizeTheoryHTML('<p>Hola <strong>mundo</strong></p>');
    assertEqual(out, '<p>Hola <strong>mundo</strong></p>');
});

test('elimina atributos de etiquetas permitidas (XSS via handler)', () => {
    const out = sb.sanitizeTheoryHTML(`<span onmouseover="alert(1)">hola</span>`);
    assertEqual(out, '<span>hola</span>');
});

test('escapa etiquetas no permitidas', () => {
    const out = sb.sanitizeTheoryHTML('<script>alert(1)</script>');
    assert(!out.includes('<script>'), `script no escapado: ${out}`);
});

test('escapa <img onerror>', () => {
    const out = sb.sanitizeTheoryHTML('<img src=x onerror=alert(1)>');
    assert(!out.includes('<img'), `img no escapado: ${out}`);
});

test('escapa <iframe> y <object>', () => {
    for (const tag of ['<iframe src=x>', '<object data=x>']) {
        const out = sb.sanitizeTheoryHTML(tag);
        assert(out.startsWith('&lt;'), `${tag} no escapado: ${out}`);
    }
});

// ═══ 3. getPasswordStrength ══════════════════════════════════════════════════

console.log('\n— getPasswordStrength —');

test('vacía → score 0', () => {
    assertEqual(sb.getPasswordStrength('').score, 0);
});

test('solo minúsculas cortas → score 0 reglas', () => {
    const { rules } = sb.getPasswordStrength('abc');
    assert(!rules.len && !rules.upper && !rules.num && !rules.special, 'reglas incorrectas');
});

test('contraseña completa → score 4', () => {
    assertEqual(sb.getPasswordStrength('Abcdef1!').score, 4);
});

// ═══ 4. FirebaseDB: vidas, nodos, puntos, racha ══════════════════════════════

console.log('\n— FirebaseDB —');

function freshDB() {
    const DB = new FirebaseDB();
    DB._uid = 'test-uid';
    return DB;
}

test('spendNodes rechaza saldo insuficiente', () => {
    const DB = freshDB();
    DB.data.stats.nodes = 100;
    const r = DB.spendNodes(200);
    assertEqual(r.success, false);
    assertEqual(DB.data.stats.nodes, 100, 'el saldo no debe cambiar');
});

test('spendNodes descuenta correctamente', () => {
    const DB = freshDB();
    DB.data.stats.nodes = 500;
    const r = DB.spendNodes(200);
    assertEqual(r.success, true);
    assertEqual(r.remaining, 300);
});

test('addPoints aplica multiplicador x2 activo', () => {
    const DB = freshDB();
    DB.data.inventory.xpMultiplierActiveUntil = Date.now() + 1000 * 60;
    const r = DB.addPoints(50);
    assertEqual(r.added, 100);
});

test('addPoints sin multiplicador', () => {
    const DB = freshDB();
    DB.data.inventory.xpMultiplierActiveUntil = Date.now() - 1000;
    const r = DB.addPoints(50);
    assertEqual(r.added, 50);
});

test('deductLife inicia el timer de regeneración', () => {
    const DB = freshDB();
    DB.data.stats.lives = 5;
    DB.deductLife();
    assertEqual(DB.data.stats.lives, 4);
    assert(DB.data.stats.nextLifeRegen > Date.now(), 'nextLifeRegen no establecido');
});

test('syncOfflineLives regenera vidas acumuladas offline', () => {
    const DB = freshDB();
    DB.data.stats.lives = 1;
    // El timer venció hace 65 min → 30min/vida: pasaron 95min desde el inicio → 3 vidas
    DB.data.stats.nextLifeRegen = Date.now() - 65 * 60 * 1000;
    DB.syncOfflineLives();
    assertEqual(DB.data.stats.lives, 4);
    assert(DB.data.stats.nextLifeRegen > Date.now(), 'debe quedar timer para la 5ª vida');
});

test('syncOfflineLives tope en 5 vidas', () => {
    const DB = freshDB();
    DB.data.stats.lives = 4;
    DB.data.stats.nextLifeRegen = Date.now() - 10 * 60 * 60 * 1000;
    DB.syncOfflineLives();
    assertEqual(DB.data.stats.lives, 5);
    assertEqual(DB.data.stats.nextLifeRegen, null);
});

test('getEffectiveStreak: hoy sincronizado → racha intacta', () => {
    const DB = freshDB();
    DB.data.stats.streak = 7;
    DB.data.stats.lastLoginDate = new Date().toISOString().split('T')[0];
    assertEqual(DB.getEffectiveStreak(), 7);
});

test('getEffectiveStreak: ayer → racha intacta', () => {
    const DB = freshDB();
    DB.data.stats.streak = 7;
    DB.data.stats.lastLoginDate = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    assertEqual(DB.getEffectiveStreak(), 7);
});

test('getEffectiveStreak: 3 días sin entrar y sin congeladores → 0', () => {
    const DB = freshDB();
    DB.data.stats.streak = 7;
    DB.data.inventory.streakFreezes = 0;
    DB.data.stats.lastLoginDate = new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0];
    assertEqual(DB.getEffectiveStreak(), 0);
});

test('getEffectiveStreak: 3 días sin entrar con 2 congeladores → intacta', () => {
    const DB = freshDB();
    DB.data.stats.streak = 7;
    DB.data.inventory.streakFreezes = 2;
    DB.data.stats.lastLoginDate = new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0];
    assertEqual(DB.getEffectiveStreak(), 7);
});

test('claimAchievement impide doble reclamo', () => {
    const DB = freshDB();
    DB.data.stats.nodes = 0;
    assertEqual(DB.claimAchievement('a1', 100), true);
    assertEqual(DB.data.stats.nodes, 100);
    assertEqual(DB.claimAchievement('a1', 100), false, 'segundo reclamo debe fallar');
    assertEqual(DB.data.stats.nodes, 100, 'no debe acreditar dos veces');
});

test('completeLesson es idempotente', () => {
    const DB = freshDB();
    assertEqual(DB.completeLesson(1), true);
    assertEqual(DB.completeLesson(1), false);
    assertEqual(DB.data.progress.completedLessons.filter(x => x === 1).length, 1);
});

test('_mergeWithDefault preserva placementUnlockedLessons y claimedAchievements', () => {
    const DB = freshDB();
    const merged = DB._mergeWithDefault({
        user: { name: 'x' },
        stats: { points: 10 },
        progress: { completedLessons: [1], placementUnlockedLessons: [2, 3], claimedAchievements: ['a'] },
    });
    assertEqual(JSON.stringify(merged.progress.placementUnlockedLessons), '[2,3]');
    assertEqual(JSON.stringify(merged.progress.claimedAchievements), '["a"]');
    assertEqual(merged.stats.nodes, 500, 'defaults aplicados');
});

test('_buildUpdatePayload NUNCA incluye campos del servidor (plan, proExpiresAt…)', () => {
    const DB = freshDB();
    DB.data.user.plan = 'pro';
    DB.data.user.proExpiresAt = Date.now() + 99999;
    DB.data.progress.completedLessons = [1, 2];
    const payload = DB._buildUpdatePayload();
    const keys = Object.keys(payload).join(',');
    for (const banned of ['plan', 'proSince', 'proExpiresAt', 'productId', 'paymentProvider', 'paypalSubscriptionId', 'joinedDate']) {
        assert(!keys.includes(banned), `el payload no debe contener ${banned}`);
    }
    assertEqual(payload['progress.completedLessons'].__op, 'arrayUnion', 'progreso debe usar arrayUnion');
});

test('isPro: plan pro expirado → false', () => {
    const DB = freshDB();
    DB.data.user.plan = 'pro';
    DB.data.user.proExpiresAt = Date.now() - 1000;
    assertEqual(DB.isPro(), false);
});

test('isPro: plan pro legacy sin expiración → true', () => {
    const DB = freshDB();
    DB.data.user.plan = 'pro';
    DB.data.user.proExpiresAt = null;
    assertEqual(DB.isPro(), true);
});

// ═══ 5. Integridad del contenido (lessons.js / placement.js) ═════════════════

console.log('\n— Integridad del contenido —');

test('IDs de lecciones únicos', () => {
    const ids = lessons.map(l => l.id);
    assertEqual(new Set(ids).size, ids.length, 'hay IDs duplicados');
});

test('multiple-choice: correctAnswer dentro del rango de opciones', () => {
    for (const l of lessons) {
        l.exercises.forEach((ex, i) => {
            if (ex.type === 'multiple-choice' || ex.type === 'multiple_choice') {
                assert(Array.isArray(ex.options) && ex.options.length >= 2,
                    `lección ${l.id} ej.${i}: opciones inválidas`);
                assert(Number.isInteger(ex.correctAnswer) && ex.correctAnswer >= 0 && ex.correctAnswer < ex.options.length,
                    `lección ${l.id} ej.${i}: correctAnswer fuera de rango (${ex.correctAnswer})`);
            }
        });
    }
});

test('input: correctAnswer es string no vacío', () => {
    for (const l of lessons) {
        l.exercises.forEach((ex, i) => {
            if (ex.type === 'input') {
                assert(typeof ex.correctAnswer === 'string' && ex.correctAnswer.trim().length > 0,
                    `lección ${l.id} ej.${i}: correctAnswer inválido`);
            }
        });
    }
});

test('theory: contenido presente y sin etiquetas fuera del allowlist', () => {
    for (const l of lessons) {
        l.exercises.forEach((ex, i) => {
            if (ex.type === 'theory') {
                const text = ex.content?.text || ex.content || '';
                assert(String(text).trim().length > 0, `lección ${l.id} ej.${i}: teoría vacía`);
                const sanitized = sb.sanitizeTheoryHTML(String(text));
                assert(!sanitized.includes('&lt;'),
                    `lección ${l.id} ej.${i}: la teoría contiene etiquetas fuera del allowlist (se mostrarían escapadas)`);
            }
        });
    }
});

test('placement: índice correcto dentro del rango', () => {
    for (const q of PLACEMENT_QUESTIONS) {
        assert(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length,
            `pregunta "${q.question}" con índice fuera de rango`);
    }
});

test('achievements: condition y progressFn no lanzan con datos por defecto', () => {
    const DB = freshDB();
    for (const a of ACHIEVEMENTS) {
        const cond = a.condition(DB.data.stats, DB.data.progress);
        assertEqual(typeof cond, 'boolean', `condition de ${a.id} no devuelve boolean`);
        if (a.progressFn) {
            const p = a.progressFn(DB.data.stats, DB.data.progress);
            assert(p && typeof p.value === 'number' && typeof p.max === 'number' && p.max > 0,
                `progressFn de ${a.id} inválida`);
        }
    }
});

// ═══ Resultado ═══════════════════════════════════════════════════════════════

console.log(`\n${'═'.repeat(60)}`);
console.log(`Resultado: ${passed} pasaron, ${failed} fallaron`);
if (failed > 0) {
    process.exitCode = 1;
}
