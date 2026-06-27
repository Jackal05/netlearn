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
    "maxPoints": 60,
    "requiresPro": false
  },
  "3": {
    "module": 1,
    "maxPoints": 70,
    "requiresPro": false
  },
  "4": {
    "module": 1,
    "maxPoints": 70,
    "requiresPro": false
  },
  "5": {
    "module": 1,
    "maxPoints": 70,
    "requiresPro": false
  },
  "6": {
    "module": 2,
    "maxPoints": 60,
    "requiresPro": false
  },
  "7": {
    "module": 2,
    "maxPoints": 60,
    "requiresPro": false
  },
  "8": {
    "module": 2,
    "maxPoints": 60,
    "requiresPro": false
  },
  "9": {
    "module": 2,
    "maxPoints": 50,
    "requiresPro": false
  },
  "10": {
    "module": 2,
    "maxPoints": 70,
    "requiresPro": false
  },
  "11": {
    "module": 3,
    "maxPoints": 70,
    "requiresPro": false
  },
  "12": {
    "module": 3,
    "maxPoints": 60,
    "requiresPro": false
  },
  "13": {
    "module": 3,
    "maxPoints": 60,
    "requiresPro": false
  },
  "14": {
    "module": 3,
    "maxPoints": 60,
    "requiresPro": false
  },
  "15": {
    "module": 3,
    "maxPoints": 70,
    "requiresPro": false
  },
  "16": {
    "module": 4,
    "maxPoints": 60,
    "requiresPro": false
  },
  "17": {
    "module": 4,
    "maxPoints": 60,
    "requiresPro": false
  },
  "18": {
    "module": 4,
    "maxPoints": 60,
    "requiresPro": false
  },
  "19": {
    "module": 4,
    "maxPoints": 60,
    "requiresPro": false
  }
};

// { [moduleNum]: [lessonId, ...] }
const MODULE_LESSONS = {
  "1": [
    1,
    2,
    3,
    4,
    5
  ],
  "2": [
    6,
    7,
    8,
    9,
    10
  ],
  "3": [
    11,
    12,
    13,
    14,
    15
  ],
  "4": [
    16,
    17,
    18,
    19
  ]
};

module.exports = { NODES_PER_LESSON, LESSON_META, MODULE_LESSONS };
