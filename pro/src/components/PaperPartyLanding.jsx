import React, { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { User, PenTool, Sparkles, Users, Play, Edit3 } from 'lucide-react';
import { useGameContext } from '../context/GameContext';
import SoundToggle from './ui/SoundToggle';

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
    <text x="10" y="14" className="text-lg font-bold" fill="currentColor">
      X
    </text>
    <text x="26" y="30" className="text-lg font-bold" fill="currentColor">
      O
    </text>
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
    <text x="12" y="16" className="text-sm font-bold" fill="currentColor">
      X
    </text>
    <text x="36" y="40" className="text-sm font-bold" fill="currentColor">
      O
    </text>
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
    <text x="12" y="16" className="text-sm font-bold" fill="currentColor">
      S
    </text>
    <text x="24" y="28" className="text-sm font-bold" fill="currentColor">
      O
    </text>
    <text x="36" y="40" className="text-sm font-bold" fill="currentColor">
      S
    </text>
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

const MemoryIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <rect x="6" y="6" width="16" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
    <rect x="26" y="6" width="16" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <rect x="6" y="26" width="16" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
    <rect x="26" y="26" width="16" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="14" cy="14" r="3" fill="currentColor" />
    <circle cx="34" cy="34" r="3" fill="currentColor" />
  </svg>
);

const GomokuIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <line x1="8" y1="24" x2="40" y2="24" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2" />
    <line x1="24" y1="8" x2="24" y2="40" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2" />
    <circle cx="14" cy="14" r="3.5" fill="#EC4899" />
    <circle cx="24" cy="24" r="3.5" fill="#EC4899" />
    <circle cx="34" cy="34" r="3.5" fill="#EC4899" />
    <circle cx="34" cy="14" r="3.5" fill="none" stroke="#8B5CF6" strokeWidth="2" />
  </svg>
);

const HangmanIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <line x1="10" y1="42" x2="32" y2="42" stroke="currentColor" strokeWidth="2.5" />
    <line x1="16" y1="42" x2="16" y2="8" stroke="currentColor" strokeWidth="2.5" />
    <line x1="16" y1="8" x2="32" y2="8" stroke="currentColor" strokeWidth="2.5" />
    <circle cx="32" cy="16" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
    <line x1="32" y1="20" x2="32" y2="30" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const BattleshipIcon = () => (
  <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
    <rect x="6" y="6" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2" />
    <rect x="12" y="18" width="24" height="8" rx="4" fill="currentColor" opacity="0.8" />
    <circle cx="20" cy="22" r="2.5" fill="#ef4444" />
    <circle cx="30" cy="22" r="2.5" fill="#ef4444" />
  </svg>
);

const GAMES = [
  {
    title: 'Bingo',
    description: 'The classic 5x5 numbers game. Race to cross out your lines and shout BINGO!',
    icon: BingoIcon,
    accent: 'text-pink-600',
    path: '/bingo',
    playersLabel: '2–10 players',
    badge: 'POPULAR',
  },
  {
    title: 'Tic Tac Toe',
    description: 'Strategize and outsmart your opponent in this timeless 3x3 battle.',
    icon: TicTacToeIcon,
    accent: 'text-blue-600',
    path: '/tictactoe',
    playersLabel: '2 players',
  },
  {
    title: 'Ultimate Tic-Tac-Toe',
    description: 'The mind-bending 9x9 grid where every move sends your opponent to a new battlefield!',
    icon: UTTTIcon,
    accent: 'text-green-600',
    path: '/uttt',
    playersLabel: '2 players',
  },
  {
    title: 'Dots & Boxes',
    description: 'Connect the dots and claim boxes in this classic strategy game!',
    icon: DotsAndBoxesIcon,
    accent: 'text-orange-600',
    path: '/dab',
    playersLabel: '2–4 players',
  },
  {
    title: 'SOS',
    description: 'Place S or O to form SOS patterns. Quick to learn, hard to master!',
    icon: SOSIcon,
    accent: 'text-red-600',
    path: '/sos',
    playersLabel: '2 + spectators',
    badge: 'NEW',
  },
  {
    title: 'Connect 4',
    description: 'Drop discs to get 4 in a row. Classic gravity gameplay with smooth animations!',
    icon: Connect4Icon,
    accent: 'text-yellow-600',
    path: '/connect4',
    playersLabel: '2 + spectators',
  },
  {
    title: 'Memory Match',
    description: 'Flip cards, find matching pairs, and chain bonus turns with friends!',
    icon: MemoryIcon,
    accent: 'text-purple-600',
    path: '/memory',
    playersLabel: '2–4 + spectators',
    badge: 'NEW',
  },
  {
    title: 'Gomoku',
    description: 'Classic 5-in-a-Row strategy on ruled paper. Claim 5 in any direction to win!',
    icon: GomokuIcon,
    accent: 'text-indigo-600',
    path: '/gomoku',
    playersLabel: '2 + spectators',
  },
  {
    title: 'Hangman',
    description: 'Guess the secret notebook word letter by letter before the sketch is complete!',
    icon: HangmanIcon,
    accent: 'text-rose-600',
    path: '/hangman',
    playersLabel: '2–6 + spectators',
    badge: 'NEW',
  },
  {
    title: 'Battleship',
    description: '8×8 grid-paper naval battle. Hunt and sink all 4 enemy ships to claim victory!',
    icon: BattleshipIcon,
    accent: 'text-sky-600',
    path: '/battleship',
    playersLabel: '2 + spectators',
    badge: 'NEW',
  },
];

