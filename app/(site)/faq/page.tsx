import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { getFaqs } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Najczęstsze pytania (FAQ)',
  description: 'Odpowiedzi na pytania o reklamacje, prawa konsumenta, działanie AI, płatności, bezpieczeństwo danych i pakiety w Reklamator AI.',
  alternates: { canonical: '/faq' },
};

export default async function FaqPage() {
  const faqs = await getFaqs(true);
  const groups = Array.from(new Set(faqs.map((f) => f.category)));
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <section className="page-hero">
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Pomoc</span>
          <h1>Najczęstsze pytania</h1>
          <p>Krótko i konkretnie o reklamacjach, działaniu AI, płatnościach i ochronie danych. Nie znalazłeś odpowiedzi? Napisz do nas.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <div className="wrap" style={{ maxWidth: 900 }}>
          {faqs.length === 0 && (
            <div className="card card-pad text-center">
              <HelpCircle size={28} className="mx-auto mb-3 text-[color:var(--green-dark)]" />
              <p className="m-0" style={{ color: 'var(--muted)' }}>Brak opublikowanych pytań. Administrator może dodać je w panelu.</p>
            </div>
          )}
          {groups.map((g) => (
            <div key={g} className="mb-10">
              <h2 className="text-xl font-extrabold mb-4 flex items-center gap-2"><span className="badge badge-green">{g}</span></h2>
              <div className="faq-list">
                {faqs.filter((f) => f.category === g).map((f, i) => (
                  <details key={f.id} className="faq-item" open={g === groups[0] && i === 0}>
                    <summary><span>{f.question}</span><ChevronDown size={18} className="chev" /></summary>
                    <div className="faq-answer">{f.answer}</div>
                  </details>
                ))}
              </div>
            </div>
          ))}
          <div className="card card-pad text-center mt-8" style={{ background: 'var(--navy)' }}>
            <h3 className="text-white font-bold text-lg mb-2">Nie znalazłeś odpowiedzi?</h3>
            <p className="text-sm mb-4" style={{ color: '#b9c9d8' }}>Napisz do nas przez formularz kontaktowy. Odpowiemy tak szybko, jak to możliwe.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/kontakt" className="btn btn-primary btn-sm">Formularz kontaktowy</Link>
              <Link href="/poradniki" className="btn btn-outline-light btn-sm">Poradniki konsumenckie</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
