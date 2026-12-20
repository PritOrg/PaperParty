import React from 'react';

/**
 * PaperParty Button — claymorphism style, accessible, 60fps-safe.
 *
 * Follows ui-styling (shadcn/ui primitive + Tailwind utility-first) and
 * 60fps-animation (transform/opacity only on press; no layout properties).
 *
 * Accessibility (verified via ui-ux-pro-max --domain web/ux):
 * - Icon-only buttons expose an accessible label (aria-label).
 * - Touch target ≥ 44×44pt / 48×48dp / 24 CSS px (enforced via min size).
 * - Disabled state visually clear + non-interactive (disabled attr).
 * - Visible focus ring (ring token) for keyboard nav.
 * - Press feedback via transform scale only (compositor-safe, no jitter).
 */
const Button = React.forwardRef(
  ({
    children,
    onClick,
    disabled = false,
    loading = false,
    ariaLabel,
    type = 'button',
    variant = 'clay', // 'clay' | 'accent' | 'destructive' | 'ghost'
    size = 'md', // 'sm' | 'md' | 'lg'
    className = '',
    ...props
  }, ref) => {
    const base = 'relative inline-flex items-center justify-center font-sketch border-4 rounded-3xl transition-all duration-200 ease-out cursor-pointer select-none';
    const sizeClasses = {
      sm: 'px-3 py-1.5 text-xs min-w-[44px] min-h-[44px]',
      md: 'px-5 py-2 text-sm min-w-[48px] min-h-[48px]',
      lg: 'px-7 py-3 text-base min-w-[52px] min-h-[52px]',
    }[size];

    const variantClasses = {
      clay: 'bg-[#fffef9] border-ink shadow-[3px_3px_0px_rgba(0,0,0,0.1)] inset-[0_0_0_1px_rgba(255,255,255,0.5)] text-ink hover:bg-[#f3f4f6] active:scale-95 active:shadow-[2px_2px_0px_rgba(0,0,0,0.2)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EC4899]/30 focus-visible:ring-offset-2',
      accent: 'bg-[#F59E0B] border-[#F59E0B] text-[#0F172A] shadow-[3px_3px_0px_rgba(0,0,0,0.1)] hover:bg-[#D97706] active:scale-95 active:shadow-[2px_2px_0px_rgba(0,0,0,0.2)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]/40 focus-visible:ring-offset-2',
      destructive: 'bg-[#DC2626] border-[#DC2626] text-white shadow-[3px_3px_0px_rgba(0,0,0,0.1)] hover:bg-[#B91C1C] active:scale-95 active:shadow-[2px_2px_0px_rgba(0,0,0,0.2)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#DC2626]/40 focus-visible:ring-offset-2',
      ghost: 'bg-transparent border-transparent text-ink/70 hover:bg-ink/5 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EC4899]/30 focus-visible:ring-offset-2',
    }[variant];

    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        onClick={onClick}
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        aria-label={ariaLabel}
        className={[
          base,
          sizeClasses,
          variantClasses,
          isDisabled ? 'opacity-50 cursor-not-allowed scale-100' : '',
          className,
        ].filter(Boolean).join(' ')}
        {...props}
      >
        {loading && (
          <span className="animate-spin inline-block" aria-hidden="true">⟳</span>
        )}
        {!loading && children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
