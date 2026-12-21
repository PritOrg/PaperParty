# Dots & Boxes (DAB) — Implementation Plan / Status

> Status snapshot updated: 2026-05-25. Core DAB gameplay is implemented in `api/game-logic/dab.js` and `pro/src/dab/DabGame.jsx`; this document keeps the original design intent plus current notes.

## Current implementation status

- ✅ Server manager: `api/game-logic/dab.js` (`dab_*` events)
- ✅ Frontend route: `/dab` (`pro/src/App.jsx`) and landing card
- ✅ SVG-based board rendering (avoids large DOM grid)
- ✅ Zoom/pan via `react-zoom-pan-pinch`
- ✅ 2-4 player rooms, custom/classic/extended/marathon sizing
- ✅ Turn handling, box claiming, score tracking, win/tie end state
- ✅ Reconnect flow (`dab_reconnect`) and disconnect handling
- ✅ Redo/undo request flow (`dab_requestRedo` / `dab_respondRedo` / undo result events)
- ✅ E2E coverage exists (`e2e/dab.spec.js`)

## Data Model

Box dimensions: `rows × cols`.
Dots grid: `(rows+1) × (cols+1)`.

### Grid sizing

| Mode         | rows | cols | total boxes | dots per side |
| ------------ | ---: | ---: | ----------: | ------------- |
| Classic      | 9    | 9    | 81          | 10×10         |
| Extended     | 14   | 14   | 196         | 15×15         |
| Marathon     | 19   | 19   | 361         | 20×20         |
| Custom (min) | 1    | 1    | 1           | 2×2           |
| Custom (max) | 30   | 30   | 900         | 31×31         |

### Board arrays

```text
boxes[r][c]            = playerIndex | null    // rows × cols
horizontalLines[r][c]  = playerIndex | null    // (rows+1) × cols  — line above box[r][c]
verticalLines[r][c]    = playerIndex | null    // rows × (cols+1)  — line left of box[r][c]
```

### Player colors (seat order)

| Seat         | Color |
| ------------ | ----- |
| P1 (index 0) | `#2a2a3e` / project ink-blue palette |
| P2 (index 1) | `#c73e1d` |
| P3 (index 2) | `#2d4a8f` |
| P4 (index 3) | `#2f5233` |

(Frontend also uses sketch-theme palette constants.)

## Socket events

| Event | Direction | Purpose |
|---|---|---|
| `dab_createRoom` | C→S | Create room (`mode/customRows/customCols/customPlayers`, player profile) |
| `dab_joinRoom` | C→S | Join existing room |
| `dab_startGame` | C→S | Host starts game |
| `dab_makeMove` | C→S | Place horizontal/vertical line (`lineType`, `r`, `c`) |
| `dab_requestRedo` | C→S | Request undo/redo of last move |
| `dab_respondRedo` | C→S | Accept/deny redo request |
| `dab_restartGame` | C→S | Restart/rematch |
| `dab_leaveRoom` | C→S | Leave room |
| `dab_reconnect` | C→S | Restore session by room/player |
| `dab_requestRoomInfo` | C→S | Ask for current room snapshot |
| `dab_roomInfo` | S→C | Full room state |
| `dab_gameStarted` | S→C | Game started |
| `dab_moveResult` / `dab_moveMade` | S→C | Move applied (see implementation for exact payload) |
| `dab_redoRequested` | S→C | Redo request pending |
| `dab_redoCancelled` | S→C | Redo request timed out/cancelled |
| `dab_moveUndone` | S→C | Move reverted after accepted redo |
| `dab_redoResponse` | S→C | Redo denied/failed response |
| `dab_gamePaused` | S→C | Paused due to disconnect conditions |
| `dab_gameOver` | S→C | Final scores/winner |
| `dab_playerLeft` | S→C | Player disconnected/left |
| `dab_gameRestarted` | S→C | Restarted |
| `dab_alert` | S→C | User-facing validation/error message |

## Box-check algorithm (authoritative)

Triggered after every valid line placement.

### After placing `horizontalLines[r][c]`
- Check box above: `boxes[r-1][c]` if `r > 0`
- Check box below: `boxes[r][c]` if `r < rows`

### After placing `verticalLines[r][c]`
- Check box left: `boxes[r][c-1]` if `c > 0`
- Check box right: `boxes[r][c]` if `c < cols`

### A box `[r][c]` is complete when all 4 sides are non-null
```text
top:    horizontalLines[r][c]
bottom: horizontalLines[r+1][c]
left:   verticalLines[r][c]
right:  verticalLines[r][c+1]
```

### Turn rule
- If one or more boxes are claimed by the move: same player goes again.
- If no box is claimed: advance to next connected/eligible player.

### Win condition
- Game ends when all boxes are claimed (`sum(scores) === rows * cols`).
- Highest score wins; ties are possible.

## Engineering safeguards

1. **SVG rendering over CSS-grid cells** for large boards (especially up to 30x30).
2. **`vector-effect: non-scaling-stroke`** / non-scaling stroke behavior for lines at zoom levels.
3. **Ghost-turn protection**: disconnected players are tracked and turn progression avoids stuck turns.
4. **Reconnect support**: client stores reconnect info and emits `dab_reconnect`; server restores socket/player state.
5. **Strict payload validation**: line type/r/c bounds and turn/occupancy checks before mutation.
6. **Redo safety**: redo is constrained to last move context and cleared on timeout/disconnect/invalid state.

## Frontend UX notes

- Pre-game setup supports mode/size selection and profile/avatar.
- Lobby shows room code and players; host starts game.
- Board supports zoom/pan for dense grids.
- Last move/claimed boxes/turn indicators provide feedback.
- Undo UI appears for redo requests; game-over uses report/confetti flows.

## Files

```text
api/game-logic/dab.js
api/test/dab.test.js
pro/src/dab/DabGame.jsx
pro/src/dab/DabPreGame.jsx
e2e/dab.spec.js
```
