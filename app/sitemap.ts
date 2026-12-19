import type { MetadataRoute } from 'next';
import { getCategories } from '@/lib/db';
import { GUIDES } from '@/lib/guides';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const now = new Date();
  const staticPaths: { path: string; priority: number; freq: 'daily' | 'weekly' | 'monthly' | 'yearly' }[] = [
    { path: '/', priority: 1, freq: 'weekly' },
    { path: '/generator', priority: 0.95, freq: 'weekly' },
    { path: '/asystent', priority: 0.85, freq: 'weekly' },
    { path: '/cennik', priority: 0.9, freq: 'monthly' },
    { path: '/poradniki', priority: 0.8, freq: 'weekly' },
    { path: '/przyklad-dokumentu', priority: 0.7, freq: 'monthly' },
    { path: '/faq', priority: 0.7, freq: 'monthly' },
    { path: '/kontakt', priority: 0.5, freq: 'monthly' },
    { path: '/zglos-blad', priority: 0.4, freq: 'monthly' },
    { path: '/regulamin', priority: 0.3, freq: 'yearly' },
    { path: '/polityka-prywatnosci', priority: 0.3, freq: 'yearly' },
    { path: '/informacja-o-ai', priority: 0.4, freq: 'monthly' },
  ];
  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${base}${p.path}`,
    lastModified: now,
    changeFrequency: p.freq,
    priority: p.priority,
  }));
  const categories = await getCategories(true);
  for (const c of categories) {
    entries.push({ url: `${base}/reklamacje/${c.slug}`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 });
  }
  for (const g of GUIDES) {
    entries.push({ url: `${base}/poradniki/${g.slug}`, lastModified: now, changeFrequency: 'monthly', priority: 0.65 });
  }
  return entries;
}
