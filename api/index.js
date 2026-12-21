const fs = require('fs');
const http = require('http');
const path = require('path');
const express = require('express');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger');
const BingoManager = require('./game-logic/bingo');
const TicTacToeManager = require('./game-logic/tictactoe');
const UTTTManager = require('./game-logic/uttt');
const DabManager = require('./game-logic/dab');
const SOSManager = require('./game-logic/sos');
const Connect4Manager = require('./game-logic/connect4');
const MemoryManager = require('./game-logic/memory');
const GomokuManager = require('./game-logic/gomoku');
const HangmanManager = require('./game-logic/hangman');
const BattleshipManager = require('./game-logic/battleship');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : ['http://localhost:5173', 'http://localhost:4000'];

if (process.env.RENDER_EXTERNAL_URL && !allowedOrigins.includes(process.env.RENDER_EXTERNAL_URL)) {
  allowedOrigins.push(process.env.RENDER_EXTERNAL_URL);
}

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
};

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors(corsOptions));
app.use(express.json());

const rateLimitWindowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000;
const rateLimitMax = Number(process.env.RATE_LIMIT_MAX) || 100;

const limiter = rateLimit({
  windowMs: rateLimitWindowMs,
  max: rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health' || req.path === '/health/ready',
  message: { status: 429, error: 'Too many requests, please try again later.' },
});
app.use(limiter);

app.use((req, res, next) => {
  logger.debug('HTTP', `${req.method} ${req.path}`);
  next();
});

const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
  allowUpgrades: true,
  perMessageDeflate: false,
  httpCompression: false,
  pingInterval: 25000,
  pingTimeout: 20000,
  maxHttpBufferSize: 1e5,
  connectTimeout: 15000,
});

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || '0.0.0.0';

const bingoManager = new BingoManager(io);
const tictactoeManager = new TicTacToeManager(io);
const utttManager = new UTTTManager(io);
const dabManager = new DabManager(io);
const sosManager = new SOSManager(io);
const connect4Manager = new Connect4Manager(io);
const memoryManager = new MemoryManager(io);
const gomokuManager = new GomokuManager(io);
const hangmanManager = new HangmanManager(io);
const battleshipManager = new BattleshipManager(io);

const VALID_GAME_PREFIXES = new Set(['bingo', 'ttt', 'uttt', 'dab', 'sos', 'c4', 'mem', 'gom', 'hang', 'ship']);
const reactionTimestamps = new Map();

