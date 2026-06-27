# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**NetLearn** is a gamified networking-education SPA (Duolingo-style) deployed at [netlearn.net](https://netlearn.net). Stack: Vanilla JS frontend + Firebase (Auth, Firestore, Hosting) + Cloud Functions (Node.js 22) + Stripe/PayPal para compra de **nodos** (moneda del juego).

**Modelo: 100% gratuito.** Todo el contenido es libre; no hay plan Pro/suscripciones. La única monetización es la compra opcional de paquetes de nodos con dinero real. (El plan Pro existió antes y fue retirado — ver nota en *Cloud Functions*.)

## Commands

```bash
# Install Cloud Functions dependencies
npm install --prefix functions

# Run the test suite (no dependencies — uses Node's vm to sandbox frontend modules)
node tests/run-tests.js

# Local development server (hosting only)
firebase serve

# Emulate all services locally (auth :9099, firestore :8080, functions :5001, UI :4000)
firebase emulators:start

# Emulate only functions
npm --prefix functions run serve   # or: firebase emulators:start --only functions

# Deploy
firebase deploy --only hosting
firebase deploy --only functions
firebase deploy --only firestore:rules
firebase deploy   # everything
```

No linting, bundling, or build steps — frontend is plain HTML/CSS/JS deployed as-is.

## Architecture

### Frontend (no framework, no bundler)

All JS modules are loaded via `<script>` tags in `index.html`. The single instance of `FirebaseDB` (in `firebase-service.js`) is the data layer for all modules.

**Bootstrap flow:** `app.js` → `DOMContentLoaded` → restores session → routes to auth or dashboard.

**Data flow:** All frontend reads go through `FirebaseDB.data` (in-memory cache, populated on login). Writes go through `FirebaseDB` methods which apply locally and debounce-sync to Firestore (800ms). `forceSave()` is used before operations that need guaranteed persistence.

**Module responsibilities:**
- `firebase-config.js` — Firebase SDK init (compat 10.x); exports `auth`, `db`, `functions`
- `firebase-service.js` — `FirebaseDB` singleton: cache, Firestore sync, Cloud Function calls, auth helpers
- `app.js` — Bootstrap, session resumption (from `sessionStorage`), module wiring
- `auth.js` — Registration/login/Google Sign-In, email verification gate
- `game.js` — Lesson engine, exercise rendering, lives system
- `ui.js` — Dashboard rendering, roadmap, theme toggle (dark/light persisted to `localStorage`)
- `store.js` — Pro modal, Stripe/PayPal checkout
- `profile.js` — Username change with node cost
- `lessons.js` — Static data: all 19 lessons (4 módulos: M1=5, M2=5, M3=5, M4=4) y ~190 ejercicios (Theory, MultipleChoice, Input types)
- `placement.js` — 20-question initial placement test

### FirebaseDB internals — critical non-obvious behavior

**`_buildUpdatePayload()`** deliberately omits `plan`, `joinedDate`, `proSince`, `proExpiresAt`, `productId`, `paymentProvider`, `paypalSubscriptionId` from every Firestore write. This is how the client avoids `permission-denied` errors — the Firestore rule `request.resource.data.user.plan == resource.data.user.plan` always holds because the client never touches those fields.

**`arrayUnion` for progress arrays**: `completedLessons`, `placementUnlockedLessons`, `unlockedModules`, and `claimedAchievements` are written with `FieldValue.arrayUnion(...)` so concurrent writes from multiple tabs merge instead of overwriting.

**localStorage backup** (`BACKUP_KEY = 'netlearn_data_backup'`): every `_scheduleSave()` call synchronously writes to `localStorage` before the async Firestore write. On next login, `_loadFromFirestore()` compares `backup._savedAt` against Firestore's `user.lastLogin` — if the backup is newer, it restores progress from it (preserving server-controlled fields from Firestore). The backup is deleted only after a successful Firestore write.

**Auth race condition**: `waitForDataLoaded()` must be awaited before reading `DB.data` in any post-login flow. `_fullyLoaded` is set to `true` only after `_handleAuthChange` fully completes (Firestore load + backup recovery). The loading screen calls `await DB.waitForDataLoaded()` before rendering.

