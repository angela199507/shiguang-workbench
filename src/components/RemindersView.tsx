'use client';

import { useEffect, useState } from 'react';
import StarIcon from './StarIcon';
import { useData } from './DataProvider';
import { fireReminder, notifyPermissionState, requestNotifyPermission } from './ReminderEngine';
import type { ReminderConfig } from '@/lib/types';

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-goose' : 'bg-[#DED4C1]'}`}
    >
      <span
        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${on ? 'left-6' : 'left-1'}`}
      />
    </button>
  );
}

function Card({
  action,
  tint,
  title,
  desc,
  enabled,
  onToggle,
  children,
  onTest,
}: {
  action: string;
  tint: string;
  title: string;
  desc: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  children: React.ReactNode;
  onTest: () => void;
}) {
  return (
    <section className={`card p-4 sm:p-5 transition-all ${enabled ? '' : 'opacity-60'}`}>
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px]" style={{ background: `${tint}30` }}>
          <StarIcon action={action} size={32} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="title-serif text-[16px] font-semibold">{title}</h2>
            <Toggle on={enabled} onChange={onToggle} label={`${title}开关`} />
          </div>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{desc}</p>
        </div>
      </div>
      {enabled && <div className="mt-4 space-y-3 border-t border-line/70 pt-4">{children}</div>}
      <button onClick={onTest} className="mt-3 text-[12px] text-[#9A7828] underline-offset-4 hover:underline">
        🔔 试一下这条提醒
      </button>
    </section>
  );
}

export default function RemindersView({ onClose }: { onClose?: () => void }) {
  const { boot, toast, refresh } = useData();
  const [draft, setDraft] = useState<ReminderConfig | null>(boot?.reminders || null);
  const [saving, setSaving] = useState(false);
  const [permission, setPermission] = useState<string>('unsupported');

  useEffect(() => {
    if (boot?.reminders) setDraft(structuredClone(boot.reminders));
  }, [boot?.reminders]);

  useEffect(() => {
    setPermission(notifyPermissionState());
  }, []);

  if (!draft) return null;

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch('/api/reminders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || '保存失败');
      await refresh();
      toast('提醒设置已经收好啦');
    } catch (e: any) {
      toast(e.message, 'err');
    } finally {
      setSaving(false);
    }
  };

  const askPermission = async () => {
    const ok = await requestNotifyPermission();
    setPermission(notifyPermissionState());
    toast(ok ? '通知已开启，App 打开时会弹提醒' : '没有拿到通知权限，仍会在页面内提醒', ok ? 'ok' : 'warn');
  };

  const setStretch = (patch: Partial<ReminderConfig['stretch']>) =>
    setDraft({ ...draft, stretch: { ...draft.stretch, ...patch } });
  const setWater = (patch: Partial<ReminderConfig['water']>) =>
    setDraft({ ...draft, water: { ...draft.water, ...patch } });
  const setSleep = (patch: Partial<ReminderConfig['sleep']>) =>
    setDraft({ ...draft, sleep: { ...draft.sleep, ...patch } });

  return (
    <div className="mx-auto max-w-[820px]">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[24px] border border-line bg-card shadow-tiny sm:h-[86px] sm:w-[86px]">
            <StarIcon action="checkin" size={62} className="sm:h-[70px] sm:w-[70px]" />
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-muted">SHIGUANG · REMINDERS</p>
            <h1 className="title-serif mt-0.5 text-[26px] font-bold sm:text-[32px]">温柔提醒</h1>
            <p className="mt-1 text-[12px] text-muted">该起身了、该喝水了、该睡觉了——都有人记得提醒你。</p>
          </div>
        </div>
        {onClose && (
          <button className="btn-ghost self-center" onClick={onClose}>
            ← 回到手账
          </button>
        )}
      </header>

      <section className="card-big mb-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 bg-[#FFF9E8] px-5 py-4">
          <div className="flex items-center gap-3">
            <StarIcon action="hug" size={40} />
            <div>
              <h2 className="title-serif text-[16px] font-semibold">让手机真的响起来</h2>
              <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                浏览器不能创建系统闹钟。导入日历后，提醒会走手机自带的日历闹铃；App 打开时也会在页面内提醒。
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 p-5">
          <a
            href="/api/reminders/ics"
            download="shiguang-reminders.ics"
            className="btn-primary"
            onClick={() => toast('日历文件已下载，打开它导入手机日历就好')}
          >
            📅 下载日历提醒
          </a>
          <button className="btn-ghost" onClick={askPermission}>
            🔔 {permission === 'granted' ? '通知已开启' : '开启浏览器通知'}
          </button>
          <span className="text-[11px] text-muted">
            iPhone 建议先把 App「添加到主屏幕」再导入日历。
          </span>
        </div>
      </section>

      <div className="space-y-3">
        <Card
          action="fitness"
          tint="#9B8BB5"
          title="站起来活动一下"
          desc="工作日上午 10:30、下午 4:00，提醒你离开椅子舒展一下。"
          enabled={draft.stretch.enabled}
          onToggle={(v) => setStretch({ enabled: v })}
          onTest={() => fireReminder(draft.stretch.title, toast)}
        >
          <div>
            <label className="label">提醒文字</label>
            <input
              className="input"
              value={draft.stretch.title}
              onChange={(e) => setStretch({ title: e.target.value })}
            />
          </div>
          <div>
            <label className="label">提醒时间（可多个，用逗号分隔）</label>
            <input
              className="input"
              value={draft.stretch.times.join(', ')}
              onChange={(e) =>
                setStretch({
                  times: e.target.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
                })
              }
              placeholder="10:30, 16:00"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12px] text-muted">只在工作日提醒（周一至周五）</span>
            <Toggle
              on={draft.stretch.workdaysOnly}
              onChange={(v) => setStretch({ workdaysOnly: v })}
              label="活动提醒仅工作日"
            />
          </div>
        </Card>

        <Card
          action="memo"
          tint="#8FB58D"
          title="每小时喝口水"
          desc="工作日 09:00–18:00，每隔 1 小时提醒你补水。"
          enabled={draft.water.enabled}
          onToggle={(v) => setWater({ enabled: v })}
          onTest={() => fireReminder(draft.water.title, toast)}
        >
          <div>
            <label className="label">提醒文字</label>
            <input className="input" value={draft.water.title} onChange={(e) => setWater({ title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">开始时间</label>
              <input className="input" type="time" value={draft.water.start} onChange={(e) => setWater({ start: e.target.value })} />
            </div>
            <div>
              <label className="label">结束时间</label>
              <input className="input" type="time" value={draft.water.end} onChange={(e) => setWater({ end: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">每隔几分钟</label>
            <select
              className="input"
              value={draft.water.everyMinutes}
              onChange={(e) => setWater({ everyMinutes: Number(e.target.value) })}
            >
              {[30, 45, 60, 90, 120].map((n) => (
                <option key={n} value={n}>{n} 分钟</option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12px] text-muted">只在工作日提醒（周一至周五）</span>
            <Toggle
              on={draft.water.workdaysOnly}
              onChange={(v) => setWater({ workdaysOnly: v })}
              label="喝水提醒仅工作日"
            />
          </div>
        </Card>

        <Card
          action="cycle"
          tint="#E8A9B4"
          title="准备睡觉"
          desc="每天晚上 10:00，提醒你放下手机、慢慢休息。"
          enabled={draft.sleep.enabled}
          onToggle={(v) => setSleep({ enabled: v })}
          onTest={() => fireReminder(draft.sleep.title, toast)}
        >
          <div>
            <label className="label">提醒文字</label>
            <input className="input" value={draft.sleep.title} onChange={(e) => setSleep({ title: e.target.value })} />
          </div>
          <div>
            <label className="label">提醒时间（每天）</label>
            <input className="input" type="time" value={draft.sleep.time} onChange={(e) => setSleep({ time: e.target.value })} />
          </div>
        </Card>
      </div>

      <div className="sticky bottom-[86px] mt-5 z-10 flex justify-end desk:bottom-4">
        <button className="btn-primary min-w-[140px] shadow-lift" onClick={save} disabled={saving}>
          {saving ? '正在保存…' : '保存提醒设置'}
        </button>
      </div>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
        导入日历后如需更新提醒时间，记得重新下载并导入一次日历文件。
      </p>
    </div>
  );
}
