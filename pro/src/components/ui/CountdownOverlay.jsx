import React, { useState, useEffect, useRef } from 'react';

/**
 * CountdownOverlay — 60fps-safe countdown.
 *
 * Uses transform (scale) + opacity only — no layout-triggering properties.
 * Replaces animate-ping (which can trigger layout/paint) with a compositor-safe
 * scale pulse. Paused under prefers-reduced-motion.
 */
const CountdownOverlay = ({ onComplete }) => {
  const [count, setCount] = useState(3);
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (count === 0) {
      if (mountedRef.current) onComplete?.();
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [count, onComplete]);

  if (count === 0) return null;

  // Reduced motion: show number statically, no animation
  const prefersReducedMotion =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50">
      <span
        key={count}
        className={[
          'text-9xl font-sketch text-paper transition-transform duration-200 ease-out',
          prefersReducedMotion ? '' : 'animate-in',
        ].filter(Boolean).join(' ')}
        style={{
          transform: prefersReducedMotion ? 'none' : `scale(${count === 3 ? 0.5 : 1})`,
        }}
        aria-label={count}
        aria-live="polite"
      >
        {count}
      </span>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes countdown-pop {
          0% { transform: scale(0.4); opacity: 0; }
          60% { transform: scale(1.15); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        .animate-in { animation: countdown-pop 0.5s cubic-bezier(0.2, 0, 0, 1) both; }
      `}} />
    </div>
  );
};

export default CountdownOverlay;
