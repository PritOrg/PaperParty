const BaseManager = require('./BaseManager');

const CARD_SYMBOLS = [
  'star',
  'heart',
  'sun',
  'moon',
  'cloud',
  'bolt',
  'leaf',
  'flame',
  'crown',
  'gem',
  'anchor',
  'bell',
  'feather',
  'key',
  'compass',
  'music',
  'gift',
  'smile',
];

class MemoryManager extends BaseManager {
  constructor(io) {
    super(io);
    this.gamePrefix = 'mem';
  }

  handleConnection(socket) {
    this.onSocketEvent(socket, `${this.gamePrefix}_createRoom`, (data) => this.createRoom(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_joinRoom`, (data) => this.joinRoom(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_startGame`, (data) => this.startGame(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_flipCard`, (data) => this.flipCard(socket, data));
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

  createDeck(size) {
    const pairCount = (size * size) / 2;
    const symbols = CARD_SYMBOLS.slice(0, pairCount);
    const deck = [];
    symbols.forEach((symbol) => {
      deck.push({ symbol, matched: false, matchedBy: null });
      deck.push({ symbol, matched: false, matchedBy: null });
    });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck.map((card, index) => ({ ...card, index }));
  }

  createRoom(socket, data) {
    const { playerName, avatarIcon, color, size } = typeof data === 'string' ? { playerName: data } : data || {};
    const boardSize = size === 6 ? 6 : 4;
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
      settings: { size: boardSize },
      size: boardSize,
      cards: this.createDeck(boardSize),
      flippedIndices: [],
      scores: { 0: 0 },
      currentTurn: null,
      moveCount: 0,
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

    if (asSpectator || room.players.length >= 4 || room.gameState !== 'waiting') {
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

  startGame(socket, { roomId }) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.creator !== socket.id) return;
    if (room.players.length < 2) return;

    room.gameState = 'playing';
    room.currentTurn = 0;
    this.io.to(sanitizedRoomId).emit(`${this.gamePrefix}_gameStarted`, { firstTurn: room.players[0].id });
    this.sendRoomInfo(sanitizedRoomId);
  }

  getNextTurn(room) {
    let next = (room.currentTurn + 1) % room.players.length;
    let attempts = 0;
    while (!room.players[next]?.connected && attempts < room.players.length) {
      next = (next + 1) % room.players.length;
      attempts++;
    }
    return next;
  }

  flipCard(socket, { roomId, index }) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.gameState !== 'playing') return;

    const playerIndex = room.players.findIndex((p) => p.id === socket.id);
    if (playerIndex === -1 || playerIndex !== room.currentTurn) return;
    if (!room.players[playerIndex].connected) return;
    if (room.flippedIndices.length >= 2) return;
    if (!Number.isInteger(index) || index < 0 || index >= room.cards.length) return;

    const card = room.cards[index];
    if (!card || card.matched || room.flippedIndices.includes(index)) return;

    room.flippedIndices.push(index);
    room.moveCount += 1;

    if (room.flippedIndices.length === 1) {
      this.sendRoomInfo(room.id);
      return;
    }

    const [firstIdx, secondIdx] = room.flippedIndices;
    const isMatch = room.cards[firstIdx].symbol === room.cards[secondIdx].symbol;

    if (isMatch) {
      room.cards[firstIdx].matched = true;
      room.cards[firstIdx].matchedBy = playerIndex;
      room.cards[secondIdx].matched = true;
      room.cards[secondIdx].matchedBy = playerIndex;
      room.scores[playerIndex] = (room.scores[playerIndex] || 0) + 1;
      room.flippedIndices = [];

      this.io.to(room.id).emit(`${this.gamePrefix}_pairMatched`, {
        indices: [firstIdx, secondIdx],
        playerIndex,
        symbol: room.cards[firstIdx].symbol,
        scores: { ...room.scores },
      });

      if (room.cards.every((c) => c.matched)) {
        room.gameState = 'ended';
        let maxScore = -1;
        let winners = [];
        room.players.forEach((p, idx) => {
          const s = room.scores[idx] || 0;
          if (s > maxScore) {
            maxScore = s;
            winners = [p.id];
          } else if (s === maxScore) {
            winners.push(p.id);
          }
        });
        const winner = winners.length === 1 ? winners[0] : null;
        this.io.to(room.id).emit(`${this.gamePrefix}_gameOver`, {
          winner,
          scores: { ...room.scores },
        });
      }
      this.sendRoomInfo(room.id);
      return;
    }

    // Mismatch: reveal both cards briefly, then flip back and advance turn
    this.sendRoomInfo(room.id);
    this.clearTimer(`flip_${sanitizedRoomId}`);
    const timer = setTimeout(() => {
      const currentRoom = this.rooms.get(sanitizedRoomId);
      if (!currentRoom || currentRoom.gameState !== 'playing') return;
      currentRoom.flippedIndices = [];
      currentRoom.currentTurn = this.getNextTurn(currentRoom);
      this.io.to(sanitizedRoomId).emit(`${this.gamePrefix}_flipReset`, {
        currentTurn: currentRoom.currentTurn,
      });
      this.sendRoomInfo(sanitizedRoomId);
    }, 900);
    this.timers.set(`flip_${sanitizedRoomId}`, timer);
  }

  restartGame(socket, roomId) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.creator !== socket.id) return;

    this.clearTimer(`flip_${sanitizedRoomId}`);
    room.gameState = 'waiting';
    room.cards = this.createDeck(room.size);
    room.flippedIndices = [];
    room.currentTurn = null;
    room.moveCount = 0;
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
          this.clearTimer(`flip_${sanitizedRoomId}`);
          this.registerEmptyTimer(sanitizedRoomId, () => {
            this.rooms.delete(sanitizedRoomId);
          });
        } else if (activeCount === 1) {
          this.clearTimer(`flip_${sanitizedRoomId}`);
          room.gameState = 'paused';
          this.io.to(room.id).emit(`${this.gamePrefix}_gamePaused`, { reason: 'Opponent disconnected' });
        }
      } else {
        room.players.splice(playerIndex, 1);
        if (room.players.length === 0) {
          this.clearTimer(`flip_${sanitizedRoomId}`);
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
            this.clearTimer(`flip_${roomId}`);
            this.registerEmptyTimer(roomId, () => {
              this.rooms.delete(roomId);
            });
          } else if (activeCount === 1) {
            this.clearTimer(`flip_${roomId}`);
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
    // Mask unflipped, unmatched card symbols so clients cannot inspect hidden cards
    const maskedCards = room.cards.map((card, idx) => ({
      index: idx,
      matched: card.matched,
      matchedBy: card.matchedBy,
      symbol: card.matched || room.flippedIndices.includes(idx) ? card.symbol : null,
    }));
    const cleanRoom = {
      ...room,
      cards: maskedCards,
      turnTimer: undefined,
      forfeitTimer: undefined,
      emptyTimer: undefined,
    };
    this.io.to(roomId).emit(`${this.gamePrefix}_roomInfo`, cleanRoom);
  }
}

module.exports = MemoryManager;
