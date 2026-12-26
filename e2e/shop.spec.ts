import { bagButton, expect, fillAddress, test } from './helpers';

test('a guest finds a phone, picks a version, adds a case and orders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('iPhone 18 Pro');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('combobox').fill('ihpone 17');
  await page.getByRole('option', { name: /^iPhone 17 Apple/ }).click();
  await expect(page).toHaveURL(/\/shop\/iphone-17\//);
  await page.getByRole('radio', { name: 'Sage' }).check({ force: true });
  await page.getByRole('radio', { name: /512 GB/ }).check({ force: true });
  await expect(page.locator('.cost')).toContainText('$1,129');
  await expect(page.locator('.reel img').first()).toHaveAttribute('alt', /Sage/);
  await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Your bag' });
  await expect(bag).toContainText('Sage, 512 GB');
  await bag.getByRole('button', { name: 'Close bag' }).click();
  await page.goto('/shop/iphone-17-silicone-case/');
  await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click();
  await expect(bag).toContainText('Bundle saving'); await expect(bag).toContainText('$1,170.65');
  await bag.getByRole('link', { name: 'Check out' }).click();

  await page.getByRole('button', { name: /^Place order/ }).click();
  await expect(page.getByText('Enter a valid email address')).toBeVisible();
  await expect(page.getByLabel('Email')).toBeFocused();
  await page.getByLabel('Email').fill('sam@example.com'); await fillAddress(page);
  await page.getByRole('radio', { name: /Express/ }).check({ force: true });
  await page.getByRole('button', { name: 'Place order, $1,189.65' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, your order is in');
  await expect(page.getByText('To pay on delivery.')).toBeVisible();
  await expect(bagButton(page)).toHaveAccessibleName('Bag');
  await page.reload(); await expect(page.getByText('$1,189.65')).toBeVisible();     // the private link works on its own
});

test('filters, sorting and the back button agree with the address', async ({ page, isMobile }) => {
  await page.goto('/phones/');
  if (isMobile) await page.getByRole('button', { name: /^Filter/ }).click();
  const panel = isMobile ? page.getByRole('dialog', { name: 'Filters' }) : page.getByRole('complementary', { name: 'Filters' });
  await panel.getByLabel('Apple').check(); await expect(page).toHaveURL(/brand=Apple/);
  await panel.getByLabel('Honor').check(); await panel.getByLabel('Under $300').check();
  if (isMobile) await page.getByRole('button', { name: /^Show 1/ }).click();
  await expect(page.locator('.card')).toHaveCount(1); await expect(page.locator('.card')).toContainText('Choice T20');
  await page.getByRole('button', { name: 'Clear all' }).click(); await expect(page.locator('.card')).toHaveCount(11);
  await page.getByLabel('Sort by').selectOption('price-up'); await expect(page.locator('.card h3').first()).toHaveText('Choice T20');
  await page.goto('/shop/?q=zzzz'); await expect(page.getByText('Nothing matches all of that.')).toBeVisible();
});

test('the bag survives a reload and respects limits', async ({ page }) => {
  await page.goto('/shop/apple-usb-c-cable/');
  await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Your bag' });
  for (let i = 0; i < 4; i++) await bag.getByRole('button', { name: 'One more' }).first().click();
  await expect(bag.getByRole('button', { name: 'One more' }).first()).toBeDisabled(); await expect(bag).toContainText('$95');
  await page.reload(); await bagButton(page).click(); await expect(bag.locator('output')).toHaveText('5');
  await bag.getByRole('button', { name: /^Remove/ }).click(); await expect(bag).toContainText('Nothing in here yet.');
  await page.keyboard.press('Escape'); await expect(bag).toBeHidden();
});

test('up to four products compare side by side', async ({ page, isMobile }) => {
  await page.goto('/phones/');
  for (const n of ['iPhone 17', 'Pixel 11 Pro']) await page.getByRole('checkbox', { name: `Compare ${n}`, exact: true }).check();
  await page.getByRole('link', { name: 'Compare 2' }).click();
  await expect(page.locator('.cmp thead th')).toHaveCount(2); await expect(page.locator('.cmp')).toContainText('Lightest');
  await page.getByRole('button', { name: 'Remove iPhone 17' }).click(); await expect(page.locator('.cmp thead th')).toHaveCount(1);
  if (!isMobile) await expect(page.locator('.cmp')).toContainText('4,850 mAh');
});

test('the 3D model loads, changes colour and moves to a part', async ({ page }) => {
  await page.goto('/shop/pixel-11-pro/'); await page.getByRole('button', { name: '3D', exact: true }).click();
  await expect(page.locator('.viewer.live')).toBeVisible({ timeout: 30_000 });
  const canvas = page.locator('.viewer canvas'), a = await canvas.screenshot();
  await page.getByRole('button', { name: 'Cameras' }).click(); await expect(page.getByText('Main camera: 50 MP')).toBeVisible(); await page.waitForTimeout(1500);
  const b = await canvas.screenshot(); expect(b.equals(a)).toBe(false);
  await page.getByRole('radio', { name: 'Olive' }).check({ force: true }); await expect(canvas).toHaveAttribute('aria-label', /Olive/); await page.waitForTimeout(800);
  expect((await canvas.screenshot()).equals(b)).toBe(false);
});

test('without WebGL the still picture stays', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return t.startsWith('webgl') ? null : (get as (...x: unknown[]) => unknown).call(this, t, ...a); } as never; });
  await page.goto('/shop/iphone-air/?view=3d'); await expect(page.locator('.viewer[data-state=failed]')).toBeVisible({ timeout: 30_000 }); await expect(page.locator('.viewer .still')).toBeVisible();
});
test.use({ ignore: /WebGL ?context|WebGLRenderer/i });
