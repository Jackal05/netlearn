# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**NetLearn** is a gamified networking-education SPA (Duolingo-style) deployed at [netlearn.net](https://netlearn.net). Stack: Vanilla JS frontend + Firebase (Auth, Firestore, Hosting) + 16 Cloud Functions (Node.js 22) + Stripe/PayPal payments.

## Commands

```bash
# Install Cloud Functions dependencies
npm install --prefix functions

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
- `lessons.js` — Static data: all 15 lessons and 150+ exercises (Theory, MultipleChoice, Input types)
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

- **Username login** (`loginWithUsername`): username → UID lookup → server fetches email → verifies password against Firebase REST API (`identitytoolkit.googleapis.com`, requires `WEBAPP_API_KEY` env var) → creates Custom Token → client uses `signInWithCustomToken`. Email never exposed to client.
- **Anti-replay payments** (`validatePlanUpgrade`): each `paymentIntentId` is written atomically to `_usedPayments` collection; duplicates are rejected.
- **Server-side streak** (`syncStreak`): client cannot manipulate streak; server is source of truth. Consumes `inventory.streakFreezes` before resetting.
- **Atomic username claim** (`claimUsername`): transaction that reserves in `usernames` collection, deletes old name, updates `user.name`, and deducts nodes (if past 1 free change) simultaneously.
- **PayPal billing plans** (`payments.js`): plans are auto-created on first use and cached in Firestore `config/paypal`. Environment is `Production` (not sandbox).
- **`checkExpiredSubscriptions`**: scheduled `every 24 hours` UTC — downgrades expired Pro users to Free and sends expiry/warning emails. Clears `paypalSubscriptionId` on downgrade (was a bug: `cancelSubscription` cleared it but this cron did not).

**Rate limit keys pattern**: `login:{username}` (5/900s), `checkUsername:{username}` (20/60s), `checkEmail:{email}` (10/60s), `claimUsername:{uid}` (10/3600s), `redeemPromo:{uid}` (5/3600s), `pwdReset:{email}` (3/900s), `verifyEmail:{uid}` (3/600s), `leaderboard:{uid}` (15/60s).

### Game Engine (game.js)

- `currentActiveLesson` is always a deep-copy (`JSON.parse(JSON.stringify(lesson))`) — never mutate `lessons[]` directly.
- Wrong answers are re-enqueued at the end of the exercises array with `isRetry: true` for review at lesson end.
- `sanitizeTheoryHTML()` allowlist: `b`, `strong`, `em`, `i`, `code`, `pre`, `br`, `ul`, `ol`, `li`, `p`, `h4`, `span`. Any other tag is HTML-escaped.
- Lives are only deducted for non-Pro users. Pro users have `∞` lives.
- bfcache (Safari back button from payment redirect): `pageshow` with `event.persisted` forces `location.reload()` to prevent stale state.
- Post-payment polling: `store.js:checkPaymentStatus()` polls `DB._loadFromFirestore()` every 2s for up to 20s waiting for the webhook to activate Pro.

### Firestore Security

`firestore.rules` enforces that `plan`, `email`, and `joinedDate` fields are **immutable from the client** — only Admin SDK (Cloud Functions) can write them. `usernames`, `_usedPayments`, and `_rateLimits` collections block all client access (`allow read, write: if false`). `validStatsFields` caps `points`/`nodes` at 10,000,000 and `lives` at 5.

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

- `sanitizeTheoryHTML()` exists and is used in `game.js`, but DOMPurify (loaded in `index.html`) is not yet applied to theory content
- Service Worker (PWA offline) not yet implemented
