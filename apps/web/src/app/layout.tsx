import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Footer } from '@/components/footer';
import { Header, Shell } from '@/components/shell';
import { asset } from '@/lib/media';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE!;
const description = 'Phones, tablets, watches, earbuds and accessories from Apple, Samsung, Google, OnePlus, Huawei and Honor. Turn them in 3D, compare them, and see full specifications.';
export const metadata: Metadata = {
  metadataBase: new URL(site), title: { default: 'NOVA | Phones, tablets and watches', template: '%s | NOVA' }, description,
  openGraph: { type: 'website', siteName: 'NOVA', title: 'NOVA | Phones, tablets and watches', description, images: [{ url: `${site}/share.jpg`, width: 1200, height: 630, alt: 'iPhone 18 Pro in Burgundy on a red ground' }] },
  twitter: { card: 'summary_large_image' }, icons: { icon: asset('/icon.svg') },
};
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Header /><main id="main" tabIndex={-1} style={{ outline: 'none' }}>{children}</main><Footer /><Shell /></body></html>;
}
