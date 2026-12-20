import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getSettings } from '@/lib/db';
import { jsonError } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby zobaczyć numer.', 401, { code: 'LOGIN_REQUIRED' });
  const s = await getSettings();
  const phone = s.blik_phone.trim();
  if (!phone) return jsonError('Numer BLIK nie jest ustawiony.', 404);
  return NextResponse.json({ ok: true, phone }, { headers: { 'Cache-Control': 'no-store' } });
}
