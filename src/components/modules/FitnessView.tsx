'use client';

import { useModuleBase } from './base';
import RecordForm from '../RecordForm';
import StarIcon from '../StarIcon';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  OwnerBadge,
  PageHeader,
  Progress,
  SearchFilterBar,
  Skeleton,
  ViewSwitch,
} from '../ui';
import { prettyDate, shiftDate, todayStr } from '@/lib/format';
import { pickStats } from '@/lib/view';
import type { RecordItem } from '@/lib/types';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: '7d', label: '近 7 天' },
  { key: '30d', label: '近 30 天' },
  { key: 'mine', label: '我的' },
  { key: 'ta', label: 'TA 的' },
];

export default function FitnessView() {
  const b = useModuleBase('fitness');
  if (b.loading) return <><PageHeader moduleKey="fitness" /><Skeleton rows={5} /></>;
  if (b.error) return <ErrorState message={b.error} retry={b.refresh} />;

  const stats = pickStats(b.boot, b.view)!.fitness;
  const pct = Math.min(100, Math.round((stats.weekMinutes / 150) * 100));
  const today = todayStr();
  const partner = b.boot!.session.members.find((m) => m.id !== b.boot!.session.user.id);

  let list = b.records;
  if (b.filter === '7d') list = list.filter((r) => r.occurredAt >= shiftDate(today, -6));
  if (b.filter === '30d') list = list.filter((r) => r.occurredAt >= shiftDate(today, -29));
  if (b.filter === 'mine') list = list.filter((r) => r.userId === b.boot!.session.user.id);
  if (b.filter === 'ta') list = list.filter((r) => r.userId === partner?.id);

  const maxWeek = Math.max(150, ...stats.weekByUser.map((x) => x.minutes));

  return (
    <div>
      <PageHeader moduleKey="fitness" onAdd={b.add} extra={<ViewSwitch value={b.view} onChange={b.setView} />} />

      <div className="mb-5 grid grid-cols-3 gap-3">
        <MiniStat label="累计分钟" value={stats.totalMinutes} unit="分" action="fitness" />
        <MiniStat label="累计消耗" value={stats.totalKcal} unit="千卡" action="happy" />
        <MiniStat label="训练次数" value={stats.count} unit="次" action="checkin" />
      </div>

      <div className="mb-5 grid gap-4 desk:grid-cols-2">
        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <h2 className="title-serif text-[16px] font-semibold">本周 150 分钟目标</h2>
              <p className="mt-0.5 text-[11px] text-muted">慢慢来，动一动就很好</p>
            </div>
            <p className="title-serif text-[26px] font-bold text-[#8B79A6]">{pct}%</p>
          </div>
          <Progress value={pct} color="#A996C4" height={12} />
          <p className="mt-2 text-[11px] text-muted">
            已经运动 {stats.weekMinutes} 分钟 · 还差 {Math.max(0, 150 - stats.weekMinutes)} 分钟
          </p>
        </section>

        <section className="card p-4 sm:p-5">
          <h2 className="title-serif mb-3 text-[16px] font-semibold">本周双人对比</h2>
          {stats.weekByUser.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted">这周还没有运动记录。</p>
          ) : (
            <div className="space-y-3">
              {stats.weekByUser.map((u) => {
                const member = b.boot!.session.members.find((m) => m.id === u.userId);
                return (
                  <div key={u.userId}>
                    <div className="mb-1 flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: member?.avatarColor }} />
                        {member?.nickname || '我'}
                      </span>
                      <span className="font-medium">{u.minutes} 分钟</span>
                    </div>
                    <Progress value={(u.minutes / maxWeek) * 100} color="#B3A1CC" height={9} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <SearchFilterBar search={b.search} onSearch={b.setSearch} filters={FILTERS}
        active={b.filter} onFilter={b.setFilter} count={list.length} placeholder="搜一搜运动记录…" />

      {list.length === 0 ? (
        b.search || b.filter !== 'all' ? (
          <EmptyState action="fitness" title="没有相符的运动" desc="换个时间范围看看？"
            onAction={() => { b.setSearch(''); b.setFilter('all'); }} actionLabel="清除筛选" />
        ) : (
          <EmptyState action="fitness" title="还没有动起来" desc="穿好鞋，从 10 分钟开始就好。"
            onAction={b.add} actionLabel="记录运动" />
        )
      ) : (
        <div className="space-y-2.5">{list.map((r) => <FitRow key={r.id} record={r} base={b} />)}</div>
      )}

      <RecordForm open={b.editing.open} onClose={b.close} module="fitness" edit={b.editing.record} />
      <ConfirmDialog open={!!b.deleting} title="删掉这次运动？" busy={b.busy}
        onCancel={() => b.setDeleting(null)} onConfirm={b.confirmDelete} />
    </div>
  );
}

function MiniStat({ label, value, unit, action }: { label: string; value: number; unit: string; action: string }) {
  return (
    <div className="card flex items-center gap-2.5 p-3 sm:gap-3 sm:p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[#EFEAF5]">
        <StarIcon action={action} size={28} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-muted">{label}</p>
        <p className="title-serif truncate text-[19px] font-bold leading-none">
          {value}<span className="ml-0.5 text-[10px] font-normal text-muted">{unit}</span>
        </p>
      </div>
    </div>
  );
}

function FitRow({ record, base }: { record: RecordItem; base: ReturnType<typeof useModuleBase> }) {
  const member = base.boot?.session.members.find((m) => m.id === record.userId);
  const levelColor = record.meta.level === '高强度' ? '#E9B8B2' : record.meta.level === '适中' ? '#D9CDE8' : '#CDE4D8';
  return (
    <div className="card flex items-center gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-tiny">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#F1EDF6]">
        <StarIcon action="fitness" size={30} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[14px] font-medium">{record.title}</p>
          <span className="rounded-full px-2 py-0.5 text-[10px]" style={{ background: levelColor }}>
            {String(record.meta.level || '适中')}
          </span>
        </div>
        <p className="mt-1 truncate text-[12px] text-muted">{record.content || String(record.meta.feeling || '')}</p>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
          <span>{prettyDate(record.occurredAt)}</span>
          <OwnerBadge user={member} />
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className="title-serif text-[17px] font-bold">{record.amount}<span className="text-[10px] font-normal text-muted"> 分</span></p>
        <p className="text-[10px] text-muted">{Number(record.meta.kcal || 0)} 千卡</p>
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 sm:flex-row">
        <button onClick={() => base.edit(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-muted hover:bg-rice">编辑</button>
        <button onClick={() => base.setDeleting(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-[#B97E76] hover:bg-[#FFF2EF]">删除</button>
      </div>
    </div>
  );
}
