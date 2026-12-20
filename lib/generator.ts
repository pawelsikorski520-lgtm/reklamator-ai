import 'server-only';
import { z } from 'zod';
import { callAiJson, isAiConfigured } from './ai';
import { PROOF_OPTIONS } from './constants';
import {
  LEGAL_BASES,
  LEGAL_VERIFIED_AT,
  getRelatedBases,
  legalContextForPrompt,
  legalEntries,
  selectDocumentBases,
  WITHDRAWAL_PATTERN,
  type LegalBasisId,
} from './legal';
import type { ComplaintFields } from './schemas';
import { clampText } from './format';

export interface AnalysisResult {
  summary: string;
  rights: string[];
  recommendedPath: string[];
  checklist: string[];
  legalBasisIds: LegalBasisId[];
  lawyerWarning: string;
  mode: 'ai' | 'template';
  notice?: string;
}

export interface GeneratedLetter {
  title: string;
  contentText: string;
  legalBasisIds: LegalBasisId[];
  mode: 'ai' | 'template';
  model: string | null;
}

export interface ReplyAnalysis {
  summary: string;
  addressedClaim: 'tak' | 'czesciowo' | 'nie' | 'niejasne';
  addressedPoints: string[];
  missingPoints: string[];
  assessment: string;
  nextSteps: string[];
  appealPossible: boolean;
  appealGrounds: string[];
  lawyerRecommended: boolean;
  legalBasisIds: LegalBasisId[];
}

export interface AssistantResult {
  answer: string;
  legalBasisIds: LegalBasisId[];
  consultLawyer: boolean;
  followUpQuestions: string[];
  mode: 'ai' | 'template';
}

export interface ExtractedDocument {
  documentType: string;
  sellerName: string;
  sellerAddress: string;
  sellerNid: string;
  purchaseDate: string;
  productName: string;
  price: string;
  receiptNumber: string;
  warrantyUntil: string;
  keyFacts: string[];
  summary: string;
  confidence: 'high' | 'medium' | 'low';
  warnings: string[];
}

interface CategoryLike {
  slug: string;
  name: string;
  description: string;
  intro: string;
  claimOptions: string[];
  checklist: string[];
  responseDays: number | null;
  responseNote: string;
  responseBasis: string;
  responseVerified: number;
}

const MONTHS_PL = [
  'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
];

export function datePl(value: string | Date): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return `${d} ${MONTHS_PL[m - 1]} ${y} r.`;
  }
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);
  return `${date.getDate()} ${MONTHS_PL[date.getMonth()]} ${date.getFullYear()} r.`;
}

export function todayPl(): string {
  return datePl(new Date());
}

function proofLabel(value: string): string {
  return PROOF_OPTIONS.find((p) => p.value === value)?.label ?? 'dowód zakupu';
}

function firstNameOrFull(fields: ComplaintFields): string {
  return fields.consumerName?.trim() || '[Imię i nazwisko]';
}

function normalizeSentence(text: string): string {
  const t = text.trim();
  if (!t) return '';
  return t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?…]$/.test(t) ? '' : '.');
}

function legalIdsFromAi(value: unknown, allowed: string[]): LegalBasisId[] {
  if (!Array.isArray(value)) return [];
  const filtered = value.filter((v): v is string => typeof v === 'string' && allowed.includes(v));
  return Array.from(new Set(filtered)) as LegalBasisId[];
}

// ---------------------------------------------------------------------------
// Analiza wstępna (darmowa)
// ---------------------------------------------------------------------------

