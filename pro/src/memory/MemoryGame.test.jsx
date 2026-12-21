import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import MemoryGame from './MemoryGame';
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

describe('MemoryGame', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders pre-game hero with Create Room and Join buttons', () => {
    render(<MemoryGame />, { wrapper: Wrapper });
    expect(screen.getByText('Memory Match')).toBeInTheDocument();
    expect(screen.getByText('Create Room')).toBeInTheDocument();
    expect(screen.getByText('Join as Player')).toBeInTheDocument();
  });

  it('emits mem_createRoom when Create Room is clicked', async () => {
    render(<MemoryGame />, { wrapper: Wrapper });
    await act(async () => {
      fireEvent.click(screen.getByText('Create Room'));
    });
    expect(mockSocket.emit).toHaveBeenCalledWith(
      'mem_createRoom',
      expect.objectContaining({ size: 4 }),
    );
  });
});
