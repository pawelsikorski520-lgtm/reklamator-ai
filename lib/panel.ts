import 'server-only';
import { getDb } from './db';

export async function getPlanNameForUser(userId: string): Promise<string | null> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT DISTINCT p.name, p.sort_order FROM entitlements e JOIN plans p ON p.id = e.plan_id
       WHERE e.user_id = ? AND (e.complaint_credits + e.response_credits + e.appeal_credits + e.ocr_credits) > 0
       ORDER BY p.sort_order DESC`,
    args: [userId],
  });
  const rows = result.rows as unknown as { name: string }[];
  if (rows.length === 0) return null;
  return rows.length === 1 ? rows[0].name : rows.map((r) => r.name).join(' + ');
}
