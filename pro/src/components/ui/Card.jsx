import React from 'react';

/**
 * PaperParty Card — claymorphism card, accessible, consistent styling.
 *
 * Follows ui-styling card structure (rounded-xl shadow-md p-6 → rounded-3xl shadow-lg)
 * and ui-ux-pro-max card guidelines: consistent card styles, space-y-4 internal spacing.
 */
const Card = ({ children, className = '', padding = 'p-6', ...props }) => {
  return (
    <div
      className={[
        'bg-[#fffef9] border-4 border-ink rounded-3xl shadow-[3px_3px_0px_rgba(0,0,0,0.1)] inset-[0_0_0_1px_rgba(255,255,255,0.5)]',
        padding,
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
