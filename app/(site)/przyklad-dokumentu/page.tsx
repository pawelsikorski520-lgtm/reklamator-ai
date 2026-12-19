import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, FileText, Info, LockKeyhole, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Przykład dokumentu – tak wygląda reklamacja z Reklamator AI',
  description: 'Zobacz przykładowe pismo reklamacyjne przygotowane przez Reklamator AI: nagłówek, opis sprawy, żądanie, podstawa prawna, załączniki i miejsce na podpis.',
  alternates: { canonical: '/przyklad-dokumentu' },
};

const EXAMPLE = `Warszawa, 19 grudnia 2026 r.

Jan Kowalski
ul. Przykładowa 12/4
00-001 Warszawa
E-mail: jan.kowalski@example.com
Telefon: +48 600 000 000

Adresat:
Elektro-Sklep Sp. z o.o.
ul. Przemysłowa 8
00-200 Warszawa

DOTYCZY: Reklamacja – iPhone 15 128 GB (niezgodność towaru z umową)

Szanowni Państwo,

w dniu 12 maja 2026 r. nabyłem/am: iPhone 15 128 GB w sklepie internetowym elektro-sklep.pl za cenę 3 499,00 zł. Dowód zakupu: paragon fiskalny.

Po dwóch tygodniach użytkowania ekran telefonu zaczął samoczynnie migotać, a urządzenie wyłącza się podczas ładowania. W dniu 3 czerwca 2026 r. przekazałem/am telefon do autoryzowanego serwisu, który potwierdził wadę wyświetlacza. Urządzenie zostało zwrócone z adnotacją, że naprawa nie została wykonana z powodu braku części.

Opisana niezgodność stanowi wadę towaru, za którą odpowiedzialność wobec konsumenta ponosi sprzedawca. Towar nie odpowiada umowie, ponieważ nie ma właściwości wskazanych w ofercie i nie nadaje się do celu, do którego został przeznaczony.

W dniu 20 czerwca 2026 r. kontaktowałem/am się ze sklepem e-mailem. Sprzedawca odmówił wymiany, twierdząc, że uszkodzenie powstało z mojej winy, mimo że serwis potwierdził wadę fabryczną. Podtrzymuję swoje stanowisko.

W związku z powyższym zwracam się o ustosunkowanie się do niniejszego pisma i realizację mojego żądania.

ŻĄDANIE KONSUMENTA
Wnoszę o wymianę towaru na nowy, wolny od wad egzemplarz w terminie 14 dni od otrzymania niniejszego pisma.

PODSTAWA PRAWNA
1. Niezgodność towaru z umową – Ustawa z dnia 30 maja 2014 r. o prawach konsumenta, art. 43a–43e.
2. Odpowiedź na reklamację konsumenta w 14 dni – Ustawa z dnia 30 maja 2014 r. o prawach konsumenta, art. 7a.
Stan prawny: 19 grudnia 2026 r.

ZAŁĄCZNIKI
- Paragon fiskalny (dowód zakupu)
- Protokół serwisu z dnia 3 czerwca 2026 r.
- Korespondencja e-mail z dnia 20 czerwca 2026 r.

Z poważaniem,


________________________________
(Jan Kowalski)`;

export default function ExamplePage() {
  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Przykład dokumentu</span>
          <h1>Tak wygląda pismo z Reklamator AI</h1>
          <p>Każdy dokument ma czytelny nagłówek, konkretny opis sprawy, jednoznaczne żądanie, zweryfikowaną podstawę prawną, listę załączników i miejsce na podpis. Poniżej znajduje się fikcyjny przykład.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 44, paddingBottom: 64 }}>
        <div className="wrap">
          <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-start">
            <div>
              <div className="example-paper">
                <div className="example-banner"><LockKeyhole size={15} /> Przykład poglądowy — dane są fikcyjne</div>
                <pre>{EXAMPLE}</pre>
              </div>
              <p className="text-xs mt-3" style={{ color: 'var(--muted-2)' }}>Powyższy przykład pokazuje strukturę dokumentu. Twoje pismo powstanie na podstawie Twojego opisu sprawy, wybranej kategorii i zweryfikowanej bazy prawnej.</p>
            </div>
            <aside className="side-stack">
              <div className="side-card dark">
                <h3><FileText size={16} className="text-[color:var(--green-bright)]" /> Chcesz takie pismo?</h3>
                <p>Opisz sprawę w generatorze. Analiza wstępna jest bezpłatna, a dokument zapisze się w Twoim panelu.</p>
                <Link href="/generator" className="btn btn-primary btn-sm btn-block mt-4">Utwórz swoje pismo <ArrowRight size={15} /></Link>
              </div>
              <div className="side-card">
                <h3><ShieldCheck size={16} className="text-[color:var(--green-dark)]" /> Co dostajesz w pakiecie?</h3>
                <ul className="side-list">
                  <li><span>Gotowy tekst do edycji i kopiowania</span></li>
                  <li><span>Pobranie PDF (Standard, Premium, PRO)</span></li>
                  <li><span>Pobranie DOCX (Premium i PRO)</span></li>
                  <li><span>Korekty AI w ramach limitu pakietu</span></li>
                  <li><span>Kalendarz sprawy, notatki i przypomnienia</span></li>
                </ul>
              </div>
              <div className="side-card">
                <h3><Info size={16} className="text-[color:var(--green-dark)]" /> Ważne zastrzeżenie</h3>
                <p>Przykład nie jest poradą prawną. Reklamator AI nie gwarantuje, że sprzedawca uwzględni reklamację. W sprawach skomplikowanych skonsultuj się z prawnikiem lub rzecznikiem konsumentów.</p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
