'use client';

import { useEffect } from 'react';
import StarIcon from './StarIcon';
import { useData } from './DataProvider';
import type { User } from '@/lib/types';
import { MODULE_MAP } from '@/lib/constants';
import type { ModuleKey } from '@/lib/types';

/* ---------------- Toast ---------------- */
export function ToastHost() {
  const { toasts, dismissToast } = useData();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[90] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismissToast(t.id)}
          className={`pointer-events-auto max-w-[92vw] animate-rise rounded-full border px-4 py-2 text-[13px] shadow-soft backdrop-blur ${
            t.tone === 'err'
              ? 'border-[#F0CFC9] bg-[#FFF5F2] text-[#9A5C52]'
              : t.tone === 'warn'
                ? 'border-[#F2E0B4] bg-cream text-[#8A6A28]'
                : 'border-[#DDE8D8] bg-[#F7FBF4] text-[#5D7256]'
          }`}
        >
          {t.text}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Modal ---------------- */
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  action?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function Modal({ open, onClose, title, subtitle, action, children, footer }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-[11px] sm:p-6">
      <div
        className="absolute inset-0 bg-[#3E3424]/25 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[calc(100vh-22px)] w-full max-w-[610px] animate-rise flex-col overflow-hidden rounded-[26px] border border-line bg-card shadow-lift sm:max-h-[calc(100vh-48px)]"
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-line/80 px-5 py-4 sm:px-6">
          {action && <StarIcon action={action} size={38} />}
          <div className="min-w-0 flex-1">
            <h2 className="title-serif text-[19px] font-semibold text-ink">{title}</h2>
            {subtitle && <p className="truncate text-[12px] text-muted">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[20px] text-muted transition-colors hover:bg-rice hover:text-ink"
          >
            ×
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-line/80 bg-[#FFFDF8] px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Confirm ---------------- */
export function ConfirmDialog({
  open,
  title = '确定要删除吗？',
  message = '删除后就找不回来啦，确定吗？',
  onCancel,
  onConfirm,
  busy = false,
}: {
  open: boolean;
  title?: string;
  message?: string;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-5">
      <div className="absolute inset-0 bg-[#3E3424]/25 backdrop-blur-[3px]" onClick={onCancel} />
      <div className="relative w-full max-w-[380px] animate-rise rounded-[26px] border border-line bg-card p-6 text-center shadow-lift">
        <StarIcon action="hug" size={62} className="mx-auto mb-1" />
        <h3 className="title-serif text-lg font-semibold">{title}</h3>
        <p className="mt-1.5 text-[13px] text-muted">{message}</p>
        <div className="mt-5 flex gap-3">
          <button className="btn-ghost flex-1" onClick={onCancel} disabled={busy}>
            再想想
          </button>
          <button
            className="btn flex-1 bg-[#E7A7A0] text-white hover:bg-[#DD958E]"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? '正在删除…' : '确定删除'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Empty / Loading ---------------- */
export function EmptyState({
  action = 'brand',
  title,
  desc,
  onAction,
  actionLabel,
}: {
  action?: string;
  title: string;
  desc?: string;
  onAction?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-[#FFFDF7]/70 px-5 py-12 text-center">
      <StarIcon action={action} size={78} className="mb-2 animate-breathe opacity-90" />
      <p className="title-serif text-[16px] font-semibold">{title}</p>
      {desc && <p className="mt-1 max-w-[320px] text-[13px] text-muted">{desc}</p>}
      {onAction && actionLabel && (
        <button className="btn-soft mt-4" onClick={onAction}>
          ＋ {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-label="正在加载">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 rounded-card border border-line bg-card p-4">
          <div className="h-10 w-10 rounded-2xl bg-rice" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/5 rounded-full bg-rice" />
            <div className="h-3 w-4/5 rounded-full bg-rice" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="rounded-card border border-[#F0D9D2] bg-[#FFF7F3] p-6 text-center">
      <StarIcon action="cycle" size={60} className="mx-auto" />
      <p className="mt-2 text-sm text-[#9A5C52]">{message}</p>
      <button className="btn-ghost mt-3" onClick={retry}>
        再试一次
      </button>
    </div>
  );
}

/* ---------------- Page header / filters ---------------- */
export function PageHeader({
  moduleKey,
  onAdd,
  addLabel = '新增',
  extra,
}: {
  moduleKey: ModuleKey;
  onAdd?: () => void;
  addLabel?: string;
  extra?: React.ReactNode;
}) {
  const m = MODULE_MAP[moduleKey];
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[24px] border border-line bg-[#FFFDF7] shadow-tiny sm:h-[86px] sm:w-[86px]">
          <StarIcon action={m.action} size={62} className="sm:h-[70px] sm:w-[70px]" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.18em] text-muted">{m.en}</p>
          <h1 className="title-serif mt-0.5 text-[26px] font-bold leading-tight text-ink sm:text-[32px]">
            {m.name}
          </h1>
          <p className="mt-1 text-[12px] text-muted sm:text-[13px]">{m.desc}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {extra}
        {onAdd && (
          <button className="btn-primary" onClick={onAdd}>
            ＋ {addLabel}
          </button>
        )}
      </div>
    </header>
  );
}

export function SearchFilterBar({
  search,
  onSearch,
  filters,
  active,
  onFilter,
  count,
  placeholder = '搜一搜，找找那段记忆…',
}: {
  search: string;
  onSearch: (s: string) => void;
  filters: { key: string; label: string }[];
  active: string;
  onFilter: (k: string) => void;
  count: number;
  placeholder?: string;
}) {
  return (
    <div className="mb-4">
      <div className="relative mb-3">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-[#B7AC9B]">⌕</span>
        <input
          className="input pl-9"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          aria-label="搜索"
        />
      </div>
      <div className="flex items-center gap-3">
        <div className="no-scrollbar -mx-0.5 flex min-w-0 flex-1 gap-2 overflow-x-auto px-0.5 pb-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => onFilter(f.key)}
              className={`chip ${active === f.key ? 'chip-on' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="shrink-0 whitespace-nowrap text-[12px] text-muted">共 {count} 条</span>
      </div>
    </div>
  );
}

export function ViewSwitch({
  value,
  onChange,
}: {
  value: 'me' | 'we';
  onChange: (v: 'me' | 'we') => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-line bg-[#FFFDF8] p-1">
      {(['me', 'we'] as const).map((v) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`rounded-full px-3.5 py-1.5 text-[12px] transition-all ${
            value === v ? 'bg-goose font-semibold text-[#4A3A1B] shadow-tiny' : 'text-muted hover:text-ink'
          }`}
        >
          {v === 'me' ? '只看我' : `看我们`}
        </button>
      ))}
    </div>
  );
}

export function Owner({ user, compact = false }: { user?: User; compact?: boolean }) {
  if (!user) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] text-muted">
      <span
        className="inline-block h-[9px] w-[9px] shrink-0 rounded-full ring-2 ring-white"
        style={{ background: user.avatarColor }}
      />
      {!compact && <span>{user.nickname}</span>}
    </span>
  );
}

export function OwnerBadge({ user }: { user?: User }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-rice/80 px-2 py-0.5 text-[11px] text-muted">
      <span className="h-2 w-2 rounded-full" style={{ background: user?.avatarColor || '#F5C85B' }} />
      {user?.nickname || '我'}
    </span>
  );
}

export function Progress({
  value,
  color = '#F5C85B',
  height = 9,
  track = '#F2EAD9',
}: {
  value: number;
  color?: string;
  height?: number;
  track?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="w-full overflow-hidden rounded-full bg-[#F1E8D5]" style={{ height }}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}

export function SectionTitle({
  title,
  en,
  action,
  onAction,
}: {
  title: string;
  en?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="flex items-baseline gap-2">
        <h2 className="title-serif text-[17px] font-semibold">{title}</h2>
        {en && <span className="hidden text-[10px] tracking-[0.14em] text-muted sm:inline">{en}</span>}
      </div>
      {action && (
        <button onClick={onAction} className="shrink-0 text-[12px] font-medium text-[#9A7828] hover:underline">
          {action}
        </button>
      )}
    </div>
  );
}
