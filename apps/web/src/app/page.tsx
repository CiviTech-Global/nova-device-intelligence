import Link from 'next/link';
import { BRANDS, money, policy, productById, products } from '@nova/shared';
import { Hero, Kit, Scene, TurnItOver } from '@/components/home';
import { Icon } from '@/components/icons';
import { Card } from '@/components/product';
import { Recent } from '@/components/shelves';
import shelf from '@/lib/shelf.json';
import { asset } from '@/lib/media';

const std = policy.delivery[0];
const MAKERS: Record<string, string> = { Apple: 'iPhone, iPad, Apple Watch and AirPods', Samsung: 'Galaxy phones, tablets, watches and buds', Google: 'Pixel 11 Pro', OnePlus: 'OnePlus 15', Huawei: 'Mate 90 Air and Osta O1 Pro', Honor: 'Honor 700 and Choice T20' };

export default function Home() {
  const phones = ['pixel-11-pro', 'galaxy-s26', 'iphone-17', 'oneplus-15', 'iphone-air', 'huawei-mate-90-air', 'honor-700', 'honor-choice-t20'].map((id) => productById(id)!);
  const offers = products.filter((p) => p.was);
  return <>
    <Hero />
    <section className="section" style={{ paddingBottom: 'clamp(3rem,5vw,5rem)' }} aria-labelledby="scale">
      <div className="wrap head"><div><h2 className="t2" id="scale">How big is it, really?</h2><p className="lead quiet">Everything here is drawn at one scale, so you can judge a phone against the one next to it.</p></div></div>
      <div className="shelf" tabIndex={0} role="group" aria-label="Products at one scale, scroll sideways"><ul>{shelf.map((s) => { const p = productById(s.id)!; return <li key={s.id}><Link href={`/shop/${s.id}/${s.finish === p.finishes[0]!.id ? '' : `?finish=${s.finish}`}`} style={{ '--w': s.w, '--h': s.h } as React.CSSProperties}><img src={asset(`/media/shelf/${s.id}.webp`)} alt="" width={Math.round(s.w * 4)} height={Math.round(s.h * 4)} loading="lazy" decoding="async" /><p className="cap">{p.name}<span className="num">{Math.round(s.h)} mm tall</span></p></Link></li>; })}</ul></div>
    </section>
    <section className="section wrap" style={{ paddingTop: 0 }} aria-labelledby="phones">
      <div className="head"><h2 className="t2" id="phones">Phones</h2><Link className="link" href="/phones/">All {products.filter((p) => p.category === 'phones').length} phones</Link></div>
      <div className="grid">{phones.map((p) => <Card key={p.id} p={p} morph />)}</div>
    </section>
    <TurnItOver />
    <section className="section wrap"><Kit /></section>
    <section className="wrap" aria-labelledby="offers" style={{ paddingBottom: 'clamp(4rem,8vw,8.5rem)' }}>
      <div className="head"><h2 className="t2" id="offers">Reduced right now</h2><Link className="link" href="/shop/?offers=1">See offers</Link></div>
      <div className="grid">{offers.map((p) => <Card key={p.id} p={p} />)}</div>
    </section>
    <section className="banner" aria-labelledby="range"><div className="wrap"><h2 className="t2" id="range">Not sure which phone?</h2><p className="lead" style={{ margin: '.75rem 0 1.5rem', maxWidth: '36ch' }}>Tick Compare on up to four and read them side by side.</p><Link className="btn" href="/phones/">Choose phones to compare</Link></div><Scene name="range" alt="Eight phones standing in a row, from the Pixel 11 Pro to the iPhone Air" /></section>
    <section className="section wrap" aria-labelledby="makers">
      <div className="head"><h2 className="t2" id="makers">By maker</h2></div>
      <ul className="makers">{BRANDS.map((b) => <li key={b}><Link href={`/shop/?brand=${b}`}><b>{b}</b><span className="quiet">{MAKERS[b]}</span><Icon name="right" /></Link></li>)}</ul>
    </section>
    <Recent />
    <section className="wrap terms" style={{ paddingBottom: 'clamp(4rem,8vw,8.5rem)' }} aria-label="Buying from NOVA">
      <div><h3 className="t3">Delivery</h3><p className="quiet">{std.detail}. {money(std.price)}, or free from {money(std.freeFrom)}. <Link className="link" href="/help/#delivery">Where we deliver</Link></p></div>
      <div><h3 className="t3">Returns</h3><p className="quiet">Send it back within {policy.returnsDays} days if you change your mind. <Link className="link" href="/help/#returns">How to return</Link></p></div>
      <div><h3 className="t3">Warranty</h3><p className="quiet">{policy.warrantyMonths} months on every device. <Link className="link" href="/help/#warranty">What it covers</Link></p></div>
      <div><h3 className="t3">Straight facts</h3><p className="quiet">Every product page says where its specifications came from.</p></div>
    </section>
  </>;
}
