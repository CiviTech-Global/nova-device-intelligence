import type { Metadata } from 'next';
import { Wishlist } from '@/components/compare';
export const metadata: Metadata = { title: 'Your wishlist', robots: { index: false } };
export default () => <><div className="wrap pagehead"><h1 className="t2">Your wishlist</h1></div><Wishlist /></>;
