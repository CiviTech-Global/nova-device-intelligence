import type { Metadata } from 'next';
import { Admin } from '@/components/admin';
export const metadata: Metadata = { title: 'Shop admin', robots: { index: false } };
export default () => <><div className="wrap pagehead"><h1 className="t2">Shop admin</h1></div><Admin /></>;
