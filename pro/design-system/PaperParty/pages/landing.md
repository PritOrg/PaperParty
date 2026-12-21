# PaperParty — Page Override: Landing (`/`)

Overrides `design-system/PaperParty/MASTER.md` for the landing page.

## Layout
- **Pattern**: Hero (sticky CTA) > Feature grid / game cards (4–6) > social proof > CTA.
- **Grid**: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6`, max-w-4xl, w-full, px-2.
- **Responsive padding**: `px-4 sm:px-6 lg:px-8`.
- **Content width**: Max 4xl container, centered.

## Typography
- **H1**: Caveat 700, `text-4xl sm:text-6xl md:text-7xl lg:text-8xl`, gradient text
  (`bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600`).
- **Body**: Quicksand 400, `text-xs sm:text-base`, `max-w-2xl`, leading-relaxed.

## Components
- **GameCard**: Clay card — `glass rounded-2xl p-4 sm:p-6 border-2 border-dashed border-gray-300 hover:border-gray-400 transition-colors group relative cursor-pointer transition-all duration-300 hover:-translate-y-1`.
- **Icon**: lucide-react or inline SVG (no emojis), `w-16 h-16 sm:w-20 sm:h-20`, accent color.
- **CTA**: Sticky hero CTA + after features + bottom; vibrant accent `#F59E0B`.

## Motion
- Game cards stagger-in on load: 300–450ms, `back.out(1.4)`, `stagger: { each: 0.06 }`.
- Hover: `-translate-y-1` (transform only — compositor-safe), 150–300ms.
- Reduced motion: disable hover translate, render final state.

## Accessibility
- Each GameCard: `role="button"`, `aria-label="Play {title}"`, `tabIndex={0}`, keyboard
  activation (Enter/Space).
- cursor-pointer on all clickable elements.
- Hover states with smooth transitions (150–300ms).

## Anti-patterns
- No muted colors; no low energy; no complex shadows; no 3D effects.
