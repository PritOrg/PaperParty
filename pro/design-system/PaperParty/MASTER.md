# PaperParty — Design System (MASTER.md)

**Source of Truth** for the PaperParty multiplayer game frontend (`pro/`).
Generated with `@ui-ux-pro-max` design intelligence + `@ui-styling` (shadcn/ui + Tailwind v4)
+ `@60fps-animation` (compositor-only motion). Hierarchical retrieval: page overrides in
`pages/` take precedence over this Master.

---

## 1. Product & Audience

- **Product type**: Entertainment — social / casual multiplayer games (Bingo, Tic-Tac-Toe,
  Ultimate Tic-Tac-Toe, Dots & Boxes, SOS, Connect 4).
- **Target audience**: C-end consumers; casual play sessions (commute, leisure, work breaks);
  friends & family rooms; short round-based matches.
- **Stack**: React 18 + Vite + Tailwind CSS v4 (`@tailwindcss/vite`), framer-motion,
  lucide-react, socket.io-client, React Router 6.
- **Platform**: Web (desktop + mobile). Mobile-safe areas, touch targets, and reduced motion
  apply; native-only concerns (Dynamic Type, haptics, bottom nav) do not.

---

## 2. Style Direction (resolved via `--design-system`)

- **Style name**: Claymorphism — soft 3D, chunky, playful, toy-like, bubbly.
- **Defining traits**: Thick borders (3–4px), rounded corners (16–24px), double shadows
  (inner + outer), soft press states, fluffy elements, smooth transitions.
- **Mode support**: Light supported; dark conditional.
- **Performance**: Low cost — no heavy animation drivers; no large images.
- **Accessibility risk**: Conditional — requires 4.5:1 text contrast, visible keyboard focus,
  reduced-motion support.
- **Anti-patterns to avoid**: Muted colors, low energy, complex shadows, 3D effects that hurt
  contrast, emoji-as-structural-icons.

---

## 3. Color Tokens (semantic, theme-mapped)

| Role | Light | Dark | CSS Variable | Notes |
|---|---|---|---|---|
| Primary | `#EC4899` | `#EC4899` | `--color-primary` | Cheerful pink |
| On Primary | `#000000` | `#FFFFFF` | `--color-on-primary` | |
| Secondary | `#8B5CF6` | `#8B5CF6` | `--color-secondary` | Reward purple |
| On Secondary | `#000000` | `#FFFFFF` | `--color-on-secondary` | |
| Accent / CTA | `#F59E0B` | `#F59E0B` | `--color-accent` | Reward gold |
| On Accent / CTA | `#0F172A` | `#FFFFFF` | `--color-on-accent` | |
| Background | `#FDF2F8` | `#1a1a2e` | `--color-background` | Paper-tinted light |
| Foreground | `#0F172A` | `#e5e7eb` | `--color-foreground` | |
| Card | `#FFFFFF` | `#252542` | `--color-card` | |
| Card Foreground | `#0F172A` | `#e5e7eb` | `--color-card-foreground` | |
| Muted | `#FDF4F8` | `#0F1F2B` | `--color-muted` | |
| Muted Foreground | `#475569` | `#94a3b8` | `--color-muted-foreground` | |
| Border | `#FCE9F2` | `#374151` | `--color-border` | Clay border |
| Destructive | `#DC2626` | `#dc2626` | `--color-destructive` | |
| On Destructive | `#FFFFFF` | `#FFFFFF` | `--color-on-destructive` | |
| Ring | `#EC4899` | `#EC4899` | `--color-ring` | Focus ring |

**Theme tokens**: map every surface/text/icon via these semantic variables — no ad-hoc
per-screen hex values. Test both themes before delivery.

---

## 4. Typography

- **Heading**: Caveat (400/500/600/700) — handwritten, personal, friendly.
- **Body**: Quicksand (300/400/500/600/700) — rounded, legible at mobile sizes.
- **Google Fonts import**:
  ```css
  @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;500;600;700&family=Quicksand:wght@300;400;500;600;700&display=swap');
  ```
- **Tailwind v4 theme** (in `index.css` `@theme`):
  ```js
  fontFamily: {
    heading: ['Caveat', 'cursive'],
    body: ['Quicksand', 'sans-serif'],
  }
  ```
- **Mood**: handwritten, personal, friendly, casual, warm, charming.
- **Best for**: Creative portfolios, lifestyle brands, casual games — matches PaperParty.

Existing local fonts (`Permanent Marker`, `Schoolbell`, `Patrick Hand`) remain as fallbacks
and hand-drawn accents; new headings should prefer Caveat.

---

## 5. Spacing & Layout

- **Density**: 3/10 — spacious. Spacing scale 16–64px (Tailwind `gap-4`/`gap-6`/`gap-8`,
  `p-4`/`p-6`/`p-8`).
- **Grid gaps**: Use consistent gap utilities (`gap-4`, `gap-6`, `gap-8`); never margins on
  individual grid items.
