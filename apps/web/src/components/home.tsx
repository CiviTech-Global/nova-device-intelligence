'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { money, parseSku, policy, productById, quote, skuOf } from '@nova/shared';
import { asset } from '@/lib/media';
import { addToBag, priceIn, set, useStore } from '@/lib/store';
import { Shot, useFrom } from './product';
import { Viewer } from './viewer';

const scene = (name: string, w: number[]) => w.map((n) => `${asset(`/media/scenes/${name}-${n}.avif`)} ${n}w`).join(', ');
export const Scene = ({ name, alt, eager }: { name: string; alt: string; eager?: boolean }) => (
  <picture>
    <source media="(max-width: 47.99rem)" type="image/avif" srcSet={scene(`${name}-tall`, [640, 960, 1200])} sizes="100vw" /><source type="image/avif" srcSet={scene(`${name}-wide`, [1280, 1920, 2560])} sizes="100vw" />
    <source media="(max-width: 47.99rem)" srcSet={asset(`/media/scenes/${name}-tall.jpg`)} /><img src={asset(`/media/scenes/${name}-wide.jpg`)} alt={alt} width={2560} height={1440} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'low'} decoding="async" />
  </picture>
);

const CAMPAIGNS = [
  { scene: 'hero-red', tab: 'iPhone 18 Pro', id: 'iphone-18-pro', title: 'iPhone 18 Pro, now in Burgundy', text: 'Its main camera opens to f/1.48 in the dark and closes to f/4 when you want everything sharp.', alt: 'iPhone 18 Pro in Burgundy, back and front, on a deep red ground', href: '/shop/iphone-18-pro/', more: ['See it in 3D', '/shop/iphone-18-pro/?view=3d'], pale: false },
  { scene: 'hero-black', tab: 'Galaxy S26 Ultra', id: 'galaxy-s26-ultra', title: 'Galaxy\u00a0S26 Ultra in Cobalt Violet', text: 'A 6.9-inch screen, four rear cameras and a 200-megapixel main sensor.', alt: 'Galaxy S26 Ultra in Cobalt Violet, back and front, in a dark studio', href: '/shop/galaxy-s26-ultra/', more: ['See it in 3D', '/shop/galaxy-s26-ultra/?view=3d'], pale: false },
  { scene: 'hero-white', tab: 'Goes with iPhone', id: 'iphone-17', title: 'Everything that goes with iPhone', text: `Buy chargers and cases with a phone and take ${policy.bundle.percent}% off them.`, alt: 'iPhone 17, AirPods Pro 3, Apple Watch and a charger on white and red blocks', href: '/chargers/', more: ['See cases', '/cases/'], pale: true },
];

export function Hero() {
  const [at, setAt] = useState(0), [loaded, setLoaded] = useState([0]), tabs = useRef<HTMLDivElement>(null), c = CAMPAIGNS[at]!;
  const go = (i: number, focus = false) => { const n = (i + CAMPAIGNS.length) % CAMPAIGNS.length; setAt(n); setLoaded((l) => (l.includes(n) ? l : [...l, n])); if (focus) (tabs.current?.children[n] as HTMLElement | undefined)?.focus(); };
  const warm = (i: number) => setLoaded((l) => (l.includes(i) ? l : [...l, i]));
  return (
    <section className={`hero${c.pale ? ' pale' : ''}`} aria-label="Featured">
      {CAMPAIGNS.map((x, i) => (
        <div key={x.scene} id={`slide-${i}`} role="tabpanel" aria-labelledby={`pick-${i}`} className={`slide${i === at ? ' on' : ''}${x.pale ? ' pale' : ''}`} inert={i !== at}>
          {loaded.includes(i) && <Scene name={x.scene} alt={x.alt} eager={i === 0} />}
          <div className="wrap"><div className="copy">{i === 0 ? <h1 className="t1">{x.title}</h1> : <h2 className="t1">{x.title}</h2>}<p className="lead">{x.text}</p>
            <div className="acts"><Link className={`btn ${x.pale ? 'red' : 'light'}`} href={x.href}>{x.pale ? 'Shop chargers' : <Buy id={x.id} />}</Link><Link className="btn line" href={x.more[1]!}>{x.more[0]}</Link></div></div></div>
        </div>
      ))}
      <div className="picks"><div className="wrap" role="tablist" aria-label="Featured products" ref={tabs} onKeyDown={(e) => { if (e.key === 'ArrowRight') go(at + 1, true); if (e.key === 'ArrowLeft') go(at - 1, true); }}>
        {CAMPAIGNS.map((x, i) => <button key={x.scene} type="button" role="tab" id={`pick-${i}`} aria-controls={`slide-${i}`} aria-selected={i === at} tabIndex={i === at ? 0 : -1} onPointerEnter={() => warm(i)} onClick={() => go(i)}>{x.tab}</button>)}
      </div></div>
    </section>
  );
}
function Buy({ id }: { id: string }) { const { now } = useFrom(productById(id)!); return <>Buy from {money(now)}</>; }

