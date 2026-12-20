import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameContext } from '../context/GameContext';
import Swal from 'sweetalert2';
import { User, BookOpen, PenTool, Share2, Zap, Circle } from 'lucide-react';

const BingoIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <text x="24" y="28" textAnchor="middle" className="text-lg font-bold" fill="currentColor">
      B
    </text>
  </svg>
);

const TicTacToeIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <line x1="16" y1="4" x2="16" y2="44" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <line x1="32" y1="4" x2="32" y2="44" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <line x1="4" y1="16" x2="44" y2="16" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <line x1="4" y1="32" x2="44" y2="32" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <text x="10" y="14" className="text-lg font-bold" fill="currentColor">X</text>
    <text x="26" y="30" className="text-lg font-bold" fill="currentColor">O</text>
  </svg>
);

const UTTTIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <rect x="26" y="2" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <rect x="2" y="26" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <rect
      x="26"
      y="26"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeDasharray="4 2"
    />
    <text x="12" y="16" className="text-sm font-bold" fill="currentColor">X</text>
    <text x="36" y="40" className="text-sm font-bold" fill="currentColor">O</text>
  </svg>
);

const DotsAndBoxesIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <circle cx="8" cy="8" r="3" fill="currentColor" />
    <circle cx="24" cy="8" r="3" fill="currentColor" />
    <circle cx="40" cy="8" r="3" fill="currentColor" />
    <circle cx="8" cy="24" r="3" fill="currentColor" />
    <circle cx="24" cy="24" r="3" fill="currentColor" />
    <circle cx="40" cy="24" r="3" fill="currentColor" />
    <circle cx="8" cy="40" r="3" fill="currentColor" />
    <circle cx="24" cy="40" r="3" fill="currentColor" />
    <line x1="8" y1="8" x2="24" y2="8" stroke="currentColor" strokeWidth="2" />
    <line x1="8" y1="24" x2="8" y2="8" stroke="currentColor" strokeWidth="2" />
    <line x1="24" y1="24" x2="40" y2="24" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <line x1="40" y1="24" x2="40" y2="8" stroke="currentColor" strokeWidth="2" />
    <line x1="8" y1="40" x2="8" y2="24" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
  </svg>
);

const SOSIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <text x="12" y="16" className="text-sm font-bold" fill="currentColor">S</text>
    <text x="24" y="28" className="text-sm font-bold" fill="currentColor">O</text>
    <text x="36" y="40" className="text-sm font-bold" fill="currentColor">S</text>
  </svg>
);

const Connect4Icon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <rect x="4" y="8" width="40" height="32" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <circle cx="12" cy="16" r="4" fill="#ef4444" />
    <circle cx="24" cy="16" r="4" fill="#eab308" />
    <circle cx="36" cy="16" r="4" fill="#ef4444" />
    <circle cx="12" cy="28" r="4" fill="#eab308" />
    <circle cx="24" cy="28" r="4" fill="#ef4444" />
    <circle cx="36" cy="28" r="4" fill="#eab308" />
  </svg>
);

const GAMES = [
  {
    title: 'Bingo',
    description: 'The classic 5x5 numbers game. Race to cross out your lines and shout BINGO!',
    icon: BingoIcon,
    accent: 'text-pink-600',
    path: '/bingo',
    badge: 'NEW',
  },
  {
    title: 'Tic Tac Toe',
    description: 'Strategize and outsmart your opponent in this timeless 3x3 battle.',
    icon: TicTacToeIcon,
    accent: 'text-blue-600',
    path: '/tictactoe',
  },
  {
    title: 'Ultimate Tic-Tac-Toe',
    description: 'The mind-bending 9x9 grid where every move sends your opponent to a new battlefield!',
    icon: UTTTIcon,
    accent: 'text-green-600',
    path: '/uttt',
  },
  {
    title: 'Dots & Boxes',
    description: 'Connect the dots and claim boxes in this classic strategy game!',
    icon: DotsAndBoxesIcon,
    accent: 'text-orange-600',
    path: '/dab',
  },
  {
    title: 'SOS',
    description: 'Place S or O to form SOS patterns. Quick to learn, hard to master!',
    icon: SOSIcon,
    accent: 'text-red-600',
    path: '/sos',
  },
  {
    title: 'Connect 4',
    description: 'Drop discs to get 4 in a row. Classic gravity gameplay with smooth animations!',
    icon: Connect4Icon,
    accent: 'text-yellow-600',
    path: '/connect4',
  },
];

/**
 * GameCard — claymorphism game card, accessible, 60fps-safe hover.
 *
 * - role="button" + aria-label + tabIndex + keyboard activation (Enter/Space).
 * - Hover uses transform only (-translate-y-1) — compositor-safe.
 * - Focus ring visible (ring token).
 * - No emoji icons (inline SVG / lucide).
 */
