import { bagButton, expect, test } from './helpers';

// The public copy has no server behind it. It must work under its sub-path and never pretend otherwise.
test('browsing works under the repository path', async ({ page }) => {
  await page.goto('./'); await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Watches' }).click();
  await expect(page).toHaveURL(/\/nova-device-intelligence\/watches\//); await expect(page.locator('.card')).toHaveCount(2);
  await page.getByRole('link', { name: 'Galaxy Watch9' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Galaxy Watch9');
  await expect.poll(() => page.locator('.reel img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await page.goto('./shop/iphone-17/'); await expect(page.locator('h1')).toHaveText('iPhone 17');
});
test('it offers no checkout, account or stock claims', async ({ page }) => {
  await page.goto('./shop/iphone-17/'); await expect(page.getByText(/in stock|only \d left/i)).toHaveCount(0); await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0);
  await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click(); const bag = page.getByRole('dialog', { name: 'Your bag' });
  await expect(bag).toContainText('This site can’t take orders yet'); await expect(bag.getByRole('link', { name: 'Check out' })).toHaveCount(0);
  for (const [path, words] of [['checkout', 'can’t take orders yet'], ['account', 'aren’t open yet'], ['admin', 'no shop to manage'], ['order', 'no orders to track']]) { await page.goto(`./${path}/`); await expect(page.locator('main')).toContainText(words!); }
  await page.goto('./'); await bagButton(page).click(); await expect(bag).toContainText('iPhone 17');
});
test.describe('missing pages', () => { test.use({ ignore: /404/ }); test('a wrong address gets the designed 404', async ({ page }) => { const r = await page.goto('./nothing-here/'); expect(r!.status()).toBe(404); await expect(page.getByRole('heading', { level: 1 })).toHaveText('That page isn’t here'); }); });
