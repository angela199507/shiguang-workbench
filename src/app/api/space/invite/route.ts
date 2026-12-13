import { currentUserId, fail, ok } from '@/lib/auth';
import { getDb, getUserSpaceId, regenerateInvite } from '@/lib/db';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

/** 校验邀请码，供邀请链接落地页展示空间名 */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code') || '';
  if (!code) return fail('缺少邀请码', 400);
  const row = getDb()
    .prepare('SELECT name, invite_code FROM spaces WHERE upper(invite_code) = upper(?)')
    .get(code) as any;
  if (!row) return fail('邀请码无效或已过期', 404);
  return ok({ name: row.name, code: row.invite_code });
}

/** 重新生成邀请码（作废旧码） */
export async function POST() {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!spaceId) return fail('请先进入空间', 401);
  return ok({ code: regenerateInvite(spaceId) });
}
