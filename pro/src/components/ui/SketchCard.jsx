import React from 'react';

/**
 * PaperParty SketchCard — sketch card container.
 *
 * Consistent card styling per ui-ux-pro-max card guidelines
 * (rounded-3xl, border-4, double shadow, consistent internal spacing).
 */
const SketchCard = ({ children, className = '' }) => {
  return <div className={`sketch-card ${className}`}>{children}</div>;
};

export default SketchCard;
