import 'server-only';
import { getDb } from './db';

export function getPlanNameForUser(userId: string): string | null {
  const rows = getDb()
    .prepare(
      `SELECT DISTINCT p.name, p.sort_order FROM entitlements e JOIN plans p ON p.id = e.plan_id
       WHERE e.user_id = ? AND (e.complaint_credits + e.response_credits + e.appeal_credits + e.ocr_credits) > 0
       ORDER BY p.sort_order DESC`,
    )
    .all(userId) as { name: string }[];
  if (rows.length === 0) return null;
  return rows.length === 1 ? rows[0].name : rows.map((r) => r.name).join(' + ');
}
