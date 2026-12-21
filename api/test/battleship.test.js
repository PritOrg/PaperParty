process.env.NODE_ENV = 'test';
const { server, battleshipManager } = require('../index');
const client = require('socket.io-client');
const { expect } = require('chai');

describe('Battleship Game Logic', function () {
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

  it('should generate fleets and register hit/miss without leaking opponent fleet', (done) => {
    player1.emit('ship_createRoom', { playerName: 'Captain1' });
    player1.once('ship_roomInfo', (room) => {
      const roomId = room.id;
      player2.emit('ship_joinRoom', { roomId, playerName: 'Captain2' });
      player1.once('ship_roomInfo', () => {
        player1.emit('ship_startGame', { roomId });
        player1.once('ship_roomInfo', (started) => {
          expect(started.gameState).to.equal('playing');
          expect(started.myGrid).to.have.lengthOf(8);
          expect(started.fleets).to.be.undefined;

          const serverRoom = battleshipManager.rooms.get(roomId);
          const targetCell = serverRoom.fleets[1].ships[0].cells[0];
          player1.emit('ship_fire', { roomId, row: targetCell.row, col: targetCell.col });
          player1.once('ship_shotFired', (shot) => {
            expect(shot.hit).to.be.true;
            expect(shot.by).to.equal(0);
            expect(shot.currentTurn).to.equal(0);
            done();
          });
        });
      });
    });
  });
});
