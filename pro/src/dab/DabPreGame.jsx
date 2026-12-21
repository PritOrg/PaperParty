import React, { useCallback } from 'react';
import { SketchButton, AvatarSelector, PreGameHero } from '../components/ui';
import { showInput } from '../utils/swal';

const DabPreGame = ({
  profile,
  setProfile,
  mode,
  setMode,
  customRows,
  setCustomRows,
  customCols,
  setCustomCols,
  onStart,
  onJoin,
  onJoinAsSpectator,
}) => {
  const sizeMap = { classic: 9, extended: 14, marathon: 19 };
  const gameRows = mode === 'custom' ? customRows : sizeMap[mode] || 9;
  const gameCols = mode === 'custom' ? customCols : sizeMap[mode] || 9;

  const handleStart = useCallback(() => {
    onStart({ rows: gameRows, cols: gameCols });
  }, [gameRows, gameCols, onStart]);

  const handleJoin = useCallback(async () => {
    const joinRoomId = await showInput('Join DAB Room', 'Enter Room ID');
    if (joinRoomId) onJoin(joinRoomId.trim().toUpperCase());
  }, [onJoin]);

  const handleJoinAsSpectator = useCallback(async () => {
    const joinRoomId = await showInput('Join DAB Room as Spectator', 'Enter Room ID');
    if (joinRoomId) {
      const code = joinRoomId.trim().toUpperCase();
      if (onJoinAsSpectator) onJoinAsSpectator(code);
      else onJoin(code);
    }
  }, [onJoin, onJoinAsSpectator]);

  return (
    <PreGameHero title="Dots & Boxes" tagline="Draw lines, claim boxes, and outscore your rivals!" playersLabel="2–4 players">
      <div className="space-y-4">
        <input
          type="text"
          value={profile.name}
          onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
          placeholder="Enter your name"
          className="w-full sketch-border font-handwriting text-ink px-3 py-2 rounded"
        />
        <AvatarSelector
          avatarIcon={profile.avatarIcon}
          color={profile.color}
          onAvatarChange={(icon) => setProfile((prev) => ({ ...prev, avatarIcon: icon }))}
          onColorChange={(color) => setProfile((prev) => ({ ...prev, color }))}
        />

        <div>
          <p className="paper-font text-sm text-ink/70 mb-2">Game Mode</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'classic', label: 'Classic', sub: '9×9' },
              { id: 'extended', label: 'Extended', sub: '14×14' },
              { id: 'marathon', label: 'Marathon', sub: '19×19' },
            ].map((m) => (
              <SketchButton
                key={m.id}
                onClick={() => setMode(m.id)}
                aria-pressed={mode === m.id}
                className="min-h-[48px] flex flex-col items-center justify-center py-2"
                style={mode === m.id ? { backgroundColor: '#2a2a3e', color: '#fffef9' } : undefined}
              >
                <span className="text-sm font-bold leading-tight">{m.label}</span>
                <span className="text-[11px] opacity-75">{m.sub}</span>
              </SketchButton>
            ))}
          </div>
          <SketchButton
            onClick={() => setMode('custom')}
            aria-pressed={mode === 'custom'}
            className="w-full mt-2 min-h-[44px]"
            style={mode === 'custom' ? { backgroundColor: '#2a2a3e', color: '#fffef9' } : undefined}
          >
            Custom Size
          </SketchButton>
        </div>

        {mode === 'custom' && (
          <div className="space-y-3">
            <div>
              <label className="paper-font text-sm text-ink/70">Rows: {customRows}</label>
              <input
                type="range"
                min="3"
                max="30"
                value={customRows}
                onChange={(e) => setCustomRows(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="paper-font text-sm text-ink/70">Columns: {customCols}</label>
              <input
                type="range"
                min="3"
                max="30"
                value={customCols}
                onChange={(e) => setCustomCols(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        )}

        <p className="paper-font text-xs text-ink/60">
          Selected size: {gameRows} × {gameCols}
        </p>

        <div className="grid grid-cols-2 gap-3">
          <SketchButton onClick={handleStart} className="w-full">
            Start Game
          </SketchButton>
          <SketchButton onClick={handleJoin} className="w-full">
            Join Room
          </SketchButton>
        </div>
        <SketchButton onClick={handleJoinAsSpectator} className="w-full mt-2" style={{ background: '#f0f8ff' }}>
          Join as Spectator
        </SketchButton>
      </div>
    </PreGameHero>
  );
};

export default DabPreGame;
