'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { startTransition, useLayoutEffect, useMemo, useOptimistic, useRef, useState } from 'react';
import { BRANDS, CATEGORIES, products, type Category } from '@nova/shared';
import { hasApi } from '@/lib/api';
import { browse, NO_FILTERS, readFilters, writeFilters, type Filters } from '@/lib/browse';
import { useStore } from '@/lib/store';
import { Modal } from './dialog';
import { Icon } from './icons';
import { Card } from './product';

const BANDS: [string, number | null, number | null][] = [['Under $300', null, 300], ['$300 to $700', 300, 700], ['$700 to $1,000', 700, 1000], ['Over $1,000', 1000, null]];
const SCREENS = [['small', 'Up to 6.4 in'], ['medium', '6.5 to 6.7 in'], ['large', '6.8 in and over']] as const;

/** Cards glide from where they were to where they are now. Runs outside React and can be interrupted at any point. */
function useGlide(order: string) {
  const ref = useRef<HTMLDivElement>(null), was = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const kids = [...(ref.current?.children ?? [])] as HTMLElement[], now = new Map(kids.map((k) => [k.dataset.id!, k.getBoundingClientRect()]));
    if (was.current.size && !matchMedia('(prefers-reduced-motion: reduce)').matches) for (const k of kids) {
      const a = was.current.get(k.dataset.id!), b = now.get(k.dataset.id!)!;
      if (!a) k.animate([{ opacity: 0, scale: .97 }, { opacity: 1, scale: 1 }], { duration: 320, easing: 'ease-out' });
      else if (a.left !== b.left || a.top !== b.top) k.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 480, easing: 'cubic-bezier(.2,.7,.1,1)' });
    }
    return () => { was.current = new Map([...(ref.current?.children ?? [])].map((k) => [(k as HTMLElement).dataset.id!, k.getBoundingClientRect()])); };
  }, [order]);
  return ref;
}

export function Listing({ category }: { category?: Category }) { return <Catalogue f={readFilters(new URLSearchParams(useSearchParams()))} category={category} />; }
/** What the static page shows before the address bar has been read. */
export const Unfiltered = ({ category }: { category?: Category }) => <Catalogue f={NO_FILTERS} category={category} />;

