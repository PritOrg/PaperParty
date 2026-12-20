import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import confetti from 'canvas-confetti';
import useSound from 'use-sound';
import {
  Star,
  Heart,
  Sun,
  Moon,
  Cloud,
  Zap,
  Leaf,
  Flame,
  Crown,
  Gem,
  Anchor,
  Bell,
  Feather,
  Key,
  Compass,
  Music,
  Gift,
  Smile,
  HelpCircle,
  Eye,
} from 'lucide-react';
import { useGameContext } from '../context/GameContext';
import useSocketListeners from '../hooks/useSocketListeners';
import useReconnection from '../hooks/useReconnection';
import { fireMiniCelebration, fireVictoryCelebration } from '../utils/celebrations';
import {
  GameLayout,
  GameLobby,
  LastMoveBadge,
  MatchReport,
  SketchButton,
  TurnIndicator,
  AvatarReactionBar,
  AvatarSelector,
  PreGameHero,
  sketchPopupClass,
} from '../components/ui';

const SYMBOL_ICONS = {
  star: Star,
  heart: Heart,
  sun: Sun,
  moon: Moon,
  cloud: Cloud,
  bolt: Zap,
  leaf: Leaf,
  flame: Flame,
  crown: Crown,
  gem: Gem,
  anchor: Anchor,
  bell: Bell,
  feather: Feather,
  key: Key,
  compass: Compass,
  music: Music,
  gift: Gift,
  smile: Smile,
};