const GameCard = ({ title, description, icon: Icon, accent, path, playersLabel, badge, onNavigate }) => {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onNavigate(path);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Play ${title}`}
      onClick={() => onNavigate(path)}
      onKeyDown={handleKeyDown}
      className={[
        'relative group cursor-pointer transition-transform duration-200 ease-out active:scale-95',
        'glass rounded-3xl p-5 sm:p-6 border-4 border-gray-300/60 hover:border-gray-400',
        'shadow-[3px_3px_0px_rgba(0,0,0,0.1)]',
        'hover:-translate-y-1 hover:shadow-[4px_4px_0px_rgba(0,0,0,0.15)]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EC4899]/40 focus-visible:ring-offset-2',
        'flex flex-col justify-between',
      ].join(' ')}
    >
      <div className="relative flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div
            className={`w-14 h-14 flex-shrink-0 rounded-2xl border-2 border-ink/20 ${accent} bg-white/85 flex items-center justify-center p-2.5 shadow-[2px_2px_0px_rgba(0,0,0,0.12)] -rotate-3 group-hover:rotate-0 transition-transform duration-200`}
          >
            <Icon />
          </div>
          {badge && (
            <span className="text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-[#0F172A] font-bold shadow-sm">
              {badge}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-lg sm:text-xl font-bold hand-drawn text-ink mb-1">{title}</h3>
          <p className="text-xs sm:text-sm paper-font text-ink/70 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-ink/10 flex items-center justify-between text-xs sm:text-sm text-ink/60 group-hover:text-ink transition-colors">
        <span className="flex items-center gap-1.5 paper-font">
          <Users size={13} aria-hidden="true" />
          {playersLabel}
        </span>
        <span className="flex items-center gap-1 font-bold text-[#EC4899]">
          <Play size={12} aria-hidden="true" />
          Play
        </span>
      </div>
    </div>
  );
};

const PaperPartyLanding = () => {
  const { playerName, setPlayerName } = useGameContext();
  const navigate = useNavigate();

  const promptPlayerName = useCallback(
    (allowCancel = false) => {
      Swal.fire({
        title: allowCancel ? 'Change Player Name' : 'Welcome to PaperParty!',
        text: 'What is your name, player?',
        input: 'text',
        inputValue: playerName || '',
        inputPlaceholder: 'Enter your name...',
        allowOutsideClick: allowCancel,
        showCancelButton: allowCancel,
        confirmButtonText: allowCancel ? 'Save Name' : "Let's Play!",
        customClass: {
          popup: 'glass rounded-3xl paper-font',
          title: 'hand-drawn text-3xl text-ink',
          confirmButton:
            'bg-[#EC4899] hover:bg-[#DB2777] px-8 py-3 rounded-3xl font-bold text-white shadow-[3px_3px_0px_rgba(0,0,0,0.2)] active:scale-95 transition-transform',
        },
        buttonsStyling: false,
        inputValidator: (value) => {
          if (!value || !value.trim()) return 'We need a name to start the party!';
          if (value.trim().length > 20) return 'Name must be 20 characters or less.';
        },
      }).then((result) => {
        if (result.isConfirmed && result.value) {
          setPlayerName(result.value.trim());
        }
      });
    },
    [playerName, setPlayerName],
  );

  useEffect(() => {
    if (!playerName) {
      promptPlayerName(false);
    }
  }, [playerName, promptPlayerName]);

  const handleQuickPlay = () => {
    const randomGame = GAMES[Math.floor(Math.random() * GAMES.length)];
    navigate(randomGame.path);
  };

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-6 sm:px-8 sm:py-10 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'repeating-linear-gradient(transparent, transparent 23px, #333 24px)',
          backgroundSize: '100% 24px',
        }}
        aria-hidden="true"
      />

      {/* Top Utility Bar */}
      <header className="relative w-full max-w-6xl flex items-center justify-between mb-8 sm:mb-12">
        <div className="flex items-center gap-2">
          <PenTool size={20} className="text-[#EC4899]" aria-hidden="true" />
          <span className="hand-drawn text-xl text-ink">PaperParty</span>
        </div>

        <div className="flex items-center gap-3">
          <SoundToggle />
          {playerName && (
            <button
              onClick={() => promptPlayerName(true)}
              aria-label={`Playing as ${playerName}. Click to change name`}
              className="paper-font text-ink/80 glass px-3 sm:px-4 py-2 rounded-full flex items-center gap-2 text-xs sm:text-sm min-h-[44px] hover:-translate-y-0.5 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              <span className="w-6 h-6 rounded-full bg-[#EC4899] flex items-center justify-center">
                <User size={12} className="text-white" aria-hidden="true" />
              </span>
              <span className="font-bold text-ink">{playerName}</span>
              <Edit3 size={12} className="text-ink/50" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-12 sm:mb-16">
        <div className="lg:col-span-7 text-center lg:text-left space-y-5">
          <h1 className="text-5xl sm:text-6xl md:text-7xl hand-drawn text-transparent bg-clip-text bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] leading-tight">
            PaperParty
          </h1>
          <p className="text-base sm:text-xl paper-font text-ink/80 max-w-xl mx-auto lg:mx-0 leading-relaxed">
            Multiplayer games that feel like the back of your notebook. Create a room, share a 6-letter code, and play
            live with friends — no sign-up required.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
            <a
              href="#games-grid"
              className="bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold px-6 py-3 rounded-3xl shadow-[3px_3px_0px_rgba(0,0,0,0.2)] active:scale-95 transition-transform inline-flex items-center gap-2 min-h-[44px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#EC4899]/40"
            >
              <Play size={16} aria-hidden="true" />
              Pick a Game
            </a>
            <button
              onClick={handleQuickPlay}
              className="sketch-button px-6 py-3 rounded-3xl font-bold text-ink inline-flex items-center gap-2 min-h-[44px] active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#8B5CF6]/40"
            >
              <Sparkles size={16} className="text-[#F59E0B]" aria-hidden="true" />
              Surprise Me
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3 max-w-lg mx-auto lg:mx-0 text-left">
            <div className="sketch-border p-3 rounded-2xl">
              <p className="hand-drawn text-sm text-[#EC4899]">1. Pick</p>
              <p className="paper-font text-xs text-ink/70">Choose from 10 classic games</p>
            </div>
            <div className="sketch-border p-3 rounded-2xl">
              <p className="hand-drawn text-sm text-[#8B5CF6]">2. Share</p>
              <p className="paper-font text-xs text-ink/70">Send your 6-letter room code</p>
            </div>
            <div className="sketch-border p-3 rounded-2xl">
              <p className="hand-drawn text-sm text-[#F59E0B]">3. Play</p>
              <p className="paper-font text-xs text-ink/70">Real-time turns & reactions</p>
            </div>
          </div>
        </div>

        {/* Notebook Showcase Card */}
        <div className="lg:col-span-5 hidden sm:flex justify-center" aria-hidden="true">
          <div className="glass rounded-3xl p-6 border-4 border-gray-300/60 shadow-[6px_6px_0px_rgba(0,0,0,0.12)] max-w-sm w-full transform rotate-1">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-ink/10">
              <span className="hand-drawn text-sm text-ink/70">Notebook Sketch #04</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#F59E0B]/20 text-ink font-bold paper-font">
                LIVE ROOMS
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 max-w-[180px] mx-auto my-4">
              {['X', 'O', 'X', '', 'X', 'O', 'O', '', 'X'].map((mark, idx) => (
                <div
                  key={idx}
                  className="aspect-square sketch-border rounded-xl flex items-center justify-center hand-drawn text-2xl text-ink bg-white/60"
                >
                  <span className={mark === 'X' ? 'text-[#EC4899]' : 'text-[#8B5CF6]'}>{mark}</span>
                </div>
              ))}
            </div>
            <p className="text-center paper-font text-xs text-ink/60 mt-3">
              10 games • Instant rooms • Reconnect safe
            </p>
          </div>
        </div>
      </section>

      {/* Games Grid */}
      <section id="games-grid" aria-label="Available games" className="relative max-w-6xl w-full">
        <div className="flex items-center justify-between mb-5 px-1">
          <h2 className="text-2xl sm:text-3xl hand-drawn text-ink">Choose Your Game</h2>
          <span className="paper-font text-xs sm:text-sm text-ink/60">{GAMES.length} games ready</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {GAMES.map((game) => (
            <GameCard
              key={game.path}
              title={game.title}
              description={game.description}
              icon={game.icon}
              accent={game.accent}
              path={game.path}
              playersLabel={game.playersLabel}
              badge={game.badge}
              onNavigate={navigate}
            />
          ))}
        </div>
      </section>
    </div>
  );
};

export default PaperPartyLanding;