function templateAnalysis(fields: ComplaintFields, category: CategoryLike, related: LegalBasisId[], notice?: string): AnalysisResult {
  const entries = legalEntries(related);
  const rights = entries.map((e) => e.consumerText);
  let recommendedPath: string[];
  if (category.slug === 'zakupy-online' && /odst[aą]p|odstap|zwrot|zwr[oó]c|rezygn|uniewa[zż]/i.test(fields.expectation)) {
    recommendedPath = [
      'Wyślij oświadczenie o odstąpieniu od umowy e-mailem lub listem i zachowaj potwierdzenie wysłania.',
      'Odeślij towar w ciągu 14 dni od odstąpienia i zachowaj dowód nadania.',
      'Jeśli sklep nie zwróci płatności w terminie, wyślij wezwanie do zapłaty, a potem rozważ pomoc rzecznika konsumentów.',
    ];
  } else if (category.slug === 'telekomunikacja') {
    recommendedPath = [
      'Złóż reklamację u operatora w ciągu 12 miesięcy od zdarzenia.',
      'Dołącz faktury, zrzuty ekranu z pomiarów lub panelu klienta oraz numery zgłoszeń awarii.',
      'Operator ma 30 dni na odpowiedź. Brak odpowiedzi oznacza uwzględnienie reklamacji.',
      'Po odmowie możesz zwrócić się do Prezesa UKE w trybie pozasądowym albo do sądu.',
    ];
  } else if (category.slug === 'finanse') {
    recommendedPath = [
      'Złóż reklamację do banku, ubezpieczyciela lub innej instytucji finansowej.',
      'Dołącz umowę, wyciągi, decyzję oraz korespondencję i podaj konkretną kwotę roszczenia.',
      'Instytucja ma 30 dni na odpowiedź (do 60 dni w sprawach skomplikowanych; usługi płatnicze: 15/35 dni roboczych).',
      'Po odmowie rozważ wniosek o interwencję do Rzecznika Finansowego.',
    ];
  } else if (category.slug === 'wakacje') {
    recommendedPath = [
      'Zabezpiecz umowę, ofertę, zdjęcia i zgłoszenie niezgodności złożone na miejscu.',
      'Wyślij reklamację do organizatora lub agenta turystycznego z konkretnym żądaniem.',
      'Sprawdź w umowie termin odpowiedzi – przepisy nie ustalają jednego uniwersalnego terminu.',
      'Przy odmowie skonsultuj sprawę z rzecznikiem konsumentów lub prawnikiem.',
    ];
  } else if (category.slug === 'remont') {
    recommendedPath = [
      'Zabezpiecz umowę, kosztorys, zdjęcia wad i dowody zapłaty.',
      'Wyślij pismo z żądaniem usunięcia wad w wyznaczonym terminie.',
      'Jeśli wykonawca nie usunie wad, rozważ obniżenie wynagrodzenia albo odstąpienie od umowy.',
      'Przy sporze o zakres wad zamów opinię innego fachowca.',
    ];
  } else if (['telefon', 'komputer', 'agd', 'zakupy-online', 'uszkodzona-przesylka', 'samochod', 'obuwie-odziez'].includes(category.slug)) {
    recommendedPath = [
      'Zbierz dowód zakupu, zdjęcia wady, historię zgłoszeń i korespondencję ze sprzedawcą.',
      'Wyślij reklamację do sprzedawcy z jednym, konkretnym żądaniem.',
      'Zachowaj potwierdzenie wysłania. Sprzedawca ma 14 dni od otrzymania pisma na odpowiedź; brak odpowiedzi oznacza uznanie reklamacji.',
      'Przy odmowie rozważ rzecznika konsumentów, Inspekcję Handlową lub sąd.',
    ];
  } else {
    recommendedPath = [
      'Przygotuj zwięzły opis sprawy z datami i zbierz dokumenty potwierdzające zakup oraz korespondencję.',
      'Wyślij pismo do przedsiębiorcy z konkretnym żądaniem i terminem odpowiedzi wynikającym z przepisów.',
      'Zachowaj dowód wysłania i poczekaj na odpowiedź.',
      'Jeśli sprawa jest nietypowa, skonsultuj ją z rzecznikiem konsumentów lub prawnikiem.',
    ];
  }

  const checklist = [...category.checklist];
  if (fields.proof === 'brak') checklist.unshift('Brak dowodu zakupu – dodaj potwierdzenie transakcji, wyciąg z konta lub historię zamówienia.');
  if (fields.priorComplaint === 'tak') checklist.push('Dołącz kopię wcześniejszej reklamacji i odpowiedzi sprzedawcy.');
  if (category.slug === 'zakupy-online' && /odst[aą]p|odstap|zwrot|zwr[oó]c|rezygn|uniewa[zż]/i.test(fields.expectation)) {
    checklist.unshift('Data odebrania przesyłki – od niej liczy się 14-dniowy termin odstąpienia.');
  }

  const lawyerWarning =
    ['samochod', 'finanse', 'wakacje', 'inny'].includes(category.slug) || Number(String(fields.price).replace(',', '.')) >= 5000
      ? 'Ta sprawa może wymagać indywidualnej oceny prawnej. Przed wysłaniem pisma lub pozwu warto skonsultować ją z prawnikiem, rzecznikiem konsumentów albo organizacją konsumencką.'
      : 'Analiza ma charakter informacyjny i nie jest poradą prawną. Jeśli sprzedawca zakwestionuje Twoje żądanie lub sprawa jest nietypowa, skonsultuj się z rzecznikiem konsumentów lub prawnikiem.';

  return {
    summary: `Sprawa dotyczy: ${category.name.toLowerCase()}${fields.productName ? ` – ${fields.productName}` : ''}. Z opisu wynika: ${clampText(normalizeSentence(fields.whatHappened), 320)}`,
    rights,
    recommendedPath,
    checklist,
    legalBasisIds: related,
    lawyerWarning,
    mode: 'template',
    ...(notice ? { notice } : {}),
  };
}

const aiAnalysisSchema = z.object({
  summary: z.string().trim().min(20).max(900),
  rights: z.array(z.string().trim().min(10).max(900)).min(1).max(4),
  recommended_path: z.array(z.string().trim().min(10).max(500)).min(2).max(6),
  checklist: z.array(z.string().trim().min(3).max(300)).min(1).max(10),
  legal_basis_ids: z.array(z.string()).max(8),
  lawyer_warning: z.string().trim().min(10).max(700),
});

export async function analyzeSituation(
  fields: ComplaintFields,
  category: CategoryLike,
): Promise<AnalysisResult> {
  const related = getRelatedBases(category.slug);
  if (!isAiConfigured()) return templateAnalysis(fields, category, related);

  const result = await callAiJson<unknown>({
    system: `Jesteś ostrożnym asystentem praw konsumenta w Polsce. Odpowiadasz wyłącznie po polsku, prostym językiem, bez prawniczego żargonu. Nie wolno Ci wymyślać przepisów, numerów artykułów, terminów ani obiecywać wyniku sprawy. Korzystasz WYŁĄCZNIE z poniższej zweryfikowanej bazy prawnej (stan na ${LEGAL_VERIFIED_AT}). Jeśli faktów nie da się ocenić na jej podstawie, napisz to wyraźnie i zasugeruj konsultację. Zwróć wyłącznie JSON o strukturze: {"summary": string, "rights": string[], "recommended_path": string[], "checklist": string[], "legal_basis_ids": string[], "lawyer_warning": string}. Użyj w "legal_basis_ids" tylko identyfikatorów z listy: ${related.join(', ')}.\n\nBAZA WIEDZY:\n${legalContextForPrompt(related)}`,
    user: `KATEGORIA: ${category.name}\nOPIS SPRAWY: ${fields.whatHappened}\nPRZEDMIOT: ${fields.productName || '(nie podano)'}\nDATA ZAKUPU: ${fields.purchaseDate}\nMIEJSCE ZAKUPU: ${fields.purchasePlace}\nCENA: ${fields.price || '(nie podano)'}\nDOWÓD ZAKUPU: ${proofLabel(fields.proof)}\nOCZEKIWANIE: ${fields.expectation}\nWCZEŚNIEJSZA REKLAMACJA: ${fields.priorComplaint === 'tak' ? fields.priorComplaintDetails || 'tak' : 'nie'}\n\nPrzygotuj wstępną analizę: 2–3 zdania streszczenia, prawa konsumenta wyjaśnione prosto (na podstawie bazy), 3–4 konkretne kroki, listę dowodów do przygotowania oraz ostrzeżenie, kiedy potrzebna jest konsultacja prawnika.`,
    temperature: 0.2,
    maxTokens: 1400,
  });

  if (!result.ok) {
    return templateAnalysis(fields, category, related, 'Model AI był chwilowo niedostępny — pokazujemy analizę w trybie podstawowym (szablon).');
  }
  const parsed = aiAnalysisSchema.safeParse(result.data);
  if (!parsed.success) {
    return templateAnalysis(fields, category, related, 'Odpowiedź modelu AI była niepełna — pokazujemy analizę w trybie podstawowym (szablon).');
  }
  const d = parsed.data;
  const ids = legalIdsFromAi(d.legal_basis_ids, related);
  return {
    summary: d.summary,
    rights: d.rights,
    recommendedPath: d.recommended_path,
    checklist: d.checklist,
    legalBasisIds: ids.length ? ids : related,
    lawyerWarning: d.lawyer_warning,
    mode: 'ai',
  };
}

