export interface CategorySeed {
  slug: string;
  name: string;
  icon: string;
  description: string;
  intro: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string;
  claimOptions: string[];
  checklist: string[];
  responseDays: number | null;
  responseNote: string;
  responseBasis: string;
  responseVerified: number;
  sortOrder: number;
}

export interface PlanSeed {
  id: string;
  name: string;
  priceGrosze: number;
  tagline: string;
  features: string[];
  complaintCredits: number;
  responseCredits: number;
  appealCredits: number;
  ocrCredits: number;
  docxAllowed: number;
  pdfAllowed: number;
  revisionsPerDoc: number;
  badge: string;
  sortOrder: number;
}

export const PLANS_SEED: PlanSeed[] = [
  {
    id: 'free',
    name: 'Darmowy',
    priceGrosze: 0,
    tagline: 'Sprawdź sytuację i zobacz, jak powinno wyglądać pismo.',
    features: ['Podstawowa analiza problemu', 'Podgląd przykładowego dokumentu', 'Wskazanie zweryfikowanych podstaw prawnych'],
    complaintCredits: 0,
    responseCredits: 0,
    appealCredits: 0,
    ocrCredits: 0,
    docxAllowed: 0,
    pdfAllowed: 0,
    revisionsPerDoc: 0,
    badge: '',
    sortOrder: 0,
  },
  {
    id: 'assistant',
    name: 'Asystent',
    priceGrosze: 999,
    tagline: 'Pytaj Asystenta bez krótkotrwałego limitu.',
    features: ['Do 200 pytań dziennie', 'Bez limitu 20 pytań na 10 minut', 'Pakiet dotyczy Asystenta AI', 'Płatność jednorazowa'],
    complaintCredits: 0,
    responseCredits: 0,
    appealCredits: 0,
    ocrCredits: 0,
    docxAllowed: 0,
    pdfAllowed: 0,
    revisionsPerDoc: 0,
    badge: 'Dla pytających',
    sortOrder: 1,
  },
  {
    id: 'standard',
    name: 'Standard',
    priceGrosze: 1499,
    tagline: 'Jedna reklamacja gotowa do wysłania.',
    features: ['Jeden dokument reklamacyjny', 'Pobranie PDF', 'Kopiowanie treści', 'Edycja i korekta z AI'],
    complaintCredits: 1,
    responseCredits: 0,
    appealCredits: 0,
    ocrCredits: 0,
    docxAllowed: 0,
    pdfAllowed: 1,
    revisionsPerDoc: 3,
    badge: 'Najczęściej wybierany',
    sortOrder: 2,
  },
  {
    id: 'premium',
    name: 'Premium',
    priceGrosze: 2999,
    tagline: 'Reklamacja, analiza odpowiedzi i odwołanie.',
    features: ['Reklamacja', 'Analiza odpowiedzi sprzedawcy', 'Jedno odwołanie', 'Pobieranie PDF i DOCX'],
    complaintCredits: 1,
    responseCredits: 1,
    appealCredits: 1,
    ocrCredits: 0,
    docxAllowed: 1,
    pdfAllowed: 1,
    revisionsPerDoc: 3,
    badge: '',
    sortOrder: 3,
  },
  {
    id: 'pro',
    name: 'Pro',
    priceGrosze: 3999,
    tagline: 'Wiele spraw, analiza dokumentów i pełna kontrola.',
    features: ['Kilka dokumentów (do 8)', 'Historia spraw', 'Analiza dokumentów i zdjęć (do 10 stron)', 'Dodatkowe funkcje AI'],
    complaintCredits: 8,
    responseCredits: 8,
    appealCredits: 8,
    ocrCredits: 10,
    docxAllowed: 1,
    pdfAllowed: 1,
    revisionsPerDoc: 5,
    badge: 'Dla wymagających',
    sortOrder: 4,
  },
];

const GOODS_RESPONSE_NOTE =
  'Sprzedawca ma 14 dni od otrzymania reklamacji na odpowiedź. Brak odpowiedzi oznacza, że reklamację uważa się za uznaną. Termin liczy się od dnia otrzymania pisma, nie od dnia jego wysłania.';
const GOODS_RESPONSE_BASIS = 'art. 7a ustawy o prawach konsumenta';

