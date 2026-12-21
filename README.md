# PaperParty (`socket.io-games`)

> **Multiplayer party games that feel like the back of your notebook.**  
> Create a room in one click, share a 6-letter code, and play live with friends — no sign-up required.

PaperParty is an open-source, real-time multiplayer party-game platform built as a monorepo with an authoritative **Node.js + Express + Socket.IO** backend (`api/`) and a **React 18 + Vite + Tailwind CSS v4** sketchbook frontend (`pro/`).

---

## Features

- **10 Real-Time Multiplayer Games**: Bingo, Tic Tac Toe, Ultimate Tic-Tac-Toe, Dots & Boxes, SOS, Connect 4, Memory Match, Gomoku, Hangman, and Battleship.
- **Zero-Friction Lobbies**: Pick a display name and one of 12 illustrated character avatars, create a room, and share the 6-character code.
- **Spectator & Auto-Spectator Mode**: Join any room as a spectator, or automatically enter as a spectator if a match is already in progress or full.
- **Live Game Feel**: Last-move highlights on every board, `LastMoveBadge` action feed, live floating `AvatarReactionBar` (with instant sender preview), sound effects + mute toggle, light/dark paper themes, and `MatchReport` victory celebrations.
- **Resilient Sessions**: Automatic reconnection (`sessionStorage`), disconnect/pause handling, 30s AFK `Force Exit` escape hatch, and `Report Player` moderation flow.
- **Keyboard Shortcuts**: `Esc` or `L` to leave, `M` to mute/unmute, `R` for rematch on post-game screens.
- **Container & Cloud Ready**: Multi-stage `Dockerfile`, `docker-compose.yml`, and `render.yaml` Blueprint for single-service hosting.

---

## Games Lineup

| Game | Route | Players | Socket Prefix | Highlights |
| --- | --- | --- | --- | --- |
| **Bingo** | `/bingo` | 2–10 + spectators | `bingo_` | 5×5 cards, 30s turn timer, last-called highlight, 5-line BINGO win |
| **Tic Tac Toe** | `/tictactoe` | 2 + spectators | `ttt_` | Classic 3×3 grid with win-line & last-move highlights |
| **Ultimate Tic-Tac-Toe** | `/uttt` | 2 + spectators | `uttt_` | 9 inner grids + macro board, forced-grid routing, tiebreaker |
| **Dots & Boxes** | `/dab` | 2–4 + spectators | `dab_` | Classic (9×9), Extended (14×14), Marathon (19×19), Custom (up to 30×30), Undo/Redo |
| **SOS** | `/sos` | 2 + spectators | `sos_` | 4×4–8×8 boards, S/O placement, pattern flash, extra turn on score |
| **Connect 4** | `/connect4` | 2 + spectators | `c4_` | 6×7 gravity grid, hover column preview, 4-in-a-row detection |
| **Memory Match** | `/memory` | 2–4 + spectators | `mem_` | 4×4 & 6×6 card-flip matching with server-masked hidden cards |
| **Gomoku** | `/gomoku` | 2 + spectators | `gom_` | 11×11 / 15×15 5-in-a-row strategy on ruled paper |
| **Hangman** | `/hangman` | 2–6 + spectators | `hang_` | Custom secret word (Wordmaster) or random word (all players take turns) |
| **Battleship** | `/battleship` | 2 + spectators | `ship_` | 8×8 hidden-fleet naval battle with Target Radar & Your Fleet |

---

## Quick Start

### Option 1: Docker / Docker Compose (Recommended for Production)

Run both the frontend and Socket.IO backend from a single container on `http://localhost:4000`:

```bash
docker compose up --build
```

Or build and run directly with Docker:

```bash
docker build -t paperparty .
docker run -p 4000:4000 -e ALLOWED_ORIGINS=http://localhost:4000 paperparty
```

### Option 2: Local Development

**Prerequisites:** Node.js `20+` (CI uses Node `24`) and `npm`.

1. **Install dependencies:**

   ```bash
   npm install          # Root tooling (ESLint, Prettier, Husky)
   cd api && npm install
   cd ../pro && npm install
   ```

2. **Start the backend & frontend in two terminals:**

   ```bash
   # Terminal 1 — API server (http://localhost:4000)
   cd api && npm start

   # Terminal 2 — Vite dev server (http://localhost:5173)
   cd pro && npm run dev
   ```

Open `http://localhost:5173` in two browser tabs to play!

### Option 3: Deploy on Render

This repository includes a [`render.yaml`](./render.yaml) Blueprint using the root [`Dockerfile`](./Dockerfile). Connect the repo in Render as a **Blueprint** or **Docker Web Service** — `api/index.js` serves the built SPA and Socket.IO on the same origin with `/health` health checks enabled.

---

## Testing & Quality Checks

```bash
# Lint (root)
npm run lint

# Format check (root)
npm run format:check

# Backend tests (Mocha + Chai + socket.io-client)
cd api && npm test

# Frontend tests (Vitest + Testing Library)
cd pro && npx vitest run

# Frontend production build
cd pro && npm run build

# End-to-End tests (Playwright Chromium)
cd e2e && npm install && npx playwright install --with-deps chromium && npm test
```

---

## Project Structure

```text
.
├── api/                     # Express + Socket.IO server (CommonJS)
│   ├── index.js             # HTTP endpoints (/health, /stats, /cleanup), SPA serving, Socket.IO wiring
│   ├── game-logic/          # BaseManager + 10 authoritative game managers
│   ├── utils/logger.js      # Structured server logger
│   └── test/                # Mocha + Chai test suites
├── pro/                     # React 18 + Vite frontend (ESM)
│   └── src/
│       ├── App.jsx          # Client routes
│       ├── context/         # GameContext (Socket.IO + profile), ThemeContext
│       ├── hooks/           # useSocketListeners, useReconnection
│       ├── components/      # Landing page, ErrorBoundary, shared UI primitives
│       ├── utils/           # Celebrations, Swal wrappers, socket logger, runtime errors
│       └── <game>/          # 10 game modules + Vitest suites
├── e2e/                     # Playwright E2E specs
├── load/                    # Load test runner
├── Dockerfile               # Multi-stage production container
├── docker-compose.yml       # Local container orchestration
├── render.yaml              # Render Blueprint
├── CONTRIBUTING.md          # Contribution guide
└── .github/workflows/ci.yml # CI pipeline (API, Frontend, E2E, Load)
```

---

## Environment Variables

### API (`api/`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | HTTP & Socket.IO listen port |
| `HOST` | `0.0.0.0` | Bind address |
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:4000` | Comma-separated CORS allowlist (also supports `*` and auto-includes `RENDER_EXTERNAL_URL`) |
| `DEBUG` | unset | Enables verbose HTTP/socket debug logs |
| `NODE_ENV` | unset | `production` for container/Render; `test` skips auto-listen in tests |

### Frontend (`pro/`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `window.location.origin` (prod) / `localhost:4000` (dev) | Override backend Socket.IO URL when hosting frontend separately |
| `VITE_PORT` | `5173` (dev) / `4000` (socket) | Dev server port & local socket fallback |

---

## Operational Endpoints

- `GET /health` — liveness check (`{ status: 'ok', uptime }`)
- `GET /health/ready` — readiness check (`{ status: 'ok', ready: true }`)
- `GET /stats` — active room counts per game and connected socket count
- `POST /cleanup` — removes rooms where all players are disconnected

---

## Contributing

Contributions are very welcome! Whether it's fixing a bug, improving accessibility, polishing animations, or adding a brand-new notebook game, please read [CONTRIBUTING.md](./CONTRIBUTING.md) to get started.
