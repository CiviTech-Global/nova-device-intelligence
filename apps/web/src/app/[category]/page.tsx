import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CATEGORIES } from '@nova/shared';
import { Listing, Unfiltered } from '@/components/catalogue';

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => CATEGORIES.map((c) => ({ category: c.id }));
const find = async ({ params }: Props) => { const { category } = await params; return CATEGORIES.find((c) => c.id === category)!; };
export async function generateMetadata(p: Props): Promise<Metadata> { const c = await find(p); return { title: c.name, description: c.blurb }; }
export default async function CategoryPage(props: Props) {
  const c = await find(props);
  return <><div className="wrap pagehead"><h1 className="t2">{c.name}</h1><p className="lead quiet">{c.blurb}</p></div><Suspense fallback={<Unfiltered category={c.id} />}><Listing category={c.id} /></Suspense></>;
}
