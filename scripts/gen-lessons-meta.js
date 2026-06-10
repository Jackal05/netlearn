/**
 * scripts/gen-lessons-meta.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Genera functions/lessons-meta.js a partir de lessons.js para que las Cloud
 * Functions de economía validen lessonId, acoten puntos y conozcan los módulos
 * SIN duplicar a mano el contenido de las lecciones.
 *
 * Uso:  node scripts/gen-lessons-meta.js
 * ─────────────────────────────────────────────────────────────────────────────
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'lessons.js'), 'utf8'), sandbox);
const lessons = vm.runInContext('lessons', sandbox);

const meta = {};
const moduleLessons = {};
for (const l of lessons) {
    // Ejercicios que otorgan puntos = no-theory. Cada acierto da +10 (ver game.js).
    const scoring = l.exercises.filter(e => e.type !== 'theory').length;
    const maxPoints = scoring * 10;
    const moduleNum = /\b1\b/.test(l.module) ? 1 : /\b2\b/.test(l.module) ? 2 : /\b3\b/.test(l.module) ? 3 : 4;
    meta[l.id] = { module: moduleNum, maxPoints, requiresPro: !!l.requiresPro };
    (moduleLessons[moduleNum] = moduleLessons[moduleNum] || []).push(l.id);
}

const NODES_PER_LESSON = 50;

const out = `/**
 * functions/lessons-meta.js — Metadata de lecciones para validación server-side
 * ─────────────────────────────────────────────────────────────────────────────
 * GENERADO AUTOMÁTICAMENTE desde lessons.js. No editar a mano.
 * Para regenerar: node scripts/gen-lessons-meta.js
 * ─────────────────────────────────────────────────────────────────────────────
 */

// Nodos otorgados al completar una lección (fijo, igual que el cliente).
const NODES_PER_LESSON = ${NODES_PER_LESSON};

// { [lessonId]: { module, maxPoints, requiresPro } }
const LESSON_META = ${JSON.stringify(meta, null, 2)};

// { [moduleNum]: [lessonId, ...] }
const MODULE_LESSONS = ${JSON.stringify(moduleLessons, null, 2)};

module.exports = { NODES_PER_LESSON, LESSON_META, MODULE_LESSONS };
`;

fs.writeFileSync(path.join(ROOT, 'functions/lessons-meta.js'), out);
console.log('Generado functions/lessons-meta.js —', Object.keys(meta).length, 'lecciones,',
    Object.entries(moduleLessons).map(([m, ids]) => `M${m}=${ids.length}`).join(' '));
