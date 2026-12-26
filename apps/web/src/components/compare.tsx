'use client';
import Link from 'next/link';
import { productById } from '@nova/shared';
import { addToBag, set, toggleCompare, useStore } from '@/lib/store';
import { defaultSku, Price, Shot, useFrom, useStock } from './product';
import type { ProductView } from '@nova/shared';

type Num = [label: string, pick: (p: ProductView) => number | undefined, better: 'more' | 'less'];
const NUMS: Num[] = [['Screen', (p) => p.facts.screen, 'more'], ['Refresh rate', (p) => p.facts.hz, 'more'], ['Battery', (p) => p.facts.battery, 'more'], ['Weight', (p) => p.facts.weight, 'less']];
const UNIT: Record<string, (n: number) => string> = { Screen: (n) => `${n} in`, 'Refresh rate': (n) => `${n} Hz`, Battery: (n) => `${n.toLocaleString('en-US')} mAh`, Weight: (n) => `${n} g` };

export function Compare() {
  const ids = useStore((s) => s.compare), ready = useStore((s) => s.ready), ps = ids.map((id) => productById(id)!);
  if (!ready) return <div className="wrap"><div className="bone" style={{ height: '24rem', marginBottom: '6rem' }} /></div>;
  if (!ps.length) return <div className="wrap"><div className="empty"><p className="t3">You haven’t picked anything yet.</p><p className="quiet">Tick Compare under up to four products and they’ll line up here.</p><Link className="btn" href="/phones/">Choose phones</Link></div></div>;
  const nums = NUMS.filter(([, pick]) => ps.some((p) => pick(p) !== undefined)), rows = [...new Set(ps.flatMap((p) => p.specs.flatMap(([g, r]) => r.map(([k]) => `${g}|${k}`))))].filter((r) => !['Display|Refresh rate', 'Battery|Capacity', 'Body|Weight', 'Body|Water resistance'].includes(r));
  const cell = (p: ProductView, r: string) => { const [g, k] = r.split('|'); return p.specs.find((s) => s[0] === g)?.[1].find((x) => x[0] === k)?.[1]; };
  return (
    <div className="wrap cmp" tabIndex={0} role="group" aria-label="Comparison table, scroll sideways"><table style={{ '--n': ps.length } as React.CSSProperties}>
      <thead><tr><td style={{ width: '9rem' }} />{ps.map((p) => <th key={p.id} scope="col"><span className="plate"><Shot p={p} finish={p.finishes[0]!.id} shot={p.shots[0]!} sizes="25vw" decorative /></span><h2><Link href={`/shop/${p.id}/`}>{p.name}</Link></h2><button type="button" className="link small quiet" onClick={() => toggleCompare(p.id)} aria-label={`Remove ${p.name}`}>Remove</button></th>)}</tr></thead>
      <tbody>
        <tr><th scope="row">Price</th>{ps.map((p) => <Cost key={p.id} p={p} />)}</tr>
        {nums.map(([n, pick, better]) => { const v = ps.map(pick), known = v.filter((x) => x !== undefined), top = better === 'more' ? Math.max(...known) : Math.min(...known), clear = known.length > 1 && known.filter((x) => x === top).length === 1; return <tr key={n}><th scope="row">{n}</th>{ps.map((p, i) => <td key={p.id} className={clear && v[i] === top ? 'num best' : 'num'}>{v[i] === undefined ? <span className="quiet">Not published</span> : UNIT[n]!(v[i]!)}{clear && v[i] === top && <span className="small now"> {n === 'Screen' ? 'Largest' : n === 'Weight' ? 'Lightest' : n === 'Battery' ? 'Largest' : 'Fastest'}</span>}</td>)}</tr>; })}
        <tr><th scope="row">Water resistance</th>{ps.map((p) => <td key={p.id}>{p.facts.water ?? <span className="quiet">None stated</span>}</td>)}</tr>
        {rows.map((r) => <tr key={r}><th scope="row">{r.split('|').join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase())}</th>{ps.map((p) => <td key={p.id}>{cell(p, r) ?? <span className="quiet">Not listed</span>}</td>)}</tr>)}
        <tr><th scope="row">Colours</th>{ps.map((p) => <td key={p.id}>{p.finishes.map((f) => f.name).join(', ')}</td>)}</tr>
      </tbody></table>
      <p style={{ marginTop: '1.5rem' }}><button type="button" className="link" onClick={() => set({ compare: [] })}>Clear comparison</button></p></div>
  );
}
function Cost({ p }: { p: ProductView }) { const { now, was, soldOut } = useFrom(p), stock = useStock(defaultSku(p)); return <td><p style={{ marginBottom: '.75rem' }}><Price now={now} was={was} /></p>{p.options.length > 1 || p.finishes.length > 1 ? <Link className="btn line" href={`/shop/${p.id}/`}>{soldOut ? 'Sold out' : 'Choose'}</Link> : <button type="button" className="btn line" disabled={stock === 0} onClick={() => addToBag(defaultSku(p))}>Add</button>}</td>; }

export function Wishlist() {
  const ids = useStore((s) => s.wishlist), ready = useStore((s) => s.ready);
  if (!ready) return <div className="wrap grid" style={{ paddingBottom: '6rem' }}>{[1, 2, 3, 4].map((n) => <div key={n} className="plate bone" />)}</div>;
  if (!ids.length) return <div className="wrap"><div className="empty"><p className="t3">Nothing saved yet.</p><p className="quiet">Tap the heart on anything you want to come back to.</p><Link className="btn" href="/shop/">See everything</Link></div></div>;
  return <div className="wrap grid" style={{ paddingBottom: '6rem' }}>{ids.map((id) => <WishCard key={id} id={id} />)}</div>;
}
import { Card } from './product';
const WishCard = ({ id }: { id: string }) => <Card p={productById(id)!} morph />;
