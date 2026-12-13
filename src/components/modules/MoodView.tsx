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
  SearchFilterBar,
  Skeleton,
  ViewSwitch,
} from '../ui';
import { MOODS } from '@/lib/constants';
import { prettyDate } from '@/lib/format';
import { pickStats } from '@/lib/view';
import type { RecordItem } from '@/lib/types';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'bright', label: '明亮' },
  { key: 'rest', label: '需要休息' },
  { key: 'mine', label: '我的' },
  { key: 'ta', label: 'TA 的' },
];

export default function MoodView() {
  const b = useModuleBase('mood');
  if (b.loading) return <><PageHeader moduleKey="mood" /><Skeleton rows={5} /></>;
  if (b.error) return <ErrorState message={b.error} retry={b.refresh} />;

  const partner = b.boot!.session.members.find((m) => m.id !== b.boot!.session.user.id);
  const scored = (r: RecordItem) => MOODS.find((m) => m.key === r.title)?.score ?? Number(r.meta.score || 3);

  let list = b.records;
  if (b.filter === 'bright') list = list.filter((r) => scored(r) >= 3);
  if (b.filter === 'rest') list = list.filter((r) => scored(r) <= 2);
  if (b.filter === 'mine') list = list.filter((r) => r.userId === b.boot!.session.user.id);
  if (b.filter === 'ta') list = list.filter((r) => r.userId === partner?.id);

  const sorted = b.records.slice().sort((a, z) => z.occurredAt.localeCompare(a.occurredAt));
  const last = sorted[0];
  const viewStats = pickStats(b.boot, b.view)!;
  const scores = viewStats.mood.scores;
  const needCare = viewStats.mood.needCare;

  return (
    <div>
      <PageHeader moduleKey="mood" onAdd={b.add} extra={<ViewSwitch value={b.view} onChange={b.setView} />} />

      <div className="grid gap-4 desk:grid-cols-[minmax(300px,0.9fr)_minmax(0,1.1fr)]">
        <section className="card-big relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[#FFF3C9] blur-2xl" />
          <div className="relative flex flex-col items-center text-center">
            <StarIcon action="happy" size={124} className="drop-shadow-[0_12px_16px_rgba(200,155,60,0.22)]" />
            <p className="mt-1 text-[11px] tracking-[0.14em] text-muted">最近一次心情</p>
            <h2 className="title-serif mt-1 text-[25px] font-bold">
              {last ? `${MOODS.find((m) => m.key === last.title)?.symbol || ''} ${last.title}` : '还没有记录'}
            </h2>
            <p className="mt-3 max-w-[300px] text-[12px] leading-relaxed text-muted">
              情绪没有好坏，允许自己诚实地感受。
            </p>
            <button className="btn-primary mt-4" onClick={b.add}>＋ 记录此刻心情</button>
          </div>

          <div className="relative mt-6 border-t border-line/80 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="title-serif text-[14px] font-semibold">最近 7 次心情趋势</h3>
              <span className="text-[10px] text-muted">越亮越高</span>
            </div>
            {scores.length === 0 ? (
              <p className="py-5 text-center text-[12px] text-muted">记录几次，就能看到心情的小山丘。</p>
            ) : (
              <div className="flex h-24 items-end justify-between gap-2">
                {scores.map((s, i) => {
                  const mood = MOODS.find((m) => m.score === s) || MOODS[2];
                  return (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[13px] leading-none">{mood.symbol}</span>
                      <div
                        className="w-full rounded-t-[8px] transition-all duration-500"
                        style={{
                          height: `${Math.max(10, s * 18)}px`,
                          background: s >= 4 ? '#F5C85B' : s === 3 ? '#FBE3A6' : '#D9CDE8',
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {needCare && (
            <div className="relative mt-5 flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#F0D9D2] bg-[#FFF6F2] px-3.5 py-3">
              <div className="flex items-center gap-2">
                <StarIcon action="hug" size={28} />
                <p className="text-[12px] text-[#9A6B62]">有人需要被照顾一点</p>
              </div>
              <button onClick={b.sendHug} className="btn-ghost !py-1.5 text-[12px]">送一个抱抱</button>
            </div>
          )}
          {b.boot!.hugCount > 0 && (
            <p className="relative mt-3 text-center text-[11px] text-muted">
              已经送出 {b.boot!.hugCount} 次抱抱 · 温柔会累积
            </p>
          )}
        </section>

        <section>
          <SearchFilterBar search={b.search} onSearch={b.setSearch} filters={FILTERS}
            active={b.filter} onFilter={b.setFilter} count={list.length} placeholder="搜一搜当时的心情…" />

          {list.length === 0 ? (
            b.search || b.filter !== 'all' ? (
              <EmptyState action="mood" title="没有相符的心情" desc="换个筛选看看。"
                onAction={() => { b.setSearch(''); b.setFilter('all'); }} actionLabel="清除筛选" />
            ) : (
              <EmptyState action="mood" title="这里还很安静" desc="从记录此刻开始。"
                onAction={b.add} actionLabel="记录心情" />
            )
          ) : (
            <div className="space-y-2.5">{list.map((r) => <MoodRow key={r.id} record={r} base={b} />)}</div>
          )}
        </section>
      </div>

      <RecordForm open={b.editing.open} onClose={b.close} module="mood" edit={b.editing.record} />
      <ConfirmDialog open={!!b.deleting} title="删掉这条心情？" busy={b.busy}
        onCancel={() => b.setDeleting(null)} onConfirm={b.confirmDelete} />
    </div>
  );
}

function MoodRow({ record, base }: { record: RecordItem; base: ReturnType<typeof useModuleBase> }) {
  const mood = MOODS.find((m) => m.key === record.title) || MOODS[2];
  const member = base.boot?.session.members.find((m) => m.id === record.userId);
  return (
    <div className="card flex items-start gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-tiny">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#FFF6DC] text-[22px]">
        {mood.symbol}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[14px] font-medium">{mood.key}</p>
          <span className="rounded-full bg-rice px-2 py-0.5 text-[10px] text-muted">{prettyDate(record.occurredAt)}</span>
          <OwnerBadge user={member} />
        </div>
        {record.content && <p className="mt-1 text-[12px] leading-relaxed text-[#6A5F52]">{record.content}</p>}
        {record.meta.note && <p className="mt-1 text-[11px] italic text-muted">想对自己说：{String(record.meta.note)}</p>}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 sm:flex-row">
        <button onClick={() => base.edit(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-muted hover:bg-rice">改</button>
        <button onClick={() => base.setDeleting(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-[#B97E76] hover:bg-[#FFF2EF]">删</button>
      </div>
    </div>
  );
}
