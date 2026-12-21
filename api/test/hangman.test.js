process.env.NODE_ENV = 'test';
const { server } = require('../index');
const client = require('socket.io-client');
const { expect } = require('chai');

describe('Hangman Game Logic', function () {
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

  it('should mask secret word during play and reveal letters on correct guess', (done) => {
    player1.emit('hang_createRoom', { playerName: 'Host' });
    player1.once('hang_roomInfo', (room) => {
      const roomId = room.id;
      player2.emit('hang_joinRoom', { roomId, playerName: 'Guesser' });
      player1.once('hang_roomInfo', () => {
        player1.emit('hang_startGame', { roomId, secretWord: 'CAT', hint: 'Pet' });
        player2.once('hang_gameStarted', () => {
          const onRoomInfo = (afterC) => {
            if (!afterC.guessedLetters.includes('C')) return;
            player2.off('hang_roomInfo', onRoomInfo);
            expect(afterC.secretWord).to.be.undefined;
            expect(afterC.maskedWord).to.deep.equal(['C', null, null]);
            expect(afterC.scores[1]).to.equal(1);
            done();
          };
          player2.on('hang_roomInfo', onRoomInfo);
          player2.emit('hang_guessLetter', { roomId, letter: 'C' });
        });
      });
    });
  });

  it('should end game with solved=true when word is completed', (done) => {
    player1.emit('hang_createRoom', { playerName: 'Host' });
    player1.once('hang_roomInfo', (room) => {
      const roomId = room.id;
      player2.emit('hang_joinRoom', { roomId, playerName: 'Guesser' });
      player1.once('hang_roomInfo', () => {
        player1.emit('hang_startGame', { roomId, secretWord: 'ACE' });
        player1.once('hang_gameStarted', () => {
          player2.emit('hang_guessLetter', { roomId, letter: 'A' });
          player2.emit('hang_guessLetter', { roomId, letter: 'C' });
          player2.emit('hang_guessLetter', { roomId, letter: 'E' });
        });
        player2.once('hang_gameOver', (data) => {
          expect(data.solved).to.be.true;
          expect(data.secretWord).to.equal('ACE');
          expect(data.winner).to.equal(player2.id);
          done();
        });
      });
    });
  });

  it('should allow both players to guess in random-word 2-player mode', (done) => {
    player1.emit('hang_createRoom', { playerName: 'Host' });
    player1.once('hang_roomInfo', (room) => {
      const roomId = room.id;
      player2.emit('hang_joinRoom', { roomId, playerName: 'Guest' });
      player1.once('hang_roomInfo', () => {
        player1.emit('hang_startGame', { roomId });
        player1.once('hang_gameStarted', () => {
          // Host (index 0) should be able to guess first in random-word mode
          player1.emit('hang_guessLetter', { roomId, letter: 'Z' });
          player1.once('hang_letterGuessed', (data) => {
            expect(data.letter).to.equal('Z');
            expect(data.playerIndex).to.equal(0);
            if (!data.hit) {
              expect(data.currentTurn).to.equal(1);
            }
            done();
          });
        });
      });
    });
  });
});