// ---------------------------------------------------------------------------
// Generowanie dokumentu reklamacyjnego
// ---------------------------------------------------------------------------

function baseTitle(fields: ComplaintFields, category: CategoryLike, basisIds: LegalBasisId[]): string {
  if (basisIds.includes('withdrawal') && category.slug === 'zakupy-online') return 'Odstąpienie od umowy zawartej na odległość';
  if (category.slug === 'inny') return 'Reklamacja konsumencka';
  return category.name;
}

function templateBody(fields: ComplaintFields, category: CategoryLike, basisIds: LegalBasisId[]): string[] {
  const product = fields.productName?.trim() || category.name.replace(/^Reklamacja\s+/i, '').toLowerCase();
  const pricePart = fields.price?.trim() ? ` za cenę ${fields.price.trim()} zł` : '';
  const paragraphs: string[] = [];

  if (basisIds.includes('withdrawal') && category.slug === 'zakupy-online') {
    paragraphs.push(`Niniejszym składam oświadczenie o odstąpieniu od umowy sprzedaży dotyczącej: ${product}, zawartej w dniu ${datePl(fields.purchaseDate)} w ${fields.purchasePlace}${pricePart}.`);
    paragraphs.push('Korzystam z przysługującego mi prawa odstąpienia od umowy zawartej na odległość. Oświadczenie składam w terminie ustawowym i nie podaję przyczyny odstąpienia.');
    paragraphs.push('Jednocześnie potwierdzam, że znane mi są zasady zwrotu towaru oraz zwrotu płatności. Zgodnie z przepisami towar należy odesłać w terminie 14 dni od dnia złożenia niniejszego oświadczenia.');
    return paragraphs;
  }

  paragraphs.push(`W dniu ${datePl(fields.purchaseDate)} nabyłem/am: ${product} w ${fields.purchasePlace}${pricePart}. Dowód zakupu: ${proofLabel(fields.proof)}.`);
  paragraphs.push(normalizeSentence(fields.whatHappened));

  if (basisIds.includes('travel')) {
    paragraphs.push('Opisana sytuacja stanowi niezgodność wykonania imprezy turystycznej z umową. Podjąłem/ęłam działania w celu ograniczenia skutków niezgodności i zabezpieczyłem/am dowody dokumentujące przebieg imprezy.');
  } else if (basisIds.includes('telecom')) {
    paragraphs.push('Opisana sytuacja dotyczy nienależytego wykonania usługi komunikacji elektronicznej lub nieprawidłowego rozliczenia opłat. W związku z powyższym kwestionuję rozliczenie i wnoszę o rozpatrzenie reklamacji.');
  } else if (basisIds.includes('financial')) {
    paragraphs.push('Opisana sytuacja dotyczy sposobu świadczenia usługi finansowej lub rozpatrzenia mojego zgłoszenia. Wnoszę o ponowne zbadanie sprawy i uwzględnienie przedstawionych okoliczności.');
  } else if (basisIds.includes('services_warranty')) {
    paragraphs.push('Opisane wady dotyczą wykonanych prac i obniżają ich wartość oraz wartość użytkową. Wnoszę o ich usunięcie w wyznaczonym przeze mnie terminie.');
  } else if (basisIds.includes('goods_nonconformity')) {
    paragraphs.push('Opisana niezgodność stanowi wadę towaru, za którą odpowiedzialność wobec konsumenta ponosi sprzedawca. Towar nie odpowiada umowie, ponieważ nie ma właściwości wskazanych w ofercie lub nie nadaje się do celu, do którego został przeznaczony.');
  } else {
    paragraphs.push('Opisana sytuacja narusza przysługujące mi prawa konsumenta. Wnoszę o jej wyjaśnienie i uwzględnienie mojego żądania.');
  }

  if (fields.priorComplaint === 'tak') {
    paragraphs.push(`Sprawa była już wcześniej zgłaszana: ${fields.priorComplaintDetails?.trim() || 'szczegóły wcześniejszego zgłoszenia znajdują się w załączonej korespondencji'}. Podtrzymuję swoje stanowisko.`);
  }
  paragraphs.push('W związku z powyższym zwracam się o ustosunkowanie się do niniejszego pisma i realizację mojego żądania.');
  return paragraphs;
}

function attachmentsFor(fields: ComplaintFields, extra: string[] = []): string[] {
  const list: string[] = [];
  if (fields.proof === 'brak') {
    list.push('Brak dowodu zakupu – proszę o rozpatrzenie sprawy na podstawie pozostałych dowodów (np. historii transakcji, numeru zamówienia).');
  } else {
    list.push(`${proofLabel(fields.proof)} (dowód zakupu)`);
  }
  if (fields.priorComplaint === 'tak') list.push('Korespondencja dotycząca wcześniejszej reklamacji');
  list.push(...extra);
  return list;
}

