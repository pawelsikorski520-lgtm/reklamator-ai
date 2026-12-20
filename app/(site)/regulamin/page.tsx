import type { Metadata } from 'next';
import GuideBody from '@/components/GuideBody';
import { getSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Regulamin serwisu Reklamator AI',
  description: 'Regulamin korzystania z aplikacji Reklamator AI: konto, pakiety, płatności, dokumenty, odpowiedzialność i reklamacje usługi.',
  alternates: { canonical: '/regulamin' },
};

const CONTENT = `## 1. Postanowienia ogólne

Niniejszy regulamin określa zasady korzystania z aplikacji internetowej Reklamator AI („Serwis”), dostępnej w domenie wskazanej w ustawieniach Serwisu. Operatorem Serwisu jest podmiot wskazany w danych kontaktowych w zakładce Kontakt („Operator”).

Korzystanie z Serwisu oznacza akceptację regulaminu, polityki prywatności oraz informacji o ograniczeniach AI. Użytkownikiem może być konsument lub przedsiębiorca, który zawiera umowę z Operatorem.

## 2. Charakter usługi

Serwis pomaga przygotować reklamacje, odwołania, odpowiedzi na pisma i inne pisma konsumenckie na podstawie informacji podanych przez Użytkownika oraz zweryfikowanej bazy przepisów prawa polskiego i Unii Europejskiej.

Serwis nie jest kancelarią prawną, nie świadczy pomocy prawnej w rozumieniu ustawy o radcach prawnych ani ustawy Prawo o adwokaturze i nie zastępuje indywidualnej porady prawnika. Operator nie gwarantuje, że przedsiębiorca, organizator, instytucja finansowa lub sąd uwzględni pismo.

## 3. Konto i zasady korzystania

Konto zakłada się przez formularz rejestracyjny. Użytkownik podaje prawdziwe dane, chroni hasło i nie udostępnia konta osobom trzecim. Użytkownik musi mieć ukończone 18 lat albo zgodę opiekuna prawnego.

Zabronione jest: korzystanie z Serwisu w sposób naruszający prawo, przesyłanie treści bezprawnych, obchodzenie limitów pakietów, automatyczne masowe pobieranie danych, próby uzyskania nieuprawnionego dostępu oraz wykorzystywanie wyników do tworzenia konkurencyjnych usług.

## 4. Pakiety i płatności

Serwis udostępnia funkcje bezpłatne (analiza wstępna i przykładowy dokument) oraz pakiety Asystent, Standard, Premium i PRO opisane w Cenniku. Pakiety są jednorazowe i obejmują wskazane w Cenniku limity dokumentów, analiz, pytań do Asystenta i korekt AI. Pakiety nie odnawiają się automatycznie.

Płatność za pakiet następuje przelewem tradycyjnym na rachunek bankowy Operatora wskazany w Serwisie przy składaniu zamówienia (z podaniem kwoty i tytułu przelewu). Funkcje pakietu odblokowują się po zaksięgowaniu wpłaty i potwierdzeniu jej przez Operatora w panelu. Operator może także udostępnić płatności online obsługiwane przez zewnętrznego operatora płatności; w takim przypadku Operator nie odpowiada za przerwy w działaniu tego operatora. Ceny są podane w złotych polskich i są cenami brutto.

## 5. Treści generowane przez AI

Pisma, analizy i odpowiedzi Asystenta mogą być tworzone z wykorzystaniem modeli sztucznej inteligencji. Użytkownik powinien sprawdzić treść przed wysłaniem, w szczególności dane osobowe, kwoty, daty, oznaczenie adresata i żądanie.

Podstawy prawne pochodzą z zamkniętej, zweryfikowanej bazy wiedzy. Model AI nie może dodawać przepisów ani terminów spoza tej bazy. Jeżeli model AI nie jest skonfigurowany, Serwis działa w trybie szablonowym i wyraźnie to oznacza.

Funkcje AI (generowanie i korekta pism, analiza sprawy i odpowiedzi sprzedawcy, Asystent, odczyt zdjęć) korzystają z zewnętrznego dostawcy modeli AI. Dostępność tych funkcji zależy od tego dostawcy i podlega limitom dziennym oraz limitom częstotliwości zapytań. Operator nie gwarantuje, że funkcja AI będzie dostępna w każdej chwili. Jeżeli operacja AI nie zakończy się powodzeniem z powodu niedostępności lub błędu modelu, kredyt (dokument, analiza, odwołanie, odczyt zdjęcia) nie jest pobierany, a Użytkownik może ponowić próbę później. W przypadku trwałej niedostępności funkcji AI Użytkownik może złożyć reklamację usługi zgodnie z pkt 8 regulaminu.

## 6. Prawa i obowiązki Użytkownika

Użytkownik odpowiada za zgodność ze stanem faktycznym informacji podanych w formularzach oraz za posiadanie prawa do przesłanych zdjęć i dokumentów. Użytkownik może edytować dokumenty, pobierać je w dostępnych formatach i usuwać ze swojego konta.

Użytkownik przyjmuje do wiadomości, że wynik sprawy zależy od okoliczności faktycznych i decyzji przedsiębiorcy lub organu. W sprawach skomplikowanych lub o wysokiej wartości Operator zaleca konsultację z prawnikiem lub rzecznikiem konsumentów.

## 7. Odpowiedzialność

Operator dokłada należytej staranności, aby Serwis działał poprawnie, ale nie gwarantuje nieprzerwanej dostępności. Operator nie odpowiada za skutki decyzji podjętych na podstawie wygenerowanych treści, za działania przedsiębiorców ani za przerwy spowodowane siłą wyższą lub awarią dostawców zewnętrznych, w granicach dozwolonych przez prawo.

Ograniczenia nie mają zastosowania do szkód wyrządzonych umyślnie, do odpowiedzialności za produkt niebezpieczny ani do praw konsumenta wynikających z bezwzględnie obowiązujących przepisów.

## 8. Reklamacje usługi i odstąpienie od umowy

Reklamacje dotyczące działania Serwisu można składać przez formularz kontaktowy lub e-mailem. Operator odpowiada w terminie 14 dni od otrzymania reklamacji (art. 7a ustawy o prawach konsumenta).

Konsument, który zawarł umowę przez internet, może odstąpić od umowy w ciągu 14 dni od jej zawarcia bez podania przyczyny, składając oświadczenie e-mailem. Prawo odstąpienia nie przysługuje w odniesieniu do usług w pełni wykonanych za wyraźną zgodą konsumenta, gdy po spełnieniu świadczenia traci prawo odstąpienia (art. 38 ustawy o prawach konsumenta). Szczegóły dotyczące zwrotów i płatności znajdują się w Cenniku i Polityce prywatności.

## 9. Dane osobowe

Operatorem danych osobowych jest Operator. Zasady przetwarzania, zabezpieczenia i usuwania danych opisuje Polityka prywatności. Użytkownik może usunąć konto w panelu; usunięcie konta powoduje usunięcie dokumentów i plików przypisanych do konta.

## 10. Zmiany regulaminu i kontakt

Operator może zmienić regulamin z ważnych przyczyn, informując Użytkowników zarejestrowanych z co najmniej 7-dniowym wyprzedzeniem. Zmiany nie mają zastosowania do umów już wykonanych. Pytania i zgłoszenia można kierować przez formularz kontaktowy.`;

export default async function TermsPage() {
  const s = await getSettings();
  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 44 }}>
        <div className="wrap">
          <span className="eyebrow eyebrow-light">Dokumenty prawne</span>
          <h1>Regulamin serwisu</h1>
          <p>Ostatnia aktualizacja: 20 grudnia 2026 r. {s.company_name ? `Operator: ${s.company_name}${s.company_address ? `, ${s.company_address}` : ''}.` : 'Dane Operatora znajdują się w zakładce Kontakt.'}</p>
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