- **Responsive padding**: `px-4 sm:px-6 lg:px-8` — increase horizontal insets on larger widths.
- **Content width**: Max-width containers per device class (phone/tablet/desktop); avoid
  edge-to-edge long text on tablets.
- **Section spacing hierarchy**: 16/24/32/48 vertical tiers by hierarchy.
- **Touch targets**: ≥44pt (iOS) / ≥48dp (Android) / ≥24 CSS px (web WCAG 2.2). Expand hit
  area when the visual icon is smaller. Keep ≥8dp spacing between adjacent touchables.
- **Safe areas**: Respect top/bottom safe areas for fixed headers, tab bars, and bottom CTA
  bars; add scroll-content insets so lists are not hidden behind sticky bars.

---

## 6. Motion (compositor-only, 60fps)

- **Tier**: Standard (5/10). Stagger list on load/scroll: 300–450ms, `back.out(1.4)`,
  stagger `each: 0.06`, `from: 'start'`.
- **Core rule**: Animate only `transform` and `opacity` per frame. Never animate
  `width`/`height`/`top`/`left`/`margin`/`padding`/`box-shadow`/`filter`.
- **height: auto**: Use CSS grid `0fr → 1fr` (`overflow: hidden`, `min-height: 0`) or
  `interpolate-size: allow-keywords`.
- **Box shadow**: Paint once on `::after`; animate only its `opacity`.
- **FLIP**: For layout changes (reorder/resize/move), batch all `getBoundingClientRect()`
  reads before mutating, then play `transform` back to identity via WAAPI `animate()`.
- **will-change**: Apply just-in-time on `pointerenter`; remove on `transitionend`. Never
  blanket-apply.
- **Reduced motion**: Gate non-essential motion behind
  `@media (prefers-reduced-motion: reduce)`; in JS check
  `matchMedia('(prefers-reduced-motion: reduce)').matches` and render final state immediately.
- **Verify**: DevTools Performance — only "Composite Layers" per frame; no purple Layout /
  green Paint bars; paint flashing shows nothing; stable 60fps.

---

## 7. Accessibility (verified via `--domain ux` / `--domain web`)

- **Icon-only buttons**: Expose an accessible label (`aria-label` or `aria-labelledby`);
  never an unlabeled icon control (Critical).
- **Touch targets**: ≥44×44pt iOS / ≥48×48dp Android / ≥24×24 CSS px web (Critical).
- **Loading feedback**: Skeleton screens or spinners during async ops; never a blank frozen
  screen (High). Disable buttons + show loading state during async actions to prevent double
  submission (High).
- **aria-busy**: Use stable skeleton or progress with `aria-busy`; no flickering spinners
  (High).
- **Continuous animation**: Infinite animation for loading indicators only, never decorative
  elements (Medium).
- **Keyboard focus**: Focus order matches visual order; visible focus ring (ring token);
  descriptive interactive labels.
- **Disabled states**: Visually clear (`opacity-50`, `cursor-not-allowed`), non-interactive
  (`disabled` attribute).
- **Icons**: Decorative icons beside visible text → `aria-hidden="true"`; meaningful icons
  need a text alternative; icon controls announce selected/pressed/expanded state.
- **Color**: Not the only indicator; contrast ≥4.5:1 normal text, ≥3:1 large text / non-text
  UI, in both light and dark themes.
- **Reduced motion**: Supported without layout breakage; auto-rotating content has pause/
  stop controls and stops on focus or reduced motion.
- **Forms**: Labels, hints, clear inline error messages; failed forms retain inline errors;
  multi-error forms focus a linked error summary after submit.

---

## 8. Pre-Delivery Checklist

- [ ] No emojis as icons (use SVG: lucide-react).
- [ ] All icons from a consistent family (lucide-react) and style.
- [ ] Pressed-state visuals do not shift layout bounds or cause jitter.
- [ ] Semantic theme tokens used consistently (no ad-hoc per-screen hardcoded colors).
- [ ] All tappable elements provide clear pressed feedback (ripple/opacity/elevation).
- [ ] Touch targets ≥44×44pt / 48×48dp / 24 CSS px.
- [ ] Micro-interaction timing uses shared, platform-appropriate tokens.
- [ ] Disabled states visually clear and non-interactive.
- [ ] Screen-reader focus order matches visual order; labels descriptive.
- [ ] Primary text contrast ≥4.5:1 in both light and dark mode.
- [ ] Dividers/borders and interaction states distinguishable in both modes.
- [ ] Modal/drawer scrim measured against real background; foreground legible.
- [ ] Safe areas respected for headers, tab bars, bottom CTA bars.
- [ ] Scroll content not hidden behind fixed/sticky bars.
- [ ] Verified on 375px / 768px / 1024px / 1440px, portrait + landscape.
- [ ] `prefers-reduced-motion` honored; animations compositor-only (no per-frame Layout/
  Paint).
- [ ] Decorative icons hidden from accessibility tree; meaningful icons labeled.

---

## 9. Page Overrides

Check `design-system/PaperParty/pages/<page-name>.md` for page-specific deviations. If a page
file does not exist, use the Master rules exclusively.
