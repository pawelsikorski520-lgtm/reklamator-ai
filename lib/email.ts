import 'server-only';

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(input: { to: string; subject: string; html: string; text?: string }): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { ok: false, error: 'EMAIL_NOT_CONFIGURED' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error('Resend error:', res.status, body.slice(0, 300));
      return { ok: false, error: 'EMAIL_SEND_FAILED' };
    }
    return { ok: true };
  } catch (error) {
    console.error('Resend fetch error:', error);
    return { ok: false, error: 'EMAIL_SEND_FAILED' };
  }
}

export function passwordResetEmail(resetUrl: string): { subject: string; html: string; text: string } {
  const subject = 'Reset hasła — Reklamator AI';
  const text = `Otrzymaliśmy prośbę o reset hasła do Twojego konta Reklamator AI.\n\nKliknij w link, aby ustawić nowe hasło (ważny 60 minut):\n${resetUrl}\n\nJeśli to nie Ty, zignoruj tę wiadomość.`;
  const html = `<div style="font-family:Arial,sans-serif;background:#f6f7f4;padding:32px;color:#0b1b2e">
  <div style="max-width:560px;margin:auto;background:#ffffff;border-radius:16px;padding:32px;border:1px solid #e6e9e4">
    <h1 style="font-size:22px;margin:0 0 16px">REKLAMATOR <span style="color:#0f9f6e">AI</span></h1>
    <p>Otrzymaliśmy prośbę o reset hasła do Twojego konta.</p>
    <p><a href="${resetUrl}" style="display:inline-block;background:#0f9f6e;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700">Ustaw nowe hasło</a></p>
    <p style="font-size:13px;color:#5b6776">Link jest ważny 60 minut i można go użyć tylko raz. Jeśli to nie Ty, zignoruj tę wiadomość — Twoje hasło pozostanie bez zmian.</p>
  </div>
</div>`;
  return { subject, html, text };
}
