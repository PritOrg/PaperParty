import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import AvatarSelector from './AvatarSelector';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('lucide-react', () => ({
  Cat: () => <span data-testid="cat-icon">🐱</span>,
  Dog: () => <span data-testid="dog-icon">🐶</span>,
  Bird: () => <span data-testid="bird-icon">🐦</span>,
  Fish: () => <span data-testid="fish-icon">🐟</span>,
  Mouse: () => <span data-testid="monkey-icon">🐵</span>,
  PawPrint: () => <span data-testid="panda-icon">🐼</span>,
  Rabbit: () => <span data-testid="frog-icon">🐸</span>,
  Turtle: () => <span data-testid="turtle-icon">🐢</span>,
  Squirrel: () => <span data-testid="squirrel-icon">🐿️</span>,
  Bug: () => <span data-testid="bug-icon">🐞</span>,
  Crown: () => <span data-testid="crown-icon">👑</span>,
  Ghost: () => <span data-testid="ghost-icon">👻</span>,
}));

describe('AvatarSelector', () => {
  it('renders all 12 avatar icon options', () => {
    render(<AvatarSelector avatarIcon="cat" color="#2a2a3e" onAvatarChange={vi.fn()} onColorChange={vi.fn()} />);
    const avatarButtons = screen.getAllByRole('button');
    expect(avatarButtons.length).toBeGreaterThanOrEqual(12);
  });

  it('calls onAvatarChange with clicked avatar id', () => {
    const onAvatarChange = vi.fn();
    render(<AvatarSelector avatarIcon="cat" color="#2a2a3e" onAvatarChange={onAvatarChange} onColorChange={vi.fn()} />);
    const avatarButtons = screen.getAllByRole('button').slice(0, 12);
    fireEvent.click(avatarButtons[1]);
    expect(onAvatarChange).toHaveBeenCalledWith('dog');
  });

  it('highlights the selected avatar', () => {
    render(<AvatarSelector avatarIcon="rabbit" color="#2a2a3e" onAvatarChange={vi.fn()} />);
    const avatarButtons = screen.getAllByRole('button');
    const rabbitButton = avatarButtons.find((b) => b.className.includes('border-ink'));
    expect(rabbitButton).toBeTruthy();
  });
});
