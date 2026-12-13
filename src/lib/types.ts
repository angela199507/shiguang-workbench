export type ModuleKey =
  | 'home'
  | 'todo'
  | 'ledger'
  | 'fitness'
  | 'cycle'
  | 'memo'
  | 'mood'
  | 'checkin';

export type Visibility = 'private' | 'shared';

export type MetaValue = string | number | boolean | null;
export type Meta = Record<string, MetaValue>;

export interface User {
  id: number;
  spaceId: number;
  nickname: string;
  avatarColor: string;
}

export interface Space {
  id: number;
  name: string;
  inviteCode: string;
}

export interface Session {
  user: User;
  space: Space;
  members: User[];
}

export interface RecordItem {
  id: number;
  spaceId: number;
  userId: number;
  module: ModuleKey;
  title: string;
  content: string;
  occurredAt: string;
  time: string | null;
  amount: number;
  status: string;
  visibility: Visibility;
  meta: Meta;
  createdAt: string;
  updatedAt: string;
}

export interface CheckinItem {
  id: number;
  spaceId: number;
  userId: number;
  name: string;
  iconAction: string;
  active: boolean;
  createdAt: string;
}

export interface Stats {
  overview: {
    openTodos: number;
    todayTodos: number;
    weekMinutes: number;
    lastMood: string;
  };
  todo: { open: number; done: number; rate: number };
  ledger: {
    balance: number;
    income: number;
    expense: number;
    categoryTop: { category: string; amount: number }[];
    byUser: { userId: number; amount: number }[];
  };
  fitness: {
    totalMinutes: number;
    totalKcal: number;
    count: number;
    weekMinutes: number;
    weekByUser: { userId: number; minutes: number }[];
  };
  cycle: { lastDate: string | null; dayInCycle: number | null; nextDate: string | null };
  mood: { scores: number[]; needCare: boolean };
  checkin: {
    todayRate: number;
    streak: number;
    weekByUser: { userId: number; rate: number }[];
  };
}

export interface Bootstrap {
  session: Session;
  records: RecordItem[];
  checkinItems: CheckinItem[];
  stats: Stats;
  statsByUser: Record<number, Stats>;
  reminders: ReminderConfig;
  hugCount: number;
}

export interface RecordInputLike {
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

export type RecordInput = RecordInputLike;

export interface ReminderConfig {
  stretch: { enabled: boolean; title: string; times: string[]; workdaysOnly: boolean };
  water: {
    enabled: boolean;
    title: string;
    start: string;
    end: string;
    everyMinutes: number;
    workdaysOnly: boolean;
  };
  sleep: { enabled: boolean; title: string; time: string };
}

export interface ToastMsg {
  id: number;
  text: string;
  tone: 'ok' | 'warn' | 'err';
}
