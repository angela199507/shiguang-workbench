import { currentUserId, fail, ok } from '@/lib/auth';
import { getUserSpaceId, setRecordStatus } from '@/lib/db';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
type Ctx = { params: { id: string } };

/** 待办勾选 / 打卡状态切换 */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const body = await req.json().catch(() => ({}));
  const status = String(body.status || 'done');
  const record = setRecordStatus(Number(params.id), spaceId, status);
  return record ? ok(record) : fail('状态更新失败', 404);
}
