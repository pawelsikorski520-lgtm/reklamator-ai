import type { Metadata } from 'next';
import Link from 'next/link';
import { CircleAlert, ListChecks } from 'lucide-react';
import TicketForm from '@/components/TicketForm';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Zgłoś błąd – pomóż nam ulepszyć Reklamator AI',
  description: 'Znalazłeś błąd w Reklamator AI? Opisz, co się stało i jakie kroki prowadzą do problemu. Zgłoszenie trafi bezpośrednio do administratora.',
  alternates: { canonical: '/zglos-blad' },
};

export default async function BugReportPage() {
  const user = await getCurrentUser();
  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Zgłoszenie błędu</span>
          <h1>Coś nie działa? Daj nam znać</h1>
          <p>Każde zgłoszenie czytamy i zapisujemy w panelu administratora. Im więcej szczegółów podasz, tym szybciej naprawimy problem.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 46, paddingBottom: 64 }}>
        <div className="wrap">
          <div className="grid lg:grid-cols-[1fr_330px] gap-8 items-start">
            <TicketForm kind="bug" defaultName={user?.name || ''} defaultEmail={user?.email || ''} />
            <aside className="side-stack">
              <div className="side-card">
                <h3><ListChecks size={16} className="text-[color:var(--green-dark)]" /> Co warto podać?</h3>
                <ul className="side-list">
                  <li><span>Adres strony, na której wystąpił problem (np. /generator)</span></li>
                  <li><span>Kroki, które wykonujesz po kolei</span></li>
                  <li><span>Co się stało, a czego się spodziewałeś</span></li>
                  <li><span>Przeglądarka i urządzenie (np. Chrome na Windows, Safari na iPhone)</span></li>
                  <li><span>Komunikat błędu lub jego zrzut ekranu — jeśli go widzisz</span></li>
                </ul>
              </div>
              <div className="side-card">
                <h3><CircleAlert size={16} className="text-[color:var(--amber)]" /> Najpierw sprawdź</h3>
                <p>Jeśli nie możesz się zalogować lub nie przychodzi e-mail z resetem hasła, sprawdź folder spam i upewnij się, że podajesz adres użyty przy rejestracji. Pomocne mogą być też:</p>
                <div className="grid gap-2 text-sm mt-2">
                  <Link href="/faq" className="link">FAQ – logowanie i konto</Link>
                  <Link href="/kontakt" className="link">Formularz kontaktowy</Link>
                </div>
              </div>
              <div className="side-card" style={{ background: 'var(--paper)' }}>
                <h3>Bezpieczeństwo</h3>
                <p>Nie podawaj w zgłoszeniu hasła ani pełnych danych z dokumentów. Do opisania błędu wystarczy adres strony, godzina i treść komunikatu.</p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