export const CATEGORIES_SEED: CategorySeed[] = [
  {
    slug: 'telefon',
    name: 'Reklamacja telefonu',
    icon: 'Smartphone',
    description: 'Telefon nie działa, ma wadę fabryczną albo nie odpowiada umowie.',
    intro:
      'Telefon przestał się włączać, rozładowuje się w kilka godzin, ma martwe piksele albo nie spełnia parametrów z oferty? Masz prawa wobec sprzedawcy. Reklamację kierujesz do sklepu, w którym kupiłeś urządzenie – nie musisz najpierw wysyłać go do producenta. Poniżej znajdziesz sprawdzone podstawy prawne, listę dowodów i miejsce, w którym przygotujesz pismo.',
    seoTitle: 'Reklamacja telefonu – wzór pisma i prawa konsumenta 2026',
    seoDescription:
      'Telefon z wadą? Sprawdź, jak napisać reklamację telefonu do sprzedawcy, jakie masz prawa i ile czasu ma sklep na odpowiedź. Wygeneruj pismo z Reklamator AI.',
    keywords: 'reklamacja telefonu, wadliwy telefon, niezgodność towaru z umową, naprawa, wymiana',
    claimOptions: ['Naprawa telefonu', 'Wymiana na nowy', 'Obniżenie ceny', 'Odstąpienie od umowy i zwrot pieniędzy'],
    checklist: ['Dowód zakupu (paragon, faktura, potwierdzenie przelewu)', 'Zdjęcia lub nagranie wady', 'Opis objawów i data ich ujawnienia', 'Historia dotychczasowych zgłoszeń (jeśli była)', 'Karta gwarancyjna – jeśli została wydana'],
    responseDays: 14,
    responseNote: GOODS_RESPONSE_NOTE,
    responseBasis: GOODS_RESPONSE_BASIS,
    responseVerified: 1,
    sortOrder: 1,
  },
  {
    slug: 'komputer',
    name: 'Reklamacja komputera',
    icon: 'Laptop',
    description: 'Laptop, komputer stacjonarny lub podzespół nie działa poprawnie.',
    intro:
      'Laptop się zawiesza, ekran ma wady, a komputer nie osiąga wydajności zapisanej w ofercie? Odpowiedzialność za niezgodność towaru z umową ponosi sprzedawca. Pismo może obejmować zarówno sprzęt nowy, jak i poleasingowy czy powystawowy – w takich przypadkach warto dokładnie opisać, co obiecano w aukcji lub umowie.',
    seoTitle: 'Reklamacja komputera i laptopa – wzór pisma 2026',
    seoDescription:
      'Komputer lub laptop z wadą? Przygotuj reklamację do sprzedawcy, wskaż żądanie i sprawdź swoje prawa. Generator pism konsumenckich Reklamator AI.',
    keywords: 'reklamacja laptopa, reklamacja komputera, wadliwy sprzęt, niezgodność z umową',
    claimOptions: ['Naprawa sprzętu', 'Wymiana na nowy', 'Obniżenie ceny', 'Odstąpienie od umowy i zwrot pieniędzy'],
    checklist: ['Dowód zakupu i opis konfiguracji z oferty', 'Zrzuty ekranu lub nagrania błędu', 'Opis testów i komunikatów systemowych', 'Historia serwisu (jeśli była)', 'Zdjęcia stanu fizycznego urządzenia'],
    responseDays: 14,
    responseNote: GOODS_RESPONSE_NOTE,
    responseBasis: GOODS_RESPONSE_BASIS,
    responseVerified: 1,
    sortOrder: 2,
  },
  {
    slug: 'agd',
    name: 'Reklamacja sprzętu AGD',
    icon: 'WashingMachine',
    description: 'Pralka, zmywarka, lodówka lub inny sprzęt AGD ma wadę.',
    intro:
      'Pralka przecieka, zmywarka nie domywa, a lodówka nie utrzymuje temperatury? Niezależnie od gwarancji producenta odpowiada wobec Ciebie sprzedawca. Możesz żądać naprawy lub wymiany, a gdy wada jest istotna – obniżenia ceny albo odstąpienia od umowy. Pamiętaj, że koszty transportu w ramach reklamacji co do zasady ponosi sprzedawca.',
    seoTitle: 'Reklamacja AGD – pralki, zmywarki, lodówki. Wzór pisma 2026',
    seoDescription:
      'Zepsuty sprzęt AGD? Dowiedz się, jak złożyć reklamację, czego możesz żądać od sprzedawcy i w jakim terminie powinien odpowiedzieć. Reklamator AI.',
    keywords: 'reklamacja AGD, reklamacja pralki, reklamacja lodówki, reklamacja zmywarki',
    claimOptions: ['Naprawa sprzętu', 'Wymiana na nowy', 'Obniżenie ceny', 'Odstąpienie od umowy i zwrot pieniędzy'],
    checklist: ['Dowód zakupu i karta gwarancyjna', 'Zdjęcia lub nagranie wady (np. wycieku)', 'Model i numer seryjny urządzenia', 'Opis warunków montażu i eksploatacji', 'Terminy wizyt serwisowych'],
    responseDays: 14,
    responseNote: GOODS_RESPONSE_NOTE,
    responseBasis: GOODS_RESPONSE_BASIS,
    responseVerified: 1,
    sortOrder: 3,
  },
  {
    slug: 'zakupy-online',
    name: 'Reklamacja zakupów internetowych',
    icon: 'ShoppingCart',
    description: 'Towar niezgodny z umową, odstąpienie od umowy lub problem ze zwrotem.',
    intro:
      'Zakupy przez internet dają Ci dwa niezależne narzędzia: reklamację z tytułu niezgodności towaru z umową oraz prawo odstąpienia od umowy w ciągu 14 dni bez podania przyczyny. Wybór właściwej drogi zależy od sytuacji. Jeśli nie otrzymałeś towaru, jest uszkodzony lub niezgodny z opisem – reklamuj. Jeśli po prostu zmieniłeś zdanie – odstąp od umowy.',
    seoTitle: 'Reklamacja zakupów online – zwrot, odstąpienie, wzór pisma',
    seoDescription:
      'Problem z zakupem w internecie? Sprawdź, jak napisać reklamację lub odstąpić od umowy w 14 dni. Zweryfikowane podstawy prawne i generator pisma.',
    keywords: 'reklamacja zakupów internetowych, odstąpienie od umowy, zwrot towaru 14 dni, e-sklep',
    claimOptions: ['Odstąpienie od umowy i zwrot pieniędzy', 'Naprawa towaru', 'Wymiana na nowy', 'Obniżenie ceny', 'Dostarczenie brakującego towaru'],
    checklist: ['Potwierdzenie zamówienia i dowód zapłaty', 'Korespondencja ze sklepem', 'Zdjęcia towaru i opakowania', 'Numer przesyłki i potwierdzenie odbioru', 'Data odebrania przesyłki (dla terminu odstąpienia)'],
    responseDays: 14,
    responseNote:
      'Sprzedawca ma 14 dni od otrzymania reklamacji na odpowiedź; brak odpowiedzi oznacza uznanie reklamacji. Jeżeli składasz odstąpienie od umowy, zwrot płatności następuje niezwłocznie, nie później niż w 14 dni od otrzymania oświadczenia, a towar zwracasz w ciągu 14 dni od odstąpienia (art. 27–34 ustawy o prawach konsumenta).',
    responseBasis: GOODS_RESPONSE_BASIS,
    responseVerified: 1,
    sortOrder: 4,
  },
  {
    slug: 'uszkodzona-przesylka',
    name: 'Reklamacja uszkodzonej przesyłki',
    icon: 'Package',
    description: 'Paczka dotarła uszkodzona, a zawartość jest niezgodna z umową.',
    intro:
      'Paczka przyszła zgnieciona, a sprzęt w środku jest uszkodzony? W zakupie konsumenckim reklamację składasz przede wszystkim do sprzedawcy – odpowiada on za niezgodność towaru z umową. Równolegle zabezpiecz dowody: zdjęcia opakowania i zawartości, protokół kurierski oraz nagranie z dostawy. Jeśli zamierzasz dochodzić roszczeń bezpośrednio od przewoźnika, pamiętaj o bardzo krótkich terminach z Prawa przewozowego.',
    seoTitle: 'Reklamacja uszkodzonej przesyłki – co zrobić krok po kroku',
    seoDescription:
      'Uszkodzona paczka od kuriera? Sprawdź, jak napisać reklamację do sprzedawcy, jakie dowody zebrać i jakie terminy obowiązują. Generator pisma Reklamator AI.',
    keywords: 'reklamacja uszkodzonej przesyłki, uszkodzona paczka, reklamacja kurierska, niezgodność towaru z umową',
    claimOptions: ['Wymiana towaru na wolny od wad', 'Naprawa towaru', 'Obniżenie ceny', 'Odstąpienie od umowy i zwrot pieniędzy', 'Zwrot kosztów dostawy'],
    checklist: ['Zdjęcia całej paczki przed otwarciem i po otwarciu', 'Protokół kurierski lub notatka z odmową spisania', 'Dowód zakupu i potwierdzenie dostawy', 'Nagranie z otwierania przesyłki (jeśli istnieje)', 'Korespondencja ze sprzedawcą i przewoźnikiem'],
    responseDays: 14,
    responseNote: `${GOODS_RESPONSE_NOTE} Przy szkodzie ukrytej, dochodząc roszczeń bezpośrednio od przewoźnika, żądanie ustalenia stanu przesyłki należy zgłosić niezwłocznie, nie później niż w ciągu 7 dni od odbioru (art. 74 ust. 3 Prawa przewozowego).`,
    responseBasis: GOODS_RESPONSE_BASIS,
    responseVerified: 1,
    sortOrder: 5,
  },
  {
    slug: 'samochod',
    name: 'Reklamacja samochodu',
    icon: 'Car',
    description: 'Wady ukryte, niezgodność z opisem lub awarie po zakupie u dealera.',
    intro:
      'Kupiony samochód ma wady ukryte, inne wyposażenie niż w ogłoszeniu albo powtarzające się awarie? Jeżeli kupiłeś pojazd od przedsiębiorcy (dealer, komis), odpowiada on z tytułu niezgodności towaru z umową. Sprawy samochodowe często wymagają opinii rzeczoznawcy i szczegółowej dokumentacji – dlatego pismo powinno być precyzyjne, a przy wysokiej wartości auta warto skonsultować sprawę z prawnikiem.',
    seoTitle: 'Reklamacja samochodu z komisu lub dealera – wzór pisma',
    seoDescription:
      'Wadliwy samochód od dealera lub komisu? Przygotuj reklamację z tytułu niezgodności z umową, opisz wady i swoje żądanie. Sprawdź terminy i prawa konsumenta.',
    keywords: 'reklamacja samochodu, wady ukryte auta, zakup auta od dealera, niezgodność z umową',
    claimOptions: ['Naprawa samochodu', 'Wymiana na inny pojazd', 'Obniżenie ceny', 'Odstąpienie od umowy i zwrot pieniędzy'],
    checklist: ['Umowa sprzedaży, faktura i ogłoszenie pojazdu', 'Historia serwisowa i badanie techniczne', 'Opinia mechanika lub rzeczoznawcy', 'Zdjęcia i nagrania wad', 'Korespondencja ze sprzedawcą'],
    responseDays: 14,
    responseNote: `${GOODS_RESPONSE_NOTE} Sprawy o wysokiej wartości lub sporne ustalenia techniczne skonsultuj z prawnikiem.`,
    responseBasis: GOODS_RESPONSE_BASIS,
    responseVerified: 1,
    sortOrder: 6,
  },
  {
    slug: 'remont',
    name: 'Reklamacja usług remontowych',
    icon: 'Hammer',
    description: 'Wady wykonanych prac, opóźnienia lub niezgodność z umową.',
    intro:
      'Odpadające płytki, nieszczelna instalacja, źle pomalowane ściany albo remont niedokończony w terminie? Przy umowie o dzieło wykonawca odpowiada za wady na zasadach rękojmi. Możesz żądać usunięcia wad w wyznaczonym terminie, a gdy naprawa jest niemożliwa lub zbyt kosztowna – obniżenia wynagrodzenia albo odstąpienia od umowy. Pismo powinno wskazywać konkretne wady, termin ich usunięcia oraz dowody (zdjęcia, umowę, kosztorys).',
    seoTitle: 'Reklamacja usług remontowych – wady pracy, wzór pisma 2026',
    seoDescription:
      'Firma remontowa źle wykonała prace? Sprawdź podstawy prawne, terminy rękojmi i przygotuj reklamację z żądaniem usunięcia wad lub obniżenia zapłaty.',
    keywords: 'reklamacja remontu, wady usługi remontowej, rękojmia za wady dzieła, umowa o dzieło',
    claimOptions: ['Usunięcie wad w wyznaczonym terminie', 'Obniżenie wynagrodzenia', 'Zwrot kosztów naprawy wad', 'Odstąpienie od umowy i zwrot zapłaty'],
    checklist: ['Umowa, kosztorys i harmonogram prac', 'Dowody zapłaty', 'Zdjęcia wad z opisem i datą', 'Opinia innego fachowca (jeśli jest)', 'Historia zgłoszeń do wykonawcy'],
    responseDays: 14,
    responseNote:
      'Ogólny termin odpowiedzi na reklamację konsumencką wynosi 14 dni od jej otrzymania (art. 7a ustawy o prawach konsumenta). Nie ogranicza on terminów dochodzenia roszczeń z tytułu rękojmi za wady dzieła (art. 638 KC).',
    responseBasis: GOODS_RESPONSE_BASIS,
    responseVerified: 1,
    sortOrder: 7,
  },
  {
    slug: 'telekomunikacja',
    name: 'Reklamacja usług telekomunikacyjnych',
    icon: 'RadioTower',
    description: 'Błędna faktura, awaria internetu, przerwy w usłudze lub niedziałający telefon.',
    intro:
      'Zawyżony rachunek, internet, który nie osiąga parametrów, albo brak usługi przez kilka dni? Reklamację składasz u swojego operatora. Od 2024 r. zasady określa Prawo komunikacji elektronicznej: masz 12 miesięcy na reklamację, a operator ma 30 dni na odpowiedź. Jeśli nie odpowie w terminie, reklamacja jest uważana za uwzględnioną.',
    seoTitle: 'Reklamacja u operatora – telefon, internet, faktura. Wzór 2026',
    seoDescription:
      'Reklamacja usług telekomunikacyjnych: 12 miesięcy na złożenie, 30 dni na odpowiedź operatora. Sprawdź aktualne przepisy PKE i wygeneruj pismo.',
    keywords: 'reklamacja usług telekomunikacyjnych, reklamacja operatora, błędna faktura, awaria internetu, PKE',
    claimOptions: ['Korekta faktury i zwrot nadpłaty', 'Usunięcie awarii i przywrócenie usługi', 'Odszkodowanie za przerwę w usłudze', 'Rozwiązanie umowy bez kary', 'Rekompensata za niezgodną z umową prędkość internetu'],
    checklist: ['Umowa i regulamin usługi', 'Faktury oraz szczegółowy wykaz opłat', 'Zrzuty ekranu z pomiarów prędkości i panelu klienta', 'Zgłoszenia awarii z numerami ticketów', 'Daty i czas trwania przerw w usłudze'],
    responseDays: 30,
    responseNote:
      'Operator ma 30 dni od złożenia reklamacji na odpowiedź. Brak odpowiedzi w tym terminie oznacza uwzględnienie reklamacji. Reklamację można złożyć w ciągu 12 miesięcy od zdarzenia (art. 378 Prawa komunikacji elektronicznej).',
    responseBasis: 'art. 378 ustawy – Prawo komunikacji elektronicznej',
    responseVerified: 1,
    sortOrder: 8,
  },
  {
    slug: 'wakacje',
    name: 'Reklamacja wakacji i wycieczek',
    icon: 'Plane',
    description: 'Niezgodny hotel, brak świadczeń, zmiana programu lub zepsuty wypoczynek.',
    intro:
      'Hotel nie odpowiadał opisowi, plaża była zamknięta, a wycieczka fakultatywna się nie odbyła? Organizator turystyki odpowiada za wykonanie usług objętych umową. Zgłoś problem niezwłocznie, najlepiej jeszcze na miejscu, i zbierz dowody. Po powrocie możesz żądać obniżenia ceny za okres niezgodności oraz odszkodowania, a w odpowiednich przypadkach zadośćuczynienia. Uwaga: obecne przepisy nie narzucają jednego uniwersalnego terminu odpowiedzi organizatora – sprawdź umowę.',
    seoTitle: 'Reklamacja wycieczki – niezgodny hotel, brak świadczeń. Wzór 2026',
    seoDescription:
      'Wycieczka niezgodna z umową? Sprawdź, jak złożyć reklamację do biura podróży, jakich roszczeń żądać i jakie masz terminy. Generator pisma Reklamator AI.',
    keywords: 'reklamacja wycieczki, reklamacja wakacji, niezgodny hotel, biuro podróży, obniżenie ceny imprezy',
    claimOptions: ['Obniżenie ceny imprezy turystycznej', 'Odszkodowanie za szkodę', 'Zadośćuczynienie za krzywdę', 'Zwrot kosztów wydatków poniesionych z powodu niezgodności'],
    checklist: ['Umowa o udział w imprezie turystycznej i oferta', 'Potwierdzenie wpłaty całej ceny', 'Zdjęcia i nagrania miejsca oraz świadczeń', 'Zgłoszenie niezgodności rezydentowi lub organizatorowi', 'Korespondencja, nazwiska świadków, paragony za usługi zastępcze'],
    responseDays: null,
    responseNote:
      'Przepisy nie określają jednego uniwersalnego terminu odpowiedzi organizatora na reklamację. Sprawdź termin w umowie i warunkach uczestnictwa. Roszczenia przedawniają się z upływem 3 lat (art. 50 ust. 4 ustawy o imprezach turystycznych).',
    responseBasis: 'brak uniwersalnego terminu ustawowego – sprawdź umowę',
    responseVerified: 0,
    sortOrder: 9,
  },
  {
    slug: 'finanse',
    name: 'Reklamacja usług finansowych',
    icon: 'Landmark',
    description: 'Bank, ubezpieczyciel, firma pożyczkowa lub nieautoryzowana transakcja.',
    intro:
      'Bank odrzucił reklamację, ubezpieczyciel zaniżył odszkodowanie, a z karty zniknęły pieniądze? Najpierw złóż reklamację do instytucji finansowej. Co do zasady ma ona 30 dni na odpowiedź, a w szczególnie skomplikowanej sprawie do 60 dni. Dla usług płatniczych obowiązują krótsze terminy: 15 dni roboczych, w sprawach skomplikowanych 35 dni roboczych. Po odmowie możesz zwrócić się do Rzecznika Finansowego.',
    seoTitle: 'Reklamacja do banku, ubezpieczyciela lub firmy pożyczkowej – wzór',
    seoDescription:
      'Reklamacja usług finansowych: 30 dni na odpowiedź (60 w sprawach skomplikowanych), 15/35 dni roboczych dla usług płatniczych. Przygotuj pismo z Reklamator AI.',
    keywords: 'reklamacja banku, reklamacja ubezpieczyciela, reklamacja usług finansowych, Rzecznik Finansowy, nieautoryzowana transakcja',
    claimOptions: ['Zwrot środków', 'Wypłata odszkodowania w pełnej wysokości', 'Korekta umowy lub salda', 'Uznanie reklamacji i wyjaśnienie sprawy'],
    checklist: ['Umowa, polisa lub regulamin produktu', 'Wyciąg z konta i historia transakcji', 'Decyzja lub odpowiedź instytucji', 'Zgłoszenie szkody i dokumenty potwierdzające', 'Korespondencja z bankiem lub ubezpieczycielem'],
    responseDays: 30,
    responseNote:
      'Podmiot rynku finansowego odpowiada bez zbędnej zwłoki, nie później niż w 30 dni od otrzymania reklamacji. W szczególnie skomplikowanych sprawach termin może wynieść do 60 dni, z wyjaśnieniem przyczyn opóźnienia. Dla usług płatniczych terminy wynoszą 15 dni roboczych (35 dni roboczych w sprawach skomplikowanych). Brak odpowiedzi w terminie oznacza rozpatrzenie reklamacji zgodnie z wolą klienta.',
    responseBasis: 'art. 6–8 ustawy o rozpatrywaniu reklamacji przez podmioty rynku finansowego',
    responseVerified: 1,
    sortOrder: 10,
  },
  {
    slug: 'obuwie-odziez',
    name: 'Reklamacja obuwia i odzieży',
    icon: 'Shirt',
    description: 'Rozklejone buty, przetarta odzież lub wada ujawniona po krótkim używaniu.',
    intro:
      'Buty rozkleiły się po miesiącu, kurtka puściła szew, a sweter stracił kolor po pierwszym praniu? To może być niezgodność towaru z umową. Reklamację składasz u sprzedawcy, dołączając dowód zakupu i zdjęcia wady. Pamiętaj, że sposób użytkowania i pielęgnacji ma znaczenie – opisz, jak dbałeś o rzecz i kiedy wada się pojawiła.',
    seoTitle: 'Reklamacja butów i odzieży – wzór pisma i prawa konsumenta',
    seoDescription:
      'Rozklejone buty lub wadliwa odzież? Sprawdź, jak napisać reklamację, czego żądać od sprzedawcy i ile ma czasu na odpowiedź. Generator pisma Reklamator AI.',
    keywords: 'reklamacja butów, reklamacja odzieży, rozklejone buty, wadliwa kurtka, niezgodność towaru z umową',
    claimOptions: ['Naprawa towaru', 'Wymiana na nowy', 'Obniżenie ceny', 'Odstąpienie od umowy i zwrot pieniędzy'],
    checklist: ['Dowód zakupu', 'Zdjęcia wady z różnych stron', 'Opis daty ujawnienia wady i sposobu użytkowania', 'Etykieta i informacje o pielęgnacji', 'Historia zgłoszeń reklamacyjnych'],
    responseDays: 14,
    responseNote: GOODS_RESPONSE_NOTE,
    responseBasis: GOODS_RESPONSE_BASIS,
    responseVerified: 1,
    sortOrder: 11,
  },
  {
    slug: 'inny',
    name: 'Inny problem konsumencki',
    icon: 'FileText',
    description: 'Nie widzisz swojej sprawy? Opisz problem, a pomożemy wybrać drogę.',
    intro:
      'Nie każda sprawa mieści się w jednej kategorii. Jeśli masz problem z usługą, towarem lub sprzedawcą, opisz go dokładnie. Asystent AI pomoże wskazać możliwe podstawy prawne i zaproponuje dalsze kroki. Pamiętaj: przy nietypowych sprawach nie wyznaczamy automatycznie terminu odpowiedzi – może zależeć od rodzaju umowy i przepisów szczególnych.',
    seoTitle: 'Inna reklamacja konsumencka – opisz sprawę i wygeneruj pismo',
    seoDescription:
      'Nietypowy problem konsumencki? Opisz sytuację, sprawdź możliwe podstawy prawne i przygotuj pismo reklamacyjne z pomocą Reklamator AI.',
    keywords: 'reklamacja konsumencka, pismo reklamacyjne, prawa konsumenta, inny problem',
    claimOptions: ['Naprawa lub usunięcie wady', 'Wymiana towaru', 'Zwrot pieniędzy', 'Obniżenie ceny', 'Inne – opisz poniżej'],
    checklist: ['Umowa, potwierdzenie zakupu lub zlecenia', 'Opis przebiegu sprawy z datami', 'Korespondencja z przedsiębiorcą', 'Zdjęcia, nagrania lub inne dowody', 'Dokumenty potwierdzające poniesione koszty'],
    responseDays: null,
    responseNote:
      'Nie wyznaczamy automatycznie terminu odpowiedzi dla tej kategorii. Ogólna zasada z art. 7a ustawy o prawach konsumenta to 14 dni, ale przepisy szczególne mogą ustalać inne terminy. Zweryfikuj podstawę prawną lub skonsultuj sprawę z prawnikiem.',
    responseBasis: 'weryfikacja indywidualna – art. 7a może nie mieć zastosowania',
    responseVerified: 0,
    sortOrder: 12,
  },
];

