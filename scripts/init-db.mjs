/**
 * 拾光工作台 · 数据库初始化 / 迁移脚本（幂等）
 * 运行：npm run db:init
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DB_PATH = path.resolve(ROOT, process.env.DATABASE_PATH || './data/shiguang.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schema = fs.readFileSync(path.join(ROOT, 'src/lib/schema.sql'), 'utf8');
db.exec(schema);

const count = db.prepare('SELECT COUNT(*) AS n FROM spaces').get().n;
if (count > 0) {
  console.log(`✓ 数据库已就绪：${DB_PATH}（已有 ${count} 个空间，跳过种子数据）`);
  db.close();
  process.exit(0);
}

const now = new Date().toISOString();
const day = (offset = 0) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const addSpace = db.prepare(
  'INSERT INTO spaces (name, invite_code, created_at) VALUES (?, ?, ?)'
);
const addUser = db.prepare(
  'INSERT INTO users (space_id, nickname, avatar_color, created_at) VALUES (?, ?, ?, ?)'
);
const addRecord = db.prepare(`
  INSERT INTO records
    (space_id, user_id, module, title, content, occurred_at, time, amount, status, visibility, meta, created_at, updated_at)
  VALUES
    (@space_id, @user_id, @module, @title, @content, @occurred_at, @time, @amount, @status, @visibility, @meta, @created_at, @updated_at)
`);
const addItem = db.prepare(
  'INSERT INTO checkin_items (space_id, user_id, name, icon_action, active, created_at) VALUES (?, ?, ?, ?, 1, ?)'
);

db.transaction(() => {
  const spaceId = Number(addSpace.run('我们的拾光', 'DEMO2026', now).lastInsertRowid);
  const me = Number(addUser.run(spaceId, '小满', '#F5C85B', now).lastInsertRowid);
  const ta = Number(addUser.run(spaceId, '阿澈', '#BFE3D2', now).lastInsertRowid);

  const rec = (o) =>
    addRecord.run({
      space_id: spaceId,
      user_id: o.user ?? me,
      module: o.module,
      title: o.title ?? '',
      content: o.content ?? '',
      occurred_at: o.date ?? day(0),
      time: o.time ?? null,
      amount: o.amount ?? 0,
      status: o.status ?? 'active',
      visibility: o.visibility ?? 'shared',
      meta: JSON.stringify(o.meta ?? {}),
      created_at: now,
      updated_at: now,
    });

  // 待办 / 日程
  rec({ module: 'todo', title: '把阳台的绿植浇一浇', date: day(0), time: '09:30', meta: { type: 'todo', priority: 'normal' }, status: 'active' });
  rec({ module: 'todo', title: '和阿澈去挑一盏落地灯', date: day(0), time: '19:00', content: '顺便绕去那家面包店', meta: { type: 'schedule', priority: 'important', place: '宜家 / 面包店' }, status: 'active' });
  rec({ module: 'todo', title: '交房租', date: day(1), meta: { type: 'todo', priority: 'urgent' }, status: 'active' });
  rec({ module: 'todo', title: '给妈妈打个电话', date: day(-1), meta: { type: 'todo', priority: 'normal' }, status: 'done' });
  rec({ module: 'todo', title: '整理书桌', date: day(-2), meta: { type: 'todo', priority: 'normal' }, status: 'done' });
  rec({ module: 'todo', title: '周末看一场电影', date: day(4), time: '20:00', meta: { type: 'schedule', priority: 'normal', place: '电影院' }, status: 'active', user: ta });

  // 记账（单位：分）
  rec({ module: 'ledger', title: '八月工资', date: day(-6), amount: 1800000, meta: { kind: 'income', category: '工资' }, user: me });
  rec({ module: 'ledger', title: '楼下小馆的晚餐', date: day(0), amount: 6800, meta: { kind: 'expense', category: '餐饮' } });
  rec({ module: 'ledger', title: '地铁通勤', date: day(-1), amount: 600, meta: { kind: 'expense', category: '交通' }, user: ta });
  rec({ module: 'ledger', title: '给家里添的香薰', date: day(-2), amount: 12900, meta: { kind: 'expense', category: '居家' } });
  rec({ module: 'ledger', title: '周末电影票', date: day(-3), amount: 9600, meta: { kind: 'expense', category: '娱乐' }, user: ta });
  rec({ module: 'ledger', title: '菜市场', content: '做了番茄牛腩，很成功', date: day(-4), amount: 8750, meta: { kind: 'expense', category: '餐饮' } });

  // 健身（amount = 分钟，meta.kcal = 千卡）
  rec({ module: 'fitness', title: '夜跑', date: day(0), amount: 35, meta: { kcal: 280, level: '适中', feeling: '风很舒服' } });
  rec({ module: 'fitness', title: '瑜伽拉伸', date: day(-2), amount: 25, meta: { kcal: 90, level: '轻松', feeling: '肩膀松开了' }, user: ta });
  rec({ module: 'fitness', title: '力量训练', date: day(-4), amount: 50, meta: { kcal: 340, level: '高强度', feeling: '有点爽' } });
  rec({ module: 'fitness', title: '快走', date: day(-6), amount: 40, meta: { kcal: 180, level: '轻松', feeling: '边走边聊天' }, user: ta });

  // 经期（默认仅自己可见）
  rec({ module: 'cycle', title: '经期记录', date: day(-12), visibility: 'private', meta: { day: 1, flow: '适中', body: '有点疲惫', sleep: '睡得不太好', pain: '轻微', mood: '想安静待着' } });
  rec({ module: 'cycle', title: '经期记录', date: day(-11), visibility: 'private', meta: { day: 2, flow: '较多', body: '腹部发紧', sleep: '一般', pain: '明显', mood: '有点烦躁' } });

  // 备忘录
  rec({ module: 'memo', title: '想买的小东西', content: '一盏暖光落地灯\n厚一点的棉拖鞋\n可以写字的空白本子', date: day(0) });
  rec({ module: 'memo', title: '周末计划', content: '先把家里收拾干净，然后慢慢出门。', date: day(-1), user: ta });
  rec({ module: 'memo', title: '好吃的番茄牛腩', content: '番茄多一点，先炒出沙再炖。炖久一点真的会不一样。', date: day(-3) });
  rec({ module: 'memo', title: '留给以后', content: '记住今天天气很好，风从窗边进来。', date: day(-5), user: ta });

  // 心情
  rec({ module: 'mood', title: '超开心', date: day(0), meta: { mood: '超开心', score: 5, event: '下班路上看到了很好看的晚霞', note: '想把这一刻收起来' } });
  rec({ module: 'mood', title: '平静', date: day(-1), meta: { mood: '平静', score: 3, event: '在家煮了面，看了半集剧', note: '这样也很好' }, user: ta });
  rec({ module: 'mood', title: '有点累', date: day(-2), meta: { mood: '有点累', score: 2, event: '开了一整天的会', note: '早点睡吧' } });
  rec({ module: 'mood', title: '开心', date: day(-3), meta: { mood: '开心', score: 4, event: '收到了朋友寄来的明信片', note: '' }, user: ta });
  rec({ module: 'mood', title: '低落', date: day(-4), meta: { mood: '低落', score: 1, event: '一点小事没做好', note: '允许自己不完美' } });
  rec({ module: 'mood', title: '开心', date: day(-5), meta: { mood: '开心', score: 4, event: '一起做了晚饭', note: '' } });
  rec({ module: 'mood', title: '平静', date: day(-6), meta: { mood: '平静', score: 3, event: '整理房间', note: '' }, user: ta });

  // 打卡项目
  const items = [
    ['喝够 8 杯水', 'checkin'],
    ['早睡（23:30 前）', 'moon'],
    ['读书 30 分钟', 'memo'],
    ['运动一下', 'fitness'],
    ['和 TA 说晚安', 'mood'],
  ];
  for (const [name, icon] of items) addItem.run(spaceId, me, name, icon, now);

  // 打卡记录（近 12 天，每天 1-3 项）
  const itemIds = [1, 2, 3, 4, 5];
  for (let i = 11; i >= 0; i--) {
    const picks = itemIds.filter((_, idx) => (idx + i) % 3 !== 0).slice(0, (i % 3) + 1);
    for (const item of picks) {
      rec({ module: 'checkin', title: '', date: day(-i), status: 'done', meta: { itemId: item }, user: (i + item) % 2 ? me : ta });
    }
  }
})();

console.log(`✓ 数据库初始化完成：${DB_PATH}`);
console.log('  示例空间邀请码：DEMO2026（引导页可一键体验）');
db.close();
