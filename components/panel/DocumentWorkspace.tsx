'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bot,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Info,
  LoaderCircle,
  LockKeyhole,
  Pencil,
  Plus,
  Reply,
  Save,
  Scale,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import type { DocumentBundle } from '@/lib/documents';
import type { CreditSummary } from '@/lib/db';
import { DOCUMENT_TYPE_LABELS, STATUS_LABELS, STATUS_OPTIONS, UPLOAD_KIND_LABELS } from '@/lib/constants';
import { formatDatePl, formatShortDate, toDateInputValue } from '@/lib/format';
import type { ReplyAnalysis } from '@/lib/generator';

const CLAIM_LABELS: Record<string, string> = {
  tak: 'Tak',
  czesciowo: 'Częściowo',
  nie: 'Nie',
  niejasne: 'Niejasne',
};

function statusBadge(status: string): string {
  if (status === 'draft') return 'badge-amber';
  if (status === 'answered') return 'badge-blue';
  if (status === 'closed') return 'badge-gray';
  if (status === 'appeal') return 'badge-purple';
  return 'badge-green';
}

export default function DocumentWorkspace({
  bundle,
  credits,
  aiConfigured,
}: {
  bundle: DocumentBundle;
  credits: CreditSummary;
  aiConfigured: boolean;
}) {
  const router = useRouter();
  const { doc, fields, category } = bundle;
  const [content, setContent] = useState(bundle.content);
  const [savedContent, setSavedContent] = useState(bundle.content);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [reviseOpen, setReviseOpen] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [revising, setRevising] = useState(false);
  const [revisionCount, setRevisionCount] = useState(doc.revision_count);

  const [status, setStatus] = useState(doc.status);
  const [submittedAt, setSubmittedAt] = useState(toDateInputValue(doc.submitted_at));
  const [dueAt, setDueAt] = useState(toDateInputValue(doc.response_due_at));
  const [dueNote, setDueNote] = useState(doc.response_rule_note || '');
  const [dueBasis, setDueBasis] = useState(doc.response_rule_basis || '');
  const [caseSaving, setCaseSaving] = useState(false);

  const [uploads, setUploads] = useState(bundle.uploads);
  const [notes, setNotes] = useState(bundle.notes);
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);

  const [reminders, setReminders] = useState(bundle.reminders);
  const [remTitle, setRemTitle] = useState('');
  const [remDate, setRemDate] = useState('');
  const [remSaving, setRemSaving] = useState(false);

  const [analysis, setAnalysis] = useState(bundle.analysis);
  const [replyText, setReplyText] = useState(bundle.analysis?.replyText || '');
  const [replyImage, setReplyImage] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [appealBusy, setAppealBusy] = useState<'appeal' | 'response' | null>(null);
  const [extraContext, setExtraContext] = useState('');

  const [rating, setRating] = useState(doc.rating || 0);
  const [ratingComment, setRatingComment] = useState(doc.rating_comment || '');
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingSaved, setRatingSaved] = useState(Boolean(doc.rating));

  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = content !== savedContent;
  const revisionsLeft = Math.max(0, doc.max_revisions - revisionCount);
  const canAutoDeadline = Boolean(category?.responseVerified && category?.responseDays !== null);

  function notify(type: 'ok' | 'err', text: string) {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4500);
  }

  async function api(url: string, method: string, body?: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
    try {
      const res = await fetch(url, {
        method,
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      let data: Record<string, unknown> = {};
      try {
        data = (await res.json()) as Record<string, unknown>;
      } catch {}
      return { ok: res.ok, status: res.status, data };
    } catch {
      return { ok: false, status: 0, data: { error: 'Brak połączenia z serwerem. Spróbuj ponownie.' } };
    }
  }

  async function saveContent() {
    if (content.trim().length < 80) return notify('err', 'Treść dokumentu musi mieć co najmniej 80 znaków.');
    setSaving(true);
    const r = await api(`/api/documents/${doc.id}`, 'PATCH', { contentText: content });
    setSaving(false);
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się zapisać zmian.'));
    setSavedContent(content);
    notify('ok', String(r.data.message || 'Zmiany zostały zapisane.'));
    router.refresh();
  }

  async function copyContent() {
    try {
      await navigator.clipboard.writeText(content);
      notify('ok', 'Treść skopiowana do schowka.');
    } catch {
      notify('err', 'Nie udało się skopiować. Zaznacz treść i skopiuj ręcznie (Ctrl+C).');
    }
  }

  function insertAtCursor(text: string) {
    setContent((prev) => `${prev.trimEnd()}\n\n${text}`);
    notify('ok', 'Wstawiono szablon do treści. Uzupełnij szczegóły.');
  }

  async function reviseWithAi() {
    if (revisionsLeft <= 0) return notify('err', 'Wykorzystano limit korekt AI dla tego dokumentu. Możesz edytować treść ręcznie.');
    setRevising(true);
    const r = await api(`/api/documents/${doc.id}/revise`, 'POST', { instruction });
    setRevising(false);
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się poprawić dokumentu.'));
    const newContent = String(r.data.contentText || '');
    setContent(newContent);
    setSavedContent(newContent);
    setRevisionCount(Number(r.data.revisionCount || revisionCount + 1));
    setReviseOpen(false);
    setInstruction('');
    notify('ok', String(r.data.message || 'Przygotowaliśmy poprawioną wersję.'));
    router.refresh();
  }

  async function saveCase(applySuggested: boolean) {
    setCaseSaving(true);
    const payload: Record<string, unknown> = { status };
    if (submittedAt !== toDateInputValue(doc.submitted_at)) payload.submittedAt = submittedAt;
    if (applySuggested) payload.applySuggestedDeadline = true;
    else if (dueAt !== toDateInputValue(doc.response_due_at)) payload.responseDueAt = dueAt;
    if (submittedAt === '' && doc.submitted_at) payload.submittedAt = '';
    const r = await api(`/api/documents/${doc.id}/case`, 'PATCH', payload);
    setCaseSaving(false);
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się zapisać sprawy.'));
    const c = r.data.case as { status: string; submittedAt: string | null; responseDueAt: string | null; responseRuleNote: string | null; responseRuleBasis: string | null } | undefined;
    if (c) {
      setStatus(c.status);
      setSubmittedAt(toDateInputValue(c.submittedAt));
      setDueAt(toDateInputValue(c.responseDueAt));
      setDueNote(c.responseRuleNote || '');
      setDueBasis(c.responseRuleBasis || '');
    }
    notify('ok', String(r.data.message || 'Sprawa została zaktualizowana.'));
    router.refresh();
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (noteText.trim().length < 1) return;
    setNoteSaving(true);
    const r = await api(`/api/documents/${doc.id}/notes`, 'POST', { content: noteText });
    setNoteSaving(false);
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się dodać notatki.'));
    const n = r.data.note as { id: string; content: string; createdAt: string };
    setNotes((prev) => [n, ...prev]);
    setNoteText('');
  }

  function attachmentLabel(u: { kind: string; originalName: string }) {
    return `${UPLOAD_KIND_LABELS[u.kind] || 'Dokument'}: ${u.originalName}`;
  }

  async function deleteUpload(id: string) {
    if (!window.confirm('Usunąć to zdjęcie z dokumentu?')) return;
    const r = await api(`/api/uploads/${id}`, 'DELETE');
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się usunąć zdjęcia.'));
    setUploads((prev) => prev.filter((u) => u.id !== id));
    notify('ok', String(r.data.message || 'Zdjęcie zostało usunięte.'));
  }

  function addAttachmentsToContent() {
    if (uploads.length === 0) return notify('err', 'Brak zdjęć w tym dokumencie.');
    const lines = uploads.map((u) => `- ${attachmentLabel(u)}`).filter((l) => !content.includes(l));
    if (lines.length === 0) return notify('ok', 'Wszystkie zdjęcia są już na liście załączników.');
    const marker = 'ZAŁĄCZNIKI';
    let next: string;
    if (content.includes(marker)) {
      const idx = content.indexOf(marker);
      const after = content.slice(idx + marker.length);
      const m = /^(\s*\n(?:-\s[^\n]*\n?)*)/.exec(after);
      const insertPos = idx + marker.length + (m ? m[0].replace(/\n*$/, '').length : 0);
      next = `${content.slice(0, insertPos)}\n${lines.join('\n')}${content.slice(insertPos)}`;
    } else {
      next = `${content.trimEnd()}\n\nZAŁĄCZNIKI\n${lines.join('\n')}\n`;
    }
    setContent(next);
    notify('ok', 'Dodano zdjęcia do listy załączników. Zapisz zmiany.');
  }

  async function deleteNote(id: string) {
    const r = await api(`/api/notes/${id}`, 'DELETE');
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się usunąć notatki.'));
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  async function addReminder(e: React.FormEvent) {
    e.preventDefault();
    if (remTitle.trim().length < 2 || !remDate) return notify('err', 'Podaj tytuł i datę przypomnienia.');
    setRemSaving(true);
    const r = await api('/api/reminders', 'POST', { title: remTitle, remindAt: remDate, documentId: doc.id });
    setRemSaving(false);
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się dodać przypomnienia.'));
    const rem = r.data.reminder as { id: string; documentId: string | null; title: string; note: string; remindAt: string; done: boolean; createdAt: string };
    setReminders((prev) => [...prev, rem].sort((a, b) => a.remindAt.localeCompare(b.remindAt)));
    setRemTitle('');
    setRemDate('');
    notify('ok', String(r.data.message || 'Przypomnienie dodane.'));
  }

  async function toggleReminder(id: string, done: boolean) {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, done } : r)));
    const r = await api(`/api/reminders/${id}`, 'PATCH', { done });
    if (!r.ok) {
      setReminders((prev) => prev.map((x) => (x.id === id ? { ...x, done: !done } : x)));
      notify('err', String(r.data.error || 'Nie udało się zaktualizować przypomnienia.'));
    }
  }

  async function deleteReminder(id: string) {
    const r = await api(`/api/reminders/${id}`, 'DELETE');
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się usunąć przypomnienia.'));
    setReminders((prev) => prev.filter((x) => x.id !== id));
  }

  async function deleteDocument() {
    if (!window.confirm('Czy na pewno usunąć ten dokument? Wraz z nim usuniemy notatki, przypomnienia i przypisane pliki. Tej operacji nie można cofnąć.')) return;
    const r = await api(`/api/documents/${doc.id}`, 'DELETE');
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się usunąć dokumentu.'));
    router.push('/panel/dokumenty');
    router.refresh();
  }

  function onPickReplyImage(file: File | null) {
    setReplyError(null);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setReplyError('Dozwolone są zdjęcia JPG, PNG i WEBP.');
    if (file.size > 4.5 * 1024 * 1024) return setReplyError('Zdjęcie odpowiedzi może mieć maksymalnie 4,5 MB.');
    const reader = new FileReader();
    reader.onload = () => setReplyImage(String(reader.result || ''));
    reader.onerror = () => setReplyError('Nie udało się odczytać pliku.');
    reader.readAsDataURL(file);
  }

  async function analyzeReply() {
    setReplyError(null);
    if (replyText.trim().length < 20 && !replyImage) return setReplyError('Wklej treść odpowiedzi sprzedawcy (co najmniej 20 znaków) lub dodaj zdjęcie.');
    if (credits.response <= 0) return setReplyError('Brak analizy odpowiedzi w pakiecie. Wybierz pakiet PREMIUM lub PRO, aby kontynuować.');
    if (!aiConfigured) return setReplyError('Analiza odpowiedzi wymaga skonfigurowanego modelu AI (OPENAI_API_KEY). Poproś administratora o konfigurację.');
    setAnalyzing(true);
    const r = await api(`/api/documents/${doc.id}/response`, 'POST', { replyText, replyImage });
    setAnalyzing(false);
    if (!r.ok) {
      setReplyError(String(r.data.error || 'Nie udało się przeanalizować odpowiedzi.'));
      return;
    }
    const a = r.data.analysis as ReplyAnalysis;
    setAnalysis({ id: String(r.data.analysisId || 'new'), replyText: replyText || '[Odpowiedź sprzedawcy przekazana w formie zdjęcia]', analysis: a, createdAt: new Date().toISOString() });
    setReplyImage('');
    notify('ok', String(r.data.message || 'Analiza odpowiedzi jest gotowa.'));
    router.refresh();
  }

  async function generateFollowUp(kind: 'appeal' | 'response') {
    if (!analysis) return notify('err', 'Najpierw przeanalizuj odpowiedź sprzedawcy.');
    if (credits.appeal <= 0) return notify('err', 'Brak odwołania w pakiecie. Odwołanie i projekt odpowiedzi są dostępne w pakietach PREMIUM i PRO.');
    if (!aiConfigured) return notify('err', 'Przygotowanie odwołania wymaga skonfigurowanego modelu AI (OPENAI_API_KEY).');
    setAppealBusy(kind);
    const r = await api(`/api/documents/${doc.id}/appeal`, 'POST', { mode: kind, extraContext });
    setAppealBusy(null);
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się przygotować pisma.'));
    notify('ok', String(r.data.message || 'Pismo zostało przygotowane. Otwieramy nowy dokument.'));
    router.push(`/panel/dokumenty/${String(r.data.id)}`);
    router.refresh();
  }

  async function saveRating(value: number) {
    if (value < 1) return;
    setRatingBusy(true);
    const r = await api(`/api/documents/${doc.id}/rating`, 'POST', { rating: value, comment: ratingComment });
    setRatingBusy(false);
    if (!r.ok) return notify('err', String(r.data.error || 'Nie udało się zapisać oceny.'));
    setRating(value);
    setRatingSaved(true);
    notify('ok', String(r.data.message || 'Dziękujemy za ocenę.'));
    router.refresh();
  }

  const wordCount = useMemo(() => content.trim().split(/\s+/).filter(Boolean).length, [content]);

  return (
    <div className="no-print">
      <Link href="/panel/dokumenty" className="inline-flex items-center gap-1.5 text-sm font-bold mb-4" style={{ color: 'var(--muted)' }}><ArrowLeft size={15} /> Wszystkie dokumenty</Link>

      <div className="doc-head">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="badge badge-navy">{DOCUMENT_TYPE_LABELS[doc.document_type] || doc.document_type}</span>
            <span className={`badge ${statusBadge(status)}`}>{STATUS_LABELS[status] || status}</span>
            {category && <span className="badge badge-gray">{category.name}</span>}
            <span className={`badge ${doc.ai_mode === 'ai' ? 'badge-green' : 'badge-amber'}`}>{doc.ai_mode === 'ai' ? 'Treść AI' : 'Tryb szablonowy'}</span>
          </div>
          <h1>{doc.title}</h1>
          <div className="doc-head-meta">
            <span>Utworzono: {formatDatePl(doc.created_at, true)}</span>
            <span>·</span>
            <span>Aktualizacja: {formatDatePl(doc.updated_at, true)}</span>
            {fields.productName && <><span>·</span><span>{fields.productName}</span></>}
          </div>
        </div>
        <div className="doc-head-actions">
          <a href={`/api/documents/${doc.id}/download?format=pdf`} className="btn btn-outline btn-sm" target="_blank" rel="noopener noreferrer"><Download size={15} /> PDF</a>
          {doc.docx_allowed ? (
            <a href={`/api/documents/${doc.id}/download?format=docx`} className="btn btn-outline btn-sm" target="_blank" rel="noopener noreferrer"><Download size={15} /> DOCX</a>
          ) : (
            <Link href="/cennik?plan=premium" className="btn btn-outline btn-sm" title="DOCX dostępny w pakietach PREMIUM i PRO"><LockKeyhole size={14} /> DOCX <span className="badge badge-amber">PREMIUM</span></Link>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void deleteDocument()}><Trash2 size={15} /> Usuń</button>
        </div>
      </div>

      {toast && (
        <div className={`alert ${toast.type === 'ok' ? 'alert-success' : 'alert-error'} mb-4`} role="status">
          {toast.type === 'ok' ? <CheckCircle2 size={18} /> : <CircleAlert size={18} />}
          <span className="flex-1">{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Zamknij komunikat"><X size={16} /></button>
        </div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="min-w-0 grid gap-6">
          <div className="panel-card">
            <div className="doc-toolbar">
              <div className="doc-toolbar-group">
                <button type="button" className={`btn btn-sm ${mode === 'edit' ? 'btn-dark' : 'btn-ghost'}`} onClick={() => setMode('edit')}><Pencil size={14} /> Edytuj</button>
                <button type="button" className={`btn btn-sm ${mode === 'preview' ? 'btn-dark' : 'btn-ghost'}`} onClick={() => setMode('preview')}><Eye size={14} /> Podgląd</button>
                <span className="sep" />
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void copyContent()}><Copy size={14} /> Kopiuj treść</button>
              </div>
              <div className="doc-toolbar-group">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setReviseOpen((v) => !v)}><Sparkles size={14} /> Popraw z AI ({revisionsLeft})</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void saveContent()} disabled={saving || !dirty}>
                  {saving ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />} {dirty ? 'Zapisz zmiany' : 'Zapisano'}
                </button>
              </div>
            </div>

            {reviseOpen && (
              <div className="px-4 pt-4">
                <div className="revise-box !mt-0">
                  <h4><Sparkles size={16} /> Korekta AI — pozostało {revisionsLeft} z {doc.max_revisions}</h4>
                  {revisionsLeft <= 0 ? (
                    <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>Limit korekt AI dla tego dokumentu został wykorzystany. Nadal możesz swobodnie edytować treść ręcznie.</p>
                  ) : (
                    <>
                      <p className="text-sm mb-3" style={{ color: 'var(--muted)', lineHeight: 1.6 }}>Napisz, co poprawić (opcjonalnie). AI poprawi język i strukturę, zachowując Twoje dane, żądanie i podstawy prawne.</p>
                      <textarea className="textarea" style={{ minHeight: 76 }} value={instruction} onChange={(e) => setInstruction(e.target.value)} placeholder="np. skróć pismo, dodaj informację o numerze zgłoszenia 12345, złagodź ton" maxLength={1000} />
                      <div className="flex flex-wrap gap-2 mt-3">
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void reviseWithAi()} disabled={revising}>
                          {revising ? <><LoaderCircle size={14} className="animate-spin" /> Poprawiam…</> : <><Sparkles size={14} /> Popraw dokument</>}
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setReviseOpen(false)}>Anuluj</button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {mode === 'edit' ? (
              <>
                <textarea
                  className="editor-area"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  spellCheck
                  aria-label="Treść dokumentu"
                />
                <div className="editor-foot">
                  <span>{wordCount} słów · {content.length} znaków {dirty && <b style={{ color: 'var(--amber)' }}>· niezapisane zmiany</b>}</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => addAttachmentsToContent()}><Plus size={13} /> Załączniki (zdjęcia)</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => insertAtCursor('W związku z powyższym podtrzymuję swoje żądanie i wnoszę o jego realizację w terminie 14 dni od otrzymania niniejszego pisma.')}><Plus size={13} /> Wezwanie</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => insertAtCursor('Z poważaniem,\n\n\n________________________________\n(' + (fields.consumerName || 'imię i nazwisko') + ')')}><Plus size={13} /> Podpis</button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="doc-preview">{content}</div>
                <div className="editor-foot"><span>Podgląd treści — tak wygląda dokument do edycji i pobrania.</span></div>
              </>
            )}
          </div>

          <div className="panel-card">
            <div className="panel-card-head">
              <h2 className="flex items-center gap-2"><FileText size={17} /> Zdjęcia i załączniki {uploads.length > 0 && <span className="badge badge-green">{uploads.length}</span>}</h2>
              {uploads.length > 0 && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => addAttachmentsToContent()}><Plus size={14} /> Dodaj do listy załączników</button>
              )}
            </div>
            <div className="panel-card-body">
              {uploads.length === 0 ? (
                <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>Brak zdjęć przy tym piśmie. Zdjęcia dodasz w kreatorze pisma (krok „Analiza zdjęć dokumentów", pakiet PRO).</p>
              ) : (
                <>
                  <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
                    {uploads.map((u) => (
                      <div key={u.id} style={{ border: '1px solid var(--line)', borderRadius: 14, overflow: 'hidden', background: 'var(--paper)' }}>
                        <a href={`/api/uploads/${u.id}`} target="_blank" rel="noopener noreferrer" title="Otwórz zdjęcie w nowej karcie">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/uploads/${u.id}`} alt={attachmentLabel(u)} loading="lazy" style={{ display: 'block', width: '100%', height: 110, objectFit: 'cover' }} />
                        </a>
                        <div style={{ padding: '8px 10px' }}>
                          <b className="block text-xs" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={attachmentLabel(u)}>{attachmentLabel(u)}</b>
                          <div className="flex items-center justify-between mt-1.5 gap-2">
                            <a href={`/api/uploads/${u.id}`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold" style={{ color: 'var(--green-dark)' }}>Podgląd</a>
                            <button type="button" className="icon-btn danger" onClick={() => void deleteUpload(u.id)} aria-label={`Usuń zdjęcie: ${u.originalName}`}><Trash2 size={14} /></button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs mt-3 mb-0" style={{ color: 'var(--muted)' }}>Zdjęcia dołączone do tego pisma są dodawane na końcu pliku PDF jako „Załącznik nr 1, 2…".</p>
                </>
              )}
            </div>
          </div>

          {category && (
            <div className="panel-card">
              <div className="panel-card-head">
                <h2 className="flex items-center gap-2"><Scale size={17} /> Podstawa prawna i dane sprawy</h2>
                <span className="badge badge-green">zweryfikowana baza</span>
              </div>
              <div className="panel-card-body">
                <div className="grid gap-2">
                  {bundle.legalBasis.map((b) => (
                    <div key={b.id} className="legal-mini">
                      <b>{b.title}</b>
                      <span>{b.act}, {b.citation}</span>
                      <a href={b.sourceUrl} target="_blank" rel="noopener noreferrer">Źródło: {b.sourceLabel} <ExternalLink size={12} /></a>
                    </div>
                  ))}
                </div>
                <div className="rule-note mt-3">
                  <b>Stan prawny:</b> 19 grudnia 2026 r. Podstawa prawna może wymagać weryfikacji, jeśli zmienią się okoliczności sprawy lub przepisy. Aplikacja nie zastępuje porady prawnika.
                </div>
                <div className="grid sm:grid-cols-2 gap-x-5 gap-y-2 mt-4 text-sm">
                  <div><span style={{ color: 'var(--muted)' }}>Konsument:</span> {fields.consumerName} {fields.consumerAddress ? `, ${fields.consumerAddress}` : ''}</div>
                  <div><span style={{ color: 'var(--muted)' }}>Sprzedawca:</span> {fields.sellerName} {fields.sellerAddress ? `, ${fields.sellerAddress}` : ''}</div>
                  <div><span style={{ color: 'var(--muted)' }}>Zakup:</span> {fields.purchaseDate || '—'} · {fields.purchasePlace}</div>
                  <div><span style={{ color: 'var(--muted)' }}>Żądanie:</span> {fields.expectation}</div>
                </div>
              </div>
            </div>
          )}

          <div className="panel-card">
            <div className="panel-card-head">
              <h2 className="flex items-center gap-2"><Reply size={17} /> Odpowiedź sprzedawcy i odwołanie</h2>
              <span className="badge badge-green">PREMIUM / PRO</span>
            </div>
            <div className="panel-card-body">
              {analysis && (
                <div className="analysis-result !mt-0 mb-5">
                  <div className="analysis-result-head">
                    <span className="flex items-center gap-2"><Bot size={16} /> Analiza odpowiedzi</span>
                    <span className={`badge ${analysis.analysis.addressedClaim === 'tak' ? 'badge-green' : analysis.analysis.addressedClaim === 'nie' ? 'badge-red' : 'badge-amber'}`}>
                      Czy odniesiono się do żądania: {CLAIM_LABELS[analysis.analysis.addressedClaim] || analysis.analysis.addressedClaim}
                    </span>
                  </div>
                  <div className="analysis-result-body">
                    <div><h5>Co oznacza odpowiedź</h5><p>{analysis.analysis.summary}</p></div>
                    <div><h5>Ocena stanowiska</h5><p>{analysis.analysis.assessment}</p></div>
                    {analysis.analysis.addressedPoints.length > 0 && (
                      <div><h5>Na co sprzedawca odpowiedział</h5><ul>{analysis.analysis.addressedPoints.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                    )}
                    {analysis.analysis.missingPoints.length > 0 && (
                      <div><h5>Czego zabrakło / co pominął</h5><ul>{analysis.analysis.missingPoints.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                    )}
                    <div><h5>Kolejne kroki</h5><ul>{analysis.analysis.nextSteps.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                    {analysis.analysis.appealGrounds.length > 0 && (
                      <div><h5>Możliwe podstawy odwołania</h5><ul>{analysis.analysis.appealGrounds.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                    )}
                    <details className="text-xs">
                      <summary className="cursor-pointer font-bold" style={{ color: 'var(--green-dark)' }}>Treść odpowiedzi sprzedawcy</summary>
                      <p className="mt-2 whitespace-pre-wrap">{analysis.replyText}</p>
                    </details>
                    {analysis.analysis.lawyerRecommended && (
                      <div className="alert alert-warn !py-2.5 !text-[.83rem]"><TriangleAlert size={16} /><span>Ta odpowiedź może wymagać konsultacji z prawnikiem lub rzecznikiem konsumentów przed dalszymi krokami.</span></div>
                    )}
                  </div>
                </div>
              )}

              <div className="form-grid">
                <div className="field span-2">
                  <label className="label" htmlFor="replyText">Wklej treść odpowiedzi sprzedawcy</label>
                  <textarea id="replyText" className="textarea" value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Skopiuj e-mail lub pismo od sprzedawcy. Możesz też dodać zdjęcie odpowiedzi." rows={5} maxLength={8000} />
                </div>
                <div className="field span-2">
                  <span className="label">Zdjęcie odpowiedzi (opcjonalnie, jeśli nie masz tekstu)</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="btn btn-outline btn-sm"><Plus size={14} /> Dodaj zdjęcie<input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { onPickReplyImage(e.target.files?.[0] || null); e.currentTarget.value = ''; }} /></label>
                    {replyImage && (
                      <span className="badge badge-green">Zdjęcie dodane <button type="button" onClick={() => setReplyImage('')} aria-label="Usuń zdjęcie"><X size={12} /></button></span>
                    )}
                    <span className="text-xs" style={{ color: 'var(--muted-2)' }}>JPG, PNG, WEBP · maks. 4,5 MB</span>
                  </div>
                </div>
              </div>
              {replyError && <div className="alert alert-warn mt-3"><CircleAlert size={17} /><span>{replyError}</span></div>}
              <div className="followup-actions mt-4">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void analyzeReply()} disabled={analyzing}>
                  {analyzing ? <><LoaderCircle size={15} className="animate-spin" /> Analizuję odpowiedź…</> : <><Bot size={15} /> Analizuj odpowiedź ({credits.response})</>}
                </button>
                {credits.response <= 0 && <Link href="/cennik?plan=premium" className="btn btn-outline btn-sm"><LockKeyhole size={14} /> Dokup pakiet PREMIUM</Link>}
                {!aiConfigured && <span className="text-xs" style={{ color: 'var(--amber)' }}>Wymaga klucza OPENAI_API_KEY.</span>}
              </div>

              {analysis && (
                <div className="mt-6 pt-5" style={{ borderTop: '1px solid var(--line)' }}>
                  <h3 className="font-extrabold text-[.95rem] mb-1.5">Przygotuj pismo na podstawie odpowiedzi</h3>
                  <p className="text-sm mb-3" style={{ color: 'var(--muted)', lineHeight: 1.6 }}>Odwołanie podtrzymuje Twoje żądanie i odpowiada na argumenty sprzedawcy. Projekt odpowiedzi służy do doprecyzowania sprawy. Pismo zapisze się jako nowy dokument połączony z tą sprawą.</p>
                  <label className="label" htmlFor="extraContext">Dodatkowe informacje (opcjonalnie)</label>
                  <textarea id="extraContext" className="textarea" style={{ minHeight: 70 }} value={extraContext} onChange={(e) => setExtraContext(e.target.value)} placeholder="np. nowe okoliczności, numer zgłoszenia, termin z umowy" maxLength={1500} />
                  <div className="followup-actions mt-3">
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => void generateFollowUp('appeal')} disabled={appealBusy !== null}>
                      {appealBusy === 'appeal' ? <><LoaderCircle size={15} className="animate-spin" /> Przygotowuję…</> : <><FileText size={15} /> Przygotuj odwołanie ({credits.appeal})</>}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void generateFollowUp('response')} disabled={appealBusy !== null}>
                      {appealBusy === 'response' ? <><LoaderCircle size={15} className="animate-spin" /> Przygotowuję…</> : <><Reply size={15} /> Projekt odpowiedzi ({credits.appeal})</>}
                    </button>
                    {credits.appeal <= 0 && <Link href="/cennik?plan=premium" className="link text-xs">Brak odwołania w pakiecie — dokup PREMIUM lub PRO</Link>}
                  </div>
                </div>
              )}
              {!aiConfigured && (
                <div className="alert alert-neutral mt-4"><Info size={17} /><span>Analiza odpowiedzi i odwołania wymagają skonfigurowanego modelu AI. Twoje pismo możesz nadal edytować ręcznie.</span></div>
              )}
            </div>
          </div>

          {bundle.children.length > 0 && (
            <div className="panel-card">
              <div className="panel-card-head"><h2>Powiązane pisma</h2></div>
              <div className="doc-list">
                {bundle.children.map((c) => (
                  <Link key={c.id} href={`/panel/dokumenty/${c.id}`} className="doc-row">
                    <span className="doc-ico"><FileText size={17} /></span>
                    <div className="doc-main"><span className="doc-title">{c.title}</span><div className="doc-meta"><span>{DOCUMENT_TYPE_LABELS[c.documentType] || c.documentType}</span><span>{formatShortDate(c.createdAt)}</span></div></div>
                    <span className="doc-side"><ExternalLink size={15} /></span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="side-stack">
          <div className="panel-card">
            <div className="panel-card-head"><h2 className="flex items-center gap-2"><Clock size={16} /> Sprawa i termin</h2></div>
            <div className="panel-card-body">
              <div className="case-form">
                <div className="field">
                  <label className="label" htmlFor="caseStatus">Status sprawy</label>
                  <select id="caseStatus" className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                    {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="submittedAt">Data złożenia pisma u sprzedawcy</label>
                  <input id="submittedAt" className="input" type="date" value={submittedAt} onChange={(e) => setSubmittedAt(e.target.value)} />
                  <div className="hint">Podaj datę, w której sprzedawca otrzymał lub otrzyma pismo. Od niej liczy się termin odpowiedzi.</div>
                </div>
                {canAutoDeadline ? (
                  <div className="rule-note">
                    <b>{category?.name}: {category?.responseDays} dni</b> na odpowiedź. {category?.responseNote}
                    <div className="mt-2 text-xs">Podstawa: {category?.responseBasis}</div>
                  </div>
                ) : (
                  <div className="rule-note">
                    <b>Brak automatycznego terminu.</b> {category?.responseNote || 'Dla tej kategorii nie wyznaczamy terminu automatycznie. Sprawdź umowę i przepisy, a potem ustaw termin ręcznie.'}
                  </div>
                )}
                <div className="field">
                  <label className="label" htmlFor="dueAt">Przewidywany termin odpowiedzi</label>
                  <input id="dueAt" className="input" type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
                  {dueNote && <div className="hint">{dueNote}{dueBasis ? ` (${dueBasis})` : ''}</div>}
                </div>
                <div className="grid gap-2">
                  {canAutoDeadline && (
                    <button type="button" className="btn btn-outline btn-sm btn-block" onClick={() => void saveCase(true)} disabled={caseSaving || !submittedAt}>
                      <CalendarDays size={15} /> Oblicz termin ({category?.responseDays} dni) z daty złożenia
                    </button>
                  )}
                  <button type="button" className="btn btn-primary btn-sm btn-block" onClick={() => void saveCase(false)} disabled={caseSaving}>
                    {caseSaving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />} Zapisz sprawę
                  </button>
                </div>
                <div className="rule-note">
                  <ShieldCheck size={14} className="inline mr-1" /> Terminy wyznaczamy automatycznie tylko dla zweryfikowanych kategorii i po podaniu daty złożenia. Brak odpowiedzi w terminie nie zawsze oznacza uznanie reklamacji — sprawdź zasady dla swojej sprawy.
                </div>
              </div>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-card-head"><h2 className="flex items-center gap-2"><CalendarDays size={16} /> Przypomnienia</h2></div>
            <div className="panel-card-body">
              {reminders.length === 0 && <p className="text-sm mb-3" style={{ color: 'var(--muted)' }}>Brak przypomnień dla tej sprawy. Dodaj np. przypomnienie o kontroli odpowiedzi.</p>}
              {reminders.map((r) => (
                <div key={r.id} className={`reminder-item ${r.done ? 'done' : ''}`}>
                  <input type="checkbox" className="check" checked={r.done} onChange={(e) => void toggleReminder(r.id, e.target.checked)} aria-label={`Oznacz przypomnienie: ${r.title}`} />
                  <div className="rmain">
                    <b>{r.title}</b>
                    <small>{formatDatePl(r.remindAt, true)}</small>
                    {r.note && <p>{r.note}</p>}
                  </div>
                  <button type="button" className="icon-btn danger" onClick={() => void deleteReminder(r.id)} aria-label="Usuń przypomnienie"><Trash2 size={14} /></button>
                </div>
              ))}
              <form className="grid gap-2 mt-3 pt-3" style={{ borderTop: '1px solid var(--line)' }} onSubmit={(e) => void addReminder(e)}>
                <input className="input" style={{ minHeight: 40, padding: '8px 11px', fontSize: '.85rem' }} value={remTitle} onChange={(e) => setRemTitle(e.target.value)} placeholder="np. Sprawdź, czy sklep odpowiedział" maxLength={160} aria-label="Tytuł przypomnienia" />
                <div className="flex gap-2">
                  <input className="input" style={{ minHeight: 40, padding: '8px 11px', fontSize: '.85rem' }} type="date" value={remDate} onChange={(e) => setRemDate(e.target.value)} aria-label="Data przypomnienia" />
                  <button type="submit" className="btn btn-outline btn-sm" disabled={remSaving}>{remSaving ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />} Dodaj</button>
                </div>
              </form>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-card-head"><h2 className="flex items-center gap-2"><Pencil size={15} /> Notatki</h2></div>
            <div className="panel-card-body">
              <form onSubmit={(e) => void addNote(e)} className="mb-3">
                <textarea className="textarea" style={{ minHeight: 72, fontSize: '.86rem' }} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="np. numer zgłoszenia, ustalenia z konsultantem, wysłane załączniki" maxLength={2000} aria-label="Treść notatki" />
                <button type="submit" className="btn btn-outline btn-sm btn-block mt-2" disabled={noteSaving || !noteText.trim()}>{noteSaving ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />} Dodaj notatkę</button>
              </form>
              {notes.length === 0 ? <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>Brak notatek. Notatki są szyfrowane i widoczne tylko dla Ciebie.</p> : notes.map((n) => (
                <div key={n.id} className="note-item">
                  <div className="flex-1 min-w-0">
                    <p>{n.content}</p>
                    <small style={{ color: 'var(--muted-2)', fontSize: '.72rem' }}>{formatDatePl(n.createdAt, true)}</small>
                  </div>
                  <button type="button" className="icon-btn danger" onClick={() => void deleteNote(n.id)} aria-label="Usuń notatkę"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card no-print">
            <div className="panel-card-head"><h2 className="flex items-center gap-2"><Star size={16} /> Oceń dokument</h2></div>
            <div className="panel-card-body">
              {ratingSaved && rating > 0 ? (
                <div className="rating-done mb-3"><Star size={16} fill="currentColor" /> Twoja ocena: {rating}/5</div>
              ) : (
                <p className="text-sm mb-2" style={{ color: 'var(--muted)' }}>Jak oceniasz przygotowane pismo?</p>
              )}
              <div className="stars-input mb-3" role="group" aria-label="Ocena w skali 1–5">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button key={v} type="button" className={v <= rating ? 'on' : ''} onClick={() => setRating(v)} aria-label={`Ocena ${v} z 5`}><Star size={24} fill={v <= rating ? 'currentColor' : 'none'} /></button>
                ))}
              </div>
              <textarea className="textarea" style={{ minHeight: 64, fontSize: '.85rem' }} value={ratingComment} onChange={(e) => setRatingComment(e.target.value)} placeholder="Komentarz (opcjonalnie)" maxLength={600} aria-label="Komentarz do oceny" />
              <button type="button" className="btn btn-outline btn-sm btn-block mt-2" disabled={rating < 1 || ratingBusy} onClick={() => void saveRating(rating)}>
                {ratingBusy ? <LoaderCircle size={14} className="animate-spin" /> : <Star size={14} />} {ratingSaved ? 'Zaktualizuj ocenę' : 'Zapisz ocenę'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
