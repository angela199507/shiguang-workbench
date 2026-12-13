import { currentUserId, fail, ok } from '@/lib/auth';
import { deleteCheckinItem, getUserSpaceId, updateCheckinItem } from '@/lib/db';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
type Ctx = { params: { id: string } };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const body = await req.json().catch(() => ({}));
  const item = updateCheckinItem(Number(params.id), spaceId, {
    name: body.name ? String(body.name).trim() : undefined,
    iconAction: body.iconAction,
    active: body.active,
  });
  return item ? ok(item) : fail('修改失败', 404);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const done = deleteCheckinItem(Number(params.id), spaceId);
  return done ? ok({ id: Number(params.id) }) : fail('删除失败', 404);
}