function composeComplaintText(input: {
  fields: ComplaintFields;
  title: string;
  subject: string;
  body: string[];
  basisIds: LegalBasisId[];
  cityFallback?: string;
  attachments?: string[];
}): string {
  const { fields, title, subject, body, basisIds } = input;
  const city = fields.consumerCity?.trim() || input.cityFallback || '[miejscowość]';
  const basis = legalEntries(basisIds);
  const lines: string[] = [];
  lines.push(`${city}, ${todayPl()}`);
  lines.push('');
  lines.push(firstNameOrFull(fields));
  if (fields.consumerAddress?.trim()) lines.push(fields.consumerAddress.trim());
  lines.push(`${fields.consumerPostalCode?.trim() ? fields.consumerPostalCode.trim() + ' ' : ''}${fields.consumerCity?.trim() || '[miejscowość]'}`);
  if (fields.consumerEmail?.trim()) lines.push(`E-mail: ${fields.consumerEmail.trim()}`);
  if (fields.consumerPhone?.trim()) lines.push(`Telefon: ${fields.consumerPhone.trim()}`);
  lines.push('');
  lines.push('Adresat:');
  lines.push(fields.sellerName?.trim() || '[nazwa sprzedawcy]');
  if (fields.sellerAddress?.trim()) lines.push(fields.sellerAddress.trim());
  lines.push('');
  lines.push(`DOTYCZY: ${subject}`);
  lines.push('');
  lines.push('Szanowni Państwo,');
  lines.push('');
  for (const paragraph of body) {
    lines.push(paragraph.trim());
    lines.push('');
  }
  lines.push('ŻĄDANIE KONSUMENTA');
  lines.push(`Wnoszę o uwzględnienie mojego żądania: ${normalizeSentence(fields.expectation)}`);
  lines.push('');
  lines.push('PODSTAWA PRAWNA');
  basis.forEach((b, i) => {
    lines.push(`${i + 1}. ${b.title} – ${b.act}, ${b.citation}.`);
  });
  lines.push(`Stan prawny: ${LEGAL_VERIFIED_AT}.`);
  lines.push('');
  lines.push('ZAŁĄCZNIKI');
  for (const a of attachmentsFor(fields)) lines.push(`- ${a}`);
  for (const a of input.attachments || []) lines.push(`- ${a}`);
  lines.push('');
  lines.push('Z poważaniem,');
  lines.push('');
  lines.push('');
  lines.push('________________________________');
  lines.push(`(${fields.consumerName?.trim() || '[imię i nazwisko]'})`);
  return lines.join('\n');
}

const aiLetterSchema = z.object({
  title: z.string().trim().min(5).max(180),
  subject: z.string().trim().min(5).max(240),
  body_paragraphs: z.array(z.string().trim().min(25).max(2500)).min(2).max(9),
});

export async function generateComplaintLetter(
  fields: ComplaintFields,
  category: CategoryLike,
  options: { attachments?: string[] } = {},
): Promise<{ ok: true; letter: GeneratedLetter } | { ok: false; code: 'AI_ERROR'; error: string }> {
  const attachments = options.attachments || [];
  const basisIds = selectDocumentBases(category.slug, fields.expectation);
  const isWithdrawal = basisIds.includes('withdrawal') && category.slug === 'zakupy-online';
  const product = fields.productName?.trim() || category.name.replace(/^Reklamacja\s+/i, '').toLowerCase();

  if (!isAiConfigured()) {
    const title = baseTitle(fields, category, basisIds);
    const subject = isWithdrawal ? `Odstąpienie od umowy – ${product}` : `${title}${fields.productName ? ` – ${fields.productName}` : ''}`;
    return {
      ok: true,
      letter: {
        title,
        contentText: composeComplaintText({ fields, title, subject, body: templateBody(fields, category, basisIds), basisIds, attachments }),
        legalBasisIds: basisIds,
        mode: 'template',
        model: null,
      },
    };
  }

  const result = await callAiJson<unknown>({
    system: `Jesteś doświadczonym redaktorem profesjonalnych pism konsumenckich w Polsce. Tworzysz treść pisma w pierwszej osobie, w języku polskim, formalnie, rzeczowo i bez agresji. Stosuj formy neutralne płciowo, np. "dokonałem/am", "nabyłem/am", "zwracam się". Nie wolno Ci: wymyślać faktów, których nie ma w danych; podawać numerów artykułów, nazw ustaw ani terminów (sekcję podstawy prawnej i terminy dodaje system); obiecywać wyniku sprawy; udzielać porad prawnych; obrażać drugiej strony. Zwróć wyłącznie JSON: {"title": string, "subject": string, "body_paragraphs": string[]}. "title" to krótki tytuł pisma (np. "Reklama..."), "subject" to temat w linii DOTYCZY. "body_paragraphs" to 3–5 zwartych akapitów: okoliczności zakupu, opis problemu, uzasadnienie żądania. Nie dodawaj zwrotu grzecznościowego, danych adresowych, sekcji żądania, podstawy prawnej, załączników ani podpisu — system doda je automatycznie. Zweryfikowana podstawa prawna, na której możesz oprzeć uzasadnienie: ${basisIds
    .map((id) => `${LEGAL_BASES[id]?.title} (${LEGAL_BASES[id]?.act}, ${LEGAL_BASES[id]?.citation})`)
    .join('; ')}.`,
    user: `DANE SPRAWY:
- Kategoria: ${category.name}
- Przedmiot: ${fields.productName || '(nie podano – użyj określenia z kategorii)'}
- Data zakupu: ${datePl(fields.purchaseDate)}
- Miejsce zakupu: ${fields.purchasePlace}
- Sprzedawca / usługodawca: ${fields.sellerName || '(nie podano)'}
- Cena: ${fields.price || '(nie podano)'}
- Dowód zakupu: ${proofLabel(fields.proof)}
- Co się wydarzyło: ${fields.whatHappened}
- Czego oczekuje konsument: ${fields.expectation}
- Wcześniejsza reklamacja: ${fields.priorComplaint === 'tak' ? fields.priorComplaintDetails || 'tak' : 'nie'}
- Konsument: ${fields.consumerName || '(nie podano)'}
- Rodzaj pisma: ${isWithdrawal ? 'oświadczenie o odstąpieniu od umowy zawartej na odległość (bez podawania przyczyny)' : 'reklamacja / pismo konsumenckie'}

Napisz treść pisma.`,
    temperature: 0.25,
    maxTokens: 1600,
  });
  if (!result.ok) return { ok: false, code: 'AI_ERROR', error: result.error };
  const parsed = aiLetterSchema.safeParse(result.data);
  if (!parsed.success) return { ok: false, code: 'AI_ERROR', error: 'Model AI przygotował niepełne pismo. Spróbuj ponownie — środki nie zostały pobrane.' };
  const d = parsed.data;
  const title = isWithdrawal ? 'Odstąpienie od umowy zawartej na odległość' : d.title;
  const subject = isWithdrawal ? `Odstąpienie od umowy – ${product}` : d.subject;
  return {
    ok: true,
    letter: {
      title,
      contentText: composeComplaintText({ fields, title, subject, body: d.body_paragraphs, basisIds, attachments }),
      legalBasisIds: basisIds,
      mode: 'ai',
      model: result.model,
    },
  };
}

