import React, { useState, useEffect, useCallback } from 'react';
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
import confetti from 'canvas-confetti';
import { showSwal, showError, showConfirm, showInput } from '../utils/swal';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, Square, Eye } from 'lucide-react';
import { useSocketLogger } from '../utils/useSocketLogger';
import useReconnection from '../hooks/useReconnection';

const TicTacToe = () => {
  const { socket, roomId, setRoomId, clearRoomId, setGamePrefix, profile, setProfile, isMuted } = useGameContext();
  const [board, setBoard] = useState(Array(9).fill(null));
  const [players, setPlayers] = useState([]);
  const [spectators, setSpectators] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [gameState, setGameState] = useState('waiting');
  const [winningCells, setWinningCells] = useState([]);
  const [winner, setWinner] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [lastAction, setLastAction] = useState(null);
  const navigate = useNavigate();

  const [playWin] = useSound('/sounds/win.wav', { volume: 0.7, soundEnabled: !isMuted });
  const [playTurn] = useSound('/sounds/turn.wav', { volume: 0.5, soundEnabled: !isMuted });

  useEffect(() => {
    if (gameState === 'playing' && currentTurn === socket?.id) {
      playTurn();
    }
  }, [gameState, currentTurn, socket?.id, playTurn]);

  useEffect(() => () => confetti?.reset?.(), []);

  const handleCreateRoom = useCallback(() => {
    if (!socket) return;
    socket.emit('ttt_createRoom', {
      playerName: profile.name,
      avatarIcon: profile.avatarIcon,
      color: profile.color,
    });
  }, [socket, profile]);

  const handleJoinRoom = useCallback(async () => {
    const joinRoomId = await showInput('Join Room', 'Enter Room ID');
    if (joinRoomId) {
      socket.emit('ttt_joinRoom', {
        roomId: joinRoomId.toUpperCase(),
        playerName: profile.name,
        avatarIcon: profile.avatarIcon,
        color: profile.color,
      });
    }
  }, [socket, profile]);

  const handleJoinAsSpectator = useCallback(async () => {
    const joinRoomId = await showInput('Join Room as Spectator', 'Enter Room ID');
    if (joinRoomId) {
      socket.emit('ttt_joinRoom', {
        roomId: joinRoomId.toUpperCase(),
        playerName: profile.name,
        avatarIcon: profile.avatarIcon,
        color: profile.color,
        asSpectator: true,
      });
    }
  }, [socket, profile]);

  const { clearReconnect } = useReconnection({
    socket,
    gamePrefix: 'ttt',
    roomId,
    onRestore: (room) => {
      if (!room) return;
      setRoomId(room.id);
      setPlayers(room.players || []);
      setGameState(room.gameState || 'waiting');
      setCurrentTurn(room.currentTurn);
      if (room.board) setBoard(room.board);
    },
  });

  useSocketLogger(
    socket,
    {
      ttt_roomInfo: ({ id, players, spectators: roomSpectators, gameState, currentTurn, board }) => {
        setRoomId(id);
        setPlayers(players);
        setSpectators(roomSpectators || []);
        setGameState(gameState);
        setCurrentTurn(currentTurn);
        if (board) setBoard([...board]);
        const playerIndex = players.findIndex((p) => p.id === socket.id);
        if (playerIndex !== -1) {
          sessionStorage.setItem('ttt_reconnect', JSON.stringify({ roomId: id, playerId: players[playerIndex].id }));
        }
      },
      ttt_moveMade: ({ board, lastMove }) => {
        if (board) setBoard([...board]);
        if (lastMove) {
          setLastMove(lastMove);
          const actor = players.find((p) => p.id === currentTurn)?.name || 'Player';
          const row = Math.floor(lastMove.position / 3) + 1;
          const col = (lastMove.position % 3) + 1;
          setLastAction({ playerName: actor, action: `placed ${lastMove.symbol} at (${row}, ${col})` });
        }
      },
      ttt_nextTurn: ({ nextPlayerId }) => {
        setCurrentTurn(nextPlayerId);
      },
      ttt_gameStarted: () => {
        setGameState('playing');
        setWinningCells([]);
        setWinner(null);
        setLastMove(null);
        showSwal({
          title: 'Game Started!',
          text: 'Make your move!',
          timer: 1500,
          showConfirmButton: false,
        });
      },
      ttt_gameRestarted: () => {
        setGameState('waiting');
        setWinningCells([]);
        setWinner(null);
        setBoard(Array(9).fill(null));
        setLastMove(null);
      },
      ttt_gameWon: ({ winner: w, winningLine }) => {
        playWin();
        setWinningCells(winningLine);
        const winnerPlayer = typeof w === 'string' ? players.find((p) => p.id === w) || { id: w, name: w } : w;
        setWinner(winnerPlayer || null);
        setGameState('ended');
        clearReconnect();
      },
      ttt_gameDraw: () => {
        setWinner(null);
        setGameState('ended');
        clearReconnect();
      },
      ttt_playerLeft: () => {
        showSwal({
          title: 'Player Left',
          text: 'The opponent has left the party.',
          icon: 'warning',
        });
        setGameState('waiting');
        setBoard(Array(9).fill(null));
        setLastMove(null);
      },
      ttt_alert: ({ icon, title, text }) => {
        showSwal({ icon, title, text });
      },
      ttt_reconnectFailed: ({ reason, roomId: failedRoomId }) => {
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
    [clearRoomId, navigate, playWin, roomId],
  );

  useEffect(() => {
    if (!socket) return;
    setGamePrefix('ttt');
  }, [socket, setGamePrefix]);

  const handleCellClick = useCallback(
    (position) => {
      if (gameState === 'playing' && currentTurn === socket?.id && !board[position]) {
        socket.emit('ttt_makeMove', { roomId, position });
      }
    },
    [gameState, currentTurn, roomId, socket, board],
  );

  const handleRestartGame = useCallback(() => {
    socket.emit('ttt_restartGame', roomId);
  }, [roomId, socket]);

  const handleLeaveRoom = useCallback(async () => {
    const result = await showConfirm('Leave Game?', 'Your progress will be lost.');
    if (!result) return;
    socket.emit('ttt_leaveRoom', roomId);
    clearReconnect();
    clearRoomId(roomId);
    navigate('/');
  }, [roomId, socket, clearReconnect, clearRoomId, navigate]);

  const renderBoard = () => (
    <SketchCard className="p-3 sm:p-6">
      <div className="grid grid-cols-3 gap-1 sm:gap-2 w-48 sm:w-64 md:w-80">
        {board.map((cell, i) => {
          const isLastMoveCell = lastMove && lastMove.position === i;
          return (
            <button
              key={i}
              onClick={() => handleCellClick(i)}
              disabled={gameState !== 'playing' || currentTurn !== socket?.id || cell}
              aria-label={`Row ${Math.floor(i / 3) + 1}, Column ${(i % 3) + 1}${cell ? `, marked ${cell}` : ', empty'}`}
              className={`
                aspect-square min-w-[44px] min-h-[44px] text-3xl sm:text-5xl md:text-6xl font-bold
                border-2 border-ink/30 rounded-xl bg-paper/70 shadow-sm
                transition-transform duration-150 active:scale-95
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink
                ${cell ? 'cursor-default' : 'cursor-pointer hover:bg-gray-100'}
                ${cell === 'X' ? 'text-blue-600' : cell === 'O' ? 'text-red-600' : 'text-transparent'}
                ${winningCells.includes(i) ? 'bg-yellow-300/50 ring-2 ring-yellow-500' : ''}
                ${isLastMoveCell ? 'bg-amber-100/80 ring-4 ring-[#F59E0B] ring-offset-2 animate-move-pop' : ''}
                font-sketch
              `}
            >
              {cell || ''}
            </button>
          );
        })}
      </div>
    </SketchCard>
  );

  if (!roomId) {
    return (
      <PreGameHero title="Tic Tac Toe" tagline="Classic 3×3 notebook showdown — 3 in a row wins!" playersLabel="2 players">
        <div className="space-y-4">
          <input
            type="text"
            value={profile.name}
            onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Enter your name"
            className="w-full px-3 py-2 border border-ink/30 rounded sketch-font text-ink bg-white/80"
          />
          <AvatarSelector
            avatarIcon={profile.avatarIcon}
            color={profile.color}
            onAvatarChange={(icon) => setProfile((prev) => ({ ...prev, avatarIcon: icon }))}
            onColorChange={(c) => setProfile((prev) => ({ ...prev, color: c }))}
          />
          <div className="flex gap-3 mt-4">
            <SketchButton onClick={handleCreateRoom} className="flex-1">
              Create
            </SketchButton>
            <SketchButton onClick={handleJoinRoom} className="flex-1">
              Join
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
    return (
      <MatchReport
        winner={winner}
        isWinner={Boolean(winner && winner.id === socket?.id)}
        players={players}
        onRematch={handleRestartGame}
        onNewRoom={handleLeaveRoom}
      />
    );
  }

  if (gameState === 'waiting') {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-4">
        <SketchCard className="p-6 mb-4">
          <div className="flex items-center justify-between mb-4">
            <span className="font-handwriting text-ink flex items-center gap-2">
              <span>Room:</span>
              <span className="font-bold uppercase">{roomId}</span>
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {players.map((p, _idx) => (
              <div key={p.id} className="flex items-center gap-2 sketch-border px-3 py-2">
                <span className="inline-flex items-center" aria-hidden="true">
                  {p.connected !== false ? (
                    <CheckSquare size={16} className="text-green-600" />
                  ) : (
                    <Square size={16} className="text-ink/40" />
                  )}
                </span>
                <span className="font-handwriting text-ink flex-1 truncate">{p.name}</span>
                {p.id === socket?.id && <span className="text-xs opacity-60">(You)</span>}
              </div>
            ))}
          </div>
        </SketchCard>

        <SketchButton onClick={handleRestartGame} disabled={players.length < 2} className="w-full">
          {players.length < 2 ? 'Waiting for opponent...' : 'Start Game'}
        </SketchButton>

        <SketchButton onClick={handleLeaveRoom} className="w-full mt-2" style={{ background: '#fff0f0' }}>
          Leave Room
        </SketchButton>
      </div>
    );
  }

  return (
    <GameLayout players={players} onRematch={handleRestartGame}>
      <div className="flex flex-col items-center justify-center p-2 sm:p-4 w-full">
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-sketch mb-4 sm:mb-8 text-ink">Tic Tac Toe</h1>

        {gameState !== 'waiting' && (
          <div className="w-full max-w-sm sm:max-w-md">
            {isSpectator && (
              <div className="mb-3 flex justify-center">
                <div className="sketch-card px-4 py-1.5 bg-blue-100 inline-flex items-center gap-1.5">
                  <Eye size={16} className="text-blue-700" aria-hidden="true" />
                  <span className="paper-font text-blue-700 font-semibold">Spectating</span>
                </div>
              </div>
            )}
            {gameState === 'playing' && (
              <div className="mb-4 text-center space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <span className="font-sketch text-xl text-ink">
                    {currentTurn === socket?.id ? 'Your turn!' : 'Waiting for opponent...'}
                  </span>
                </div>
                {lastAction && <LastMoveBadge playerName={lastAction.playerName} action={lastAction.action} />}
              </div>
            )}

            {renderBoard()}

            <div className="mt-4 flex justify-center">
              <SketchButton onClick={handleLeaveRoom} className="text-sm px-3 py-1">
                Leave Room
              </SketchButton>
            </div>
          </div>
        )}

        {gameState === 'playing' && !isSpectator && (
          <div className="mt-4 text-center">
            <SketchButton onClick={handleRestartGame} className="text-sm px-3 py-1">
              Rematch
            </SketchButton>
          </div>
        )}
      </div>

      {gameState === 'playing' && (
        <AvatarReactionBar socket={socket} roomId={roomId} gamePrefix="ttt" players={players} />
      )}
    </GameLayout>
  );
};

export default TicTacToe;
