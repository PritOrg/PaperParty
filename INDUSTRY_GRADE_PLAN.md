# Industry-Grade Plan — PaperParty / socket.io-games

> Status snapshot updated: 2026-05-25 (doc refresh). This file is a planning record; items below reflect observed implementation status in the repo, not a guarantee of production readiness.

This plan tracks the gap between the original prototype and an industry-grade real-time multiplayer gaming platform.

**Constraint**: No database/storage — all state remains in-memory.

## Status legend
- ✅ Implemented in codebase
- 🟡 Partially implemented / needs follow-up
- ⏳ Planned

---

## Phase P0 — Hotfix (Critical Bugs)

### P0.1 Fix DAB duplicated/unsafe logic — ✅
- DAB manager now has a single coherent implementation path for redo/disconnect/room-info handling.
- Reconnection/redo timer cleanup and disconnect handling are present in `api/game-logic/dab.js`.

### P0.2 Fix ErrorBoundary.jsx — ✅
- `pro/src/components/ErrorBoundary.jsx` uses local React/Tailwind UI (no MUI dependency).

### P0.3 Real TicTacToe tests — ✅
- `api/test/tictactoe.test.js` and `pro/src/tictactoe/TicTacToe.test.jsx` contain real tests.

### P0.4 Remove dead dependencies — 🟡
- Core dead deps from the original list were removed from active usage; periodically re-audit `api/package.json` and `pro/package.json` for unused packages.

---

## Phase P1 — CI + Quality Tooling

### P1.1 ESLint + Prettier (both packages) — ✅
- Root ESLint/Prettier config exists (`.eslintrc.js`, `.prettierrc`, ignore files).

### P1.2 Pre-commit hooks — ✅
- Husky + lint-staged configured (`.husky/pre-commit`, root `package.json`).

### P1.3 GitHub Actions CI — ✅
- `.github/workflows/ci.yml` runs API lint/tests, frontend lint/tests, Playwright E2E, and load job.

### P1.4 `.editorconfig` — ✅
- Present at repo root.

---

## Phase P2 — Security

### P2.1 Helmet.js — ✅
- `helmet()` applied in `api/index.js`.

### P2.2 Restrict CORS — ✅ / 🟡
- CORS is allowlist-based (`ALLOWED_ORIGINS` env, defaults in code).
- Follow-up: remove hardcoded LAN dev origins from defaults for production deployments.

### P2.3 Rate limiting — 🟡
- HTTP rate limiting is implemented via `express-rate-limit`.
- Follow-up: add per-socket/event rate limiting for abusive realtime clients.

### P2.4 HTTPS/WSS protocol detection — ✅
- Frontend socket uses protocol-aware URL (`ws:`/`wss:` based on page protocol).

### P2.5 Input validation hardening — 🟡
- Base sanitization/validation exists; managers validate key inputs.
- Follow-up: continue tightening payload schemas consistently across all game events.

---

## Phase P3 — Operational Excellence

### P3.1 Dockerfiles + docker-compose — ⏳
- Not present in repo.

### P3.2 Graceful shutdown — ✅
- SIGTERM/SIGINT/fatal error handlers notify clients, clear timers, and close server.

### P3.3 Structured logging — 🟡
- Custom logger exists with levels/categories and socket tracing; not structured JSON (`pino`) yet.

### P3.4 Periodic garbage collection — 🟡
- Empty-room timers and `/cleanup` endpoint exist.
- Follow-up: periodic stale-room sweep with last-activity timestamps.

### P3.5 Improved health checks — ✅ / 🟡
- `/health` and `/health/ready` exist; `/stats` exposes room/connection counts.
- Follow-up: include deeper readiness checks if dependencies are added.

---

## Phase P4 — Testing Completeness

### P4.1 Frontend game component tests — 🟡
- UI/component/context tests exist; expand game-flow coverage where thin.

### P4.2 E2E tests with Playwright — ✅
- `e2e/` contains Playwright config/helpers and specs for bingo, dab, sos, tictactoe, uttt, connect4, reconnect.

### P4.3 Load/stress tests — 🟡
- Artillery configs exist in `load/`; integrate thresholds/reporting as needed.

---

## Phase P5 — Scalability

### P5.1 Socket.IO Redis adapter — ⏳
### P5.2 Horizontal scaling config — ⏳
### P5.3 Prometheus metrics — ⏳

In-memory single-node state remains the current design choice.

## Current priority follow-ups

1. Add socket-event rate limiting / abuse controls.
2. Make CORS production-only by env (no hardcoded LAN defaults in prod builds).
3. Add Docker/dev-prod deployment manifests.
4. Add periodic stale-room GC and richer health/readiness signals.
5. Consider Redis adapter only if multi-instance scaling is required (would change deployment assumptions).
