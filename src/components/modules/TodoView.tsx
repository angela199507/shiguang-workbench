'use client';

import { useState } from 'react';
import { useModuleBase } from './base';
import Calendar from '../Calendar';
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
import { PRIORITIES } from '@/lib/constants';
import { prettyDate } from '@/lib/format';
import type { RecordItem } from '@/lib/types';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'open', label: '待完成' },
  { key: 'done', label: '已完成' },
  { key: 'urgent', label: '紧急' },
  { key: 'mine', label: '仅我的' },
  { key: 'ours', label: '我们的' },
];

export default function TodoView() {
  const b = useModuleBase('todo');
  const [layout, setLayout] = useState<'list' | 'calendar'>('list');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  if (b.loading) return <><PageHeader moduleKey="todo" /><Skeleton rows={5} /></>;
  if (b.error) return <ErrorState message={b.error} retry={b.refresh} />;

  const all = b.records;
  const open = all.filter((r) => r.status !== 'done').length;
  const done = all.length - open;
  const rate = all.length ? Math.round((done / all.length) * 100) : 0;

  let list = all;
  if (b.filter === 'open') list = list.filter((r) => r.status !== 'done');
  if (b.filter === 'done') list = list.filter((r) => r.status === 'done');
  if (b.filter === 'urgent') list = list.filter((r) => r.meta.priority === 'urgent');
  if (b.filter === 'mine') list = list.filter((r) => r.userId === b.boot?.session.user.id);
  if (selectedDate) list = list.filter((r) => r.occurredAt === selectedDate);

  const marks = all.reduce<Record<string, number>>((acc, r) => {
    acc[r.occurredAt] = (acc[r.occurredAt] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <PageHeader moduleKey="todo" onAdd={b.add} extra={<ViewSwitch value={b.view} onChange={b.setView} />} />

      <div className="mb-5 grid grid-cols-3 gap-3">
        <MiniStat label="待完成" value={open} tone="#EFA9A1" action="todo" />
        <MiniStat label="已完成" value={done} tone="#9BC79A" action="checkin" />
        <MiniStat label="完成率" value={`${rate}%`} tone="#F5C85B" action="happy" />
      </div>

      <div className="mb-3 flex items-center gap-2">
        <div className="inline-flex rounded-full border border-line bg-card p-1">
          {([['list', '列表视图'], ['calendar', '日历视图']] as const).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setLayout(k)}
              className={`rounded-full px-3.5 py-1.5 text-[12px] transition-all ${
                layout === k ? 'bg-goose font-semibold text-[#4A3A1B]' : 'text-muted'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        {selectedDate && (
          <button
            onClick={() => setSelectedDate(null)}
            className="text-[12px] text-[#9A7828] underline underline-offset-2"
          >
            {prettyDate(selectedDate)} · 查看整月
          </button>
        )}
      </div>

      <SearchFilterBar
        search={b.search}
        onSearch={b.setSearch}
        filters={FILTERS}
        active={b.filter}
        onFilter={b.setFilter}
        count={list.length}
        placeholder="搜一搜待办和日程…"
      />

      {layout === 'calendar' && (
        <div className="mb-5">
          <Calendar selected={selectedDate} onSelect={setSelectedDate} marks={marks} />
        </div>
      )}

      {list.length === 0 ? (
        b.search || b.filter !== 'all' || selectedDate ? (
          <EmptyState
            action="memo"
            title="没有找到相符的记录"
            desc="换个词，或者看看别的筛选？"
            onAction={() => { b.setSearch(''); b.setFilter('all'); setSelectedDate(null); }}
            actionLabel="清除筛选"
          />
        ) : (
          <EmptyState
            action="todo"
            title="手账里还没有待办"
            desc="写下一件小事，从最轻的那件开始。"
            onAction={b.add}
            actionLabel="添加待办"
          />
        )
      ) : (
        <div className="space-y-2.5">
          {list.map((r) => <TodoRow key={r.id} record={r} base={b} />)}
        </div>
      )}

      <RecordForm
        open={b.editing.open}
        onClose={b.close}
        module="todo"
        edit={b.editing.record}
      />
      <ConfirmDialog
        open={!!b.deleting}
        title="删掉这件事？"
        message="删掉之后就找不回来啦。"
        busy={b.busy}
        onCancel={() => b.setDeleting(null)}
        onConfirm={b.confirmDelete}
      />
    </div>
  );
}

function MiniStat({ label, value, tone, action }: { label: string; value: string | number; tone: string; action: string }) {
  return (
    <div className="card flex items-center gap-2.5 p-3 sm:gap-3 sm:p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]" style={{ background: `${tone}2E` }}>
        <StarIcon action={action} size={28} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-muted">{label}</p>
        <p className="title-serif text-[19px] font-bold leading-none">{value}</p>
      </div>
    </div>
  );
}

function TodoRow({ record, base }: { record: RecordItem; base: ReturnType<typeof useModuleBase> }) {
  const done = record.status === 'done';
  const priority = PRIORITIES.find((p) => p.key === record.meta.priority) || PRIORITIES[0];
  const author = base.boot?.session.members.find((m) => m.id === record.userId);
  return (
    <div className="card flex items-start gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-tiny">
      <button
        onClick={() => base.toggleStatus(record.id, !done)}
        aria-label={done ? '取消完成' : '标记完成'}
        className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[7px] border-2 text-[12px] transition-all ${
          done ? 'border-[#8FB58D] bg-[#8FB58D] text-white' : 'border-[#DCCFBA] bg-white hover:border-goose'
        }`}
      >
        {done ? '✓' : ''}
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={`text-[14px] font-medium ${done ? 'text-muted line-through opacity-65' : ''}`}>
            {record.title}
          </p>
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
            style={{ background: priority.color, color: priority.ink }}
          >
            {priority.label}
          </span>
          {record.meta.type === 'schedule' && (
            <span className="rounded-full bg-[#E9EFF1] px-2 py-0.5 text-[10px] text-[#6E8790]">日程</span>
          )}
        </div>
        {record.content && <p className="mt-1 truncate text-[12px] text-muted">{record.content}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <span>{prettyDate(record.occurredAt)}</span>
          {record.time && <span>· {record.time}</span>}
          {record.meta.place && <span>· {String(record.meta.place)}</span>}
          <OwnerBadge user={author} />
        </div>
      </div>
      <div className="flex shrink-0 gap-1">
        <button onClick={() => base.edit(record)} className="rounded-full px-2 py-1 text-[12px] text-muted hover:bg-rice hover:text-ink">编辑</button>
        <button onClick={() => base.setDeleting(record)} className="rounded-full px-2 py-1 text-[12px] text-[#B97E76] hover:bg-[#FFF2EF]">删除</button>
      </div>
    </div>
  );
}
