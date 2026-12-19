import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Cpu, Info, ShieldCheck, TriangleAlert } from 'lucide-react';
import GuideBody from '@/components/GuideBody';
import { LEGAL_VERIFIED_AT } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Informacja o AI i ograniczeniach aplikacji',
  description: 'Jak działa AI w Reklamator AI, gdzie jest używane, jakich danych nie wolno mu wymyślać i kiedy potrzebna jest konsultacja z prawnikiem.',
  alternates: { canonical: '/informacja-o-ai' },
};

const CONTENT = `## Gdzie wykorzystujemy AI

Sztuczna inteligencja wspiera Cię w czterech miejscach:
- **Analiza wstępna sprawy** — streszcza sytuację, wyjaśnia prawa konsumenta prostym językiem i proponuje kolejne kroki.
- **Generowanie pisma** — redaguje treść reklamacji, odwołania lub odpowiedzi na podstawie Twojego opisu.
- **Asystent praw konsumenta** — odpowiada na pytania w rozmowie.
- **Analiza zdjęć dokumentów (pakiet PRO)** — odczytuje dane z paragonu, faktury, umowy, gwarancji, zdjęcia uszkodzenia lub odpowiedzi sprzedawcy.

## Czego AI nie może zrobić

- Nie wymyśla przepisów, numerów artykułów ani terminów. Podstawy prawne i terminy pochodzą z zamkniętej bazy zweryfikowanej przez nas 19 grudnia 2026 r. i są dołączane do dokumentu przez system.
- Nie zastępuje prawnika, rzecznika konsumentów ani sądu.
- Nie gwarantuje, że sprzedawca, bank, organizator wycieczki lub sąd uwzględni Twoje żądanie.
- Nie podejmuje decyzji za Ciebie — każde pismo możesz edytować i musisz sprawdzić przed wysłaniem.

## Tryb szablonowy

Jeżeli na serwerze nie jest skonfigurowany klucz modelu AI, aplikacja działa w **trybie szablonowym**. Analizy i pisma powstają wtedy z przygotowanych szablonów i zweryfikowanej bazy prawnej, a interfejs wyraźnie oznacza ten tryb. Analiza odpowiedzi sprzedawcy, odwołanie, analiza zdjęć i korekta AI wymagają skonfigurowanego modelu AI — bez niego zwracają czytelny komunikat o konfiguracji.

## Twoje dane a modele AI

- Klucze API działają wyłącznie po stronie serwera.
- Treści spraw i zdjęcia przesyłamy do dostawcy modelu tylko wtedy, gdy funkcja AI jest aktywna i tylko w celu wygenerowania odpowiedzi dla Ciebie.
- Nie wykorzystujemy Twoich dokumentów ani zdjęć do trenowania modeli.
- Zdjęcia i dokumenty są szyfrowane na serwerze algorytmem AES-256-GCM.

## Zawsze sprawdź przed wysłaniem

1. Dane osobowe konsumenta i sprzedawcy, w tym adres i nazwę.
2. Daty, kwoty, numery faktur i oznaczenie przedmiotu sprawy.
3. Żądanie — czy dokładnie odpowiada temu, czego oczekujesz.
4. Podstawy prawne i terminy — czy pasują do Twojej sytuacji.
5. Załączniki wymienione w piśmie.

## Kiedy skonsultować się z prawnikiem lub rzecznikiem?

Sprawy o wysokiej wartości, spory techniczne (np. zarzut uszkodzenia mechanicznego), szkody na osobie, sprawy karne, sprawy z elementem zagranicznym oraz sytuacje, w których przedsiębiorca odmawia uznania reklamacji, mogą wymagać indywidualnej oceny. Bezpłatną pomoc oferują miejscy i powiatowi rzecznicy konsumentów oraz organizacje konsumenckie. W sprawach finansowych możesz zwrócić się do Rzecznika Finansowego, a w sprawach telekomunikacyjnych — do Prezesa UKE.

## Zgodność z AI Act

Reklamator AI jest narzędziem wspomagającym redakcję pism i informacją o prawach konsumenta. Nie podejmuje decyzji wywołujących skutki prawne wobec osób trzecich ani nie jest systemem oceny wiarygodności. Informujemy Użytkownika o korzystaniu z AI w sposób przejrzysty — zgodnie z zasadami przejrzystości aktu o sztucznej inteligencji (AI Act).`;

export default function AiInfoPage() {
  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 44 }}>
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Przejrzystość</span>
          <h1>Informacja o AI i ograniczeniach</h1>
          <p>Wyjaśniamy, jak działa sztuczna inteligencja w Reklamator AI, czego nie wolno jej robić i jak chronimy Twoje dane. Stan bazy prawnej: {LEGAL_VERIFIED_AT}.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40, paddingBottom: 64 }}>
        <div className="wrap">
          <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-start">
            <article className="card card-pad guide-article"><GuideBody content={CONTENT} /></article>
            <aside className="side-stack">
              <div className="side-card dark">
                <h3><Cpu size={16} className="text-[color:var(--green-bright)]" /> Sprawdź swoje prawa</h3>
                <p>Zacznij od bezpłatnej analizy w generatorze lub porozmawiaj z asystentem. Zobaczysz, z jakiej bazy prawnej korzystamy.</p>
                <Link href="/generator" className="btn btn-primary btn-sm btn-block mt-4">Generator reklamacji <ArrowRight size={15} /></Link>
                <Link href="/asystent" className="btn btn-outline-light btn-sm btn-block mt-2">Asystent praw konsumenta</Link>
              </div>
              <div className="side-card">
                <h3><ShieldCheck size={16} className="text-[color:var(--green-dark)]" /> Zasady, których przestrzegamy</h3>
                <ul className="side-list">
                  <li><span>Nie wymyślamy przepisów ani terminów</span></li>
                  <li><span>Nie obiecujemy wygranej</span></li>
                  <li><span>Oznaczamy tryb szablonowy</span></li>
                  <li><span>Nie trenujemy modeli na Twoich danych</span></li>
                  <li><span>Szyfrujemy treści dokumentów</span></li>
                </ul>
              </div>
              <div className="side-card">
                <h3><TriangleAlert size={16} className="text-[color:var(--amber)]" /> Ważne</h3>
                <p>Reklamator AI nie jest kancelarią prawną. W sprawach skomplikowanych skonsultuj się z prawnikiem, rzecznikiem konsumentów lub organizacją konsumencką.</p>
              </div>
              <div className="side-card" style={{ background: 'var(--paper)' }}>
                <h3><Info size={16} className="text-[color:var(--green-dark)]" /> Więcej dokumentów</h3>
                <div className="grid gap-2 text-sm">
                  <Link href="/regulamin" className="link">Regulamin</Link>
                  <Link href="/polityka-prywatnosci" className="link">Polityka prywatności</Link>
                  <Link href="/faq" className="link">FAQ</Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
