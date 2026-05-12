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

### Cloud Functions (`functions/index.js`, `functions/payments.js`)

All functions are in `us-central1`, runtime Node.js 22. Sensitive functions use **sliding-window rate limiting** via Firestore transactions. Key patterns:

- **Username login** (`loginWithUsername`): username → UID lookup → server fetches email → creates Custom Token → client uses `signInWithCustomToken`. Email never exposed to client.
- **Anti-replay payments** (`validatePlanUpgrade`): each `paymentIntentId` is written atomically to `_usedPayments` collection; duplicates are rejected.
- **Server-side streak** (`syncStreak`): client cannot manipulate streak; server is source of truth.
- **Atomic username claim** (`claimUsername`): transaction that reserves in `usernames` collection and deducts nodes simultaneously.

### Firestore Security

`firestore.rules` enforces that `plan`, `email`, and `joinedDate` fields are **immutable from the client** — only Admin SDK (Cloud Functions) can write them.

### Environment Variables (`functions/.env`)

Required: `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `FRONTEND_URL`. See `functions/.env.example`.

## Code Conventions

- **Language:** Spanish for comments, variable names use **camelCase**, 4-space indentation
- **XSS:** Always use `escapeHTML()` before injecting user-provided content into innerHTML
- **Modals:** Use SweetAlert2 (`Swal`) — all modals must respect dark mode (`isDarkMode()`) and pass `customClass` accordingly
- **Firestore writes:** Always go through `FirebaseDB` methods, never call `db.collection(...)` directly from UI modules
- **New Cloud Functions:** Must include rate limiting for any user-triggered endpoint; use the existing sliding-window pattern from `index.js`

## Pending Items (from Roadmap)

- DOMPurify is loaded but not yet applied to lesson theory HTML content
- Service Worker (PWA offline) not yet implemented
