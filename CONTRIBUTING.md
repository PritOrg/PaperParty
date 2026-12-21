# Contributing to PaperParty

Thank you for your interest in contributing to **PaperParty** (`socket.io-games`)! We welcome bug fixes, UI/accessibility improvements, new tests, documentation updates, and new multiplayer games.

---

## Getting Started

1. **Fork & clone** the repository:

   ```bash
   git clone https://github.com/PritOrg/socket.io-games.git
   cd socket.io-games
   ```

2. **Install dependencies** for root, backend, and frontend:

   ```bash
   npm install
   cd api && npm install
   cd ../pro && npm install
   ```

3. **Create a branch** from `main`:

   ```bash
   git checkout -b feat/my-feature   # or fix/my-bug
   ```

---

## Code Style & Conventions

- **Formatting**: Prettier (`120` char print width, `2` spaces, single quotes, trailing commas, semicolons). Run `npm run format`.
- **Linting**: ESLint v8 (`npm run lint`) with `--max-warnings 0`. Never commit `console.log` in production code (use `api/utils/logger.js` or `pro/src/utils/logger.js`).
- **Backend (`api/`)**:
  - CommonJS (`require` / `module.exports`).
  - Game managers extend `BaseManager` (`api/game-logic/BaseManager.js`), use `<prefix>_` Socket.IO events, validate all inputs with early returns, and support spectators + reconnection.
- **Frontend (`pro/`)**:
  - ES Modules (`import` / `export`), ordered React → external → internal.
  - Reuse shared UI primitives in `pro/src/components/ui/` (`PreGameHero`, `GameLobby`, `GameLayout`, `MatchReport`, `TurnIndicator`, `LastMoveBadge`, `AvatarReactionBar`).
  - Keep animations compositor-safe (`transform` / `opacity` only) and ensure interactive controls have `aria-label`s and `>= 44×44px` touch targets.

---

## Adding a New Game

1. **Backend**:
   - Create `api/game-logic/<game>.js` extending `BaseManager` with `<prefix>_` events (`createRoom`, `joinRoom`, `startGame`, move action, `restartGame`, `leaveRoom`, `reconnect`, `requestRoomInfo`, `spectators`, and `handleDisconnect`).
   - Register the manager in `api/index.js` and add its prefix to `VALID_GAME_PREFIXES`.
   - Add Mocha + Chai tests in `api/test/<game>.test.js`.
2. **Frontend**:
   - Create `pro/src/<game>/<Game>.jsx` using `PreGameHero`, `GameLobby`, `GameLayout`, `MatchReport`, `LastMoveBadge`, and `AvatarReactionBar`.
   - Register the route in `pro/src/App.jsx` and add the game card + SVG icon to `pro/src/components/PaperPartyLanding.jsx`.
   - Add Vitest component tests in `pro/src/<game>/<Game>.test.jsx` and an E2E spec in `e2e/`.

---

## Running Checks Before Opening a PR

```bash
npm run lint
cd api && npm test
cd ../pro && npx vitest run && npm run build
cd ../e2e && npm test
```

## Pull Request Checklist

- [ ] Branch is up to date with `main`
- [ ] `npm run lint` passes with 0 errors and 0 warnings
- [ ] Relevant `api/`, `pro/`, and `e2e/` tests pass
- [ ] `pro/` production build (`npm run build`) succeeds
- [ ] Documentation (`README.md` / `AGENTS.md`) updated if routes, env vars, or games changed
