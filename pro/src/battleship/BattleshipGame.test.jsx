import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import BattleshipGame from './BattleshipGame';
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

describe('BattleshipGame', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders pre-game hero with Create Room and Join buttons', () => {
    render(<BattleshipGame />, { wrapper: Wrapper });
    expect(screen.getByText('Battleship')).toBeInTheDocument();
    expect(screen.getByText('Create Room')).toBeInTheDocument();
    expect(screen.getByText('Join as Player')).toBeInTheDocument();
  });

  it('emits ship_createRoom when Create Room is clicked', async () => {
    render(<BattleshipGame />, { wrapper: Wrapper });
    await act(async () => {
      fireEvent.click(screen.getByText('Create Room'));
    });
    expect(mockSocket.emit).toHaveBeenCalledWith('ship_createRoom', expect.any(Object));
  });
});
