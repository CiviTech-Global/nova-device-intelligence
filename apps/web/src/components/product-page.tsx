'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, ViewTransition, type FormEvent } from 'react';
import { money, policy, productById, skuOf, type ProductView } from '@nova/shared';
import { api, ApiFailure, hasApi, type Review } from '@/lib/api';
import { shotFinish, SHOT_NAMES, shotSources } from '@/lib/media';
import { addToBag, priceIn, remember, say, stockIn, toggleCompare, toggleWish, useStore } from '@/lib/store';
import { Extra } from './bag';
import { Modal } from './dialog';
import { Icon, Stars } from './icons';
import { Shot } from './product';
import { Viewer } from './viewer';
import type { View } from './viewer-scene';

const spec = (p: ProductView, group: string, ...names: string[]) => { const rows = p.specs.find(([g]) => g === group)?.[1] ?? []; for (const n of names) { const r = rows.find(([k]) => k === n); if (r) return r[1]; } return undefined; };
/** Parts a shopper can jump to in 3D, each with the fact that matters there. */
function partsOf(p: ProductView): [View, string, string][] {
  const thick = spec(p, 'Body', 'Dimensions')?.split('×').at(-1)?.trim();
  return p.category === 'watches' ? [['whole', 'Whole', p.name], ['front', 'Face', spec(p, 'Display', 'Size', 'Type', 'Resolution') ?? 'The display'], ['band', 'Band', 'The band and lugs']]
    : [['whole', 'Whole', p.name], ['cameras', 'Cameras', spec(p, 'Cameras', 'Main') ? `Main camera: ${spec(p, 'Cameras', 'Main')}` : 'Rear cameras'], ['front', 'Display', spec(p, 'Display', 'Size') ?? 'The display'], ['side', 'Edge', thick ? `${thick} thick` : 'The edge'], ['port', 'Port', spec(p, 'Body', 'Connector') ?? 'The charging port']];
}

