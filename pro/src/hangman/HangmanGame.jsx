import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import confetti from 'canvas-confetti';
import useSound from 'use-sound';
import { Eye } from 'lucide-react';
import { useGameContext } from '../context/GameContext';
import useSocketListeners from '../hooks/useSocketListeners';
import useReconnection from '../hooks/useReconnection';
import { fireMiniCelebration, fireVictoryCelebration, fireErrorFeedback } from '../utils/celebrations';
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

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const HangmanDrawing = ({ wrongCount }) => (
  <svg viewBox="0 0 160 160" className="w-36 h-36 sm:w-44 sm:h-44 mx-auto text-ink" aria-hidden="true">
    <line x1="20" y1="145" x2="100" y2="145" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    <line x1="45" y1="145" x2="45" y2="20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    <line x1="45" y1="20" x2="110" y2="20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    <line x1="110" y1="20" x2="110" y2="40" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    {wrongCount >= 1 && <circle cx="110" cy="54" r="14" fill="none" stroke="currentColor" strokeWidth="3.5" />}
    {wrongCount >= 2 && <line x1="110" y1="68" x2="110" y2="104" stroke="currentColor" strokeWidth="3.5" />}
    {wrongCount >= 3 && <line x1="110" y1="78" x2="88" y2="94" stroke="currentColor" strokeWidth="3.5" />}
    {wrongCount >= 4 && <line x1="110" y1="78" x2="132" y2="94" stroke="currentColor" strokeWidth="3.5" />}
    {wrongCount >= 5 && <line x1="110" y1="104" x2="92" y2="130" stroke="currentColor" strokeWidth="3.5" />}
    {wrongCount >= 6 && <line x1="110" y1="104" x2="128" y2="130" stroke="currentColor" strokeWidth="3.5" />}
  </svg>
);

