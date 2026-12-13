import { currentUserId, fail, ok } from '@/lib/auth';
import { addHug, bootstrap, getUserSpaceId, hugCount } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** 送一个抱抱 */
export async function POST() {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const data = bootstrap(uid);
  const partner = data?.session.members.find((m) => m.id !== uid);
  addHug(spaceId, uid, partner?.id || uid);
  return ok({ count: hugCount(spaceId) }, 201);
}
