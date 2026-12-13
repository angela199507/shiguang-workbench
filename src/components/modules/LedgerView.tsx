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
import { formatMoney, monthKey, prettyDate, todayStr } from '@/lib/format';
import { pickStats } from '@/lib/view';
import type { RecordItem } from '@/lib/types';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'expense', label: '支出' },
  { key: 'income', label: '收入' },
  { key: 'month', label: '本月' },
  { key: 'shared', label: '两人共用' },
];

export default function LedgerView() {
  const b = useModuleBase('ledger');
  if (b.loading) return <><PageHeader moduleKey="ledger" /><Skeleton rows={5} /></>;
  if (b.error) return <ErrorState message={b.error} retry={b.refresh} />;

  const stats = pickStats(b.boot, b.view)!.ledger;
  const shown = stats;

  let list = b.records;
  if (b.filter === 'expense') list = list.filter((r) => r.meta.kind === 'expense');
  if (b.filter === 'income') list = list.filter((r) => r.meta.kind === 'income');
  if (b.filter === 'month') list = list.filter((r) => monthKey(r.occurredAt) === monthKey(todayStr()));
  if (b.filter === 'shared') list = list.filter((r) => r.visibility === 'shared');

  const maxCat = shown.categoryTop[0]?.amount || 1;
  const byUser = shown.byUser.slice().sort((x, y) => y.amount - x.amount);

  return (
    <div>
      <PageHeader moduleKey="ledger" onAdd={b.add} extra={<ViewSwitch value={b.view} onChange={b.setView} />} />

      <section className="card-big relative mb-5 overflow-hidden border-[#4C614D] p-5 text-[#F7FBF4] sm:p-6"
        style={{ background: 'linear-gradient(135deg,#5E7359 0%,#415243 100%)' }}>
        <div className="relative z-10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] tracking-[0.14em] text-[#D8E6D4]">
                {b.view === 'me' ? '我的账本' : '我们的账本'} · 结余
              </p>
              <p className="title-serif mt-1 text-[31px] font-bold leading-none sm:text-[38px]">
                {formatMoney(stats.balance)}
              </p>
            </div>
            <StarIcon action="ledger" size={72} className="drop-shadow-[0_8px_12px_rgba(0,0,0,0.18)]" />
          </div>
          <div className="mt-5 flex gap-6 text-[12px]">
            <div>
              <p className="text-[#CFDFCB]">总收入</p>
              <p className="mt-0.5 text-[16px] font-semibold">{formatMoney(stats.income)}</p>
            </div>
            <div>
              <p className="text-[#CFDFCB]">总支出</p>
              <p className="mt-0.5 text-[16px] font-semibold">{formatMoney(stats.expense)}</p>
            </div>
          </div>
          <p className="mt-5 border-t border-white/15 pt-3 text-[11px] leading-relaxed text-[#D8E6D4]">
            认真记账，是在把选择权留给未来的自己。
          </p>
        </div>
        <div className="pointer-events-none absolute -right-10 -top-14 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
      </section>

      <div className="mb-5 grid gap-4 desk:grid-cols-2">
        <section className="card p-4 sm:p-5">
          <h2 className="title-serif mb-3 text-[16px] font-semibold">支出都去哪儿了 · Top 5</h2>
          {shown.categoryTop.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted">还没有支出记录，先记一笔吧。</p>
          ) : (
            <div className="space-y-3">
              {shown.categoryTop.map((c) => (
                <div key={c.category}>
                  <div className="mb-1 flex items-center justify-between text-[12px]">
                    <span>{c.category}</span>
                    <span className="font-medium">{formatMoney(c.amount)}</span>
                  </div>
                  <Progress value={(c.amount / maxCat) * 100} color="#8FA98A" height={8} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-4 sm:p-5">
          <h2 className="title-serif mb-3 text-[16px] font-semibold">谁花得多</h2>
          {byUser.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted">还没有可比较的支出。</p>
          ) : (
            <div className="space-y-3">
              {byUser.map((u) => {
                const member = b.boot!.session.members.find((m) => m.id === u.userId);
                return (
                  <div key={u.userId}>
                    <div className="mb-1 flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: member?.avatarColor }} />
                        {member?.nickname || '我'}
                      </span>
                      <span className="font-medium">{formatMoney(u.amount)}</span>
                    </div>
                    <Progress
                      value={(u.amount / (byUser[0]?.amount || 1)) * 100}
                      color={member?.avatarColor || '#F5C85B'}
                      height={8}
                    />
                  </div>
                );
              })}
              <p className="pt-1 text-[11px] text-muted">
                {byUser.length > 1 ? '两个人的花销都在账本里，慢慢看就好。' : '加入空间后，这里会看到两人的对比。'}
              </p>
            </div>
          )}
        </section>
      </div>

      <SearchFilterBar
        search={b.search}
        onSearch={b.setSearch}
        filters={FILTERS}
        active={b.filter}
        onFilter={b.setFilter}
        count={list.length}
        placeholder="搜一搜账目…"
      />

      {list.length === 0 ? (
        b.search || b.filter !== 'all' ? (
          <EmptyState action="ledger" title="没有相符的账目" desc="换个筛选，或者记一笔新的。"
            onAction={() => { b.setSearch(''); b.setFilter('all'); }} actionLabel="清除筛选" />
        ) : (
          <EmptyState action="ledger" title="账本还是空的" desc="从今天的第一笔开始，慢慢记。"
            onAction={b.add} actionLabel="记一笔" />
        )
      ) : (
        <div className="space-y-2.5">
          {list.map((r) => <LedgerRow key={r.id} record={r} base={b} />)}
        </div>
      )}

      <RecordForm open={b.editing.open} onClose={b.close} module="ledger" edit={b.editing.record} />
      <ConfirmDialog open={!!b.deleting} title="删掉这笔账？" busy={b.busy}
        onCancel={() => b.setDeleting(null)} onConfirm={b.confirmDelete} />
    </div>
  );
}

function LedgerRow({ record, base }: { record: RecordItem; base: ReturnType<typeof useModuleBase> }) {
  const income = record.meta.kind === 'income';
  const member = base.boot?.session.members.find((m) => m.id === record.userId);
  return (
    <div className="card flex items-center gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-tiny">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#EFF3EC]">
        <StarIcon action={income ? 'happy' : 'ledger'} size={30} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-[14px] font-medium">{record.title}</p>
          <span className="rounded-full bg-rice px-2 py-0.5 text-[10px] text-muted">{String(record.meta.category || '其他')}</span>
          {record.visibility === 'private' && <span className="rounded-full bg-[#F1EAE8] px-2 py-0.5 text-[10px] text-[#9B7D78]">仅自己</span>}
        </div>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
          <span>{prettyDate(record.occurredAt)}</span>
          <OwnerBadge user={member} />
        </div>
      </div>
      <p className={`shrink-0 text-[15px] font-semibold ${income ? 'text-[#6B8F63]' : 'text-[#A36A5D]'}`}>
        {income ? '+' : '-'}{formatMoney(record.amount)}
      </p>
      <div className="flex shrink-0 flex-col gap-0.5 sm:flex-row">
        <button onClick={() => base.edit(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-muted hover:bg-rice">编辑</button>
        <button onClick={() => base.setDeleting(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-[#B97E76] hover:bg-[#FFF2EF]">删除</button>
      </div>
    </div>
  );
}