function Gallery({ p, finish, three, setThree }: { p: ProductView; finish: string; three: boolean; setThree: (on: boolean) => void }) {
  const reel = useRef<HTMLDivElement>(null), [at, setAt] = useState(0), [zoom, setZoom] = useState(false), [close, setClose] = useState(false), [view, setView] = useState<View>('whole');
  const shots = p.shots.filter((s) => s !== 'side' || finish === p.finishes[0]!.id), parts = partsOf(p), i = Math.min(at, shots.length - 1), shot = shots[i]!;
  const go = (n: number) => { setThree(false); setAt(n); const r = reel.current; r?.scrollTo({ left: n * r.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return (
    <div>
      <ViewTransition name={`photo-${p.id}`} share="auto" default="none"><div className="stage">
        <div className="reel" ref={reel} inert={three} onScroll={(e) => { const r = e.currentTarget, n = Math.round(r.scrollLeft / r.clientWidth); if (n !== at) setAt(n); }}>
          {shots.map((s, n) => <button type="button" key={s} aria-label={`Enlarge: ${p.name}, ${SHOT_NAMES[s]}`} tabIndex={n === i ? 0 : -1} onClick={() => { setClose(false); setZoom(true); }}><Shot key={finish} p={p} finish={finish} shot={s} sizes="(min-width:62rem) 62vw, 100vw" eager={n === 0} /></button>)}
        </div>
        {three && <><Viewer p={p} finish={finish} view={view} still={shots[0]} zoom /><div className="parts"><p>{parts.find(([v]) => v === view)?.[2]}</p><div className="tabs" role="group" aria-label="Look at">{parts.map(([v, n]) => <button type="button" key={v} className="tab" aria-pressed={v === view} onClick={() => setView(v)}>{n}</button>)}</div></div></>}
      </div></ViewTransition>
      <div className="thumbs" role="group" aria-label="Pictures">
        {shots.map((s, n) => <button type="button" className="thumb" key={s} aria-pressed={!three && n === i} aria-label={`Show ${SHOT_NAMES[s]}`} onClick={() => go(n)}><Shot p={p} finish={finish} shot={s} sizes="72px" decorative /></button>)}
        {p.has3d && <button type="button" className="thumb" aria-pressed={three} onClick={() => { setView('whole'); setThree(!three); }}><span><Icon name="cube" />3D</span></button>}
      </div>
      <Modal open={zoom} onClose={() => setZoom(false)} label={`${p.name}, enlarged`} className="zoom">
        <button type="button" className="icon" aria-label="Close" onClick={() => setZoom(false)}><Icon name="close" /></button>
        {zoom && <div className={`pan${close ? ' in' : ''}`} ref={(el) => { if (el && close) el.scrollTo((el.scrollWidth - el.clientWidth) / 2, (el.scrollHeight - el.clientHeight) / 3); }}><img src={shotSources(p.id, shotFinish(p.finishes, finish, shot), shot).full} alt={`${p.name}, ${SHOT_NAMES[shot]}`} width={1200} height={1200} onClick={() => setClose(!close)} /></div>}
      </Modal>
    </div>
  );
}

export function ProductPage({ p }: { p: ProductView }) {
  const [finish, setFinish] = useState(p.finishes[0]!.id), [option, setOption] = useState(p.options[0]!.id), [three, setThree] = useState(false), [away, setAway] = useState(false), add = useRef<HTMLDivElement>(null);
  const live = useStore((s) => s.live), ready = useStore((s) => s.ready), wished = useStore((s) => s.wishlist.includes(p.id)), compared = useStore((s) => s.compare.includes(p.id));
  const sku = skuOf(p.id, finish, option), o = p.options.find((x) => x.id === option)!, f = p.finishes.find((x) => x.id === finish)!, price = priceIn(live)(sku) ?? o.price, stock = stockIn(live, sku), rating = live?.ratings[p.id];
  // The saving is quoted against the first option, so it carries over to the others as the same amount.
  const cut = p.was ? p.was - p.options[0]!.price : 0, was = cut && price === o.price ? price + cut : undefined;
  useEffect(() => { const q = new URLSearchParams(location.search), c = q.get('finish'); if (p.finishes.some((x) => x.id === c)) setFinish(c!); if (q.get('view') === '3d' && p.has3d) setThree(true); }, [p]);
  useEffect(() => { if (ready) remember(p.id); }, [ready, p.id]);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setAway(!e!.isIntersecting && e!.boundingClientRect.top < 0)); io.observe(add.current!); return () => io.disconnect(); }, []);
  const pick = (id: string) => { setFinish(id); window.history.replaceState(null, '', id === p.finishes[0]!.id ? location.pathname : `?finish=${id}`); };
  const std = policy.delivery[0], free = price >= std.freeFrom, extras = p.goesWith.filter((id) => productById(id));
  const cost = <span className="price">{was ? <><span className="now">{money(price)}</span><s className="was">{money(was)}</s></> : money(price)}</span>;
  return <>
    <div className="wrap pdp">
      <Gallery p={p} finish={finish} three={three} setThree={setThree} />
      <div className="buy">
        <div><p className="quiet">{p.brand}</p><h1>{p.name}</h1><p className="lead quiet" style={{ marginTop: '.6rem' }}>{p.line}</p>{rating && <a href="#reviews" className="small" style={{ display: 'flex', gap: '.5rem', marginTop: '.6rem' }}><Stars value={rating[0]} /> {rating[0]} from {rating[1]} {rating[1] === 1 ? 'review' : 'reviews'}</a>}</div>
        <p className="cost" aria-live="polite">{cost}{was && <span className="small now" style={{ fontWeight: 400 }}> Save {money(was - price)}</span>}</p>
        {p.finishes.length > 1 ? <fieldset><legend className="lab">Colour: <span style={{ fontWeight: 400 }}>{f.name}</span></legend><div className="chips">{p.finishes.map((x) => <label key={x.id} title={x.name}><input type="radio" name="finish" checked={x.id === finish} onChange={() => pick(x.id)} aria-label={x.name} /><i style={{ '--c': x.swatch } as React.CSSProperties} /></label>)}</div></fieldset> : <p><b className="lab">Colour:</b> {f.name}</p>}
        {p.options.length > 1 && <fieldset><legend className="lab">{p.optionName ?? 'Option'}</legend><div className="pick">{p.options.map((x) => { const u = priceIn(live)(skuOf(p.id, finish, x.id)) ?? x.price; return <label key={x.id}><input type="radio" name="option" checked={x.id === option} onChange={() => setOption(x.id)} /><span>{x.label}{x.note && <small>{x.note}</small>}</span><span className="small num quiet">{money(u)}</span></label>; })}</div></fieldset>}
        {p.notice && <p className="note">{p.notice}</p>}
        <div ref={add} className="acts">{stock === 0 ? <Alert sku={sku} /> : <button type="button" className="btn red grow" onClick={() => addToBag(sku)}>Add to bag</button>}<button type="button" className="btn line fav" style={{ paddingInline: '.85rem' }} aria-pressed={wished} aria-label={`Save ${p.name} to wishlist`} onClick={() => toggleWish(p.id)}><span style={{ width: '1.35rem' }}><Icon name="heart" /></span></button></div>
        {stock !== null && <p className="small" role="status" style={{ marginTop: '-.75rem' }}>{stock === 0 ? 'Sold out in this version.' : stock < 5 ? `Only ${stock} left.` : 'In stock.'}</p>}
        <label className="tick" style={{ fontSize: '.9375rem' }}><input type="checkbox" checked={compared} onChange={() => toggleCompare(p.id)} />Add to comparison</label>
        <ul className="facts"><li><Icon name="truck" /><span>{free ? 'Free standard delivery' : `Standard delivery ${money(std.price)}, free from ${money(std.freeFrom)}`}, {std.detail.toLowerCase()}</span></li><li><Icon name="back" /><span>{policy.returnsDays} days to send it back</span></li><li><Icon name="shield" /><span>{policy.warrantyMonths} month warranty</span></li></ul>
        <p className="quiet">{p.description}</p>
      </div>
    </div>
    {extras.length > 0 && <section className="wrap" style={{ paddingTop: 'clamp(4rem,8vw,8.5rem)' }} aria-labelledby="with"><div className="specs"><div><h2 className="t2" id="with">Goes with it</h2>{(policy.bundle.with as readonly string[]).includes(p.category) && <p className="quiet" style={{ marginTop: '1rem', maxWidth: '32ch' }}>Chargers and cases are {policy.bundle.percent}% off when bought together with this. The saving shows in your bag.</p>}</div><ul className="extras">{extras.map((id) => <Extra key={id} id={id} bundled={(policy.bundle.with as readonly string[]).includes(p.category)} />)}</ul></div></section>}
    {hasApi && <Reviews p={p} />}
    <div className={`stickbuy${away ? ' on' : ''}`} inert={!away}><span><b style={{ fontWeight: 560 }}>{p.name}</b><br /><span className="small num">{money(price)}</span></span><button type="button" className="btn red" disabled={stock === 0} onClick={() => addToBag(sku)}>{stock === 0 ? 'Sold out' : 'Add to bag'}</button></div>
  </>;
}

