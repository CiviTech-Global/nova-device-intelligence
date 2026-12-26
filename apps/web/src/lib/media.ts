import type { Shot } from '@nova/shared';

export const BASE = process.env.NEXT_PUBLIC_BASE ?? '';
export const asset = (path: string) => `${BASE}${path}`;

export function shotSources(pid: string, finish: string, shot: Shot) {
  const at = (w: number, ext = 'avif') => asset(`/media/${pid}/${finish}-${shot}-${w}.${ext}`);
  return { avif: [400, 800, 1200].map((w) => `${at(w)} ${w}w`).join(', '), full: at(1200), fallback: at(800, 'webp') };
}
/** Side views were photographed in the first finish only. */
export const shotFinish = (finishes: { id: string }[], finish: string, shot: Shot) => (shot === 'side' ? finishes[0]!.id : finish);

export const SHOT_NAMES: Record<Shot, string> = { pair: 'back and front', back: 'back', front: 'front', detail: 'close up', side: 'side', angle: 'at an angle', open: 'case open' };
