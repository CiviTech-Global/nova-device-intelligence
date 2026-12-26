'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { products, type ProductView } from '@nova/shared';
import { search } from '@/lib/browse';
import { set, useStore } from '@/lib/store';
import { Modal } from './dialog';
import { Icon } from './icons';
import { Price, Shot, useFrom } from './product';

export function SearchDialog() {
  const open = useStore((s) => s.searchOpen), [q, setQ] = useState(''), [at, setAt] = useState(-1), input = useRef<HTMLInputElement>(null), router = useRouter();
  const typed = useDeferredValue(q).trim(), hits = typed ? search(typed) : products.slice(0, 6), shown = hits.slice(0, 9);
  useEffect(() => { if (open) { input.current?.focus(); input.current?.select(); } }, [open]);
  const close = () => set({ searchOpen: false });
  const go = (href: string) => { close(); router.push(href); };
  return (
    <Modal open={open} onClose={close} label="Search" className="search">
      <div className="wrap">
        <form role="search" onSubmit={(e) => { e.preventDefault(); const h = shown[at]; go(h ? `/shop/${h.id}/` : `/shop/?q=${encodeURIComponent(q.trim())}`); }}>
          <Icon name="search" />
          <input ref={input} type="search" value={q} placeholder="Search phones, tablets, cases" aria-label="Search the shop" maxLength={80} autoComplete="off" spellCheck={false} role="combobox" aria-expanded={shown.length > 0} aria-controls="hits" aria-activedescendant={at >= 0 && shown[at] ? `hit-${at}` : undefined}
            onChange={(e) => { setQ(e.target.value); setAt(-1); }}
            onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt((i) => Math.min(i + 1, shown.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setAt((i) => Math.max(i - 1, -1)); } }} />
          <button type="button" className="icon" aria-label="Close search" onClick={close}><Icon name="close" /></button>
        </form>
        <p className="small quiet" role="status" style={{ paddingTop: '1rem' }}>{!typed ? 'Some places to start' : hits.length ? `${hits.length} ${hits.length === 1 ? 'match' : 'matches'}` : `Nothing matches “${typed}”. Try a brand, a model number or a colour.`}</p>
        <div className="hits" id="hits" role="listbox" aria-label="Suggestions">{shown.map((p, i) => <Hit key={p.id} p={p} id={`hit-${i}`} on={i === at} onGo={close} />)}</div>
        {hits.length > shown.length && <p style={{ paddingBottom: '1.5rem' }}><Link className="link" href={`/shop/?q=${encodeURIComponent(typed)}`} onClick={close}>See all {hits.length}</Link></p>}
      </div>
    </Modal>
  );
}
function Hit({ p, id, on, onGo }: { p: ProductView; id: string; on: boolean; onGo: () => void }) {
  const { now, was } = useFrom(p);
  return <Link className="hit" role="option" aria-selected={on} id={id} href={`/shop/${p.id}/`} onClick={onGo}><span className="plate" style={{ background: 'none' }}><Shot p={p} finish={p.finishes[0]!.id} shot={p.shots[0]!} sizes="64px" decorative /></span><span><b style={{ fontWeight: 560 }}>{p.name}</b><br /><span className="small quiet">{p.brand}</span></span><Price now={now} was={was} /></Link>;
}
