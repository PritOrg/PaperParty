import React from 'react';

/**
 * PaperParty SketchButton — sketch-style button, accessible + 60fps-safe.
 *
 * Kept for backward compatibility with existing games. Press feedback uses
 * transform only (rotate + translateY) — compositor-safe, no layout jitter.
 * Touch target enforced via padding; icon-only users should pass aria-label.
 */
const SketchButton = ({ children, onClick, disabled, className = '', type = 'button', ariaLabel }) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-label={ariaLabel}
      className={`sketch-button ${disabled ? 'opacity-50 cursor-not-allowed scale-100' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

export default SketchButton;
