'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  FileText,
  Info,
  LoaderCircle,
  LockKeyhole,
  Pencil,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Category, CreditSummary } from '@/lib/db';
import type { AnalysisResult } from '@/lib/generator';
import type { SafeUser } from '@/lib/auth';
import { PROOF_OPTIONS, UPLOAD_KINDS } from '@/lib/constants';
import { legalEntries, LEGAL_VERIFIED_AT } from '@/lib/legal';
import CategoryIcon from '@/components/Icon';
import { formatDatePl } from '@/lib/format';

interface ExtractedDoc {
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

interface UploadItem {
  id: string;
  kind: string;
  originalName: string;
  size: number;
  createdAt: string;
  extracted: ExtractedDoc | null;
}

type Fields = {
  categorySlug: string;
  productName: string;
  whatHappened: string;
  purchaseDate: string;
  purchasePlace: string;
  sellerName: string;
  sellerAddress: string;
  price: string;
  proof: string;
  expectation: string;
  priorComplaint: 'tak' | 'nie';
  priorComplaintDetails: string;
  consumerName: string;
  consumerAddress: string;
  consumerCity: string;
  consumerPostalCode: string;
  consumerEmail: string;
  consumerPhone: string;
};

const DRAFT_KEY = 'reklamator_draft_v1';

function todayInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function initialFields(user: SafeUser | null, initialCategory: string): Fields {
  return {
    categorySlug: initialCategory || '',
    productName: '',
    whatHappened: '',
    purchaseDate: '',
    purchasePlace: '',
    sellerName: '',
    sellerAddress: '',
    price: '',
    proof: 'paragon',
    expectation: '',
    priorComplaint: 'nie',
    priorComplaintDetails: '',
    consumerName: user?.name || '',
    consumerAddress: user?.address || '',
    consumerCity: user?.city || '',
    consumerPostalCode: user?.postalCode || '',
    consumerEmail: user?.email || '',
    consumerPhone: '',
  };
}

function confidenceLabel(c: string): string {
  return c === 'high' ? 'wysoka' : c === 'low' ? 'niska' : 'średnia';
}

export default function GeneratorWizard({
  categories,
  user,
  credits,
  initialCategory = '',
  aiConfigured,
}: {
  categories: Category[];
  user: SafeUser | null;
  credits: CreditSummary;
  initialCategory?: string;
  aiConfigured: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [fields, setFields] = useState<Fields>(() => {
    const valid = categories.some((c) => c.slug === initialCategory) ? initialCategory : '';
    return initialFields(user, valid);
  });
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [upgradeMessage, setUpgradeMessage] = useState<string | null>(null);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadKind, setUploadKind] = useState('damage');
  const [ocrLeft, setOcrLeft] = useState(credits.ocr);
  const [editingUploadId, setEditingUploadId] = useState<string | null>(null);
  const [editData, setEditData] = useState<ExtractedDoc | null>(null);
  const analysisRef = useRef<HTMLDivElement>(null);

  const category = useMemo(() => categories.find((c) => c.slug === fields.categorySlug) || null, [categories, fields.categorySlug]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { fields?: Partial<Fields> };
        if (parsed.fields) {
          setFields((prev) => {
            const saved = parsed.fields!;
            const validCat = saved.categorySlug && categories.some((c) => c.slug === saved.categorySlug) ? saved.categorySlug : prev.categorySlug;
            return {
              ...prev,
              ...saved,
              categorySlug: validCat,
              priorComplaint: saved.priorComplaint === 'tak' ? 'tak' : 'nie',
              consumerName: saved.consumerName || prev.consumerName,
              consumerEmail: saved.consumerEmail || prev.consumerEmail,
              consumerAddress: saved.consumerAddress || prev.consumerAddress,
              consumerCity: saved.consumerCity || prev.consumerCity,
              consumerPostalCode: saved.consumerPostalCode || prev.consumerPostalCode,
            } as Fields;
          });
        }
      }
    } catch {
      // uszkodzony szkic — ignorujemy
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ fields }));
    } catch {
      // pamięć niedostępna
    }
  }, [fields, hydrated]);

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    setFields((prev) => ({ ...prev, [key]: value }));
    setError(null);
    setUpgradeMessage(null);
  }

  function chooseCategory(slug: string) {
    setFields((prev) => ({
      ...prev,
      categorySlug: slug,
      expectation: prev.categorySlug === slug ? prev.expectation : '',
      priorComplaintDetails: prev.categorySlug === slug ? prev.priorComplaintDetails : '',
    }));
    setAnalysis(null);
    setError(null);
    setUpgradeMessage(null);
  }

  function validateStep(target: number): string | null {
    if (target >= 2) {
      if (!fields.categorySlug) return 'Wybierz rodzaj sprawy.';
    }
    if (target >= 3) {
      if (fields.whatHappened.trim().length < 20) return 'Opisz sytuację w co najmniej 20 znakach.';
      if (!fields.purchaseDate) return 'Podaj datę zakupu.';
      if (fields.purchaseDate > todayInput()) return 'Data zakupu nie może być z przyszłości.';
      if (fields.purchasePlace.trim().length < 3) return 'Podaj miejsce zakupu (np. nazwę sklepu i kanał).';
      if (fields.expectation.trim().length < 3) return 'Napisz, czego oczekujesz od sprzedawcy.';
    }
    return null;
  }

  function goTo(target: number) {
    if (target > step) {
      const err = validateStep(target);
      if (err) {
        setError(err);
        return;
      }
    }
    setError(null);
    setStep(target);
  }

  function analysisPayload() {
    return {
      categorySlug: fields.categorySlug,
      productName: fields.productName,
      whatHappened: fields.whatHappened,
      purchaseDate: fields.purchaseDate,
      purchasePlace: fields.purchasePlace,
      sellerName: fields.sellerName,
      sellerAddress: fields.sellerAddress,
      price: fields.price,
      proof: fields.proof,
      expectation: fields.expectation,
      priorComplaint: fields.priorComplaint,
      priorComplaintDetails: fields.priorComplaintDetails,
      consumerName: fields.consumerName,
      consumerAddress: fields.consumerAddress,
      consumerCity: fields.consumerCity,
      consumerPostalCode: fields.consumerPostalCode,
      consumerEmail: fields.consumerEmail,
      consumerPhone: fields.consumerPhone,
    };
  }

  async function runAnalysis() {
    const err = validateStep(3);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setAnalysisLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(analysisPayload()),
      });
      const data = (await res.json()) as { ok?: boolean; analysis?: AnalysisResult; error?: string };
      if (!res.ok || !data.analysis) {
        setError(data.error || 'Nie udało się przygotować analizy. Spróbuj ponownie.');
        return;
      }
      setAnalysis(data.analysis);
      window.setTimeout(() => analysisRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setAnalysisLoading(false);
    }
  }

  async function generateDocument() {
    const err = validateStep(3);
    if (err) {
      setError(err);
      setStep(err.includes('sprzedaw') || err.includes('konsument') ? 3 : step);
      return;
    }
    if (!user) {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ fields }));
      } catch {}
      router.push(`/logowanie?next=${encodeURIComponent('/generator')}`);
      return;
    }
    if (fields.sellerName.trim().length < 2) {
      setError('Podaj nazwę sprzedawcy lub usługodawcy.');
      return;
    }
    if (fields.sellerAddress.trim().length < 3) {
      setError('Podaj adres sprzedawcy lub usługodawcy.');
      return;
    }
    if (fields.consumerName.trim().length < 3) {
      setError('Podaj imię i nazwisko konsumenta.');
      return;
    }
    if (fields.consumerAddress.trim().length < 3) {
      setError('Podaj ulicę i numer domu.');
      return;
    }
    if (fields.consumerCity.trim().length < 2) {
      setError('Podaj miejscowość.');
      return;
    }
    setError(null);
    setUpgradeMessage(null);
    setGenerating(true);
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...analysisPayload(), uploadIds: uploads.map((u) => u.id) }),
      });
      const data = (await res.json()) as { ok?: boolean; id?: string; error?: string; code?: string };
      if (res.status === 401) {
        router.push(`/logowanie?next=${encodeURIComponent('/generator')}`);
        return;
      }
      if (!res.ok || !data.id) {
        if (data.code === 'UPGRADE_REQUIRED') {
          setUpgradeMessage(data.error || 'Wybierz pakiet, aby wygenerować dokument.');
        } else {
          setError(data.error || 'Nie udało się wygenerować dokumentu. Spróbuj ponownie.');
        }
        return;
      }
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
      router.push(`/panel/dokumenty/${data.id}?nowy=1`);
      router.refresh();
    } catch {
      setError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleUpload(file: File | null) {
    setUploadError(null);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Dozwolone są zdjęcia JPG, PNG i WEBP.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setUploadError('Zdjęcie może mieć maksymalnie 6 MB.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('kind', uploadKind);
      const res = await fetch('/api/uploads', { method: 'POST', body: fd });
      const data = (await res.json()) as { ok?: boolean; upload?: UploadItem; ocrCreditsLeft?: number; error?: string };
      if (!res.ok || !data.upload) {
        setUploadError(data.error || 'Nie udało się przeanalizować zdjęcia.');
        return;
      }
      setUploads((prev) => [...prev, data.upload!]);
      setOcrLeft(typeof data.ocrCreditsLeft === 'number' ? data.ocrCreditsLeft : Math.max(0, ocrLeft - 1));
      if (data.upload.extracted) {
        setEditingUploadId(data.upload.id);
        setEditData({ ...data.upload.extracted });
      }
    } catch {
      setUploadError('Brak połączenia z serwerem. Spróbuj ponownie.');
    } finally {
      setUploading(false);
    }
  }

  async function removeUpload(id: string) {
    try {
      const res = await fetch(`/api/uploads/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setUploads((prev) => prev.filter((u) => u.id !== id));
        if (editingUploadId === id) {
          setEditingUploadId(null);
          setEditData(null);
        }
      }
    } catch {
      setUploadError('Nie udało się usunąć pliku. Spróbuj ponownie.');
    }
  }

  function applyExtraction() {
    if (!editData) return;
    const e = editData;
    setFields((prev) => ({
      ...prev,
      sellerName: e.sellerName.trim() || prev.sellerName,
      sellerAddress: e.sellerAddress.trim() || prev.sellerAddress,
      purchaseDate: e.purchaseDate || prev.purchaseDate,
      productName: e.productName.trim() || prev.productName,
      price: e.price.trim() || prev.price,
      whatHappened:
        prev.whatHappened.trim().length < 20
          ? [e.summary, ...e.keyFacts].filter(Boolean).join(' ').trim()
          : prev.whatHappened,
    }));
    setEditingUploadId(null);
    setEditData(null);
    setError(null);
  }

  const canGenerate = Boolean(user) && credits.complaint > 0;
  const hasOcr = Boolean(user) && ocrLeft > 0;

  return (
    <div className="gen-layout">
      <div className="gen-main">
        <div className="step-tabs" role="tablist" aria-label="Kroki generatora">
          {[
            { n: 1, label: 'Rodzaj sprawy' },
            { n: 2, label: 'Szczegóły' },
            { n: 3, label: 'Dane i pismo' },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              role="tab"
              aria-selected={step === s.n}
              className={`step-tab ${step === s.n ? 'active' : ''} ${step > s.n ? 'done' : ''}`}
              onClick={() => goTo(s.n)}
            >
              <span className="n">{step > s.n ? '✓' : s.n}</span> {s.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="alert alert-error mb-4" role="alert">
            <CircleAlert size={18} /> <span>{error}</span>
          </div>
        )}
        {upgradeMessage && (
          <div className="alert alert-warn mb-4" role="alert">
            <LockKeyhole size={18} />
            <div>
              <strong>{upgradeMessage}</strong>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href="/cennik?plan=standard" className="btn btn-primary btn-sm">Zobacz pakiety</Link>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setUpgradeMessage(null)}>Wróć do formularza</button>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="gen-card animate-rise">
            <h2 className="gen-card-title">Co chcesz zareklamować?</h2>
            <p className="gen-card-lead">Wybierz kategorię, która najlepiej opisuje Twoją sprawę. Wpływa ona na podstawy prawne, pytania i termin odpowiedzi.</p>
            <div className="cat-picker">
              {categories.map((c) => (
                <button key={c.slug} type="button" className={`cat-option ${fields.categorySlug === c.slug ? 'selected' : ''}`} onClick={() => chooseCategory(c.slug)} aria-pressed={fields.categorySlug === c.slug}>
                  <CategoryIcon name={c.icon} size={18} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
            {category && (
              <div className="mt-5 p-4 rounded-xl" style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}>
                <b className="text-sm">{category.name}</b>
                <p className="text-sm mt-1 mb-0" style={{ color: 'var(--muted)', lineHeight: 1.65 }}>{category.description}</p>
              </div>
            )}
            <div className="gen-actions">
              <span className="text-xs" style={{ color: 'var(--muted-2)' }}>Krok 1 z 3</span>
              <div className="gen-actions-right">
                <button type="button" className="btn btn-primary" onClick={() => goTo(2)} disabled={!fields.categorySlug}>
                  Dalej: szczegóły <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 2 && category && (
          <div className="gen-card animate-rise">
            <h2 className="gen-card-title">Opowiedz, co się stało</h2>
            <p className="gen-card-lead">Im konkretniej opiszesz sprawę, tym lepsze pismo przygotuje AI. Nie musisz używać prawniczego języka.</p>
            <div className="form-grid">
              <div className="field span-2">
                <label className="label" htmlFor="productName">Przedmiot sprawy <span className="font-medium text-[color:var(--muted-2)]">(opcjonalnie)</span></label>
                <input id="productName" className="input" value={fields.productName} onChange={(e) => update('productName', e.target.value)} placeholder="np. iPhone 15 128 GB, pralka Bosch, remont łazienki" />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="whatHappened">Co się wydarzyło? <span className="req">*</span></label>
                <textarea id="whatHappened" className="textarea" value={fields.whatHappened} onChange={(e) => update('whatHappened', e.target.value)} placeholder="Opisz wadę, przebieg zdarzeń i daty. Np. „Telefon kupiłem 12 maja. Po dwóch tygodniach ekran zaczął migotać, a serwis stwierdził wadę wyświetlacza...”" rows={5} maxLength={5000} />
                <div className="hint">Minimum 20 znaków. {fields.whatHappened.length}/5000</div>
              </div>
              <div className="field">
                <label className="label" htmlFor="purchaseDate">Kiedy dokonano zakupu? <span className="req">*</span></label>
                <input id="purchaseDate" className="input" type="date" max={todayInput()} value={fields.purchaseDate} onChange={(e) => update('purchaseDate', e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="price">Cena (zł) <span className="font-medium text-[color:var(--muted-2)]">(opcjonalnie)</span></label>
                <input id="price" className="input" value={fields.price} onChange={(e) => update('price', e.target.value)} placeholder="np. 2499,00" inputMode="decimal" />
              </div>
              <div className="field span-2">
                <label className="label" htmlFor="purchasePlace">Gdzie dokonano zakupu? <span className="req">*</span></label>
                <input id="purchasePlace" className="input" value={fields.purchasePlace} onChange={(e) => update('purchasePlace', e.target.value)} placeholder="np. sklep internetowy xy.pl, salon firmowy w Krakowie, targi" />
              </div>
              <div className="field">
                <label className="label" htmlFor="proof">Czy posiadasz dowód zakupu? <span className="req">*</span></label>
                <select id="proof" className="select" value={fields.proof} onChange={(e) => update('proof', e.target.value)}>
                  {PROOF_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <div className="hint">Brak paragonu nie przekreśla reklamacji — liczą się też inne dowody.</div>
              </div>
              <div className="field">
                <label className="label" htmlFor="expectation">Czego oczekujesz od sprzedawcy? <span className="req">*</span></label>
                <input id="expectation" className="input" list="claim-options" value={fields.expectation} onChange={(e) => update('expectation', e.target.value)} placeholder="Wybierz lub wpisz własne żądanie" />
                <datalist id="claim-options">
                  {category.claimOptions.map((o) => <option key={o} value={o} />)}
                </datalist>
              </div>
              <div className="field span-2">
                <span className="label">Czy reklamacja była już wcześniej składana? <span className="req">*</span></span>
                <div className="radio-row">
                  <label className="radio-pill"><input type="radio" name="priorComplaint" checked={fields.priorComplaint === 'nie'} onChange={() => update('priorComplaint', 'nie')} /> Nie, to pierwsze zgłoszenie</label>
                  <label className="radio-pill"><input type="radio" name="priorComplaint" checked={fields.priorComplaint === 'tak'} onChange={() => update('priorComplaint', 'tak')} /> Tak, była już reklamacja</label>
                </div>
              </div>
              {fields.priorComplaint === 'tak' && (
                <div className="field span-2">
                  <label className="label" htmlFor="priorDetails">Kiedy i z jakim skutkiem złożyłeś wcześniejszą reklamację?</label>
                  <textarea id="priorDetails" className="textarea" style={{ minHeight: 86 }} value={fields.priorComplaintDetails} onChange={(e) => update('priorComplaintDetails', e.target.value)} placeholder="np. 3 czerwca 2026 r. e-mailem; sklep odmówił naprawy, twierdząc, że to uszkodzenie mechaniczne." maxLength={1500} />
                </div>
              )}
            </div>
            <div className="gen-actions">
              <button type="button" className="btn btn-ghost" onClick={() => goTo(1)}><ArrowLeft size={16} /> Wstecz</button>
              <div className="gen-actions-right">
                <button type="button" className="btn btn-primary" onClick={() => goTo(3)}>Dalej: dane i pismo <ArrowRight size={16} /></button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && category && (
          <>
            <div className="gen-card animate-rise">
              <h2 className="gen-card-title">Twoje dane i dane sprzedawcy</h2>
              <p className="gen-card-lead">Te informacje trafią do nagłówka pisma. Możesz je zmienić przed wygenerowaniem dokumentu.</p>
              <div className="form-grid">
                <div className="field span-2">
                  <label className="label" htmlFor="consumerName">Imię i nazwisko konsumenta <span className="req">*</span></label>
                  <input id="consumerName" className="input" value={fields.consumerName} onChange={(e) => update('consumerName', e.target.value)} autoComplete="name" />
                </div>
                <div className="field span-2">
                  <label className="label" htmlFor="consumerAddress">Ulica i numer <span className="req">*</span></label>
                  <input id="consumerAddress" className="input" value={fields.consumerAddress} onChange={(e) => update('consumerAddress', e.target.value)} placeholder="np. ul. Polna 12/4" autoComplete="street-address" />
                </div>
                <div className="field">
                  <label className="label" htmlFor="consumerPostalCode">Kod pocztowy</label>
                  <input id="consumerPostalCode" className="input" value={fields.consumerPostalCode} onChange={(e) => update('consumerPostalCode', e.target.value)} placeholder="00-001" autoComplete="postal-code" />
                </div>
                <div className="field">
                  <label className="label" htmlFor="consumerCity">Miejscowość <span className="req">*</span></label>
                  <input id="consumerCity" className="input" value={fields.consumerCity} onChange={(e) => update('consumerCity', e.target.value)} placeholder="np. Warszawa" autoComplete="address-level2" />
                </div>
                <div className="field">
                  <label className="label" htmlFor="consumerEmail">E-mail</label>
                  <input id="consumerEmail" className="input" type="email" value={fields.consumerEmail} onChange={(e) => update('consumerEmail', e.target.value)} placeholder="twoj@email.pl" autoComplete="email" />
                </div>
                <div className="field">
                  <label className="label" htmlFor="consumerPhone">Telefon (opcjonalnie)</label>
                  <input id="consumerPhone" className="input" value={fields.consumerPhone} onChange={(e) => update('consumerPhone', e.target.value)} placeholder="+48 600 000 000" autoComplete="tel" />
                </div>
                <div className="field span-2"><div className="divider my-1" /></div>
                <div className="field span-2">
                  <label className="label" htmlFor="sellerName">Nazwa sprzedawcy / usługodawcy <span className="req">*</span></label>
                  <input id="sellerName" className="input" value={fields.sellerName} onChange={(e) => update('sellerName', e.target.value)} placeholder="np. Elektro-Sklep Sp. z o.o." />
                </div>
                <div className="field span-2">
                  <label className="label" htmlFor="sellerAddress">Adres sprzedawcy / usługodawcy <span className="req">*</span></label>
                  <input id="sellerAddress" className="input" value={fields.sellerAddress} onChange={(e) => update('sellerAddress', e.target.value)} placeholder="np. ul. Przemysłowa 8, 00-200 Warszawa" />
                  <div className="hint">Znajdziesz go w regulaminie sklepu, umowie lub na paragonie. Jeśli go nie znasz, wpisz nazwę i „adres do ustalenia” — uzupełnij przed wysyłką.</div>
                </div>
              </div>

              <div className="mt-6 pt-5" style={{ borderTop: '1px solid var(--line)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="flex items-center gap-2 font-extrabold text-[.98rem] m-0"><ScanLine size={18} className="text-[color:var(--green-dark)]" /> Zdjęcia dokumentów i uszkodzeń <span className="badge badge-navy">PRO</span></h3>
                    <p className="text-xs mt-1.5 mb-0" style={{ color: 'var(--muted)' }}>Dodaj zdjęcie uszkodzonego telefonu lub innego produktu (opcjonalnie), a także paragon, fakturę, umowę, gwarancję czy odpowiedź sprzedawcy. Zdjęcia trafią do pisma jako załączniki.</p>
                  </div>
                  <span className="badge badge-green">Pozostało analiz: {hasOcr ? ocrLeft : 0}</span>
                </div>
                {hasOcr ? (
                  <>
                    <div className="flex flex-wrap gap-2 items-center">
                      <select className="select" style={{ maxWidth: 230 }} value={uploadKind} onChange={(e) => setUploadKind(e.target.value)} aria-label="Rodzaj dokumentu">
                        {UPLOAD_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                      </select>
                      <label className={`btn btn-outline btn-sm ${uploading ? 'opacity-60 pointer-events-none' : ''}`}>
                        {uploading ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}
                        {uploading ? 'Odczytywanie…' : 'Dodaj zdjęcie (opcjonalnie)'}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={uploading} onChange={(e) => { void handleUpload(e.target.files?.[0] || null); e.currentTarget.value = ''; }} />
                      </label>
                      <span className="text-xs" style={{ color: 'var(--muted-2)' }}>JPG, PNG, WEBP · maks. 6 MB</span>
                    </div>
                    {uploadError && <div className="alert alert-warn mt-3"><CircleAlert size={17} /><span>{uploadError}</span></div>}
                    {uploads.length > 0 && (
                      <div className="mt-4 grid gap-2">
                        {uploads.map((u) => (
                          <div key={u.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`/api/uploads/${u.id}`} alt={u.originalName} loading="lazy" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8, flexShrink: 0, border: '1px solid var(--line)' }} />
                            <div className="min-w-0 flex-1">
                              <b className="block text-sm truncate">{u.originalName}</b>
                              <small className="text-xs" style={{ color: 'var(--muted)' }}>{u.extracted?.documentType || 'Dokument'} · pewność odczytu: {confidenceLabel(u.extracted?.confidence || 'medium')}</small>
                            </div>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { if (u.extracted) { setEditingUploadId(u.id); setEditData({ ...u.extracted }); } }}><Pencil size={14} /> Popraw dane</button>
                            <button type="button" className="icon-btn danger" onClick={() => void removeUpload(u.id)} aria-label="Usuń plik"><Trash2 size={16} /></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl" style={{ background: 'var(--paper)', border: '1px dashed var(--line-strong)' }}>
                    <LockKeyhole size={18} className="text-[color:var(--muted)]" />
                    <p className="text-sm flex-1 min-w-[220px] m-0" style={{ color: 'var(--muted)', lineHeight: 1.6 }}>
                      {user ? 'Analiza zdjęć jest dostępna w pakiecie PRO. Możesz pominąć ten krok i wpisać dane ręcznie.' : 'Analiza zdjęć jest dostępna po zalogowaniu w pakiecie PRO. Bez konta możesz wpisać dane ręcznie.'}
                    </p>
                    <Link href="/cennik?plan=pro" className="btn btn-outline btn-sm">Zobacz pakiet PRO</Link>
                  </div>
                )}

                {editingUploadId && editData && (
                  <div className="mt-4 p-4 rounded-2xl" style={{ background: '#fff', border: '1.5px solid var(--green)' }}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <b className="text-sm flex items-center gap-2"><Pencil size={15} /> Sprawdź i popraw dane rozpoznane ze zdjęcia</b>
                      <span className="badge badge-amber">Wymaga Twojej weryfikacji</span>
                    </div>
                    {editData.warnings.length > 0 && (
                      <div className="alert alert-warn mb-3"><CircleAlert size={16} /><span>{editData.warnings.join(' ')}</span></div>
                    )}
                    <div className="form-grid" style={{ gap: '12px 14px' }}>
                      <div className="field"><label className="label">Rodzaj dokumentu</label><input className="input" value={editData.documentType} onChange={(e) => setEditData({ ...editData, documentType: e.target.value })} /></div>
                      <div className="field"><label className="label">Nazwa sprzedawcy</label><input className="input" value={editData.sellerName} onChange={(e) => setEditData({ ...editData, sellerName: e.target.value })} /></div>
                      <div className="field span-2"><label className="label">Adres sprzedawcy</label><input className="input" value={editData.sellerAddress} onChange={(e) => setEditData({ ...editData, sellerAddress: e.target.value })} /></div>
                      <div className="field"><label className="label">NIP sprzedawcy</label><input className="input" value={editData.sellerNid} onChange={(e) => setEditData({ ...editData, sellerNid: e.target.value })} /></div>
                      <div className="field"><label className="label">Data zakupu</label><input className="input" type="date" value={editData.purchaseDate} onChange={(e) => setEditData({ ...editData, purchaseDate: e.target.value })} /></div>
                      <div className="field"><label className="label">Przedmiot / produkt</label><input className="input" value={editData.productName} onChange={(e) => setEditData({ ...editData, productName: e.target.value })} /></div>
                      <div className="field"><label className="label">Cena</label><input className="input" value={editData.price} onChange={(e) => setEditData({ ...editData, price: e.target.value })} /></div>
                      <div className="field"><label className="label">Numer dokumentu</label><input className="input" value={editData.receiptNumber} onChange={(e) => setEditData({ ...editData, receiptNumber: e.target.value })} /></div>
                      <div className="field"><label className="label">Gwarancja do</label><input className="input" type="date" value={editData.warrantyUntil} onChange={(e) => setEditData({ ...editData, warrantyUntil: e.target.value })} /></div>
                      <div className="field span-2"><label className="label">Streszczenie dokumentu</label><textarea className="textarea" style={{ minHeight: 74 }} value={editData.summary} onChange={(e) => setEditData({ ...editData, summary: e.target.value })} /></div>
                      <div className="field span-2"><label className="label">Najważniejsze fakty (każdy w nowej linii)</label><textarea className="textarea" style={{ minHeight: 74 }} value={editData.keyFacts.join('\n')} onChange={(e) => setEditData({ ...editData, keyFacts: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} /></div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-4">
                      <button type="button" className="btn btn-primary btn-sm" onClick={applyExtraction}><CheckCircle2 size={15} /> Zastosuj do formularza</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => { setEditingUploadId(null); setEditData(null); }}>Pomiń</button>
                    </div>
                    <p className="hint">Dane sprzedawcy, data, przedmiot i cena zostaną nadpisane rozpoznanymi wartościami (jeśli je podano). Opis sprawy uzupełnimy tylko wtedy, gdy jest jeszcze krótki.</p>
                  </div>
                )}
              </div>

              <div className="gen-actions">
                <button type="button" className="btn btn-ghost" onClick={() => goTo(2)}><ArrowLeft size={16} /> Wstecz</button>
                <div className="gen-actions-right">
                  <button type="button" className="btn btn-outline" onClick={() => void runAnalysis()} disabled={analysisLoading || generating}>
                    {analysisLoading ? <><LoaderCircle size={16} className="animate-spin" /> Analizuję…</> : <><Sparkles size={16} /> Analiza wstępna — bezpłatnie</>}
                  </button>
                  {canGenerate ? (
                    <button type="button" className="btn btn-primary" onClick={() => void generateDocument()} disabled={generating || analysisLoading}>
                      {generating ? <><LoaderCircle size={16} className="animate-spin" /> Generuję pismo…</> : <><FileText size={16} /> Wygeneruj dokument</>}
                    </button>
                  ) : user ? (
                    <Link href="/cennik?plan=standard" className="btn btn-primary"><LockKeyhole size={16} /> Kup pakiet i wygeneruj</Link>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={() => void generateDocument()}><LockKeyhole size={16} /> Zaloguj się i wygeneruj</button>
                  )}
                </div>
              </div>
              {canGenerate && (
                <p className="text-xs mt-3 mb-0" style={{ color: 'var(--muted-2)' }}>
                  Po wygenerowaniu zużyjemy 1 dokument z Twojego pakietu. Pismo zapisze się w panelu i będzie gotowe do edycji oraz pobrania. Funkcje AI mają limity dzienne — jeśli model jest chwilowo niedostępny, kredyt nie zostanie pobrany i możesz spróbować ponownie.
                </p>
              )}
            </div>

            <div ref={analysisRef}>
              {analysis && (
                <div className="analysis-box mt-5 animate-rise">
                  <div className="analysis-box-head">
                    <h3>Analiza wstępna Twojej sprawy</h3>
                    <span className={`badge ${analysis.mode === 'ai' ? 'badge-green' : 'badge-amber'}`}>
                      {analysis.mode === 'ai' ? 'Analiza AI' : 'Tryb podstawowy (szablon)'}
                    </span>
                  </div>
                  {analysis.notice && <div className="alert alert-info mb-4"><Info size={17} /><span>{analysis.notice}</span></div>}
                  {analysis.mode === 'template' && !analysis.notice && (
                    <div className="alert alert-neutral mb-4"><Info size={17} /><span>Model AI nie jest skonfigurowany, więc analiza została przygotowana z szablonu i zweryfikowanej bazy prawnej. Administrator może dodać klucz OPENAI_API_KEY, aby włączyć pełną analizę AI.</span></div>
                  )}
                  <p className="text-[.95rem] leading-[1.75] m-0" style={{ color: '#33475b' }}>{analysis.summary}</p>

                  <div className="analysis-section">
                    <h4>Twoje prawa prostym językiem</h4>
                    <div className="grid gap-3">
                      {analysis.rights.map((r, i) => <p key={i}>{r}</p>)}
                    </div>
                  </div>

                  <div className="analysis-section">
                    <h4>Możliwa droga działania</h4>
                    <ol className="number-list">
                      {analysis.recommendedPath.map((s, i) => <li key={i}>{s}</li>)}
                    </ol>
                  </div>

                  <div className="analysis-section">
                    <h4>Przygotuj wcześniej</h4>
                    <ul className="grid gap-2 m-0 p-0 list-none">
                      {analysis.checklist.map((c, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm" style={{ color: '#33475b', lineHeight: 1.55 }}>
                          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[color:var(--green-dark)]" /> <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="analysis-section">
                    <h4>Możliwe podstawy prawne — zweryfikowana baza</h4>
                    {legalEntries(analysis.legalBasisIds).map((b) => (
                      <div key={b.id} className="legal-mini">
                        <b>{b.title}</b>
                        <span>{b.act}, {b.citation}</span>
                        <a href={b.sourceUrl} target="_blank" rel="noopener noreferrer">Źródło: {b.sourceLabel} <ExternalLink size={12} /></a>
                      </div>
                    ))}
                    <p className="text-xs mt-2 mb-0" style={{ color: 'var(--muted-2)' }}>Stan prawny: {LEGAL_VERIFIED_AT}. Kwalifikacja prawna może się różnić w zależności od szczegółów sprawy.</p>
                  </div>

                  <div className="alert alert-warn mt-4">
                    <ShieldCheck size={18} />
                    <span>{analysis.lawyerWarning}</span>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {canGenerate ? (
                      <button type="button" className="btn btn-primary" onClick={() => void generateDocument()} disabled={generating}>
                        {generating ? <><LoaderCircle size={16} className="animate-spin" /> Generuję pismo…</> : <><FileText size={16} /> Wygeneruj dokument na tej podstawie</>}
                      </button>
                    ) : user ? (
                      <Link href="/cennik?plan=standard" className="btn btn-primary"><LockKeyhole size={16} /> Wybierz pakiet i wygeneruj pismo</Link>
                    ) : (
                      <button type="button" className="btn btn-primary" onClick={() => void generateDocument()}><LockKeyhole size={16} /> Zaloguj się i wygeneruj pismo</button>
                    )}
                    <Link href="/przyklad-dokumentu" className="btn btn-outline">Zobacz przykładowe pismo</Link>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <aside className="gen-side">
        <div className="side-card dark">
          <h3><Sparkles size={16} className="text-[color:var(--green-bright)]" /> Twoja sprawa</h3>
          {category ? (
            <>
              <div className="badge badge-green mb-3">{category.name}</div>
              <p>{category.description}</p>
              {category.responseDays !== null && category.responseVerified ? (
                <div className="mt-4 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)' }}>
                  <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--green-bright)' }}>Termin odpowiedzi</div>
                  <div className="text-2xl font-bold mt-1" style={{ fontFamily: 'var(--font-display)' }}>{category.responseDays} dni</div>
                  <div className="text-xs mt-1" style={{ color: '#a9bccf', lineHeight: 1.55 }}>{category.responseBasis}. Termin liczymy od dnia otrzymania pisma przez sprzedawcę.</div>
                </div>
              ) : (
                <div className="mt-4 p-3 rounded-xl text-xs" style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)', color: '#b9c9d8', lineHeight: 1.6 }}>
                  Dla tej kategorii nie wyznaczamy automatycznie terminu odpowiedzi. Sprawdź umowę i aktualne przepisy — pomożemy Ci to ustalić.
                </div>
              )}
            </>
          ) : (
            <p>Wybierz rodzaj sprawy, aby zobaczyć najważniejsze informacje, listę dowodów i termin odpowiedzi.</p>
          )}
        </div>

        <div className="side-card">
          <h3><FileText size={16} className="text-[color:var(--green-dark)]" /> Przygotuj wcześniej</h3>
          <ul className="side-list">
            {(category?.checklist || ['Dowód zakupu (paragon, faktura, potwierdzenie przelewu)', 'Zdjęcia lub opis wady', 'Korespondencję ze sprzedawcą']).map((c) => (
              <li key={c}><CheckCircle2 size={15} /> <span>{c}</span></li>
            ))}
          </ul>
        </div>

        <div className="side-card">
          <h3><Sparkles size={16} className="text-[color:var(--green-dark)]" /> {user ? 'Twój pakiet' : 'Konto i pakiety'}</h3>
          {user ? (
            <>
              <p>Dokumenty do wygenerowania: <b>{credits.complaint}</b><br />Analizy odpowiedzi: <b>{credits.response}</b> · Odwołania: <b>{credits.appeal}</b><br />Analizy zdjęć: <b>{credits.ocr}</b></p>
              <Link href="/cennik" className="btn btn-outline btn-sm btn-block mt-4">Dokup pakiet</Link>
            </>
          ) : (
            <>
              <p>Masz już konto? Zaloguj się, aby zapisać sprawę i wygenerować pismo. Nie masz konta? Załóż je bezpłatnie — analiza wstępna nic nie kosztuje.</p>
              <div className="flex flex-wrap gap-2 mt-4">
                <Link href={`/logowanie?next=${encodeURIComponent('/generator')}`} className="btn btn-dark btn-sm">Zaloguj się</Link>
                <Link href={`/rejestracja?next=${encodeURIComponent('/generator')}`} className="btn btn-outline btn-sm">Załóż konto</Link>
              </div>
            </>
          )}
        </div>

        <div className="side-card">
          <h3><ShieldCheck size={16} className="text-[color:var(--green-dark)]" /> Bezpiecznie i uczciwie</h3>
          <p>Dane dokumentów szyfrujemy na serwerze. Nie wykorzystujemy Twoich plików do trenowania modeli. Pismo nie jest gwarancją wygrania reklamacji.</p>
          <p className="mt-2 text-xs" style={{ color: 'var(--muted-2)' }}>Silnik AI: {aiConfigured ? 'aktywny' : 'wymaga konfiguracji (tryb szablonowy)'}</p>
        </div>
      </aside>
    </div>
  );
}
