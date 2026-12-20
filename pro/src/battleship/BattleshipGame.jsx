import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import confetti from 'canvas-confetti';
import useSound from 'use-sound';
import { Crosshair, Flame, Waves, Eye } from 'lucide-react';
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
  ScoreBoard,
  TurnIndicator,
  AvatarReactionBar,
  AvatarSelector,
  PreGameHero,
  sketchPopupClass,
} from '../components/ui';

const BattleshipGame = () => {
  const { socket, roomId, setRoomId, clearRoomId, setGamePrefix, profile, setProfile, isMuted } = useGameContext();
  const navigate = useNavigate();

  const [gameState, setGameState] = useState('lobby');
  const [players, setPlayers] = useState([]);
  const [spectators, setSpectators] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [myGrid, setMyGrid] = useState([]);
  const [myIncomingShots, setMyIncomingShots] = useState([]);
  const [myShots, setMyShots] = useState([]);
  const [hitsCount, setHitsCount] = useState({ 0: 0, 1: 0 });
  const [myPlayerIndex, setMyPlayerIndex] = useState(-1);
  const [winner, setWinner] = useState(null);
  const [statusBanner, setStatusBanner] = useState('');
  const [lastAction, setLastAction] = useState(null);
  const joinRoomIdRef = useRef(null);

  const [playMove] = useSound('/sounds/move.wav', { volume: 0.5, soundEnabled: !isMuted });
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
    setGamePrefix('ship');
    if (roomId) {
      socket.emit('ship_requestRoomInfo', roomId);
    }
  }, [socket, setGamePrefix, roomId]);

  const { clearReconnect } = useReconnection({
    socket,
    gamePrefix: 'ship',
    onRestore: (room, myPlayer) => {
      setRoomId(room.id);
      setPlayers(room.players || []);
      setSpectators(room.spectators || []);
      setGameState(room.gameState);
      setCurrentTurn(room.currentTurn);
      setMyGrid(room.myGrid || []);
      setMyIncomingShots(room.myIncomingShots || []);
      setMyShots(room.myShots || []);
      setHitsCount(room.hitsCount || { 0: 0, 1: 0 });
      const idx = room.players?.findIndex((p) => p.id === myPlayer.id) ?? -1;
      setMyPlayerIndex(idx);
    },
    onReconnectFailure: () => {
      clearRoomId(roomId);
      navigate('/');
    },
  });

  useSocketListeners(socket, {
    ship_roomInfo: (data) => {
      setRoomId(data.id);
      setPlayers(data.players || []);
      setSpectators(data.spectators || []);
      setGameState(data.gameState);
      setCurrentTurn(data.currentTurn);
      setMyGrid(data.myGrid || []);
      setMyIncomingShots(data.myIncomingShots || []);
      setMyShots(data.myShots || []);
      setHitsCount(data.hitsCount || { 0: 0, 1: 0 });
      const idx = data.players?.findIndex((p) => p.id === socket.id) ?? -1;
      setMyPlayerIndex(idx);
      if (idx !== -1) {
        sessionStorage.setItem('ship_reconnect', JSON.stringify({ roomId: data.id, playerId: socket.id }));
      }
    },
    ship_gameStarted: () => {
      setGameState('playing');
      setWinner(null);
      setStatusBanner('');
    },
    ship_shotFired: (data) => {
      const actor = players[data.by]?.name || 'Captain';
      setLastAction({
        playerName: actor,
        action: `fired at (${data.row + 1}, ${data.col + 1}) — ${data.sunk ? 'SUNK!' : data.hit ? 'HIT!' : 'Miss'}`,
      });
      if (data.hit) {
        playWin();
        setStatusBanner(data.sunk ? 'Direct hit — Ship sunk!' : 'Direct hit! Fire again!');
        if (data.sunk) {
          fireMiniCelebration('Ship Sunk!', `${actor} sank an enemy vessel!`);
        }
      } else {
        playMove();
        setStatusBanner('Splash! Miss.');
      }
    },
    ship_gameOver: (data) => {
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
    ship_gameRestarted: () => {
      setGameState('waiting');
      setWinner(null);
      setStatusBanner('');
    },
    ship_gamePaused: () => {
      setGameState('paused');
    },
    ship_alert: ({ icon, title, text }) => {
      Swal.fire({ icon, title, text, customClass: { popup: sketchPopupClass } });
    },
    ship_reconnectFailed: () => {
      clearRoomId(roomId);
      navigate('/');
    },
  });

  const handleCreateRoom = useCallback(() => {
    if (!socket) return;
    socket.emit('ship_createRoom', {
      playerName: profile.name,
      avatarIcon: profile.avatarIcon,
      color: profile.color,
    });
  }, [socket, profile]);

  const handleJoinRoom = useCallback(
    (code, asSpectator = false) => {
      if (!socket || !code) return;
      socket.emit('ship_joinRoom', {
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
    socket.emit('ship_startGame', { roomId });
  }, [socket, roomId]);

  const handleRestart = useCallback(() => {
    if (!socket || !roomId) return;
    socket.emit('ship_restartGame', roomId);
  }, [socket, roomId]);

  const handleLeave = useCallback(() => {
    if (socket && roomId) {
      socket.emit('ship_leaveRoom', roomId);
    }
    clearReconnect();
    clearRoomId(roomId);
    navigate('/');
  }, [socket, roomId, clearReconnect, clearRoomId, navigate]);

  const handleFire = useCallback(
    (row, col) => {
      if (!socket || !roomId || gameState !== 'playing') return;
      if (myPlayerIndex !== currentTurn) return;
      if (myShots[row]?.[col] !== null) return;
      socket.emit('ship_fire', { roomId, row, col });
    },
    [socket, roomId, gameState, myPlayerIndex, currentTurn, myShots],
  );

  const isSpectator = spectators.some((s) => s.id === socket?.id);
  const isHost = players[0]?.id === socket?.id;

  if (gameState === 'ended') {
    const scoreRows = players.map((p, idx) => ({
      name: p.name || `Player ${idx + 1}`,
      score: hitsCount[idx] || 0,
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
        gameName="Battleship"
        roomId={roomId}
        players={players}
        spectators={spectators}
        isHost={!!isHost}
        minPlayers={2}
        onStart={handleStartGame}
        onLeave={handleLeave}
        showJoinInput
        startLabel="Launch Fleet"
        profile={profile}
        onProfileChange={(next) => setProfile(next)}
      />
    );
  }

  if (roomId && (gameState === 'playing' || gameState === 'paused')) {
    return (
      <GameLayout players={players}>
        <div className="flex flex-col items-center gap-4 w-full max-w-4xl">
          {isSpectator && (
            <div className="sketch-card px-4 py-2 bg-blue-100 inline-flex items-center gap-2">
              <Eye size={16} className="text-blue-700" aria-hidden="true" />
              <span className="paper-font text-blue-700 font-semibold">Spectating</span>
            </div>
          )}

          <TurnIndicator players={players} currentTurn={currentTurn} />
          {lastAction && <LastMoveBadge playerName={lastAction.playerName} action={lastAction.action} />}

          <ScoreBoard
            players={players}
            scores={hitsCount}
            currentTurn={players[currentTurn]?.id}
            myPlayerIndex={myPlayerIndex}
          />

          {statusBanner && (
            <div role="status" aria-live="polite" className="sketch-border px-4 py-1.5 rounded-full paper-font text-sm">
              {statusBanner}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 w-full items-start justify-items-center">
            {/* Target Radar (Opponent Waters) */}
            <div className="sketch-card p-2.5 sm:p-4 space-y-2 max-w-full overflow-x-auto">
              <h3 className="font-sketch text-lg text-ink text-center flex items-center justify-center gap-1.5">
                <Crosshair size={18} aria-hidden="true" />
                Target Radar
              </h3>
              <div className="grid grid-cols-8 gap-1">
                {myShots.map((row, r) =>
                  row.map((cell, c) => {
                    const canFire = gameState === 'playing' && myPlayerIndex === currentTurn && cell === null;
                    return (
                      <button
                        key={`target-${r}-${c}`}
                        onClick={() => handleFire(r, c)}
                        disabled={!canFire}
                        aria-label={`Target row ${r + 1} column ${c + 1}${cell ? `, ${cell}` : ''}`}
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded border border-ink/25 flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                          cell === 'hit'
                            ? 'bg-red-500 text-white border-red-700'
                            : cell === 'miss'
                              ? 'bg-sky-100 text-sky-600'
                              : canFire
                                ? 'bg-paper hover:bg-amber-100 cursor-pointer'
                                : 'bg-paper/60'
                        }`}
                      >
                        {cell === 'hit' && <Flame size={16} aria-hidden="true" />}
                        {cell === 'miss' && <Waves size={14} aria-hidden="true" />}
                      </button>
                    );
                  }),
                )}
              </div>
            </div>

            {/* My Fleet */}
            {!isSpectator && (
              <div className="sketch-card p-2.5 sm:p-4 space-y-2 max-w-full overflow-x-auto">
                <h3 className="font-sketch text-lg text-ink text-center">Your Fleet</h3>
                <div className="grid grid-cols-8 gap-1">
                  {myGrid.map((row, r) =>
                    row.map((shipCell, c) => {
                      const incoming = myIncomingShots[r]?.[c];
                      return (
                        <div
                          key={`fleet-${r}-${c}`}
                          aria-label={`Your cell ${r + 1},${c + 1}`}
                          className={`w-8 h-8 sm:w-10 sm:h-10 rounded border border-ink/20 flex items-center justify-center ${
                            incoming === 'hit'
                              ? 'bg-red-500 text-white'
                              : shipCell !== null
                                ? 'bg-ink/70 text-paper'
                                : incoming === 'miss'
                                  ? 'bg-sky-100 text-sky-600'
                                  : 'bg-paper'
                          }`}
                        >
                          {incoming === 'hit' && <Flame size={16} aria-hidden="true" />}
                          {incoming === 'miss' && <Waves size={14} aria-hidden="true" />}
                        </div>
                      );
                    }),
                  )}
                </div>
              </div>
            )}
          </div>

          <SketchButton onClick={handleLeave} style={{ background: '#fff0f0' }}>
            Leave Room
          </SketchButton>
        </div>

        {gameState === 'playing' && (
          <AvatarReactionBar socket={socket} roomId={roomId} gamePrefix="ship" players={players} />
        )}
      </GameLayout>
    );
  }

  return (
    <PreGameHero
      title="Battleship"
      tagline="8×8 grid-paper naval battle. Sink all 4 enemy ships before yours go down!"
      playersLabel="2 + spectators"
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

export default BattleshipGame;
