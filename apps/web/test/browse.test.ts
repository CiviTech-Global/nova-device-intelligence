import { describe, expect, it } from 'vitest';
import { browse, near, NO_FILTERS, readFilters, search, writeFilters } from '../src/lib/browse';

const ids = (q: string) => search(q).map((p) => p.id);
describe('search', () => {
  it('puts the obvious answer first', () => {
    expect(ids('iphone 17')[0]).toBe('iphone-17'); expect(ids('s26 ultra')[0]).toBe('galaxy-s26-ultra'); expect(ids('pixel')[0]).toBe('pixel-11-pro'); expect(ids('Mate')[0]).toBe('huawei-mate-90-air');
  });
  it('understands everyday words, slips and specs', () => {
    expect(ids('headphones').sort()).toEqual(['airpods-pro-3', 'galaxy-buds4-pro']); expect(ids('charger')).toContain('apple-magsafe-charger');
    expect(ids('samsng')).toContain('galaxy-s26'); expect(ids('titanium')).toEqual(['iphone-air']); expect(ids('burgundy')).toEqual(['iphone-18-pro']);
  });
  it('returns nothing for nonsense, and never throws', () => { for (const q of ['zzzz', '', '   ', '(((', '\\', 'iphone zzzz']) expect(ids(q)).toEqual([]); });
  it('allows one slip only', () => { expect(near('galaxy', 'galxay')).toBe(true); expect(near('galaxy', 'glxay')).toBe(false); expect(near('s26', 's25')).toBe(false); });
});
describe('filters', () => {
  it('survive a trip through the address bar', () => {
    const f = { ...NO_FILTERS, q: 'pro', category: 'phones' as const, brands: ['Apple' as const, 'Honor' as const], min: 200, max: 1200, screen: 'small' as const, battery: 6000, water: true, sort: 'price-up' as const };
    expect(readFilters(new URLSearchParams(writeFilters(f)))).toEqual(f); expect(writeFilters(NO_FILTERS)).toBe('');
  });
  it('ignore tampering', () => expect(readFilters(new URLSearchParams('category=x&brand=Nokia,Apple&min=-5&sort=drop&screen=9'))).toEqual({ ...NO_FILTERS, brands: ['Apple'] }));
  it('narrow and sort', () => {
    const cheap = browse({ ...NO_FILTERS, category: 'phones', max: 600, sort: 'price-up' }, null);
    expect(cheap.map((p) => p.id)).toEqual(['honor-choice-t20', 'honor-700']);
    expect(browse({ ...NO_FILTERS, battery: 7000 }, null).every((p) => p.category === 'phones' && p.facts.battery! >= 7000)).toBe(true);
    expect(browse({ ...NO_FILTERS, sort: 'newest' }, null)[0]!.released).toBe('2026-11');
  });
  it('use live prices and stock when there are any', () => {
    const live = { variants: { 'apple-usb-c-cable.white.1m': [100, 0] as [number, number], 'apple-40w-adapter.white.us': [3900, 2] as [number, number] }, ratings: {}, sold: {} };
    expect(browse({ ...NO_FILTERS, category: 'chargers', inStock: true }, live).map((p) => p.id)).toEqual(['apple-40w-adapter']);
    expect(browse({ ...NO_FILTERS, sort: 'price-up' }, live)[0]!.id).toBe('apple-usb-c-cable');
  });
});
