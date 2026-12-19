import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getPlan, logEvent, nowIso } from '@/lib/db';
import { isSameOrigin, jsonError, readJson } from '@/lib/http';
import { fulfillPurchase, isStripeConfigured } from '@/lib/payments';
import { z } from 'zod';

export const runtime = 'nodejs';

const schema = z.object({
  purchaseId: z.string().uuid(),
  action: z.enum(['pay', 'cancel']),
});

/**
 * Symulacja płatności kartą w trybie testowym. Działa, dopóki Stripe nie jest skonfigurowany.
 * Prawdziwe pieniądze nie są pobierane, a wpis nie liczy się do przychodów.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się.', 401);
  if (isStripeConfigured()) return jsonError('Płatności testowe są wyłączone — działają prawdziwe płatności Stripe.', 409);

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError('Nieprawidłowe dane płatności.');
  const db = await getDb();
  const purchaseResult = await db.execute({ sql: 'SELECT id, user_id, plan_id, amount_grosze, status, source FROM purchases WHERE id = ?', args: [parsed.data.purchaseId] });
  const purchase = purchaseResult.rows[0] as unknown as
    | { id: string; user_id: string | null; plan_id: string; amount_grosze: number; status: string; source: string }
    | undefined;
  if (!purchase || purchase.user_id !== user.id || purchase.source !== 'test') {
    return jsonError('Nie znaleziono płatności testowej.', 404);
  }
  if (purchase.status !== 'pending') {
    return jsonError('Ta płatność testowa została już zakończona.', 409);
  }

  if (parsed.data.action === 'cancel') {
    await db.execute({ sql: "UPDATE purchases SET status = 'cancelled', note = 'Płatność testowa anulowana.' WHERE id = ?", args: [purchase.id] });
    return NextResponse.json({ ok: true, status: 'cancelled' });
  }

  const result = await fulfillPurchase({ purchaseId: purchase.id });
  if (!result.fulfilled) return jsonError('Nie udało się potwierdzić płatności testowej.', 409);
  await db.execute({ sql: "UPDATE purchases SET note = ? WHERE id = ?", args: ['Płatność testowa (symulacja) — potwierdzona, bez obciążenia. ' + nowIso(), purchase.id] });
  const plan = await getPlan(purchase.plan_id);
  await logEvent('purchase_test_paid', { planId: purchase.plan_id, amount: purchase.amount_grosze, purchaseId: purchase.id }, user.id);
  return NextResponse.json({ ok: true, status: 'paid', planName: plan?.name ?? null });
}
