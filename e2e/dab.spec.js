const { test, expect } = require('@playwright/test');
const { navigateToGame, dismissSwalIfPresent } = require('./helpers');

test.describe('DAB E2E', () => {
  test('create room, join, draw a line', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page1 = await ctx.newPage();
    const page2 = await ctx.newPage();

    await page1.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Drawer', avatarIcon: 'cat', color: '#2a2a3e' })),
    );
    await page2.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Liner', avatarIcon: 'fox', color: '#2a2a3e' })),
    );
    await page1.goto('/');
    await page2.goto('/');

    // Navigate and create room (DabPreGame button is "Start Game")
    await navigateToGame(page1, '/dab');
    await page1.waitForTimeout(500);
    await page1.locator('button:has-text("Start Game")').click();
    const roomCodeEl = page1.locator('p.text-3xl.font-sketch.text-ink.tracking-widest');
    await roomCodeEl.waitFor({ state: 'visible', timeout: 10000 });
    const roomCode = await roomCodeEl.textContent();
    expect(roomCode).toBeTruthy();

    // Join room
    await navigateToGame(page2, '/dab');
    await page2.waitForTimeout(1000);
    await page2.locator('button:has-text("Join Room")').click();
    await page2.locator('.swal2-input').waitFor({ state: 'visible', timeout: 5000 });
    await page2.locator('.swal2-input').fill(roomCode.trim());
    await page2.locator('.swal2-confirm').click();

    // Wait for Start Party! button in GameLobby and start
    const startLobbyBtn = page1.getByRole('button', { name: 'Start Party!' });
    await expect(startLobbyBtn).toBeVisible({ timeout: 15000 });
    await expect(startLobbyBtn).toBeEnabled({ timeout: 10000 });
    await startLobbyBtn.click();

    // Should see Scoreboard
    await expect(page1.locator('text=Scoreboard')).toBeVisible({ timeout: 10000 });
    await expect(page2.locator('text=Scoreboard')).toBeVisible({ timeout: 10000 });

    // Draw a line
    const lineSelectors = page1.locator('line[stroke="transparent"]');
    const lineCount = await lineSelectors.count();
    expect(lineCount).toBeGreaterThan(0);
    await lineSelectors.first().click({ force: true });
    await page1.waitForTimeout(500);

    await ctx.close();
  });

  test('extended mode selection shows in lobby', async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Customizer', avatarIcon: 'cat', color: '#2a2a3e' })),
    );
    await page.goto('/dab');

    // Should see all three mode options
    await expect(page.locator('button:has-text("Classic")')).toBeVisible();
    await expect(page.locator('button:has-text("Extended")')).toBeVisible();
    await expect(page.locator('button:has-text("Marathon")')).toBeVisible();

    // Click Extended and verify selected size updates
    await page.locator('button:has-text("Extended")').click();
    await expect(page.locator('text=Selected size: 14 × 14')).toBeVisible();

    // Create Room
    await page.locator('button:has-text("Start Game")').click();
    await expect(page.locator('p.text-3xl.font-sketch.text-ink.tracking-widest')).toBeVisible({ timeout: 10000 });

    await ctx.close();
  });
});
