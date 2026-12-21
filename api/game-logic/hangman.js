const BaseManager = require('./BaseManager');

const WORD_BANK = [
  { word: 'NOTEBOOK', hint: 'Where you doodle games' },
  { word: 'ELEPHANT', hint: 'Gentle giant with a trunk' },
  { word: 'PYRAMID', hint: 'Ancient desert monument' },
  { word: 'COMPASS', hint: 'Points north' },
  { word: 'LANTERN', hint: 'Portable light' },
  { word: 'VOLCANO', hint: 'Erupts with lava' },
  { word: 'PENGUIN', hint: 'Tuxedo bird that swims' },
  { word: 'GALAXY', hint: 'Billions of stars' },
  { word: 'TREASURE', hint: 'Hidden chest of gold' },
  { word: 'RAINBOW', hint: 'Appears after a storm' },
  { word: 'PUZZLE', hint: 'Pieces that fit together' },
  { word: 'ANCHOR', hint: 'Keeps a ship in place' },
];

const MAX_WRONG = 6;

class HangmanManager extends BaseManager {
  constructor(io) {
    super(io);
    this.gamePrefix = 'hang';
  }

  handleConnection(socket) {
    this.onSocketEvent(socket, `${this.gamePrefix}_createRoom`, (data) => this.createRoom(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_joinRoom`, (data) => this.joinRoom(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_startGame`, (data) => this.startGame(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_guessLetter`, (data) => this.guessLetter(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_restartGame`, (roomId) => this.restartGame(socket, roomId));
    this.onSocketEvent(socket, `${this.gamePrefix}_leaveRoom`, (roomId) => this.leaveRoom(socket, roomId));
    this.onSocketEvent(socket, `${this.gamePrefix}_reconnect`, (data) => this.reconnect(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_requestRoomInfo`, (roomId) => {
      const sanitized = this.sanitizeRoomId(roomId);
      if (sanitized) this.sendRoomInfo(sanitized);
    });
    this.onSocketEvent(socket, 'server_shutdown', () => {
      const rooms = this.socketRooms.get(socket.id);
      if (rooms) {
        for (const roomId of rooms) {
          this.clearAllTimersForRoom(roomId);
        }
      }
    });
    this.onSocketEvent(socket, 'disconnect', () => this.handleDisconnect(socket));
  }

  sanitizeSecretWord(raw) {
    if (typeof raw !== 'string') return null;
    const cleaned = raw
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, '');
    if (cleaned.length < 3 || cleaned.length > 16) return null;
    return cleaned;
  }

  createRoom(socket, data) {
    const { playerName, avatarIcon, color } = typeof data === 'string' ? { playerName: data } : data || {};
    const roomId = this.generateRoomId();
    socket.join(roomId);

    const room = {
      id: roomId,
      creator: socket.id,
      players: [
        {
          id: socket.id,
          name: this.sanitizePlayerName(playerName),
          avatarIcon,
          color,
          connected: true,
        },
      ],
      spectators: [],
      gameState: 'waiting',
      settings: {},
      secretWord: null,
      hint: '',
      guessedLetters: [],
      wrongCount: 0,
      maxWrong: MAX_WRONG,
      scores: { 0: 0 },
      currentTurn: 1,
      winner: null,
      solved: false,
    };

    this.rooms.set(roomId, room);
    this._trackSocket(socket.id, roomId);
    this.sendRoomInfo(roomId);
  }

  joinRoom(socket, data) {
    const { roomId, playerName, avatarIcon, color, asSpectator } =
      typeof data === 'string' ? { roomId: data, playerName: 'Player' } : data || {};
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    if (!sanitizedRoomId) {
      socket.emit(`${this.gamePrefix}_alert`, { icon: 'error', title: 'Error', text: 'Invalid room ID' });
      return;
    }

    const room = this.rooms.get(sanitizedRoomId);
    if (!room) {
      socket.emit(`${this.gamePrefix}_alert`, { icon: 'error', title: 'Error', text: 'Room not found' });
      return;
    }

    socket.join(room.id);
    const sanitizedName = this.sanitizePlayerName(playerName);

    if (asSpectator || room.players.length >= 6 || room.gameState !== 'waiting') {
      room.spectators.push({
        id: socket.id,
        name: sanitizedName,
        avatarIcon,
        color,
        connected: true,
      });
      this._trackSocket(socket.id, room.id);
      this.sendRoomInfo(room.id);
      return;
    }

    const playerIndex = room.players.length;
    room.players.push({
      id: socket.id,
      name: sanitizedName,
      avatarIcon,
      color,
      connected: true,
    });
    room.scores[playerIndex] = 0;
    this._trackSocket(socket.id, room.id);
    this.sendRoomInfo(room.id);
  }

  startGame(socket, { roomId, secretWord, hint } = {}) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.creator !== socket.id) return;
    if (room.players.length < 2) return;

    const customWord = this.sanitizeSecretWord(secretWord);
    room.isCustomWord = Boolean(customWord);
    if (customWord) {
      room.secretWord = customWord;
      room.hint = typeof hint === 'string' ? hint.trim().slice(0, 60) : '';
    } else {
      const pick = WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
      room.secretWord = pick.word;
      room.hint = pick.hint;
    }

    room.guessedLetters = [];
    room.wrongCount = 0;
    room.solved = false;
    room.winner = null;
    room.gameState = 'playing';
    // Custom word: host (0) is wordmaster so guesser (1) starts. Random word: all players take turns starting at 0.
    room.currentTurn = room.isCustomWord ? 1 : 0;

    this.io.to(sanitizedRoomId).emit(`${this.gamePrefix}_gameStarted`, {
      wordLength: room.secretWord.length,
      hint: room.hint,
    });
    this.sendRoomInfo(sanitizedRoomId);
  }

  getNextGuesserTurn(room) {
    if (!room.isCustomWord) {
      let next = (room.currentTurn + 1) % room.players.length;
      let attempts = 0;
      while (!room.players[next]?.connected && attempts < room.players.length) {
        next = (next + 1) % room.players.length;
        attempts++;
      }
      return next;
    }
    if (room.players.length <= 2) return 1;
    let next = (room.currentTurn + 1) % room.players.length;
    let attempts = 0;
    while ((next === 0 || !room.players[next]?.connected) && attempts < room.players.length) {
      next = (next + 1) % room.players.length;
      attempts++;
    }
    return next === 0 ? 1 : next;
  }

  guessLetter(socket, { roomId, letter }) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.gameState !== 'playing' || !room.secretWord) return;

    const playerIndex = room.players.findIndex((p) => p.id === socket.id);
    if (playerIndex === -1 || playerIndex !== room.currentTurn) return;
    if (!room.players[playerIndex].connected) return;

    if (typeof letter !== 'string') return;
    const upper = letter.trim().toUpperCase();
    if (!/^[A-Z]$/.test(upper)) return;
    if (room.guessedLetters.includes(upper)) return;

    room.guessedLetters.push(upper);
    const isHit = room.secretWord.includes(upper);

    if (isHit) {
      room.scores[playerIndex] = (room.scores[playerIndex] || 0) + 1;
      const allRevealed = room.secretWord.split('').every((ch) => room.guessedLetters.includes(ch));
      if (allRevealed) {
        room.scores[playerIndex] += 3;
        room.solved = true;
        room.winner = room.players[playerIndex].id;
        room.gameState = 'ended';
        this.io.to(room.id).emit(`${this.gamePrefix}_gameOver`, {
          solved: true,
          winner: room.winner,
          secretWord: room.secretWord,
          scores: { ...room.scores },
        });
        this.sendRoomInfo(room.id);
        return;
      }
    } else {
      room.wrongCount += 1;
      if (room.wrongCount >= room.maxWrong) {
        room.solved = false;
        room.winner = room.players[0].id;
        room.gameState = 'ended';
        this.io.to(room.id).emit(`${this.gamePrefix}_gameOver`, {
          solved: false,
          winner: room.winner,
          secretWord: room.secretWord,
          scores: { ...room.scores },
        });
        this.sendRoomInfo(room.id);
        return;
      }
      room.currentTurn = this.getNextGuesserTurn(room);
    }

    this.io.to(room.id).emit(`${this.gamePrefix}_letterGuessed`, {
      letter: upper,
      hit: isHit,
      playerIndex,
      wrongCount: room.wrongCount,
      currentTurn: room.currentTurn,
    });
    this.sendRoomInfo(room.id);
  }

  restartGame(socket, roomId) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.creator !== socket.id) return;

    room.gameState = 'waiting';
    room.secretWord = null;
    room.hint = '';
    room.guessedLetters = [];
    room.wrongCount = 0;
    room.solved = false;
    room.winner = null;
    room.currentTurn = 1;
    room.players.forEach((_, idx) => {
      room.scores[idx] = 0;
    });

    this.io.to(room.id).emit(`${this.gamePrefix}_gameRestarted`);
    this.sendRoomInfo(sanitizedRoomId);
  }

  leaveRoom(socket, roomId) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room) return;

    const playerIndex = room.players.findIndex((p) => p.id === socket.id);
    if (playerIndex !== -1) {
      if (room.gameState === 'playing') {
        room.players[playerIndex].connected = false;
        const activeCount = room.players.filter((p) => p.connected).length;
        if (activeCount === 0) {
          this.registerEmptyTimer(sanitizedRoomId, () => {
            this.rooms.delete(sanitizedRoomId);
          });
        } else if (activeCount === 1) {
          room.gameState = 'paused';
          this.io.to(room.id).emit(`${this.gamePrefix}_gamePaused`, { reason: 'Opponent disconnected' });
        }
      } else {
        room.players.splice(playerIndex, 1);
        if (room.players.length === 0) {
          this.rooms.delete(sanitizedRoomId);
          this._untrackSocket(socket.id, room.id);
          return;
        }
        if (room.creator === socket.id) {
          room.creator = room.players[0].id;
        }
      }
    }

    const spectatorIndex = room.spectators.findIndex((s) => s.id === socket.id);
    if (spectatorIndex !== -1) {
      room.spectators.splice(spectatorIndex, 1);
    }

    this._untrackSocket(socket.id, room.id);
    this.io.to(room.id).emit(`${this.gamePrefix}_playerLeft`, { playerId: socket.id });
    this.sendRoomInfo(room.id);
  }

  reconnect(socket, { roomId, playerId }) {
    const validation = this.validateReconnectPayload({ roomId, playerId }, socket);
    if (!validation) return false;

    const sanitizedRoomId = validation.roomId;
    const room = this.rooms.get(sanitizedRoomId);

    if (!room) {
      socket.emit(`${this.gamePrefix}_reconnectFailed`, { reason: 'room_not_found', roomId: sanitizedRoomId });
      return false;
    }

    const player = room.players.find((p) => p.id === validation.playerId);
    if (player) {
      socket.join(room.id);
      if (room.creator === validation.playerId) room.creator = socket.id;
      player.id = socket.id;
      player.connected = true;
      this._trackSocket(socket.id, room.id);
      this.clearTimer(`empty_${sanitizedRoomId}`);

      if (room.gameState === 'paused') {
        const activeCount = room.players.filter((p) => p.connected).length;
        if (activeCount >= 2) {
          room.gameState = 'playing';
          this.io.to(room.id).emit(`${this.gamePrefix}_alert`, {
            icon: 'success',
            title: 'Player Reconnected',
            text: 'Game resumed!',
          });
        }
      }
    } else {
      const spectator = room.spectators.find((s) => s.id === validation.playerId);
      if (!spectator) {
        socket.emit(`${this.gamePrefix}_reconnectFailed`, { reason: 'player_not_found', roomId: sanitizedRoomId });
        return false;
      }
      socket.join(room.id);
      spectator.id = socket.id;
      spectator.connected = true;
      this._trackSocket(socket.id, room.id);
    }

    this.sendRoomInfo(room.id);
    return true;
  }

  handleDisconnect(socket) {
    const roomIds = this.socketRooms.get(socket.id);
    if (!roomIds) return;

    for (const roomId of [...roomIds]) {
      const room = this.rooms.get(roomId);
      if (!room) continue;

      const playerIndex = room.players.findIndex((p) => p.id === socket.id);
      if (playerIndex !== -1) {
        room.players[playerIndex].connected = false;
        if (room.gameState === 'playing') {
          const activeCount = room.players.filter((p) => p.connected).length;
          if (activeCount === 0) {
            this.registerEmptyTimer(roomId, () => {
              this.rooms.delete(roomId);
            });
          } else if (activeCount === 1) {
            room.gameState = 'paused';
            this.io.to(room.id).emit(`${this.gamePrefix}_gamePaused`, { reason: 'Opponent disconnected' });
          }
          this.io.to(room.id).emit(`${this.gamePrefix}_playerLeft`, { playerId: socket.id });
          this.sendRoomInfo(room.id);
        } else {
          const activeCount = room.players.filter((p) => p.connected).length;
          if (activeCount === 0) {
            this.registerEmptyTimer(roomId, () => {
              this.rooms.delete(roomId);
            });
          }
        }
      }

      const spectatorIndex = room.spectators.findIndex((s) => s.id === socket.id);
      if (spectatorIndex !== -1) {
        room.spectators[spectatorIndex].connected = false;
      }
    }

    this.socketRooms.delete(socket.id);
  }

  sendRoomInfo(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    // Mask unguessed letters in secretWord until game ends
    const maskedWord = room.secretWord
      ? room.secretWord
          .split('')
          .map((ch) => (room.gameState === 'ended' || room.guessedLetters.includes(ch) ? ch : null))
      : [];

    const cleanRoom = {
      ...room,
      secretWord: room.gameState === 'ended' ? room.secretWord : undefined,
      maskedWord,
      turnTimer: undefined,
      forfeitTimer: undefined,
      emptyTimer: undefined,
    };
    this.io.to(roomId).emit(`${this.gamePrefix}_roomInfo`, cleanRoom);
  }
}

module.exports = HangmanManager;
