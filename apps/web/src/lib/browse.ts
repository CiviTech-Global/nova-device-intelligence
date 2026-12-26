import { BRANDS, CATEGORIES, products, skuOf, type Brand, type Category, type ProductView } from '@nova/shared';
import type { Live } from './api';

export type Sort = 'featured' | 'newest' | 'price-up' | 'price-down' | 'popular';
export interface Filters { q: string; category: Category | ''; brands: Brand[]; min: number | null; max: number | null; screen: '' | 'small' | 'medium' | 'large'; battery: number | null; water: boolean; offers: boolean; inStock: boolean; sort: Sort }
export const NO_FILTERS: Filters = { q: '', category: '', brands: [], min: null, max: null, screen: '', battery: null, water: false, offers: false, inStock: false, sort: 'featured' };

const SORTS: Sort[] = ['featured', 'newest', 'price-up', 'price-down', 'popular'];
const num = (v: string | null) => (v && /^\d{1,6}$/.test(v) ? Number(v) : null);

export function readFilters(p: URLSearchParams): Filters {
  const pick = <T extends string>(k: string, all: readonly T[], d: T) => (all.includes(p.get(k) as T) ? (p.get(k) as T) : d);
  return {
    q: (p.get('q') ?? '').slice(0, 80), category: pick('category', ['', ...CATEGORIES.map((c) => c.id)] as const, ''), brands: (p.get('brand') ?? '').split(',').filter((b): b is Brand => BRANDS.includes(b as Brand)),
    min: num(p.get('min')), max: num(p.get('max')), screen: pick('screen', ['', 'small', 'medium', 'large'] as const, ''), battery: num(p.get('battery')),
    water: p.has('water'), offers: p.has('offers'), inStock: p.has('stock'), sort: pick('sort', SORTS, 'featured'),
  };
}
export function writeFilters(f: Filters) {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q); if (f.category) p.set('category', f.category); if (f.brands.length) p.set('brand', f.brands.join(','));
  if (f.min !== null) p.set('min', String(f.min)); if (f.max !== null) p.set('max', String(f.max)); if (f.screen) p.set('screen', f.screen); if (f.battery) p.set('battery', String(f.battery));
  if (f.water) p.set('water', '1'); if (f.offers) p.set('offers', '1'); if (f.inStock) p.set('stock', '1'); if (f.sort !== 'featured') p.set('sort', f.sort);
  return p.toString();
}

export const fromPrice = (p: ProductView, live: Live | null) => Math.min(...p.options.flatMap((o) => p.finishes.map((f) => live?.variants[skuOf(p.id, f.id, o.id)]?.[0] ?? o.price)));
export const inStock = (p: ProductView, live: Live) => p.options.some((o) => p.finishes.some((f) => (live.variants[skuOf(p.id, f.id, o.id)]?.[1] ?? 0) > 0));

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9.+ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const SYNONYMS: Record<string, string> = { headphones: 'earbuds', airpod: 'airpods', buds: 'earbuds', charger: 'chargers', smartwatch: 'watch', mobile: 'phones', smartphone: 'phones', smartphones: 'phones', cover: 'case', tab: 'tablet', cellphone: 'phones', lead: 'cable' };
const INDEX = products.map((p, rank) => ({ p, rank, name: norm(`${p.brand} ${p.name}`), kind: norm(`${p.category} ${CATEGORIES.find((c) => c.id === p.category)!.name}`), rest: norm([p.line, p.description, ...p.finishes.map((f) => f.name), ...p.options.map((o) => o.label), ...p.specs.flatMap(([, r]) => r.flat())].join(' ')) }));

/** Small slips are fine: true when b can be reached from a with one edit. */
export function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
export function search(q: string): ProductView[] {
  const words = norm(q).split(' ').filter(Boolean).map((w) => SYNONYMS[w] ?? w);
  if (!words.length) return [];
  const all = INDEX.map((x) => {
    let score = 0;
    for (const w of words) {
      const ws = x.name.split(' ');
      const s = ws.includes(w) ? 12 : ws.some((n) => n.startsWith(w)) ? 9 : x.kind.split(' ').some((k) => k.startsWith(w) || w === `${k}s`) ? 7 : ws.some((n) => near(n, w)) ? 5 : w.length > 1 && x.rest.split(' ').some((n) => n.startsWith(w)) ? 2 : 0;
      if (!s) return { ...x, score: 0 };       // every word has to match something
      score += s;
    }
    return { ...x, score };
  });
  return all.filter((x) => x.score).sort((a, b) => b.score - a.score || a.rank - b.rank).map((x) => x.p);
}

export function browse(f: Filters, live: Live | null): ProductView[] {
  const list = (f.q ? search(f.q) : [...products]).filter((p) => {
    const price = fromPrice(p, live) / 100, s = p.facts.screen, phone = p.category === 'phones';
    return (!f.category || p.category === f.category) && (!f.brands.length || f.brands.includes(p.brand)) && (f.min === null || price >= f.min) && (f.max === null || price <= f.max)
      && (!f.screen || (phone && s !== undefined && (f.screen === 'small' ? s < 6.45 : f.screen === 'medium' ? s >= 6.45 && s < 6.75 : s >= 6.75))) && (!f.battery || (phone && (p.facts.battery ?? 0) >= f.battery))
      && (!f.water || !!p.facts.water) && (!f.offers || !!p.was) && (!f.inStock || !live || inStock(p, live));
  });
  const by: Record<Sort, ((a: ProductView, b: ProductView) => number) | null> = {
    featured: null, newest: (a, b) => b.released.localeCompare(a.released), 'price-up': (a, b) => fromPrice(a, live) - fromPrice(b, live), 'price-down': (a, b) => fromPrice(b, live) - fromPrice(a, live),
    popular: (a, b) => (live?.sold[b.id] ?? 0) - (live?.sold[a.id] ?? 0),
  };
  return by[f.sort] ? list.sort(by[f.sort]!) : list;
}