const MemoryGame = () => {
  const { socket, roomId, setRoomId, clearRoomId, setGamePrefix, profile, setProfile, isMuted } = useGameContext();
  const navigate = useNavigate();

  const [gameState, setGameState] = useState('lobby');
  const [players, setPlayers] = useState([]);
  const [spectators, setSpectators] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [cards, setCards] = useState([]);
  const [flippedIndices, setFlippedIndices] = useState([]);
  const [scores, setScores] = useState({});
  const [desiredSize, setDesiredSize] = useState(4);
  const [size, setSize] = useState(4);
  const [myPlayerIndex, setMyPlayerIndex] = useState(-1);
  const [winner, setWinner] = useState(null);
  const [lastAction, setLastAction] = useState(null);
  const joinRoomIdRef = useRef(null);

  const [playPop] = useSound('/sounds/pop.wav', { volume: 0.5, soundEnabled: !isMuted });
  const [playWin] = useSound('/sounds/win.wav', { volume: 0.7, soundEnabled: !isMuted });
  const [playTurn] = useSound('/sounds/turn.wav', { volume: 0.5, soundEnabled: !isMuted });

  useEffect(() => {
    if (gameState === 'playing' && myPlayerIndex !== -1 && currentTurn === myPlayerIndex) {
      playTurn();
    }
  }, [gameState, currentTurn, myPlayerIndex, playTurn]);

  useEffect(() => () => confetti?.reset?.(), []);

  useEffect(() => {
    if (!socket) return;
    setGamePrefix('mem');
    if (roomId) {
      socket.emit('mem_requestRoomInfo', roomId);
    }
  }, [socket, setGamePrefix, roomId]);

  const { clearReconnect } = useReconnection({
    socket,
    gamePrefix: 'mem',
    onRestore: (room, myPlayer) => {
      setRoomId(room.id);
      setPlayers(room.players || []);
      setSpectators(room.spectators || []);
      setGameState(room.gameState);
      setCurrentTurn(room.currentTurn);
      setCards(room.cards || []);
      setFlippedIndices(room.flippedIndices || []);
      setScores(room.scores || {});
      setSize(room.size || 4);
      const idx = room.players?.findIndex((p) => p.id === myPlayer.id) ?? -1;
      setMyPlayerIndex(idx);
    },
    onReconnectFailure: () => {
      clearRoomId(roomId);
      navigate('/');
    },
  });

  useSocketListeners(socket, {
    mem_roomInfo: (data) => {
      setRoomId(data.id);
      setPlayers(data.players || []);
      setSpectators(data.spectators || []);
      setGameState(data.gameState);
      setCurrentTurn(data.currentTurn);
      setCards(data.cards || []);
      setFlippedIndices(data.flippedIndices || []);
      setScores(data.scores || {});
      setSize(data.size || 4);
      const idx = data.players?.findIndex((p) => p.id === socket.id) ?? -1;
      setMyPlayerIndex(idx);
      if (idx !== -1) {
        sessionStorage.setItem('mem_reconnect', JSON.stringify({ roomId: data.id, playerId: socket.id }));
      }
    },
    mem_gameStarted: () => {
      setGameState('playing');
      setWinner(null);
    },
    mem_pairMatched: (data) => {
      setScores(data.scores || {});
      playWin();
      const actor = players[data.playerIndex]?.name || 'Player';
      setLastAction({ playerName: actor, action: `matched a ${data.symbol} pair!` });
      fireMiniCelebration('Pair Matched!', `${actor} scored +1 & gets a bonus turn!`);
    },
    mem_gameOver: (data) => {
      setGameState('ended');
      const winPlayer =
        typeof data.winner === 'string'
          ? players.find((p) => p.id === data.winner) || { id: data.winner, name: 'Winner' }
          : null;
      setWinner(winPlayer);
      if (winPlayer) {
        playWin();
        fireVictoryCelebration();
      }
    },
    mem_gameRestarted: () => {
      setGameState('waiting');
      setWinner(null);
    },
    mem_gamePaused: () => {
      setGameState('paused');
    },
    mem_alert: ({ icon, title, text }) => {
      Swal.fire({ icon, title, text, customClass: { popup: sketchPopupClass } });
    },
    mem_reconnectFailed: () => {
      clearRoomId(roomId);
      navigate('/');
    },
  });

  const handleCreateRoom = useCallback(() => {
    if (!socket) return;
    socket.emit('mem_createRoom', {
      playerName: profile.name,
      avatarIcon: profile.avatarIcon,
      color: profile.color,
      size: desiredSize,
    });
  }, [socket, profile, desiredSize]);

  const handleJoinRoom = useCallback(
    (code, asSpectator = false) => {
      if (!socket || !code) return;
      socket.emit('mem_joinRoom', {
        roomId: code.trim().toUpperCase(),
        playerName: profile.name,
        avatarIcon: profile.avatarIcon,
        color: profile.color,
        asSpectator,
      });
    },
    [socket, profile],
  );

  const handleStartGame = useCallback(() => {
    if (!socket || !roomId) return;
    socket.emit('mem_startGame', { roomId });
  }, [socket, roomId]);

  const handleRestart = useCallback(() => {
    if (!socket || !roomId) return;
    socket.emit('mem_restartGame', roomId);
  }, [socket, roomId]);

  const handleLeave = useCallback(() => {
    if (socket && roomId) {
      socket.emit('mem_leaveRoom', roomId);
    }
    clearReconnect();
    clearRoomId(roomId);
    navigate('/');
  }, [socket, roomId, clearReconnect, clearRoomId, navigate]);

  const handleCardClick = useCallback(
    (idx) => {
      if (!socket || !roomId || gameState !== 'playing') return;
      if (myPlayerIndex !== currentTurn) return;
      if (flippedIndices.length >= 2) return;
      const card = cards[idx];
      if (!card || card.matched || flippedIndices.includes(idx)) return;
      playPop();
      socket.emit('mem_flipCard', { roomId, index: idx });
    },
    [socket, roomId, gameState, myPlayerIndex, currentTurn, flippedIndices, cards, playPop],
  );

  const isSpectator = spectators.some((s) => s.id === socket?.id);
  const isHost = players[0]?.id === socket?.id;

  if (gameState === 'ended') {
    const scoreRows = players.map((p, idx) => ({
      name: p.name || `Player ${idx + 1}`,
      score: scores[idx] || 0,
    }));
    return (
      <MatchReport
        winner={winner}
        isWinner={Boolean(winner && winner.id === socket?.id)}
        scores={scoreRows}
        onRematch={handleRestart}
        onNewRoom={handleLeave}
      />
    );
  }

  if (roomId && gameState === 'waiting') {
    return (
      <GameLobby
        gameName="Memory Match"
        roomId={roomId}
        players={players}
        spectators={spectators}
        isHost={!!isHost}
        minPlayers={2}
        onStart={handleStartGame}
        onLeave={handleLeave}
        showJoinInput
        startLabel="Start Game"
        profile={profile}
        onProfileChange={(next) => setProfile(next)}
      />
    );
  }

  if (roomId && (gameState === 'playing' || gameState === 'paused')) {
    return (
      <GameLayout players={players}>
        <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
          {isSpectator && (
            <div className="sketch-card px-4 py-2 bg-blue-100 inline-flex items-center gap-2">
              <Eye size={16} className="text-blue-700" aria-hidden="true" />
              <span className="paper-font text-blue-700 font-semibold">Spectating</span>
            </div>
          )}

          <TurnIndicator players={players} currentTurn={currentTurn} />
          {lastAction && <LastMoveBadge playerName={lastAction.playerName} action={lastAction.action} />}

          <div className="flex flex-wrap gap-3 justify-center">
            {players.map((p, idx) => (
              <div key={p.id || idx} className="sketch-border px-3 py-1.5 rounded-full paper-font text-sm text-ink">
                <span className="font-bold">{p.name}:</span> {scores[idx] || 0} pairs
              </div>
            ))}
          </div>

          <div
            className="grid gap-2 sm:gap-3 p-4 sketch-card"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(48px, 1fr))` }}
          >
            {cards.map((card, idx) => {
              const isRevealed = card.matched || flippedIndices.includes(idx);
              const IconComponent = card.symbol ? SYMBOL_ICONS[card.symbol] : null;
              return (
                <button
                  key={idx}
                  onClick={() => handleCardClick(idx)}
                  disabled={gameState !== 'playing' || myPlayerIndex !== currentTurn || isRevealed}
                  aria-label={
                    isRevealed ? `Card ${idx + 1}: ${card.symbol}` : `Flip card ${idx + 1}`
                  }
                  className={`min-w-[48px] min-h-[48px] sm:w-16 sm:h-16 rounded-2xl border-2 flex items-center justify-center transition-transform duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                    card.matched
                      ? 'bg-green-100 border-green-500 text-green-700 animate-move-pop'
                      : isRevealed
                        ? 'bg-amber-100 border-amber-500 text-ink animate-move-pop'
                        : 'bg-paper border-ink/30 hover:bg-ink/5 text-ink/40 cursor-pointer'
                  }`}
                >
                  {isRevealed && IconComponent ? (
                    <IconComponent size={24} aria-hidden="true" />
                  ) : (
                    <HelpCircle size={20} aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <SketchButton onClick={handleLeave} style={{ background: '#fff0f0' }}>
            Leave Room
          </SketchButton>
        </div>

        {gameState === 'playing' && (
          <AvatarReactionBar socket={socket} roomId={roomId} gamePrefix="mem" players={players} />
        )}
      </GameLayout>
    );
  }

  return (
    <PreGameHero
      title="Memory Match"
      tagline="Flip two cards per turn. Match pairs to score and keep your streak going!"
      playersLabel="2–4 + spectators"
    >
      <div>
        <label className="paper-font text-sm text-ink/60">Your Name</label>
        <input
          type="text"
          value={profile.name}
          onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
          placeholder="Enter name"
          className="sketch-input w-full mt-1"
          maxLength={20}
        />
      </div>

      <div>
        <label className="paper-font text-sm text-ink/60">Deck Size</label>
        <select
          className="sketch-input w-full mt-1"
          value={desiredSize}
          onChange={(e) => setDesiredSize(Number(e.target.value))}
        >
          <option value={4}>4x4 (8 Pairs — Quick)</option>
          <option value={6}>6x6 (18 Pairs — Classic)</option>
        </select>
      </div>

      <AvatarSelector
        avatarIcon={profile.avatarIcon}
        color={profile.color}
        onAvatarChange={(icon) => setProfile((prev) => ({ ...prev, avatarIcon: icon }))}
        onColorChange={(c) => setProfile((prev) => ({ ...prev, color: c }))}
      />

      <SketchButton onClick={handleCreateRoom} className="w-full">
        Create Room
      </SketchButton>

      <div className="border-t border-ink/20 pt-4">
        <label className="paper-font text-sm text-ink/60">Join Room</label>
        <input
          type="text"
          placeholder="Room Code (e.g. ABC123)"
          className="sketch-input w-full mt-1 mb-2 uppercase"
          maxLength={6}
          ref={joinRoomIdRef}
          onChange={(e) => {
            e.target.value = e.target.value.toUpperCase();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const code = e.target.value.trim();
              if (code) handleJoinRoom(code);
            }
          }}
        />
        <SketchButton
          onClick={() => {
            const code = joinRoomIdRef.current?.value || '';
            if (code) handleJoinRoom(code);
          }}
          className="w-full"
        >
          Join as Player
        </SketchButton>
        <SketchButton
          onClick={() => {
            const code = joinRoomIdRef.current?.value || '';
            if (code) handleJoinRoom(code, true);
          }}
          className="w-full mt-2"
          style={{ background: '#f0f8ff' }}
        >
          Join as Spectator
        </SketchButton>
      </div>
    </PreGameHero>
  );
};

export default MemoryGame;
