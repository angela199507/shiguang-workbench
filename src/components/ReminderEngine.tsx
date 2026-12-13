'use client';

import { useEffect, useRef } from 'react';
import { useData } from './DataProvider';
import type { ReminderConfig } from '@/lib/types';

export async function requestNotifyPermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  try {
    const p = await Notification.requestPermission();
    return p === 'granted';
  } catch {
    return false;
  }
}

export function notifyPermissionState(): NotificationPermission | 'unsupported' {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
}

/** 应用打开时的提醒：页面内 Toast + 已授权时的系统通知 */
export function fireReminder(text: string, toast: (s: string) => void) {
  toast(text);
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
    try {
      new Notification('拾光工作台 · 温柔提醒', {
        body: text,
        icon: '/icons/icon-192.png',
        badge: '/icons/favicon-32.png',
        tag: 'shiguang-reminder',
      });
    } catch {
      /* iOS Safari 不支持 Notification 构造器，Toast 已经生效 */
    }
  }
}

const pad = (n: number) => String(n).padStart(2, '0');
const toMin = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

function dueNow(cfg: ReminderConfig, now: Date): { key: string; text: string }[] {
  const out: { key: string; text: string }[] = [];
  const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const day = now.getDay();
  const workday = day >= 1 && day <= 5;

  if (cfg.stretch.enabled && (!cfg.stretch.workdaysOnly || workday) && cfg.stretch.times.includes(hhmm)) {
    out.push({ key: `stretch-${hhmm}`, text: cfg.stretch.title });
  }

  if (cfg.water.enabled && (!cfg.water.workdaysOnly || workday)) {
    const cur = toMin(hhmm);
    const start = toMin(cfg.water.start);
    const end = toMin(cfg.water.end);
    const step = Math.max(30, cfg.water.everyMinutes);
    if (cur >= start && cur <= end && (cur - start) % step === 0) {
      out.push({ key: `water-${hhmm}`, text: cfg.water.title });
    }
  }

  if (cfg.sleep.enabled && hhmm === cfg.sleep.time) {
    out.push({ key: `sleep-${hhmm}`, text: cfg.sleep.title });
  }
  return out;
}

export default function ReminderEngine() {
  const { boot, toast } = useData();
  const fired = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!boot?.reminders) return;
    const cfg = boot.reminders;
    const check = () => {
      const now = new Date();
      const dateKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      for (const item of dueNow(cfg, now)) {
        const key = `${dateKey}-${item.key}`;
        if (fired.current.has(key)) continue;
        fired.current.add(key);
        fireReminder(item.text, toast);
      }
      // 清理昨天及以前的记录
      if (fired.current.size > 120) fired.current.clear();
    };
    check();
    const timer = window.setInterval(check, 20000);
    return () => window.clearInterval(timer);
  }, [boot?.reminders, toast]);

  return null;
}
