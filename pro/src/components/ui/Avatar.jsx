import React from 'react';
import { Cat, Dog, Bird, Fish, PawPrint, Mouse, Rabbit, Squirrel } from 'lucide-react';

const AVATAR_ICON_MAP = {
  cat: Cat,
  dog: Dog,
  bird: Bird,
  fish: Fish,
  paw: PawPrint,
  mouse: Mouse,
  rabbit: Rabbit,
  squirrel: Squirrel,
};

/**
 * PaperParty Avatar — accessible player avatar with optional status ring.
 *
 * Follows ui-ux-pro-max icon/avatar rules: accessible name when standalone,
 * consistent sizing tokens, no emoji (uses lucide-react icons).
 * Follows 60fps-animation: active ring uses opacity/scale-safe styling,
 * no layout-shifting press states.
 */
const Avatar = ({
  avatarIcon = 'cat',
  color = '#2a2a3e',
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl' | number(px)
  label,
  isActive = false,
  className = '',
}) => {
  const Icon = AVATAR_ICON_MAP[avatarIcon] || Cat;

  const sizeClass =
    typeof size === 'number'
      ? `w-[${size}px] h-[${size}px]`
    : {
        sm: 'w-8 h-8',
        md: 'w-10 h-10',
        lg: 'w-12 h-12',
        xl: 'w-16 h-16',
      }[size] || 'w-10 h-10';

  const iconSize = typeof size === 'number' ? Math.max(12, size * 0.55) : 22;

  return (
    <div
      className={[
        'relative inline-flex items-center justify-center rounded-full font-sketch border-2 border-ink text-paper shadow-[2px_2px_0px_rgba(0,0,0,0.1)]',
        sizeClass,
        isActive ? 'ring-4 ring-[#F59E0B]/50' : '',
        className,
      ].filter(Boolean).join(' ')}
      style={{ backgroundColor: color }}
      aria-label={label}
      aria-hidden={!label}
    >
      <Icon size={iconSize} className="text-white/90" />
      {isActive && (
        <span
          className="absolute -right-1 -bottom-1 w-3 h-3 rounded-full bg-green-500 border-2 border-[#fffef9]"
          aria-hidden="true"
        />
      )}
    </div>
  );
};

export default Avatar;
