'use client';

import { useEffect, useState } from 'react';
import { useData } from './DataProvider';
import { Modal } from './ui';
import StarIcon from './StarIcon';
import { CATEGORIES, FLOWS, LEVELS, MODULE_MAP, MOODS, PRIORITIES } from '@/lib/constants';
import { todayStr } from '@/lib/format';
import type { CheckinItem, Meta, ModuleKey, RecordItem, Visibility } from '@/lib/types';

interface Props {
  open: boolean;
  onClose: () => void;
  module: ModuleKey;
  edit?: RecordItem | null;
  checkinItems?: CheckinItem[];
}

const metaOf = (r?: RecordItem | null): Meta => r?.meta || {};

export default function RecordForm({ open, onClose, module, edit, checkinItems = [] }: Props) {
  const { createRecord, updateRecord, addCheckinItem, boot } = useData();
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState(todayStr());
  const [time, setTime] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('shared');
  const [amountText, setAmountText] = useState('');
  const [meta, setMeta] = useState<Meta>({});
  const [itemName, setItemName] = useState('');
  const [iconAction, setIconAction] = useState('checkin');

  useEffect(() => {
    if (!open) return;
    const m = metaOf(edit);
    setTitle(edit?.title || (module === 'cycle' ? '经期记录' : ''));
    setContent(edit?.content || '');
    setDate(edit?.occurredAt || todayStr());
    setTime(edit?.time || '');
    setVisibility(edit?.visibility || (module === 'cycle' ? 'private' : 'shared'));
    setAmountText(
      module === 'ledger'
        ? edit ? String(edit.amount / 100) : ''
        : edit ? String(edit.amount) : ''
    );
    setMeta({
      kind: m.kind || 'expense',
      category: m.category || '餐饮',
      type: m.type || 'todo',
      priority: m.priority || 'normal',
      place: m.place || '',
      level: m.level || '适中',
      kcal: m.kcal || 0,
      day: m.day || 1,
      flow: m.flow || '适中',
      body: m.body || '',
      sleep: m.sleep || '',
      pain: m.pain || '',
      moodShift: m.moodShift || '',
      mood: m.mood || '开心',
      score: m.score || 4,
      note: m.note || '',
    });
    setItemName('');
    setIconAction('checkin');
    setSaving(false);
  }, [open, edit, module]);

  const set = (k: string, v: Meta[string]) => setMeta((prev) => ({ ...prev, [k]: v }));

  const submit = async () => {
    if (saving) return;
    if (module === 'checkin') {
      if (!itemName.trim()) return;
      setSaving(true);
      const ok = await addCheckinItem(itemName.trim(), iconAction);
      setSaving(false);
      if (ok) onClose();
      return;
    }
    if (!title.trim() && module !== 'mood') return;
    if (module === 'ledger' && (!amountText || Number(amountText) <= 0)) return;

    setSaving(true);
    const amount =
      module === 'ledger'
        ? Math.round(Number(amountText) * 100)
        : Math.round(Number(amountText) || 0);

    let finalTitle = title.trim();
    let finalMeta = { ...meta };

    if (module === 'mood') {
      const chosen = MOODS.find((m) => m.key === meta.mood) || MOODS[1];
      finalTitle = chosen.key;
      finalMeta = { ...meta, score: chosen.score, mood: chosen.key };
    }

    const payload = {
      module,
      title: finalTitle,
      content: content.trim(),
      occurredAt: date,
      time: module === 'todo' && meta.type === 'schedule' ? time || null : null,
      amount,
      status: edit?.status || 'active',
      visibility,
      meta: finalMeta,
    };

    const ok = edit
      ? await updateRecord(edit.id, payload)
      : await createRecord(payload);
    setSaving(false);
    if (ok) onClose();
  };

  const labelClass = 'label';
  const m = MODULE_MAP[module];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? `编辑${m.name}` : `记下${m.name}`}
      subtitle={m.desc}
      action={m.action}
      footer={
        <div className="flex items-center justify-end gap-3">
          <button className="btn-ghost" onClick={onClose} disabled={saving}>
            取消
          </button>
          <button className="btn-primary min-w-[118px]" onClick={submit} disabled={saving}>
            {saving ? '正在保存…' : edit ? '保存修改' : '收好它 ✦'}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {edit && (
          <div className="flex flex-wrap items-center gap-2 rounded-[14px] bg-rice/70 px-3 py-2 text-[11px] text-muted">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: boot?.session.members.find((m) => m.id === edit.userId)?.avatarColor || '#F5C85B' }}
            />
            <span>由 {boot?.session.members.find((m) => m.id === edit.userId)?.nickname || '我'} 记录</span>
            <span>·</span>
            <span>{edit.visibility === 'private' ? '仅自己可见' : '两人可见'}</span>
          </div>
        )}
        {module === 'checkin' ? (
          <>
            <div>
              <label className={labelClass}>打卡项名字</label>
              <input
                className="input"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="比如：喝够 8 杯水"
                maxLength={30}
              />
            </div>
            <div>
              <label className={labelClass}>选一个星星人陪你打卡</label>
              <div className="flex flex-wrap gap-2">
                {['checkin', 'todo', 'fitness', 'memo', 'mood', 'cycle'].map((a) => (
                  <button
                    key={a}
                    onClick={() => setIconAction(a)}
                    className={`flex h-12 w-12 items-center justify-center rounded-[14px] border transition-all ${
                      iconAction === a ? 'border-goose bg-cream shadow-tiny' : 'border-line bg-card'
                    }`}
                    aria-label={`选择 ${a} 图标`}
                  >
                    <StarIcon action={a} size={30} />
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            {module === 'mood' ? (
              <div>
                <label className={labelClass}>此刻的心情</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {MOODS.map((mo) => (
                    <button
                      key={mo.key}
                      onClick={() => set('mood', mo.key)}
                      className={`flex flex-col items-center gap-1 rounded-[14px] border px-1 py-2.5 text-[11px] transition-all ${
                        meta.mood === mo.key
                          ? 'border-goose bg-cream font-semibold text-[#8B6A1E] shadow-tiny'
                          : 'border-line bg-card text-muted'
                      }`}
                    >
                      <span className="text-[20px] leading-none">{mo.symbol}</span>
                      {mo.key}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <label className={labelClass}>
                  {module === 'ledger' ? '这一笔叫什么' : module === 'cycle' ? '标题' : '标题'}
                </label>
                <input
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={module === 'todo' ? '比如：把阳台的绿植浇一浇' : '写点什么吧'}
                  maxLength={80}
                />
              </div>
            )}

            {module === 'todo' && (
              <>
                <div>
                  <label className={labelClass}>类型</label>
                  <div className="flex gap-2">
                    {[['todo', '待办'], ['schedule', '日程']].map(([k, l]) => (
                      <button
                        key={k}
                        className={`chip flex-1 ${meta.type === k ? 'chip-on' : ''}`}
                        onClick={() => set('type', k)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>优先级</label>
                    <select
                      className="input"
                      value={String(meta.priority)}
                      onChange={(e) => set('priority', e.target.value)}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p.key} value={p.key}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>时间{meta.type === 'schedule' ? '' : '（可选）'}</label>
                    <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
                  </div>
                </div>
                {meta.type === 'schedule' && (
                  <div>
                    <label className={labelClass}>地点</label>
                    <input
                      className="input"
                      value={String(meta.place || '')}
                      onChange={(e) => set('place', e.target.value)}
                      placeholder="在哪里见面？"
                    />
                  </div>
                )}
              </>
            )}

            {module === 'ledger' && (
              <>
                <div>
                  <label className={labelClass}>收支类型</label>
                  <div className="flex gap-2">
                    {[['expense', '支出'], ['income', '收入']].map(([k, l]) => (
                      <button
                        key={k}
                        className={`chip flex-1 ${meta.kind === k ? 'chip-on' : ''}`}
                        onClick={() => set('kind', k)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>金额（元）</label>
                    <input
                      className="input"
                      inputMode="decimal"
                      value={amountText}
                      onChange={(e) => setAmountText(e.target.value.replace(/[^\d.]/g, ''))}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>分类</label>
                    <select
                      className="input"
                      value={String(meta.category)}
                      onChange={(e) => set('category', e.target.value)}
                    >
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </>
            )}

            {module === 'fitness' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>时长（分钟）</label>
                    <input
                      className="input"
                      inputMode="numeric"
                      value={amountText}
                      onChange={(e) => setAmountText(e.target.value.replace(/\D/g, ''))}
                      placeholder="30"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>消耗（千卡）</label>
                    <input
                      className="input"
                      inputMode="numeric"
                      value={String(meta.kcal || '')}
                      onChange={(e) => set('kcal', Number(e.target.value.replace(/\D/g, '')) || 0)}
                      placeholder="180"
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>强度</label>
                  <div className="flex gap-2">
                    {LEVELS.map((l) => (
                      <button key={l} className={`chip flex-1 ${meta.level === l ? 'chip-on' : ''}`} onClick={() => set('level', l)}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {module === 'cycle' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>周期第几天</label>
                    <input
                      className="input"
                      inputMode="numeric"
                      value={String(meta.day ?? 1)}
                      onChange={(e) => set('day', Number(e.target.value.replace(/\D/g, '')) || 1)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>流量</label>
                    <select className="input" value={String(meta.flow)} onChange={(e) => set('flow', e.target.value)}>
                      {FLOWS.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>睡眠</label>
                    <input className="input" value={String(meta.sleep || '')} onChange={(e) => set('sleep', e.target.value)} placeholder="睡得还好" />
                  </div>
                  <div>
                    <label className={labelClass}>疼痛</label>
                    <input className="input" value={String(meta.pain || '')} onChange={(e) => set('pain', e.target.value)} placeholder="轻微 / 明显 / 没有" />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>情绪变化</label>
                  <input className="input" value={String(meta.moodShift || '')} onChange={(e) => set('moodShift', e.target.value)} placeholder="想安静待着" />
                </div>
              </>
            )}

            <div>
              <label className={labelClass}>
                {module === 'mood' ? '发生了什么' : module === 'fitness' ? '运动感受' : module === 'ledger' ? '补充说明' : '备注 / 想说的话'}
              </label>
              <textarea
                className="input min-h-[92px] resize-y"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="写下来，就收好了…"
              />
            </div>

            {module === 'mood' && (
              <div>
                <label className={labelClass}>想对自己说什么</label>
                <input
                  className="input"
                  value={String(meta.note || '')}
                  onChange={(e) => set('note', e.target.value)}
                  placeholder="没关系，慢慢来"
                />
              </div>
            )}

            <div>
              <label className={labelClass}>日期</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>

            <div>
              <label className={labelClass}>谁可以看</label>
              <div className="flex gap-2">
                <button
                  className={`chip flex-1 ${visibility === 'shared' ? 'chip-on' : ''}`}
                  onClick={() => setVisibility('shared')}
                >
                  两人可见
                </button>
                <button
                  className={`chip flex-1 ${visibility === 'private' ? 'chip-on' : ''}`}
                  onClick={() => setVisibility('private')}
                >
                  仅自己可见
                </button>
              </div>
              {module === 'cycle' && (
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  默认仅自己可见。若改为共享，TA 端只会看到「今天她需要被照顾一点」的关怀提示。
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
