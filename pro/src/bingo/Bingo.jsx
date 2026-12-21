import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useGameContext } from '../context/GameContext';
import {
  SketchButton,
  SketchCard,
  GameLayout,
  AvatarSelector,
  AvatarReactionBar,
  LastMoveBadge,
  PreGameHero,
  MatchReport,
} from '../components/ui';
import useSound from 'use-sound';
import { useNavigate } from 'react-router-dom';
import { Users, Trophy, SwatchBook, Timer, Eye } from 'lucide-react';
import { useSocketLogger } from '../utils/useSocketLogger';
import useReconnection from '../hooks/useReconnection';
import { showSwal, showError, showConfirm, showInput } from '../utils/swal';

const PLAYER_COLORS = ['#2a2a3e', '#c73e1d', '#2d4a8f', '#2f5233'];

const Bingo = () => {
  const { socket, roomId, setRoomId, clearRoomId, profile, setProfile, setGamePrefix, isMuted } = useGameContext();
  const [numbers, setNumbers] = useState(Array.from({ length: 25 }, (_, i) => i + 1));
  const [players, setPlayers] = useState([]);
  const [spectators, setSpectators] = useState([]);
  const [gameState, setGameState] = useState('waiting');
  const [currentTurn, setCurrentTurn] = useState(null);
  const [isCreator, setIsCreator] = useState(false);
  const [strikedOut, setStrikedOut] = useState('');
  const [turnTimer, setTurnTimer] = useState(30);
  const [lastAction, setLastAction] = useState(null);
  const [lastMarkedIndex, setLastMarkedIndex] = useState(null);
  const [winnerId, setWinnerId] = useState(null);
  const navigate = useNavigate();

  const strikedNumbersRef = useRef([]);
  const timerRef = useRef(null);
  const [playPop] = useSound('/sounds/pop.wav', { volume: 0.5, soundEnabled: !isMuted });
  const [playTurn] = useSound('/sounds/turn.wav', { volume: 0.6, soundEnabled: !isMuted });

  const calculateBingoProgress = useCallback((boardNumbers) => {
    const size = 5;
    const lines = [];
    for (let i = 0; i < size; i++) {
      lines.push(Array.from({ length: size }, (_, j) => i * size + j));
    }
    for (let i = 0; i < size; i++) {
      lines.push(Array.from({ length: size }, (_, j) => i + j * size));
    }
    lines.push(Array.from({ length: size }, (_, i) => i * size + i));
    lines.push(Array.from({ length: size }, (_, i) => (i + 1) * size - (i + 1)));

    const completedLinesCount = lines.filter((line) =>
      line.every((idx) => typeof boardNumbers[idx] === 'string'),
    ).length;

    return 'BINGO'.slice(0, Math.min(completedLinesCount, 5));
  }, []);

  const { clearReconnect } = useReconnection({
    socket,
    gamePrefix: 'bingo',
    roomId,
    onRestore: (room) => {
      if (!room) return;
      setRoomId(room.id);
      setPlayers(room.players || []);
      setGameState(room.gameState || 'waiting');
      setCurrentTurn(room.currentTurn);
      setIsCreator(room.creator === socket.id);
    },
  });

  useSocketLogger(
    socket,
    {
      bingo_roomInfo: ({ id, creator, players, spectators: roomSpectators, gameState, currentTurn, strikedNumbers }) => {
        setRoomId(id);
        setPlayers(players);
        setSpectators(roomSpectators || []);
        setGameState(gameState);
        setCurrentTurn(currentTurn);
        setIsCreator(creator === socket.id);

        try {
          const savedBoard = localStorage.getItem(`bingo_board_${id}`);
          if (savedBoard) {
            const parsedBoard = JSON.parse(savedBoard);
            if (Array.isArray(parsedBoard) && parsedBoard.length === 25) {
              setNumbers(parsedBoard);
            } else {
              localStorage.removeItem(`bingo_board_${id}`);
              setNumbers(Array.from({ length: 25 }, (_, i) => i + 1));
            }
          }
        } catch {
          localStorage.removeItem(`bingo_board_${id}`);
          setNumbers(Array.from({ length: 25 }, (_, i) => i + 1));
        }

        if (strikedNumbers) {
          strikedNumbersRef.current = strikedNumbers;
        }
      },
      bingo_playerBoard: ({ board }) => {
        const sn = strikedNumbersRef.current;
        const updatedBoard = sn.length > 0 ? board.map((n) => (sn.includes(n) ? 'X' : n)) : board;
        setNumbers(updatedBoard);
      },
      bingo_gamePaused: ({ reason }) => {
        showSwal({
          title: 'Game Paused',
          text: reason,
          icon: 'warning',
        });
      },
      bingo_gameStarted: ({ firstPlayerId, playerBoards }) => {
        setGameState('playing');
        setCurrentTurn(firstPlayerId);
        setTurnTimer(30);
        setStrikedOut('');
        setLastMarkedIndex(null);

        if (playerBoards?.[socket.id]) {
          setNumbers(playerBoards[socket.id]);
        }

        showSwal({
          title: 'Eyes Down!',
          text: 'Bingo has started!',
          timer: 1500,
          showConfirmButton: false,
        });
      },
      bingo_gameRestarted: () => {
        setGameState('ready');
        setStrikedOut('');
        setLastMarkedIndex(null);
        setLastAction(null);
        setWinnerId(null);
        setNumbers(Array.from({ length: 25 }, (_, i) => i + 1));
      },
      bingo_numberMarked: ({ number, nextTurn, strikedNumbers, markedBy }) => {
        setNumbers((prev) => {
          if (number !== undefined && number !== null) {
            const idx = prev.findIndex((n) => n === number);
            if (idx !== -1) setLastMarkedIndex(idx);
          }
          return prev.map((n) => (strikedNumbers.includes(n) ? 'X' : n));
        });
        setCurrentTurn(nextTurn);
        const actor = players.find((p) => p.id === markedBy)?.name || 'Player';
        if (number) {
          setLastAction({ playerName: actor, action: `called #${number}` });
        }
        playPop();
      },
      bingo_nextTurn: ({ nextPlayerId, timestamp }) => {
        setCurrentTurn(nextPlayerId);
        const elapsed = Math.floor((Date.now() - timestamp) / 1000);
        setTurnTimer(Math.max(0, 30 - elapsed));
        if (nextPlayerId === socket.id) {
          playTurn();
        }
      },
      bingo_playerWon: ({ winner }) => {
        setWinnerId(winner);
        setGameState('ended');
        clearReconnect();
      },
      bingo_playerLeft: (_playerId) => {
        showSwal({
          title: 'Player Left',
          text: 'A player has left the game.',
          icon: 'warning',
        });
      },
      bingo_alert: ({ icon, title, text }) => {
        if (title === 'Room Created') {
          showSwal({
            icon,
            title,
            text,
            timer: 2000,
            showConfirmButton: false,
          });
        } else {
          showSwal({ icon, title, text });
        }
      },
      bingo_reconnectFailed: ({ reason, roomId: failedRoomId }) => {
        showError(
          'Reconnection Failed',
          reason === 'room_not_found'
            ? 'The room no longer exists.'
            : reason === 'player_not_found'
              ? 'Your player session was not found.'
              : reason === 'game_already_ended'
                ? 'The game has ended.'
                : 'Could not reconnect to the game.',
        ).then(() => {
          clearReconnect();
          clearRoomId(failedRoomId);
          navigate('/');
        });
      },
      server_shutdown: ({ message }) => {
        showSwal({
          title: 'Server Shutting Down',
          text: message || 'The server is going down for maintenance.',
          icon: 'info',
        }).then(() => {
          clearReconnect();
          clearRoomId(roomId);
          navigate('/');
        });
      },
    },
    [roomId, players, playPop, playTurn, setRoomId, clearReconnect, clearRoomId, navigate],
  );

  useEffect(() => {
    if (!socket) return;

    setGamePrefix('bingo');

    const saved = sessionStorage.getItem('bingo_reconnect');
    const hasSavedReconnect = saved && !roomId;
    if (hasSavedReconnect) {
      const { roomId: savedRoomId, playerId } = JSON.parse(saved);
      socket.emit('bingo_reconnect', { roomId: savedRoomId, playerId });
      setRoomId(savedRoomId);
    }

    // recovery: emit requestRoomInfo if roomId exists but we haven't received roomInfo yet
    if (roomId && !hasSavedReconnect) {
      socket.emit('bingo_requestRoomInfo', roomId);
    }
  }, [socket, roomId, setGamePrefix, setRoomId]);

  useEffect(() => {
    if (gameState !== 'playing' || numbers.length !== 25) return;

    const progress = calculateBingoProgress(numbers);
    if (progress.length > strikedOut.length) {
      setStrikedOut(progress);
      if (progress === 'BINGO') {
        socket.emit('bingo_achieved', roomId);
      }
    }
  }, [socket, numbers, gameState, strikedOut, calculateBingoProgress, roomId]);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (gameState === 'playing' && currentTurn === socket?.id) {
      timerRef.current = setInterval(() => {
        setTurnTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState, currentTurn, socket?.id]);

  const handleCellClick = useCallback(
    (number) => {
      if (gameState !== 'playing') return;
      if (currentTurn !== socket?.id) return;
      if (typeof number === 'string') return;

      socket.emit('bingo_markNumber', { roomId, number });
    },
    [gameState, currentTurn, roomId, socket],
  );

  const handleCreateRoom = useCallback(() => {
    socket.emit('bingo_createRoom', {
      creatorName: profile.name,
      avatarIcon: profile.avatarIcon,
      color: profile.color,
    });
  }, [socket, profile]);

  const handleJoinRoom = useCallback(async () => {
    const joinRoomId = await showInput('Join Bingo Room', 'Enter Room ID');
    if (joinRoomId) {
      socket.emit('bingo_joinRoom', {
        roomId: joinRoomId.toUpperCase(),
        playerName: profile.name,
        avatarIcon: profile.avatarIcon,
        color: profile.color,
      });
    }
  }, [socket, profile]);

  const handleJoinAsSpectator = useCallback(async () => {
    const joinRoomId = await showInput('Join Bingo Room as Spectator', 'Enter Room ID');
    if (joinRoomId) {
      socket.emit('bingo_joinRoom', {
        roomId: joinRoomId.toUpperCase(),
        playerName: profile.name,
        avatarIcon: profile.avatarIcon,
        color: profile.color,
        asSpectator: true,
      });
    }
  }, [socket, profile]);

  const handleStartGame = useCallback(() => {
    if (players.length < 2) {
      showSwal({
        title: 'Wait!',
        text: 'Need at least 2 players!',
        icon: 'info',
      });
      return;
    }
    socket.emit('bingo_startGame', roomId);
  }, [socket, roomId, players.length]);

  const handleRestartGame = useCallback(() => {
    if (!socket || !roomId) return;
    socket.emit('bingo_restartGame', roomId);
  }, [socket, roomId]);

  const handleLeaveRoom = useCallback(async () => {
    const result = await showConfirm('Leave Game?', 'Are you sure you want to leave?');
    if (result) {
      socket.emit('bingo_leaveRoom', roomId);
      clearReconnect();
      clearRoomId(roomId);
      navigate('/');
    }
  }, [socket, roomId, clearReconnect, clearRoomId, navigate]);

  if (!roomId) {
    return (
      <PreGameHero title="Bingo Party" tagline="Race to cross out 5 lines on your 5×5 card!" playersLabel="2–10 players">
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
            onColorChange={(c) => setProfile((prev) => ({ ...prev, color: c }))}
          />
          <div className="flex gap-3 mt-4">
            <SketchButton onClick={handleCreateRoom} className="flex-1">
              Create Room
            </SketchButton>
            <SketchButton onClick={handleJoinRoom} className="flex-1">
              Join Room
            </SketchButton>
          </div>
          <SketchButton onClick={handleJoinAsSpectator} className="w-full" style={{ background: '#f0f8ff' }}>
            Join as Spectator
          </SketchButton>
        </div>
      </PreGameHero>
    );
  }

  const isSpectator = spectators.some((s) => s.id === socket?.id);

  if (gameState === 'ended') {
    const winnerPlayer = players.find((p) => p.id === winnerId) || (winnerId ? { id: winnerId, name: 'Winner' } : null);
    return (
      <MatchReport
        winner={winnerPlayer}
        isWinner={Boolean(winnerId && winnerId === socket?.id)}
        players={players}
        onRematch={handleRestartGame}
        onNewRoom={handleLeaveRoom}
      />
    );
  }

  return (
    <GameLayout players={players}>
      <div className="flex flex-col items-center justify-center p-4 w-full">
        <h1 className="text-4xl sm:text-5xl font-sketch mb-6 text-ink">Bingo Party</h1>
        {isSpectator && (
          <div className="mb-4 sketch-card px-4 py-1.5 bg-blue-100 inline-flex items-center gap-1.5">
            <Eye size={16} className="text-blue-700" aria-hidden="true" />
            <span className="paper-font text-blue-700 font-semibold">Spectating</span>
          </div>
        )}
        <div className="w-full max-w-4xl flex flex-col md:flex-row gap-8 items-start">
            <div className="flex-1 w-full">
              <SketchCard className="p-4 mb-8 flex justify-between items-center">
                <div className="font-handwriting text-ink flex items-center gap-2">
                  <SwatchBook size={18} className="text-ink" />
                  Room: <span className="font-bold text-ink uppercase">{roomId}</span>
                </div>
                <div className="flex gap-2">
                  {'BINGO'.split('').map((l, i) => (
                    <span
                      key={i}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold transition-all duration-500
                    ${i < strikedOut.length ? 'bg-green-500 text-white scale-110 shadow-lg' : 'bg-gray-200 text-gray-400'}`}
                    >
                      {l}
                    </span>
                  ))}
                </div>
              </SketchCard>

              <div className="grid grid-cols-5 gap-2 md:gap-4 aspect-square">
                {numbers.map((n, i) => (
                  <button
                    key={i}
                    onClick={() => handleCellClick(n)}
                    disabled={typeof n === 'string' || gameState !== 'playing' || currentTurn !== socket?.id}
                    aria-label={typeof n === 'string' ? `Bingo cell ${i + 1}, marked` : `Mark number ${n}`}
                    className={`min-w-[44px] min-h-[44px] text-xl md:text-3xl font-handwriting flex items-center justify-center transition-all duration-300 rounded-xl
                    ${typeof n === 'string' ? 'bg-green-500 text-white rotate-12 animate-pulse-transform' : 'hover:bg-gray-100 cursor-pointer'}
                    ${i === lastMarkedIndex ? 'ring-4 ring-[#F59E0B] ring-offset-2 animate-move-pop' : ''}
                    ${gameState === 'playing' && currentTurn === socket?.id && typeof n !== 'string' ? 'ring-2 ring-ink ring-offset-2' : ''}
                    sketch-border`}
                    style={{
                      color: typeof n === 'string' ? '#fff' : '#2a2a3e',
                      backgroundColor: typeof n === 'string' ? '#22c55e' : '#fffef9',
                    }}
                  >
                    {typeof n === 'string' ? '★' : n}
                  </button>
                ))}
              </div>
              {lastAction && (
                <div className="mt-3 flex justify-center">
                  <LastMoveBadge playerName={lastAction.playerName} action={lastAction.action} />
                </div>
              )}
            </div>

            <div className="w-full md:w-64 flex flex-col gap-6">
              <SketchCard className="p-6">
                <h3 className="font-sketch text-2xl mb-4 flex items-center gap-2">
                  <Users size={24} className="text-ink" />
                  Players
                </h3>
                <div className="flex flex-col gap-3">
                  {players.map((p, i) => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between p-2 rounded border-2 border-dashed ${
                        p.id === currentTurn && gameState === 'playing'
                          ? 'border-current bg-yellow-50'
                          : 'border-gray-300'
                      }`}
                      style={{
                        color: players[i]?.color || PLAYER_COLORS[i % PLAYER_COLORS.length],
                        transform: `rotate(${i % 2 ? 0.5 : -0.5}deg)`,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-handwriting font-bold">
                          {p.name}
                          {p.id === socket?.id && ' (You)'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </SketchCard>

              {isCreator && gameState === 'ready' && (
                <SketchButton
                  onClick={handleStartGame}
                  className="w-full text-xl py-4 animate-pulse-transform flex items-center justify-center gap-2 bg-green-50"
                >
                  Start Party!
                </SketchButton>
              )}

              {(gameState === 'ready' || gameState === 'playing') && (
                <SketchButton onClick={handleLeaveRoom} className="w-full text-sm py-2 mt-2">
                  Leave Room
                </SketchButton>
              )}

              {gameState === 'ended' && (
                <div className="flex flex-col gap-2">
                  <SketchButton onClick={handleRestartGame} className="w-full text-lg py-3">
                    Rematch
                  </SketchButton>
                  <SketchButton onClick={handleLeaveRoom} className="w-full text-sm py-2">
                    Leave Room
                  </SketchButton>
                </div>
              )}

              {gameState === 'playing' && (
                <SketchCard className="p-6 text-center">
                  <div className="text-sm font-handwriting text-gray-500 mb-1 flex items-center justify-center gap-1">
                    <Timer size={14} />
                    Time Remaining
                  </div>
                  <div
                    className={`text-4xl font-bold font-handwriting ${turnTimer < 10 ? 'text-red-500 animate-pulse-transform' : 'text-ink'}`}
                  >
                    {turnTimer}s
                  </div>
                  {currentTurn === socket?.id && (
                    <div className="mt-2 text-ink flex items-center justify-center gap-1 text-lg font-bold animate-pulse-transform">
                      <Trophy size={18} />
                      Your Turn!
                    </div>
                  )}
                </SketchCard>
              )}
            </div>
          </div>
      </div>

      {gameState === 'playing' && (
        <AvatarReactionBar socket={socket} roomId={roomId} gamePrefix="bingo" players={players} />
      )}
    </GameLayout>
  );
};

export default Bingo;
