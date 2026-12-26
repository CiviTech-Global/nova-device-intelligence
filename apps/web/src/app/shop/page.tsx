import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Listing, Unfiltered } from '@/components/catalogue';
export const metadata: Metadata = { title: 'Everything in the shop' };
export default () => <><div className="wrap pagehead"><h1 className="t2">Everything in the shop</h1></div><Suspense fallback={<Unfiltered />}><Listing /></Suspense></>;
