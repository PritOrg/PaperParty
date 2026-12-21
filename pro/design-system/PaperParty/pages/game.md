# PaperParty — Page Override: Game (`/bingo`, `/tictactoe`, `/uttt`, `/dab`, `/sos`, `/connect4`)

Overrides `design-system/PaperParty/MASTER.md` for in-game pages.

## Layout
- **Pattern**: Top info zone (nav + room code + player avatars) > center canvas zone (board) > optional bottom controls.
- **Container**: `min-h-screen bg-paper flex flex-col`; nav `border-b border-ink/10 px-4 py-2`; main `flex-1 flex items-center justify-center p-4`.
- **Safe areas**: Top nav clears status bar; bottom controls get bottom inset.
- **Scroll**: Canvas zone centered; no content hidden behind fixed bars.

## Components
- **GameLayout**: Shell with back button, ThemeToggle, room-id copy button, player avatar row.
- **Board cells**: Clay buttons — `rounded-xl border-2 border-ink bg-paper/80 flex items-center justify-center`, min 44×44px touch target, `active:scale-95` (transform only).
- **Player badges**: `player-badge` — inline-block, border 2px currentColor, rounded-20px, Patrick Hand font.
- **Turn indicator**: Avatar row with active pulse ring; pulse via `opacity`/`scale` transform only.

## Motion
- Cell press: `active:scale-95` (transform, compositor-safe).
- Turn pulse: `animate-pulse` → replace with `opacity` keyframe (transform/opacity only).
- Last-move highlight: scale/opacity transform only, 200ms ease-out.
- Board reveal/stagger: 300–450ms stagger list.
- Reduced motion: disable pulse/highlight animations, render final state.

## Accessibility
- Board cells: `aria-label` with cell coordinates + state; `aria-current="true"` on active turn.
- Icon-only controls (back, copy, theme): accessible labels via `aria-label`/`title`.
- Focus ring visible on keyboard nav (ring token `--color-ring`).
- Disabled cells visually clear (`opacity-50`, `cursor-not-allowed`, `disabled`).

## Anti-patterns
- No animating `width`/`height`/`top`/`left` on cells (layout thrash).
- No emoji icons.
