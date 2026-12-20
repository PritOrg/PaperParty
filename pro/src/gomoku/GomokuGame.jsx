import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import confetti from 'canvas-confetti';
import useSound from 'use-sound';
import { Eye } from 'lucide-react';
import { useGameContext } from '../context/GameContext';
import useSocketListeners from '../hooks/useSocketListeners';
import useReconnection from '../hooks/useReconnection';
import { fireVictoryCelebration } from '../utils/celebrations';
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

const GomokuGame = () => {
  const { socket, roomId, setRoomId, clearRoomId, setGamePrefix, profile, setProfile, isMuted } = useGameContext();
  const navigate = useNavigate();

  const [gameState, setGameState] = useState('lobby');
  const [players, setPlayers] = useState([]);
  const [spectators, setSpectators] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [board, setBoard] = useState([]);
  const [size, setSize] = useState(11);
  const [desiredSize, setDesiredSize] = useState(11);
  const [myPlayerIndex, setMyPlayerIndex] = useState(-1);
  const [lastMove, setLastMove] = useState(null);
  const [winLine, setWinLine] = useState([]);
  const [winner, setWinner] = useState(null);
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
    setGamePrefix('gom');
    if (roomId) {
      socket.emit('gom_requestRoomInfo', roomId);
    }
  }, [socket, setGamePrefix, roomId]);

  const { clearReconnect } = useReconnection({
    socket,
    gamePrefix: 'gom',
    onRestore: (room, myPlayer) => {
      setRoomId(room.id);
      setPlayers(room.players || []);
      setSpectators(room.spectators || []);
      setGameState(room.gameState);
      setCurrentTurn(room.currentTurn);
      setBoard(room.board || []);
      setSize(room.size || 11);
      setLastMove(room.lastMove || null);
      const idx = room.players?.findIndex((p) => p.id === myPlayer.id) ?? -1;
      setMyPlayerIndex(idx);
    },
    onReconnectFailure: () => {
      clearRoomId(roomId);
      navigate('/');
    },
  });

  useSocketListeners(socket, {
    gom_roomInfo: (data) => {
      setRoomId(data.id);
      setPlayers(data.players || []);
      setSpectators(data.spectators || []);
      setGameState(data.gameState);
      setCurrentTurn(data.currentTurn);
      setBoard(data.board || []);
      setSize(data.size || 11);
      setLastMove(data.lastMove || null);
      const idx = data.players?.findIndex((p) => p.id === socket.id) ?? -1;
      setMyPlayerIndex(idx);
      if (idx !== -1) {
        sessionStorage.setItem('gom_reconnect', JSON.stringify({ roomId: data.id, playerId: socket.id }));
      }
    },
    gom_gameStarted: () => {
      setGameState('playing');
      setWinLine([]);
      setWinner(null);
    },
    gom_moveMade: (data) => {
      setBoard(data.board || []);
      setCurrentTurn(data.currentTurn);
      setLastMove(data.lastMove || null);
      const actor = players[data.playerIndex]?.name || 'Player';
      const sym = data.playerIndex === 0 ? 'X' : 'O';
      setLastAction({ playerName: actor, action: `placed ${sym} at (${data.row + 1}, ${data.col + 1})` });
      playMove();
    },
    gom_gameOver: (data) => {
      setBoard(data.board || []);
      setGameState('ended');
      const winPlayer =
        typeof data.winner === 'string'
          ? players.find((p) => p.id === data.winner) || { id: data.winner, name: 'Winner' }
          : null;
      setWinner(winPlayer);
      if (data.winLine) {
        setWinLine(data.winLine.map((c) => `${c.row}-${c.col}`));
        playWin();
        fireVictoryCelebration();
      }
    },
    gom_gameRestarted: () => {
      setGameState('waiting');
      setWinLine([]);
      setWinner(null);
      setLastMove(null);
    },
    gom_gamePaused: () => {
      setGameState('paused');
    },
    gom_alert: ({ icon, title, text }) => {
      Swal.fire({ icon, title, text, customClass: { popup: sketchPopupClass } });
    },
    gom_reconnectFailed: () => {
      clearRoomId(roomId);
      navigate('/');
    },
  });

  const handleCreateRoom = useCallback(() => {
    if (!socket) return;
    socket.emit('gom_createRoom', {
      playerName: profile.name,
      avatarIcon: profile.avatarIcon,
      color: profile.color,
      size: desiredSize,
    });
  }, [socket, profile, desiredSize]);

  const handleJoinRoom = useCallback(
    (code, asSpectator = false) => {
      if (!socket || !code) return;
      socket.emit('gom_joinRoom', {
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
    socket.emit('gom_startGame', { roomId });
  }, [socket, roomId]);

  const handleRestart = useCallback(() => {
    if (!socket || !roomId) return;
    socket.emit('gom_restartGame', roomId);
  }, [socket, roomId]);

  const handleLeave = useCallback(() => {
    if (socket && roomId) {
      socket.emit('gom_leaveRoom', roomId);
    }
    clearReconnect();
    clearRoomId(roomId);
    navigate('/');
  }, [socket, roomId, clearReconnect, clearRoomId, navigate]);

  const handleCellClick = useCallback(
    (row, col) => {
      if (!socket || !roomId || gameState !== 'playing') return;
      if (myPlayerIndex !== currentTurn) return;
      if (board[row]?.[col] !== null) return;
      socket.emit('gom_makeMove', { roomId, row, col });
    },
    [socket, roomId, gameState, myPlayerIndex, currentTurn, board],
  );

  const isSpectator = spectators.some((s) => s.id === socket?.id);
  const isHost = players[0]?.id === socket?.id;

  if (gameState === 'ended') {
    const scoreRows = players.map((p, idx) => ({
      name: p.name || `Player ${idx + 1}`,
      score: winner && p.id === winner.id ? 1 : 0,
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
        gameName="Gomoku (5-in-a-Row)"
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

          <div className="overflow-auto max-w-full p-2">
            <div
              className="grid gap-0.5 p-3 sketch-card"
              style={{ gridTemplateColumns: `repeat(${size}, minmax(30px, 1fr))` }}
            >
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const isWin = winLine.includes(`${r}-${c}`);
                  const isLast = lastMove && lastMove.row === r && lastMove.col === c;
                  const symbol = cell === 0 ? 'X' : cell === 1 ? 'O' : '';
                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      disabled={gameState !== 'playing' || myPlayerIndex !== currentTurn || cell !== null}
                      aria-label={`Row ${r + 1}, Column ${c + 1}${symbol ? `, ${symbol}` : ', empty'}`}
                      className={`min-w-[44px] min-h-[44px] sm:w-10 sm:h-10 flex items-center justify-center font-sketch text-lg sm:text-xl border border-ink/20 rounded transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                        isWin ? 'bg-yellow-200 ring-2 ring-yellow-500' : 'hover:bg-ink/5'
                      } ${isLast ? 'ring-2 ring-[#F59E0B] bg-amber-100/70' : ''}`}
                    >
                      {symbol && (
                        <span
                          className={`${cell === 0 ? 'text-[#EC4899]' : 'text-[#8B5CF6]'} font-bold ${isLast ? 'animate-move-pop' : ''}`}
                        >
                          {symbol}
                        </span>
                      )}
                    </button>
                  );
                }),
              )}
            </div>
          </div>

          <SketchButton onClick={handleLeave} style={{ background: '#fff0f0' }}>
            Leave Room
          </SketchButton>
        </div>

        {gameState === 'playing' && (
          <AvatarReactionBar socket={socket} roomId={roomId} gamePrefix="gom" players={players} />
        )}
      </GameLayout>
    );
  }

  return (
    <PreGameHero
      title="Gomoku"
      tagline="5-in-a-Row on ruled paper. Outthink your rival horizontally, vertically, or diagonally."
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

      <div>
        <label className="paper-font text-sm text-ink/60">Grid Size</label>
        <select
          className="sketch-input w-full mt-1"
          value={desiredSize}
          onChange={(e) => setDesiredSize(Number(e.target.value))}
        >
          <option value={11}>11x11 (Quick)</option>
          <option value={15}>15x15 (Classic)</option>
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

export default GomokuGame;
