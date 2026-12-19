import type { Metadata } from 'next';
import AssistantChat from '@/components/assistant/AssistantChat';
import { getCategories } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Asystent praw konsumenta – sprawdź swoje prawa',
  description:
    'Opisz sytuację i sprawdź, jakie masz prawa jako konsument. Asystent AI wyjaśnia prostym językiem, wskazuje zweryfikowane podstawy prawne i podpowiada kolejne kroki.',
  alternates: { canonical: '/asystent' },
};

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ kategoria?: string }> }) {
  const { kategoria } = await searchParams;
  const categories = await getCategories(true);
  const aiConfigured = Boolean(process.env.OPENAI_API_KEY);
  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 44 }}>
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Inteligentny asystent praw konsumenta</span>
          <h1>Sprawdź swoje prawa, zanim napiszesz pismo</h1>
          <p>Opisz sytuację swoimi słowami. Asystent wyjaśni, co możesz zrobić, wskaże możliwe podstawy prawne i pomoże wybrać właściwą drogę reklamacji. Bez prawniczego żargonu.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 34, paddingBottom: 64 }}>
        <div className="wrap">
          <AssistantChat categories={categories} aiConfigured={aiConfigured} initialCategory={kategoria || ''} />
        </div>
      </section>
    </>
  );
}
