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
} from '../ui';
import { daysBetween, prettyDate, shiftDate, todayStr } from '@/lib/format';
import { pickStats } from '@/lib/view';
import type { RecordItem } from '@/lib/types';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: '30d', label: '近 30 天' },
  { key: 'start', label: '周期开始' },
];

export default function CycleView() {
  const b = useModuleBase('cycle');
  if (b.loading) return <><PageHeader moduleKey="cycle" /><Skeleton rows={4} /></>;
  if (b.error) return <ErrorState message={b.error} retry={b.refresh} />;

  const me = b.boot!.session.user;
  const mine = b.records.filter((r) => r.userId === me.id);
  const latest = mine.slice().sort((a, z) => z.occurredAt.localeCompare(a.occurredAt))[0];
  const stats = pickStats(b.boot, b.view)!.cycle;
  const dayInCycle = latest ? daysBetween(latest.occurredAt, todayStr()) + 1 : null;
  const next = latest ? shiftDate(latest.occurredAt, 28) : null;

  let list = b.records;
  if (b.filter === '30d') list = list.filter((r) => r.occurredAt >= shiftDate(todayStr(), -29));
  if (b.filter === 'start') list = list.filter((r) => Number(r.meta.day || 0) <= 1);

  return (
    <div>
      <PageHeader moduleKey="cycle" onAdd={b.add} />

      <section className="card-big relative mb-4 overflow-hidden border-[#F0D6DC] p-5 sm:p-6"
        style={{ background: 'linear-gradient(135deg,#FFF0F2 0%,#FBE3E9 100%)' }}>
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.14em] text-[#A97F8A]">MY CYCLE · 温柔记录</p>
            <h2 className="title-serif mt-1 text-[20px] font-semibold text-[#7E5A64]">
              {latest ? `现在是周期第 ${dayInCycle} 天` : '还没有开始记录'}
            </h2>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-[#8C6E76]">
              <span>最近一次 · {stats.lastDate ? prettyDate(stats.lastDate) : '—'}</span>
              <span>推算下次 · {next ? prettyDate(next) : '—'}</span>
            </div>
            <p className="mt-4 max-w-[420px] text-[11px] leading-relaxed text-[#9C7C85]">
              这几天不必勉强自己。喝水、早睡、少一点辛苦的事，就已经很好了。
            </p>
          </div>
          <StarIcon action="cycle" size={112} className="drop-shadow-[0_10px_14px_rgba(190,130,150,0.2)]" />
        </div>
      </section>

      <div className="mb-4 rounded-[16px] border border-[#F0DDE1] bg-[#FFF9FA] px-4 py-2.5 text-[11px] leading-relaxed text-[#97757E]">
        ⓘ 周期日期仅按 28 天做生活记录参考，不能替代专业医疗建议。
      </div>

      <section className="card mb-5 p-4 sm:p-5">
        <h2 className="title-serif mb-3 text-[15px] font-semibold">最近记录</h2>
        {mine.length === 0 ? (
          <p className="py-3 text-center text-[12px] text-muted">还没有周期记录。</p>
        ) : (
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {mine.slice().sort((a, z) => z.occurredAt.localeCompare(a.occurredAt)).slice(0, 14).reverse().map((r) => {
              const dot = r.meta.flow === '较多' ? 15 : r.meta.flow === '适中' ? 11 : 7;
              return (
                <div key={r.id} className="flex min-w-[78px] shrink-0 flex-col items-center gap-1.5 rounded-[14px] bg-rice/70 px-2 py-2.5">
                  <span className="text-[11px] text-muted">{prettyDate(r.occurredAt)}</span>
                  <span
                    className="rounded-full bg-[#E8A9B4]"
                    style={{ width: dot, height: dot }}
                    title={String(r.meta.flow || '')}
                  />
                  <span className="text-[10px] text-muted">第 {r.meta.day || 1} 天</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <SearchFilterBar
        search={b.search}
        onSearch={b.setSearch}
        filters={FILTERS}
        active={b.filter}
        onFilter={b.setFilter}
        count={list.length}
        placeholder="搜一搜周期记录…"
      />

      {list.length === 0 ? (
        b.search || b.filter !== 'all' ? (
          <EmptyState action="cycle" title="没有相符的记录" desc="换个时间范围看看。"
            onAction={() => { b.setSearch(''); b.setFilter('all'); }} actionLabel="清除筛选" />
        ) : (
          <EmptyState action="cycle" title="这里还是空白的" desc="记录身体的小信号，是为了更温柔地对待自己。"
            onAction={b.add} actionLabel="记录一次" />
        )
      ) : (
        <div className="space-y-2.5">{list.map((r) => <CycleRow key={r.id} record={r} base={b} />)}</div>
      )}

      <RecordForm open={b.editing.open} onClose={b.close} module="cycle" edit={b.editing.record} />
      <ConfirmDialog open={!!b.deleting} title="删掉这条记录？" busy={b.busy}
        onCancel={() => b.setDeleting(null)} onConfirm={b.confirmDelete} />
    </div>
  );
}

function CycleRow({ record, base }: { record: RecordItem; base: ReturnType<typeof useModuleBase> }) {
  const me = base.boot!.session.user;
  const member = base.boot!.session.members.find((m) => m.id === record.userId);
  const isOther = record.userId !== me.id;
  const dot = record.meta.flow === '较多' ? 14 : record.meta.flow === '适中' ? 10 : 6;

  if (isOther) {
    return (
      <div className="card flex items-center gap-3 border-[#F0DDE1] bg-[#FFF9FA] p-4">
        <StarIcon action="hug" size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-[#8C6E76]">今天她需要被照顾一点</p>
          <p className="mt-0.5 text-[11px] text-muted">
            {prettyDate(record.occurredAt)} · {member?.nickname || 'TA'} 记录了 · 细节仅本人可见
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="card flex items-start gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-tiny">
      <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[#FBE9ED]">
        <span className="rounded-full bg-[#E8A9B4]" style={{ width: dot + 8, height: dot + 8 }} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[14px] font-medium">{record.title}</p>
          <span className="rounded-full bg-[#FBE9ED] px-2 py-0.5 text-[10px] text-[#9C6F7B]">
            第 {record.meta.day || 1} 天 · {String(record.meta.flow || '')}
          </span>
          <span className="rounded-full bg-[#F1EAE8] px-2 py-0.5 text-[10px] text-[#9B7D78]">
            {record.visibility === 'private' ? '仅自己可见' : '两人可见'}
          </span>
        </div>
        <p className="mt-1 text-[12px] text-muted">
          {[record.meta.body, record.meta.sleep && `睡眠：${record.meta.sleep}`, record.meta.pain && `疼痛：${record.meta.pain}`, record.meta.moodShift && `情绪：${record.meta.moodShift}`]
            .filter(Boolean).join(' · ') || record.content || '好好休息。'}
        </p>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
          <span>{prettyDate(record.occurredAt)}</span>
          <OwnerBadge user={member} />
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 sm:flex-row">
        <button onClick={() => base.edit(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-muted hover:bg-rice">编辑</button>
        <button onClick={() => base.setDeleting(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-[#B97E76] hover:bg-[#FFF2EF]">删除</button>
      </div>
    </div>
  );
}
