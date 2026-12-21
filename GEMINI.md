# GEMINI.md — PaperParty Project Context

## Project summary

**PaperParty** is a real-time multiplayer party-game platform with a hand-drawn “digital paper” aesthetic. It is a monorepo with an authoritative Socket.IO backend and a React/Vite frontend.

- **Backend (`api/`)**: Node.js + Express + Socket.IO (CommonJS). Owns room state, validation, game rules, reconnect/pause behavior, and cleanup.
- **Frontend (`pro/`)**: React 18 + Vite + Tailwind CSS v4 (ESM). Renders landing/lobby/game UIs and syncs via Socket.IO.
- **E2E (`e2e/`)**: Playwright specs for game flows and reconnects.
- **Load (`load/`)**: Artillery configs.

## Current game lineup (6)

| Game | Route | Prefix | Manager | Status |
|---|---|---|---|---|
| Bingo | `/bingo` | `bingo_` | `api/game-logic/bingo.js` | Implemented |
| Tic Tac Toe | `/tictactoe` | `ttt_` | `api/game-logic/tictactoe.js` | Implemented |
| Ultimate Tic-Tac-Toe | `/uttt` | `uttt_` | `api/game-logic/uttt.js` | Implemented |
| Dots & Boxes | `/dab` | `dab_` | `api/game-logic/dab.js` | Implemented |
| SOS | `/sos` | `sos_` | `api/game-logic/sos.js` | Implemented |
| Connect 4 | `/connect4` | `c4_` | `api/game-logic/connect4.js` | Implemented |

## Repository structure

```text
api/
  index.js                 # Express/Socket.IO wiring, health/stats/cleanup, graceful shutdown
  game-logic/              # BaseManager + per-game managers
  utils/logger.js
  test/                    # Mocha/Chai/socket.io-client/supertest

pro/
  index.html               # Fonts/meta
  vite.config.js
  src/
    index.jsx              # Provider stack
    App.jsx                # Routes
    index.css              # Tailwind v4 + paper/sketch theme
    context/               # GameContext, ThemeContext
    hooks/                 # useSocketListeners, useReconnection
    components/            # Landing, NotFound, errors, shared UI
    bingo|tictactoe|uttt|dab|sos|connect4/
    utils/                 # logger, runtimeError

e2e/                       # Playwright tests + helpers
load/                      # Artillery load tests
docs/                      # Planning notes
```

## Tech stack

- **Backend**: Node.js, Express 4, Socket.IO 4, helmet, cors, express-rate-limit, uuid.
- **Frontend**: React 18, React Router 6, Vite 8, Tailwind CSS v4, socket.io-client, SweetAlert2, sonner, framer-motion, canvas-confetti, use-sound, lucide-react, react-zoom-pan-pinch.
- **Testing**: Mocha/Chai/supertest (API), Vitest/Testing Library/jsdom (frontend), Playwright (E2E), Artillery (load).

## Runtime architecture

### Backend
- `api/index.js` creates the Express app, HTTP server, and Socket.IO server.
- A manager instance is created per game and registered on each socket connection.
- Common manager behavior lives in `BaseManager`: room ID/name sanitization, socket-room tracking, timer cleanup, safe event wrapping, reconnect validation/failure helpers.
- Rooms are stored in-memory (`Map`); timers handle empty-room cleanup / turn / redo windows depending on game.
- Graceful shutdown emits `server_shutdown`, clears timers, closes server.

### Frontend
- `GameProvider` creates the Socket.IO client, persists player profile in `localStorage`, exposes room/prefix helpers.
- `ThemeProvider` persists light/dark theme and applies `data-theme`.
- `useSocketListeners` safely binds/unbinds handlers.
- `useReconnection` uses `sessionStorage` (`${prefix}_reconnect`) to restore sessions after refresh/disconnect.
- `RuntimeErrorProvider` + `ErrorBoundary` + Sonner toasts handle runtime/render errors.

## Socket/event conventions

- Event names are prefixed by game: `bingo_*`, `ttt_*`, `uttt_*`, `dab_*`, `sos_*`, `c4_*`.
- Common server messages include `*_roomInfo`, `*_alert`, `*_gameStarted`, `*_gameRestarted`, `*_playerLeft`, `*_gamePaused`, `*_reconnectFailed`.
- Global: client emits `game_reaction` with `{roomId, reaction, gamePrefix}`; server relays `${gamePrefix}_reaction`.
- Global: server emits `server_shutdown`.

## UI/UX design system

- **Concept**: games that feel like the back of a notebook.
- **Typography**: Permanent Marker (display), Schoolbell (paper body), Caveat (sketch), Patrick Hand (handwritten UI), Inter available.
- **Visual language**: ruled-paper/grid background, subtle grain, off-white sketch cards, dashed borders, ink outlines, slight rotations/wobble, hard offset shadows.
- **Theme**: light/dark via `data-theme`; dark mode uses navy paper + light ink.
- **Feedback patterns**: SweetAlert2 modals for game events, confetti for wins, sounds for moves/turns/wins, turn/last-move highlights, countdown/undo UI where relevant.
- **Core shared UI**: `GameLayout`, `GameLobby`/`WaitingLobby`, `AvatarSelector`, `TurnIndicator`, `ScoreBoard`, `MatchReport`, `ThemeToggle`, `AvatarReactionBar`, sketch primitives.

## Key product behavior

- Players set a name/avatar/color (profile persisted locally).
- Host creates room, others join by room code; some games support spectators (SOS, Connect 4, DAB room model includes spectators/player counts as applicable).
- Server validates moves and broadcasts authoritative state.
- Disconnects can pause games; reconnect attempts restore player session by room/player ID.
- `/health`, `/health/ready`, `/stats`, `/cleanup` provide basic operational visibility.

## Commands

```bash
# root
npm run lint
npm run format
npm run format:check

# api
cd api && npm start
cd api && npm test

# frontend
cd pro && npm run dev
cd pro && npm run build
cd pro && npx vitest run

# e2e
cd e2e && npm test
```

## Known caveats

- No persistence/database; in-memory state only.
- Single-node Socket.IO architecture (no Redis adapter/sticky-session scaling configured).
- No auth; room codes are short casual-session identifiers.
- `AGENTS.md` is the primary contributor guide; keep it aligned with actual routes/managers/scripts.
