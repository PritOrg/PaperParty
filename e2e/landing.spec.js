const { test, expect } = require('@playwright/test');

test.describe('PaperParty Landing & Navigation E2E', () => {
  test('renders hero section, 6 game cards, and pre-game back escape hatch', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Tester', avatarIcon: 'cat', color: '#2a2a3e' }));
    });
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'PaperParty' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Pick a Game/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Surprise Me/i })).toBeVisible();

    for (const game of [
      'Bingo',
      'Tic Tac Toe',
      'Ultimate Tic-Tac-Toe',
      'Dots & Boxes',
      'SOS',
      'Connect 4',
      'Memory Match',
      'Gomoku',
      'Hangman',
      'Battleship',
    ]) {
      await expect(page.getByRole('button', { name: `Play ${game}` })).toBeVisible();
    }

    await page.getByRole('button', { name: 'Play Connect 4' }).click();
    await expect(page).toHaveURL(/\/connect4$/);
    await expect(page.getByRole('button', { name: 'Back to games' })).toBeVisible();

    await page.getByRole('button', { name: 'Back to games' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
