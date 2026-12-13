import { currentUserId, fail, ok } from '@/lib/auth';
import { bootstrap } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** 一次性返回会话 + 可见记录 + 打卡项 + 聚合统计 */
export async function GET() {
  const uid = await currentUserId();
  if (!uid) return ok({ session: null });
  const data = bootstrap(uid);
  return data ? ok(data) : fail('空间不存在', 404);
}
