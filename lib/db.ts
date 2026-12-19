import { createClient, Client } from '@libsql/client';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { scryptPassword } from './crypto';
import { CATEGORIES_SEED, FAQS_SEED, PLANS_SEED, SETTINGS_SEED } from './seed';

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  address: string;
  city: string;
  postal_code: string;
  role: 'user' | 'admin';
  created_at: string;
  updated_at: string;
}

export interface PlanRow {
  id: string;
  name: string;
  price_grosze: number;
  currency: string;
  tagline: string;
  features_json: string;
  complaint_credits: number;
  response_credits: number;
  appeal_credits: number;
  ocr_credits: number;
  docx_allowed: number;
  pdf_allowed: number;
  revisions_per_doc: number;
  badge: string;
  sort_order: number;
  active: number;
}

export interface Plan extends Omit<PlanRow, 'features_json'> {
  features: string[];
}

export interface CategoryRow {
  id: number;
  slug: string;
  name: string;
  icon: string;
  description: string;
  intro: string;
  seo_title: string;
  seo_description: string;
  keywords: string;
  claim_options_json: string;
  checklist_json: string;
  response_days: number | null;
  response_note: string;
  response_basis: string;
  response_verified: number;
  sort_order: number;
  active: number;
}

export interface Category extends Omit<CategoryRow, 'claim_options_json' | 'checklist_json' | 'response_days' | 'response_note' | 'response_basis' | 'response_verified'> {
  claimOptions: string[];
  checklist: string[];
  responseDays: number | null;
  responseNote: string;
  responseBasis: string;
  responseVerified: number;
}

