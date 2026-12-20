import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, ChevronDown, Info } from 'lucide-react';
import PricingTable from '@/components/PricingTable';
import { getFaqs, getPlans } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cennik – pakiety Asystent, Standard, Premium i PRO',
  description:
    'Reklamator AI: bezpłatna analiza, pakiet Asystent 9,99 zł, Standard 14,99 zł, Premium 29,99 zł i PRO 39,99 zł. Jednorazowa płatność, PDF i DOCX, dostęp po potwierdzeniu płatności.',
  alternates: { canonical: '/cennik' },
};

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; checkout?: string; anulowano?: string }>;
}) {
  const sp = await searchParams;
  const plans = await getPlans(true);
  const faqs = (await getFaqs(true)).filter((f) => f.category === 'Płatności' || f.category === 'Dokumenty').slice(0, 5);
  const user = await getCurrentUser();
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const testMode = false;
  const autoPlan = sp.plan && sp.checkout === '1' && plans.some((p) => p.id === sp.plan && p.id !== 'free') ? sp.plan : null;

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Cennik</span>
          <h1>Prosty cennik. Płacisz raz, bez subskrypcji.</h1>
          <p>Zacznij od bezpłatnej analizy. Gotowe pismo kupisz jednorazowo — dostęp do dokumentu i funkcji pakietu odblokuje się po potwierdzeniu płatności przez operatora.</p>
        </div>
      </section>

      <section className="section pricing-section" style={{ paddingTop: 52 }}>
        <div className="wrap">
          <PricingTable plans={plans} isLoggedIn={Boolean(user)} paymentsConfigured={stripeConfigured} testMode={testMode} autoCheckoutPlan={autoPlan} cancelled={sp.anulowano === '1'} />

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            <div className="card card-pad">
              <h3 className="font-extrabold text-base mb-2">Co dokładnie kupujesz?</h3>
              <p className="text-sm leading-relaxed m-0" style={{ color: 'var(--muted)' }}>Pakiet to dostęp do wygenerowania i pobrania określonej liczby dokumentów oraz wskazanych funkcji AI. Nie jest to subskrypcja — nic nie odnawia się automatycznie.</p>
            </div>
            <div className="card card-pad">
              <h3 className="font-extrabold text-base mb-2">Kiedy odblokuje się dokument?</h3>
              <p className="text-sm leading-relaxed m-0" style={{ color: 'var(--muted)' }}>Dopiero po potwierdzeniu wpłaty (przelew tradycyjny na rachunek Operatora; ewentualnie płatność online, jeśli jest włączona). Nie udostępniamy dokumentów premium „na próbę”. Pakiet jest jednorazowy i nie odnawia się automatycznie.</p>
            </div>
            <div className="card card-pad">
              <h3 className="font-extrabold text-base mb-2">Potrzebujesz faktury?</h3>
              <p className="text-sm leading-relaxed m-0" style={{ color: 'var(--muted)' }}>Historia płatności jest dostępna w panelu. Dane do faktury i dane operatora uzupełnia administrator w ustawieniach aplikacji.</p>
            </div>
            <div className="card card-pad">
              <h3 className="font-extrabold text-base mb-2">Limity funkcji AI</h3>
              <p className="text-sm leading-relaxed m-0" style={{ color: 'var(--muted)' }}>Funkcje AI (pismo, analiza, asystent, odczyt zdjęć) korzystają z zewnętrznego dostawcy i mają limity dzienne oraz krótkotrwałe limity częstotliwości. Asystent jest darmowy z limitem 20 pytań na 10 minut. Pakiet Asystent (9,99 zł jednorazowo) znosi ten limit i pozwala zadać do 200 pytań dziennie. Jeśli model AI jest chwilowo niedostępny, kredyt za nieudaną operację nie jest pobierany — wystarczy spróbować ponownie za chwilę.</p>
            </div>
          </div>

          <div className="mt-12">
            <h2 className="section-title text-center" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>Pytania o płatności i dokumenty</h2>
            <div className="faq-list mt-7">
              {faqs.map((f, i) => (
                <details key={f.id} className="faq-item" open={i === 0}>
                  <summary><span>{f.question}</span><ChevronDown size={18} className="chev" /></summary>
                  <div className="faq-answer">{f.answer}</div>
                </details>
              ))}
            </div>
            <div className="text-center mt-7">
              <Link href="/faq" className="link">Wszystkie pytania i odpowiedzi</Link>
            </div>
          </div>

          <div className="alert alert-neutral mt-10 max-w-3xl mx-auto">
            <Info size={18} />
            <span>Nie wiesz, który pakiet wybrać? Asystent (9,99 zł) znosi limit pytań do Asystenta AI i daje do 200 pytań dziennie. Standard wystarczy na jedną reklamację z PDF. Premium dodaje analizę odpowiedzi sprzedawcy, jedno odwołanie i DOCX. PRO obejmuje wiele spraw oraz analizę zdjęć dokumentów. <Link href="/generator" className="link">Zacznij od bezpłatnej analizy</Link>.</span>
          </div>
        </div>
      </section>
    </>
  );
}
