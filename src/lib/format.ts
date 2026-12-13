/** 金额以「分」存储，用整数运算格式化，避免浮点误差 */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const v = Math.abs(Math.round(cents));
  const yuan = Math.floor(v / 100);
  const rest = v % 100;
  return `${sign}¥${yuan.toLocaleString('zh-CN')}.${String(rest).padStart(2, '0')}`;
}

export function todayStr(): string {
  const d = new Date();
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

export function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 86400000);
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function weekday(date: string): string {
  return WEEK[new Date(`${date}T12:00:00`).getDay()];
}

export function prettyDate(date: string): string {
  if (!date) return '';
  const t = todayStr();
  if (date === t) return '今天';
  if (date === shiftDate(t, -1)) return '昨天';
  if (date === shiftDate(t, 1)) return '明天';
  const [, m, d] = date.split('-');
  return `${Number(m)}月${Number(d)}日`;
}

export function fullDate(date: string): string {
  if (!date) return '';
  const [y, m, d] = date.split('-');
  return `${y}年${Number(m)}月${Number(d)}日 ${weekday(date)}`;
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

export function weekStart(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