export interface PurchaseRow {
  id: string;
  user_id: string | null;
  plan_id: string;
  amount_grosze: number;
  currency: string;
  status: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  customer_email: string | null;
  source: string;
  note: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface EntitlementRow {
  id: string;
  user_id: string;
  purchase_id: string | null;
  plan_id: string;
  complaint_credits: number;
  response_credits: number;
  appeal_credits: number;
  ocr_credits: number;
  docx_allowed: number;
  pdf_allowed: number;
  created_at: string;
}

export interface DocumentRow {
  id: string;
  user_id: string;
  category_slug: string;
  document_type: string;
  title: string;
  status: string;
  fields_enc: string;
  content_enc: string;
  legal_basis_json: string;
  ai_mode: string;
  ai_model: string | null;
  complaint_credit_id: string | null;
  pdf_allowed: number;
  docx_allowed: number;
  revision_count: number;
  max_revisions: number;
  parent_document_id: string | null;
  submitted_at: string | null;
  response_due_at: string | null;
  response_rule_note: string | null;
  response_rule_basis: string | null;
  rating: number | null;
  rating_comment: string | null;
  rated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UploadRow {
  id: string;
  user_id: string;
  document_id: string | null;
  kind: string;
  original_name: string;
  mime_type: string;
  size: number;
  data_enc: string;
  extracted_enc: string | null;
  created_at: string;
}

export interface ReminderRow {
  id: string;
  user_id: string;
  document_id: string | null;
  title: string;
  note_enc: string | null;
  remind_at: string;
  done: number;
  created_at: string;
}

export interface TicketRow {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  type: string;
  subject: string;
  message_enc: string;
  page_url: string | null;
  severity: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
}

export type CreditSummary = {
  complaint: number;
  response: number;
  appeal: number;
  ocr: number;
  docx: boolean;
  pdf: boolean;
};

type GlobalWithDb = typeof globalThis & { __reklamatorDb?: Client };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_grosze INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'pln',
  tagline TEXT NOT NULL DEFAULT '',
  features_json TEXT NOT NULL DEFAULT '[]',
  complaint_credits INTEGER NOT NULL DEFAULT 0,
  response_credits INTEGER NOT NULL DEFAULT 0,
  appeal_credits INTEGER NOT NULL DEFAULT 0,
  ocr_credits INTEGER NOT NULL DEFAULT 0,
  docx_allowed INTEGER NOT NULL DEFAULT 0,
  pdf_allowed INTEGER NOT NULL DEFAULT 0,
  revisions_per_doc INTEGER NOT NULL DEFAULT 0,
  badge TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS purchases (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  plan_id TEXT NOT NULL,
  amount_grosze INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'pln',
  status TEXT NOT NULL DEFAULT 'pending',
  stripe_session_id TEXT UNIQUE,
  stripe_payment_intent_id TEXT,
  customer_email TEXT,
  source TEXT NOT NULL DEFAULT 'stripe',
  note TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
);
CREATE TABLE IF NOT EXISTS entitlements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purchase_id TEXT REFERENCES purchases(id) ON DELETE SET NULL,
  plan_id TEXT NOT NULL,
  complaint_credits INTEGER NOT NULL DEFAULT 0,
  response_credits INTEGER NOT NULL DEFAULT 0,
  appeal_credits INTEGER NOT NULL DEFAULT 0,
  ocr_credits INTEGER NOT NULL DEFAULT 0,
  docx_allowed INTEGER NOT NULL DEFAULT 0,
  pdf_allowed INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'FileText',
  description TEXT NOT NULL DEFAULT '',
  intro TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  keywords TEXT NOT NULL DEFAULT '',
  claim_options_json TEXT NOT NULL DEFAULT '[]',
  checklist_json TEXT NOT NULL DEFAULT '[]',
  response_days INTEGER,
  response_note TEXT NOT NULL DEFAULT '',
  response_basis TEXT NOT NULL DEFAULT '',
  response_verified INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_slug TEXT NOT NULL,
  document_type TEXT NOT NULL DEFAULT 'complaint',
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  fields_enc TEXT NOT NULL,
  content_enc TEXT NOT NULL,
  legal_basis_json TEXT NOT NULL DEFAULT '[]',
  ai_mode TEXT NOT NULL DEFAULT 'template',
  ai_model TEXT,
  complaint_credit_id TEXT,
  pdf_allowed INTEGER NOT NULL DEFAULT 1,
  docx_allowed INTEGER NOT NULL DEFAULT 0,
  revision_count INTEGER NOT NULL DEFAULT 0,
  max_revisions INTEGER NOT NULL DEFAULT 3,
  parent_document_id TEXT REFERENCES documents(id) ON DELETE SET NULL,
  submitted_at TEXT,
  response_due_at TEXT,
  response_rule_note TEXT,
  response_rule_basis TEXT,
  rating INTEGER,
  rating_comment TEXT,
  rated_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_id TEXT REFERENCES documents(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'other',
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  data_enc TEXT NOT NULL,
  extracted_enc TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS response_analyses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  reply_text_enc TEXT NOT NULL,
  analysis_enc TEXT NOT NULL,
  ai_mode TEXT NOT NULL DEFAULT 'ai',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  content_enc TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_id TEXT REFERENCES documents(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  note_enc TEXT,
  remind_at TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'contact',
  subject TEXT NOT NULL,
  message_enc TEXT NOT NULL,
  page_url TEXT,
  severity TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY,
  author TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS faqs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Ogólne',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  type TEXT NOT NULL,
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_user ON documents(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_uploads_user ON uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_entitlements_user ON entitlements(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_events_type ON events(type, created_at);
CREATE INDEX IF NOT EXISTS idx_reminders_user ON reminders(user_id, remind_at);
`;

export const nowIso = () => new Date().toISOString();

async function createDbClient(): Promise<Client> {
  const url = process.env.TURSO_DATABASE_URL || `file:${path.join(process.cwd(), 'data', 'reklamator.db')}`;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  return createClient({ url, authToken });
}

let initPromise: Promise<void> | null = null;

async function ensureInit(): Promise<Client> {
  const g = globalThis as GlobalWithDb;
  if (!g.__reklamatorDb) {
    g.__reklamatorDb = await createDbClient();
  }
  const db = g.__reklamatorDb;
  if (!initPromise) {
    initPromise = (async () => {
      await db.executeMultiple(SCHEMA);
      await seedDb(db);
    })();
  }
  await initPromise;
  return db;
}

export async function getDb(): Promise<Client> {
  return ensureInit();
}

async function seedDb(db: Client) {
  for (const p of PLANS_SEED) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO plans (id, name, price_grosze, currency, tagline, features_json, complaint_credits, response_credits, appeal_credits, ocr_credits, docx_allowed, pdf_allowed, revisions_per_doc, badge, sort_order, active)
            VALUES (?, ?, ?, 'pln', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      args: [p.id, p.name, p.priceGrosze, p.tagline, JSON.stringify(p.features), p.complaintCredits, p.responseCredits, p.appealCredits, p.ocrCredits, p.docxAllowed, p.pdfAllowed, p.revisionsPerDoc, p.badge, p.sortOrder],
    });
  }

  for (const c of CATEGORIES_SEED) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO categories (slug, name, icon, description, intro, seo_title, seo_description, keywords, claim_options_json, checklist_json, response_days, response_note, response_basis, response_verified, sort_order, active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      args: [c.slug, c.name, c.icon, c.description, c.intro, c.seoTitle, c.seoDescription, c.keywords, JSON.stringify(c.claimOptions), JSON.stringify(c.checklist), c.responseDays, c.responseNote, c.responseBasis, c.responseVerified, c.sortOrder],
    });
  }

  const faqResult = await db.execute('SELECT COUNT(*) AS c FROM faqs');
  const faqCount = (faqResult.rows[0] as unknown as any)?.c ?? 0;
  if (faqCount === 0) {
    for (const f of FAQS_SEED) {
      await db.execute({
        sql: 'INSERT INTO faqs (question, answer, category, sort_order, published) VALUES (?, ?, ?, ?, 1)',
        args: [f.question, f.answer, f.category, f.sortOrder],
      });
    }
  }

  for (const [key, value] of Object.entries(SETTINGS_SEED)) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)',
      args: [key, value],
    });
  }

  await ensureAdmin(db);
}

async function ensureAdmin(db: Client) {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) return;
  const result = await db.execute({ sql: 'SELECT id, role FROM users WHERE email = ?', args: [email] });
  const existing = result.rows[0] as unknown as { id: string; role: string } | undefined;
  if (existing) {
    if (existing.role !== 'admin') {
      await db.execute({ sql: "UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?", args: [nowIso(), existing.id] });
    }
    return;
  }
  const now = nowIso();
  const id = randomUUID();
  await db.execute({
    sql: `INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at) VALUES (?, ?, ?, 'Administrator', 'admin', ?, ?)`,
    args: [id, email, scryptPassword(password), now, now],
  });
}

function rowToObj(row: any): any {
  if (!row) return null;
  // libsql returns rows as objects already when using execute
  return row;
}

export function parsePlan(row: any): Plan {
  let features: string[] = [];
  try {
    features = JSON.parse(row.features_json) as string[];
  } catch {
    features = [];
  }
  return { ...row, features } as Plan;
}

export async function getPlans(activeOnly = true): Promise<Plan[]> {
  const db = await getDb();
  const sql = `SELECT * FROM plans ${activeOnly ? 'WHERE active = 1' : ''} ORDER BY sort_order ASC, price_grosze ASC`;
  const result = await db.execute(sql);
  return result.rows.map(parsePlan);
}

export async function getPlan(id: string): Promise<Plan | null> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM plans WHERE id = ?', args: [id] });
  const row = result.rows[0];
  return row ? parsePlan(row) : null;
}

export function parseCategory(row: any): Category {
  let claimOptions: string[] = [];
  let checklist: string[] = [];
  try {
    claimOptions = JSON.parse(row.claim_options_json) as string[];
    checklist = JSON.parse(row.checklist_json) as string[];
  } catch {
    claimOptions = [];
    checklist = [];
  }
  return {
    ...row,
    claimOptions,
    checklist,
    responseDays: row.response_days,
    responseNote: row.response_note,
    responseBasis: row.response_basis,
    responseVerified: row.response_verified,
  } as Category;
}

export async function getCategories(activeOnly = true): Promise<Category[]> {
  const db = await getDb();
  const sql = `SELECT * FROM categories ${activeOnly ? 'WHERE active = 1' : ''} ORDER BY sort_order ASC, id ASC`;
  const result = await db.execute(sql);
  return result.rows.map(parseCategory);
}

export async function getCategory(slug: string): Promise<Category | null> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM categories WHERE slug = ?', args: [slug] });
  const row = result.rows[0];
  return row ? parseCategory(row) : null;
}

export async function getSettings(): Promise<Record<string, string>> {
  const db = await getDb();
  const result = await db.execute('SELECT key, value FROM site_settings');
  const out: Record<string, string> = { ...SETTINGS_SEED };
  for (const r of result.rows) {
    out[(r as any).key] = (r as any).value;
  }
  return out;
}

export async function getSetting(key: string): Promise<string> {
  const settings = await getSettings();
  return settings[key] ?? '';
}

export async function getFaqs(publishedOnly = true) {
  const db = await getDb();
  const sql = `SELECT * FROM faqs ${publishedOnly ? 'WHERE published = 1' : ''} ORDER BY sort_order ASC, id ASC`;
  const result = await db.execute(sql);
  return result.rows as unknown as any[];
}

export async function getTestimonials(approvedOnly = true) {
  const db = await getDb();
  const sql = `SELECT * FROM testimonials ${approvedOnly ? 'WHERE approved = 1' : ''} ORDER BY created_at DESC`;
  const result = await db.execute(sql);
  return result.rows as unknown as any[];
}

export async function getUserById(id: string): Promise<UserRow | null> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [id] });
  return (result.rows[0] as unknown as UserRow | undefined) ?? null;
}

export async function getUserByEmail(email: string): Promise<UserRow | null> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM users WHERE email = ?', args: [email.trim().toLowerCase()] });
  return (result.rows[0] as unknown as UserRow | undefined) ?? null;
}

export async function getCreditSummary(userId: string): Promise<CreditSummary> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT COALESCE(SUM(complaint_credits), 0) AS complaint, COALESCE(SUM(response_credits), 0) AS response,
            COALESCE(SUM(appeal_credits), 0) AS appeal, COALESCE(SUM(ocr_credits), 0) AS ocr,
            COALESCE(MAX(docx_allowed), 0) AS docx, COALESCE(MAX(pdf_allowed), 0) AS pdf
     FROM entitlements WHERE user_id = ?`,
    args: [userId],
  });
  const row = result.rows[0] as unknown as any;
  return {
    complaint: row.complaint,
    response: row.response,
    appeal: row.appeal,
    ocr: row.ocr,
    docx: Boolean(row.docx),
    pdf: Boolean(row.pdf),
  };
}

export async function getDocumentOwned(id: string, userId: string): Promise<DocumentRow | null> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM documents WHERE id = ? AND user_id = ?', args: [id, userId] });
  return (result.rows[0] as unknown as DocumentRow | undefined) ?? null;
}

export async function getDocument(id: string): Promise<DocumentRow | null> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM documents WHERE id = ?', args: [id] });
  return (result.rows[0] as unknown as DocumentRow | undefined) ?? null;
}

