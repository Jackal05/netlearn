/**
 * functions/lessons-meta.js — Metadata de lecciones para validación server-side
 * ─────────────────────────────────────────────────────────────────────────────
 * GENERADO AUTOMÁTICAMENTE desde lessons.js. No editar a mano.
 * Para regenerar: node scripts/gen-lessons-meta.js
 * ─────────────────────────────────────────────────────────────────────────────
 */

// Nodos otorgados al completar una lección (fijo, igual que el cliente).
const NODES_PER_LESSON = 50;

// { [lessonId]: { module, maxPoints, requiresPro } }
const LESSON_META = {
  "1": {
    "module": 1,
    "maxPoints": 50,
    "requiresPro": false
  },
  "2": {
    "module": 1,
    "maxPoints": 50,
    "requiresPro": false
  },
  "3": {
    "module": 1,
    "maxPoints": 50,
    "requiresPro": false
  },
  "4": {
    "module": 1,
    "maxPoints": 50,
    "requiresPro": false
  },
  "5": {
    "module": 2,
    "maxPoints": 30,
    "requiresPro": false
  },
  "6": {
    "module": 2,
    "maxPoints": 30,
    "requiresPro": false
  },
  "7": {
    "module": 2,
    "maxPoints": 30,
    "requiresPro": false
  },
  "8": {
    "module": 2,
    "maxPoints": 30,
    "requiresPro": false
  },
  "9": {
    "module": 3,
    "maxPoints": 30,
    "requiresPro": false
  },
  "10": {
    "module": 3,
    "maxPoints": 30,
    "requiresPro": false
  },
  "11": {
    "module": 3,
    "maxPoints": 30,
    "requiresPro": false
  },
  "12": {
    "module": 4,
    "maxPoints": 30,
    "requiresPro": false
  },
  "13": {
    "module": 4,
    "maxPoints": 30,
    "requiresPro": false
  },
  "14": {
    "module": 4,
    "maxPoints": 30,
    "requiresPro": false
  },
  "15": {
    "module": 4,
    "maxPoints": 30,
    "requiresPro": false
  }
};

// { [moduleNum]: [lessonId, ...] }
const MODULE_LESSONS = {
  "1": [
    1,
    2,
    3,
    4
  ],
  "2": [
    5,
    6,
    7,
    8
  ],
  "3": [
    9,
    10,
    11
  ],
  "4": [
    12,
    13,
    14,
    15
  ]
};

module.exports = { NODES_PER_LESSON, LESSON_META, MODULE_LESSONS };
