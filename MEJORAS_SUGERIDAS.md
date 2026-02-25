# 🚀 Mejoras Sugeridas — NetLearn

> Última actualización: 25 de febrero de 2026 · v1.4

---

## ✅ Completado

| # | Mejora | Estado |
|---|--------|--------|
| 1 | Eliminar `db.js` / migrar a Firebase | ✅ Completado |
| 2 | Proteger plan Pro en servidor (CF + Firestore Rules) | ✅ Completado |
| 3 | Actualizar README | ✅ Completado |
| 4 | Dividir `app.js` en módulos | ✅ Completado — 9 módulos |
| 5 | Verificación de correo electrónico | ✅ Completado — CF + gate de acceso |
| 6 | Validación en tiempo real de nombre/email | ✅ Completado — debounce 700ms |
| 7 | Bug `unlockModule()` marcaba como completadas | ✅ Corregido |
| 8 | Modo oscuro consistente (variables CSS + modales) | ✅ Completado |

---

## 🔴 Prioridad Alta — Pendiente

| # | Mejora | Por qué es urgente |
|---|--------|--------------------|
| A | **DOMPurify** en ejercicios de teoría | El HTML de teoría se inyecta sin sanitizar. Si el contenido viene de Firestore/CMS en el futuro, es XSS directo |
| B | **Página 404 personalizada** | Routes inválidas muestran el error default de Firebase en lugar de una página de marca |

---

## 🟡 Prioridad Media — Crecimiento

| # | Mejora | Esfuerzo |
|---|--------|----------|
| C | **Nuevos tipos de ejercicios** — drag & drop (capas OSI), matching (protocolo ↔ puerto) | 3–5 días |
| D | **Leaderboard global** — query Firestore por `stats.points`, top 20 | 1 día |
| E | **Sistema de logros/badges** — almacenados en `progress.achievements[]` | 2–3 días |
| F | **Service Worker (PWA)** — cache offline de assets estáticos, instalable | 1 día |
| G | **Modo oscuro consistente en modales de pago** — algunos colores en `store.js` aún son inline | 2–3h |

---

## 🟢 Prioridad Baja — Diferenciadores

| # | Mejora | Beneficio |
|---|--------|-----------|
| H | **Gráficos de progreso** con Chart.js (puntos por día, precisión por módulo) | Motivación visual |
| I | **Spaced Repetition (SM-2)** para repasar conceptos olvidados | Retención de aprendizaje |
| J | **Avatar + personalización de perfil** (10–15 avatares predefinidos) | Engagement |
| K | **Notificaciones push** para racha diaria | Retención de usuarios |
| L | **Soporte i18n** (inglés como mínimo) | Expansión geográfica |

---

## 📌 Recomendación para continuar

El próximo paso más impactante y rápido es **#D (Leaderboard)** — los datos ya están en Firestore y solo requiere una query + UI. Estimado: 1 día de trabajo.

Después, **#C (nuevos ejercicios)** es lo que más diferencia pedagógicamente la plataforma de competidores.
