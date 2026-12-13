import { currentUserId, fail, ok } from '@/lib/auth';
import { createRecord, getUserSpaceId, listRecords } from '@/lib/db';
import type { ModuleKey, RecordInput } from '@/lib/types';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

const VALID: ModuleKey[] = ['home', 'todo', 'ledger', 'fitness', 'cycle', 'memo', 'mood', 'checkin'];

export async function GET(req: NextRequest) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const p = req.nextUrl.searchParams;
  const module = p.get('module') as ModuleKey | null;
  const records = listRecords(spaceId, uid, {
    module: module && VALID.includes(module) ? module : undefined,
    search: p.get('q') || undefined,
    status: p.get('status') || undefined,
    from: p.get('from') || undefined,
    to: p.get('to') || undefined,
    userId: Number(p.get('userId')) || undefined,
    visibility: (p.get('visibility') as 'private' | 'shared') || undefined,
    limit: Number(p.get('limit')) || undefined,
    offset: Number(p.get('offset')) || undefined,
    sort: (p.get('sort') as 'asc' | 'desc') || undefined,
  });
  return ok({ records, total: records.length });
}

export async function POST(req: NextRequest) {
  const uid = await currentUserId();
  const spaceId = uid ? getUserSpaceId(uid) : null;
  if (!uid || !spaceId) return fail('请先进入空间', 401);
  const body = await req.json().catch(() => ({}));
  if (!VALID.includes(body.module)) return fail('模块类型不正确', 400);
  if (!body.occurredAt) return fail('请选择日期', 400);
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
  return ok(createRecord(spaceId, uid, input), 201);
}
