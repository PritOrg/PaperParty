# PaperParty (`socket.io-games`)

PaperParty is a real-time multiplayer “digital paper” party-game platform. It ships as a monorepo with an authoritative Socket.IO game server and a React/Vite frontend styled like a sketchbook/notebook.

## Highlights

- **6 realtime games**: Bingo, Tic Tac Toe, Ultimate Tic-Tac-Toe (UTTT), Dots & Boxes (DAB), SOS, Connect 4.
- **Authoritative server**: room lifecycle, turn validation, win/draw detection, reconnect/pause handling, and room cleanup live on the backend.
- **Sketchbook UI**: hand-drawn fonts, paper textures, dashed borders, playful motion, confetti/sound feedback, and light/dark theme.
- **No database**: all room state is in-memory (`Map` + timers). Restarting the API clears active rooms.

## Monorepo layout

```text
.
├── api/                 # Express + Socket.IO server (CommonJS)
│   ├── index.js         # Server entrypoint / wiring / HTTP endpoints
│   ├── game-logic/      # BaseManager + one manager per game
│   ├── utils/logger.js  # Server logger
│   └── test/            # Mocha + Chai + socket.io-client + supertest
├── pro/                 # React 18 + Vite frontend (ESM)
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx      # Routes
│       ├── context/     # GameContext (socket/profile/room), ThemeContext
│       ├── hooks/       # useSocketListeners, useReconnection
│       ├── components/  # Landing, layout, shared UI, error/runtime handling
│       ├── bingo/ tictactoe/ uttt/ dab/ sos/ connect4/
│       └── utils/       # client logger/runtime error reporter
├── e2e/                 # Playwright end-to-end tests
├── load/                # Artillery load-test configs
├── docs/                # Design/implementation notes
└── .github/workflows/ci.yml
```

## Tech stack

### Backend (`api/`)
- Node.js, Express 4, Socket.IO 4
- `helmet`, `cors`, `express-rate-limit`
- `uuid`
- Tests: Mocha, Chai, socket.io-client, supertest

### Frontend (`pro/`)
- React 18, React Router 6, Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Socket.IO client
- UI/motion/feedback: SweetAlert2, sonner, framer-motion, canvas-confetti, use-sound, lucide-react
- DAB board interaction: `react-zoom-pan-pinch`
- Tests: Vitest, Testing Library, jsdom

## Games / routes

| Game | Route | Socket prefix | Manager | Notes |
|---|---|---|---|---|
| Bingo | `/bingo` | `bingo_` | `api/game-logic/bingo.js` | 2-10 players, 5x5 board, shared called numbers, 30s turn timer, 5-line BINGO win |
| Tic Tac Toe | `/tictactoe` | `ttt_` | `api/game-logic/tictactoe.js` | 2 players, 3x3, win-line/draw detection |
| Ultimate Tic-Tac-Toe | `/uttt` | `uttt_` | `api/game-logic/uttt.js` | 2 players, 9 inner grids + macro board, forced-grid routing, macro/tiebreaker win |
| Dots & Boxes | `/dab` | `dab_` | `api/game-logic/dab.js` | 2-4 players, classic/extended/marathon/custom sizes, redo/undo request flow |
| SOS | `/sos` | `sos_` | `api/game-logic/sos.js` | 2 players + spectators, 4x8 board sizes, SOS pattern scoring, extra turn on score |
| Connect 4 | `/connect4` | `c4_` | `api/game-logic/connect4.js` | 2 players + spectators, 7x6 gravity board, 4-in-a-row/draw |

## Local development

### Prerequisites
- Node.js 20+ (CI uses Node 20)
- npm

### Install

```bash
# root tooling (eslint/prettier/husky)
npm install

# server
cd api && npm install

# frontend
cd ../pro && npm install
```

### Run

```bash
# terminal 1: API (http://localhost:4000)
cd api
npm start

# terminal 2: frontend (http://localhost:5173)
cd pro
npm run dev
```

The frontend socket connects to the current host using `VITE_PORT || 4000` (see `pro/src/context/GameContext.jsx`). The Vite dev server defaults to `VITE_PORT || 5173`.

## Environment variables

### API (`api/`)
| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | HTTP/Socket.IO listen port |
| `HOST` | `0.0.0.0` | Bind address |
| `ALLOWED_ORIGINS` | localhost/LAN defaults in code | Comma-separated CORS allowlist for Express + Socket.IO |
| `DEBUG` | unset | Enables debug logger output |
| `NODE_ENV` | unset | `test` disables auto-listen/exit behavior used by tests |

