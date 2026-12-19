import type { Metadata } from 'next';
import Link from 'next/link';
import { Info } from 'lucide-react';
import GeneratorWizard from '@/components/generator/GeneratorWizard';
import { getCategories, getCreditSummary } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import type { CreditSummary } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Generator reklamacji AI – napisz pismo w kilka minut',
  description:
    'Opisz problem, wybierz rodzaj sprawy i wygeneruj profesjonalną reklamację z podstawą prawną. Bezpłatna analiza wstępna, PDF i DOCX po potwierdzeniu płatności.',
  alternates: { canonical: '/generator' },
};

const ZERO: CreditSummary = { complaint: 0, response: 0, appeal: 0, ocr: 0, docx: false, pdf: false };

export default async function GeneratorPage({ searchParams }: { searchParams: Promise<{ kategoria?: string }> }) {
  const { kategoria } = await searchParams;
  const categories = await getCategories(true);
  const user = await getCurrentUser();
  const credits = user ? await getCreditSummary(user.id) : ZERO;
  const aiConfigured = Boolean(process.env.OPENAI_API_KEY);

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Generator reklamacji AI</span>
          <h1>Napisz reklamację, która wygląda profesjonalnie</h1>
          <p>Odpowiedz na kilka pytań. Przygotujemy pismo z Twoimi danymi, żądaniem i zweryfikowaną podstawą prawną. Analiza wstępna jest bezpłatna — płacisz dopiero za gotowy dokument.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 36, paddingBottom: 64 }}>
        <div className="wrap">
          {!aiConfigured && (
            <div className="alert alert-info mb-5">
              <Info size={18} />
              <span>
                <strong>Tryb szablonowy.</strong> Model AI nie jest jeszcze skonfigurowany na tym serwerze, więc analizy i pisma powstają z przygotowanych szablonów i zweryfikowanej bazy prawnej. Pełne AI włączysz, dodając klucz <code>OPENAI_API_KEY</code> w konfiguracji serwera. <Link href="/informacja-o-ai" className="link">Więcej o działaniu AI</Link>.
              </span>
            </div>
          )}
          <GeneratorWizard categories={categories} user={user} credits={credits} initialCategory={kategoria || ''} aiConfigured={aiConfigured} />
        </div>
      </section>
    </>
  );
}