**Localhost dev mode**: on `localhost`/`127.0.0.1`, `_loadFromFirestore()` forces `source: 'server'` to bypass the stale IndexedDB Firestore cache, and `enablePersistence` is skipped. Firebase Emulators are automatically connected.

**After `createUserWithEmailAndPassword`**: Firebase auto-signs-in the user, triggering `onAuthStateChanged`. Do NOT call `loginUser()` again — it would double-load Firestore data.

**`onUserCreated` latency**: the Auth trigger may not finish before the client's `onAuthStateChanged` fires. `_loadFromFirestore()` retries up to 5 times with 800ms exponential backoff waiting for the user document to appear. `claimUsername` also waits up to 6 retries for the same reason.

### Cloud Functions (`functions/index.js`, `functions/payments.js`)

All functions are in `us-central1`, runtime Node.js 22. Auth triggers (`onUserCreated`, `onUserDeleted`) **must use the v1 SDK** (`require('firebase-functions/v1')`); all other functions use the v2 SDK.

Sensitive functions use **sliding-window rate limiting** via Firestore transactions on `_rateLimits/{key}`. Key patterns:

> **NOTE (modelo gratuito):** El plan **Pro fue eliminado** — NetLearn es 100% gratuito. Se borraron `validatePlanUpgrade`, `redeemPromoCode`, `cancelSubscription`, `checkExpiredSubscriptions`, los planes de suscripción de PayPal (`initPayPalPlans`) y las ramas de suscripción de los webhooks. **Se conserva** la compra de paquetes de **nodos** con dinero real (Stripe/PayPal pago único). `isPro()` permanece en el código (devuelve `false` salvo usuarios Pro legacy con suscripción aún vigente).

- **Username login** (`loginWithUsername`): username → UID lookup → server fetches email → verifies password against Firebase REST API (`identitytoolkit.googleapis.com`, requires `WEBAPP_API_KEY` env var) → creates Custom Token → client uses `signInWithCustomToken`. Email never exposed to client.
- **Anti-replay payments** (Stripe/PayPal webhooks, `type: 'nodes'`): cada `session.id`/`order.id` se escribe atómicamente en `_usedPayments`; los duplicados se rechazan.
- **Server-side streak** (`syncStreak`): client cannot manipulate streak; server is source of truth. Consumes `inventory.streakFreezes` before resetting.
- **Atomic username claim** (`claimUsername`): transaction that reserves in `usernames` collection, deletes old name, updates `user.name`, and deducts nodes (if past 1 free change) simultaneously.
- **Compra de nodos** (`createCheckoutSession` + webhooks, en `payments.js`): pago único Stripe (`mode: 'payment'`) o PayPal Orders API. El webhook acredita `stats.nodes` de forma idempotente. PayPal Environment es `Production` (not sandbox).

**Rate limit keys pattern**: `login:{username}` (5/900s), `checkUsername:{username}` (20/60s), `checkEmail:{email}` (10/60s), `claimUsername:{uid}` (10/3600s), `pwdReset:{email}` (3/900s), `verifyEmail:{uid}` (3/600s), `leaderboard:{uid}` (15/60s), `syncStreak:{uid}` (30/600s), `checkout:{uid}` (10/600s), más las CFs de economía (`completeLesson`, `claimAch`, `purchase`). Unauthenticated endpoints also have per-IP keys (`loginIp:`, `checkEmailIp:`, `checkUsernameIp:`, `pwdResetIp:`) via `getClientIp(request)` to block enumeration/spraying across many values. `_rateLimits` docs carry an `expiresAt` **Timestamp** field — enable a Firestore TTL policy on that field (Console → TTL) so old entries self-delete.

**Anti-replay is transactional**: los webhooks de Stripe y PayPal usan `_usedPayments` (`tx.create()` / `get`-then-`set` con marca por `session.id`/`order.id`) para no acreditar nodos dos veces ante re-entregas del webhook.

**claimUsername setup-claim**: the claim made right after registration (current name matches the email-derived auto name and `nameChanges === 0`) does NOT increment `nameChanges` — the user keeps their 1 free deliberate change.

**getLeaderboard requires auth** and never returns other users' uids.

### Game Engine (game.js)

