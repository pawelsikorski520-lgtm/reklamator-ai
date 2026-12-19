import 'server-only';
import {
  getCategory,
  getDb,
  getDocumentOwned,
  type Category,
  type DocumentRow,
  type EntitlementRow,
  type UploadRow,
} from './db';
import { decryptJson, decryptText } from './crypto';
import { legalEntries, type LegalBasis, type LegalBasisId } from './legal';
import type { ComplaintFields } from './schemas';
import type { AnalysisResult, ReplyAnalysis } from './generator';
import type { ExtractedDocument } from './generator';

export interface NoteView {
  id: string;
  content: string;
  createdAt: string;
}

export interface ReminderView {
  id: string;
  documentId: string | null;
  title: string;
  note: string;
  remindAt: string;
  done: boolean;
  createdAt: string;
}

export interface UploadView {
  id: string;
  documentId: string | null;
  kind: string;
  originalName: string;
  mimeType: string;
  size: number;
  extracted: ExtractedDocument | null;
  createdAt: string;
}

export interface AnalysisView {
  id: string;
  replyText: string;
  analysis: ReplyAnalysis;
  createdAt: string;
}

export interface DocumentBundle {
  doc: DocumentRow;
  fields: ComplaintFields;
  content: string;
  legalBasisIds: LegalBasisId[];
  legalBasis: LegalBasis[];
  category: Category | null;
  notes: NoteView[];
  reminders: ReminderView[];
  uploads: UploadView[];
  analysis: AnalysisView | null;
  children: { id: string; title: string; documentType: string; createdAt: string }[];
}

export const EMPTY_FIELDS: ComplaintFields = {
  categorySlug: '',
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
  consumerName: '',
  consumerAddress: '',
  consumerCity: '',
  consumerPostalCode: '',
  consumerEmail: '',
  consumerPhone: '',
};

export function parseBasisIds(json: string | null | undefined): LegalBasisId[] {
  try {
    const parsed = JSON.parse(json || '[]');
    return Array.isArray(parsed) ? (parsed.filter((x) => typeof x === 'string') as LegalBasisId[]) : [];
  } catch {
    return [];
  }
}

export async function getDocumentBundle(id: string, userId: string): Promise<DocumentBundle | null> {
  const doc = await getDocumentOwned(id, userId);
  if (!doc) return null;
  const db = await getDb();
  const fields = decryptJson<ComplaintFields>(doc.fields_enc, EMPTY_FIELDS);
  const legalBasisIds = parseBasisIds(doc.legal_basis_json);

  const noteResult = await db.execute({ sql: 'SELECT id, content_enc, created_at FROM notes WHERE document_id = ? AND user_id = ? ORDER BY created_at DESC', args: [id, userId] });
  const noteRows = noteResult.rows as unknown as { id: string; content_enc: string; created_at: string }[];

  const reminderResult = await db.execute({ sql: 'SELECT id, document_id, title, note_enc, remind_at, done, created_at FROM reminders WHERE document_id = ? AND user_id = ? ORDER BY remind_at ASC', args: [id, userId] });
  const reminderRows = reminderResult.rows as unknown as { id: string; document_id: string | null; title: string; note_enc: string | null; remind_at: string; done: number; created_at: string }[];

  const uploadResult = await db.execute({ sql: 'SELECT id, document_id, kind, original_name, mime_type, size, extracted_enc, created_at FROM uploads WHERE document_id = ? AND user_id = ? ORDER BY created_at ASC', args: [id, userId] });
  const uploadRows = uploadResult.rows as unknown as Pick<UploadRow, 'id' | 'document_id' | 'kind' | 'original_name' | 'mime_type' | 'size' | 'extracted_enc' | 'created_at'>[];

  const analysisResult = await db.execute({ sql: 'SELECT id, reply_text_enc, analysis_enc, created_at FROM response_analyses WHERE document_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1', args: [id, userId] });
  const analysisRow = analysisResult.rows[0] as unknown as { id: string; reply_text_enc: string; analysis_enc: string; created_at: string } | undefined;

  const childResult = await db.execute({ sql: 'SELECT id, title, document_type, created_at FROM documents WHERE parent_document_id = ? AND user_id = ? ORDER BY created_at ASC', args: [id, userId] });
  const childRows = childResult.rows as unknown as { id: string; title: string; document_type: string; created_at: string }[];

  return {
    doc,
    fields: { ...EMPTY_FIELDS, ...fields },
    content: decryptText(doc.content_enc),
    legalBasisIds,
    legalBasis: legalEntries(legalBasisIds),
    category: await getCategory(doc.category_slug),
    notes: noteRows.map((n) => ({ id: n.id, content: decryptText(n.content_enc), createdAt: n.created_at })),
    reminders: reminderRows.map((r) => ({
      id: r.id,
      documentId: r.document_id,
      title: r.title,
      note: decryptText(r.note_enc),
      remindAt: r.remind_at,
      done: Boolean(r.done),
      createdAt: r.created_at,
    })),
    uploads: uploadRows.map((u) => ({
      id: u.id,
      documentId: u.document_id,
      kind: u.kind,
      originalName: u.original_name,
      mimeType: u.mime_type,
      size: u.size,
      extracted: decryptJson<ExtractedDocument | null>(u.extracted_enc, null),
      createdAt: u.created_at,
    })),
    analysis: analysisRow
      ? {
          id: analysisRow.id,
          replyText: decryptText(analysisRow.reply_text_enc),
          analysis: decryptJson<ReplyAnalysis | null>(analysisRow.analysis_enc, {
            summary: '',
            addressedClaim: 'niejasne',
            addressedPoints: [],
            missingPoints: [],
            assessment: '',
            nextSteps: [],
            appealPossible: false,
            appealGrounds: [],
            lawyerRecommended: true,
            legalBasisIds: [],
          }) as ReplyAnalysis,
          createdAt: analysisRow.created_at,
        }
      : null,
    children: childRows.map((c) => ({ id: c.id, title: c.title, documentType: c.document_type, createdAt: c.created_at })),
  };
}

export type CreditKind = 'complaint' | 'response' | 'appeal' | 'ocr';

const CREDIT_COLUMNS: Record<CreditKind, string> = {
  complaint: 'complaint_credits',
  response: 'response_credits',
  appeal: 'appeal_credits',
  ocr: 'ocr_credits',
};

/** Wybiera najstarsze uprawnienie z dostępnym środkiem i zmniejsza je. Musi działać w transakcji. */
export async function takeCredit(userId: string, kind: CreditKind): Promise<EntitlementRow | null> {
  const db = await getDb();
  const column = CREDIT_COLUMNS[kind];
  const result = await db.execute({ sql: `SELECT * FROM entitlements WHERE user_id = ? AND ${column} > 0 ORDER BY created_at ASC, id ASC LIMIT 1`, args: [userId] });
  const ent = result.rows[0] as unknown as EntitlementRow | undefined;
  if (!ent) return null;
  await db.execute({ sql: `UPDATE entitlements SET ${column} = ${column} - 1 WHERE id = ?`, args: [ent.id] });
  return { ...ent, [column]: (ent as unknown as Record<string, number>)[column]! - 1 } as EntitlementRow;
}

export type { AnalysisResult };
