import { currentUserId, fail, ok } from '@/lib/auth';
import { createCheckinItem, getUserSpaceId, listCheckinItems } from '@/lib/db';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  return ok(listCheckinItems(spaceId));
}

export async function POST(req: NextRequest) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  if (!name) return fail('给打卡项起个名字吧', 400);
  return ok(createCheckinItem(spaceId, uid, name, body.iconAction || 'checkin'), 201);
}
