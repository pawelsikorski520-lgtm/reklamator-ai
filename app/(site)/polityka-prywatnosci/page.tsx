import type { Metadata } from 'next';
import GuideBody from '@/components/GuideBody';
import { getSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Polityka prywatności i informacja RODO',
  description: 'Jak Reklamator AI przetwarza i chroni dane osobowe: cele, podstawy prawne, odbiorcy, okres retencji, prawa użytkownika i bezpieczeństwo.',
  alternates: { canonical: '/polityka-prywatnosci' },
};

const CONTENT = `## 1. Administrator danych

Administratorem Twoich danych osobowych jest Operator serwisu Reklamator AI. Dane kontaktowe Operatora znajdują się w zakładce Kontakt oraz w ustawieniach Serwisu. W sprawach dotyczących ochrony danych możesz napisać na adres e-mail wskazany w Kontakcie.

## 2. Jakie dane zbieramy

- **Dane konta:** imię i nazwisko, adres e-mail, hasło w postaci skrótu kryptograficznego (scrypt), opcjonalnie adres, miejscowość i kod pocztowy.
- **Dane spraw:** treść opisów, dane konsumenta i sprzedawcy, kwoty, daty, żądania, treść pism, odpowiedzi sprzedawcy, notatki, przypomnienia, oceny dokumentów.
- **Pliki i zdjęcia:** paragony, faktury, umowy, gwarancje, zdjęcia uszkodzeń i odpowiedzi sprzedawcy, w tym dane odczytane z tych plików.
- **Dane płatności i rozliczeń:** identyfikator płatności, status, kwota, plan, adres e-mail powiązany z płatnością. Nie przechowujemy numerów kart płatniczych ani numerów rachunków bankowych klientów — przy przelewie tradycyjnym zapisujemy wyłącznie status i kwotę wpłaty; ewentualne płatności online obsługuje zewnętrzny operator płatności.
- **Dane techniczne i statystyki:** adres IP w logach serwera, typ przeglądarki, odwiedzone podstrony, zdarzenia w aplikacji (np. analiza, generowanie dokumentu) w celu bezpieczeństwa i rozwoju Serwisu.
- **Korespondencja:** dane podane w formularzu kontaktowym, zgłoszeniu błędu lub reklamacji usługi.

## 3. Cele i podstawy prawne

- Utworzenie i prowadzenie konta, świadczenie usług drogą elektroniczną — art. 6 ust. 1 lit. b RODO (umowa).
- Przygotowanie dokumentów i analiz na Twoje żądanie — art. 6 ust. 1 lit. b RODO. Treści spraw są przetwarzane wyłącznie w celu wykonania usługi.
- Płatności, księgowość i rozliczenia podatkowe — art. 6 ust. 1 lit. b i c RODO (umowa i obowiązek prawny).
- Obsługa zgłoszeń, reklamacji i obrona przed roszczeniami — art. 6 ust. 1 lit. f RODO (uzasadniony interes).
- Bezpieczeństwo Serwisu, zapobieganie nadużyciom i statystyki — art. 6 ust. 1 lit. f RODO.
- Komunikacja marketingowa (jeżeli jest prowadzona) — art. 6 ust. 1 lit. a RODO (zgoda) lub art. 6 ust. 1 lit. f w granicach dozwolonych prawem.
- Przetwarzanie szczególnych kategorii danych, które sam podasz w treści sprawy — na podstawie art. 9 ust. 2 lit. a RODO (Twoja wyraźna zgoda wyrażona przez przesłanie danych) lub art. 9 ust. 2 lit. f RODO (dochodzenie roszczeń). Prosimy nie podawać danych medycznych ani innych wrażliwych, jeśli nie są konieczne.

Podanie danych jest dobrowolne, ale niezbędne do skorzystania z konta, płatności lub przygotowania dokumentu.

## 4. Odbiorcy danych i podmioty przetwarzające

Dane mogą być przekazywane zaufanym dostawcom, wyłącznie w zakresie niezbędnym do świadczenia usług:
- **Google** (usługa Gemini API; lub inny dostawca modelu językowego wskazany w konfiguracji) — analiza treści sprawy, generowanie pism i odczyt zdjęć, jeżeli funkcje AI są aktywne;
- **Stripe** (jeżeli płatności online są włączone) — obsługa płatności online (Stripe Payments Europe, Ltd. / Stripe, Inc.);
- **Resend** — wysyłka e-maili transakcyjnych, w szczególności linku do resetu hasła;
- **dostawca hostingu i infrastruktury** — utrzymanie serwerów, kopii zapasowych i bezpieczeństwa.

Dane mogą być ujawnione organom publicznym, jeżeli obowiązek taki wynika z przepisów prawa. Nie sprzedajemy danych osobowych.

## 5. Przekazywanie danych poza EOG

Jeżeli dostawca usługi (np. Google, Resend lub Stripe) przetwarza dane poza Europejskim Obszarem Gospodarczym, odbywa się to na podstawie standardowych klauzul umownych (SCC) zatwierdzonych przez Komisję Europejską lub innych mechanizmów zgodnych z RODO. Więcej informacji o zabezpieczeniach stosowanych przez dostawców znajdziesz w ich dokumentach prywatności.

## 6. Okres przechowywania

- Dane konta i sprawy — do czasu usunięcia konta lub dłużej, jeżeli wymagają tego przepisy.
- Dokumenty i pliki — do czasu ich usunięcia przez Ciebie albo usunięcia konta; dokumenty usuwane są trwale wraz z powiązanymi plikami.
- Dane rozliczeniowe i księgowe — przez okres wymagany przepisami podatkowymi (co do zasady 5 lat od końca roku podatkowego).
- Zgłoszenia kontaktowe i błędy — do 12 miesięcy od zamknięcia sprawy.
- Logi techniczne i zdarzenia analityczne — do 12 miesięcy, chyba że dłuższy okres wynika z bezpieczeństwa.

## 7. Twoje prawa

Masz prawo: dostępu do danych, sprostowania, usunięcia („prawo do bycia zapomnianym”), ograniczenia przetwarzania, przenoszenia danych, sprzeciwu wobec przetwarzania na podstawie art. 6 ust. 1 lit. f RODO oraz wycofania zgody w dowolnym momencie (bez wpływu na zgodność przetwarzania sprzed wycofania). Możesz zarządzać danymi w panelu, w tym usunąć konto i dokumenty. Masz też prawo wniesienia skargi do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa), jeżeli uważasz, że przetwarzanie narusza RODO. Aby skorzystać z praw, napisz przez formularz kontaktowy.

## 8. Bezpieczeństwo danych

- Treść dokumentów, pola spraw, odpowiedzi sprzedawcy, notatki, pliki i wiadomości zgłoszeń są szyfrowane na serwerze algorytmem AES-256-GCM z kluczem przechowywanym wyłącznie w zmiennych środowiskowych.
- Hasła są przechowywane jako skróty scrypt z losową sól.
- Dostęp do panelu administracyjnego mają wyłącznie konta z rolą administratora; dostęp do danych użytkownika jest ograniczony do niezbędnego minimum.
- Stosujemy nagłówki bezpieczeństwa, zabezpieczenia sesji (cookie HttpOnly, SameSite) i limity zapytań.
- Klucze API działają wyłącznie po stronie serwera i nie są ujawniane przeglądarce.

## 9. Wykorzystanie danych do trenowania modeli

Nie wykorzystujemy Twoich dokumentów, zdjęć ani treści spraw do trenowania modeli sztucznej inteligencji. Dane przekazywane do dostawcy modelu są wysyłane wyłącznie w celu wygenerowania odpowiedzi dla Ciebie, jeżeli funkcja AI jest aktywna.

## 10. Pliki cookies

Stosujemy niezbędne pliki cookies: sesję logowania (cookie HttpOnly) oraz pamięć lokalną przeglądarki (localStorage) do zapisania szkicu formularza i wersji zgód. Statystyki odwiedzin zapisujemy w postaci zbiorczych zdarzeń po stronie serwera. Jeżeli w przyszłości wprowadzimy cookies analityczne lub marketingowe, poprosimy o zgodę.

## 11. Zmiany polityki

Politykę możemy aktualizować, informując o istotnych zmianach w Serwisie lub e-mailem. Data ostatniej aktualizacji znajduje się na górze strony.`;

export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 44 }}>
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Dokumenty prawne</span>
          <h1>Polityka prywatności</h1>
          <p>Ostatnia aktualizacja: 20 grudnia 2026 r. {s.company_name ? `Administrator: ${s.company_name}${s.company_address ? `, ${s.company_address}` : ''}.` : 'Dane Administratora znajdują się w zakładce Kontakt.'}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40, paddingBottom: 64 }}>
        <div className="wrap" style={{ maxWidth: 860 }}>
          <article className="card card-pad guide-article"><GuideBody content={CONTENT} /></article>
        </div>
      </section>
    </>
  );
}