// ---------------------------------------------------------------------------
// Analiza odpowiedzi sprzedawcy
// ---------------------------------------------------------------------------

const aiReplyAnalysisSchema = z.object({
  summary: z.string().trim().min(20).max(1000),
  addressed_claim: z.enum(['tak', 'czesciowo', 'nie', 'niejasne']),
  addressed_points: z.array(z.string().trim().min(3).max(500)).max(8).default([]),
  missing_points: z.array(z.string().trim().min(3).max(500)).max(8).default([]),
  assessment: z.string().trim().min(20).max(1600),
  next_steps: z.array(z.string().trim().min(5).max(500)).min(2).max(6),
  appeal_possible: z.boolean(),
  appeal_grounds: z.array(z.string().trim().min(5).max(500)).max(6).default([]),
  lawyer_recommended: z.boolean(),
  legal_basis_ids: z.array(z.string()).max(6).default([]),
});

export async function analyzeSellerReply(input: {
  originalTitle: string;
  originalContent: string;
  originalBasisIds: LegalBasisId[];
  category: CategoryLike;
  replyText: string;
  replyImage?: string;
}): Promise<{ ok: true; analysis: ReplyAnalysis; model: string } | { ok: false; error: string; notConfigured?: boolean }> {
  if (!isAiConfigured()) {
    return {
      ok: false,
      notConfigured: true,
      error: 'Analiza odpowiedzi sprzedawcy wymaga skonfigurowanego modelu AI. Administrator musi dodać OPENAI_API_KEY po stronie serwera.',
    };
  }
  const allowed = input.originalBasisIds.length ? input.originalBasisIds : getRelatedBases(input.category.slug);
  const result = await callAiJson<unknown>({
    system: `Jesteś ostrożnym analitykiem pism konsumenckich w Polsce. Otrzymujesz pierwotną reklamację, odpowiedź przedsiębiorcy (tekst i/lub zdjęcie) oraz zweryfikowaną bazę prawną. Twoim zadaniem jest obiektywnie ocenić odpowiedź, nie obiecywać wyniku i nie wymyślać przepisów ani terminów. Korzystaj wyłącznie z podanej bazy prawnej. Zwróć wyłącznie JSON: {"summary": string, "addressed_claim": "tak"|"czesciowo"|"nie"|"niejasne", "addressed_points": string[], "missing_points": string[], "assessment": string, "next_steps": string[], "appeal_possible": boolean, "appeal_grounds": string[], "lawyer_recommended": boolean, "legal_basis_ids": string[]}. "summary" wyjaśnia, co oznacza odpowiedź. "addressed_claim" mówi, czy przedsiębiorca odniósł się do żądania. "assessment" ocenia argumenty odpowiedzi. "appeal_possible" oznacza, czy istnieją podstawy do odwołania lub dalszego kwestionowania stanowiska. "lawyer_recommended" ustaw true, gdy sprawa jest skomplikowana, wartościowa lub odpowiedź zawiera argumenty wymagające oceny prawnej. "legal_basis_ids" wybierz tylko z: ${allowed.join(', ')}.\n\nBAZA WIEDZY:\n${legalContextForPrompt(allowed)}`,
    user: `KATEGORIA: ${input.category.name}\nTYTUŁ REKLAMACJI: ${input.originalTitle}\nTREŚĆ REKLAMACJI (skrót):\n${clampText(input.originalContent, 6000)}\n\nODPOWIEDŹ SPRZEDAWCY (tekst):\n${input.replyText || '(brak tekstu — odczytaj z załączonego zdjęcia)'}\n\nPrzeanalizuj odpowiedź i zwróć JSON.`,
    images: input.replyImage ? [input.replyImage] : undefined,
    temperature: 0.2,
    maxTokens: 1900,
  });
  if (!result.ok) return { ok: false, error: result.error };
  const parsed = aiReplyAnalysisSchema.safeParse(result.data);
  if (!parsed.success) return { ok: false, error: 'Model AI zwrócił niepełną analizę. Spróbuj ponownie — środki nie zostały pobrane.' };
  const d = parsed.data;
  const ids = legalIdsFromAi(d.legal_basis_ids, allowed);
  return {
    ok: true,
    model: result.model,
    analysis: {
      summary: d.summary,
      addressedClaim: d.addressed_claim,
      addressedPoints: d.addressed_points,
      missingPoints: d.missing_points,
      assessment: d.assessment,
      nextSteps: d.next_steps,
      appealPossible: d.appeal_possible,
      appealGrounds: d.appeal_grounds,
      lawyerRecommended: d.lawyer_recommended,
      legalBasisIds: ids.length ? ids : allowed,
    },
  };
}

// ---------------------------------------------------------------------------
// Odwołanie / projekt odpowiedzi na pismo przedsiębiorcy
// ---------------------------------------------------------------------------

