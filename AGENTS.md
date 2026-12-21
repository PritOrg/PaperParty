# AGENTS.md — PaperParty / socket.io-games

## Project Overview

A monorepo with two packages (separate `package.json`, separate lockfiles):

- **`api/`** — Node.js (Express + Socket.IO) server, CommonJS modules.
  Entrypoint: `api/index.js` (exports `{ server, io, bingoManager, tictactoeManager, utttManager, dabManager, sosManager, connect4Manager, memoryManager, gomokuManager, hangmanManager, battleshipManager, shutdown }`).
  Game managers under `api/game-logic/`, each extends `BaseManager` (`api/game-logic/BaseManager.js`).
  Tests: `api/test/*.test.js` using Mocha + Chai + socket.io-client + supertest. Port **4001** during tests.
- **`pro/`** — React 18 + Vite frontend, ES Modules.
  Entrypoint: `pro/src/index.jsx`. Routing in `pro/src/App.jsx` (`/`, `/bingo`, `/tictactoe`, `/uttt`, `/dab`, `/sos`, `/connect4`, `/memory`, `/gomoku`, `/hangman`, `/battleship`).
  Socket/profile/room state in `pro/src/context/GameContext.jsx`; theme in `pro/src/context/ThemeContext.jsx`.
  Tests: Vitest + Testing Library. Config in `pro/vite.config.js` — `globals: true`, `jsdom`, `./src/test-setup.js`.
- **`e2e/`** — Playwright browser tests (`*.spec.js`) with helpers in `e2e/helpers.js`.
- **`load/`** — Artillery load test configs.

**Quirky / stale leftovers:**

- `.kilo/` — tool directory, in `.eslintignore`.
- `test-results/`, `playwright-report/`, `dist/`, `node_modules/` — generated/vendor artifacts; do not hand-edit.

---

## Commands

### Root-level (shared tooling)

```bash
npm run lint          # eslint . --ext .js,.jsx  (uses local eslint@8, NOT npx)
npm run format        # prettier --write .
npm run format:check  # prettier --check .
```

**IMPORTANT:** Always use `npm run lint` or `npx eslint` from the repo root after `npm install`. The project uses ESLint v8 with `.eslintrc.js`. Running `npx eslint` without local install pulls the latest ESLint (v10+) which requires flat config (`eslint.config.js`) and will fail.

Pre-commit hook (`.husky/pre-commit`): `npx lint-staged` — runs eslint --fix + prettier --write on staged `*.{js,jsx}`.

### Server (`cd api`)

```bash
npm start         # node index.js, binds 0.0.0.0:4000
npm test          # mocha test/*.test.js
npx mocha test/dab.test.js --grep "Room Creation"   # single describe block
npx mocha test/bingo.test.js --grep "Player Reconnection"  # specific test
```

Tests set `NODE_ENV=test` at the top of each file. Server auto-skips `server.listen()` when `NODE_ENV === 'test'`.

### Frontend (`cd pro`)

```bash
npm run dev        # vite dev server (VITE_PORT or 5173)
npm run build      # vite build → dist/
npm test           # vitest (watch mode)
npx vitest run                                        # single run, no watch
npx vitest run src/context/GameContext.test.jsx        # single file
npx vitest run --reporter=verbose                     # detailed output
```

### E2E (`cd e2e`)

```bash
npm install
npx playwright install --with-deps chromium
npm test
```

---

## CI Pipeline (`.github/workflows/ci.yml`)

On push to `main`/`fix/*`/`feat/*` and PRs to `main`:

| Job      | Working dir | Steps                                                                                     |
| -------- | ----------- | ----------------------------------------------------------------------------------------- |
| API      | `api/`      | `npm ci` → `npx eslint --ext .js . --max-warnings 50` (from root) → `npm test`            |
| Frontend | `pro/`      | `npm ci` → `npx eslint --ext .js,.jsx . --max-warnings 50` (from root) → `npx vitest run` |
| E2E      | `e2e/`      | install API/pro/e2e deps → install Playwright Chromium → `npx playwright test`            |
| Load     | `load/`     | load-test workflow job (Artillery)                                                        |

---

## Architecture & Conventions

### Server (`api/`)

- **CommonJS** — `require()` / `module.exports`. No `import`/`export`.
- All game managers extend `BaseManager` (provides: `sanitizeRoomId`, `sanitizePlayerName`, `validateReconnectPayload`, `handleReconnection`, `registerEmptyTimer`, `clearTimer`, `clearAllTimersForRoom`, socket-room tracking, safe event wrapper).
- Room state stored in `Map` — `this.rooms = new Map()`.
- Socket events use `<game>_` prefix: `bingo_*`, `ttt_*`, `uttt_*`, `dab_*`, `sos_*`, `c4_*`, `mem_*`, `gom_*`, `hang_*`, `ship_*`.
  - Register events in `handleConnection(socket)`.
  - Broadcast room changes with `this.io.to(roomId).emit(...)`.
  - Alert client on error: `socket.emit('<game>_alert', { icon, title, text })`.
- Early-return on invalid input (`if (!room) return;`), no thrown errors.
- HTTP endpoints: `/health` (GET), `/health/ready` (GET), `/stats` (GET — room counts + connections), `/cleanup` (POST — removes empty rooms).
- Logger utility (`api/utils/logger.js`): `logger.info/warn/error/success/debug/category, msg`; `logger.socket(direction, event, socketId, data)` for tracing; `debug` only shown when `process.env.DEBUG` is set.
- Security/middleware: `helmet`, CORS allowlist (`ALLOWED_ORIGINS`), JSON body parsing, rate limit.
- Formatting per `.prettierrc` (120 width, single quotes, **trailing commas required**).