export const FAQS_SEED = [
  {
    question: 'Czy Reklamator AI to kancelaria prawna?',
    answer:
      'Nie. Reklamator AI to narzędzie technologiczne, które pomaga opisać sprawę, wskazać zweryfikowane podstawy prawne i przygotować projekt pisma. Nie świadczymy pomocy prawnej w rozumieniu ustawy o radcach prawnych ani adwokatach i nie gwarantujemy wyniku sprawy. W sprawach skomplikowanych skonsultuj się z prawnikiem lub rzecznikiem konsumentów.',
    category: 'Ogólne',
    sortOrder: 1,
  },
  {
    question: 'Czy mogę sprawdzić swoje prawa bez płacenia?',
    answer:
      'Tak. Bezpłatna analiza wstępna pokazuje możliwe podstawy prawne, prawa konsumenta wyjaśnione prostym językiem i proponowaną drogę działania. Możesz też obejrzeć przykładowy dokument. Pełne pismo zapisane na koncie, pobranie PDF lub DOCX oraz funkcje analizy odpowiedzi wymagają wybranego pakietu.',
    category: 'Płatności',
    sortOrder: 2,
  },
  {
    question: 'Ile trwa przygotowanie pisma?',
    answer:
      'Wypełnienie formularza zajmuje zwykle 3–5 minut. Generowanie pisma trwa kilkanaście sekund. Dokument możesz od razu edytować, skopiować i pobrać w wybranym formacie dostępnym w Twoim pakiecie.',
    category: 'Dokumenty',
    sortOrder: 3,
  },
  {
    question: 'Czy wygenerowane pismo gwarantuje wygranie reklamacji?',
    answer:
      'Nie. Pismo zwiększa przejrzystość i porządkuje argumenty, ale każdą sprawę rozpatruje przedsiębiorca, a w razie sporu – sąd lub organ. Wynik zależy od faktów, dowodów i przepisów. Reklamator AI nie gwarantuje uznania reklamacji.',
    category: 'Dokumenty',
    sortOrder: 4,
  },
  {
    question: 'Jak działa płatność i kiedy otrzymam dostęp?',
    answer:
      'Płatność za pakiet wykonujesz przelewem tradycyjnym na rachunek bankowy Operatora. Numer konta, kwotę i tytuł przelewu zobaczysz od razu po kliknięciu „Kup pakiet”. Dokument i funkcje pakietu odblokowują się po potwierdzeniu wpłaty przez Operatora — zwykle w ciągu jednego dnia roboczego. Nie otrzymasz dostępu „na próbę” przed potwierdzeniem płatności.',
    category: 'Płatności',
    sortOrder: 5,
  },
  {
    question: 'Czy mogę edytować dokument i wygenerować poprawioną wersję?',
    answer:
      'Tak. Każdy dokument možesz edytować ręcznie, a także poprosić AI o poprawę wskazanego fragmentu. Liczba korekt zależy od pakietu. Zmiany zapisujesz na koncie, a pobrany plik odzwierciedla aktualną treść.',
    category: 'Dokumenty',
    sortOrder: 6,
  },
  {
    question: 'Co się dzieje z moimi zdjęciami paragonów i umów?',
    answer:
      'Pliki są szyfrowane na serwerze i przypisane wyłącznie do Twojego konta. Możesz je usunąć w każdej chwili. Analiza zdjęć wysyła ich treść do dostawcy modelu AI wyłącznie w celu odczytania danych; nie wykorzystujemy Twoich dokumentów do trenowania modeli. Szczegóły opisuje Polityka prywatności.',
    category: 'Prywatność',
    sortOrder: 7,
  },
  {
    question: 'Czy AI wymyśla przepisy i terminy?',
    answer:
      'Nie pozwalamy modelowi na samodzielne wskazywanie przepisów. Podstawy prawne i terminy pochodzą z zamkniętej, zweryfikowanej bazy opracowanej na podstawie oficjalnych tekstów aktów prawnych (stan na 19 grudnia 2026 r.). Jeśli sprawa wymaga indywidualnej kwalifikacji, aplikacja wyraźnie to sygnalizuje i nie wyznacza terminu automatycznie.',
    category: 'Zaufanie',
    sortOrder: 8,
  },
  {
    question: 'Jak usunąć konto i wszystkie dane?',
    answer:
      'Wejdź w Panel → Profil → Usuń konto. Po potwierdzeniu hasła usuwamy dokumenty, pliki, przypomnienia i notatki oraz zamykamy konto. Dane z transakcji księgowych są anonimizowane i przechowywane wyłącznie przez okres wymagany przepisami podatkowymi.',
    category: 'Prywatność',
    sortOrder: 9,
  },
];

