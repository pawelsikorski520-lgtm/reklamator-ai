/**
 * Baza wiedzy prawnej Reklamator AI.
 * Każdy wpis został sprawdzony w oficjalnych tekstach aktów prawnych
 * (ELI / ISAP Sejmu RP) oraz materiałach UOKiK, UKE i Rzecznika Finansowego.
 * Stan prawny: 19 grudnia 2026 r.
 */

export const LEGAL_VERIFIED_AT = '19 grudnia 2026 r.';

export type LegalBasisId =
  | 'goods_nonconformity'
  | 'withdrawal'
  | 'complaint_14_days'
  | 'services_warranty'
  | 'telecom'
  | 'financial'
  | 'travel'
  | 'carrier';

export interface LegalBasis {
  id: LegalBasisId;
  act: string;
  citation: string;
  title: string;
  summary: string;
  consumerText: string;
  sourceUrl: string;
  sourceLabel: string;
}

export const LEGAL_BASES: Record<LegalBasisId, LegalBasis> = {
  goods_nonconformity: {
    id: 'goods_nonconformity',
    act: 'Ustawa z dnia 30 maja 2014 r. o prawach konsumenta (t.j. Dz.U. z 2026 r. poz. 1244)',
    citation: 'art. 7a i art. 43a–43e',
    title: 'Niezgodność towaru z umową',
    summary:
      'Przedsiębiorca odpowiada za brak zgodności towaru z umową istniejący w chwili dostarczenia i ujawniony w ciągu 2 lat od dostarczenia. Konsument może żądać naprawy albo wymiany. Jeżeli niezgodność jest istotna, może od razu żądać obniżenia ceny albo odstąpienia od umowy. Sprzedawca ma 14 dni na odpowiedź na reklamację; brak odpowiedzi oznacza uznanie reklamacji (art. 7a).',
    consumerText:
      'Gdy kupiony towar jest wadliwy lub nie zgadza się z umową, odpowiedzialność wobec Ciebie ponosi sprzedawca – nie musisz kierować sprawy do producenta. W pierwszej kolejności możesz żądać naprawy lub wymiany. Gdy wada jest istotna, możesz od razu żądać obniżenia ceny lub zwrotu pieniędzy. Sprzedawca ma 14 dni na odpowiedź. Towar ujawniony w ciągu 2 lat od dostawy domniemywa się, że był niezgodny już w chwili dostawy.',
    sourceUrl: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20260001244',
    sourceLabel: 'ISAP – tekst jednolity ustawy o prawach konsumenta',
  },
  withdrawal: {
    id: 'withdrawal',
    act: 'Ustawa z dnia 30 maja 2014 r. o prawach konsumenta (t.j. Dz.U. z 2026 r. poz. 1244)',
    citation: 'art. 27–34 i art. 38',
    title: 'Odstąpienie od umowy zawartej na odległość',
    summary:
      'Konsument, który zawarł umowę przez internet (lub poza lokalem przedsiębiorstwa), może w ciągu 14 dni odstąpić od niej bez podania przyczyny. Termin liczy się co do zasady od objęcia towaru w posiadanie. Oświadczenie trzeba wysłać przed upływem terminu; towar zwraca się w ciągu 14 dni od odstąpienia. Przedsiębiorca zwraca płatności niezwłocznie, nie później niż w 14 dni od otrzymania oświadczenia (może wstrzymać zwrot do czasu otrzymania towaru lub dowodu jego odesłania). Jeżeli konsument nie został pouczony o prawie odstąpienia, prawo to co do zasady wygasa po 12 miesiącach od upływu podstawowego terminu (art. 29). Prawo odstąpienia nie przysługuje w sytuacjach z art. 38, m.in. dla towarów wykonanych na zamówienie, zapieczętowanych nośników otwartych po dostawie czy towarów ulegających szybkiemu zepsuciu.',
    consumerText:
      'Kupiłeś przez internet i rozmyśliłeś się? Masz 14 dni na odstąpienie od umowy bez podawania przyczyny. Liczy się data wysłania oświadczenia, np. e-maila. Towar odsyłasz w ciągu 14 dni. Sklep ma 14 dni od otrzymania oświadczenia na zwrot pieniędzy, ale może poczekać z zwrotem, aż dostanie towar lub dowód nadania. Są wyjątki – sprawdź art. 38 ustawy.',
    sourceUrl: 'https://prawakonsumenta.uokik.gov.pl/prawo-odstapienia-od-umowy/',
    sourceLabel: 'UOKiK – Prawa konsumenta: odstąpienie od umowy',
  },
  complaint_14_days: {
    id: 'complaint_14_days',
    act: 'Ustawa z dnia 30 maja 2014 r. o prawach konsumenta (t.j. Dz.U. z 2026 r. poz. 1244)',
    citation: 'art. 7a',
    title: 'Odpowiedź na reklamację konsumenta w 14 dni',
    summary:
      'Jeżeli przepisy szczególne nie stanowią inaczej, przedsiębiorca jest obowiązany udzielić konsumentowi odpowiedzi na reklamację w terminie 14 dni od dnia jej otrzymania. Jeżeli nie udzieli odpowiedzi w tym terminie, uważa się, że uznał reklamację. Odpowiedź musi być przekazana na papierze lub innym trwałym nośniku.',
    consumerText:
      'Masz prawo do odpowiedzi na reklamację w ciągu 14 dni od jej otrzymania. Jeśli firma milczy, prawo traktuje to jak uznanie reklamacji. To nie oznacza, że firma od razu naprawi towar – musi jednak uznać Twoje żądanie. Termin liczy się od doręczenia pisma, dlatego zachowaj potwierdzenie nadania lub wysłania e-maila.',
    sourceUrl: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20260001244',
    sourceLabel: 'ISAP – art. 7a ustawy o prawach konsumenta',
  },
  services_warranty: {
    id: 'services_warranty',
    act: 'Ustawa z dnia 23 kwietnia 1964 r. – Kodeks cywilny (t.j. Dz.U. z 2026 r. poz. 795)',
    citation: 'art. 556 i nast. oraz art. 637–638',
    title: 'Rękojmia za wady usługi (umowa o dzieło)',
    summary:
      'Do odpowiedzialności za wady dzieła stosuje się odpowiednio przepisy o rękojmi przy sprzedaży (art. 638 § 1 KC). Jeżeli dzieło ma wadę, zamawiający może żądać jej usunięcia, wyznaczając odpowiedni termin (art. 637 § 1 KC). Gdy usunięcie wady jest niemożliwe albo wymagałoby nadmiernych kosztów, można żądać obniżenia wynagrodzenia albo odstąpienia od umowy. Roszczenia z tytułu rękojmi przedawniają się co do zasady z upływem 2 lat od wydania dzieła (art. 568 § 1 w zw. z art. 638 § 1 KC), a dla nieruchomości – 5 lat.',
    consumerText:
      'Jeżeli ekipa źle wykonała remont, możesz żądać usunięcia wad w wyznaczonym terminie. Gdy naprawa jest niemożliwa lub zbyt droga, możesz żądać obniżenia zapłaty albo odstąpić od umowy. Masz na to co do zasady 2 lata od odbioru prac (5 lat dla nieruchomości). Nie odkładaj sprawy – pisemne zgłoszenie wady i zdjęcia są kluczowe.',
    sourceUrl: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20260000795',
    sourceLabel: 'ISAP – Kodeks cywilny',
  },
  telecom: {
    id: 'telecom',
    act: 'Ustawa z dnia 12 lipca 2024 r. – Prawo komunikacji elektronicznej (t.j. Dz.U. z 2026 r. poz. 815)',
    citation: 'art. 378–379',
    title: 'Reklamacja usługi komunikacji elektronicznej',
    summary:
      'Reklamację usługi komunikacji elektronicznej (telefon, internet, telewizja) składa się w terminie 12 miesięcy od dnia, w którym upłynął termin wykonania usługi, od doręczenia faktury z nieprawidłowym rozliczeniem albo od zakończenia przerwy w świadczeniu usługi (art. 378 ust. 2 PKE). Dostawca ma 30 dni od złożenia reklamacji na udzielenie odpowiedzi; jeżeli nie odpowie w tym terminie, uważa się, że reklamacja została uwzględniona (art. 378 ust. 5 PKE). Po wyczerpaniu postępowania reklamacyjnego przysługuje droga sądowa oraz pozasądowe rozwiązywanie sporów (art. 379 i 383 PKE).',
    consumerText:
      'Masz 12 miesięcy na złożenie reklamacji u operatora. Operator ma 30 dni na odpowiedź. Jeśli nie odpowie, reklamacja jest uważana za uwzględnioną. Gdy odmówi, możesz zwrócić się do Prezesa UKE w trybie pozasądowego rozstrzygania sporów albo do sądu – najpierw jednak wyczerpaj reklamację u operatora.',
    sourceUrl: 'https://eli.gov.pl/eli/acts/DU/2026/815/text.html',
    sourceLabel: 'ELI – Prawo komunikacji elektronicznej (Dz.U. 2026 poz. 815)',
  },
  financial: {
    id: 'financial',
    act: 'Ustawa z dnia 5 sierpnia 2015 r. o rozpatrywaniu reklamacji przez podmioty rynku finansowego, o Rzeczniku Finansowym i o Funduszu Edukacji Finansowej (t.j. Dz.U. z 2026 r. poz. 823)',
    citation: 'art. 5–9',
    title: 'Reklamacja do podmiotu rynku finansowego',
    summary:
      'Podmiot rynku finansowego (m.in. bank, ubezpieczyciel, firma pożyczkowa) musi odpowiedzieć na reklamację bez zbędnej zwłoki, nie później niż w 30 dni od jej otrzymania. W szczególnie skomplikowanych sprawach odpowiedź może być udzielona w terminie do 60 dni, gdy podmiot wyjaśni przyczynę opóźnienia i wskaże przewidywany termin. Jeżeli podmiot nie odpowie w terminie, reklamację uważa się za rozpatrzoną zgodnie z wolą klienta (art. 8). Dla usług płatniczych (np. nieautoryzowanych transakcji) obowiązują krótsze terminy: 15 dni roboczych, a w sprawach skomplikowanych 35 dni roboczych. Po odpowiedzi odmownej klient może złożyć wniosek o interwencję do Rzecznika Finansowego.',
    consumerText:
      'Bank lub ubezpieczyciel ma 30 dni na odpowiedź na reklamację (w skomplikowanej sprawie do 60 dni, z wyjaśnieniem). Jeśli nie odpowie, reklamację uznaje się za rozpatrzoną po Twojej myśli. Sprawy transakcji kartą i innych usług płatniczych mają krótsze terminy: 15 lub 35 dni roboczych. Po odmowie możesz poprosić Rzecznika Finansowego o interwencję.',
    sourceUrl: 'https://rf.gov.pl/',
    sourceLabel: 'Rzecznik Finansowy – informacje i wzory',
  },
  travel: {
    id: 'travel',
    act: 'Ustawa z dnia 24 listopada 2017 r. o imprezach turystycznych i powiązanych usługach turystycznych (t.j. Dz.U. z 2026 r. poz. 925)',
    citation: 'art. 47–51',
    title: 'Niezgodność wykonania imprezy turystycznej',
    summary:
      'Organizator turystyki odpowiada za wykonanie usług turystycznych objętych umową (art. 48 ust. 1). Podróżny powinien niezwłocznie zawiadomić organizatora o stwierdzonej niezgodności, w miarę możliwości jeszcze podczas imprezy (art. 48 ust. 2). Jeżeli usługa nie jest wykonywana zgodnie z umową, podróżnemu przysługuje obniżka ceny za okres niezgodności oraz odszkodowanie za szkodę, a w odpowiednich przypadkach zadośćuczynienie za krzywdę (art. 50). Roszczenia przedawniają się z upływem 3 lat (art. 50 ust. 4). Ustawa nie określa uniwersalnego terminu odpowiedzi organizatora na reklamację – termin może wynikać z umowy; nie wolno jednak przewlekać rozpatrzenia sprawy.',
    consumerText:
      'Jeżeli wycieczka nie wyglądała jak w umowie, zgłoś to organizatorowi najlepiej już na miejscu i zbierz dowody (zdjęcia, wiadomości, nazwiska świadków). Po powrocie możesz żądać obniżenia ceny za okres problemu oraz odszkodowania, a w niektórych sytuacjach zadośćuczynienia. Masz na to 3 lata. Sprawdź w umowie, jaki termin odpowiedzi na reklamację ustalił organizator – przepisy nie narzucają tu jednego uniwersalnego terminu.',
    sourceUrl: 'https://eli.gov.pl/eli/acts/DU/2026/925/text.html',
    sourceLabel: 'ELI – ustawa o imprezach turystycznych (Dz.U. 2026 poz. 925)',
  },
  carrier: {
    id: 'carrier',
    act: 'Ustawa z dnia 15 listopada 1984 r. – Prawo przewozowe (t.j. Dz.U. z 2024 r. poz. 1262)',
    citation: 'art. 65, 74–77',
    title: 'Odpowiedzialność przewoźnika za uszkodzenie przesyłki',
    summary:
      'Przewoźnik odpowiada za utratę, ubytek lub uszkodzenie przesyłki powstałe od przyjęcia jej do przewozu do wydania (art. 65). Jeżeli uszkodzenie nie daje się zauważyć z zewnątrz, uprawniony może żądać ustalenia stanu przesyłki niezwłocznie po ujawnieniu szkody, nie później niż w ciągu 7 dni od odbioru (art. 74 ust. 3). Przyjęcie przesyłki bez zastrzeżeń co do zasady powoduje wygaśnięcie roszczeń, z wyjątkami z art. 76. Roszczenia przedawniają się z upływem roku (art. 77). W zakupie konsumenckim podstawową drogą jest reklamacja u sprzedawcy z tytułu niezgodności towaru z umową; przepisy przewozowe mają znaczenie pomocnicze, gdy dochodzisz roszczeń od przewoźnika.',
    consumerText:
      'Kurier uszkodził paczkę? Najpierw reklamuj u sprzedawcy – to on odpowiada wobec Ciebie za towar niezgodny z umową. Równolegle zabezpiecz dowody: zdjęcia, protokół, nagranie z dostawy. Jeżeli chcesz dochodzić roszczeń bezpośrednio od przewoźnika, pamiętaj o krótkich terminach: przy szkodzie ukrytej żądanie ustalenia stanu przesyłki trzeba zgłosić najpóźniej w 7 dni od odbioru, a roszczenia przedawniają się po roku.',
    sourceUrl: 'https://eli.gov.pl/eli/acts/DU/2024/1262/text.html',
    sourceLabel: 'ELI – Prawo przewozowe (Dz.U. 2024 poz. 1262)',
  },
};

