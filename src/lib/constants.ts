import type { ModuleKey } from './types';

export interface ModuleMeta {
  key: ModuleKey;
  name: string;
  en: string;
  action: string;
  desc: string;
  short: string;
  tint: string;
}

export const MODULES: ModuleMeta[] = [
  { key: 'home', name: '首页', en: 'SHIGUANG · HOME', action: 'home', desc: '今天，也慢慢来吧。', short: '回到今天', tint: '#F5C85B' },
  { key: 'todo', name: '待办日程', en: 'SHIGUANG · TODO', action: 'todo', desc: '一件一件来，都会做好的。', short: '把事情记下来', tint: '#F0A9A2' },
  { key: 'ledger', name: '记账', en: 'SHIGUANG · LEDGER', action: 'ledger', desc: '认真记账，是把选择权留给未来的自己。', short: '钱都花在哪儿了', tint: '#5E7359' },
  { key: 'fitness', name: '健身', en: 'SHIGUANG · FITNESS', action: 'fitness', desc: '动一动，身体会记得你的温柔。', short: '今天动一动', tint: '#9B8BB5' },
  { key: 'cycle', name: '经期', en: 'SHIGUANG · CYCLE', action: 'cycle', desc: '好好照顾自己，是件大事。', short: '记录身体信号', tint: '#E8A9B4' },
  { key: 'memo', name: '备忘录', en: 'SHIGUANG · MEMO', action: 'memo', desc: '写下来，就不会忘啦。', short: '写一张小纸条', tint: '#D9B36A' },
  { key: 'mood', name: '心情记录', en: 'SHIGUANG · MOOD', action: 'mood', desc: '情绪没有好坏，允许自己诚实地感受。', short: '此刻的心情', tint: '#E8B36A' },
  { key: 'checkin', name: '每日打卡', en: 'SHIGUANG · CHECKIN', action: 'checkin', desc: '小小的坚持，也会发光。', short: '今天打卡了吗', tint: '#8FB58D' },
];

export const MODULE_MAP = Object.fromEntries(MODULES.map((m) => [m.key, m])) as Record<ModuleKey, ModuleMeta>;

export const PRIORITIES = [
  { key: 'normal', label: '普通', color: '#E7E0D0', ink: '#7C7264' },
  { key: 'important', label: '重要', color: '#FCE8C0', ink: '#9A7327' },
  { key: 'urgent', label: '紧急', color: '#F8D6D2', ink: '#A55B54' },
];

export const CATEGORIES = ['餐饮', '购物', '交通', '居家', '娱乐', '工资', '其他'];

export const MOODS = [
  { key: '超开心', symbol: '🥳', score: 5, tone: 'bright' },
  { key: '开心', symbol: '😊', score: 4, tone: 'bright' },
  { key: '平静', symbol: '😌', score: 3, tone: 'bright' },
  { key: '有点累', symbol: '😮‍💨', score: 2, tone: 'rest' },
  { key: '低落', symbol: '☁️', score: 1, tone: 'rest' },
];

export const FLOWS = ['少量', '适中', '较多'];
export const LEVELS = ['轻松', '适中', '高强度'];

export const AVATAR_COLORS = ['#F5C85B', '#BFE3D2', '#F4C7CC', '#BFD3E0', '#D9CDE8', '#F6C9A8'];

export const STORAGE_KEY = 'shiguang-workbench-v1';
