import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, Clock, ExternalLink, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import CategoryIcon from '@/components/Icon';
import { getCategories, getCategory } from '@/lib/db';
import { getRelatedBases, legalEntries, LEGAL_VERIFIED_AT } from '@/lib/legal';
import { GUIDES } from '@/lib/guides';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category || !category.active) return { title: 'Kategoria nie znaleziona' };
  return {
    title: category.seo_title || `${category.name} – wzór i generator pisma`,
    description: category.seo_description || category.description,
    keywords: category.keywords.split(',').map((k) => k.trim()).filter(Boolean),
    alternates: { canonical: `/reklamacje/${category.slug}` },
    openGraph: { title: category.seo_title || category.name, description: category.seo_description || category.description },
  };
}

export default async function CategoryLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category || !category.active) notFound();
  const bases = legalEntries(getRelatedBases(category.slug));
  const others = (await getCategories(true)).filter((c) => c.slug !== category.slug).slice(0, 6);
  const guides = GUIDES.slice(0, 3);
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: category.seo_title || category.name,
    description: category.seo_description || category.description,
    inLanguage: 'pl-PL',
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      <section className="page-hero">
        <div className="wrap">
          <div className="flex items-center gap-2 mb-4">
            <span className="eyebrow eyebrow-light !mb-0 inline-flex items-center gap-2"><CategoryIcon name={category.icon} size={15} /> Reklamacje</span>
          </div>
          <h1>{category.name}</h1>
          <p>{category.intro || category.description}</p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link href={`/generator?kategoria=${category.slug}`} className="btn btn-primary"><FileText size={17} /> Wygeneruj pismo <ArrowRight size={16} /></Link>
            <Link href={`/asystent?kategoria=${category.slug}`} className="btn btn-outline-light"><Sparkles size={16} /> Sprawdź swoje prawa</Link>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 46, paddingBottom: 64 }}>
        <div className="wrap">
          <div className="grid lg:grid-cols-[1fr_340px] gap-8 items-start">
            <div className="grid gap-6">
              <div className="card card-pad">
                <h2 className="text-xl font-extrabold mb-3">Kiedy złożyć reklamację w tej sprawie?</h2>
                <p className="text-[.95rem] leading-[1.75] m-0" style={{ color: 'var(--muted)' }}>{category.description}</p>

                {category.responseDays !== null && category.responseVerified ? (
                  <div className="mt-5 p-4 rounded-2xl flex items-start gap-3" style={{ background: 'var(--green-soft)', border: '1px solid #b7e2c8' }}>
                    <Clock size={20} className="text-[color:var(--green-dark)] mt-0.5 shrink-0" />
                    <div>
                      <b className="text-sm">Termin odpowiedzi: {category.responseDays} dni</b>
                      <p className="text-sm mt-1 mb-1" style={{ color: '#1e4a35', lineHeight: 1.6 }}>{category.responseNote}</p>
                      <small style={{ color: '#3b6b55' }}>Podstawa: {category.responseBasis}. Termin liczy się od dnia otrzymania pisma przez przedsiębiorcę. W kalendarzu wyznaczymy go dopiero po podaniu daty złożenia.</small>
                    </div>
                  </div>
                ) : (
                  <div className="alert alert-warn mt-5">
                    <ShieldCheck size={18} />
                    <span>{category.responseNote || 'Dla tej kategorii nie wyznaczamy automatycznie terminu odpowiedzi. Sprawdź umowę i aktualne przepisy albo zapytaj asystenta.'}</span>
                  </div>
                )}
              </div>

              <div className="card card-pad">
                <h2 className="text-xl font-extrabold mb-3">Możliwe podstawy prawne</h2>
                <div className="grid gap-3">
                  {bases.map((b) => (
                    <div key={b.id} className="legal-mini">
                      <b>{b.title}</b>
                      <span>{b.act}, {b.citation}</span>
                      <p className="text-sm mt-1.5 mb-1.5" style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{b.consumerText}</p>
                      <a href={b.sourceUrl} target="_blank" rel="noopener noreferrer">Źródło: {b.sourceLabel} <ExternalLink size={12} /></a>
                    </div>
                  ))}
                </div>
                <p className="text-xs mt-3 mb-0" style={{ color: 'var(--muted-2)' }}>Stan prawny: {LEGAL_VERIFIED_AT}. Ostateczna kwalifikacja zależy od szczegółów sprawy — aplikacja nie zastępuje porady prawnika.</p>
              </div>

              <div className="card card-pad">
                <h2 className="text-xl font-extrabold mb-3">Co przygotować przed reklamacją?</h2>
                <ul className="grid gap-2.5 m-0 p-0 list-none">
                  {category.checklist.map((c) => (
                    <li key={c} className="flex items-start gap-2.5 text-sm" style={{ color: '#33475b', lineHeight: 1.6 }}>
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[color:var(--green-dark)]" /> <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card card-pad">
                <h2 className="text-xl font-extrabold mb-3">Jakie żądanie możesz wskazać w piśmie?</h2>
                <div className="flex flex-wrap gap-2">
                  {category.claimOptions.map((o) => <span key={o} className="badge badge-neutral !text-[.78rem] !py-1.5 !px-3">{o}</span>)}
                </div>
                <p className="text-sm mt-4 mb-0" style={{ color: 'var(--muted)', lineHeight: 1.65 }}>Nie musisz wybierać jednego sztywnego żądania — w generatorze możesz wybrać propozycję lub wpisać własne słowa. Pismo przygotujemy tak, aby żądanie było jednoznaczne i poparte właściwą podstawą prawną.</p>
              </div>
            </div>

            <aside className="side-stack">
              <div className="side-card dark">
                <h3><FileText size={16} className="text-[color:var(--green-bright)]" /> Gotowe pismo w kilka minut</h3>
                <p>Odpowiedz na kilka pytań. Przygotujemy reklamację z Twoimi danymi, żądaniem i zweryfikowaną podstawą prawną. Analiza wstępna jest bezpłatna.</p>
                <Link href={`/generator?kategoria=${category.slug}`} className="btn btn-primary btn-sm btn-block mt-4">Wygeneruj reklamację <ArrowRight size={15} /></Link>
                <Link href="/przyklad-dokumentu" className="btn btn-outline-light btn-sm btn-block mt-2">Zobacz przykład pisma</Link>
              </div>

              <div className="side-card">
                <h3>Inne rodzaje spraw</h3>
                <div className="grid gap-1.5">
                  {others.map((c) => (
                    <Link key={c.slug} href={`/reklamacje/${c.slug}`} className="flex items-center gap-2.5 text-sm font-semibold py-1.5 hover:text-[color:var(--green-dark)]" style={{ color: 'var(--navy)' }}>
                      <CategoryIcon name={c.icon} size={15} /> {c.name}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="side-card">
                <h3>Powiązane poradniki</h3>
                <div className="grid gap-3">
                  {guides.map((g) => (
                    <Link key={g.slug} href={`/poradniki/${g.slug}`} className="text-sm font-bold leading-snug hover:underline" style={{ color: 'var(--navy)' }}>{g.title}</Link>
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
