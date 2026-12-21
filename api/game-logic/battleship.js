const BaseManager = require('./BaseManager');

const GRID_SIZE = 8;
const SHIP_LENGTHS = [4, 3, 3, 2];

class BattleshipManager extends BaseManager {
  constructor(io) {
    super(io);
    this.gamePrefix = 'ship';
  }

  handleConnection(socket) {
    this.onSocketEvent(socket, `${this.gamePrefix}_createRoom`, (data) => this.createRoom(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_joinRoom`, (data) => this.joinRoom(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_startGame`, (data) => this.startGame(socket, data));
    this.onSocketEvent(socket, `${this.gamePrefix}_fire`, (data) => this.fireShot(socket, data));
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

  generateFleet() {
    const grid = Array(GRID_SIZE)
      .fill(null)
      .map(() => Array(GRID_SIZE).fill(null));
    const ships = [];

    for (let sIdx = 0; sIdx < SHIP_LENGTHS.length; sIdx++) {
      const len = SHIP_LENGTHS[sIdx];
      let placed = false;
      for (let attempt = 0; attempt < 200 && !placed; attempt++) {
        const horizontal = Math.random() < 0.5;
        const r = Math.floor(Math.random() * (horizontal ? GRID_SIZE : GRID_SIZE - len + 1));
        const c = Math.floor(Math.random() * (horizontal ? GRID_SIZE - len + 1 : GRID_SIZE));
        let free = true;
        const cells = [];
        for (let k = 0; k < len; k++) {
          const rr = horizontal ? r : r + k;
          const cc = horizontal ? c + k : c;
          if (grid[rr][cc] !== null) {
            free = false;
            break;
          }
          cells.push({ row: rr, col: cc });
        }
        if (free) {
          cells.forEach(({ row, col }) => {
            grid[row][col] = sIdx;
          });
          ships.push({ id: sIdx, length: len, cells, hits: 0 });
          placed = true;
        }
      }
    }
    return { grid, ships };
  }

  createEmptyShots() {
    return Array(GRID_SIZE)
      .fill(null)
      .map(() => Array(GRID_SIZE).fill(null));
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
      size: GRID_SIZE,
      fleets: {},
      shots: {},
      hitsCount: { 0: 0, 1: 0 },
      currentTurn: null,
      winner: null,
      lastShot: null,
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

    room.fleets = {
      0: this.generateFleet(),
      1: this.generateFleet(),
    };
    room.shots = {
      0: this.createEmptyShots(),
      1: this.createEmptyShots(),
    };
    room.hitsCount = { 0: 0, 1: 0 };
    room.winner = null;
    room.lastShot = null;
    room.gameState = 'playing';
    room.currentTurn = 0;

    this.io.to(sanitizedRoomId).emit(`${this.gamePrefix}_gameStarted`, { firstTurn: room.players[0].id });
    this.sendRoomInfo(sanitizedRoomId);
  }

  fireShot(socket, { roomId, row, col }) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.gameState !== 'playing') return;

    const playerIndex = room.players.findIndex((p) => p.id === socket.id);
    if (playerIndex === -1 || playerIndex !== room.currentTurn) return;
    if (!room.players[playerIndex].connected) return;
    if (!Number.isInteger(row) || !Number.isInteger(col)) return;
    if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return;

    const targetIndex = playerIndex === 0 ? 1 : 0;
    const shotsBoard = room.shots[playerIndex];
    if (shotsBoard[row][col] !== null) return;

    const targetFleet = room.fleets[targetIndex];
    const shipIdx = targetFleet.grid[row][col];
    const isHit = shipIdx !== null;
    let sunk = false;

    shotsBoard[row][col] = isHit ? 'hit' : 'miss';
    room.lastShot = { row, col, by: playerIndex, hit: isHit };

    if (isHit) {
      room.hitsCount[playerIndex] += 1;
      const ship = targetFleet.ships[shipIdx];
      ship.hits += 1;
      if (ship.hits >= ship.length) {
        sunk = true;
      }
    }

    const totalShipCells = SHIP_LENGTHS.reduce((acc, l) => acc + l, 0);
    if (room.hitsCount[playerIndex] >= totalShipCells) {
      room.winner = room.players[playerIndex].id;
      room.gameState = 'ended';
      this.io.to(room.id).emit(`${this.gamePrefix}_gameOver`, {
        winner: room.winner,
        hitsCount: { ...room.hitsCount },
      });
      this.sendRoomInfo(room.id);
      return;
    }

    if (!isHit) {
      room.currentTurn = targetIndex;
    }

    this.io.to(room.id).emit(`${this.gamePrefix}_shotFired`, {
      row,
      col,
      by: playerIndex,
      hit: isHit,
      sunk,
      currentTurn: room.currentTurn,
    });
    this.sendRoomInfo(room.id);
  }

  restartGame(socket, roomId) {
    const sanitizedRoomId = this.sanitizeRoomId(roomId);
    const room = this.rooms.get(sanitizedRoomId);
    if (!room || room.creator !== socket.id) return;

    room.gameState = 'waiting';
    room.fleets = {};
    room.shots = {};
    room.hitsCount = { 0: 0, 1: 0 };
    room.currentTurn = null;
    room.winner = null;
    room.lastShot = null;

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

    const baseInfo = {
      id: room.id,
      creator: room.creator,
      players: room.players,
      spectators: room.spectators,
      gameState: room.gameState,
      size: room.size,
      hitsCount: room.hitsCount,
      currentTurn: room.currentTurn,
      winner: room.winner,
      lastShot: room.lastShot,
    };

    // Send per-player views so opponent's un-hit ship positions remain hidden
    room.players.forEach((p, idx) => {
      if (!p.connected) return;
      const oppIdx = idx === 0 ? 1 : 0;
      this.io.to(p.id).emit(`${this.gamePrefix}_roomInfo`, {
        ...baseInfo,
        myGrid: room.fleets[idx]?.grid || [],
        myIncomingShots: room.shots[oppIdx] || [],
        myShots: room.shots[idx] || [],
      });
    });

    room.spectators.forEach((s) => {
      if (!s.connected) return;
      this.io.to(s.id).emit(`${this.gamePrefix}_roomInfo`, {
        ...baseInfo,
        myGrid: [],
        myIncomingShots: room.shots[1] || [],
        myShots: room.shots[0] || [],
      });
    });
  }
}

module.exports = BattleshipManager;