const HangmanGame = () => {
  const { socket, roomId, setRoomId, clearRoomId, setGamePrefix, profile, setProfile, isMuted } = useGameContext();
  const navigate = useNavigate();

  const [gameState, setGameState] = useState('lobby');
  const [players, setPlayers] = useState([]);
  const [spectators, setSpectators] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(1);
  const [maskedWord, setMaskedWord] = useState([]);
  const [hint, setHint] = useState('');
  const [guessedLetters, setGuessedLetters] = useState([]);
  const [wrongCount, setWrongCount] = useState(0);
  const [maxWrong, setMaxWrong] = useState(6);
  const [scores, setScores] = useState({});
  const [customWord, setCustomWord] = useState('');
  const [customHint, setCustomHint] = useState('');
  const [myPlayerIndex, setMyPlayerIndex] = useState(-1);
  const [winner, setWinner] = useState(null);
  const [lastAction, setLastAction] = useState(null);
  const [shakeDrawing, setShakeDrawing] = useState(false);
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
    setGamePrefix('hang');
    if (roomId) {
      socket.emit('hang_requestRoomInfo', roomId);
    }
  }, [socket, setGamePrefix, roomId]);

  const { clearReconnect } = useReconnection({
    socket,
    gamePrefix: 'hang',
    onRestore: (room, myPlayer) => {
      setRoomId(room.id);
      setPlayers(room.players || []);
      setSpectators(room.spectators || []);
      setGameState(room.gameState);
      setCurrentTurn(room.currentTurn ?? 1);
      setMaskedWord(room.maskedWord || []);
      setHint(room.hint || '');
      setGuessedLetters(room.guessedLetters || []);
      setWrongCount(room.wrongCount || 0);
      setMaxWrong(room.maxWrong || 6);
      setScores(room.scores || {});
      const idx = room.players?.findIndex((p) => p.id === myPlayer.id) ?? -1;
      setMyPlayerIndex(idx);
    },
    onReconnectFailure: () => {
      clearRoomId(roomId);
      navigate('/');
    },
  });

  useSocketListeners(socket, {
    hang_roomInfo: (data) => {
      setRoomId(data.id);
      setPlayers(data.players || []);
      setSpectators(data.spectators || []);
      setGameState(data.gameState);
      setCurrentTurn(data.currentTurn ?? 1);
      setMaskedWord(data.maskedWord || []);
      setHint(data.hint || '');
      setGuessedLetters(data.guessedLetters || []);
      setWrongCount(data.wrongCount || 0);
      setMaxWrong(data.maxWrong || 6);
      setScores(data.scores || {});
      const idx = data.players?.findIndex((p) => p.id === socket.id) ?? -1;
      setMyPlayerIndex(idx);
      if (idx !== -1) {
        sessionStorage.setItem('hang_reconnect', JSON.stringify({ roomId: data.id, playerId: socket.id }));
      }
    },
    hang_gameStarted: () => {
      setGameState('playing');
      setWinner(null);
    },
    hang_letterGuessed: (data) => {
      const actor = players[data.playerIndex]?.name || 'Player';
      if (data.hit) {
        playPop();
        setLastAction({ playerName: actor, action: `found "${data.letter}"!` });
        fireMiniCelebration('Letter Found!', `${actor} guessed "${data.letter}"`);
      } else {
        setLastAction({ playerName: actor, action: `missed "${data.letter}"` });
        setShakeDrawing(true);
        setTimeout(() => setShakeDrawing(false), 300);
        fireErrorFeedback('Wrong Letter', `"${data.letter}" is not in the word`);
      }
    },
    hang_gameOver: (data) => {
      setGameState('ended');
      const winPlayer =
        typeof data.winner === 'string'
          ? players.find((p) => p.id === data.winner) || { id: data.winner, name: 'Winner' }
          : null;
      setWinner(winPlayer);
      if (data.solved) {
        playWin();
        fireVictoryCelebration();
      }
    },
    hang_gameRestarted: () => {
      setGameState('waiting');
      setWinner(null);
    },
    hang_gamePaused: () => {
      setGameState('paused');
    },
    hang_alert: ({ icon, title, text }) => {
      Swal.fire({ icon, title, text, customClass: { popup: sketchPopupClass } });
    },
    hang_reconnectFailed: () => {
      clearRoomId(roomId);
      navigate('/');
    },
  });

  const handleCreateRoom = useCallback(() => {
    if (!socket) return;
    socket.emit('hang_createRoom', {
      playerName: profile.name,
      avatarIcon: profile.avatarIcon,
      color: profile.color,
    });
  }, [socket, profile]);

  const handleJoinRoom = useCallback(
    (code, asSpectator = false) => {
      if (!socket || !code) return;
      socket.emit('hang_joinRoom', {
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
    socket.emit('hang_startGame', { roomId, secretWord: customWord, hint: customHint });
  }, [socket, roomId, customWord, customHint]);

  const handleRestart = useCallback(() => {
    if (!socket || !roomId) return;
    socket.emit('hang_restartGame', roomId);
  }, [socket, roomId]);

  const handleLeave = useCallback(() => {
    if (socket && roomId) {
      socket.emit('hang_leaveRoom', roomId);
    }
    clearReconnect();
    clearRoomId(roomId);
    navigate('/');
  }, [socket, roomId, clearReconnect, clearRoomId, navigate]);

  const handleGuessLetter = useCallback(
    (letter) => {
      if (!socket || !roomId || gameState !== 'playing') return;
      if (myPlayerIndex !== currentTurn) return;
      if (guessedLetters.includes(letter)) return;
      socket.emit('hang_guessLetter', { roomId, letter });
    },
    [socket, roomId, gameState, myPlayerIndex, currentTurn, guessedLetters],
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
    const wordSetupSlot = isHost ? (
      <div className="space-y-2">
        <p className="paper-font text-sm text-ink/60">Secret Word (leave blank for random)</p>
        <input
          type="text"
          value={customWord}
          onChange={(e) => setCustomWord(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
          placeholder="e.g. NOTEBOOK (3-16 letters)"
          maxLength={16}
          className="w-full px-3 py-2 border border-ink/30 rounded sketch-font text-ink bg-white/80 uppercase"
        />
        <input
          type="text"
          value={customHint}
          onChange={(e) => setCustomHint(e.target.value)}
          placeholder="Optional hint..."
          maxLength={60}
          className="w-full px-3 py-2 border border-ink/30 rounded paper-font text-sm text-ink bg-white/80"
        />
      </div>
    ) : null;

    return (
      <GameLobby
        gameName="Hangman"
        roomId={roomId}
        players={players}
        spectators={spectators}
        isHost={!!isHost}
        minPlayers={2}
        onStart={handleStartGame}
        onLeave={handleLeave}
        customizationSlot={wordSetupSlot}
        showJoinInput
        startLabel="Start Round"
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

          <ScoreBoard
            players={players}
            scores={scores}
            currentTurn={players[currentTurn]?.id}
            myPlayerIndex={myPlayerIndex}
          />

          <div className={`sketch-card p-6 w-full text-center space-y-4 ${shakeDrawing ? 'animate-error-shake' : ''}`}>
            <HangmanDrawing wrongCount={wrongCount} />
            <p className="paper-font text-sm text-ink/70">
              Mistakes: {wrongCount} / {maxWrong}
              {hint ? ` • Hint: ${hint}` : ''}
            </p>

            <div className="flex flex-wrap justify-center gap-2 py-2" aria-label="Secret word progress">
              {maskedWord.map((ch, idx) => (
                <span
                  key={idx}
                  className="w-8 h-10 sm:w-10 sm:h-12 border-b-4 border-ink flex items-center justify-center font-sketch text-2xl sm:text-3xl text-ink"
                >
                  {ch || ''}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 max-w-lg">
            {ALPHABET.map((letter) => {
              const isGuessed = guessedLetters.includes(letter);
              const disabled = gameState !== 'playing' || myPlayerIndex !== currentTurn || isGuessed;
              return (
                <button
                  key={letter}
                  onClick={() => handleGuessLetter(letter)}
                  disabled={disabled}
                  aria-label={`Guess letter ${letter}`}
                  className={`min-w-[44px] min-h-[44px] rounded-xl font-sketch text-lg border-2 transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                    isGuessed
                      ? 'bg-ink/10 border-ink/20 text-ink/30 cursor-not-allowed'
                      : 'bg-paper border-ink/40 hover:bg-ink/5 text-ink cursor-pointer'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>

          <SketchButton onClick={handleLeave} style={{ background: '#fff0f0' }}>
            Leave Room
          </SketchButton>
        </div>

        {gameState === 'playing' && (
          <AvatarReactionBar socket={socket} roomId={roomId} gamePrefix="hang" players={players} />
        )}
      </GameLayout>
    );
  }

  return (
    <PreGameHero
      title="Hangman"
      tagline="Guess the secret notebook word letter by letter before the sketch is complete!"
      playersLabel="2–6 + spectators"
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

export default HangmanGame;
