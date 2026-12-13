import { currentUserId, fail, ok } from '@/lib/auth';
import { deleteRecord, getRecord, getUserSpaceId, updateRecord } from '@/lib/db';
import type { RecordInput } from '@/lib/types';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
type Ctx = { params: { id: string } };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const record = getRecord(Number(params.id), spaceId, uid);
  return record ? ok(record) : fail('找不到这条记录', 404);
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const body = await req.json().catch(() => ({}));
  const input: RecordInput = {
    module: body.module,
    title: body.title,
    content: body.content,
    occurredAt: body.occurredAt,
    time: body.time,
    amount: body.amount,
    status: body.status,
    visibility: body.visibility,
    meta: body.meta,
  };
  if (!input.module) return fail('缺少模块类型', 400);
  const record = updateRecord(Number(params.id), spaceId, uid, input);
  return record ? ok(record) : fail('无法修改这条记录', 404);
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const id = Number(params.id);
  const before = getRecord(id, spaceId, uid);
  if (!before) return fail('找不到这条记录', 404);
  const removed = deleteRecord(id, spaceId);
  return removed ? ok(before) : fail('删除失败，请重试', 500);
}
