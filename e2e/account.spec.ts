import { expect, fillAddress, test } from './helpers';

const person = () => `shopper-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
test.use({ ignore: /40[1-9] .*\/api\// });

test('an account keeps orders, addresses and the wishlist across devices', async ({ page, browser }) => {
  const email = person();
  await page.goto('/phones/'); await page.getByRole('button', { name: 'Save iPhone 17 to wishlist', exact: true }).click();
  await page.goto('/account/'); await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill('Robin Vale'); await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('short');
  await page.locator('form').getByRole('button', { name: 'Create account' }).click(); await expect(page.locator('.err')).toHaveText('Use at least 10 characters');
  await page.getByLabel('Password').fill('a long enough one'); await page.locator('form').getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Signed in as Robin Vale')).toBeVisible();
  await page.goto('/shop/honor-choice-t20/'); await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click(); await page.getByRole('link', { name: 'Check out' }).click();
  await expect(page.getByLabel('Email')).toHaveValue(email); await fillAddress(page); await page.getByRole('button', { name: /^Place order/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, your order is in');
  await page.goto('/account/'); await expect(page.locator('main .extra')).toContainText('Choice T20'); await page.getByRole('button', { name: 'Addresses' }).click(); await expect(page.getByText('12 Harbour Road')).toBeVisible();

  const other = await browser.newContext(), p2 = await other.newPage(); await p2.goto(new URL('/account/', page.url()).href);
  await p2.getByLabel('Email').fill(email); await p2.getByLabel('Password').fill('wrong password'); await p2.locator('form').getByRole('button', { name: 'Sign in' }).click(); await expect(p2.getByRole('alert').filter({ hasText: 'don’t match' })).toBeVisible();
  await p2.getByLabel('Password').fill('a long enough one'); await p2.locator('form').getByRole('button', { name: 'Sign in' }).click(); await expect(p2.getByText('Signed in as')).toBeVisible();
  await p2.getByRole('link', { name: 'Wishlist' }).first().click(); await expect(p2.locator('.card')).toContainText('iPhone 17'); await other.close();
});

test('staff pages are closed to shoppers', async ({ page }) => {
  await page.goto('/admin/'); await expect(page.getByText('This page is for shop staff.')).toBeVisible();
});
test('an order link without its key shows nothing', async ({ page }) => {
  await page.goto('/order/?id=00000000-0000-4000-8000-000000000000&key=guess'); await expect(page.getByText('We can’t show that order')).toBeVisible();
});
