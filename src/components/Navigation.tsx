'use client';

import StarIcon from './StarIcon';
import { useData } from './DataProvider';
import { MODULES } from '@/lib/constants';
import type { ModuleKey } from '@/lib/types';

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { module, setModule, boot } = useData();
  const openTodos = boot?.records.filter(
    (r) => r.module === 'todo' && r.status !== 'done'
  ).length ?? 0;

  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="主导航">
      {MODULES.map((m) => {
        const active = module === m.key;
        return (
          <button
            key={m.key}
            onClick={() => {
              setModule(m.key as ModuleKey);
              onNavigate?.();
            }}
            className={`relative flex h-12 items-center gap-3 rounded-[14px] px-3 text-left text-[14px] transition-all duration-200 ${
              active
                ? 'bg-[#FFF3C9] font-semibold text-[#8B6A1E]'
                : 'text-[#6F6558] hover:translate-x-0.5 hover:bg-[#F5EBD8] hover:text-ink'
            }`}
          >
            {active && (
              <span className="absolute -left-3 top-2 h-8 w-[3px] rounded-r-full bg-goose" />
            )}
            <StarIcon action={m.action} size={26} />
            <span className="flex-1 truncate">{m.name}</span>
            {m.key === 'todo' && openTodos > 0 && (
              <span className="rounded-full bg-goose px-2 py-0.5 text-[11px] font-semibold text-[#4A3A1B]">
                {openTodos}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export function Sidebar({
  onShare,
  onReminders,
  onInstall,
}: {
  onShare: () => void;
  onReminders: () => void;
  onInstall: () => void;
}) {
  const { boot } = useData();
  return (
    <aside className="fixed left-0 top-0 z-30 hidden h-screen w-[248px] flex-col border-r border-line bg-[#F7F1E4]/85 backdrop-blur-xl desk:flex">
      <div className="flex items-center gap-3 px-5 pb-4 pt-7">
        <div className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-[#FFF8DE] shadow-tiny">
          <StarIcon action="brand" size={40} />
        </div>
        <div className="min-w-0">
          <p className="title-serif truncate text-[17px] font-bold leading-tight">拾光工作台</p>
          <p className="mt-0.5 text-[9px] tracking-[0.16em] text-muted">SHIGUANG DAYBOOK</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-3">
        <NavList />
      </div>

      <div className="shrink-0 border-t border-line/70 px-5 pb-4 pt-3">
        <button
          onClick={onInstall}
          className="mb-2 flex w-full items-center gap-2 rounded-[14px] border border-line bg-card px-3 py-2.5 text-[13px] text-[#7A6129] transition-all hover:border-[#E6D3A5] hover:bg-cream"
        >
          <StarIcon action="brand" size={22} />
          <span className="flex-1 text-left">安装与分享</span>
          <span className="text-muted">›</span>
        </button>
        <button
          onClick={onReminders}
          className="mb-2 flex w-full items-center gap-2 rounded-[14px] border border-line bg-card px-3 py-2.5 text-[13px] text-[#7A6129] transition-all hover:border-[#E6D3A5] hover:bg-cream"
        >
          <StarIcon action="checkin" size={22} />
          <span className="flex-1 text-left">温柔提醒</span>
          <span className="text-muted">›</span>
        </button>
        <button
          onClick={onShare}
          className="flex w-full items-center gap-2 rounded-[14px] border border-line bg-card px-3 py-2.5 text-[13px] text-[#7A6129] transition-all hover:border-[#E6D3A5] hover:bg-cream"
        >
          <StarIcon action="hug" size={22} />
          <span className="flex-1 text-left">邀请 TA 一起写</span>
          <span className="text-muted">›</span>
        </button>
        {boot && (
          <p className="mt-2 truncate px-1 text-[11px] text-muted">
            当前空间 · {boot.session.space.name}
          </p>
        )}
        <p className="title-serif mt-3 text-[13px] leading-relaxed text-[#8D8375]">
          把普通的日子
          <br />
          过得浪漫一点。
        </p>
      </div>
    </aside>
  );
}

export function MobileTopBar({ onMenu, onShare }: { onMenu: () => void; onShare: () => void }) {
  const { requestAdd, boot } = useData();
  return (
    <header className="safe-top fixed inset-x-0 top-0 z-30 flex h-[62px] items-center justify-between border-b border-line/80 bg-[#F9F5EB]/85 px-3.5 backdrop-blur-xl desk:hidden">
      <button
        onClick={onMenu}
        aria-label="打开菜单"
        className="flex h-10 w-10 items-center justify-center rounded-full text-[20px] text-ink transition-colors hover:bg-rice"
      >
        ☰
      </button>
      <button
        onClick={onShare}
        className="flex items-center gap-2 rounded-full px-2 py-1"
        aria-label="打开空间信息"
      >
        <StarIcon action="brand" size={31} />
        <span className="title-serif text-[16px] font-bold">拾光工作台</span>
      </button>
      <button
        onClick={requestAdd}
        aria-label="新增记录"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-goose text-[24px] font-light leading-none text-[#4A3A1B] shadow-tiny active:scale-95"
      >
        ＋
      </button>
      {boot && <span className="sr-only">{boot.session.space.name}</span>}
    </header>
  );
}

const BOTTOM = [
  { key: 'home', label: '首页', action: 'home' },
  { key: 'todo', label: '待办', action: 'todo' },
  { key: 'ledger', label: '记账', action: 'ledger' },
  { key: 'mood', label: '心情', action: 'mood' },
] as const;

export function MobileBottomNav({ onMore }: { onMore: () => void }) {
  const { module, setModule } = useData();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 grid h-[72px] grid-cols-5 border-t border-line bg-[#F9F5EB]/92 backdrop-blur-xl desk:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="底部导航"
    >
      {BOTTOM.map((b) => {
        const active = module === b.key;
        return (
          <button
            key={b.key}
            onClick={() => setModule(b.key as ModuleKey)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] transition-all ${
              active ? 'font-semibold text-[#9A7828]' : 'text-muted'
            }`}
          >
            <span className={active ? '-translate-y-0.5 drop-shadow-[0_3px_5px_rgba(245,200,91,0.55)]' : ''}>
              <StarIcon action={b.action} size={28} />
            </span>
            {b.label}
          </button>
        );
      })}
      <button
        onClick={onMore}
        className={`flex flex-col items-center justify-center gap-0.5 text-[11px] ${
          MODULES.slice(4).some((m) => m.key === module) ? 'font-semibold text-[#9A7828]' : 'text-muted'
        }`}
      >
        <StarIcon action="checkin" size={28} />
        更多
      </button>
    </nav>
  );
}

export function Drawer({
  open,
  onClose,
  onShare,
  onReminders,
  onInstall,
}: {
  open: boolean;
  onClose: () => void;
  onShare: () => void;
  onReminders: () => void;
  onInstall: () => void;
}) {
  const { boot } = useData();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] desk:hidden">
      <div className="absolute inset-0 bg-[#3E3424]/25 backdrop-blur-[2px]" onClick={onClose} />
      <div className="safe-top relative flex h-full w-[82vw] max-w-[290px] animate-rise flex-col border-r border-line bg-[#F7F1E4] shadow-lift">
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <div className="flex items-center gap-2.5">
            <StarIcon action="brand" size={36} />
            <div>
              <p className="title-serif text-[16px] font-bold leading-tight">拾光工作台</p>
              <p className="text-[9px] tracking-[0.14em] text-muted">SHIGUANG DAYBOOK</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="关闭菜单" className="h-9 w-9 rounded-full text-xl text-muted hover:bg-rice">
            ×
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto py-2">
          <NavList onNavigate={onClose} />
          <div className="mx-5 my-4 border-t border-line" />
          <div className="space-y-2 px-4">
            <button
              onClick={() => {
                onInstall();
                onClose();
              }}
              className="flex w-full items-center gap-2 rounded-[14px] border border-line bg-card px-3 py-2.5 text-[13px] text-[#7A6129]"
            >
              <StarIcon action="brand" size={22} />
              安装与分享
            </button>
            <button
              onClick={() => {
                onReminders();
                onClose();
              }}
              className="flex w-full items-center gap-2 rounded-[14px] border border-line bg-card px-3 py-2.5 text-[13px] text-[#7A6129]"
            >
              <StarIcon action="checkin" size={22} />
              温柔提醒
            </button>
            <button
              onClick={() => {
                onShare();
                onClose();
              }}
              className="flex w-full items-center gap-2 rounded-[14px] border border-line bg-card px-3 py-2.5 text-[13px] text-[#7A6129]"
            >
              <StarIcon action="hug" size={22} />
              邀请 TA 一起写
            </button>
            {boot && <p className="mt-3 truncate px-1 text-[11px] text-muted">{boot.session.space.name}</p>}
          </div>
        </div>
        <p className="title-serif border-t border-line px-5 py-4 text-[12px] leading-relaxed text-muted">
          把普通的日子
          <br />
          过得浪漫一点。
        </p>
      </div>
    </div>
  );
}
