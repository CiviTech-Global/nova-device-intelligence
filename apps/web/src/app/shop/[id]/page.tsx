import type { Metadata } from 'next';
import { CATEGORIES, productById, products } from '@nova/shared';
import { Crumbs } from '@/components/catalogue';
import { ProductPage } from '@/components/product-page';
import { Recent, Row } from '@/components/shelves';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ id: p.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = productById((await params).id)!, img = `${process.env.NEXT_PUBLIC_SITE}/media/${p.id}/${p.finishes[0]!.id}-${p.shots[0]}-800.webp`;
  return { title: p.name, description: `${p.line} ${p.description}`, openGraph: { title: p.name, description: p.line, images: [{ url: img, width: 800, height: 800, alt: p.name }] } };
}
export default async function Page({ params }: Props) {
  const p = productById((await params).id)!, c = CATEGORIES.find((x) => x.id === p.category)!;
  const similar = products.filter((x) => x.category === p.category && x.id !== p.id).sort((a, b) => Math.abs(a.options[0]!.price - p.options[0]!.price) - Math.abs(b.options[0]!.price - p.options[0]!.price)).slice(0, 4);
  const more = similar.length >= 2 ? similar : products.filter((x) => x.category !== p.category && x.goesWith.includes(p.id)).slice(0, 4);
  return <><div className="wrap"><Crumbs trail={[['Home', '/'], [c.name, `/${c.id}/`], [p.name]]} /></div><ProductPage p={p} />
    <section className="wrap section specs" aria-labelledby="specs"><div><h2 className="t2" id="specs">Specifications</h2>{p.sources.length > 0 && <p className="small quiet" style={{ marginTop: '1rem' }}>Sources: {p.sources.map(([n, u], i) => <span key={u}>{i > 0 && ', '}<a className="link" href={u} rel="noopener noreferrer nofollow" target="_blank">{n}</a></span>)}</p>}</div>
      <table>{p.specs.map(([g, rows]) => <tbody key={g}><tr><th scope="rowgroup" colSpan={2}>{g}</th></tr>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>)}</table></section>
    {more.length > 0 && <Row title={similar.length >= 2 ? `Other ${c.name.toLowerCase()}` : 'Made to go with'} items={more} />}<Recent except={p.id} /></>;
}
