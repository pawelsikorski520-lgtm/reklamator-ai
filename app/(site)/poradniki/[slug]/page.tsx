import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import GuideBody from '@/components/GuideBody';
import { GUIDES, getGuide } from '@/lib/guides';

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return { title: 'Poradnik nie znaleziony' };
  return {
    title: guide.title,
    description: guide.excerpt,
    alternates: { canonical: `/poradniki/${guide.slug}` },
    openGraph: { title: guide.title, description: guide.excerpt, type: 'article' },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();
  const related = GUIDES.filter((g) => g.slug !== guide.slug && g.category === guide.category).concat(GUIDES.filter((g) => g.slug !== guide.slug && g.category !== guide.category)).slice(0, 3);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.excerpt,
    dateModified: '2026-12-19',
    inLanguage: 'pl-PL',
    author: { '@type': 'Organization', name: 'Reklamator AI' },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <section className="page-hero" style={{ paddingBottom: 44 }}>
        <div className="wrap" style={{ maxWidth: 860 }}>
          <Link href="/poradniki" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[color:var(--green-bright)] mb-4"><ArrowLeft size={14} /> Poradniki</Link>
          <h1 style={{ fontSize: 'clamp(1.9rem, 4vw, 2.9rem)' }}>{guide.title}</h1>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 !text-sm">{guide.excerpt}</p>
          <div className="flex flex-wrap items-center gap-3 mt-4 text-xs" style={{ color: '#b9c9d8' }}>
            <span className="badge badge-green">{guide.category}</span>
            <span className="inline-flex items-center gap-1"><Clock size={13} /> {guide.readTime} czytania</span>
            <span>Aktualizacja: {guide.updated}</span>
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40, paddingBottom: 64 }}>
        <div className="wrap" style={{ maxWidth: 1180 }}>
          <div className="guide-layout">
            <article className="card card-pad guide-article">
              <GuideBody content={guide.content} />
              <div className="alert alert-neutral mt-8">
                <ShieldCheck size={18} />
                <span>Poradnik ma charakter informacyjny i nie stanowi porady prawnej. Stan prawny: 19 grudnia 2026 r. W sprawach nietypowych skonsultuj się z prawnikiem lub rzecznikiem konsumentów.</span>
              </div>
            </article>
            <aside className="side-stack">
              <div className="side-card dark">
                <h3><ShieldCheck size={16} className="text-[color:var(--green-bright)]" /> Potrzebujesz gotowego pisma?</h3>
                <p>Generator przygotuje reklamację z Twoimi danymi, żądaniem i właściwą podstawą prawną. Analiza wstępna jest bezpłatna.</p>
                <Link href="/generator" className="btn btn-primary btn-sm btn-block mt-4">Napisz pismo z AI <ArrowRight size={15} /></Link>
                <Link href="/asystent" className="btn btn-outline-light btn-sm btn-block mt-2">Zapytaj asystenta</Link>
              </div>
              <div className="side-card">
                <h3>Powiązane poradniki</h3>
                <div className="grid gap-3">
                  {related.map((g) => (
                    <div key={g.slug}>
                      <Link href={`/poradniki/${g.slug}`} className="text-sm font-bold leading-snug hover:underline" style={{ color: 'var(--navy)' }}>{g.title}</Link>
                      <div className="text-xs mt-1" style={{ color: 'var(--muted-2)' }}>{g.readTime} · {g.category}</div>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
