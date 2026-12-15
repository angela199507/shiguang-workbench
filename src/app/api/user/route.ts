import { currentUserId, fail, ok } from '@/lib/auth';
import { renameUser } from '@/lib/db';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest) {
  const uid = await currentUserId();
  if (!uid) return fail('请先进入空间', 401);
  const body = await req.json().catch(() => ({}));
  const nickname = String(body.nickname || '').trim();
  if (!nickname) return fail('昵称不能为空', 400);
  if (nickname.length > 12) return fail('昵称最多 12 个字', 400);
  const user = renameUser(uid, nickname);
  if (!user) return fail('保存失败', 500);
  return ok(user);
}