const aiFollowUpSchema = z.object({
  body_paragraphs: z.array(z.string().trim().min(25).max(2500)).min(2).max(9),
  demand: z.string().trim().min(10).max(600),
});

function composeFollowUpText(input: {
  fields: ComplaintFields;
  originalTitle: string;
  mode: 'appeal' | 'response';
  body: string[];
  demand: string;
  basisIds: LegalBasisId[];
  replyDate: string;
}): { title: string; contentText: string } {
  const title = input.mode === 'appeal' ? 'Odwołanie od odpowiedzi na reklamację' : 'Odpowiedź na pismo przedsiębiorcy';
  const lines: string[] = [];
  lines.push(`${input.fields.consumerCity?.trim() || '[miejscowość]'}, ${todayPl()}`);
  lines.push('');
  lines.push(firstNameOrFull(input.fields));
  if (input.fields.consumerAddress?.trim()) lines.push(input.fields.consumerAddress.trim());
  lines.push(`${input.fields.consumerPostalCode?.trim() ? input.fields.consumerPostalCode.trim() + ' ' : ''}${input.fields.consumerCity?.trim() || '[miejscowość]'}`);
  if (input.fields.consumerEmail?.trim()) lines.push(`E-mail: ${input.fields.consumerEmail.trim()}`);
  lines.push('');
  lines.push('Adresat:');
  lines.push(input.fields.sellerName?.trim() || '[nazwa sprzedawcy]');
  if (input.fields.sellerAddress?.trim()) lines.push(input.fields.sellerAddress.trim());
  lines.push('');
  lines.push(`DOTYCZY: ${title} – ${input.originalTitle}`);
  lines.push('');
  lines.push('Szanowni Państwo,');
  lines.push('');
  for (const p of input.body) {
    lines.push(p.trim());
    lines.push('');
  }
  lines.push('ŻĄDANIE KONSUMENTA');
  lines.push(normalizeSentence(input.demand));
  lines.push('');
  lines.push('PODSTAWA PRAWNA');
  legalEntries(input.basisIds).forEach((b, i) => {
    lines.push(`${i + 1}. ${b.title} – ${b.act}, ${b.citation}.`);
  });
  lines.push(`Stan prawny: ${LEGAL_VERIFIED_AT}.`);
  lines.push('');
  lines.push('ZAŁĄCZNIKI');
  lines.push('- Kopia pierwotnej reklamacji');
  lines.push(`- Kopia odpowiedzi przedsiębiorcy${input.replyDate ? ` z dnia ${input.replyDate}` : ''}`);
  lines.push('- Pozostałe dowody wskazane w pierwotnej reklamacji');
  lines.push('');
  lines.push('Z poważaniem,');
  lines.push('');
  lines.push('');
  lines.push('________________________________');
  lines.push(`(${input.fields.consumerName?.trim() || '[imię i nazwisko]'})`);
  lines.push('');
  lines.push('Informacja: niniejsze pismo zostało przygotowane z pomocą narzędzia Reklamator AI i nie stanowi gwarancji uwzględnienia roszczeń.');
  return { title, contentText: lines.join('\n') };
}

export async function generateFollowUpLetter(input: {
  fields: ComplaintFields;
  originalTitle: string;
  originalContent: string;
  originalBasisIds: LegalBasisId[];
  category: CategoryLike;
  replyText: string;
  analysis: ReplyAnalysis;
  mode: 'appeal' | 'response';
  extraContext?: string;
}): Promise<{ ok: true; title: string; contentText: string; basisIds: LegalBasisId[] } | { ok: false; error: string; notConfigured?: boolean }> {
  if (!isAiConfigured()) {
    return {
      ok: false,
      notConfigured: true,
      error: 'Przygotowanie odwołania lub odpowiedzi wymaga skonfigurowanego modelu AI. Administrator musi dodać OPENAI_API_KEY po stronie serwera.',
    };
  }
  const basisIds = input.originalBasisIds.length ? input.originalBasisIds : getRelatedBases(input.category.slug);
  const what = input.mode === 'appeal' ? 'odwołanie od odpowiedzi przedsiębiorcy' : 'pismo w odpowiedzi na stanowisko przedsiębiorcy (projekt odpowiedzi)';
  const result = await callAiJson<unknown>({
    system: `Jesteś doświadczonym redaktorem pism konsumenckich w Polsce. Przygotowujesz ${what}. Pisz po polsku, formalnie, rzeczowo, w pierwszej osobie, formy neutralne płciowo. Nie wymyślaj faktów ani przepisów. Nie podawaj numerów artykułów, nazw ustaw ani terminów — system doda zweryfikowaną podstawę prawną. Nie obiecuj wyniku. Odpowiedz wyłącznie JSON: {"body_paragraphs": string[], "demand": string}. "body_paragraphs" to 3–5 akapitów: nawiązanie do odpowiedzi, ustosunkowanie się do argumentów, uzasadnienie dalszego żądania. "demand" to jedno zdanie z żądaniem. Zweryfikowana baza prawna: ${basisIds.map((id) => `${LEGAL_BASES[id]?.title} (${LEGAL_BASES[id]?.citation})`).join('; ')}.`,
    user: `KATEGORIA: ${input.category.name}\nPIERWOTNA REKLAMACJA (skrót):\n${clampText(input.originalContent, 5500)}\n\nODPOWIEDŹ PRZEDSIĘBIORCY:\n${clampText(input.replyText, 4500) || '(odpowiedź w formie zdjęcia)'}\n\nANALIZA ODPOWIEDZI:\n${JSON.stringify({ summary: input.analysis.summary, assessment: input.analysis.assessment, appealGrounds: input.analysis.appealGrounds, missingPoints: input.analysis.missingPoints, addressedClaim: input.analysis.addressedClaim })}\n\nDODATKOWE OKOLICZNOŚCI OD KONSUMENTA: ${input.extraContext || '(brak)'}\n\nPrzygotuj ${what}.`,
    temperature: 0.25,
    maxTokens: 1700,
  });
  if (!result.ok) return { ok: false, error: result.error };
  const parsed = aiFollowUpSchema.safeParse(result.data);
  if (!parsed.success) return { ok: false, error: 'Model AI przygotował niepełne pismo. Spróbuj ponownie — środki nie zostały pobrane.' };
  const composed = composeFollowUpText({
    fields: input.fields,
    originalTitle: input.originalTitle,
    mode: input.mode,
    body: parsed.data.body_paragraphs,
    demand: parsed.data.demand,
    basisIds,
    replyDate: todayPl(),
  });
  return { ok: true, ...composed, basisIds };
}

