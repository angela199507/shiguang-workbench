'use client';

import { useState } from 'react';
import StarIcon from '../StarIcon';
import { useData } from '../DataProvider';
import { OwnerBadge, SectionTitle, ViewSwitch } from '../ui';
import { MODULES, MODULE_MAP } from '@/lib/constants';
import { fullDate, greeting, prettyDate, todayStr } from '@/lib/format';
import type { ModuleKey, RecordItem, User } from '@/lib/types';
import { pickStats } from '@/lib/view';

function StatCard({
  action,
  label,
  value,
  unit,
  tint,
  onClick,
}: {
  action: string;
  label: string;
  value: string | number;
  unit?: string;
  tint: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="card hover-lift flex items-center gap-3 p-3.5 text-left sm:p-4"
    >
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px]"
        style={{ background: `${tint}22` }}
      >
        <StarIcon action={action} size={32} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-muted">{label}</p>
        <p className="title-serif mt-0.5 truncate text-[21px] font-bold leading-none text-ink">
          {value}
          {unit && <span className="ml-0.5 text-[11px] font-normal text-muted">{unit}</span>}
        </p>
      </div>
    </button>
  );
}

export default function HomeView() {
  const { boot, view, setView, setModule, requestAdd, toggleStatus } = useData();
  if (!boot) return null;
  const { user, members } = boot.session;
  const today = todayStr();
  const partner = members.find((m) => m.id !== user.id);
  const todos = boot.records.filter((r) => r.module === 'todo' && r.occurredAt === today);
  const openTodos = todos.filter((r) => r.status !== 'done').slice(0, 4);
  const schedules = boot.records
    .filter((r) => r.module === 'todo' && r.meta.type === 'schedule' && r.occurredAt >= today)
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
    .slice(0, 3);
  const stats = pickStats(boot, view)!;

  const partnerToday = boot.records
    .filter((r) => r.userId === partner?.id && r.occurredAt === today && ['mood', 'memo', 'checkin'].includes(r.module))
    .slice(0, 4);

  const lastMood = boot.records
    .filter((r) => r.module === 'mood')
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0];

  return (
    <div className="space-y-5">
      {/* 鹅黄渐变大卡 */}
      <section className="relative overflow-hidden rounded-big border border-[#F0DCA6] bg-gradient-to-br from-[#FFF6D5] via-[#FFF1B9] to-[#FBE2A0] p-6 shadow-soft sm:p-8">
        <div className="pointer-events-none absolute -right-8 -top-10 h-48 w-48 rounded-full bg-white/35 blur-2xl" />
        <div className="relative flex flex-col items-center gap-4 text-center desk:block">
          <div className="desk:max-w-[62%]">
            <p className="text-[12px] font-medium tracking-[0.12em] text-[#9A7A32]">
              {fullDate(todayStr())} · {greeting()}
            </p>
            <h1 className="title-serif mt-2 text-[26px] font-bold leading-snug text-[#5A4520] sm:text-[34px]">
              愿今天也有小小欢喜。
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#8B7139]">
              不必匆忙，按照自己的节奏，
              <br className="hidden sm:block" />
              把生活一点点收好。
            </p>
            <button
              onClick={() => {
                setModule('todo');
                requestAdd();
              }}
              className="mt-5 rounded-[13px] bg-[#F5C85B] px-5 py-2.5 text-[13px] font-semibold text-[#4A3A1B] shadow-[0_8px_18px_rgba(180,140,50,0.2)] transition-all hover:-translate-y-0.5 hover:bg-[#EFBB45]"
            >
              ＋ 记下第一件事
            </button>
          </div>
          <div className="relative shrink-0 desk:absolute desk:bottom-1 desk:right-8">
            <span className="absolute left-1/2 top-2 h-32 w-32 -translate-x-1/2 rounded-full bg-white/40 blur-xl" />
            <StarIcon
              action="happy"
              size={168}
              className="relative drop-shadow-[0_16px_18px_rgba(170,125,40,0.22)] sm:h-[196px] sm:w-[196px]"
            />
            <span className="absolute right-0 top-2 text-[22px] text-[#E7B84E]">✦</span>
            <span className="absolute bottom-6 left-0 text-[15px] text-[#E7B84E]">✧</span>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] text-muted">
          收好今天 · {prettyDate(todayStr())}
        </p>
        <ViewSwitch value={view} onChange={setView} />
      </div>

      <div className="grid grid-cols-2 gap-3 desk:grid-cols-4">
        <StatCard action="todo" label="未完成待办" value={stats.overview.openTodos} unit="件" tint="#F0A9A2" onClick={() => setModule('todo')} />
        <StatCard action="checkin" label="今日安排" value={stats.overview.todayTodos} unit="件" tint="#8FB58D" onClick={() => setModule('todo')} />
        <StatCard action="fitness" label="本周运动分钟" value={stats.overview.weekMinutes} unit="分钟" tint="#9B8BB5" onClick={() => setModule('fitness')} />
        <StatCard action="mood" label="最近一次心情" value={stats.overview.lastMood} tint="#E8B36A" onClick={() => setModule('mood')} />
      </div>

      <div className="mt-6 grid gap-5 desk:grid-cols-2">
        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <SectionTitle title="今天要做的事" en="TODAY" />
            <button onClick={goTodo} className="text-[12px] font-medium text-[#9A7828] hover:underline">
              ＋ 添加今日待办
            </button>
          </div>
          {openTodos.length === 0 ? (
            <div className="flex items-center gap-3 rounded-[16px] bg-rice/70 px-4 py-5">
              <StarIcon action="checkin" size={40} />
              <div>
                <p className="text-[13px] font-medium">今天都做完啦</p>
                <p className="text-[11px] text-muted">或者，给自己添一件小事？</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {openTodos.map((r) => (
                <TodoRow
                  key={r.id}
                  record={r}
                  user={members.find((m) => m.id === r.userId)}
                  onToggle={toggleStatus}
                />
              ))}
            </div>
          )}
        </section>

        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <SectionTitle title="今日安排" en="MOMENTS" />
            <button onClick={goTodo} className="text-[12px] font-medium text-[#9A7828] hover:underline">
              ＋ 安排一个时刻
            </button>
          </div>
          {schedules.length === 0 ? (
            <div className="flex items-center gap-3 rounded-[16px] bg-rice/70 px-4 py-5">
              <StarIcon action="brand" size={40} />
              <p className="text-[12px] text-muted">还没有安排，留一点空白也很好。</p>
            </div>
          ) : (
            <ol className="relative space-y-3 border-l border-line pl-5">
              {schedules.map((r) => (
                <li key={r.id} className="relative">
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-goose" />
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-semibold text-[#9A7828]">{r.time || '待定'}</span>
                    <span className="truncate text-[13px]">{r.title}</span>
                  </div>
                  {r.meta.place && <p className="pl-1 text-[11px] text-muted">在 {String(r.meta.place)}</p>}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="mt-2">
        <SectionTitle title="我们的小日常" en="EIGHT LITTLE CORNERS" />
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-4 desk:grid-cols-8">
          {MODULES.slice(1).map((m) => (
            <button
              key={m.key}
              onClick={() => setModule(m.key as ModuleKey)}
              className="card hover-lift flex flex-col items-center gap-1 px-1.5 py-3 text-center"
            >
              <StarIcon action={m.action} size={38} />
              <span className="text-[12px] font-medium">{m.name}</span>
              <span className="hidden text-[10px] text-muted sm:block">{m.short}</span>
            </button>
          ))}
          <button
            onClick={() => setModule('home')}
            className="card hover-lift flex flex-col items-center gap-1 px-1.5 py-3 text-center"
          >
            <StarIcon action="home" size={38} />
            <span className="text-[12px] font-medium">回到今天</span>
            <span className="hidden text-[10px] text-muted sm:block">歇一歇</span>
          </button>
        </div>
      </section>

      <section className="card-big overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/80 bg-[#FFF9E8] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <StarIcon action="hug" size={30} />
            <h2 className="title-serif text-[16px] font-semibold">今天 TA 记了什么</h2>
          </div>
          <span className="text-[11px] text-muted">悄悄看一下，不用回复也可以</span>
        </div>
        <div className="p-4 sm:p-5">
          {partnerToday.length === 0 ? (
            <div className="flex items-center gap-3 rounded-[16px] bg-rice/60 px-4 py-5">
              <StarIcon action="brand" size={42} />
              <div>
                <p className="text-[13px]">{partner?.nickname || 'TA'} 今天还没有新记录</p>
                <p className="text-[11px] text-muted">等 TA 有空了，这里会慢慢热闹起来。</p>
              </div>
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {partnerToday.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setModule((r.module === 'checkin' ? 'checkin' : r.module) as ModuleKey)}
                  className="flex items-start gap-3 rounded-[16px] border border-line bg-[#FFFEF9] p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-tiny"
                >
                  <StarIcon action={MODULE_MAP[r.module].action} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-[#9A7828]">{MODULE_MAP[r.module].name}</span>
                      <OwnerBadge user={partner} />
                    </div>
                    <p className="mt-0.5 truncate text-[13px]">{r.title || r.content || '完成了一次打卡'}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {stats.mood.needCare && (
            <CareStrip />
          )}
        </div>
      </section>

      {lastMood && (
        <p className="pb-2 text-center text-[11px] text-muted">
          最近的心情：{lastMood.title} · {prettyDate(lastMood.occurredAt)}
        </p>
      )}
    </div>
  );

  function goTodo() {
    setModule('todo');
    requestAdd();
  }
}

function TodoRow({
  record,
  user,
  onToggle,
}: {
  record: RecordItem;
  user?: User;
  onToggle: (id: number, done: boolean) => Promise<boolean>;
}) {
  const [pop, setPop] = useState(false);
  const done = record.status === 'done';
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-line bg-[#FFFEF9] px-3 py-2.5">
      <button
        onClick={() => {
          setPop(true);
          setTimeout(() => setPop(false), 380);
          onToggle(record.id, !done);
        }}
        aria-label={done ? '取消完成' : '标记完成'}
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border-2 text-[13px] transition-all ${
          done ? 'border-[#8FB58D] bg-[#8FB58D] text-white' : 'border-[#DCCFBA] bg-white hover:border-goose'
        } ${pop ? 'animate-pop' : ''}`}
      >
        {done ? '✓' : ''}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[13px] ${done ? 'text-muted line-through opacity-70' : ''}`}>
          {record.title}
        </p>
        {record.time && <p className="text-[11px] text-muted">{record.time}</p>}
      </div>
      <OwnerBadge user={user} />
    </div>
  );
}

function CareStrip() {
  const { sendHug, boot } = useData();
  const partner = boot?.session.members.find((m) => m.id !== boot.session.user.id);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#F0D9D2] bg-[#FFF6F2] px-4 py-3">
      <div className="flex items-center gap-2">
        <StarIcon action="hug" size={30} />
        <p className="text-[12px] text-[#9A6B62]">
          {partner?.nickname || 'TA'} 最近有点累，要不要送一个抱抱？
        </p>
      </div>
      <button onClick={sendHug} className="btn-ghost !py-1.5 text-[12px]">
        送一个抱抱
      </button>
    </div>
  );
}
