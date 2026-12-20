import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import GomokuGame from './GomokuGame';
import { GameProvider } from '../context/GameContext';
import { ThemeProvider } from '../context/ThemeContext';

const mockSocket = {
  id: 'p1',
  on: vi.fn(),
  off: vi.fn(),
  emit: vi.fn(),
  disconnect: vi.fn(),
};

vi.mock('socket.io-client', () => ({ default: () => mockSocket }));
vi.mock('use-sound', () => ({ default: () => [vi.fn()] }));
vi.mock('canvas-confetti', () => ({ default: Object.assign(vi.fn(), { reset: vi.fn() }) }));
vi.mock('sweetalert2', () => ({ default: { fire: vi.fn().mockResolvedValue({ isConfirmed: true }) } }));

const Wrapper = ({ children }) => (
  <ThemeProvider>
    <GameProvider>
      <BrowserRouter>{children}</BrowserRouter>
    </GameProvider>
  </ThemeProvider>
);

describe('GomokuGame', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders pre-game hero with Create Room and Join buttons', () => {
    render(<GomokuGame />, { wrapper: Wrapper });
    expect(screen.getByText('Gomoku')).toBeInTheDocument();
    expect(screen.getByText('Create Room')).toBeInTheDocument();
    expect(screen.getByText('Join as Player')).toBeInTheDocument();
  });

  const findEventCb = (event) => {
    const call = mockSocket.on.mock.calls.find((c) => c[0] === event);
    return call?.[1];
  };

  it('renders board cells with minimum 44px touch target', async () => {
    render(<GomokuGame />, { wrapper: Wrapper });

    const cb = findEventCb('gom_roomInfo');
    await act(async () => {
      cb({
        id: 'GOM01',
        creator: 'mock-id',
        players: [
          { id: 'mock-id', name: 'Alice', connected: true },
          { id: 'bob-id', name: 'Bob', connected: true },
        ],
        gameState: 'playing',
        currentTurn: 0,
        board: Array(11).fill(null).map(() => Array(11).fill(null)),
        lastMove: null,
      });
    });

    await screen.findByText('Your Turn!');
    const cells = screen.getAllByRole('button', { name: /Row \d+, Column \d+/ });
    expect(cells.length).toBeGreaterThan(0);
    cells.forEach((cell) => {
      expect(cell).toHaveClass('min-w-[44px]');
      expect(cell).toHaveClass('min-h-[44px]');
    });
  });

  it('emits gom_createRoom when Create Room is clicked', async () => {
    render(<GomokuGame />, { wrapper: Wrapper });
    await act(async () => {
      fireEvent.click(screen.getByText('Create Room'));
    });
    expect(mockSocket.emit).toHaveBeenCalledWith(
      'gom_createRoom',
      expect.objectContaining({ size: 11 }),
    );
  });
});
