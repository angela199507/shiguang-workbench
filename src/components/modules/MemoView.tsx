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
import { prettyDate, shiftDate, todayStr } from '@/lib/format';
import type { RecordItem } from '@/lib/types';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: '7d', label: '近 7 天' },
  { key: 'text', label: '有正文' },
  { key: 'mine', label: '我的' },
  { key: 'ta', label: 'TA 的' },
];

const NOTE_COLORS = ['#FFFDF7', '#FFF8DE', '#F0F6EC', '#FFF2F3', '#EFF4F7'];

export default function MemoView() {
  const b = useModuleBase('memo');
  if (b.loading) return <><PageHeader moduleKey="memo" /><Skeleton rows={5} /></>;
  if (b.error) return <ErrorState message={b.error} retry={b.refresh} />;

  const partner = b.boot!.session.members.find((m) => m.id !== b.boot!.session.user.id);
  let list = b.records;
  if (b.filter === '7d') list = list.filter((r) => r.occurredAt >= shiftDate(todayStr(), -6));
  if (b.filter === 'text') list = list.filter((r) => r.content.trim().length > 0);
  if (b.filter === 'mine') list = list.filter((r) => r.userId === b.boot!.session.user.id);
  if (b.filter === 'ta') list = list.filter((r) => r.userId === partner?.id);

  return (
    <div>
      <PageHeader moduleKey="memo" onAdd={b.add} extra={<ViewSwitch value={b.view} onChange={b.setView} />} />

      <SearchFilterBar search={b.search} onSearch={b.setSearch} filters={FILTERS}
        active={b.filter} onFilter={b.setFilter} count={list.length} placeholder="翻一翻写下的小纸条…" />

      {list.length === 0 ? (
        b.search || b.filter !== 'all' ? (
          <EmptyState action="memo" title="没有找到这张纸条" desc="换个词，或者换个筛选试试。"
            onAction={() => { b.setSearch(''); b.setFilter('all'); }} actionLabel="清除筛选" />
        ) : (
          <EmptyState action="memo" title="还没有写下什么" desc="一张小纸条，写给此刻的自己。"
            onAction={b.add} actionLabel="写一张" />
        )
      ) : (
        <div className="columns-1 gap-3 sm:columns-2">
          {list.map((r, i) => <Note key={r.id} record={r} index={i} base={b} />)}
          <button
            onClick={b.add}
            className="mb-3 flex min-h-[120px] w-full break-inside-avoid items-center justify-center gap-2 rounded-card border-2 border-dashed border-[#E3D6BC] bg-[#FFFDF7]/60 text-[13px] text-muted transition-all hover:border-goose hover:bg-cream hover:text-[#8B6A1E]"
          >
            <StarIcon action="memo" size={30} />
            ＋ 再记一条
          </button>
        </div>
      )}

      <RecordForm open={b.editing.open} onClose={b.close} module="memo" edit={b.editing.record} />
      <ConfirmDialog open={!!b.deleting} title="撕掉这张纸条？" busy={b.busy}
        onCancel={() => b.setDeleting(null)} onConfirm={b.confirmDelete} />
    </div>
  );
}

function Note({ record, index, base }: { record: RecordItem; index: number; base: ReturnType<typeof useModuleBase> }) {
  const member = base.boot?.session.members.find((m) => m.id === record.userId);
  return (
    <article
      className="card mb-3 break-inside-avoid p-4 transition-all hover:-translate-y-[3px] hover:shadow-lift"
      style={{ background: NOTE_COLORS[index % NOTE_COLORS.length], transform: `rotate(${((index % 3) - 1) * 0.35}deg)` }}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <StarIcon action="memo" size={26} />
          <h3 className="title-serif truncate text-[15px] font-semibold">{record.title || '无题小记'}</h3>
        </div>
        <div className="flex shrink-0 gap-1">
          <button onClick={() => base.edit(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-muted hover:bg-white/70">改</button>
          <button onClick={() => base.setDeleting(record)} className="rounded-full px-1.5 py-0.5 text-[11px] text-[#B97E76] hover:bg-white/70">删</button>
        </div>
      </div>
      {record.content && (
        <p className="whitespace-pre-wrap break-words text-[13px] leading-[1.85] text-[#5E5448]">{record.content}</p>
      )}
      <div className="mt-3 flex items-center justify-between border-t border-[#E9DFCB]/70 pt-2 text-[11px] text-muted">
        <span>{prettyDate(record.occurredAt)}</span>
        <OwnerBadge user={member} />
      </div>
    </article>
  );
}
