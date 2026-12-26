import type { Metadata } from 'next';
import { Checkout } from '@/components/checkout';
export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };
export default () => <><div className="wrap pagehead"><h1 className="t2">Checkout</h1></div><Checkout /></>;
