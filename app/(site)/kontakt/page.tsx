import type { Metadata } from 'next';
import Link from 'next/link';
import { Bug, Clock, Mail, MessageSquare, ShieldCheck } from 'lucide-react';
import TicketForm from '@/components/TicketForm';
import { getCurrentUser } from '@/lib/auth';
import { getSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kontakt – napisz do nas',
  description: 'Masz pytanie o Reklamator AI, pakiety lub współpracę? Napisz przez formularz kontaktowy. Zgłoś też błąd aplikacji.',
  alternates: { canonical: '/kontakt' },
};

export default async function ContactPage() {
  const user = await getCurrentUser();
  const settings = await getSettings();
  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Kontakt</span>
          <h1>Napisz do nas</h1>
          <p>Masz pytanie o działanie aplikacji, pakiety lub płatności? Potrzebujesz pomocy z kontem? Wyślij wiadomość — wraca do nas prosto do panelu obsługi.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 46, paddingBottom: 64 }}>
        <div className="wrap">
          <div className="grid lg:grid-cols-[1fr_330px] gap-8 items-start">
            <TicketForm kind="contact" defaultName={user?.name || ''} defaultEmail={user?.email || ''} />
            <aside className="side-stack">
              <div className="side-card">
                <h3><Mail size={16} className="text-[color:var(--green-dark)]" /> Dane kontaktowe</h3>
                <p className="mb-1"><b>E-mail:</b> <a href={`mailto:${settings.contact_email || 'kontakt@reklamator.ai'}`} className="link">{settings.contact_email || 'kontakt@reklamator.ai'}</a></p>
                <p className="mt-2 mb-0">{settings.company_name || 'Reklamator AI'} {settings.company_address ? `· ${settings.company_address}` : ''}</p>
                <p className="mt-2 mb-0 text-xs" style={{ color: 'var(--muted-2)' }}>Formularz jest najszybszą drogą kontaktu — zgłoszenie od razu trafia do panelu obsługi.</p>
              </div>
              <div className="side-card">
                <h3><Clock size={16} className="text-[color:var(--green-dark)]" /> Czas odpowiedzi</h3>
                <p>Odpowiadamy zwykle w ciągu 1–2 dni roboczych. Sprawy dotyczące bezpieczeństwa konta i danych osobowych traktujemy priorytetowo.</p>
              </div>
              <div className="side-card">
                <h3><Bug size={16} className="text-[color:var(--green-dark)]" /> Znalazłeś błąd?</h3>
                <p>Użyj dedykowanego formularza zgłoszenia błędu. Podaj adres strony i kroki, które prowadzą do problemu.</p>
                <Link href="/zglos-blad" className="btn btn-outline btn-sm btn-block mt-3">Zgłoś błąd</Link>
              </div>
              <div className="side-card">
                <h3><ShieldCheck size={16} className="text-[color:var(--green-dark)]" /> Pomoc i dokumenty</h3>
                <div className="grid gap-2 text-sm">
                  <Link href="/faq" className="link">Najczęstsze pytania</Link>
                  <Link href="/poradniki" className="link">Poradniki konsumenckie</Link>
                  <Link href="/polityka-prywatnosci" className="link">Polityka prywatności</Link>
                  <Link href="/regulamin" className="link">Regulamin</Link>
                  <Link href="/informacja-o-ai" className="link">Informacja o AI</Link>
                </div>
              </div>
              <div className="side-card" style={{ background: 'var(--paper)' }}>
                <h3><MessageSquare size={16} className="text-[color:var(--green-dark)]" /> Nie wiesz, który pakiet wybrać?</h3>
                <p>Zobacz porównanie pakietów albo zacznij od bezpłatnej analizy w generatorze — nic nie zapłacisz, dopóki nie zdecydujesz się na gotowe pismo.</p>
                <Link href="/cennik" className="btn btn-primary btn-sm btn-block mt-3">Zobacz cennik</Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