export async function logEvent(type: string, meta: Record<string, unknown> = {}, userId?: string | null) {
  try {
    const db = await getDb();
    await db.execute({
      sql: 'INSERT INTO events (user_id, type, meta_json, created_at) VALUES (?, ?, ?, ?)',
      args: [userId ?? null, type, JSON.stringify(meta), nowIso()],
    });
  } catch (error) {
    console.error('Nie udało się zapisać zdarzenia analitycznego:', error);
  }
}

export function getConfigStatus() {
  return {
    ai: Boolean(process.env.OPENAI_API_KEY),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    stripeWebhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    email: Boolean(process.env.RESEND_API_KEY),
    aiModel: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    aiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    appUrl: process.env.APP_URL || 'http://localhost:3000',
    emailFrom: process.env.EMAIL_FROM || '',
  };
}

export async function deleteUserAccount(userId: string): Promise<string | null> {
  const db = await getDb();
  const userResult = await db.execute({ sql: 'SELECT email FROM users WHERE id = ?', args: [userId] });
  const email = (userResult.rows[0] as unknown as any)?.email;
  await db.batch([
    { sql: 'DELETE FROM documents WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM uploads WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM reminders WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM notes WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM response_analyses WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM tickets WHERE user_id = ?', args: [userId] },
    { sql: "UPDATE purchases SET user_id = NULL, customer_email = NULL, stripe_session_id = CASE WHEN status = 'pending' THEN NULL ELSE stripe_session_id END WHERE user_id = ?", args: [userId] },
    { sql: 'UPDATE events SET user_id = NULL WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM users WHERE id = ?', args: [userId] },
  ], 'write');
  return email ?? null;
}

// Export getDb for direct use by other files (they need to await it)
export { getDb as getDbAsync };
