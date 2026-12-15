'use client';

import { useEffect, useState } from 'react';
import { DataProvider, useData } from './DataProvider';
import { Drawer, MobileBottomNav, MobileTopBar, Sidebar } from './Navigation';
import { Onboarding, SharePanel } from './Entry';
import { ErrorState, ToastHost } from './ui';
import StarIcon from './StarIcon';
import HomeView from './modules/HomeView';
import TodoView from './modules/TodoView';
import LedgerView from './modules/LedgerView';
import FitnessView from './modules/FitnessView';
import CycleView from './modules/CycleView';
import MemoView from './modules/MemoView';
import MoodView from './modules/MoodView';
import CheckinView from './modules/CheckinView';
import RemindersView from './RemindersView';
import ReminderEngine from './ReminderEngine';
import InstallShareView from './InstallShareView';
import WeChatGuide from './WeChatGuide';
import InvitePrompt from './InvitePrompt';

function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3">
      <StarIcon action="brand" size={92} className="animate-breathe" />
      <p className="title-serif text-[15px] text-muted">正在把日子收好…</p>
    </div>
  );
}

function Shell() {
  const { boot, loading, error, module, refresh } = useData();
  const [drawer, setDrawer] = useState(false);
  const [share, setShare] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setRemindersOpen(false);
    setInstallOpen(false);
  }, [module]);

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => null);
    }
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    setOnline(navigator.onLine);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (loading) return <><Loading /><WeChatGuide /></>;
  if (!boot) return <><Onboarding /><SharePanel open={share} onClose={() => setShare(false)} /><WeChatGuide /></>;

  const views = {
    home: <HomeView />,
    todo: <TodoView />,
    ledger: <LedgerView />,
    fitness: <FitnessView />,
    cycle: <CycleView />,
    memo: <MemoView />,
    mood: <MoodView />,
    checkin: <CheckinView />,
  };

  return (
    <>
      <Sidebar
        onShare={() => setShare(true)}
        onReminders={() => { setRemindersOpen(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        onInstall={() => { setInstallOpen(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
      />
      <MobileTopBar onMenu={() => setDrawer(true)} onShare={() => setShare(true)} />
      <MobileBottomNav onMore={() => setDrawer(true)} />
      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        onShare={() => setShare(true)}
        onReminders={() => setRemindersOpen(true)}
        onInstall={() => setInstallOpen(true)}
      />
      <SharePanel open={share} onClose={() => setShare(false)} />
      <ReminderEngine />
      <WeChatGuide />
      <InvitePrompt />

      {!online && (
        <div className="fixed inset-x-0 top-0 z-[70] bg-[#FFF1B9] px-4 py-1.5 text-center text-[12px] text-[#8B6A1E]">
          当前离线 · 已打开的内容仍可查看，联网后会自动同步
        </div>
      )}

      <main className="min-h-screen desk:ml-[248px]">
        <div className="mx-auto max-w-[1180px] px-3.5 pb-[104px] pt-[78px] desk:px-9 desk:pb-14 desk:pt-10">
          {error && (
            <div className="mb-4">
              <ErrorState message={error} retry={refresh} />
            </div>
          )}
          {installOpen ? (
            <InstallShareView onClose={() => setInstallOpen(false)} />
          ) : remindersOpen ? (
            <RemindersView onClose={() => setRemindersOpen(false)} />
          ) : (
            views[module]
          )}
        </div>
      </main>
      <ToastHost />
    </>
  );
}

export default function App() {
  return (
    <DataProvider>
      <Shell />
    </DataProvider>
  );
}
