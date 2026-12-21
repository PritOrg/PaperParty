process.env.NODE_ENV = 'test';
const { server, memoryManager } = require('../index');
const client = require('socket.io-client');
const { expect } = require('chai');

describe('Memory Match Game Logic', function () {
  let player1, player2;
  const port = 4001;

  before((done) => {
    server.listen(port, () => done());
  });

  after((done) => {
    server.close(() => done());
  });

  beforeEach((done) => {
    player1 = client(`http://localhost:${port}`);
    player2 = client(`http://localhost:${port}`);
    let connected = 0;
    const onConnect = () => {
      connected++;
      if (connected === 2) done();
    };
    player1.on('connect', onConnect);
    player2.on('connect', onConnect);
  });

  afterEach((done) => {
    if (player1.connected) player1.disconnect();
    if (player2.connected) player2.disconnect();
    setTimeout(done, 100);
  });

  it('should create a room, mask hidden cards, and start with 2 players', (done) => {
    player1.emit('mem_createRoom', { playerName: 'Alice', size: 4 });
    player1.once('mem_roomInfo', (room) => {
      expect(room.cards).to.have.lengthOf(16);
      expect(room.cards.every((c) => c.symbol === null)).to.be.true;

      player2.emit('mem_joinRoom', { roomId: room.id, playerName: 'Bob' });
      player1.once('mem_roomInfo', (updated) => {
        expect(updated.players).to.have.lengthOf(2);
        player1.emit('mem_startGame', { roomId: room.id });
        player1.once('mem_gameStarted', () => {
          done();
        });
      });
    });
  });

  it('should score a pair and grant an extra turn on match', (done) => {
    player1.emit('mem_createRoom', { playerName: 'Alice', size: 4 });
    player1.once('mem_roomInfo', (room) => {
      const roomId = room.id;
      player2.emit('mem_joinRoom', { roomId, playerName: 'Bob' });
      player1.once('mem_roomInfo', () => {
        player1.emit('mem_startGame', { roomId });
        player1.once('mem_gameStarted', () => {
          const serverRoom = memoryManager.rooms.get(roomId);
          const targetSymbol = serverRoom.cards[0].symbol;
          const matchIdx = serverRoom.cards.findIndex((c, idx) => idx !== 0 && c.symbol === targetSymbol);

          player1.emit('mem_flipCard', { roomId, index: 0 });
          player1.once('mem_roomInfo', () => {
            player1.emit('mem_flipCard', { roomId, index: matchIdx });
          });
          player1.once('mem_pairMatched', (data) => {
            expect(data.playerIndex).to.equal(0);
            expect(data.scores[0]).to.equal(1);
            expect(serverRoom.currentTurn).to.equal(0);
            done();
          });
        });
      });
    });
  });
});
