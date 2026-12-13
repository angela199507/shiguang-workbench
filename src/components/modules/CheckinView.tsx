'use client';

import { useState } from 'react';
import { useModuleBase } from './base';
import Calendar from '../Calendar';
import RecordForm from '../RecordForm';
import StarIcon from '../StarIcon';
import { ConfirmDialog, EmptyState, ErrorState, Modal, PageHeader, Progress, Skeleton, ViewSwitch } from '../ui';
import { todayStr } from '@/lib/format';
import { pickStats } from '@/lib/view';
import type { CheckinItem, RecordItem } from '@/lib/types';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'undone', label: '今日未完成' },
  { key: 'done', label: '已完成' },
  { key: 'mine', label: '我的' },
  { key: 'ta', label: 'TA 的' },
];

export default function CheckinView() {
  const b = useModuleBase('checkin');
  const [itemEditor, setItemEditor] = useState<{ open: boolean; item: CheckinItem | null }>({ open: false, item: null });
  const [itemName, setItemName] = useState('');
  const [itemIcon, setItemIcon] = useState('checkin');
  const [itemBusy, setItemBusy] = useState(false);
  const [popping, setPopping] = useState<number | null>(null);
  const [deletingItem, setDeletingItem] = useState<CheckinItem | null>(null);
  const [itemRemoving, setItemRemoving] = useState(false);

  if (b.loading) return <><PageHeader moduleKey="checkin" /><Skeleton rows={5} /></>;
  if (b.error) return <ErrorState message={b.error} retry={b.refresh} />;

  const items = b.boot!.checkinItems;
  const activeItems = items.filter((i) => i.active);
  const me = b.boot!.session.user;
  const partner = b.boot!.session.members.find((m) => m.id !== me.id);
  const today = todayStr();
  const stats = pickStats(b.boot, b.view)!.checkin;

  const checked = (userId: number, itemId: number) =>
    b.records.some((r) => r.userId === userId && r.occurredAt === today && r.status === 'done' && Number(r.meta.itemId) === itemId);

  const toggle = async (itemId: number, userId: number) => {
    const found = b.records.find(
      (r) => r.userId === userId && r.occurredAt === today && Number(r.meta.itemId) === itemId
    );
    setPopping(itemId);
    setTimeout(() => setPopping(null), 400);
    if (found) {
      await b.toggleStatus(found.id, found.status !== 'done');
    } else {
      await b.createRecord({
        module: 'checkin', title: '', content: '', occurredAt: today, amount: 0,
        status: 'done', visibility: 'shared', meta: { itemId },
      });
    }
  };

  const toggleItem = (item: CheckinItem) => {
    setItemEditor({ open: true, item });
    setItemName(item.name);
    setItemIcon(item.iconAction);
  };

  const saveItem = async () => {
    if (!itemName.trim() || itemBusy) return;
    setItemBusy(true);
    if (itemEditor.item) {
      await b.editCheckinItem(itemEditor.item.id, {
        name: itemName.trim(), iconAction: itemIcon, active: itemEditor.item.active,
      });
    } else {
      await b.addCheckinItem(itemName.trim(), itemIcon);
    }
    setItemBusy(false);
    setItemEditor({ open: false, item: null });
  };

  let shownItems = activeItems;
  if (b.filter === 'undone') shownItems = shownItems.filter((i) => !checked(me.id, i.id));
  if (b.filter === 'done') shownItems = shownItems.filter((i) => checked(me.id, i.id));
  const showMine = b.filter !== 'ta';
  const showPartner = b.filter !== 'mine';

  const heat = b.records
    .filter((r) => r.status === 'done')
    .reduce<Record<string, number>>((acc, r) => {
      acc[r.occurredAt] = (acc[r.occurredAt] || 0) + 1;
      return acc;
    }, {});

  const maxWeek = Math.max(1, ...stats.weekByUser.map((x) => x.rate));

  return (
    <div>
      <PageHeader moduleKey="checkin" onAdd={b.add} extra={<ViewSwitch value={b.view} onChange={b.setView} />} />

      <section className="card-big mb-5 flex flex-wrap items-center gap-6 p-5 sm:p-6">
        <Ring value={stats.todayRate} />
        <div className="min-w-[180px] flex-1">
          <h2 className="title-serif text-[20px] font-semibold">今天的小小坚持</h2>
          <p className="mt-1 text-[12px] text-muted">
            今日完成 <span className="font-semibold text-[#8B6A1E]">{stats.todayRate}%</span>
            <span className="mx-2">·</span>
            已坚持 <span className="font-semibold text-[#8B6A1E]">{stats.streak}</span> 天
          </p>
          <p className="mt-3 max-w-[420px] text-[11px] leading-relaxed text-muted">
            不用每天都完美，记得回来就好。每一个小勾，都是给自己的温柔回应。
          </p>
        </div>
        <StarIcon action="checkin" size={82} className="drop-shadow-[0_8px_12px_rgba(160,140,70,0.18)]" />
      </section>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => b.setFilter(f.key)}
              className={`chip ${b.filter === f.key ? 'chip-on' : ''}`}>{f.label}</button>
          ))}
        </div>
        <span className="shrink-0 text-[12px] text-muted">共 {shownItems.length} 项</span>
      </div>

      {showMine && (
        <section className="mb-5">
          <h2 className="title-serif mb-2.5 flex items-center gap-2 text-[15px] font-semibold">
            <StarIcon action="home" size={24} /> 我的今日打卡
          </h2>
          {shownItems.length === 0 ? (
            <EmptyState action="checkin" title="今天没有待打卡的事"
              desc={items.length ? '换个筛选看看，或者休息一下。' : '先添一个想坚持的小事吧。'}
              onAction={items.length ? () => b.setFilter('all') : b.add}
              actionLabel={items.length ? '查看全部' : '新增打卡项'} />
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 desk:grid-cols-3">
              {shownItems.map((item) => {
                const done = checked(me.id, item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggle(item.id, me.id)}
                    className={`card flex items-center gap-3 p-3.5 text-left transition-all hover:-translate-y-[3px] hover:shadow-tiny ${popping === item.id ? 'animate-pop' : ''} ${done ? 'bg-[#F6FAF3]' : ''}`}
                  >
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${done ? 'bg-[#E4F0DF]' : 'bg-[#FFF6DC]'}`}>
                      <StarIcon action={item.iconAction} size={32} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[13px] font-medium ${done ? 'text-[#6E8A66]' : ''}`}>{item.name}</p>
                      <p className="text-[11px] text-muted">{done ? '今天已完成 · 点一下可取消' : '点一下，完成它'}</p>
                    </div>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] ${done ? 'border-[#8FB58D] bg-[#8FB58D] text-white' : 'border-[#E3D8C2]'}`}>
                      {done ? '✓' : ''}
                    </span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => { e.stopPropagation(); toggleItem(item); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); toggleItem(item); } }}
                      className="shrink-0 rounded-full px-1.5 py-1 text-[11px] text-muted hover:bg-rice"
                    >
                      编辑
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {showPartner && partner && (
        <section className="mb-5">
          <h2 className="title-serif mb-2.5 flex items-center gap-2 text-[15px] font-semibold">
            <StarIcon action="hug" size={24} /> {partner.nickname} 的今日打卡
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2 desk:grid-cols-3">
            {activeItems.map((item) => {
              const done = checked(partner.id, item.id);
              return (
                <div key={item.id} className={`card flex items-center gap-3 p-3.5 ${done ? 'bg-[#F6FAF3]' : ''}`}>
                  <StarIcon action={item.iconAction} size={30} />
                  <span className="min-w-0 flex-1 truncate text-[13px]">{item.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] ${done ? 'bg-[#E4F0DF] text-[#6E8A66]' : 'bg-rice text-muted'}`}>
                    {done ? '已完成' : '未打卡'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="mb-5 grid gap-4 desk:grid-cols-2">
        <section>
          <h2 className="title-serif mb-2.5 text-[15px] font-semibold">打卡月历 · 热力</h2>
          <Calendar selected={null} onSelect={() => null} heat={heat} showHeat />
        </section>
        <section className="card p-4 sm:p-5">
          <h2 className="title-serif mb-3 text-[15px] font-semibold">本周双人完成率</h2>
          {stats.weekByUser.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-muted">这周还没有打卡数据。</p>
          ) : (
            <div className="space-y-4">
              {stats.weekByUser.map((u) => {
                const member = b.boot!.session.members.find((m) => m.id === u.userId);
                return (
                  <div key={u.userId}>
                    <div className="mb-1.5 flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: member?.avatarColor }} />
                        {member?.nickname || '我'}
                      </span>
                      <span className="font-semibold">{u.rate}%</span>
                    </div>
                    <Progress value={u.rate} color={member?.avatarColor || '#F5C85B'} height={9} />
                  </div>
                );
              })}
              <p className="pt-1 text-[11px] text-muted">最高 {maxWeek}% · 坚持比完美更重要。</p>
            </div>
          )}
          <div className="my-5 border-t border-line" />
          <h3 className="title-serif mb-2 text-[14px] font-semibold">管理打卡项</h3>
          <div className="max-h-[250px] space-y-2 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-2 rounded-[14px] border border-line bg-[#FFFEF9] px-3 py-2">
                <StarIcon action={item.iconAction} size={26} />
                <span className={`min-w-0 flex-1 truncate text-[12px] ${item.active ? '' : 'text-muted line-through'}`}>{item.name}</span>
                <button onClick={() => toggleItem(item)} className="text-[11px] text-muted hover:text-ink">编辑</button>
                <button
                  onClick={() => b.editCheckinItem(item.id, { active: !item.active })}
                  className="text-[11px] text-muted hover:text-ink"
                >
                  {item.active ? '停用' : '启用'}
                </button>
                <button onClick={() => setDeletingItem(item)} className="text-[11px] text-[#B97E76]">删除</button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <RecordForm open={b.editing.open} onClose={b.close} module="checkin" edit={b.editing.record} checkinItems={items} />

      <Modal
        open={itemEditor.open}
        onClose={() => setItemEditor({ open: false, item: null })}
        title={itemEditor.item ? '编辑打卡项' : '新的打卡项'}
        subtitle="选一个星星人，陪你一起坚持"
        action="checkin"
        footer={
          <div className="flex justify-end gap-3">
            <button className="btn-ghost" onClick={() => setItemEditor({ open: false, item: null })}>取消</button>
            <button className="btn-primary" onClick={saveItem} disabled={itemBusy}>
              {itemBusy ? '正在保存…' : itemEditor.item ? '保存修改' : '加上它 ✦'}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">打卡项名字</label>
            <input className="input" value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="比如：喝够 8 杯水" />
          </div>
          <div>
            <label className="label">星星人表情</label>
            <div className="flex flex-wrap gap-2">
              {['checkin', 'todo', 'fitness', 'memo', 'mood', 'cycle', 'happy'].map((a) => (
                <button key={a} onClick={() => setItemIcon(a)}
                  className={`flex h-12 w-12 items-center justify-center rounded-[14px] border ${itemIcon === a ? 'border-goose bg-cream' : 'border-line'}`}>
                  <StarIcon action={a} size={30} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deletingItem}
        title="删掉这个打卡项？"
        message="相关的打卡记录也会一起清理掉。"
        busy={itemRemoving}
        onCancel={() => setDeletingItem(null)}
        onConfirm={async () => {
          if (!deletingItem) return;
          setItemRemoving(true);
          await b.removeCheckinItem(deletingItem.id);
          setItemRemoving(false);
          setDeletingItem(null);
        }}
      />
    </div>
  );
}

function Ring({ value }: { value: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative h-[112px] w-[112px] shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#F1E8D5" strokeWidth="9" />
        <circle
          cx="50" cy="50" r={r} fill="none" stroke="#F5C85B" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)}
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="title-serif text-[25px] font-bold leading-none">{pct}%</span>
        <span className="text-[10px] text-muted">完成度</span>
      </div>
    </div>
  );
}