export const SETTINGS_SEED: Record<string, string> = {
  hero_badge: 'Polskie prawo konsumenckie · wsparcie AI',
  hero_title: 'Twoje prawa.\nNasza technologia.\nTwoja reklamacja gotowa w kilka minut.',
  hero_subtitle:
    'Opisz problem swoimi słowami. Reklamator AI wskaże właściwą podstawę prawną, przygotuje profesjonalne pismo i przypomni o terminach — bez prawniczego żargonu.',
  contact_email: 'kontakt@reklamator.ai',
  contact_phone: '',
  company_name: 'Reklamator AI',
  company_address: '',
  company_nip: '',
  bank_owner: '',
  bank_account: '',
  blik_phone: '',
  footer_note:
    'Reklamator AI wspiera w przygotowaniu pism konsumenckich. Nie jest kancelarią prawną i nie gwarantuje wyniku sprawy.',
  ai_disclaimer:
    'Reklamator AI nie jest kancelarią prawną ani radcą prawnym. Aplikacja pomaga przygotować pismo na podstawie podanych informacji i zweryfikowanej bazy przepisów. Nie gwarantuje, że sprzedawca, organizator lub sąd uwzględni reklamację. W sprawach skomplikowanych, o wysokiej wartości lub gdy doszło do sporu sądowego, skonsultuj się z prawnikiem, rzecznikiem konsumentów lub organizacją konsumencką.',
  ai_consent_note:
    'Administrator konfiguruje dostawcę AI po stronie serwera. Bez klucza API aplikacja działa w trybie szablonowym i wyraźnie to oznacza.',
};
