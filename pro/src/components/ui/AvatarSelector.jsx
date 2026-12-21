import React from 'react';

const CharacterSvg = ({ id }) => {
  switch (id) {
    case 'cat':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <polygon points="10,20 12,7 22,15" fill="#FDBA74" stroke="#2a2a3e" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="38,20 36,7 26,15" fill="#FDBA74" stroke="#2a2a3e" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="26" r="14" fill="#FED7AA" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="19" cy="24" r="2" fill="#2a2a3e" />
          <circle cx="29" cy="24" r="2" fill="#2a2a3e" />
          <polygon points="24,27 22,30 26,30" fill="#FB7185" />
          <path d="M21 32 Q24 35 27 32" fill="none" stroke="#2a2a3e" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="11" y1="26" x2="17" y2="27" stroke="#2a2a3e" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="37" y1="26" x2="31" y2="27" stroke="#2a2a3e" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'dog':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <ellipse cx="11" cy="25" rx="5" ry="10" fill="#B45309" stroke="#2a2a3e" strokeWidth="2" />
          <ellipse cx="37" cy="25" rx="5" ry="10" fill="#B45309" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="24" cy="25" r="13" fill="#FDE68A" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="19" cy="22" r="2" fill="#2a2a3e" />
          <circle cx="29" cy="22" r="2" fill="#2a2a3e" />
          <ellipse cx="24" cy="27" rx="3.2" ry="2.2" fill="#2a2a3e" />
          <path d="M22 31 Q24 36 26 31" fill="#FB7185" stroke="#2a2a3e" strokeWidth="1.5" />
        </svg>
      );
    case 'bird':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M22 10 Q25 5 28 11" fill="none" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="26" r="14" fill="#7DD3FC" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="18.5" cy="23" r="2.2" fill="#2a2a3e" />
          <circle cx="29.5" cy="23" r="2.2" fill="#2a2a3e" />
          <polygon points="24,25 19,29 29,29" fill="#F59E0B" stroke="#2a2a3e" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="14.5" cy="27" r="2.2" fill="#FDA4AF" opacity="0.8" />
          <circle cx="33.5" cy="27" r="2.2" fill="#FDA4AF" opacity="0.8" />
        </svg>
      );
    case 'fish':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <polygon points="35,24 44,16 44,32" fill="#FB923C" stroke="#2a2a3e" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="22" cy="24" rx="14" ry="11" fill="#FB923C" stroke="#2a2a3e" strokeWidth="2" />
          <path d="M24 14 Q26 24 24 34" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
          <circle cx="15" cy="22" r="2.2" fill="#2a2a3e" />
          <path d="M12 27 Q15 29 18 27" fill="none" stroke="#2a2a3e" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'rabbit':
    case 'frog':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <ellipse cx="18" cy="13" rx="4" ry="9" fill="#F9A8D4" stroke="#2a2a3e" strokeWidth="2" />
          <ellipse cx="30" cy="13" rx="4" ry="9" fill="#F9A8D4" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="24" cy="28" r="12.5" fill="#FCE7F3" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="19" cy="26" r="2" fill="#2a2a3e" />
          <circle cx="29" cy="26" r="2" fill="#2a2a3e" />
          <circle cx="24" cy="29.5" r="2" fill="#EC4899" />
          <path d="M21 33 Q24 35 27 33" fill="none" stroke="#2a2a3e" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'paw':
    case 'panda':
    case 'bear':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <circle cx="13" cy="14" r="5" fill="#2a2a3e" />
          <circle cx="35" cy="14" r="5" fill="#2a2a3e" />
          <circle cx="24" cy="26" r="14" fill="#FFFFFF" stroke="#2a2a3e" strokeWidth="2" />
          <ellipse cx="18.5" cy="24" rx="3.8" ry="3" fill="#2a2a3e" transform="rotate(-15 18.5 24)" />
          <ellipse cx="29.5" cy="24" rx="3.8" ry="3" fill="#2a2a3e" transform="rotate(15 29.5 24)" />
          <circle cx="18.5" cy="23.5" r="1.1" fill="#FFFFFF" />
          <circle cx="29.5" cy="23.5" r="1.1" fill="#FFFFFF" />
          <ellipse cx="24" cy="29" rx="2.5" ry="1.8" fill="#2a2a3e" />
          <path d="M21 33 Q24 35 27 33" fill="none" stroke="#2a2a3e" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'squirrel':
    case 'fox':
    case 'tiger':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <polygon points="10,20 13,7 22,16" fill="#EA580C" stroke="#2a2a3e" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="38,20 35,7 26,16" fill="#EA580C" stroke="#2a2a3e" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="26" r="13.5" fill="#F97316" stroke="#2a2a3e" strokeWidth="2" />
          <path d="M12 28 Q24 39 36 28 Q30 38 24 38 Q18 38 12 28 Z" fill="#FFF7ED" />
          <circle cx="19" cy="24" r="2" fill="#2a2a3e" />
          <circle cx="29" cy="24" r="2" fill="#2a2a3e" />
          <circle cx="24" cy="30" r="2.2" fill="#2a2a3e" />
        </svg>
      );
    case 'turtle':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="25" r="14" fill="#6EE7B7" stroke="#2a2a3e" strokeWidth="2" />
          <path d="M13 21 Q24 14 35 21" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="19" cy="25" r="2" fill="#2a2a3e" />
          <circle cx="29" cy="25" r="2" fill="#2a2a3e" />
          <path d="M20 31 Q24 35 28 31" fill="none" stroke="#2a2a3e" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="14.5" cy="29" r="2" fill="#FCA5A5" opacity="0.8" />
          <circle cx="33.5" cy="29" r="2" fill="#FCA5A5" opacity="0.8" />
        </svg>
      );
    case 'mouse':
    case 'monkey':
    case 'koala':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <circle cx="12" cy="17" r="6" fill="#CBD5E1" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="36" cy="17" r="6" fill="#CBD5E1" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="12" cy="17" r="3" fill="#FDA4AF" />
          <circle cx="36" cy="17" r="3" fill="#FDA4AF" />
          <circle cx="24" cy="27" r="12.5" fill="#E2E8F0" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="19" cy="25" r="2" fill="#2a2a3e" />
          <circle cx="29" cy="25" r="2" fill="#2a2a3e" />
          <ellipse cx="24" cy="29" rx="2.8" ry="2.2" fill="#475569" />
          <path d="M21 33 Q24 35 27 33" fill="none" stroke="#2a2a3e" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'bug':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <line x1="19" y1="13" x2="15" y2="7" stroke="#2a2a3e" strokeWidth="2" strokeLinecap="round" />
          <line x1="29" y1="13" x2="33" y2="7" stroke="#2a2a3e" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="26" r="13.5" fill="#EF4444" stroke="#2a2a3e" strokeWidth="2" />
          <path d="M13 20 Q24 12 35 20" fill="#2a2a3e" />
          <line x1="24" y1="18" x2="24" y2="39" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="17.5" cy="27" r="2.3" fill="#2a2a3e" />
          <circle cx="30.5" cy="27" r="2.3" fill="#2a2a3e" />
          <circle cx="19" cy="34" r="1.8" fill="#2a2a3e" />
          <circle cx="29" cy="34" r="1.8" fill="#2a2a3e" />
        </svg>
      );
    case 'crown':
    case 'lion':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="26" r="15.5" fill="#D97706" stroke="#2a2a3e" strokeWidth="2" strokeDasharray="4 2" />
          <circle cx="24" cy="26" r="11" fill="#FDE047" stroke="#2a2a3e" strokeWidth="2" />
          <circle cx="20" cy="24" r="1.8" fill="#2a2a3e" />
          <circle cx="28" cy="24" r="1.8" fill="#2a2a3e" />
          <polygon points="24,26 22,29 26,29" fill="#B45309" />
          <path d="M21 31 Q24 33 27 31" fill="none" stroke="#2a2a3e" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'ghost':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path
            d="M12 36 V22 A12 12 0 0 1 36 22 V36 L31 32 L26 36 L22 32 L17 36 Z"
            fill="#F8FAFC"
            stroke="#2a2a3e"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="22" r="2" fill="#2a2a3e" />
          <circle cx="28" cy="22" r="2" fill="#2a2a3e" />
          <circle cx="16.5" cy="26" r="2" fill="#FDA4AF" />
          <circle cx="31.5" cy="26" r="2" fill="#FDA4AF" />
          <path d="M22 27 Q24 29 26 27" fill="none" stroke="#2a2a3e" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
};

