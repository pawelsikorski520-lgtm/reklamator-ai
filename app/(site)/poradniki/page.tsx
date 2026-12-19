import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { GUIDES } from '@/lib/guides';

export const metadata: Metadata = {
  title: 'Poradniki konsumenckie – reklamacje i prawa konsumenta',
  description: 'Praktyczne poradniki o reklamacjach: towary wadliwe, zwroty z internetu, remonty, wycieczki, przesyłki, operatorzy i instytucje finansowe.',
  alternates: { canonical: '/poradniki' },
};

export default function GuidesPage() {
  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Baza wiedzy</span>
          <h1>Poradniki konsumenckie</h1>
          <p>Zrozum swoje prawa, zanim napiszesz pismo. Praktyczne wyjaśnienia oparte na aktualnych przepisach — bez prawniczego żargonu.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <div className="wrap">
          <div className="guides-grid">
            {GUIDES.map((g) => (
              <article key={g.slug} className="guide-card">
                <div className="flex items-center gap-2 mb-3">
                  <span className="badge badge-green"><BookOpen size={12} /> {g.category}</span>
                  <span className="text-xs inline-flex items-center gap-1" style={{ color: 'var(--muted-2)' }}><Clock size={12} /> {g.readTime}</span>
                </div>
                <h2><Link href={`/poradniki/${g.slug}`}>{g.title}</Link></h2>
                <p>{g.excerpt}</p>
                <div className="mt-auto pt-2">
                  <Link href={`/poradniki/${g.slug}`} className="link text-sm inline-flex items-center gap-1">Czytaj poradnik <ArrowRight size={14} /></Link>
                </div>
              </article>
            ))}
          </div>
          <div className="card card-pad text-center mt-10" style={{ background: 'var(--paper)' }}>
            <h3 className="text-lg font-extrabold mb-2">Wolisz, żebyśmy napisali pismo za Ciebie?</h3>
            <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>Opisz sprawę w generatorze. Bezpłatnie sprawdzisz swoje prawa i zobaczysz, jakie pismo możemy przygotować.</p>
            <Link href="/generator" className="btn btn-primary">Przejdź do generatora <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
