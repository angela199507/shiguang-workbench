import { currentUserId, fail, ok } from '@/lib/auth';
import { bootstrap } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** 统计聚合（首页概览 / 分类占比 / 连续天数等） */
export async function GET() {
  const uid = await currentUserId();
  if (!uid) return fail('请先进入空间', 401);
  const data = bootstrap(uid);
  return data ? ok(data.stats) : fail('空间不存在', 404);
}
