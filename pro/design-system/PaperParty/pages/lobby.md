# PaperParty — Page Override: Lobby (`RoomLobby` / `GameLobby`)

Overrides `design-system/PaperParty/MASTER.md` for room lobby pages.

## Layout
- **Pattern**: Centered clay card (`sketch-card p-8 max-w-sm w-full space-y-6`) on `min-h-screen bg-paper flex items-center justify-center p-4`.
- **Card**: `rounded-2xl shadow-lg p-6` consistent card styling; internal `space-y-4`.

## Components
- **Room code**: `text-3xl font-sketch text-ink tracking-widest`, copy button beside it.
- **Player list**: `player-badge` rows with connection status (☑️/☐) and host label.
- **Empty slots**: `opacity: 0.4`, waiting placeholder.
- **Spectators**: Separate section with 👁️ icon + `aria-label="Spectator {name}"`.
- **Actions**: Share (Web Share API), Copy, Start (host, disabled until min players), Leave.

## Motion
- "Waiting…" dots: `sketch-wiggle` 2s infinite (transform only — `rotate`/`translateY`).
- Ready banner: `sketch-wiggle` when not ready; `none` when ready.
- Start button press: `active:scale-95` (transform only).
- Countdown overlay: opacity + scale transform, 300–450ms.
- Reduced motion: disable wiggle/pulse, render static ready state.

## Accessibility
- Start button: `disabled={!canStart}`, `aria-disabled`, `opacity-50 cursor-not-allowed` when
  disabled; `aria-label="Start {gameName}"`.
- Copy button: `aria-label="Copy room code"`; announce "Copied!" via toast/aria-live.
- Share button: `aria-label="Invite friends to {gameName}"`.
- Leave button: destructive styling, confirm dialog before leaving.
- Player rows: `aria-label="{name}, {connected ? 'connected' : 'waiting'}"`.
- Connection dots animation paused under reduced motion.

## Anti-patterns
- No animating layout properties on the status banner (use transform-only wiggle).
- No unlabeled icon buttons.
