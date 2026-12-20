import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { isSameOrigin, jsonError } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby zobaczyć plik.', 401);
  const { id } = await ctx.params;
  const db = await getDb();
  const result = await db.execute({ sql: 'SELECT data_enc, mime_type, original_name FROM uploads WHERE id = ? AND user_id = ?', args: [id, user.id] });
  const row = result.rows[0] as unknown as { data_enc: string; mime_type: string; original_name: string } | undefined;
  if (!row) return jsonError('Nie znaleziono pliku.', 404);
  const match = /^data:([^;]+);base64,(.+)$/.exec(row.data_enc || '');
  if (!match) return jsonError('Nie udało się odczytać pliku.', 404);
  const buffer = Buffer.from(match[2], 'base64');
  const mime = match[1] || row.mime_type || 'application/octet-stream';
  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': mime,
      'Content-Length': String(buffer.length),
      'Content-Disposition': `inline; filename="${encodeURIComponent(row.original_name || 'zdjecie')}"`,
      'Cache-Control': 'private, max-age=3600',
    },
  });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return jsonError('Nieprawidłowe źródło żądania.', 403);
  const user = await getCurrentUser();
  if (!user) return jsonError('Zaloguj się, aby usunąć plik.', 401);
  const { id } = await ctx.params;
  const db = await getDb();
  const result = await db.execute({ sql: 'DELETE FROM uploads WHERE id = ? AND user_id = ?', args: [id, user.id] });
  if (result.rowsAffected === 0) return jsonError('Nie znaleziono pliku.', 404);
  return NextResponse.json({ ok: true, message: 'Plik został trwale usunięty.' });
}
