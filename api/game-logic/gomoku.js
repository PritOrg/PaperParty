const BaseManager = require('./BaseManager');

class GomokuManager extends BaseManager {
  constructor(io) {
    super(io);
    this.gamePrefix = 'gom';
  }

  handleConnection(socket) {
    this.onSocketEvent(socket, `${this.gamePrefix}_createRoom`, (data) => this.createRoom(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_joinRoom`, (data) => this.joinRoom(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_startGame`, (data) => this.startGame(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_makeMove`, (data) => this.makeMove(socket, data));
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

  createEmptyBoard(size) {
    return Array(size)
      .fill(null)
      .map(() => Array(size).fill(null));
  }

  createRoom(socket, data) {
    const { playerName, avatarIcon, color, size } = typeof data === 'string' ? { playerName: data } : data || {};
    const boardSize = size === 15 ? 15 : 11;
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
      board: this.createEmptyBoard(boardSize),
      currentTurn: null,
      winner: null,
      winLine: null,
      lastMove: null,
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

    if (asSpectator || room.players.length >= 2 || room.gameState !== 'waiting') {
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

    room.players.push({
      id: socket.id,
      name: sanitizedName,
      avatarIcon,
      color,
      connected: true,
    });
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

  checkWin(room, row, col) {
    const player = room.board[row][col];
    const size = room.size;
    const directions = [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
    ];

    for (const [dr, dc] of directions) {
      const line = [{ row, col }];

      for (let i = 1; i < 5; i++) {
        const r = row + dr * i;
        const c = col + dc * i;
        if (r >= 0 && r < size && c >= 0 && c < size && room.board[r][c] === player) {
          line.push({ row: r, col: c });
        } else break;
      }

      for (let i = 1; i < 5; i++) {
        const r = row - dr * i;
        const c = col - dc * i;
        if (r >= 0 && r < size && c >= 0 && c < size && room.board[r][c] === player) {
          line.unshift({ row: r, col: c });
        } else break;
      }

      if (line.length >= 5) {
        return line.slice(0, 5);
      }
    }

    return null;
  }

  makeMove(socket, { roomId, row, col }) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.gameState !== 'playing') return;

    const playerIndex = room.players.findIndex((p) => p.id === socket.id);
    if (playerIndex === -1 || playerIndex !== room.currentTurn) return;
    if (!room.players[playerIndex].connected) return;
    if (!Number.isInteger(row) || !Number.isInteger(col)) return;
    if (row < 0 || row >= room.size || col < 0 || col >= room.size) return;
    if (room.board[row][col] !== null) return;

    room.board[row][col] = playerIndex;
    room.lastMove = { row, col };
    room.moveCount += 1;

    const winLine = this.checkWin(room, row, col);
    if (winLine) {
      room.winner = room.players[playerIndex].id;
      room.winLine = winLine;
      room.gameState = 'ended';
      this.io.to(room.id).emit(`${this.gamePrefix}_gameOver`, {
        winner: room.winner,
        winLine,
        board: room.board,
        moveCount: room.moveCount,
      });
      this.sendRoomInfo(room.id);
      return;
    }

    if (room.moveCount >= room.size * room.size) {
      room.gameState = 'ended';
      this.io.to(room.id).emit(`${this.gamePrefix}_gameOver`, {
        winner: null,
        winLine: null,
        board: room.board,
        moveCount: room.moveCount,
      });
      this.sendRoomInfo(room.id);
      return;
    }

    room.currentTurn = room.currentTurn === 0 ? 1 : 0;
    this.io.to(room.id).emit(`${this.gamePrefix}_moveMade`, {
      row,
      col,
      playerIndex,
      board: room.board,
      currentTurn: room.currentTurn,
      lastMove: room.lastMove,
      moveCount: room.moveCount,
    });
    this.sendRoomInfo(room.id);
  }

  restartGame(socket, roomId) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.creator !== socket.id) return;

    room.gameState = 'waiting';
    room.board = this.createEmptyBoard(room.size);
    room.currentTurn = null;
    room.winner = null;
    room.winLine = null;
    room.lastMove = null;
    room.moveCount = 0;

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
    const cleanRoom = {
      ...room,
      turnTimer: undefined,
      forfeitTimer: undefined,
      emptyTimer: undefined,
    };
    this.io.to(roomId).emit(`${this.gamePrefix}_roomInfo`, cleanRoom);
  }
}

module.exports = GomokuManager;
