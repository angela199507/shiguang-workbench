import { fail, ok, setUidCookie } from '@/lib/auth';
import { bootstrap, getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** 一键体验示例空间 */
export async function POST() {
  const row = getDb()
    .prepare(`SELECT u.id FROM users u JOIN spaces s ON s.id = u.space_id
              WHERE s.invite_code = 'DEMO2026' ORDER BY u.id LIMIT 1`)
    .get() as any;
  if (!row) return fail('示例空间还没有准备好，请先运行 npm run db:init', 500);
  return setUidCookie(ok(bootstrap(row.id)), row.id);
}
