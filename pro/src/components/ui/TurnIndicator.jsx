import React from 'react';

/**
 * TurnIndicator — shows whose turn it is.
 *
 * - Accessible: each player avatar labelled; active turn announced via aria-current.
 * - 60fps-safe: pulse uses opacity/transform only; no layout properties.
 */
const PlayerAvatar = ({ playerName, isActive, isMyTurn, turnTimer, isCurrentPlayer = false }) => {
  if (!playerName) return null;
  const initials = playerName.slice(0, 2);
  const timerProgress = typeof turnTimer === 'number' && !Number.isNaN(turnTimer) ? String(turnTimer / 30) : undefined;

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`
          flex items-center justify-center w-12 h-12 rounded-full bg-ink text-paper
          font-sketch text-sm border-2 border-ink shadow-[2px_2px_0px_rgba(0,0,0,0.1)]
          ${isActive ? 'opacity-100' : 'opacity-50'}
          ${isMyTurn ? 'ring-4 ring-[#F59E0B]/40 animate-pulse-transform' : ''}
          ${isCurrentPlayer && !isMyTurn ? 'ring-2 ring-yellow-400' : ''}
        `}
        data-timer={timerProgress}
        aria-label={`${playerName}${isMyTurn ? ', your turn' : ''}${isCurrentPlayer ? ' (you)' : ''}`}
        aria-current={isMyTurn ? 'true' : undefined}
      >
        {initials}
      </div>
      <span className="paper-font text-xs text-ink/80">{playerName}</span>
      {isCurrentPlayer && <span className="paper-font text-xs text-yellow-600">(You)</span>}
    </div>
  );
};

const TurnIndicator = ({ playerName, isActive, isMyTurn, turnTimer, players, currentTurn }) => {
  if (players && Array.isArray(players)) {
    return (
      <div className="flex gap-2" aria-label="Turn order">
        {players.map((player, index) => {
          const isActiveTurn = typeof currentTurn === 'number' ? index === currentTurn : player.id === currentTurn;
          return (
            <PlayerAvatar
              key={player.id}
              playerName={player.name}
              isActive={isActiveTurn}
              isMyTurn={isActiveTurn}
              isCurrentPlayer={isActiveTurn}
            />
          );
        })}
      </div>
    );
  }

  return <PlayerAvatar playerName={playerName} isActive={isActive} isMyTurn={isMyTurn} turnTimer={turnTimer} />;
};

export default TurnIndicator;
