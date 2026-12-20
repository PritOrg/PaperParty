process.env.NODE_ENV = 'test';
const { server } = require('../index');
const client = require('socket.io-client');
const { expect } = require('chai');

describe('Gomoku (5-in-a-Row) Game Logic', function () {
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

  it('should detect 5 in a row horizontally and emit gom_gameOver', (done) => {
    player1.emit('gom_createRoom', { playerName: 'Alice', size: 11 });
    player1.once('gom_roomInfo', (room) => {
      const roomId = room.id;
      player2.emit('gom_joinRoom', { roomId, playerName: 'Bob' });
      player1.once('gom_roomInfo', () => {
        player1.emit('gom_startGame', { roomId });
        player1.once('gom_gameStarted', () => {
          let step = 0;
          player1.on('gom_moveMade', () => {
            step++;
            if (step === 1) player2.emit('gom_makeMove', { roomId, row: 1, col: 0 });
            else if (step === 2) player1.emit('gom_makeMove', { roomId, row: 0, col: 1 });
            else if (step === 3) player2.emit('gom_makeMove', { roomId, row: 1, col: 1 });
            else if (step === 4) player1.emit('gom_makeMove', { roomId, row: 0, col: 2 });
            else if (step === 5) player2.emit('gom_makeMove', { roomId, row: 1, col: 2 });
            else if (step === 6) player1.emit('gom_makeMove', { roomId, row: 0, col: 3 });
            else if (step === 7) player2.emit('gom_makeMove', { roomId, row: 1, col: 3 });
            else if (step === 8) player1.emit('gom_makeMove', { roomId, row: 0, col: 4 });
          });

          player1.once('gom_gameOver', (data) => {
            expect(data.winner).to.equal(player1.id);
            expect(data.winLine).to.have.lengthOf(5);
            done();
          });

          player1.emit('gom_makeMove', { roomId, row: 0, col: 0 });
        });
      });
    });
  });
});