const GameCard = ({ title, description, icon: Icon, accent, path, badge }) => {
  const handleClick = () => {
    // eslint-disable-next-line no-restricted-globals
    location.href = path;
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Play ${title}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={[
        'relative group cursor-pointer transition-all duration-300 ease-out',
        'glass rounded-3xl p-4 sm:p-6 border-4 border-gray-300/60 hover:border-gray-400 transition-colors',
        'shadow-[3px_3px_0px_rgba(0,0,0,0.1)] inset-[0_0_0_1px_rgba(255,255,255,0.5)]',
        'hover:-translate-y-1 hover:shadow-[4px_4px_0px_rgba(0,0,0,0.15)]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EC4899]/40 focus-visible:ring-offset-2',
      ].join(' ')}
    >
      <div className="absolute -inset-1 bg-gradient-to-r from-transparent via-[#EC4899]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="relative flex items-start gap-4">
        <div className={`w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-2xl ${accent} flex items-center justify-center shadow-[2px_2px_0px_rgba(0,0,0,0.2)]`}>
          <Icon />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base sm:text-xl font-bold hand-drawn text-ink">{title}</h3>
            {badge && (
              <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full bg-[#F59E0B] text-[#0F172A] font-bold">
                {badge}
              </span>
            )}
          </div>
          <p className="text-[10px] sm:text-sm paper-font text-ink/60 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="mt-3 sm:mt-4 flex items-center gap-2 text-xs sm:text-sm text-ink/40 group-hover:text-ink/60 transition-colors">
        <PenTool size={12} aria-hidden="true" />
        <span>Click to play</span>
      </div>
    </div>
  );
};

const PaperPartyLanding = () => {
  const { playerName, setPlayerName } = useGameContext();
  const navigate = useNavigate();

  useEffect(() => {
    if (!playerName) {
      Swal.fire({
        title: 'Welcome to PaperParty!',
        text: 'What is your name, player?',
        input: 'text',
        inputPlaceholder: 'Enter your name...',
        allowOutsideClick: false,
        confirmButtonText: "Let's Play!",
        customClass: {
          popup: 'glass rounded-3xl paper-font',
          title: 'hand-drawn text-3xl text-ink',
          confirmButton: 'bg-[#EC4899] hover:bg-[#DB2777] px-8 py-3 rounded-3xl font-bold text-white shadow-[3px_3px_0px_rgba(0,0,0,0.2)] active:scale-95 transition-all',
        },
        buttonsStyling: false,
        inputValidator: (value) => {
          if (!value || !value.trim()) return 'We need a name to start the party!';
        },
      }).then((result) => {
        if (result.isConfirmed) {
          setPlayerName(result.value.trim());
          navigate('/');
        }
      });
    }
  }, [playerName, setPlayerName, navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `repeating-linear-gradient(transparent, transparent 23px, #333 24px)`,
          backgroundSize: '100% 24px',
        }}
        aria-hidden="true"
      />

      <div className="absolute top-4 left-4 w-32 h-32 text-ink/10 transform -rotate-12" aria-hidden="true">
        <BookOpen size={128} strokeWidth={0.5} />
      </div>
      <div className="absolute bottom-4 right-4 w-24 h-24 text-ink/10 transform rotate-12" aria-hidden="true">
        <Share2 size={96} strokeWidth={0.5} />
      </div>
      <div className="absolute top-1/4 right-8 w-16 h-16 text-ink/10 transform rotate-45" aria-hidden="true">
        <Zap size={64} strokeWidth={0.5} />
      </div>
      <div className="absolute bottom-1/4 left-8 w-12 h-12 text-ink/10 transform -rotate-30" aria-hidden="true">
        <Circle size={48} strokeWidth={0.5} />
      </div>

      <div className="relative text-center mb-8 sm:mb-16">
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl hand-drawn mb-2 sm:mb-4 text-transparent bg-clip-text bg-gradient-to-r from-[#EC4899] to-[#8B5CF6]">
          PaperParty
        </h1>
        <div className="flex items-center justify-center gap-2 text-ink/60">
          <PenTool size={14} aria-hidden="true" />
          <p className="text-xs sm:text-base paper-font max-w-2xl text-ink/70">
            Multiplayer games that feel like the back of your notebook.
          </p>
        </div>
        <div className="mt-3 flex items-center justify-center gap-1">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]/40" aria-hidden="true" />
          ))}
        </div>
      </div>

      <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 max-w-4xl w-full px-2">
        {GAMES.map((game, i) => (
          <GameCard
            key={game.path}
            title={game.title}
            description={game.description}
            icon={game.icon}
            accent={game.accent}
            path={game.path}
            badge={game.badge}
            style={{ animationDelay: `${i * 0.08}s` }}
          />
        ))}
      </div>

      {playerName && (
        <div className="relative mt-8 sm:mt-12 paper-font text-ink/60 glass px-4 sm:px-6 py-2 sm:py-3 rounded-full flex items-center gap-2 text-xs sm:text-base">
          <div className="absolute -left-3 w-6 h-6 rounded-full bg-[#EC4899] flex items-center justify-center">
            <User size={12} className="text-white" aria-hidden="true" />
          </div>
          <span>Playing as</span>
          <span className="font-bold text-[#EC4899]">{playerName}</span>
        </div>
      )}

      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-1 text-ink/30 text-xs" aria-hidden="true">
        <Circle size={6} />
        <Circle size={6} />
        <Circle size={6} />
      </div>
    </div>
  );
};

export default PaperPartyLanding;
