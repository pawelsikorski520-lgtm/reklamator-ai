import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getPlan, getSetting, logEvent, nowIso } from '@/lib/db';
import { isSameOrigin, jsonError, readJson, zodMessage } from '@/lib/http';
import { checkoutSchema } from '@/lib/schemas';
import { getStripe, isStripeConfigured } from '@/lib/payments';
import { clientIp, rateLimit } from '@/lib/http';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby przejść do płatności.', 401, { code: 'LOGIN_REQUIRED' });
  const limit = rateLimit(`checkout:${clientIp(req)}`, 15, 10 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele prób rozpoczęcia płatności. Odczekaj chwilę.', 429);

  const parsed = checkoutSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const plan = await getPlan(parsed.data.planId);
  if (!plan || !plan.active) return jsonError('Wybrany pakiet jest niedostępny.', 404, { code: 'PLAN_UNAVAILABLE' });
  if (plan.price_grosze < 100) return jsonError('Cena pakietu jest nieprawidłowo skonfigurowana. Skontaktuj się z administratorem.', 409);

  if (!isStripeConfigured()) {
    // Przelew tradycyjny: bez Stripe, bez firmy i bez prowizji. Klient dostaje numer konta i tytuł przelewu,
    // a administrator potwierdza wpłatę jednym kliknięciem w panelu.
    const bankAccount = (await getSetting('bank_account')).trim();
    if (!bankAccount) {
      return jsonError(
        'Przelewy nie są jeszcze skonfigurowane. Administrator musi wpisać numer konta do wpłat w panelu: Konfiguracja → Dane do przelewów.',
        503,
        { code: 'TRANSFER_NOT_CONFIGURED' },
      );
    }
    const dbTransfer = await getDb();
    const transferId = randomUUID();
    await dbTransfer.execute({
      sql: `INSERT INTO purchases (id, user_id, plan_id, amount_grosze, currency, status, customer_email, source, note, created_at) VALUES (?, ?, ?, ?, 'pln', 'pending', ?, 'transfer', ?, ?)`,
      args: [transferId, user.id, plan.id, plan.price_grosze, user.email, 'Przelew tradycyjny — oczekuje na wpłatę i potwierdzenie.', nowIso()],
    });
    await logEvent('checkout_started', { planId: plan.id, amount: plan.price_grosze, purchaseId: transferId, transfer: true }, user.id);
    return NextResponse.json({ ok: true, url: `/panel/platnosci/przelew/${transferId}`, purchaseId: transferId, transfer: true });
  }
  const stripe = getStripe();
  if (!stripe) return jsonError('Płatności online nie są skonfigurowane.', 503, { code: 'PAYMENTS_NOT_CONFIGURED' });

  const db = await getDb();
  const purchaseId = randomUUID();
  const now = nowIso();
  await db.execute({
    sql: `INSERT INTO purchases (id, user_id, plan_id, amount_grosze, currency, status, customer_email, source, created_at) VALUES (?, ?, ?, ?, 'pln', 'pending', ?, 'stripe', ?)`,
    args: [purchaseId, user.id, plan.id, plan.price_grosze, user.email, now],
  });

  // Adres powrotu po płatności: bierzemy go z faktycznego żądania (działa też przez proxy/podgląd), a APP_URL tylko jako zapas.
  const fwdHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const fwdProto = req.headers.get('x-forwarded-proto') || 'https';
  const reqOrigin = fwdHost ? `${fwdProto.split(',')[0].trim()}://${fwdHost.split(',')[0].trim()}` : new URL(req.url).origin;
  const appUrl = (reqOrigin || process.env.APP_URL || new URL(req.url).origin).replace(/\/+$/, '');
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      locale: 'pl',
      customer_email: user.email,
      client_reference_id: purchaseId,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'pln',
            unit_amount: plan.price_grosze,
            product_data: {
              name: `Reklamator AI – pakiet ${plan.name}`,
              description: plan.tagline.slice(0, 240),
            },
          },
        },
      ],
      metadata: { purchaseId, userId: user.id, planId: plan.id },
      payment_intent_data: { metadata: { purchaseId, userId: user.id, planId: plan.id } },
      success_url: `${appUrl}/panel/platnosci?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/cennik?anulowano=1`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });
    if (!session.url) throw new Error('Stripe nie zwrócił adresu płatności.');
    await db.execute({ sql: 'UPDATE purchases SET stripe_session_id = ? WHERE id = ?', args: [session.id, purchaseId] });
    await logEvent('checkout_started', { planId: plan.id, amount: plan.price_grosze, purchaseId }, user.id);
    return NextResponse.json({ ok: true, url: session.url, purchaseId });
  } catch (error) {
    console.error('Stripe checkout error:', error instanceof Error ? error.message : 'unknown');
    await db.execute({ sql: "UPDATE purchases SET status = 'failed', note = 'Nie udało się utworzyć sesji Stripe.' WHERE id = ?", args: [purchaseId] });
    return jsonError('Nie udało się rozpocząć płatności. Sprawdź konfigurację Stripe i spróbuj ponownie.', 502, { code: 'CHECKOUT_FAILED' });
  }
}