const AVATAR_IDS = [
  'cat',
  'dog',
  'bird',
  'fish',
  'rabbit',
  'panda',
  'fox',
  'turtle',
  'mouse',
  'bug',
  'lion',
  'ghost',
];

const AvatarSelector = ({ avatarIcon, color = '#fffef9', onAvatarChange }) => {
  return (
    <div className="space-y-3">
      <div className="flex gap-2 justify-center flex-wrap">
        {AVATAR_IDS.map((id) => {
          const isSelected = avatarIcon === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onAvatarChange(id)}
              aria-label={`Select ${id} avatar`}
              aria-pressed={isSelected}
              title={id.charAt(0).toUpperCase() + id.slice(1)}
              className={`w-11 h-11 p-1 rounded-full border-2 transition-transform flex items-center justify-center shadow-sm active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink
                ${isSelected ? 'border-ink ring-2 ring-ink/40 scale-110' : 'border-white/80 hover:border-ink/50 hover:scale-105'}`}
              style={{ backgroundColor: color || '#fffef9' }}
            >
              <CharacterSvg id={id} />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AvatarSelector;

export const PlayerAvatar = ({ avatarIcon, color, size = 20 }) => {
  return (
    <div
      className="rounded-full flex items-center justify-center border border-white/80 shadow-sm flex-shrink-0 overflow-hidden p-0.5"
      style={{ backgroundColor: color, width: size, height: size }}
    >
      <CharacterSvg id={avatarIcon || 'cat'} />
    </div>
  );
};
