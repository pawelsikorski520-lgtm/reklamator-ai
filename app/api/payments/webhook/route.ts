import type Stripe from 'stripe';
import { NextResponse } from 'next/server';
import { getDb, logEvent } from '@/lib/db';
import { fulfillPurchase, getStripe } from '@/lib/payments';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !webhookSecret) {
    return NextResponse.json({ ok: false, error: 'Płatności Stripe nie są skonfigurowane.' }, { status: 503 });
  }
  const signature = req.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ ok: false, error: 'Brak nagłówka stripe-signature.' }, { status: 400 });

  const rawBody = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    console.error('Nieprawidłowy podpis webhooka Stripe:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ ok: false, error: 'Nieprawidłowy podpis webhooka.' }, { status: 400 });
  }

  try {
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const session = event.data.object as Stripe.Checkout.Session;
      const purchaseId = session.metadata?.purchaseId || session.client_reference_id;
      if (purchaseId && session.payment_status === 'paid') {
        const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null;
        const result = await fulfillPurchase({ purchaseId, stripeSessionId: session.id, paymentIntentId });
        if (result.fulfilled && result.purchase) {
          await logEvent('purchase_paid', {
            planId: result.purchase.plan_id,
            amount: result.purchase.amount_grosze,
            purchaseId: result.purchase.id,
            via: 'webhook',
          }, result.purchase.user_id);
        }
      }
    } else if (event.type === 'checkout.session.async_payment_failed' || event.type === 'checkout.session.expired') {
      const session = event.data.object as Stripe.Checkout.Session;
      const purchaseId = session.metadata?.purchaseId || session.client_reference_id;
      if (purchaseId) {
        const db = await getDb();
        await db.execute({ sql: "UPDATE purchases SET status = CASE WHEN status = 'pending' THEN ? ELSE status END, note = ? WHERE id = ?", args: [event.type === 'checkout.session.expired' ? 'cancelled' : 'failed', event.type, purchaseId] });
      }
    }
    return NextResponse.json({ ok: true, received: true });
  } catch (error) {
    console.error('Błąd obsługi webhooka Stripe:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ ok: false, error: 'Błąd obsługi zdarzenia.' }, { status: 500 });
  }
}
