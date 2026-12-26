import type { Metadata } from 'next';
import { Compare } from '@/components/compare';
export const metadata: Metadata = { title: 'Side by side' };
export default () => <><div className="wrap pagehead"><h1 className="t2">Side by side</h1></div><Compare /></>;