- `currentActiveLesson` is always a deep-copy (`JSON.parse(JSON.stringify(lesson))`) — never mutate `lessons[]` directly.
- Wrong answers are re-enqueued at the end of the exercises array with `isRetry: true` for review at lesson end.
- `sanitizeTheoryHTML()` uses **DOMPurify** (ALLOWED_TAGS: `b`, `strong`, `em`, `i`, `code`, `pre`, `br`, `ul`, `ol`, `li`, `p`, `h4`, `span`; ALLOWED_ATTR: none). If DOMPurify failed to load, a hardened regex fallback keeps allowed tag names but strips ALL attributes and escapes everything else.
- Lives are only deducted for non-Pro users. Pro users have `∞` lives.
- bfcache (Safari back button from payment redirect): `pageshow` with `event.persisted` forces `location.reload()` to prevent stale state.
- Post-payment polling: `store.js:checkPaymentStatus()` polls `DB._loadFromFirestore()` every 2s for up to 20s waiting for the webhook to activate Pro.

### Firestore Security

`firestore.rules` enforces that `plan`, `email`, `joinedDate`, **and all monetization fields** (`proSince`, `proExpiresAt`, `productId`, `paymentProvider`, `paypalSubscriptionId`, `lastExpiryWarningAt`, `cancelledAt`) are **immutable from the client** — only Admin SDK (Cloud Functions) can write them. Monetization fields are compared with `Map.get(field, null)` to tolerate legacy docs where they don't exist. `usernames`, `_usedPayments`, and `_rateLimits` collections block all client access (`allow read, write: if false`). `validStatsFields` caps `points`/`nodes` at 10,000,000 and `lives` at 5; `validInventoryFields` caps `streakFreezes` at 500 and bounds `xpMultiplierActiveUntil` to ≤48h in the future.

### Content Security Policy — no `unsafe-inline` for scripts

`script-src` has **no `'unsafe-inline'`** (neither the `index.html` meta tag nor the `firebase.json` header). Consequences for any new code:

- **Never** emit `onclick=`/`onchange=`/etc. attributes in HTML — static markup binds via `csp-bindings.js` (by element ID); dynamic markup (Swal modals, rendered exercises) binds inside `didOpen:` or right after setting `innerHTML` via `addEventListener` / `el.onclick = fn` (programmatic assignment is CSP-safe).
- **Never** add inline `<script>` blocks — `reset-password.html` logic lives in `reset-password.js` for this reason.
- CDN scripts are version-pinned with SRI hashes (SweetAlert2, DOMPurify, Font Awesome).

### Environment Variables (`functions/.env`)

Required: `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `FRONTEND_URL`, `WEBAPP_API_KEY` (Firebase Web API key — needed by `loginWithUsername` to verify passwords server-side), `PROMO_CODE_PRO` (promo code for free Pro access), `BETTER_STACK_TOKEN` (optional logging). See `functions/.env.example`.

## Code Conventions

- **Language:** Spanish for comments, variable names use **camelCase**, 4-space indentation
- **XSS:** Always use `escapeHTML()` before injecting user-provided content into innerHTML. For lesson theory HTML, use `sanitizeTheoryHTML()` instead (allows a safe tag subset).
- **Modals:** Use SweetAlert2 (`Swal`) — all modals should pass `customClass: { popup: 'swal-themed' }` (or an equivalent) so dark mode CSS applies
- **Firestore writes:** Always go through `FirebaseDB` methods, never call `db.collection(...)` directly from UI modules
- **New Cloud Functions:** Must include `assertRateLimit(key, max, windowSeconds)` for any user-triggered endpoint; use the existing pattern from `index.js`
- **After calling a Cloud Function that modifies plan/nodes/name:** reload from Firestore with `await DB._loadFromFirestore()` rather than setting `DB.data` fields directly, to get the authoritative server state

## Pending Items (from Roadmap)

- Service Worker (PWA offline) not yet implemented
- Enable Firestore TTL policy on `_rateLimits.expiresAt` (one-time Console action)
- Known architectural debt: `stats.points`/`stats.nodes` are client-authoritative (rules only cap them at 10M) — moving them server-side requires routing lesson completion through a Cloud Function