// ---------------------------------------------------------------------------
// Asystent praw konsumenta
// ---------------------------------------------------------------------------

const aiAssistantSchema = z.object({
  answer: z.string().trim().min(20).max(3500),
  legal_basis_ids: z.array(z.string()).max(6).default([]),
  consult_lawyer: z.boolean().default(false),
  follow_up_questions: z.array(z.string().trim().min(3).max(300)).max(3).default([]),
});

function templateAssistantAnswer(message: string, category: CategoryLike | null): AssistantResult {
  if (!isAiConfigured()) {
    if (category) {
      const ids = getRelatedBases(category.slug);
      return {
        answer: `Asystent AI nie jest jeszcze skonfigurowany (brakuje klucza OPENAI_API_KEY po stronie serwera). Poniżej znajdziesz zweryfikowane informacje dla kategorii „${category.name}”. ${category.intro}\n\nMasz pytanie: „${clampText(message, 180)}”. W trybie podstawowym nie prowadzimy swobodnej rozmowy — wybierz generator, aby przejść przez pytania i otrzymać analizę.`,
        legalBasisIds: ids,
        consultLawyer: false,
        followUpQuestions: [],
        mode: 'template',
      };
    }
    return {
      answer: 'Asystent AI nie jest jeszcze skonfigurowany (brakuje klucza OPENAI_API_KEY po stronie serwera). Możesz bezpłatnie skorzystać z analizy wstępnej w generatorze: wybierz rodzaj sprawy i opisz sytuację. Pokażemy wtedy zweryfikowane podstawy prawne i proponowane kroki.',
      legalBasisIds: ['complaint_14_days'],
      consultLawyer: false,
      followUpQuestions: ['Wybierz kategorię sprawy w generatorze, aby otrzymać analizę wstępną.'],
      mode: 'template',
    };
  }
  return {
    answer: '',
    legalBasisIds: [],
    consultLawyer: false,
    followUpQuestions: [],
    mode: 'template',
  };
}

export async function assistantAnswer(input: {
  message: string;
  category: CategoryLike | null;
  history: { role: 'user' | 'assistant'; content: string }[];
}): Promise<AssistantResult> {
  const ids = input.category ? getRelatedBases(input.category.slug) : (Object.keys(LEGAL_BASES) as LegalBasisId[]);
  if (!isAiConfigured()) return templateAssistantAnswer(input.message, input.category);

  const history = input.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Konsument' : 'Asystent'}: ${clampText(m.content, 900)}`)
    .join('\n');

  const result = await callAiJson<unknown>({
    system: `Jesteś asystentem praw konsumenta w aplikacji Reklamator AI. Odpowiadasz po polsku, prostym językiem, rzeczowo i ostrożnie, maksymalnie ok. 220 słów. Analizujesz sytuację użytkownika, wskazujesz MOŻLIWE podstawy prawne i wyjaśniasz prawa konsumenta. ZASADY BEZWZGLĘDNE: (1) korzystasz wyłącznie z poniższej zweryfikowanej bazy prawnej (stan na ${LEGAL_VERIFIED_AT}); (2) nie wymyślasz przepisów, numerów artykułów, terminów ani instytucji; (3) jeśli sprawa nie wynika jednoznacznie z bazy, mówisz o tym i zadajesz pytania; (4) nie gwarantujesz wyniku; (5) gdy sprawa jest skomplikowana, o wysokiej wartości, dotyczy zdrowia, śmierci, postępowania karnego, kredytu hipotecznego lub sporu sądowego — ustaw consult_lawyer=true i wyraźnie zasugeruj prawnika, rzecznika konsumentów lub Rzecznika Finansowego; (6) nie prosisz o numer PESEL, dane karty ani inne zbędne dane wrażliwe. Zwróć wyłącznie JSON: {"answer": string, "legal_basis_ids": string[], "consult_lawyer": boolean, "follow_up_questions": string[]}. Do "legal_basis_ids" wybierz tylko trafne identyfikatory z listy: ${ids.join(', ')}.\n\nBAZA WIEDZY:\n${legalContextForPrompt(ids)}`,
    user: `${input.category ? `WYBRANA KATEGORIA: ${input.category.name}` : 'KATEGORIA: nie wybrano'}\n${history ? `POPRZEDNIA ROZMOWA:\n${history}\n` : ''}NOWA WIADOMOŚĆ KONSUMENTA:\n${input.message}`,
    temperature: 0.25,
    maxTokens: 1500,
  });
  if (!result.ok) {
    const fallback = templateAssistantAnswer(input.message, input.category);
    return { ...fallback, answer: `${result.error}\n\n${fallback.answer}`, mode: 'template' };
  }
  const parsed = aiAssistantSchema.safeParse(result.data);
  if (!parsed.success) {
    return { ...templateAssistantAnswer(input.message, input.category), mode: 'template' };
  }
  const d = parsed.data;
  const basis = legalIdsFromAi(d.legal_basis_ids, ids);
  return {
    answer: d.answer,
    legalBasisIds: basis,
    consultLawyer: d.consult_lawyer,
    followUpQuestions: d.follow_up_questions,
    mode: 'ai',
  };
}

// ---------------------------------------------------------------------------
// Korekta dokumentu z AI
// ---------------------------------------------------------------------------

const aiRevisionSchema = z.object({
  content: z.string().trim().min(200).max(16000),
});