### Frontend (`pro/`)
| Variable | Default | Purpose |
|---|---|---|
| `VITE_PORT` | `5173` (dev server), `4000` (socket fallback) | Dev server port and backend socket port fallback |

## Scripts

### Root
```bash
npm run lint          # eslint . --ext .js,.jsx
npm run format        # prettier --write .
npm run format:check  # prettier --check .
```

### API
```bash
cd api
npm start             # node index.js
npm test              # mocha test/*.test.js
npx mocha test/dab.test.js --grep "Room Creation"
```

### Frontend
```bash
cd pro
npm run dev           # vite
npm run build         # production build
npm run preview       # preview built app
npm test              # vitest (watch)
npx vitest run        # single run
npx vitest run src/context/GameContext.test.jsx
```

### E2E
```bash
cd e2e
npm install
npx playwright install --with-deps chromium
npm test
```

## API surface (server)

### HTTP
- `GET /health` → `{ status: "ok", uptime }`
- `GET /health/ready` → `{ status: "ok", ready: true }`
- `GET /stats` → room counts per game + active socket connection count
- `POST /cleanup` → removes rooms where all players are disconnected

### Socket.IO (high level)
- Clients connect to the same host/port as the API.
- Game events are namespaced by prefix: `bingo_*`, `ttt_*`, `uttt_*`, `dab_*`, `sos_*`, `c4_*`.
- Common actions: `createRoom`, `joinRoom`, `startGame` (where applicable), game move/action, `restartGame`, `leaveRoom`, `reconnect`, `requestRoomInfo`.
- Common server events: `*_roomInfo`, `*_alert`, `*_gameStarted/gameRestarted`, `*_playerLeft`, `*_gamePaused`, `*_reconnectFailed`, plus game-specific move/result/win events.
- Global events: `game_reaction` (client -> server, relayed as `${gamePrefix}_reaction`) and `server_shutdown`.

## Frontend architecture

- **`GameContext`** owns the socket connection, player profile (localStorage), current room/prefix, and leave/reconnect helpers.
- **`ThemeContext`** owns light/dark theme (`data-theme` on `<html>`, persisted in localStorage).
- **`useSocketListeners`** registers/unregisters socket handlers and reports handler errors.
- **`useReconnection`** restores a game session from `sessionStorage` (`${prefix}_reconnect`) and handles reconnect failure cleanup.
- **`ErrorBoundary` + `RuntimeErrorProvider` + `NotificationProvider`** provide render/runtime error capture and toasts.

## UI / UX notes

- **Visual identity**: notebook/paper aesthetic (“PaperParty”) with grid-paper background, subtle grain, sketch cards/borders/buttons, and hand-drawn typography.
- **Fonts**: Permanent Marker, Schoolbell, Caveat, Patrick Hand (plus Inter available).
- **Theme**: light/dark toggle; dark mode switches paper/ink palette.
- **Feedback**: SweetAlert2 modals for game/lobby/system events, Sonner toasts for runtime errors, confetti for wins/celebrations, sound effects for moves/turns/wins, turn/last-move/winning highlights.
- **Lobby UX**: room code display, copy/share invite, avatar/color/name profile, host-gated start, player/spectator lists.
- **In-game UX**: turn indicators, reconnect/pause handling, server-shutdown handling, rematch/leave flows.
- **Responsive**: mobile-friendly layouts and large tap targets; DAB board supports zoom/pan.

## Testing

- **API**: Mocha/Chai tests cover managers, room isolation/integration, operations/health, and game-specific rules.
- **Frontend**: Vitest + Testing Library cover context and UI components.
- **E2E**: Playwright specs for each game plus reconnect flows (`e2e/*.spec.js`).
- **Load**: Artillery configs in `load/`.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on pushes to `main`/`fix/*`/`feat/*` and PRs to `main`:
- **API**: install, lint, `npm test`
- **Frontend**: install, lint, `npx vitest run`
- **E2E**: install API/pro/e2e, install Playwright Chromium, run Playwright, upload report on failure
- **Load**: load-test job (see workflow)

## Operational caveats

- Room/game state is **in-memory only** (no persistence, no multi-instance shared state).
- Socket.IO runs as a single-node server; horizontal scaling would require sticky sessions + adapter/shared state.
- There is no authentication; rooms are short code-based sessions intended for casual play.

## Contributing / agent notes

See [`AGENTS.md`](./AGENTS.md) for repo conventions, commands, and code-style expectations.
