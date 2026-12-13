import { currentUserId, fail, ok } from '@/lib/auth';
import { getReminders, saveReminders } from '@/lib/db';
import type { ReminderConfig } from '@/lib/types';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const uid = await currentUserId();
  if (!uid) return fail('请先进入空间', 401);
  return ok(getReminders(uid));
}

export async function PATCH(req: NextRequest) {
  const uid = await currentUserId();
  if (!uid) return fail('请先进入空间', 401);
  const body = (await req.json().catch(() => ({}))) as Partial<ReminderConfig>;
  const current = getReminders(uid);
  const next: ReminderConfig = {
    stretch: { ...current.stretch, ...(body.stretch || {}) },
    water: { ...current.water, ...(body.water || {}) },
    sleep: { ...current.sleep, ...(body.sleep || {}) },
  };
  // 基础校验
  const hhmm = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  if (next.stretch.times.some((t) => !hhmm(t))) return fail('活动时间格式不正确', 400);
  if (!hhmm(next.water.start) || !hhmm(next.water.end)) return fail('喝水时间段格式不正确', 400);
  if (!hhmm(next.sleep.time)) return fail('睡觉时间格式不正确', 400);
  if (!Number.isFinite(next.water.everyMinutes) || next.water.everyMinutes < 30 || next.water.everyMinutes > 240) {
    return fail('喝水间隔需在 30–240 分钟之间', 400);
  }
  return ok(saveReminders(uid, next));
}
