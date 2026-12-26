'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { money, NEXT_STATUS, parseSku, type OrderStatus } from '@nova/shared';
import { api, hasApi, type OrderView } from '@/lib/api';
import { say, useStore } from '@/lib/store';
import { countryName, Field, NoServer } from './form';
import { STATUS, when } from './order';

interface Variant { sku: string; productId: string; price: number; stock: number }
interface Promo { code: string; percent: number | null; amount: number | null; minSubtotal: number; uses: number; maxUses: number | null; endsAt: string | null; active: boolean }
interface Rev { id: string; productId: string; rating: number; title: string; body: string; hidden: boolean }
function useList<T>(path: string) { const [data, setData] = useState<T[] | null>(null); const load = useCallback(() => api<T[]>('GET', path).then(setData).catch((e: Error) => say(e.message)), [path]); useEffect(() => { void load(); }, [load]); return { data, load, setData }; }
const Wait = () => <div className="bone" style={{ height: '14rem' }} />;
const label = (sku: string) => { const v = parseSku(sku); return v ? `${v.product.name}, ${v.finish.name}${v.product.options.length > 1 ? `, ${v.option.label}` : ''}` : sku; };

export function Admin() {
  const me = useStore((s) => s.me), [tab, setTab] = useState(0);
  if (!hasApi) return <NoServer what="There’s no shop to manage here." />;
  if (!me) return <div className="wrap panel"><Wait /></div>;
  if (me.user?.role !== 'admin') return <div className="wrap"><div className="empty"><p className="t3">This page is for shop staff.</p><Link className="btn" href="/account/">Sign in</Link></div></div>;
  const Tab = [Orders, Stock, Promos, Reviews][tab]!;
  return <div className="wrap panel" style={{ maxWidth: '110rem' }}><div className="tabs" role="group" aria-label="Admin">{['Orders', 'Stock and prices', 'Discount codes', 'Reviews'].map((n, i) => <button type="button" key={n} className="tab" aria-pressed={i === tab} onClick={() => setTab(i)}>{n}</button>)}</div><Tab /></div>;
}
const VERB: Partial<Record<OrderStatus, string>> = { shipped: 'Mark shipped', delivered: 'Mark delivered', cancelled: 'Cancel order' };
function Orders() {
  const [status, setStatus] = useState(''), { data, load } = useList<OrderView>(`/admin/orders${status ? `?status=${status}` : ''}`), [sure, setSure] = useState(''), [track, setTrack] = useState<Record<string, string>>({});
  const move = (o: OrderView, to: OrderStatus) => { if (to === 'cancelled' && sure !== o.id) return setSure(o.id); setSure(''); void api('PATCH', `/admin/orders/${o.id}`, { status: to, tracking: to === 'shipped' ? track[o.id] || undefined : undefined }).then(() => { say(`${o.number} is ${STATUS[to].toLowerCase()}`); void load(); }).catch((e: Error) => say(e.message)); };
  return <><label className="field" style={{ maxWidth: '16rem' }}><span>Show</span><select className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All orders</option>{Object.entries(STATUS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
    {!data ? <Wait /> : !data.length ? <p className="quiet">No orders here.</p> : <ul className="extras">{data.map((o) => <li key={o.id} className="extra" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><div><Link className="link" href={`/order/?id=${o.id}`}><b>{o.number}</b></Link> <span className="num">{money(o.total)}</span>, {STATUS[o.status].toLowerCase()}{o.paidAt ? ', paid' : ', not paid'}<p className="small quiet">{when(o.createdAt)}. {o.email}. {o.address.name}, {o.address.city}, {countryName(o.address.country)}</p><p className="small">{o.lines.map((l) => `${l.qty} × ${l.name}${l.detail ? ` (${l.detail})` : ''}`).join(', ')}</p></div>
      <div className="acts" style={{ flexWrap: 'wrap', justifyContent: 'end' }}>{NEXT_STATUS[o.status].includes('shipped') && <input className="input slim" placeholder="Tracking number" aria-label={`Tracking number for ${o.number}`} value={track[o.id] ?? ''} onChange={(e) => setTrack({ ...track, [o.id]: e.target.value })} />}{NEXT_STATUS[o.status].map((s) => <button type="button" key={s} className={s === 'cancelled' ? 'btn line' : 'btn'} style={{ minHeight: '2.5rem' }} onClick={() => move(o, s)}>{s === 'cancelled' && sure === o.id ? (o.paidAt && o.payment === 'card' ? `Refund ${money(o.total)} and cancel?` : 'Yes, cancel it') : VERB[s]}</button>)}</div></li>)}</ul>}</>;
}
function Stock() {
  const { data, setData } = useList<Variant>('/admin/variants'), [q, setQ] = useState(''), [low, setLow] = useState(false); if (!data) return <Wait />;
  const save = (sku: string, body: object) => api<Variant>('PATCH', `/admin/variants/${sku}`, body).then((v) => { setData(data.map((x) => (x.sku === sku ? v : x))); say('Saved'); }).catch((e: Error) => say(e.message));
  const list = data.filter((v) => (!low || v.stock < 3) && label(v.sku).toLowerCase().includes(q.toLowerCase()));
  return <><div className="acts" style={{ alignItems: 'end', flexWrap: 'wrap' }}><Field label="Find an item" value={q} onChange={(e) => setQ(e.target.value)} /><label className="tick" style={{ paddingBottom: '.9rem' }}><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} />Fewer than 3 left</label></div>
    <div className="tablewrap"><table className="data"><thead><tr><th scope="col">Item</th><th scope="col">In stock</th><th scope="col">Add or remove</th><th scope="col">Price, USD</th></tr></thead><tbody>{list.map((v) => <tr key={v.sku}><td>{label(v.sku)}</td><td className="num">{v.stock}</td>
      <td><form className="acts" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget, n = Number(new FormData(f).get('n')); if (n) void save(v.sku, { addStock: n }).then(() => f.reset()); }}><input className="input" name="n" type="number" step="1" placeholder="+10" aria-label={`Change stock of ${label(v.sku)}`} /><button className="btn line">Apply</button></form></td>
      <td><form className="acts" key={v.price} onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void save(v.sku, { price: Math.round(Number(new FormData(e.currentTarget).get('p')) * 100) }); }}><input className="input num" name="p" type="number" step="0.01" min="0.01" defaultValue={(v.price / 100).toFixed(2)} aria-label={`Price of ${label(v.sku)}`} /><button className="btn line">Save</button></form></td></tr>)}</tbody></table></div></>;
}
function Promos() {
  const { data, load } = useList<Promo>('/admin/promos'), [kind, setKind] = useState('percent'), [error, setError] = useState('');
  const add = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget, d = new FormData(f), n = Number(d.get('value')), uses = Number(d.get('max')), end = String(d.get('ends')); void api('POST', '/admin/promos', { code: d.get('code'), percent: kind === 'percent' ? n : null, amount: kind === 'amount' ? Math.round(n * 100) : null, minSubtotal: Math.round(Number(d.get('min')) * 100), maxUses: uses || null, endsAt: end ? `${end}T23:59:59Z` : null }).then(() => { setError(''); f.reset(); void load(); }).catch((x: Error) => setError(x.message)); };
  return <><form className="form" style={{ maxWidth: '40rem' }} onSubmit={add}><h2 className="t3">New code</h2><div className="pairs"><Field label="Code" name="code" required /><label className="field"><span>Type</span><select className="input" value={kind} onChange={(e) => setKind(e.target.value)}><option value="percent">Percent off</option><option value="amount">Dollars off</option></select></label><Field label={kind === 'percent' ? 'Percent' : 'Dollars'} name="value" type="number" min="1" required /><Field label="Minimum spend, USD" name="min" type="number" min="0" defaultValue="0" /><Field label="How many times (optional)" name="max" type="number" min="1" /><Field label="Last day (optional)" name="ends" type="date" /></div>{error && <p className="note bad" role="alert">{error}</p>}<div><button className="btn">Create code</button></div></form>
    {!data ? <Wait /> : <div className="tablewrap"><table className="data"><thead><tr>{['Code', 'Saving', 'Minimum', 'Used', 'Ends', ''].map((h) => <th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{data.map((p) => <tr key={p.code}><td>{p.code}</td><td>{p.percent ? `${p.percent}%` : money(p.amount!)}</td><td>{money(p.minSubtotal)}</td><td>{p.uses}{p.maxUses ? ` of ${p.maxUses}` : ''}</td><td>{p.endsAt ? when(p.endsAt) : 'Never'}</td><td>{p.active ? <button type="button" className="link" onClick={() => void api('DELETE', `/admin/promos/${p.code}`).then(load)}>Stop</button> : 'Stopped'}</td></tr>)}</tbody></table></div>}</>;
}
function Reviews() {
  const { data, load } = useList<Rev>('/admin/reviews'); if (!data) return <Wait />; if (!data.length) return <p className="quiet">No reviews yet.</p>;
  return <ul className="extras">{data.map((r) => <li key={r.id} className="extra" style={{ gridTemplateColumns: '1fr auto' }}><div><b>{r.rating}/5, {r.title}</b><p className="small quiet">{r.productId}</p><p>{r.body}</p></div><button type="button" className="btn line" onClick={() => void api('PATCH', `/admin/reviews/${r.id}`, { hidden: !r.hidden }).then(load)}>{r.hidden ? 'Show' : 'Hide'}</button></li>)}</ul>;
}
