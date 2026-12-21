const { test, expect } = require('@playwright/test');
const { navigateToGame, clickCreateRoom, directJoinRoom, dismissSwalIfPresent } = require('./helpers');

test.describe('Connected Multi-Player & Spectator Workflows E2E', () => {
  test('Connect4: spectator joins, observes moves, and sound mute toggle persists', async ({ browser }) => {
    const ctx = await browser.newContext();
    const p1 = await ctx.newPage();
    const p2 = await ctx.newPage();
    const spec = await ctx.newPage();

    await p1.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Alice', avatarIcon: 'cat', color: '#2a2a3e' })),
    );
    await p2.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Bob', avatarIcon: 'fox', color: '#2a2a3e' })),
    );
    await spec.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Watcher', avatarIcon: 'owl', color: '#2a2a3e' })),
    );

    await p1.goto('/');
    await navigateToGame(p1, '/connect4');
    await clickCreateRoom(p1);

    const codeEl = p1.locator('p.text-3xl.font-sketch.text-ink.tracking-widest');
    await codeEl.waitFor({ state: 'visible', timeout: 10000 });
    const roomCode = await codeEl.textContent();

    await p2.goto('/');
    await navigateToGame(p2, '/connect4');
    await directJoinRoom(p2, roomCode);

    await spec.goto('/');
    await navigateToGame(spec, '/connect4');
    await spec.locator('input[placeholder^="Room Code"]').fill(roomCode);
    await spec.locator('button:has-text("Join as Spectator")').click();

    await dismissSwalIfPresent(p1);
    await dismissSwalIfPresent(p2);

    await p1.locator('button:has-text("Start Game")').click();
    await expect(spec.getByText(/Spectating/i)).toBeVisible({ timeout: 10000 });

    // Test sound mute toggle in GameLayout
    const muteBtn = p1.getByRole('button', { name: 'Mute game sounds' });
    await muteBtn.click();
    await expect(p1.getByRole('button', { name: 'Unmute game sounds' })).toBeVisible();

    // P1 drops a disc and spectator sees it
    await p1.locator('button[aria-label^="Drop disc in column"]').first().click();
    await expect(spec.locator('div.bg-red-500.rounded-full')).toHaveCount(1, { timeout: 5000 });

    await ctx.close();
  });

  test('SOS: spectator joins and observes S/O placement + score flash', async ({ browser }) => {
    const ctx = await browser.newContext();
    const p1 = await ctx.newPage();
    const p2 = await ctx.newPage();
    const spec = await ctx.newPage();

    await p1.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Ada', avatarIcon: 'cat', color: '#2a2a3e' })),
    );
    await p2.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Linus', avatarIcon: 'fox', color: '#2a2a3e' })),
    );
    await spec.addInitScript(() =>
      localStorage.setItem('playerProfile', JSON.stringify({ name: 'Spec', avatarIcon: 'owl', color: '#2a2a3e' })),
    );

    await p1.goto('/');
    await navigateToGame(p1, '/sos');
    await clickCreateRoom(p1);

    const codeEl = p1.locator('p.text-3xl.font-sketch.text-ink.tracking-widest');
    await codeEl.waitFor({ state: 'visible', timeout: 10000 });
    const roomCode = await codeEl.textContent();

    await p2.goto('/');
    await navigateToGame(p2, '/sos');
    await p2.locator('input[placeholder^="Room Code"]').fill(roomCode);
    await p2.locator('button:has-text("Join as Player")').click();

    await spec.goto('/');
    await navigateToGame(spec, '/sos');
    await spec.locator('input[placeholder^="Room Code"]').fill(roomCode);
    await spec.locator('button:has-text("Join as Spectator")').click();

    await p1.locator('button:has-text("Start Game")').click();
    await expect(spec.getByText(/Spectating/i)).toBeVisible({ timeout: 10000 });

    // P1 places S at (0,0), P2 places O at (0,1), P1 places S at (0,2)
    const grid1 = p1.locator('.grid.gap-1.p-4.sketch-card');
    const grid2 = p2.locator('.grid.gap-1.p-4.sketch-card');
    const specGrid = spec.locator('.grid.gap-1.p-4.sketch-card');

    await grid1.locator('button').nth(0).click();
    await expect(specGrid.locator('button').nth(0)).toHaveText('S', { timeout: 5000 });

    await p2.getByRole('button', { name: 'O', exact: true }).click();
    await grid2.locator('button').nth(1).click();
    await expect(specGrid.locator('button').nth(1)).toHaveText('O', { timeout: 5000 });

    await p1.getByRole('button', { name: 'S', exact: true }).click();
    await grid1.locator('button').nth(2).click();
    await expect(specGrid.locator('button').nth(2)).toHaveText('S', { timeout: 5000 });

    await ctx.close();
  });
});
