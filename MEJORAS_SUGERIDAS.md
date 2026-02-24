# 🚀 Mejoras Sugeridas — NetLearn

> Documento generado el 23 de febrero de 2026
> Basado en el análisis de la versión 1.3 del proyecto

---

## 🔴 Prioridad Alta — Impacto Crítico

| # | Mejora | Por qué es importante |
|---|--------|----------------------|
| 1 | **Eliminar `db.js`** o marcarlo explícitamente como legacy | Ahora mismo coexisten dos sistemas de BD — puede haber conflictos de la variable `DB` |
| 2 | **Proteger el plan Pro en el servidor** | El código promocional está visible en el fuente. Cualquiera puede activar Pro gratis |
| 3 | **Actualizar el README** | Dice que usa LocalStorage, pero ya usa Firebase. El árbol de archivos está desactualizado |

---

## 🟡 Prioridad Media — Calidad y Crecimiento

| # | Mejora | Esfuerzo estimado |
|---|--------|-------------------|
| 4 | **Dividir `app.js`** (3000 líneas) en módulos: `auth.js`, `game.js`, `store.js`, `profile.js` | 2–3 días |
| 5 | **Service Worker** para soporte offline y que sea instalable como PWA | 1 día |
| 6 | **Sistema de logros/badges** | 2–3 días |
| 7 | **Nuevos tipos de ejercicios**: drag & drop (ordenar capas OSI), matching (protocolo ↔ puerto) | 3–5 días |

---

## 🟢 Prioridad Baja — Diferenciadores

| # | Mejora | Beneficio |
|---|--------|-----------|
| 8 | **Gráficos de progreso** con Chart.js (puntos por día, precisión, radar por módulo) | Motivación visual |
| 9 | **Leaderboard global** via Firestore | Competitividad |
| 10 | **Integración real con Stripe** | Monetización real |
| 11 | **Spaced Repetition (SM-2)** para repasar conceptos olvidados | Retención de aprendizaje |
| 12 | **Avatar + personalización de perfil** | Engagement y retención |

---

## 📌 Recomendación para Empezar

Comenzar por los puntos **#1 (eliminar db.js)** y **#4 (modularizar app.js)** porque:
- Son mejoras internas que no requieren diseño nuevo ni dependencias externas.
- Reducen la deuda técnica y hacen que todo lo demás sea más fácil de implementar después.
- El riesgo de break es bajo con un buen proceso de refactor incremental.
