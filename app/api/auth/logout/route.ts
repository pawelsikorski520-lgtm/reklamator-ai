import { NextResponse } from 'next/server';
import { destroySession } from '@/lib/auth';
import { isSameOrigin, jsonError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  await destroySession();
  return NextResponse.json({ ok: true });
}
