import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getPlan, logEvent } from '@/lib/db';
import { jsonError } from '@/lib/http';
import { fulfillPurchase, getPurchaseBySession, getStripe, isStripeConfigured } from '@/lib/payments';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby sprawdzić status płatności.', 401);
  const sessionId = new URL(req.url).searchParams.get('session_id') || '';
  if (!sessionId || sessionId.length > 200) return jsonError('Brak identyfikatora sesji płatności.');
  const purchase = await getPurchaseBySession(sessionId);
  if (!purchase || purchase.user_id !== user.id) return jsonError('Nie znaleziono płatności.', 404);

  // Jeżeli webhook jeszcze nie dotarł, potwierdzamy płatność bezpośrednio u operatora (Stripe).
  if (purchase.status === 'pending' && isStripeConfigured()) {
    const stripe = getStripe();
    if (stripe) {
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        const metaPurchaseId = session.metadata?.purchaseId || session.client_reference_id;
        if (session.payment_status === 'paid' && metaPurchaseId === purchase.id) {
          const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null;
          const result = await fulfillPurchase({ purchaseId: purchase.id, stripeSessionId: session.id, paymentIntentId });
          if (result.fulfilled) await logEvent('purchase_paid', { planId: purchase.plan_id, amount: purchase.amount_grosze, purchaseId: purchase.id, via: 'status_sync' }, user.id);
        }
      } catch (error) {
        console.error('Stripe status sync error:', error instanceof Error ? error.message : 'unknown');
      }
    }
  }

  const fresh = await getPurchaseBySession(sessionId);
  const plan = fresh ? await getPlan(fresh.plan_id) : null;
  return NextResponse.json({
    ok: true,
    status: fresh?.status ?? 'pending',
    planId: fresh?.plan_id ?? null,
    planName: plan?.name ?? null,
    amountGrosze: fresh?.amount_grosze ?? 0,
    paidAt: fresh?.paid_at ?? null,
    configured: isStripeConfigured(),
  });
}