export async function reviseDocumentWithAi(input: {
  content: string;
  instruction: string;
}): Promise<{ ok: true; content: string; model: string } | { ok: false; error: string; notConfigured?: boolean }> {
  if (!isAiConfigured()) {
    return {
      ok: false,
      notConfigured: true,
      error: 'Poprawa dokumentu przez AI wymaga skonfigurowanego modelu AI (OPENAI_API_KEY). Możesz nadal edytować treść ręcznie.',
    };
  }
  const result = await callAiJson<unknown>({
    system: `Jesteś redaktorem pism konsumenckich w Polsce. Poprawiasz istniejący dokument zgodnie z instrukcją użytkownika. Zachowaj strukturę i wszystkie sekcje (dane adresowe, DOTYCZY, treść, ŻĄDANIE KONSUMENTA, PODSTAWA PRAWNA, ZAŁĄCZNIKI, podpis). Nie wolno Ci: dodawać nowych faktów, których nie ma w dokumencie; zmieniać ani dodawać podstaw prawnych, numerów artykułów, ustaw i terminów; usuwać sekcji prawnej; obiecywać wyniku. Poprawiaj język, ton, precyzję i czytelność. Zwróć wyłącznie JSON: {"content": string} z pełną poprawioną treścią dokumentu (z zachowaniem podziału na linie).`,
    user: `INSTRUKCJA UŻYTKOWNIKA: ${input.instruction || 'Popraw język, klarowność i skuteczność pisma. Zachowaj wszystkie fakty i sekcje.'}\n\nDOKUMENT:\n${clampText(input.content, 12000)}`,
    temperature: 0.2,
    maxTokens: 3200,
  });
  if (!result.ok) return { ok: false, error: result.error };
  const parsed = aiRevisionSchema.safeParse(result.data);
  if (!parsed.success) return { ok: false, error: 'Model AI zwrócił niepełny dokument. Spróbuj ponownie — liczba korekt nie została zmniejszona.' };
  if (!/PODSTAWA PRAWNA/i.test(parsed.data.content)) {
    return { ok: false, error: 'Poprawiona wersja nie zawierała sekcji podstawy prawnej. Spróbuj ponownie.' };
  }
  return { ok: true, content: parsed.data.content, model: result.model };
}

// ---------------------------------------------------------------------------
// Odczyt danych ze zdjęć (analiza dokumentów – pakiet PRO)
// ---------------------------------------------------------------------------

const aiExtractSchema = z.object({
  document_type: z.string().trim().max(100).default('dokument'),
  seller_name: z.string().trim().max(200).default(''),
  seller_address: z.string().trim().max(300).default(''),
  seller_nid: z.string().trim().max(40).default(''),
  purchase_date: z.string().trim().max(40).default(''),
  product_name: z.string().trim().max(250).default(''),
  price: z.string().trim().max(40).default(''),
  receipt_number: z.string().trim().max(80).default(''),
  warranty_until: z.string().trim().max(40).default(''),
  key_facts: z.array(z.string().trim().max(400)).max(10).default([]),
  summary: z.string().trim().max(1200).default(''),
  confidence: z.enum(['high', 'medium', 'low']).default('medium'),
  warnings: z.array(z.string().trim().max(300)).max(6).default([]),
});

function normalizeExtractedDate(value: string): string {
  const v = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = v.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/);
  if (m) return `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`;
  return '';
}

export async function extractDocumentFromImage(input: {
  dataUrl: string;
  kindLabel: string;
}): Promise<{ ok: true; data: ExtractedDocument; model: string } | { ok: false; error: string; notConfigured?: boolean }> {
  if (!isAiConfigured()) {
    return {
      ok: false,
      notConfigured: true,
      error: 'Analiza zdjęć wymaga działającego modelu AI z obsługą obrazów (zmienna OPENAI_API_KEY po stronie serwera). Odśwież stronę i spróbuj ponownie; jeśli błąd się powtarza, skontaktuj się z administratorem.',
    };
  }
  const result = await callAiJson<unknown>({
    system: `Odczytujesz dane z dokumentów konsumenckich w języku polskim (paragony, faktury, umowy, karty gwarancyjne, zdjęcia uszkodzeń, odpowiedzi sprzedawcy). Nie zgaduj: jeśli pole jest nieczytelne lub nie występuje, zostaw pusty string. Daty formatuj jako RRRR-MM-DD. Kwoty podawaj jako string z przecinkiem dziesiętnym, bez symbolu waluty. Zwróć wyłącznie JSON: {"document_type": string, "seller_name": string, "seller_address": string, "seller_nid": string, "purchase_date": string, "product_name": string, "price": string, "receipt_number": string, "warranty_until": string, "key_facts": string[], "summary": string, "confidence": "high"|"medium"|"low", "warnings": string[]}. W "warnings" wpisz, czego nie udało się odczytać lub co wymaga sprawdzenia.`,
    user: `Rodzaj przesłanego dokumentu według użytkownika: ${input.kindLabel}. Odczytaj dane i zwróć JSON.`,
    images: [input.dataUrl],
    temperature: 0,
    maxTokens: 1300,
  });
  if (!result.ok) return { ok: false, error: result.error };
  const parsed = aiExtractSchema.safeParse(result.data);
  if (!parsed.success) return { ok: false, error: 'Nie udało się odczytać danych z dokumentu. Spróbuj jaśniejszego zdjęcia.' };
  const d = parsed.data;
  return {
    ok: true,
    model: result.model,
    data: {
      documentType: d.document_type,
      sellerName: d.seller_name,
      sellerAddress: d.seller_address,
      sellerNid: d.seller_nid,
      purchaseDate: normalizeExtractedDate(d.purchase_date),
      productName: d.product_name,
      price: d.price,
      receiptNumber: d.receipt_number,
      warrantyUntil: normalizeExtractedDate(d.warranty_until),
      keyFacts: d.key_facts,
      summary: d.summary,
      confidence: d.confidence,
      warnings: d.warnings,
    },
  };
}

export { WITHDRAWAL_PATTERN };
