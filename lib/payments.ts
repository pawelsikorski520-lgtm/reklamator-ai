import 'server-only';
import Stripe from 'stripe';
import { randomUUID } from 'node:crypto';
import { getDb, getPlan, nowIso, type EntitlementRow, type Plan, type PurchaseRow } from './db';

const globalForStripe = globalThis as typeof globalThis & { __reklamatorStripe?: Stripe };

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!globalForStripe.__reklamatorStripe) {
    globalForStripe.__reklamatorStripe = new Stripe(key);
  }
  return globalForStripe.__reklamatorStripe;
}

export async function getPurchaseBySession(sessionId: string): Promise<PurchaseRow | null> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM purchases WHERE stripe_session_id = ?', args: [sessionId] });
  return (result.rows[0] as unknown as PurchaseRow | undefined) ?? null;
}

async function insertEntitlement(userId: string, purchaseId: string, plan: Plan, now: string): Promise<string> {
  const id = randomUUID();
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO entitlements (id, user_id, purchase_id, plan_id, complaint_credits, response_credits, appeal_credits, ocr_credits, docx_allowed, pdf_allowed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [id, userId, purchaseId, plan.id, plan.complaint_credits, plan.response_credits, plan.appeal_credits, plan.ocr_credits, plan.docx_allowed, plan.pdf_allowed, now],
  });
  return id;
}

/** Idempotentnie oznacza zakup jako opłacony i przyznaje uprawnienia z pakietu. */
export async function fulfillPurchase(input: {
  purchaseId: string;
  stripeSessionId?: string | null;
  paymentIntentId?: string | null;
}): Promise<{ fulfilled: boolean; purchase: PurchaseRow | null }> {
  const db = await getDb();
  const purchaseResult = await db.execute({ sql: 'SELECT * FROM purchases WHERE id = ?', args: [input.purchaseId] });
  const purchase = purchaseResult.rows[0] as unknown as PurchaseRow | undefined;
  if (!purchase) return { fulfilled: false, purchase: null };
  if (purchase.status === 'paid' || purchase.status === 'granted') return { fulfilled: false, purchase };
  const plan = await getPlan(purchase.plan_id);
  if (!plan || !purchase.user_id) return { fulfilled: false, purchase };
  const now = nowIso();
  await db.batch([
    { sql: `UPDATE purchases SET status = 'paid', paid_at = ?, stripe_session_id = COALESCE(?, stripe_session_id), stripe_payment_intent_id = COALESCE(?, stripe_payment_intent_id) WHERE id = ?`, args: [now, input.stripeSessionId ?? null, input.paymentIntentId ?? null, purchase.id] },
  ], 'write');
  await insertEntitlement(purchase.user_id, purchase.id, plan, now);
  return { fulfilled: true, purchase: { ...purchase, status: 'paid', paid_at: now } };
}

/** Ręczne nadanie pakietu przez administratora (np. przelew tradycyjny, reklamacja). Nie jest przychodem ze Stripe. */
export async function grantPlanByAdmin(input: { userId: string; planId: string; note: string; adminId: string }): Promise<{ ok: true; purchaseId: string } | { ok: false; error: string }> {
  const db = await getDb();
  const plan = await getPlan(input.planId);
  if (!plan) return { ok: false, error: 'Nie znaleziono pakietu.' };
  if (plan.id === 'free' || plan.price_grosze <= 0) return { ok: false, error: 'Nie można ręcznie nadawać pakietu darmowego.' };
  const userResult = await db.execute({ sql: 'SELECT id FROM users WHERE id = ?', args: [input.userId] });
  const user = userResult.rows[0] as unknown as { id: string } | undefined;
  if (!user) return { ok: false, error: 'Nie znaleziono użytkownika.' };
  const now = nowIso();
  const purchaseId = randomUUID();
  await db.batch([
    { sql: `INSERT INTO purchases (id, user_id, plan_id, amount_grosze, currency, status, source, note, created_at, paid_at) VALUES (?, ?, ?, 0, 'pln', 'granted', 'admin', ?, ?, ?)`, args: [purchaseId, input.userId, plan.id, `Nadanie ręczne przez administratora ${input.adminId}. ${input.note}`.trim(), now, now] },
  ], 'write');
  await insertEntitlement(input.userId, purchaseId, plan, now);
  return { ok: true, purchaseId };
}

export async function getEntitlements(userId: string): Promise<EntitlementRow[]> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM entitlements WHERE user_id = ? ORDER BY created_at DESC', args: [userId] });
  return result.rows as unknown as EntitlementRow[];
}

export async function getPurchaseForUser(id: string): Promise<PurchaseRow | null> {
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT * FROM purchases WHERE id = ?', args: [id] });
  return (result.rows[0] as unknown as PurchaseRow | undefined) ?? null;
}
