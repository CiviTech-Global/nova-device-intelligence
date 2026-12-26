'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, productById, products } from '@nova/shared';
import { hasApi } from '@/lib/api';
import { boot, set, toggleCompare, useStore } from '@/lib/store';
import { BagDrawer } from './bag';
import { Modal } from './dialog';
import { Icon, Wordmark } from './icons';
import { Shot } from './product';
import { SearchDialog } from './search';

const Count = ({ n, what }: { n: number; what: string }) => (n ? <span className="count num" key={n}>{n}<span className="sr"> {what}</span></span> : null);

export function Header() {
  const [moved, setMoved] = useState(false), [mega, setMega] = useState(false), [menu, setMenu] = useState(false), path = usePathname(), nav = useRef<HTMLElement>(null);
  const items = useStore((s) => s.cart.reduce((n, l) => n + l.qty, 0)), wishes = useStore((s) => s.wishlist.length), unread = useStore((s) => s.me?.unread ?? 0), user = useStore((s) => s.me?.user);
  useEffect(() => { const f = () => setMoved(scrollY > 8); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => { setMega(false); setMenu(false); }, [path]);
  useEffect(() => {
    if (!mega) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMega(false); nav.current?.querySelector('button')?.focus(); } }, out = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) setMega(false); };
    addEventListener('keydown', key); addEventListener('pointerdown', out); return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', out); };
  }, [mega]);
  const links = [['/phones/', 'Phones'], ['/tablets/', 'Tablets'], ['/watches/', 'Watches'], ['/earbuds/', 'Earbuds'], ['/shop/?offers=1', 'Offers']] as const;
  return (
    <header className={`bar${moved || mega ? ' moved' : ''}`} ref={nav}>
      <div className="wrap">
        <button type="button" className="icon only-small" aria-label="Open menu" onClick={() => setMenu(true)} style={{ marginInlineStart: '-.65rem' }}><Icon name="menu" /></button>
        <Link href="/" className="mark" aria-label="NOVA, home"><Wordmark /></Link>
        <nav className="nav" aria-label="Main">
          <div><button type="button" aria-expanded={mega} aria-controls="mega" onClick={() => setMega(!mega)}>Shop <Icon name="down" /></button></div>
          {links.map(([href, name]) => <div key={href}><Link href={href} aria-current={path === href ? 'page' : undefined}>{name}</Link></div>)}
        </nav>
        <div className="tools">
          <button type="button" className="icon" aria-label="Search" onClick={() => set({ searchOpen: true })}><Icon name="search" /></button>
          <Link className="icon" href="/wishlist/" aria-label="Wishlist"><Icon name="heart" /><Count n={wishes} what="saved" /></Link>
          {hasApi && <Link className="icon" href="/account/" aria-label={user ? 'Your account' : 'Sign in'}><Icon name="user" /><Count n={unread} what="new messages" /></Link>}
          <button type="button" className="icon" aria-label="Bag" onClick={() => set({ bagOpen: true })}><Icon name="bag" /><Count n={items} what="in your bag" /></button>
        </div>
      </div>
      <div id="mega" className={`mega${mega ? ' open' : ''}`}>
        <ul className="wrap">{CATEGORIES.map((c) => { const p = c.id === 'phones' ? productById('pixel-11-pro')! : c.id === 'cases' ? productById('iphone-17-silicone-case')! : products.find((x) => x.category === c.id)!; return <li key={c.id}><Link href={`/${c.id}/`}><span className="plate"><Shot p={p} finish={p.finishes[0]!.id} shot={p.shots[0]!} sizes="15vw" decorative /></span>{c.name}</Link></li>; })}</ul>
      </div>
      <Modal open={menu} onClose={() => setMenu(false)} label="Menu" className="drawer left">
        <header><Wordmarked /><button type="button" className="icon" aria-label="Close menu" onClick={() => setMenu(false)}><Icon name="close" /></button></header>
        <nav className="body bigmenu" aria-label="Menu">
          {[...CATEGORIES.map((c) => [`/${c.id}/`, c.name]), ['/shop/?offers=1', 'Offers'], ['/compare/', 'Compare'], ...(hasApi ? [['/account/', user ? 'Your account' : 'Sign in']] : []), ['/help/', 'Delivery, returns and help']].map(([h, n]) => <Link key={h} href={h!} onClick={() => setMenu(false)}>{n}</Link>)}
        </nav>
      </Modal>
    </header>
  );
}
const Wordmarked = () => <span className="mark"><Wordmark /></span>;

function CompareBar() {
  const ids = useStore((s) => s.compare), path = usePathname();
  if (!ids.length || path.startsWith('/compare') || path.startsWith('/checkout') || path.startsWith('/admin')) return null;
  return <aside className="cmpbar" aria-label="Products to compare"><div className="wrap"><ul>{ids.map((id) => { const p = productById(id)!; return <li key={id}><button type="button" className="plate dark" aria-label={`Remove ${p.name} from comparison`} onClick={() => toggleCompare(id)}><Shot p={p} finish={p.finishes[0]!.id} shot={p.shots[0]!} sizes="48px" decorative /></button></li>; })}</ul>
    <button type="button" className="small link wide-only" onClick={() => set({ compare: [] })}>Clear</button><Link href="/compare/" className="btn light">{ids.length < 2 ? 'Pick one more' : `Compare ${ids.length}`}</Link></div></aside>;
}
function Toast() { const t = useStore((s) => s.toast); return <div role="status">{t && <p className="toast" key={t.id}>{t.text}</p>}</div>; }

export function Shell() {
  const path = usePathname();
  useEffect(boot, []);
  // Eased wheel scrolling, only for a mouse and only for people who haven't asked for less motion.
  useEffect(() => {
    if (!matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    let stop = () => {}, gone = false;
    void import('lenis').then(({ default: Lenis }) => { if (gone) return; const l = new Lenis({ autoRaf: true, lerp: .14, anchors: true }); stop = () => l.destroy(); });
    return () => { gone = true; stop(); };
  }, [path]);
  return <><BagDrawer /><SearchDialog /><CompareBar /><Toast /></>;
}
