import { currentUserId, fail, ok, setUidCookie, clearUidCookie } from '@/lib/auth';
import { bootstrap, createSpace, joinSpace } from '@/lib/db';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const uid = await currentUserId();
  if (!uid) return ok({ session: null });
  return ok(bootstrap(uid));
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const nickname = String(body.nickname || '').trim();
  if (!nickname) return fail('给自己起个昵称吧', 400);
  const session = createSpace({
    nickname,
    spaceName: body.spaceName,
    avatarColor: body.avatarColor,
  });
  return setUidCookie(ok({ session, ...bootstrap(session.user.id) }), session.user.id);
}

/** 用邀请码加入；会把单人模式数据并入共享空间 */
export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const code = String(body.code || '').trim();
  const nickname = String(body.nickname || '').trim();
  if (!code) return fail('请填写邀请码', 400);
  if (!nickname) return fail('填写昵称后就能加入啦', 400);
  const previous = await currentUserId();
  const session = joinSpace({ code, nickname, avatarColor: body.avatarColor, fromUserId: previous });
  if (!session) return fail('没有找到这个邀请码，检查一下再试一次', 404);
  return setUidCookie(ok({ session, ...bootstrap(session.user.id) }), session.user.id);
}

export async function DELETE() {
  const res = ok({ session: null });
  return clearUidCookie(res);
}
