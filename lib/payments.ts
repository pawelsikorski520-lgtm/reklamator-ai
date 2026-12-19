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

export function getPurchaseBySession(sessionId: string): PurchaseRow | null {
  return (getDb().prepare('SELECT * FROM purchases WHERE stripe_session_id = ?').get(sessionId) as PurchaseRow | undefined) ?? null;
}

function insertEntitlement(userId: string, purchaseId: string, plan: Plan, now: string): string {
  const id = randomUUID();
  getDb()
    .prepare(
      `INSERT INTO entitlements (id, user_id, purchase_id, plan_id, complaint_credits, response_credits, appeal_credits, ocr_credits, docx_allowed, pdf_allowed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      userId,
      purchaseId,
      plan.id,
      plan.complaint_credits,
      plan.response_credits,
      plan.appeal_credits,
      plan.ocr_credits,
      plan.docx_allowed,
      plan.pdf_allowed,
      now,
    );
  return id;
}

/** Idempotentnie oznacza zakup jako opłacony i przyznaje uprawnienia z pakietu. */
export function fulfillPurchase(input: {
  purchaseId: string;
  stripeSessionId?: string | null;
  paymentIntentId?: string | null;
}): { fulfilled: boolean; purchase: PurchaseRow | null } {
  const db = getDb();
  const tx = db.transaction(() => {
    const purchase = db.prepare('SELECT * FROM purchases WHERE id = ?').get(input.purchaseId) as PurchaseRow | undefined;
    if (!purchase) return { fulfilled: false, purchase: null };
    if (purchase.status === 'paid' || purchase.status === 'granted') return { fulfilled: false, purchase };
    const plan = getPlan(purchase.plan_id);
    if (!plan || !purchase.user_id) return { fulfilled: false, purchase };
    const now = nowIso();
    db.prepare(
      `UPDATE purchases SET status = 'paid', paid_at = ?, stripe_session_id = COALESCE(?, stripe_session_id), stripe_payment_intent_id = COALESCE(?, stripe_payment_intent_id) WHERE id = ?`,
    ).run(now, input.stripeSessionId ?? null, input.paymentIntentId ?? null, purchase.id);
    insertEntitlement(purchase.user_id, purchase.id, plan, now);
    return { fulfilled: true, purchase: { ...purchase, status: 'paid', paid_at: now } };
  });
  return tx();
}

/** Ręczne nadanie pakietu przez administratora (np. przelew tradycyjny, reklamacja). Nie jest przychodem ze Stripe. */
export function grantPlanByAdmin(input: { userId: string; planId: string; note: string; adminId: string }): { ok: true; purchaseId: string } | { ok: false; error: string } {
  const db = getDb();
  const plan = getPlan(input.planId);
  if (!plan) return { ok: false, error: 'Nie znaleziono pakietu.' };
  if (plan.id === 'free' || plan.price_grosze <= 0) return { ok: false, error: 'Nie można ręcznie nadawać pakietu darmowego.' };
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(input.userId) as { id: string } | undefined;
  if (!user) return { ok: false, error: 'Nie znaleziono użytkownika.' };
  const now = nowIso();
  const purchaseId = randomUUID();
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO purchases (id, user_id, plan_id, amount_grosze, currency, status, source, note, created_at, paid_at)
       VALUES (?, ?, ?, 0, 'pln', 'granted', 'admin', ?, ?, ?)`,
    ).run(purchaseId, input.userId, plan.id, `Nadanie ręczne przez administratora ${input.adminId}. ${input.note}`.trim(), now, now);
    insertEntitlement(input.userId, purchaseId, plan, now);
  });
  tx();
  return { ok: true, purchaseId };
}

export function getEntitlements(userId: string): EntitlementRow[] {
  return getDb().prepare('SELECT * FROM entitlements WHERE user_id = ? ORDER BY created_at DESC').all(userId) as EntitlementRow[];
}

export function getPurchaseForUser(id: string): PurchaseRow | null {
  return (getDb().prepare('SELECT * FROM purchases WHERE id = ?').get(id) as PurchaseRow | undefined) ?? null;
}
