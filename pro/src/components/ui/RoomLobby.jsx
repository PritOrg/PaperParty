import React, { useState, useEffect } from 'react';
import { Copy, CheckCircle2, CheckSquare, Square, Eye, Share2, Rocket } from 'lucide-react';
import SketchButton from './SketchButton';
import CountdownOverlay from './CountdownOverlay';

const RoomLobby = ({
  roomId,
  players = [],
  spectators = [],
  isHost,
  minPlayers = 2,
  onStart,
  onLeave,
  gameName = 'Game',
  showCountdown = false,
  onCountdownComplete,
  loading = false,
}) => {
  const [dots, setDots] = useState('');
  const [shareSupported] = useState(() => !!navigator.share);

  // Animated "Waiting..." dots — transform-only wiggle (60fps-safe), paused under reduced motion
  useEffect(() => {
    if (players.length >= minPlayers) return;
    const id = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '' : d + '.'));
    }, 500);
    return () => clearInterval(id);
  }, [players.length, minPlayers]);

  const handleShare = async () => {
    try {
      await navigator.share({
        title: `Join my ${gameName} room!`,
        text: `Use room code: ${roomId}`,
        url: window.location.href,
      });
    } catch (error) {
      // Report share failure to console so it's visible in dev tools
      console.warn('RoomLobby: share failed', error);
    }
  };

  const canStart = players.length >= minPlayers;

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-4">
      {showCountdown && <CountdownOverlay onComplete={onCountdownComplete} />}

      <div className="sketch-card p-8 max-w-sm w-full space-y-6">
        {/* Room ID */}
        <div className="text-center">
          <p className="text-sm text-ink/60 paper-font">Room Code</p>
          <div className="flex items-center justify-center gap-2">
            <p className="text-3xl font-sketch text-ink tracking-widest">{roomId}</p>
            <SketchButton
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(roomId);
                } catch (error) {
                  console.warn('RoomLobby: copy room id failed', error);
                }
              }}
              aria-label="Copy room code"
              className="ml-2 p-1.5"
            >
              <Copy size={16} aria-hidden="true" />
            </SketchButton>
          </div>
        </div>

        {/* Animated status banner — transform-only wiggle, no layout properties */}
        <div
          className="sketch-border text-center py-3"
          style={{ animation: canStart ? 'none' : 'sketch-wiggle 2s ease-in-out infinite' }}
        >
          {canStart ? (
            <span className="paper-font text-green-700 font-semibold inline-flex items-center gap-1.5">
              <CheckCircle2 size={16} className="text-green-600" aria-hidden="true" />
              Ready to start!
            </span>
          ) : (
            <span className="paper-font text-ink/70">Waiting for players{dots}</span>
          )}
        </div>

        {/* Player ready checklist */}
        <div className="space-y-2">
          <p className="paper-font text-sm text-ink/60">
            Players ({players.length}/{minPlayers} min)
          </p>
          {players.map((p, i) => (
            <div
              key={p.id || i}
              className="flex items-center gap-2 player-badge"
              style={{ transform: 'none', border: 'none', padding: '0.25rem 0' }}
              aria-label={`${p.name}, ${p.connected !== false ? 'connected' : 'waiting'}`}
            >
              <span className="inline-flex items-center" aria-hidden="true">
                {p.connected !== false ? (
                  <CheckSquare size={16} className="text-green-600" />
                ) : (
                  <Square size={16} className="text-ink/40" />
                )}
              </span>
              <span className="paper-font text-ink">{p.name}</span>
              {i === 0 && <span className="text-xs text-ink/50 ml-auto paper-font">host</span>}
            </div>
          ))}
          {/* Empty slots */}
          {Array.from({ length: Math.max(0, minPlayers - players.length) }).map((_, i) => (
            <div key={`empty-${i}`} className="flex items-center gap-2" style={{ opacity: 0.4 }}>
              <Square size={16} className="text-ink/40" aria-hidden="true" />
              <span className="paper-font text-ink/50">Waiting...</span>
            </div>
          ))}
        </div>

        {/* Spectators */}
        {spectators.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-ink/10">
            <p className="paper-font text-sm text-ink/60">Spectators ({spectators.length})</p>
            {spectators.map((s, i) => (
              <div key={s.id || i} className="flex items-center gap-2" style={{ padding: '0.25rem 0' }}>
                <Eye size={16} className="text-ink/60" aria-hidden="true" />
                <span className="paper-font text-ink/70">{s.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="space-y-2">
          {shareSupported && (
            <SketchButton
              onClick={handleShare}
              className="w-full inline-flex items-center justify-center gap-1.5"
              aria-label={`Invite friends to ${gameName}`}
            >
              <Share2 size={16} aria-hidden="true" />
              Invite Friends
            </SketchButton>
          )}

          {isHost && (
            <SketchButton
              onClick={onStart}
              disabled={!canStart || loading}
              aria-label={`Start ${gameName}`}
              aria-disabled={!canStart || loading}
              className="w-full"
              style={{
                opacity: canStart && !loading ? 1 : 0.5,
                cursor: canStart && !loading ? 'pointer' : 'not-allowed',
              }}
            >
              {loading ? (
                'Starting…'
              ) : canStart ? (
                <span className="inline-flex items-center justify-center gap-1.5">
                  <Rocket size={16} aria-hidden="true" />
                  Start Game
                </span>
              ) : (
                `Need ${minPlayers - players.length} more player(s)`
              )}
            </SketchButton>
          )}

          {!isHost && <p className="paper-font text-center text-sm text-ink/50">Waiting for host to start…</p>}

          <SketchButton onClick={onLeave} className="w-full" style={{ background: '#fff0f0' }} aria-label="Leave room">
            Leave Room
          </SketchButton>
        </div>
      </div>
    </div>
  );
};

export default RoomLobby;
