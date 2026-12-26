import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './helpers';

const PAGES = ['/', '/phones/', '/shop/iphone-18-pro/', '/shop/galaxy-watch9/', '/compare/', '/wishlist/', '/checkout/', '/account/', '/help/', '/shop/?q=case'];
for (const path of PAGES) {
  test(`accessibility: ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (path === '/checkout/' || path === '/compare/') { await page.goto('/phones/'); await page.evaluate(() => localStorage.setItem('nova.v1', JSON.stringify({ cart: [{ sku: 'iphone-17.sage.256', qty: 1 }], compare: ['iphone-17', 'pixel-11-pro'] }))); }
    await page.goto(path); await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}
for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900], [2560, 1300]] as const) {
  test(`nothing spills sideways at ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const path of ['/', '/phones/', '/shop/iphone-18-pro/', '/help/', '/account/']) { await page.goto(path); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0); }
  });
}
for (const [w, h] of [[768, 1024], [820, 1180], [960, 1000], [1024, 768], [1280, 720], [1920, 1080]] as const) {
  test(`hero words stay off the phones at ${w} by ${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
    // The phones start 53% across the 16:9 picture. Work out where that lands after cropping.
    const gap = await page.evaluate(() => { const b = document.querySelector('.hero')!.getBoundingClientRect(), wide = Math.max(b.width, b.height * 16 / 9), phones = b.left - (wide - b.width) * .78 + wide * .53; const r = document.createRange(); r.selectNodeContents(document.querySelector('.hero .on h1')!); return phones - Math.max(...[...r.getClientRects()].map((x) => x.right)); });
    expect(gap).toBeGreaterThan(0);
  });
}
test('the first view is light and steady', async ({ page }) => {
  const sizes: Record<string, number> = {}; page.on('response', async (r) => { const b = await r.body().catch(() => null); if (b) { const k = r.url().split('?')[0]!.split('.').pop()!; sizes[k] = (sizes[k] ?? 0) + b.length; } });
  await page.addInitScript(() => { const w = window as unknown as { cls: number; lcp: number }; w.cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver((l) => { w.lcp = l.getEntries().at(-1)!.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
  await page.goto('/'); await page.waitForTimeout(1500);
  const m = await page.evaluate(() => { const w = window as unknown as { cls: number; lcp: number }; return { cls: w.cls, lcp: w.lcp }; });
  console.log('home', { ...m, js: sizes.js, avif: sizes.avif, css: sizes.css, woff2: sizes.woff2 });
  expect(m.cls).toBeLessThan(.05); expect(m.lcp).toBeLessThan(2500); expect(sizes.glb ?? 0, 'no 3D until it is near').toBe(0);
});