export const GOODS_CATEGORIES = new Set([
  'telefon',
  'komputer',
  'agd',
  'zakupy-online',
  'uszkodzona-przesylka',
  'samochod',
  'obuwie-odziez',
]);

export const WITHDRAWAL_PATTERN =
  /(odst[aą]p|odstap|zwrot|zwr[oó]c|rezygn|uniewa[zż]|14 dni|czterna[sś]cie)/i;

export function selectDocumentBases(categorySlug: string, expectation = ''): LegalBasisId[] {
  if (categorySlug === 'zakupy-online') {
    if (WITHDRAWAL_PATTERN.test(expectation)) return ['withdrawal'];
    return ['goods_nonconformity'];
  }
  if (categorySlug === 'uszkodzona-przesylka') return ['goods_nonconformity'];
  if (categorySlug === 'remont') return ['services_warranty', 'complaint_14_days'];
  if (categorySlug === 'telekomunikacja') return ['telecom'];
  if (categorySlug === 'wakacje') return ['travel'];
  if (categorySlug === 'finanse') return ['financial'];
  if (categorySlug === 'inny') return ['complaint_14_days'];
  if (GOODS_CATEGORIES.has(categorySlug)) return ['goods_nonconformity'];
  return ['complaint_14_days'];
}

export function getRelatedBases(categorySlug: string): LegalBasisId[] {
  const base = selectDocumentBases(categorySlug, '');
  if (categorySlug === 'zakupy-online') return ['goods_nonconformity', 'withdrawal'];
  if (categorySlug === 'uszkodzona-przesylka') return ['goods_nonconformity', 'carrier'];
  if (categorySlug === 'remont') return ['services_warranty', 'complaint_14_days'];
  if (categorySlug === 'inny') return ['complaint_14_days', 'goods_nonconformity', 'withdrawal'];
  return base;
}

export function legalEntries(ids: string[]): LegalBasis[] {
  return ids
    .map((id) => LEGAL_BASES[id as LegalBasisId])
    .filter((entry): entry is LegalBasis => Boolean(entry));
}

export function legalContextForPrompt(ids: LegalBasisId[]): string {
  return legalEntries(ids)
    .map(
      (b) =>
        `- [${b.id}] ${b.title}: ${b.act}, ${b.citation}. ${b.summary}`,
    )
    .join('\n');
}

export const AI_LIMITATIONS_TEXT =
  'Reklamator AI nie jest kancelarią prawną ani radcą prawnym. Aplikacja pomaga przygotować pismo na podstawie podanych informacji i zweryfikowanej bazy przepisów. Nie gwarantuje, że sprzedawca, organizator lub sąd uwzględni reklamację. W sprawach skomplikowanych, o wysokiej wartości lub gdy doszło do sporu sądowego, skonsultuj się z prawnikiem, rzecznikiem konsumentów lub organizacją konsumencką.';
