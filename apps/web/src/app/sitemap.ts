import type { MetadataRoute } from 'next';
import { CATEGORIES, products } from '@nova/shared';
export const dynamic = 'force-static';
export default (): MetadataRoute.Sitemap => ['/', '/shop/', '/help/', ...CATEGORIES.map((c) => `/${c.id}/`), ...products.map((p) => `/shop/${p.id}/`)].map((p) => ({ url: process.env.NEXT_PUBLIC_SITE + p }));
