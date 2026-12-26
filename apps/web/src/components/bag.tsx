'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { money, parseSku, policy, productById, quote, type DeliveryId, type Line, type Quote } from '@nova/shared';
import { api, ApiFailure, hasApi, type PricedBag } from '@/lib/api';
import { addToBag, priceIn, set, setQty, stockIn, useStore } from '@/lib/store';
import { Modal } from './dialog';
import { Icon } from './icons';
import { Shot } from './product';

/** Totals come from the shop when it's connected, and from the same shared arithmetic when it isn't. */
export function useQuote(delivery: DeliveryId = 'standard') {
  const cart = useStore((s) => s.cart), live = useStore((s) => s.live), promo = useStore((s) => s.promo);
  const local = useMemo(() => quote(cart, { delivery, priceOf: priceIn(live) }), [cart, delivery, live]);
  const [remote, setRemote] = useState<{ key: string; data: PricedBag } | null>(null);
  const key = JSON.stringify([cart, delivery, promo]);
  useEffect(() => {
    if (!hasApi || !cart.length) return;
    let gone = false;
    const t = setTimeout(() => api<PricedBag>('POST', '/quote', { lines: cart, delivery, promo: promo || null }).then((data) => { if (!gone) setRemote({ key, data }); }).catch((e: ApiFailure) => { if (!gone && e.fields.promo) set({ promo: '' }); }), 150);
    return () => { gone = true; clearTimeout(t); };
  }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  const fresh = remote?.key === key ? remote.data : null;
  return { quote: fresh?.quote ?? local, short: fresh?.short ?? [], promoProblem: fresh?.promoProblem ?? null, settled: !hasApi || !!fresh || !cart.length };
}

export function Summary({ q, children }: { q: Quote; children?: React.ReactNode }) {
  return (
    <div className="sum num">
      <div><span>Subtotal</span><span>{money(q.subtotal)}</span></div>
      {q.bundleDiscount > 0 && <div className="off"><span>Bundle saving</span><span>−{money(q.bundleDiscount)}</span></div>}
      {q.promoDiscount > 0 && <div className="off"><span>Code {q.promo}</span><span>−{money(q.promoDiscount)}</span></div>}
      {children}
      <div><span>Delivery</span><span>{q.delivery ? money(q.delivery) : 'Free'}</span></div>
      {q.tax > 0 && <div><span>Tax</span><span>{money(q.tax)}</span></div>}
      <div className="tot"><span>Total</span><span>{money(q.total)}</span></div>
    </div>
  );
}

export function Item({ line, editable = true }: { line: Line; editable?: boolean }) {
  const v = parseSku(line.sku)!, live = useStore((s) => s.live), stock = stockIn(live, line.sku), unit = priceIn(live)(line.sku) ?? v.option.price;
  const detail = [v.product.finishes.length > 1 ? v.finish.name : '', v.product.options.length > 1 ? v.option.label : ''].filter(Boolean).join(', ');
  const max = Math.min(policy.maxPerLine, stock === null || stock >= 10 ? policy.maxPerLine : Math.max(stock, 1));
  return (
    <li className="item">
      <Link href={`/shop/${v.product.id}/?finish=${v.finish.id}`} className="plate" tabIndex={-1} aria-hidden="true" onClick={() => set({ bagOpen: false })}><Shot p={v.product} finish={v.finish.id} shot={v.product.shots[0]!} sizes="88px" decorative /></Link>
      <div>
        <div className="top"><Link href={`/shop/${v.product.id}/?finish=${v.finish.id}`} onClick={() => set({ bagOpen: false })}>{v.product.name}</Link><span className="num">{money(unit * line.qty)}</span></div>
        {detail && <p className="small quiet">{detail}</p>}
        {!editable && line.qty > 1 && <p className="small quiet">Quantity {line.qty}</p>}
        {stock !== null && stock < line.qty && <p className="small now">{stock ? `Only ${stock} left. Lower the quantity to order.` : 'Sold out. Remove it to order the rest.'}</p>}
        {editable && <div className="bot"><Qty value={line.qty} max={max} onChange={(n) => setQty(line.sku, n)} name={v.product.name} /><button type="button" className="link small" onClick={() => setQty(line.sku, 0)} aria-label={`Remove ${v.product.name}`}>Remove</button></div>}
      </div>
    </li>
  );
}
export const Qty = ({ value, max, onChange, name }: { value: number; max: number; onChange: (n: number) => void; name: string }) => (
  <div className="qty" role="group" aria-label={`Quantity of ${name}`}><button type="button" aria-label="One fewer" disabled={value <= 1} onClick={() => onChange(value - 1)}><Icon name="minus" /></button><output className="num" aria-live="polite">{value}</output><button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" /></button></div>
);

export function BagDrawer() {
  const open = useStore((s) => s.bagOpen), cart = useStore((s) => s.cart), { quote: q } = useQuote();
  const close = () => set({ bagOpen: false });
  const std = policy.delivery[0], goods = q.subtotal - q.bundleDiscount - q.promoDiscount, away = std.freeFrom - goods;
  // Suggest accessories that go with what's in the bag, and that the bundle price applies to.
  const inBag = new Set(cart.map((l) => parseSku(l.sku)!.product.id));
  const ideas = [...new Set(cart.flatMap((l) => parseSku(l.sku)!.product.goesWith))].filter((id) => !inBag.has(id)).map((id) => productById(id)!).filter((p) => (policy.bundle.categories as readonly string[]).includes(p.category)).slice(0, 2);
  return (
    <Modal open={open} onClose={close} label="Your bag" className="drawer">
      <header><h2 className="t3">Your bag</h2><button type="button" className="icon" aria-label="Close bag" onClick={close}><Icon name="close" /></button></header>
      {!cart.length ? <div className="body"><div className="empty"><p className="t3">Nothing in here yet.</p><p className="quiet">Anything you add is kept on this device until you’re ready.</p><Link className="btn" href="/phones/" onClick={close}>Browse phones</Link></div></div> : <>
        <div className="body">
          {away > 0 && goods > 0 && <p className="note">Add {money(away)} more for free standard delivery.</p>}
          <ul>{cart.map((l) => <Item key={l.sku} line={l} />)}</ul>
          {ideas.length > 0 && <div style={{ paddingTop: '1.5rem' }}><p className="lab">Goes with your order</p><ul className="extras">{ideas.map((p) => <Extra key={p.id} id={p.id} />)}</ul></div>}
        </div>
        <footer><Summary q={q} /><CheckoutButton onGo={close} /></footer>
      </>}
    </Modal>
  );
}
export function CheckoutButton({ onGo }: { onGo?: () => void }) {
  return hasApi ? <Link className="btn red wide" href="/checkout/" onClick={onGo}>Check out</Link>
    : <><p className="note small">This site can’t take orders yet, so there’s no checkout. Your bag stays saved on this device.</p><Link className="btn line wide" href="/help/#ordering" onClick={onGo}>Why can’t I order?</Link></>;
}

export function Extra({ id, bundled = true }: { id: string; bundled?: boolean }) {
  const p = productById(id)!, sku = `${p.id}.${p.finishes[0]!.id}.${p.options[0]!.id}`, live = useStore((s) => s.live), price = priceIn(live)(sku) ?? p.options[0]!.price, stock = stockIn(live, sku);
  const ok = bundled && (policy.bundle.categories as readonly string[]).includes(p.category), cut = price - Math.round((price * policy.bundle.percent) / 100);
  return (
    <li className="extra"><Link className="plate" href={`/shop/${p.id}/`} tabIndex={-1} aria-hidden="true" onClick={() => set({ bagOpen: false })}><Shot p={p} finish={p.finishes[0]!.id} shot={p.shots[0]!} sizes="88px" decorative /></Link>
      <div><Link href={`/shop/${p.id}/`} onClick={() => set({ bagOpen: false })}><b style={{ fontWeight: 560 }}>{p.name}</b></Link><p className="small num">{ok ? <><span className="now">{money(cut)}</span><s className="was">{money(price)}</s></> : money(price)}</p></div>
      <button type="button" className="btn line" disabled={stock === 0} aria-label={`Add ${p.name} to bag`} onClick={() => addToBag(sku)}>{stock === 0 ? 'Sold out' : 'Add'}</button></li>
  );
}