/** One phone, every colour, turned by hand. */
export function TurnItOver() {
  const list = ['pixel-11-pro', 'honor-700', 'iphone-air', 'huawei-osta-o1-pro'].map((id) => productById(id)!), [at, setAt] = useState(0), p = list[at]!, [finish, setFinish] = useState(p.finishes[0]!.id);
  const f = p.finishes.find((x) => x.id === finish) ?? p.finishes[0]!, { now, was } = useFrom(p);
  return (
    <section className="turn"><div className="wrap">
      <div>
        <h2 className="t2">Pick it up and turn it over</h2>
        <p className="lead quiet" style={{ margin: '1rem 0 2rem', maxWidth: '36ch' }}>Drag to see every side, in every colour. Each model is built to the maker’s measurements.</p>
        <div className="tabs" role="group" aria-label="Phone">{list.map((x, i) => <button type="button" key={x.id} className="tab" aria-pressed={i === at} onClick={() => { setAt(i); setFinish(x.finishes[0]!.id); }}>{x.name}</button>)}</div>
        <div style={{ marginBlock: '2rem 1.5rem', minHeight: '7.5rem' }}><p className="t3" style={{ fontWeight: 560 }}>{p.name} <span className="quiet">{f.name}</span></p><p className="quiet" style={{ marginBlock: '.35rem .75rem' }}>{p.line}</p>
          <div className="dots">{p.finishes.length > 1 && p.finishes.map((x) => <button type="button" key={x.id} className="dot" style={{ '--c': x.swatch } as React.CSSProperties} aria-label={x.name} aria-pressed={x.id === f.id} onClick={() => setFinish(x.id)}><i /></button>)}</div></div>
        <Link className="btn light" href={`/shop/${p.id}/?finish=${f.id}`}><span className="num">Buy from {money(now)}</span>{was ? <span className="sr"> was {money(was)}</span> : null}</Link>
      </div>
      <Viewer key={p.id} p={p} finish={f.id} view="whole" still="back" idle sizes="(min-width:62rem) 60vw, 100vw" />
    </div></section>
  );
}

const KIT = [skuOf('iphone-17', 'lavender', '256'), skuOf('iphone-17-silicone-case', 'stone', 'std'), skuOf('apple-magsafe-charger', 'white', '1m')];
export function Kit() {
  const live = useStore((s) => s.live), q = quote(KIT.map((sku) => ({ sku, qty: 1 })), { priceOf: priceIn(live) });
  return (
    <div className="kit reveal">
      <div className="pics">{KIT.map((sku) => { const v = parseSku(sku)!; return <div className="plate" key={sku}><Shot p={v.product} finish={v.finish.id} shot={v.product.shots[0]!} sizes="(min-width:62rem) 30vw, 50vw" /></div>; })}</div>
      <div className="txt"><h2 className="t2">A phone, a case and a charger, for less</h2><p className="lead quiet" style={{ marginTop: '1rem' }}>Chargers and cases are {policy.bundle.percent}% off when you buy them with a phone, tablet or watch. It works with any of them.</p>
        <div className="sum num">{q.lines.map((l) => { const v = parseSku(l.sku)!; return <div key={l.sku}><Link className="link" href={`/shop/${v.product.id}/`}>{v.product.name}</Link><span>{money(l.unit)}</span></div>; })}<div className="off"><span>Bundle saving</span><span>−{money(q.bundleDiscount)}</span></div><div className="tot"><span>Together</span><span>{money(q.subtotal - q.bundleDiscount)}</span></div></div>
        <button type="button" className="btn red" onClick={() => { KIT.forEach((sku) => addToBag(sku, 1, false)); set({ bagOpen: true }); }}>Add all three to bag</button></div>
    </div>
  );
}
