import type { Metadata } from 'next';
import { Account } from '@/components/account';
export const metadata: Metadata = { title: 'Your account', robots: { index: false } };
export default () => <><div className="wrap pagehead"><h1 className="t2">Your account</h1></div><Account /></>;
