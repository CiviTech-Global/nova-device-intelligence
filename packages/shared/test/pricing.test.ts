import { describe, expect, it } from 'vitest';
import { allSkus, money, orderRequest, parseSku, policy, products, quote } from '../src/index.ts';

const phone = 'iphone-17.sage.256', kase = 'iphone-17-silicone-case.red.std', cable = 'apple-usb-c-cable.white.1m', plug = 'apple-40w-adapter.white.us', puck = 'apple-magsafe-charger.white.1m';

describe('catalogue', () => {
  it('has unique ids and resolvable variants', () => {
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    for (const s of allSkus()) expect(parseSku(s)?.sku).toBe(s);
  });
  it('only cross-references products that exist, and cites a source for each', () => {
    const ids = new Set(products.map((p) => p.id));
    for (const p of products) {
      for (const id of [...p.goesWith, ...(p.fits ?? [])]) expect(ids, `${p.id} -> ${id}`).toContain(id);
      expect(p.sources.length, p.id).toBeGreaterThan(0);
      if (p.was) expect(p.was).toBeGreaterThan(p.options[0]!.price);
    }
  });
  it('rejects unknown variants', () => { for (const s of ['', 'iphone-17', 'iphone-17.red.256', '__proto__.a.b']) expect(parseSku(s)).toBeNull(); });
});

describe('quote', () => {
  it('discounts accessories only when bought with a device', () => {
    expect(quote([{ sku: kase, qty: 1 }]).bundleDiscount).toBe(0);
    expect(quote([{ sku: phone, qty: 1 }, { sku: kase, qty: 1 }]).bundleDiscount).toBe(735);
  });
  it('caps the bundle and gives it to the dearest accessories first', () => {
    const q = quote([{ sku: phone, qty: 1 }, { sku: cable, qty: 2 }, { sku: kase, qty: 1 }, { sku: plug, qty: 1 }]);
    expect(q.bundleDiscount).toBe(735 + 585 + 285);
  });
  it('charges delivery below the threshold and waives it above', () => {
    expect(quote([{ sku: cable, qty: 1 }]).delivery).toBe(900);
    expect(quote([{ sku: phone, qty: 1 }]).delivery).toBe(0);
    expect(quote([{ sku: phone, qty: 1 }], { delivery: 'express' }).delivery).toBe(1900);
    expect(quote([]).total).toBe(0);
  });
  it('applies promo codes after the bundle, never below zero, and honours the minimum', () => {
    const l = [{ sku: puck, qty: 1 }];
    expect(quote(l, { promo: { code: 'A', percent: 10 } }).promoDiscount).toBe(390);
    expect(quote(l, { promo: { code: 'A', amount: 999999 } }).total).toBe(900);
    expect(quote(l, { promo: { code: 'A', percent: 10, minSubtotal: 5000 } }).promo).toBeNull();
  });
  it('always adds up, for every variant', () => {
    for (const sku of allSkus()) {
      const q = quote([{ sku, qty: 2 }, ...(sku === kase ? [] : [{ sku: kase, qty: 1 }])], { promo: { code: 'X', percent: 7 } });
      expect(Number.isInteger(q.total)).toBe(true);
      expect(q.subtotal - q.bundleDiscount - q.promoDiscount + q.delivery + q.tax).toBe(q.total);
    }
  });
  it('prefers live prices', () => expect(quote([{ sku: phone, qty: 1 }], { priceOf: () => 100 }).subtotal).toBe(100));
  it('formats money', () => { expect(money(119900)).toBe('$1,199'); expect(money(129999)).toBe('$1,299.99'); });
});

describe('validation', () => {
  const ok = { lines: [{ sku: phone, qty: 1 }], delivery: 'standard', email: ' A@B.co ', payment: 'card', expectedTotal: 1, address: { name: 'A', line1: 'x', city: 'y', postcode: '1', country: 'US', phone: '+1 555 010 0000' } };
  it('normalises good input', () => expect(orderRequest.parse(ok).email).toBe('a@b.co'));
  it.each([['no lines', { lines: [] }], ['too many', { lines: [{ sku: phone, qty: policy.maxPerLine + 1 }] }], ['fraction', { lines: [{ sku: phone, qty: 1.5 }] }], ['duplicate', { lines: [{ sku: phone, qty: 1 }, { sku: phone, qty: 1 }] }], ['bad payment', { payment: 'free' }], ['bad email', { email: 'nope' }]])('refuses %s', (_, patch) => expect(orderRequest.safeParse({ ...ok, ...patch }).success).toBe(false));
});
