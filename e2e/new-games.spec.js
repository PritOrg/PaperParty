const { test, expect } = require('@playwright/test');
const { navigateToGame, clickCreateRoom } = require('./helpers');

test.describe('Memory Match & Gomoku E2E', () => {
  test('Memory Match: create room, join, start, flip cards', async ({ browser }) => {
    const ctx = await browser.newContext();
    const p1 = await ctx.newPage();
    const p2 = await ctx.newPage();

    await p1.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'MemOne', avatarIcon: 'cat', color: '#2a2a3e' })),
    );
    await p2.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'MemTwo', avatarIcon: 'fox', color: '#2a2a3e' })),
    );

    await p1.goto('/');
    await navigateToGame(p1, '/memory');
    await clickCreateRoom(p1);

    const codeEl = p1.locator('p.text-3xl.font-sketch.text-ink.tracking-widest');
    await codeEl.waitFor({ state: 'visible', timeout: 10000 });
    const roomCode = await codeEl.textContent();

    await p2.goto('/');
    await navigateToGame(p2, '/memory');
    await p2.locator('input[placeholder^="Room Code"]').fill(roomCode);
    await p2.locator('button:has-text("Join as Player")').click();

    await p1.getByRole('button', { name: 'Start Game' }).click();
    await expect(p1.getByRole('button', { name: 'Flip card 1', exact: true })).toBeVisible({ timeout: 10000 });

    await p1.getByRole('button', { name: 'Flip card 1', exact: true }).click();
    await expect(p2.locator('button[aria-label^="Card 1:"]')).toBeVisible({ timeout: 5000 });

    await ctx.close();
  });

  test('Gomoku: create room, join, start, place X and O', async ({ browser }) => {
    const ctx = await browser.newContext();
    const p1 = await ctx.newPage();
    const p2 = await ctx.newPage();

    await p1.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'GomOne', avatarIcon: 'cat', color: '#2a2a3e' })),
    );
    await p2.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'GomTwo', avatarIcon: 'fox', color: '#2a2a3e' })),
    );

    await p1.goto('/');
    await navigateToGame(p1, '/gomoku');
    await clickCreateRoom(p1);

    const codeEl = p1.locator('p.text-3xl.font-sketch.text-ink.tracking-widest');
    await codeEl.waitFor({ state: 'visible', timeout: 10000 });
    const roomCode = await codeEl.textContent();

    await p2.goto('/');
    await navigateToGame(p2, '/gomoku');
    await p2.locator('input[placeholder^="Room Code"]').fill(roomCode);
    await p2.locator('button:has-text("Join as Player")').click();

    await p1.getByRole('button', { name: 'Start Game' }).click();
    await expect(p1.getByRole('button', { name: 'Row 1, Column 1, empty' })).toBeVisible({ timeout: 10000 });

    await p1.getByRole('button', { name: 'Row 1, Column 1, empty' }).click();
    await expect(p2.getByRole('button', { name: 'Row 1, Column 1, X' })).toBeVisible({ timeout: 5000 });

    await p2.getByRole('button', { name: 'Row 1, Column 2, empty' }).click();
    await expect(p1.getByRole('button', { name: 'Row 1, Column 2, O' })).toBeVisible({ timeout: 5000 });

    await ctx.close();
  });

  test('Hangman: create room, join, set word, guess letter', async ({ browser }) => {
    const ctx = await browser.newContext();
    const p1 = await ctx.newPage();
    const p2 = await ctx.newPage();

    await p1.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'WordHost', avatarIcon: 'cat', color: '#2a2a3e' })),
    );
    await p2.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Guesser', avatarIcon: 'fox', color: '#2a2a3e' })),
    );

    await p1.goto('/');
    await navigateToGame(p1, '/hangman');
    await clickCreateRoom(p1);

    const codeEl = p1.locator('p.text-3xl.font-sketch.text-ink.tracking-widest');
    await codeEl.waitFor({ state: 'visible', timeout: 10000 });
    const roomCode = await codeEl.textContent();

    await p2.goto('/');
    await navigateToGame(p2, '/hangman');
    await p2.locator('input[placeholder^="Room Code"]').fill(roomCode);
    await p2.locator('button:has-text("Join as Player")').click();

    await p1.locator('input[placeholder*="NOTEBOOK"]').fill('PAPER');
    await p1.getByRole('button', { name: 'Start Round' }).click();

    await expect(p2.getByRole('button', { name: 'Guess letter P' })).toBeVisible({ timeout: 10000 });
    await p2.getByRole('button', { name: 'Guess letter P' }).click();
    await expect(p1.getByLabel('Secret word progress')).toContainText('P');

    await ctx.close();
  });

  test('Battleship: create room, join, launch fleet, fire shot', async ({ browser }) => {
    const ctx = await browser.newContext();
    const p1 = await ctx.newPage();
    const p2 = await ctx.newPage();

    await p1.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'CapOne', avatarIcon: 'cat', color: '#2a2a3e' })),
    );
    await p2.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'CapTwo', avatarIcon: 'fox', color: '#2a2a3e' })),
    );

    await p1.goto('/');
    await navigateToGame(p1, '/battleship');
    await clickCreateRoom(p1);

    const codeEl = p1.locator('p.text-3xl.font-sketch.text-ink.tracking-widest');
    await codeEl.waitFor({ state: 'visible', timeout: 10000 });
    const roomCode = await codeEl.textContent();

    await p2.goto('/');
    await navigateToGame(p2, '/battleship');
    await p2.locator('input[placeholder^="Room Code"]').fill(roomCode);
    await p2.locator('button:has-text("Join as Player")').click();

    await p1.getByRole('button', { name: 'Launch Fleet' }).click();
    await expect(p1.getByRole('button', { name: 'Target row 1 column 1' })).toBeVisible({ timeout: 10000 });
    await p1.getByRole('button', { name: 'Target row 1 column 1' }).click();

    await expect(p1.getByText(/hit|miss/i).first()).toBeVisible({ timeout: 5000 });
    await ctx.close();
  });
});