io.on('connection', (socket) => {
  socket.setMaxListeners(20);
  logger.info('SERVER', `User connected: ${socket.id}`, { ip: socket.handshake.address });

  bingoManager.handleConnection(socket);
  tictactoeManager.handleConnection(socket);
  utttManager.handleConnection(socket);
  dabManager.handleConnection(socket);
  sosManager.handleConnection(socket);
  connect4Manager.handleConnection(socket);
  memoryManager.handleConnection(socket);
  gomokuManager.handleConnection(socket);
  hangmanManager.handleConnection(socket);
  battleshipManager.handleConnection(socket);

  socket.on('game_reaction', (payload) => {
    if (!payload || typeof payload !== 'object') return;
    const { roomId, reaction, gamePrefix } = payload;
    if (typeof roomId !== 'string' || !roomId.trim()) return;
    if (typeof gamePrefix !== 'string' || !VALID_GAME_PREFIXES.has(gamePrefix)) return;
    if (typeof reaction !== 'string' || reaction.length === 0 || reaction.length > 16) return;

    const now = Date.now();
    const last = reactionTimestamps.get(socket.id) || 0;
    if (now - last < 250) return;
    reactionTimestamps.set(socket.id, now);

    socket.to(roomId.toUpperCase()).emit(`${gamePrefix}_reaction`, {
      playerId: socket.id,
      reaction,
      timestamp: now,
    });
  });

  socket.on('report_player', (payload) => {
    if (!payload || typeof payload !== 'object') return;
    const { roomId, gamePrefix, reason, details } = payload;
    if (typeof reason !== 'string' || !reason.trim()) return;
    const safeRoom = typeof roomId === 'string' ? roomId.trim().slice(0, 12) : 'unknown';
    const safePrefix = typeof gamePrefix === 'string' && VALID_GAME_PREFIXES.has(gamePrefix) ? gamePrefix : 'unknown';
    const safeReason = reason.trim().slice(0, 80);
    const safeDetails = typeof details === 'string' ? details.trim().slice(0, 300) : '';
    logger.warn('MODERATION', `Player report from ${socket.id}`, {
      roomId: safeRoom,
      gamePrefix: safePrefix,
      reason: safeReason,
      details: safeDetails,
    });
  });

  socket.on('disconnect', (reason) => {
    reactionTimestamps.delete(socket.id);
    logger.warn('SERVER', `User disconnected: ${socket.id}`, { reason });
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.get('/health/ready', (req, res) => {
  res.json({ status: 'ok', ready: true });
});

app.get('/stats', (req, res) => {
  res.json({
    bingo: { rooms: bingoManager.rooms.size },
    tictactoe: { rooms: tictactoeManager.rooms.size },
    uttt: { rooms: utttManager.rooms.size },
    dab: { rooms: dabManager.rooms.size },
    sos: { rooms: sosManager.rooms.size },
    connect4: { rooms: connect4Manager.rooms.size },
    memory: { rooms: memoryManager.rooms.size },
    gomoku: { rooms: gomokuManager.rooms.size },
    hangman: { rooms: hangmanManager.rooms.size },
    battleship: { rooms: battleshipManager.rooms.size },
    connections: io.engine.clientsCount,
  });
});

const allManagers = [
  bingoManager,
  tictactoeManager,
  utttManager,
  dabManager,
  sosManager,
  connect4Manager,
  memoryManager,
  gomokuManager,
  hangmanManager,
  battleshipManager,
];

function cleanupStaleRooms() {
  let cleaned = 0;
  for (const manager of allManagers) {
    for (const [id, room] of manager.rooms) {
      const allGone = room.players.every((p) => !p.connected);
      if (allGone) {
        manager.clearAllTimersForRoom(id);
        manager.rooms.delete(id);
        cleaned++;
      }
    }
  }
  return cleaned;
}

if (process.env.NODE_ENV !== 'test') {
  const sweepTimer = setInterval(() => {
    const cleaned = cleanupStaleRooms();
    if (cleaned > 0) {
      logger.info('CLEANUP', `Swept ${cleaned} stale room(s)`);
    }
  }, 5 * 60 * 1000);
  sweepTimer.unref();
}

app.post('/cleanup', (req, res) => {
  const cleaned = cleanupStaleRooms();
  res.json({ cleaned });
});

const staticDir = fs.existsSync(path.join(__dirname, 'public', 'index.html'))
  ? path.join(__dirname, 'public')
  : null;

if (staticDir) {
  app.use(
    '/assets',
    express.static(path.join(staticDir, 'assets'), {
      maxAge: '7d',
      immutable: true,
    }),
  );
  app.use(express.static(staticDir, { maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/socket.io') ||
      req.path === '/health' ||
      req.path === '/health/ready' ||
      req.path === '/stats'
    ) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(path.join(staticDir, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  logger.error('SERVER', `Unhandled HTTP error on ${req.method} ${req.originalUrl}`, {
    message: err?.message || String(err),
    stack: err?.stack,
  });

  if (res.headersSent) {
    next(err);
    return;
  }

  res.status(err.status || err.statusCode || 500).json({
    status: 'error',
    message: 'Internal server error',
  });
});

let isShuttingDown = false;

function shutdown(reason = 'shutdown', exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.warn('SERVER', `Shutting down gracefully... (${reason})`);

  for (const manager of [
    bingoManager,
    tictactoeManager,
    utttManager,
    dabManager,
    sosManager,
    connect4Manager,
    memoryManager,
    gomokuManager,
    hangmanManager,
    battleshipManager,
  ]) {
    for (const [id] of manager.rooms) {
      io.to(id).emit('server_shutdown', { message: 'Server is shutting down' });
    }
    manager.timers.forEach((timerId) => {
      clearTimeout(timerId);
    });
    manager.timers.clear();
  }

  server.close(() => {
    if (process.env.NODE_ENV !== 'test') {
      process.exit(exitCode);
    }
  });
}

function handleFatalError(type, error) {
  logger.error('SERVER', type, {
    message: error?.message || String(error),
    stack: error?.stack,
  });

  if (process.env.NODE_ENV !== 'test') {
    shutdown(type, 1);
  }
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.on('uncaughtException', (error) => handleFatalError('Uncaught exception', error));
process.on('unhandledRejection', (reason) => {
  const error = reason instanceof Error ? reason : new Error(String(reason));
  handleFatalError('Unhandled promise rejection', error);
});
server.on('error', (error) => handleFatalError('Server error', error));

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, HOST, () => {
    logger.success('SERVER', `Unified Optimized Server running on port ${PORT}`);
  });
}

module.exports = {
  server,
  io,
  bingoManager,
  tictactoeManager,
  utttManager,
  dabManager,
  sosManager,
  connect4Manager,
  memoryManager,
  gomokuManager,
  hangmanManager,
  battleshipManager,
  shutdown,
};
