import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import SoundToggle from './SoundToggle';

/**
 * Shared pre-game hero wrapper for PaperParty games:
 * provides a consistent Back-to-Games escape hatch, game-like title + tagline hero,
 * player-count badge, and centered sketch-card container.
 */
const PreGameHero = ({ title, tagline, playersLabel, children }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-paper flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            aria-label="Back to games"
            className="sketch-button px-3 py-2 min-w-[44px] min-h-[44px] inline-flex items-center gap-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink active:scale-95"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>All Games</span>
          </button>

          <div className="flex items-center gap-2">
            {playersLabel && (
              <span className="inline-flex items-center gap-1.5 text-xs paper-font px-3 py-1.5 rounded-full sketch-border text-ink/80">
                <Users size={13} aria-hidden="true" />
                {playersLabel}
              </span>
            )}
            <SoundToggle />
            <ThemeToggle />
          </div>
        </div>

        <div className="sketch-card p-6 sm:p-8 space-y-6">
          <header className="text-center space-y-1.5 border-b border-ink/10 pb-4">
            <h1 className="text-3xl sm:text-4xl font-sketch text-ink">{title}</h1>
            {tagline && <p className="paper-font text-sm text-ink/70">{tagline}</p>}
          </header>

          {children}
        </div>
      </div>
    </div>
  );
};

export default PreGameHero;