function Catalogue({ f: address, category }: { f: Filters; category?: Category }) {
  // Controls answer at once. The address bar, which is the real state, follows.
  const [raw, setRaw] = useOptimistic(address);
  const f = { ...raw, category: category ?? raw.category }, live = useStore((s) => s.live), [sheet, setSheet] = useState(false);
  const key = JSON.stringify(f), list = useMemo(() => browse(f, live), [key, live]);   // eslint-disable-line react-hooks/exhaustive-deps
  const grid = useGlide(list.map((p) => p.id).join());
  const put = (patch: Partial<Filters>) => { const next = { ...raw, ...patch, category: category ? ('' as const) : (patch.category ?? raw.category) }, q = writeFilters(next); startTransition(() => { setRaw(next); window.history.replaceState(null, '', q ? `?${q}` : location.pathname); }); };
  const pool = products.filter((p) => !f.category || p.category === f.category), brands = BRANDS.filter((b) => pool.some((p) => p.brand === b));
  const band = BANDS.find(([, a, b]) => a === f.min && b === f.max)?.[0], phones = f.category === 'phones';
  const chips: [string, Partial<Filters>][] = [
    ...(f.q ? [[`“${f.q}”`, { q: '' }] as [string, Partial<Filters>]] : []), ...f.brands.map((b) => [b, { brands: f.brands.filter((x) => x !== b) }] as [string, Partial<Filters>]),
    ...(f.min !== null || f.max !== null ? [[band ?? `$${f.min ?? 0} to ${f.max ? `$${f.max}` : 'any'}`, { min: null, max: null }] as [string, Partial<Filters>]] : []),
    ...(f.screen ? [[SCREENS.find((s) => s[0] === f.screen)![1], { screen: '' }] as [string, Partial<Filters>]] : []), ...(f.battery ? [[`${f.battery.toLocaleString('en-US')} mAh or more`, { battery: null }] as [string, Partial<Filters>]] : []),
    ...(f.water ? [['Water resistant', { water: false }] as [string, Partial<Filters>]] : []), ...(f.offers ? [['Reduced', { offers: false }] as [string, Partial<Filters>]] : []), ...(f.inStock ? [['In stock', { inStock: false }] as [string, Partial<Filters>]] : []),
  ];
  const clear = () => put({ ...NO_FILTERS, sort: f.sort, category: raw.category });

  const filters = (id: string) => <>
    {!category && <fieldset><legend>Category</legend>{[['', 'Everything'] as const, ...CATEGORIES.map((c) => [c.id, c.name] as const)].map(([v, n]) => <label className="opt" key={v}><input type="radio" name={`${id}-cat`} checked={f.category === v} onChange={() => put({ category: v, screen: '', battery: null })} />{n}</label>)}</fieldset>}
    {brands.length > 1 && <fieldset><legend>Brand</legend>{brands.map((b) => <label className="opt" key={b}><input type="checkbox" checked={f.brands.includes(b)} onChange={(e) => put({ brands: e.target.checked ? [...f.brands, b] : f.brands.filter((x) => x !== b) })} />{b}</label>)}</fieldset>}
    <fieldset><legend>Price</legend><label className="opt"><input type="radio" name={`${id}-price`} checked={f.min === null && f.max === null} onChange={() => put({ min: null, max: null })} />Any</label>{BANDS.map(([n, a, b]) => <label className="opt" key={n}><input type="radio" name={`${id}-price`} checked={band === n} onChange={() => put({ min: a, max: b })} />{n}</label>)}</fieldset>
    {phones && <fieldset><legend>Screen</legend><label className="opt"><input type="radio" name={`${id}-screen`} checked={!f.screen} onChange={() => put({ screen: '' })} />Any</label>{SCREENS.map(([v, n]) => <label className="opt" key={v}><input type="radio" name={`${id}-screen`} checked={f.screen === v} onChange={() => put({ screen: v })} />{n}</label>)}</fieldset>}
    {phones && <fieldset><legend>Battery</legend><label className="opt"><input type="checkbox" checked={f.battery === 6000} onChange={(e) => put({ battery: e.target.checked ? 6000 : null })} />6,000 mAh or more</label></fieldset>}
    <fieldset><legend>Show only</legend>
      <label className="opt"><input type="checkbox" checked={f.offers} onChange={(e) => put({ offers: e.target.checked })} />Reduced</label>
      {(!f.category || !['chargers', 'cases'].includes(f.category)) && <label className="opt"><input type="checkbox" checked={f.water} onChange={(e) => put({ water: e.target.checked })} />Water resistant</label>}
      {hasApi && <label className="opt"><input type="checkbox" checked={f.inStock} onChange={(e) => put({ inStock: e.target.checked })} />In stock</label>}</fieldset>
  </>;
  return (
    <div className="wrap cat">
      <aside className="filters" aria-label="Filters" data-lenis-prevent>{filters('side')}</aside>
      <div>
        <div className="toolbar">
          <button type="button" className="tab filterbtn" onClick={() => setSheet(true)}>Filter{chips.length ? ` (${chips.length})` : ''}</button>
          <p className="grow small quiet num" role="status">{list.length} {list.length === 1 ? 'product' : 'products'}</p>
          <label className="small" style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}><span className="hide-s">Sort by</span><select className="input slim" aria-label="Sort by" value={f.sort} onChange={(e) => put({ sort: e.target.value as Filters['sort'] })}><option value="featured">{f.q ? 'Best match' : 'Featured'}</option><option value="newest">Newest</option><option value="price-up">Price, low to high</option><option value="price-down">Price, high to low</option>{live && Object.keys(live.sold).length > 0 && <option value="popular">Most bought</option>}</select></label>
          {chips.length > 0 && <div style={{ flexBasis: '100%', display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }}>{chips.map(([n, patch]) => <button type="button" className="chip" key={n} onClick={() => put(patch)} aria-label={`Remove ${n}`}>{n}<Icon name="close" /></button>)}<button type="button" className="link small" onClick={clear}>Clear all</button></div>}
        </div>
        {list.length ? <div className="grid" ref={grid}>{list.map((p, i) => <Card key={p.id} p={p} morph eager={i < 3} sizes="(min-width:62rem) 26vw, 50vw" />)}</div>
          : <div className="empty"><h2 className="t3">Nothing matches all of that.</h2><p className="quiet">Try removing a filter. If you searched, check the spelling or use a brand name.</p><button type="button" className="btn" onClick={clear}>Clear filters</button></div>}
      </div>
      <Modal open={sheet} onClose={() => setSheet(false)} label="Filters" className="drawer"><header><h2 className="t3">Filter</h2><button type="button" className="icon" aria-label="Close filters" onClick={() => setSheet(false)}><Icon name="close" /></button></header><div className="body filters" style={{ position: 'static', maxHeight: 'none', padding: '1.25rem 1.5rem' }}>{filters('sheet')}</div><footer><button type="button" className="btn wide" onClick={() => setSheet(false)}>Show {list.length} {list.length === 1 ? 'product' : 'products'}</button></footer></Modal>
    </div>
  );
}
export const Crumbs = ({ trail }: { trail: [string, string?][] }) => <nav className="crumbs" aria-label="Breadcrumb">{trail.map(([n, h], i) => <span key={n}>{i > 0 && <span aria-hidden="true" style={{ marginInlineEnd: '.5rem' }}>/</span>}{h ? <Link href={h}>{n}</Link> : <span aria-current="page">{n}</span>}</span>)}</nav>;
