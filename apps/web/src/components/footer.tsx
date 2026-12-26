import Link from 'next/link';
import { CATEGORIES } from '@nova/shared';
import { hasApi } from '@/lib/api';
import { Wordmark } from './icons';

export const Footer = () => (
  <footer className="foot-site"><div className="wrap">
    <div className="cols">
      <div><Link href="/" className="mark" aria-label="NOVA, home" style={{ display: 'inline-block' }}><Wordmark /></Link><p className="quiet" style={{ marginTop: '1rem', maxWidth: '34ch' }}>Phones, tablets, watches and the things that go with them.</p></div>
      <nav aria-label="Shop"><h2>Shop</h2><ul>{CATEGORIES.map((c) => <li key={c.id}><Link href={`/${c.id}/`}>{c.name}</Link></li>)}</ul></nav>
      <nav aria-label="Help"><h2>Help</h2><ul>{[['delivery', 'Delivery'], ['returns', 'Returns'], ['warranty', 'Warranty'], ['ordering', 'Ordering and payment'], ['privacy', 'Privacy']].map(([h, n]) => <li key={h}><Link href={`/help/#${h}`}>{n}</Link></li>)}</ul></nav>
      <nav aria-label="More"><h2>More</h2><ul><li><Link href="/compare/">Compare products</Link></li><li><Link href="/wishlist/">Wishlist</Link></li>{hasApi && <li><Link href="/order/">Track an order</Link></li>}<li><Link href="/help/#pictures">About the pictures</Link></li></ul></nav>
    </div>
    <p className="end small quiet">Product names and logos belong to their makers. NOVA is an independent shop.</p>
  </div></footer>
);
