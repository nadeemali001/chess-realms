/**
 * Phase 1 step 8 — full games through the UI (main menu → setup → play → result), on the
 * accessible 2D board so clicks target real buttons. One checkmate, one stalemate, one timeout.
 */
import { expect, test, type Page } from '@playwright/test';

async function freshStart(page: Page, settings: Record<string, unknown> = {}) {
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('e2e-init')) return; // only before the first load of this test
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('chess-realms:settings', JSON.stringify({ state: { board2d: true, battleLength: 'off', ...s }, version: 2 }));
  }, settings);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Chess Realms' })).toBeVisible();
}

async function begin(page: Page, timeControl = 'No clock') {
  await page.getByRole('button', { name: 'Play Game' }).click();
  await page.getByRole('dialog', { name: 'New battle' }).getByRole('radio', { name: /Hot-seat/ }).check(); // Vs AI is the default
  await page.getByRole('dialog', { name: 'New battle' }).getByText(timeControl, { exact: true }).click();
  await page.getByRole('button', { name: 'Begin battle' }).click();
  await expect(page.getByRole('button', { name: /Pause/ })).toBeVisible();
}

const square = (page: Page, sq: string) =>
  page.getByRole('grid', { name: 'Chess board' }).getByRole('button', { name: new RegExp(`^${sq}(,|$)`) });

async function play(page: Page, ...moves: string[]) {
  for (const m of moves) {
    await square(page, m.slice(0, 2)).click();
    await square(page, m.slice(2, 4)).click();
  }
}

test("Scholar's mate from the main menu", async ({ page }) => {
  await freshStart(page);
  await begin(page);
  await expect(page.getByRole('status').filter({ hasText: 'Dominion to move' }).first()).toBeVisible();
  await play(page, 'e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7');
  await expect(page.getByRole('dialog', { name: 'Dominion wins · Checkmate' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Moves' })).toContainText('Qh5xf7#');
});

test('stalemate is announced as a draw', async ({ page }) => {
  await freshStart(page);
  await begin(page);
  // Dev handle: load a test position, then finish it through the UI.
  await page.evaluate(() => (window as any).__chessRealms.getState().newGame(undefined, 'k7/8/2Q5/8/8/8/8/7K w - - 0 1', undefined, 'w'));
  await play(page, 'c6c7');
  await expect(page.getByRole('dialog', { name: 'Draw · Stalemate' })).toBeVisible();
});

test('a player who runs out of time loses', async ({ page }) => {
  await page.clock.install();
  await freshStart(page);
  await begin(page, 'Bullet 1+0');
  await play(page, 'e2e4'); // clocks start with White's first move; Black is now on the clock
  await page.clock.runFor(61_000);
  await expect(page.getByRole('dialog', { name: 'Dominion wins · Time out' })).toBeVisible();
});

test('the game survives a reload via Continue', async ({ page }) => {
  await freshStart(page);
  await begin(page);
  await play(page, 'd2d4', 'g8f6', 'c2c4');
  await page.reload();
  const cont = page.getByRole('button', { name: 'Continue' });
  await expect(cont).toBeEnabled();
  await cont.click();
  await expect(page.getByRole('list', { name: 'Moves' })).toContainText('Ng8-f6');
  await expect(square(page, 'c4')).toHaveAccessibleName(/Dominion pawn/);
});

test('every main-menu path opens and closes by keyboard', async ({ page }) => {
  await freshStart(page);
  for (const [button, dialog] of [['Select Faction', 'Select faction'], ['Settings', 'Settings'], ['Credits', 'Credits'], ['Play Game', 'New battle']]) {
    await page.getByRole('button', { name: new RegExp(`^${button}`) }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: dialog })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: dialog })).toBeHidden();
  }
});

test('pause menu: Esc opens it, Main menu leaves the game', async ({ page }) => {
  await freshStart(page);
  await begin(page);
  await play(page, 'e2e4');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();
});

test('an illegal click is refused and keeps the selection', async ({ page }) => {
  await freshStart(page);
  await begin(page);
  await square(page, 'e2').click();
  await square(page, 'e5').click(); // not a legal pawn move
  await expect(square(page, 'e5')).toHaveClass(/deny/);
  await expect(square(page, 'e2')).toHaveClass(/sel/);
  await square(page, 'e4').click();
  await expect(page.getByRole('list', { name: 'Moves' })).toContainText('e2-e4');
});

test('3D: a move performance holds input until it arrives, and Space skips it', async ({ page }) => {
  await freshStart(page, { board2d: false });
  await begin(page);
  const store = (code: string) => page.evaluate(code);
  await store("window.__chessRealms.getState().attempt('g1', 'f3')");
  expect(await store("window.__chessRealms.getState().attempt('e7', 'e5')")).toBe(false); // knight still galloping
  await page.keyboard.press('Space');
  expect(await store("window.__chessRealms.getState().attempt('e7', 'e5')")).toBe(true);
  await expect(page.getByRole('list', { name: 'Moves' })).toContainText('e5');
});

test('3D: a bystander between the battle camera and the fight fades, then returns', async ({ page }) => {
  await freshStart(page, { board2d: false, battleLength: 'full' });
  await begin(page);
  // Queen takes d5; white knights on e5/e4 (tall enough since ADR-028 shortened rooks) stand between the fight and the low side camera.
  await page.evaluate(() => (window as any).__chessRealms.getState().newGame(undefined, 'k7/8/8/3pN3/3QN3/8/8/7K w - - 0 1', undefined, 'w'));
  await page.evaluate(() => (window as any).__chessRealms.getState().attempt('d4', 'd5'));
  await expect.poll(() => page.evaluate(() => (window as any).__chessRealmsFaded.size), { timeout: 8000 }).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => (window as any).__chessRealmsFaded.size), { timeout: 15000 }).toBe(0);
});

test('vs AI: Stockfish answers the player move, and Undo takes both back', async ({ page }) => {
  const aiWarnings: string[] = [];
  page.on('console', (m) => { if (m.text().includes('[ai]')) aiWarnings.push(m.text()); });
  await freshStart(page);
  await page.getByRole('button', { name: 'Play Game' }).click();
  const setup = page.getByRole('dialog', { name: 'New battle' });
  await expect(setup.getByRole('radio', { name: /Vs AI/ })).toBeChecked(); // the default mode
  await setup.getByLabel('AI level').selectOption('8');
  await page.getByRole('button', { name: 'Begin battle' }).click();
  await play(page, 'e2e4');
  await expect.poll(() => page.evaluate(() => (window as any).__chessRealms.getState().game.history.length), { timeout: 20000 }).toBe(2);
  expect(aiWarnings).toEqual([]);
  expect(await page.evaluate(() => (window as any).__chessRealms.getState().ai)).toEqual({ level: 8, color: 'b' });
  await page.evaluate(() => (window as any).__chessRealms.getState().undo());
  expect(await page.evaluate(() => (window as any).__chessRealms.getState().game.history.length)).toBe(0);
});
