'use client';
import { productById, type ProductView } from '@nova/shared';
import { useStore } from '@/lib/store';
import { Card } from './product';

export function Recent({ except }: { except?: string }) {
  const ids = useStore((s) => s.recent).filter((id) => id !== except).slice(0, 4);
  if (!ids.length) return null;
  return <Row title="You looked at" items={ids.map((id) => productById(id)!)} />;
}
export const Row = ({ title, items }: { title: string; items: ProductView[] }) => <section className="wrap" style={{ paddingBottom: 'clamp(4rem,8vw,8.5rem)' }}><div className="head"><h2 className="t2">{title}</h2></div><div className="grid">{items.map((p) => <Card key={p.id} p={p} compare={false} />)}</div></section>;
