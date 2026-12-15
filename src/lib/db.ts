import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import type {
  CheckinItem,
  Meta,
  ModuleKey,
  RecordItem,
  ReminderConfig,
  Session,
  Stats,
  User,
  Visibility,
} from './types';
import { daysBetween, monthKey, todayStr, weekStart } from './format';

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  const file = path.resolve(process.cwd(), process.env.DATABASE_PATH || './data/shiguang.db');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(process.cwd(), 'src/lib/schema.sql'), 'utf8'));
  _db = db;
  return db;
}

const parseMeta = (raw: string): Meta => {
  try {
    return JSON.parse(raw || '{}');
  } catch {
    return {};
  }
};

export function mapRecord(r: any): RecordItem {
  return {
    id: r.id,
    spaceId: r.space_id,
    userId: r.user_id,
    module: r.module as ModuleKey,
    title: r.title,
    content: r.content,
    occurredAt: r.occurred_at,
    time: r.time,
    amount: r.amount,
    status: r.status,
    visibility: r.visibility as Visibility,
    meta: parseMeta(r.meta),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function mapUser(r: any): User {
  return { id: r.id, spaceId: r.space_id, nickname: r.nickname, avatarColor: r.avatar_color };
}

export function mapItem(r: any): CheckinItem {
  return {
    id: r.id,
    spaceId: r.space_id,
    userId: r.user_id,
    name: r.name,
    iconAction: r.icon_action,
    active: !!r.active,
    createdAt: r.created_at,
  };
}

export function makeInviteCode(): string {
  const bytes = crypto.randomBytes(6);
  return bytes.toString('hex').toUpperCase().slice(0, 8);
}

export function getSession(userId: number): Session | null {
  const db = getDb();
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  if (!u) return null;
  const s = db.prepare('SELECT * FROM spaces WHERE id = ?').get(u.space_id) as any;
  if (!s) return null;
  const members = (db.prepare('SELECT * FROM users WHERE space_id = ? ORDER BY id').all(u.space_id) as any[]).map(mapUser);
  return {
    user: mapUser(u),
    space: { id: s.id, name: s.name, inviteCode: s.invite_code },
    members,
  };
}

export function getUser(userId: number): User | null {
  const row = getDb().prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  return row ? mapUser(row) : null;
}

export interface CreateSpaceInput {
  nickname: string;
  spaceName?: string;
  avatarColor?: string;
}

export function createSpace(input: CreateSpaceInput): Session {
  const db = getDb();
  const now = new Date().toISOString();
  const code = makeInviteCode();
  const tx = db.transaction(() => {
    const spaceId = Number(
      db.prepare('INSERT INTO spaces (name, invite_code, created_at) VALUES (?, ?, ?)').run(
        input.spaceName?.trim() || '我们的拾光',
        code,
        now
      ).lastInsertRowid
    );
    const uid = Number(
      db.prepare('INSERT INTO users (space_id, nickname, avatar_color, created_at) VALUES (?, ?, ?, ?)').run(
        spaceId,
        input.nickname.trim() || '我',
        input.avatarColor || '#F5C85B',
        now
      ).lastInsertRowid
    );
    return uid;
  });
  return getSession(tx())!;
}

export interface JoinSpaceInput {
  code: string;
  nickname: string;
  avatarColor?: string;
  fromUserId?: number | null;
}

export function joinSpace(input: JoinSpaceInput): Session | null {
  const db = getDb();
  const space = db.prepare('SELECT * FROM spaces WHERE upper(invite_code) = upper(?)').get(input.code.trim()) as any;
  if (!space) return null;
  const now = new Date().toISOString();
  const tx = db.transaction(() => {
    const uid = Number(
      db.prepare('INSERT INTO users (space_id, nickname, avatar_color, created_at) VALUES (?, ?, ?, ?)').run(
        space.id,
        input.nickname.trim() || '另一个我',
        input.avatarColor || '#BFE3D2',
        now
      ).lastInsertRowid
    );
    // 单人模式数据自动并入共享空间
    if (input.fromUserId && input.fromUserId !== uid) {
      const old = db.prepare('SELECT * FROM users WHERE id = ?').get(input.fromUserId) as any;
      if (old && old.space_id !== space.id) {
        db.prepare('UPDATE records SET space_id = ?, user_id = ? WHERE user_id = ?').run(space.id, uid, old.id);
        db.prepare('UPDATE checkin_items SET space_id = ?, user_id = ? WHERE user_id = ?').run(space.id, uid, old.id);
      }
    }
    return uid;
  });
  return getSession(tx());
}

export function renameUser(userId: number, nickname: string): User | null {
  const name = nickname.trim();
  if (!name) return null;
  getDb().prepare('UPDATE users SET nickname = ? WHERE id = ?').run(name, userId);
  return getUser(userId) ?? null;
}

export function regenerateInvite(spaceId: number): string {
  const code = makeInviteCode();
  getDb().prepare('UPDATE spaces SET invite_code = ? WHERE id = ?').run(code, spaceId);
  return code;
}

export function getUserSpaceId(userId: number): number | null {
  const u = getUser(userId);
  return u?.spaceId ?? null;
}

export interface ListFilters {
  module?: ModuleKey;
  search?: string;
  status?: string;
  from?: string;
  to?: string;
  userId?: number;
  visibility?: Visibility;
  limit?: number;
  offset?: number;
  sort?: 'asc' | 'desc';
}

export function listRecords(
  spaceId: number,
  viewerId: number,
  f: ListFilters = {}
): RecordItem[] {
  const where: string[] = ['space_id = ?', "(visibility = 'shared' OR user_id = ?)"];
  const args: any[] = [spaceId, viewerId];
  if (f.module) { where.push('module = ?'); args.push(f.module); }
  if (f.status) { where.push('status = ?'); args.push(f.status); }
  if (f.from) { where.push('occurred_at >= ?'); args.push(f.from); }
  if (f.to) { where.push('occurred_at <= ?'); args.push(f.to); }
  if (f.userId) { where.push('user_id = ?'); args.push(f.userId); }
  if (f.visibility) { where.push('visibility = ?'); args.push(f.visibility); }
  if (f.search) {
    where.push('(title LIKE ? OR content LIKE ?)');
    const q = `%${f.search}%`;
    args.push(q, q);
  }
  const dir = f.sort === 'asc' ? 'ASC' : 'DESC';
  let sql = `SELECT * FROM records WHERE ${where.join(' AND ')} ORDER BY occurred_at ${dir}, id ${dir}`;
  if (f.limit) { sql += ' LIMIT ? OFFSET ?'; args.push(f.limit, f.offset ?? 0); }
  return (getDb().prepare(sql).all(...args) as any[]).map(mapRecord);
}

export function getRecord(id: number, spaceId: number, viewerId: number): RecordItem | null {
  const r = getDb()
    .prepare(`SELECT * FROM records WHERE id = ? AND space_id = ? AND (visibility = 'shared' OR user_id = ?)`)
    .get(id, spaceId, viewerId) as any;
  return r ? mapRecord(r) : null;
}

export interface RecordInput {
  module: ModuleKey;
  title?: string;
  content?: string;
  occurredAt: string;
  time?: string | null;
  amount?: number;
  status?: string;
  visibility?: Visibility;
  meta?: Meta;
}

function normalize(input: RecordInput) {
  return {
    title: String(input.title ?? '').slice(0, 120),
    content: String(input.content ?? '').slice(0, 4000),
    occurred_at: input.occurredAt || todayStr(),
    time: input.time || null,
    amount: Math.round(Number(input.amount) || 0), // 金额/数值一律整数
    status: input.status || 'active',
    visibility: input.visibility === 'private' ? 'private' : 'shared',
    meta: JSON.stringify(input.meta ?? {}),
  };
}

export function createRecord(spaceId: number, userId: number, input: RecordInput): RecordItem {
  const v = normalize(input);
  const now = new Date().toISOString();
  const id = Number(
    getDb()
      .prepare(`INSERT INTO records
        (space_id,user_id,module,title,content,occurred_at,time,amount,status,visibility,meta,created_at,updated_at)
        VALUES (@space_id,@user_id,@module,@title,@content,@occurred_at,@time,@amount,@status,@visibility,@meta,@created_at,@updated_at)`)
      .run({ ...v, module: input.module, space_id: spaceId, user_id: userId, created_at: now, updated_at: now }).lastInsertRowid
  );
  return getRecord(id, spaceId, userId)!;
}

export function updateRecord(
  id: number,
  spaceId: number,
  userId: number,
  input: RecordInput
): RecordItem | null {
  const existing = getDb().prepare('SELECT * FROM records WHERE id = ? AND space_id = ?').get(id, spaceId) as any;
  if (!existing) return null;
  // 仅作者或共同空间成员可编辑；私人记录仅作者可编辑
  if (existing.visibility === 'private' && existing.user_id !== userId) return null;
  const v = normalize(input);
  getDb()
    .prepare(`UPDATE records SET module=@module,title=@title,content=@content,occurred_at=@occurred_at,
      time=@time,amount=@amount,status=@status,visibility=@visibility,meta=@meta,updated_at=@updated_at
      WHERE id=@id AND space_id=@space_id`)
    .run({ ...v, module: input.module, id, space_id: spaceId, updated_at: new Date().toISOString() });
  return getRecord(id, spaceId, userId);
}

export function setRecordStatus(
  id: number,
  spaceId: number,
  status: string
): RecordItem | null {
  const db = getDb();
  const r = db.prepare('SELECT * FROM records WHERE id = ? AND space_id = ?').get(id, spaceId) as any;
  if (!r) return null;
  db.prepare('UPDATE records SET status = ?, updated_at = ? WHERE id = ?').run(
    status,
    new Date().toISOString(),
    id
  );
  return mapRecord(db.prepare('SELECT * FROM records WHERE id = ?').get(id));
}

export function deleteRecord(id: number, spaceId: number): boolean {
  return getDb().prepare('DELETE FROM records WHERE id = ? AND space_id = ?').run(id, spaceId).changes > 0;
}

export function listCheckinItems(spaceId: number): CheckinItem[] {
  return (getDb()
    .prepare('SELECT * FROM checkin_items WHERE space_id = ? ORDER BY id')
    .all(spaceId) as any[]).map(mapItem);
}

export function createCheckinItem(
  spaceId: number,
  userId: number,
  name: string,
  iconAction: string
): CheckinItem {
  const id = Number(
    getDb()
      .prepare('INSERT INTO checkin_items (space_id,user_id,name,icon_action,active,created_at) VALUES (?,?,?,?,1,?)')
      .run(spaceId, userId, name.slice(0, 60), iconAction || 'checkin', new Date().toISOString()).lastInsertRowid
  );
  return mapItem(getDb().prepare('SELECT * FROM checkin_items WHERE id = ?').get(id));
}

export function updateCheckinItem(
  id: number,
  spaceId: number,
  patch: { name?: string; iconAction?: string; active?: boolean }
): CheckinItem | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM checkin_items WHERE id = ? AND space_id = ?').get(id, spaceId) as any;
  if (!row) return null;
  db.prepare('UPDATE checkin_items SET name=?, icon_action=?, active=? WHERE id=?').run(
    patch.name ?? row.name,
    patch.iconAction ?? row.icon_action,
    patch.active === undefined ? row.active : patch.active ? 1 : 0,
    id
  );
  return mapItem(db.prepare('SELECT * FROM checkin_items WHERE id = ?').get(id));
}

export function deleteCheckinItem(id: number, spaceId: number): boolean {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM records WHERE module = ? AND space_id = ? AND json_extract(meta, \'$.itemId\') = ?').run(
      'checkin', spaceId, id
    );
    return db.prepare('DELETE FROM checkin_items WHERE id = ? AND space_id = ?').run(id, spaceId).changes > 0;
  });
  return tx();
}

