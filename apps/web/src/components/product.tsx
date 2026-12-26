'use client';
import Link from 'next/link';
import { useState, ViewTransition } from 'react';
import { money, skuOf, type ProductView, type Shot as ShotName } from '@nova/shared';
import { shotFinish, shotSources, SHOT_NAMES } from '@/lib/media';
import { inStock, fromPrice } from '@/lib/browse';
import { stockIn, toggleCompare, toggleWish, useStore } from '@/lib/store';
import { Icon, Stars } from './icons';

export function Shot({ p, finish, shot, sizes, eager, decorative, className }: { p: Pick<ProductView, 'id' | 'name' | 'finishes'>; finish: string; shot: ShotName; sizes: string; eager?: boolean; decorative?: boolean; className?: string }) {
  const f = shotFinish(p.finishes, finish, shot), s = shotSources(p.id, f, shot);
  const alt = decorative ? '' : `${p.name}${p.finishes.length > 1 ? ` in ${p.finishes.find((x) => x.id === f)?.name}` : ''}, ${SHOT_NAMES[shot]}`;
  return <picture><source type="image/avif" srcSet={s.avif} sizes={sizes} /><img className={className} src={s.fallback} alt={alt} width={1200} height={1200} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" draggable={false} /></picture>;
}

export const Price = ({ now, was }: { now: number; was?: number }) => <span className="price">{was && was > now ? <><span className="sr">Now </span><b className="now">{money(now)}</b><span className="sr"> was </span><s className="was">{money(was)}</s></> : money(now)}</span>;

export const defaultSku = (p: ProductView) => skuOf(p.id, p.finishes[0]!.id, p.options[0]!.id);
export function useFrom(p: ProductView) {
  const live = useStore((s) => s.live), now = fromPrice(p, live);
  const many = new Set(p.options.map((o) => o.price)).size > 1;
  return { now, was: p.was, many, soldOut: !!live && !inStock(p, live), rating: live?.ratings[p.id] };
}
export const useStock = (sku: string) => useStore((s) => stockIn(s.live, sku));
const isNew = (p: ProductView) => p.released >= '2026-08';

export function Fav({ p }: { p: ProductView }) {
  const on = useStore((s) => s.wishlist.includes(p.id));
  return <button type="button" className="icon fav" aria-pressed={on} aria-label={`Save ${p.name} to wishlist`} onClick={() => toggleWish(p.id)}><Icon name="heart" /></button>;
}

/** `morph` lets the picture grow into the product page. Use it once per product on a page. */
export function Card({ p, morph, compare = true, eager, sizes = '(min-width:62rem) 24vw, 50vw' }: { p: ProductView; morph?: boolean; compare?: boolean; eager?: boolean; sizes?: string }) {
  const [finish, setFinish] = useState(p.finishes[0]!.id), { now, was, many, soldOut, rating } = useFrom(p);
  const picked = useStore((s) => s.compare.includes(p.id));
  const main = p.shots[0]!, second = p.shots.find((s) => s === 'front' || s === 'back') ?? main;
  const href = `/shop/${p.id}/${finish === p.finishes[0]!.id ? '' : `?finish=${finish}`}`;
  const plate = <div className="plate"><Shot key={`${finish}a`} p={p} finish={finish} shot={main} sizes={sizes} eager={eager} className="first" />{second !== main && <Shot key={`${finish}b`} p={p} finish={finish} shot={second} sizes={sizes} decorative className="second" />}</div>;
  return (
    <article className="card" data-id={p.id}>
      {was ? <span className="flag">Save {money(was - now)}</span> : isNew(p) ? <span className="flag new">New</span> : null}
      <Fav p={p} />
      {morph ? <ViewTransition name={`photo-${p.id}`} share="auto" default="none">{plate}</ViewTransition> : plate}
      <div className="info">
        <div className="row"><h3><Link href={href}>{p.name}</Link></h3><span>{many && !was ? <span className="quiet">From </span> : null}<Price now={now} was={was} /></span></div>
        <p className="small quiet hide-s">{p.line}</p>
        {rating && <p className="small quiet row" style={{ justifyContent: 'start', gap: '.5rem' }}><Stars value={rating[0]} /> {rating[1]}</p>}
        {soldOut && <p className="small">Sold out</p>}
        <div className="foot">
          <div className="dots">{p.finishes.length > 1 && p.finishes.map((f) => <button key={f.id} type="button" className="dot" style={{ '--c': f.swatch } as React.CSSProperties} aria-label={`Show ${p.name} in ${f.name}`} aria-pressed={f.id === finish} onClick={() => setFinish(f.id)}><i /></button>)}</div>
          {compare && <label className="tick"><input type="checkbox" checked={picked} onChange={() => toggleCompare(p.id)} aria-label={`Compare ${p.name}`} /><span>Compare</span></label>}
        </div>
      </div>
    </article>
  );
}