### Frontend (`pro/`)

- **ES Modules** — `import` / `export`.
- Imports order: React → external → internal (relative).
- Styling: **Tailwind CSS v4** via `@tailwindcss/vite`. Custom classes (`glass`, `sketch-*`, `paper-font`, `font-sketch`, `hand-drawn`) in `index.css`.
- Components: `PascalCase`, default-exported; hooks: `useX` prefix.
- Socket listeners cleaned up in `useEffect` return. Use `useSocketListeners` for declarative registration.
- Destructure context via `useGameContext()` / `useTheme()`.
- Dev server port: `VITE_PORT` env var or 5173. Backend socket port fallback: `VITE_PORT` env var or 4000 (configured in `GameContext.jsx`).

## Code Style Guidelines

### Import Order

**Frontend (pro/):** React → external → internal (relative)

```jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useGameContext } from '../context/GameContext';
import './Component.css';
```

**Server (api/):** Node built-ins → external → local (alphabetical within groups)

```js
const express = require('express');
const socketIo = require('socket.io');
const logger = require('./utils/logger');
const BingoManager = require('./game-logic/bingo');
```

### Naming Conventions

- **Components:** PascalCase, default export (`Bingo.jsx`, `GameBoard.jsx`)
- **Hooks:** `useX` prefix (`useGameContext`, `useSocketListeners`)
- **Files:** kebab-case for utilities, PascalCase for components
- **Socket events:** `<game>_` prefix (e.g., `bingo_joinRoom`, `ttt_makeMove`, `c4_gameStarted`)
- **Variables:** camelCase (`roomId`, `playerName`, `hasWon`)
- **Constants:** UPPER_CASE_WITH_UNDERSCORES (`MAX_PLAYERS`, `DEFAULT_ROOM_ID`)

### Formatting

- Prettier: 120 print width, 2 spaces, single quotes, trailing commas (required)
- Semicolons required
- No console.log in production code (allowed in tests)
- JSX attributes: double quotes for consistency with HTML
- Curly braces in JSX: no spaces (`{variable}` not `{ variable }`)

### Error Handling

- Server: Early-return on invalid input, no thrown errors. Alert clients via `<game>_alert` event
- Frontend: Destructure context via `useGameContext()`; socket listeners cleaned up in `useEffect` return
- Error boundaries: Used in frontend for graceful error recovery
- Validation: Input validation at API level before processing

### State Management

- Server rooms: `Map` stored in `this.rooms` on manager instances
- Timers: Stored in `this.timers = new Map()` with `registerEmptyTimer`/`clearTimer` helpers
- Frontend: React state with hooks (`useState`, `useReducer` for complex state)
- Context API: global socket/profile/room state (`GameContext`) and theme (`ThemeContext`)

### Testing

- API: Mocha + Chai + socket.io-client. Use `--grep` for single describe blocks
- Frontend: Vitest + React Testing Library. Use file/test filters for focused runs
- Test organization: Group related tests in `describe` blocks, use `beforeEach`/`afterEach` for setup/teardown
- Mocking: Use Vitest/Jest-style mocks or manual mocks for external dependencies
- Assertions: Prefer `expect` from Chai (API) or Vitest expect (frontend)

### Project Structure

```text
api/
├── index.js
├── game-logic/
│   ├── BaseManager.js
│   ├── bingo.js
│   ├── tictactoe.js
│   ├── uttt.js
│   ├── dab.js
│   ├── sos.js
│   └── connect4.js
├── test/
│   ├── base-manager.test.js
│   ├── bingo.test.js
│   ├── tictactoe.test.js
│   ├── uttt.test.js
│   ├── dab.test.js
│   ├── sos.test.js
│   ├── connect4.test.js
│   ├── integration.test.js
│   ├── game.test.js
│   └── operations.test.js
└── utils/
    └── logger.js

pro/src/
├── index.jsx
├── App.jsx
├── index.css
├── context/
├── hooks/
├── components/
│   └── ui/
├── bingo/
├── tictactoe/
├── uttt/
├── dab/
├── sos/
├── connect4/
└── utils/
```

## Development Workflow

1. **Feature Development:**
   - Create feature branch from `main`
   - Implement changes in both `api/` and `pro/` as needed
   - Write tests for new functionality
   - Run linting and formatting before committing
   - Submit PR for review

2. **Bug Fixes:**
   - Create fix branch from `main`
   - Reproduce bug in test if possible
   - Implement minimal fix
   - Add regression test
   - Run full test suite
   - Submit PR for review

3. **Testing Strategy:**
   - Unit tests: Test individual functions and components
   - Integration tests: Test interactions between modules
   - E2E tests: Located in `e2e/` directory (Playwright)
   - Run tests frequently during development

4. **Code Review Checklist:**
   - [ ] Code follows established style guidelines
   - [ ] Tests cover new functionality
   - [ ] No console.log in production code
   - [ ] Proper error handling implemented
   - [ ] Socket listeners properly cleaned up
   - [ ] Components follow React best practices
   - [ ] API endpoints handle edge cases
   - [ ] Documentation updated if needed