function Alert({ sku }: { sku: string }) {
  const user = useStore((s) => s.me?.user), [done, setDone] = useState(false);
  if (!user) return <Link className="btn line grow" href="/account/">Sign in to hear when it’s back</Link>;
  return <button type="button" className="btn grow" disabled={done} onClick={() => void api('POST', '/alerts', { sku }).then(() => { setDone(true); say('We’ll tell you in your account when it’s back'); }).catch((e: Error) => say(e.message))}>{done ? 'We’ll let you know' : 'Tell me when it’s back'}</button>;
}

function Reviews({ p }: { p: ProductView }) {
  const [data, setData] = useState<{ reviews: Review[]; canReview: boolean } | null>(null), [error, setError] = useState(''), [sent, setSent] = useState(false), user = useStore((s) => s.me?.user);
  const load = () => api<{ reviews: Review[]; canReview: boolean }>('GET', `/products/${p.id}/reviews`).then(setData).catch((e: Error) => setError(e.message));
  useEffect(() => { void load(); }, [p.id, user]);   // eslint-disable-line react-hooks/exhaustive-deps
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const d = new FormData(e.currentTarget); void api('POST', `/products/${p.id}/reviews`, { rating: Number(d.get('rating')), title: d.get('title'), body: d.get('body') }).then(() => { setSent(true); setError(''); void load(); }).catch((x: ApiFailure) => setError(x.message)); };
  return (
    <section className="wrap" id="reviews" style={{ paddingTop: 'clamp(4rem,8vw,8.5rem)', scrollMarginTop: '4rem' }}><div className="specs"><div><h2 className="t2">Reviews</h2><p className="quiet" style={{ marginTop: '1rem', maxWidth: '32ch' }}>Only people who bought this here can review it, once it’s been delivered.</p></div>
      <div>
        {!data && !error && <div className="bone" style={{ height: '6rem' }} />}{error && <p className="note bad" role="alert">{error}</p>}
        {data?.reviews.length === 0 && <p className="t3">No reviews yet.</p>}
        {data?.reviews.map((r) => <article className="review" key={r.id}><Stars value={r.rating} /><h3 className="t3">{r.title}</h3><p>{r.body}</p><p className="small quiet">{r.name}, {new Date(r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p></article>)}
        {data?.canReview && !sent && <form className="form" style={{ marginTop: '2rem', maxWidth: '32rem' }} onSubmit={submit}><h3 className="t3">Write yours</h3><label className="field"><span>Rating</span><select className="input" name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} out of 5</option>)}</select></label><label className="field"><span>Title</span><input className="input" name="title" maxLength={100} required /></label><label className="field"><span>What should others know?</span><textarea className="input" name="body" maxLength={2000} required /></label><button className="btn">Post review</button></form>}
        {sent && <p className="note" role="status">Thank you. Your review is up.</p>}
      </div></div></section>
  );
}
