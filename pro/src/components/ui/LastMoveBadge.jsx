import React from 'react';
import { Sparkles } from 'lucide-react';

/**
 * Displays who performed the most recent move and what action was taken.
 */
const LastMoveBadge = ({ playerName, action }) => {
  if (!playerName || !action) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sketch-border px-3.5 py-1.5 rounded-full inline-flex items-center gap-2 text-xs sm:text-sm paper-font text-ink/85 animate-move-pop"
    >
      <Sparkles size={14} className="text-[#F59E0B] flex-shrink-0" aria-hidden="true" />
      <span>
        <strong className="text-ink">{playerName}</strong> {action}
      </span>
    </div>
  );
};

export default LastMoveBadge;
