import { NextResponse } from 'next/server';
import { forgotSchema } from '@/lib/schemas';
import { clientIp, isSameOrigin, jsonError, rateLimit, readJson, zodMessage } from '@/lib/http';
import { createPasswordReset } from '@/lib/auth';
import { isEmailConfigured, passwordResetEmail, sendEmail } from '@/lib/email';
import { logEvent } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  if (!isEmailConfigured()) {
    return jsonError(
      'Resetowanie hasła e-mailem nie jest jeszcze skonfigurowane. Administrator musi dodać RESEND_API_KEY oraz EMAIL_FROM. Do tego czasu hasło można zmienić po zalogowaniu w panelu.',
      503,
    );
  }
  const limit = rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60 * 1000);
  if (!limit.ok) return jsonError('Zbyt wiele prób. Spróbuj ponownie później.', 429);
  const parsed = forgotSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  const reset = await createPasswordReset(parsed.data.email);
  if (reset) {
    const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const resetUrl = `${appUrl}/reset-hasla?token=${encodeURIComponent(reset.token)}`;
    const mail = passwordResetEmail(resetUrl);
    const sent = await sendEmail({ to: reset.user.email, ...mail });
    if (!sent.ok) console.error('Nie udało się wysłać e-maila resetującego hasło.');
    await logEvent('password_reset_requested', {}, reset.user.id);
  }
  return NextResponse.json({
    ok: true,
    message: 'Jeśli konto z tym adresem istnieje, wysłaliśmy wiadomość z linkiem do ustawienia nowego hasła. Link jest ważny 60 minut.',
  });
}