export const DEFAULT_REMINDERS: ReminderConfig = {
  stretch: {
    enabled: true,
    title: '站起来活动一下，伸个懒腰吧 ☀️',
    times: ['10:30', '16:00'],
    workdaysOnly: true,
  },
  water: {
    enabled: true,
    title: '喝口水吧，别忘记照顾自己 💧',
    start: '09:00',
    end: '18:00',
    everyMinutes: 60,
    workdaysOnly: true,
  },
  sleep: {
    enabled: true,
    title: '该准备睡觉啦，今天也辛苦了 🌙',
    time: '22:00',
  },
};

export function getReminders(userId: number): ReminderConfig {
  const row = getDb()
    .prepare('SELECT config FROM reminder_settings WHERE user_id = ?')
    .get(userId) as any;
  if (!row) return structuredClone(DEFAULT_REMINDERS);
  try {
    const saved = JSON.parse(row.config);
    return {
      stretch: { ...DEFAULT_REMINDERS.stretch, ...(saved.stretch || {}) },
      water: { ...DEFAULT_REMINDERS.water, ...(saved.water || {}) },
      sleep: { ...DEFAULT_REMINDERS.sleep, ...(saved.sleep || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_REMINDERS);
  }
}

export function saveReminders(userId: number, config: ReminderConfig): ReminderConfig {
  getDb()
    .prepare(`INSERT INTO reminder_settings (user_id, config, updated_at) VALUES (?, ?, ?)
              ON CONFLICT(user_id) DO UPDATE SET config = excluded.config, updated_at = excluded.updated_at`)
    .run(userId, JSON.stringify(config), new Date().toISOString());
  return config;
}

export function addHug(spaceId: number, fromUserId: number, toUserId: number): void {
  getDb()
    .prepare('INSERT INTO hugs (space_id,from_user_id,to_user_id,created_at) VALUES (?,?,?,?)')
    .run(spaceId, fromUserId, toUserId, new Date().toISOString());
}

export function hugCount(spaceId: number): number {
  return (getDb().prepare('SELECT COUNT(*) AS n FROM hugs WHERE space_id = ?').get(spaceId) as any).n;
}

/** 由已做可见性过滤的记录计算全部统计 */
export function computeStats(records: RecordItem[], items: CheckinItem[]): Stats {
  const today = todayStr();
  const wk = weekStart(today);
  const month = monthKey(today);
  const sum = (arr: RecordItem[]) => arr.reduce((a, r) => a + r.amount, 0);

  const todos = records.filter((r) => r.module === 'todo');
  const openTodos = todos.filter((r) => r.status !== 'done').length;
  const doneTodos = todos.length - openTodos;

  const ledger = records.filter((r) => r.module === 'ledger');
  const income = sum(ledger.filter((r) => r.meta.kind === 'income'));
  const expense = sum(ledger.filter((r) => r.meta.kind === 'expense'));
  const catMap = new Map<string, number>();
  ledger.filter((r) => r.meta.kind === 'expense').forEach((r) => {
    const c = String(r.meta.category || '其他');
    catMap.set(c, (catMap.get(c) || 0) + r.amount);
  });
  const userMap = new Map<number, number>();
  ledger.filter((r) => r.meta.kind === 'expense').forEach((r) => {
    userMap.set(r.userId, (userMap.get(r.userId) || 0) + r.amount);
  });

  const fit = records.filter((r) => r.module === 'fitness');
  const weekFit = fit.filter((r) => r.occurredAt >= wk);
  const fitByUser = new Map<number, number>();
  weekFit.forEach((r) => fitByUser.set(r.userId, (fitByUser.get(r.userId) || 0) + r.amount));

  const cycles = records.filter((r) => r.module === 'cycle').sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const lastCycle = cycles[0];
  const nextDate = lastCycle
    ? new Date(new Date(`${lastCycle.occurredAt}T12:00:00`).getTime() + 28 * 86400000).toISOString().slice(0, 10)
    : null;

  const moods = records.filter((r) => r.module === 'mood').sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const recentMoods = moods.slice(0, 7).reverse();

  const activeItems = items.filter((i) => i.active);
  const todayChecks = records.filter(
    (r) => r.module === 'checkin' && r.occurredAt === today && r.status === 'done'
  );
  const uniqChecks = new Set(todayChecks.map((r) => `${r.userId}:${r.meta.itemId}`));
  const todayRate = activeItems.length ? Math.round((uniqChecks.size / activeItems.length) * 100) : 0;

  // 连续天数：从今天（或昨天）往前，每天至少完成一项
  let streak = 0;
  const checkedDays = new Set(records.filter((r) => r.module === 'checkin' && r.status === 'done').map((r) => r.occurredAt));
  let cursor = checkedDays.has(today) ? today : new Date(new Date(`${today}T12:00:00`).getTime() - 86400000).toISOString().slice(0, 10);
  while (checkedDays.has(cursor)) {
    streak++;
    cursor = new Date(new Date(`${cursor}T12:00:00`).getTime() - 86400000).toISOString().slice(0, 10);
  }

  const checkByUser = new Map<number, number>();
  const weekCheckRecords = records.filter((r) => r.module === 'checkin' && r.occurredAt >= wk && r.status === 'done');
  const daysInWeek = Math.max(1, Math.min(7, daysBetween(wk, today) + 1));
  weekCheckRecords.forEach((r) => checkByUser.set(r.userId, (checkByUser.get(r.userId) || 0) + 1));
  const userRates = [...new Set(records.map((r) => r.userId))].map((uid) => ({
    userId: uid,
    rate: Math.min(100, Math.round(((checkByUser.get(uid) || 0) / Math.max(1, activeItems.length * daysInWeek)) * 100)),
  }));

  return {
    overview: {
      openTodos,
      todayTodos: todos.filter((r) => r.occurredAt === today && r.status !== 'done').length,
      weekMinutes: sum(weekFit),
      lastMood: moods[0]?.title || '还没记录',
    },
    todo: { open: openTodos, done: doneTodos, rate: todos.length ? Math.round((doneTodos / todos.length) * 100) : 0 },
    ledger: {
      balance: income - expense,
      income,
      expense,
      categoryTop: [...catMap.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount).slice(0, 5),
      byUser: [...userMap.entries()].map(([userId, amount]) => ({ userId, amount })),
    },
    fitness: {
      totalMinutes: sum(fit),
      totalKcal: fit.reduce((a, r) => a + Number(r.meta.kcal || 0), 0),
      count: fit.length,
      weekMinutes: sum(weekFit),
      weekByUser: [...fitByUser.entries()].map(([userId, minutes]) => ({ userId, minutes })).sort((a, b) => b.minutes - a.minutes),
    },
    cycle: {
      lastDate: lastCycle?.occurredAt || null,
      dayInCycle: lastCycle ? daysBetween(lastCycle.occurredAt, today) + 1 : null,
      nextDate,
    },
    mood: {
      scores: recentMoods.map((r) => Number(r.meta.score || 3)),
      needCare: !!moods[0] && Number(moods[0].meta.score || 3) <= 2,
    },
    checkin: {
      todayRate,
      streak,
      weekByUser: userRates,
    },
  };
}

export function bootstrap(userId: number) {
  const session = getSession(userId);
  if (!session) return null;
  const records = listRecords(session.space.id, userId);
  const items = listCheckinItems(session.space.id);
  const statsByUser: Record<number, Stats> = {};
  for (const member of session.members) {
    statsByUser[member.id] = computeStats(
      records.filter((r) => r.userId === member.id),
      items
    );
  }
  return {
    session,
    records,
    checkinItems: items,
    stats: computeStats(records, items),
    statsByUser,
    reminders: getReminders(userId),
    hugCount: hugCount(session.space.id),
  };
}

export { monthKey, todayStr };
