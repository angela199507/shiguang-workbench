'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  Bootstrap,
  CheckinItem,
  ModuleKey,
  RecordInputLike,
  ToastMsg,
} from '@/lib/types';
import { MODULES } from '@/lib/constants';

export type ViewMode = 'me' | 'we';

interface Ctx {
  boot: Bootstrap | null;
  loading: boolean;
  error: string;
  module: ModuleKey;
  setModule: (m: ModuleKey) => void;
  addSignal: number;
  requestAdd: () => void;
  view: ViewMode;
  setView: (v: ViewMode) => void;
  toasts: ToastMsg[];
  toast: (text: string, tone?: ToastMsg['tone']) => void;
  dismissToast: (id: number) => void;
  refresh: () => Promise<void>;
  createRecord: (payload: RecordInputLike) => Promise<boolean>;
  updateRecord: (id: number, payload: RecordInputLike) => Promise<boolean>;
  removeRecord: (id: number) => Promise<boolean>;
  toggleStatus: (id: number, done: boolean) => Promise<boolean>;
  addCheckinItem: (name: string, iconAction: string) => Promise<boolean>;
  editCheckinItem: (id: number, patch: Partial<CheckinItem>) => Promise<boolean>;
  removeCheckinItem: (id: number) => Promise<boolean>;
  sendHug: () => Promise<void>;
  enterDemo: () => Promise<void>;
  startSpace: (nickname: string, spaceName: string) => Promise<boolean>;
  joinSpace: (code: string, nickname: string) => Promise<boolean>;
  rename: (nickname: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const DataCtx = createContext<Ctx | null>(null);

async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.ok) throw new Error(json.error || '网络开小差了，请再试一次');
  return json.data as T;
}

let toastSeq = 0;

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [boot, setBoot] = useState<Bootstrap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [module, setModuleState] = useState<ModuleKey>('home');
  const [addSignal, setAddSignal] = useState(0);
  const requestAdd = useCallback(() => setAddSignal((s) => s + 1), []);
  const [view, setViewState] = useState<ViewMode>('we');
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const refreshLock = useRef(false);

  const toast = useCallback((text: string, tone: ToastMsg['tone'] = 'ok') => {
    const id = ++toastSeq;
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const refresh = useCallback(async () => {
    if (refreshLock.current) return;
    refreshLock.current = true;
    try {
      const data = await api<Bootstrap>('/api/bootstrap');
      setBoot(data.session ? data : null);
      setError('');
    } catch (e: any) {
      setError(e.message || '加载失败');
    } finally {
      setLoading(false);
      refreshLock.current = false;
    }
  }, []);

  useEffect(() => {
    const savedView = window.localStorage.getItem('sg-view') as ViewMode | null;
    if (savedView === 'me' || savedView === 'we') setViewState(savedView);
    const params = new URLSearchParams(window.location.search);
    const m = params.get('m');
    if (m && MODULES.some((x) => x.key === m)) setModuleState(m as ModuleKey);
    refresh();
  }, [refresh]);

  const setModule = useCallback((m: ModuleKey) => {
    setModuleState(m);
    const url = new URL(window.location.href);
    url.searchParams.set('m', m);
    window.history.replaceState(null, '', url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setView = useCallback((v: ViewMode) => {
    setViewState(v);
    window.localStorage.setItem('sg-view', v);
  }, []);

  const createRecord = useCallback(
    async (payload: RecordInputLike) => {
      try {
        await api('/api/records', { method: 'POST', body: JSON.stringify(payload) });
        await refresh();
        toast('收好啦，已记下 ✦');
        return true;
      } catch (e: any) {
        toast(e.message, 'err');
        return false;
      }
    },
    [refresh, toast]
  );

  const updateRecord = useCallback(
    async (id: number, payload: RecordInputLike) => {
      try {
        await api(`/api/records/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        await refresh();
        toast('已经改好啦');
        return true;
      } catch (e: any) {
        toast(e.message, 'err');
        return false;
      }
    },
    [refresh, toast]
  );

  const removeRecord = useCallback(
    async (id: number) => {
      const snapshot = boot;
      try {
        await api(`/api/records/${id}`, { method: 'DELETE' });
        await refresh();
        toast('这条已经清理掉了');
        return true;
      } catch (e: any) {
        setBoot(snapshot);
        toast(`删除失败，已恢复原数据：${e.message}`, 'err');
        return false;
      }
    },
    [boot, refresh, toast]
  );

  const toggleStatus = useCallback(
    async (id: number, done: boolean) => {
      const snapshot = boot;
      const nextStatus = done ? 'done' : 'active';
      setBoot((b) =>
        b
          ? {
              ...b,
              records: b.records.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)),
            }
          : b
      );
      try {
        await api(`/api/records/${id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        });
        await refresh();
        toast(done ? '完成一件，真棒 ✦' : '已放回待办里');
        return true;
      } catch (e: any) {
        setBoot(snapshot);
        toast(`操作失败，已恢复：${e.message}`, 'err');
        return false;
      }
    },
    [boot, refresh, toast]
  );

  const addCheckinItem = useCallback(
    async (name: string, iconAction: string) => {
      try {
        await api('/api/checkin-items', { method: 'POST', body: JSON.stringify({ name, iconAction }) });
        await refresh();
        toast('新的打卡项加好啦');
        return true;
      } catch (e: any) {
        toast(e.message, 'err');
        return false;
      }
    },
    [refresh, toast]
  );

  const editCheckinItem = useCallback(
    async (id: number, patch: Partial<CheckinItem>) => {
      try {
        await api(`/api/checkin-items/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
        await refresh();
        toast('打卡项已更新');
        return true;
      } catch (e: any) {
        toast(e.message, 'err');
        return false;
      }
    },
    [refresh, toast]
  );

  const removeCheckinItem = useCallback(
    async (id: number) => {
      try {
        await api(`/api/checkin-items/${id}`, { method: 'DELETE' });
        await refresh();
        toast('打卡项已删除');
        return true;
      } catch (e: any) {
        toast(e.message, 'err');
        return false;
      }
    },
    [refresh, toast]
  );

  const sendHug = useCallback(async () => {
    try {
      await api('/api/hugs', { method: 'POST' });
      await refresh();
      toast('抱抱送到啦 🫂');
    } catch (e: any) {
      toast(e.message, 'err');
    }
  }, [refresh, toast]);

  const enterDemo = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<Bootstrap>('/api/session/demo', { method: 'POST' });
      setBoot(data);
      toast('欢迎来到示例空间');
    } catch (e: any) {
      toast(e.message, 'err');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const startSpace = useCallback(
    async (nickname: string, spaceName: string) => {
      try {
        const data = await api<Bootstrap>('/api/session', {
          method: 'POST',
          body: JSON.stringify({ nickname, spaceName }),
        });
        setBoot(data);
        toast('空间建好啦，把邀请码发给 TA 吧');
        return true;
      } catch (e: any) {
        toast(e.message, 'err');
        return false;
      }
    },
    [toast]
  );

  const joinSpace = useCallback(
    async (code: string, nickname: string) => {
      try {
        const data = await api<Bootstrap>('/api/session', {
          method: 'PATCH',
          body: JSON.stringify({ code, nickname }),
        });
        setBoot(data);
        toast('加入成功，以后就是我们一起的拾光啦');
        return true;
      } catch (e: any) {
        toast(e.message, 'err');
        return false;
      }
    },
    [toast]
  );

  const rename = useCallback(
    async (nickname: string) => {
      try {
        await api('/api/user', { method: 'PATCH', body: JSON.stringify({ nickname }) });
        await refresh();
        toast('新昵称已经记下啦');
        return true;
      } catch (e: any) {
        toast(e.message, 'err');
        return false;
      }
    },
    [refresh, toast]
  );

  const logout = useCallback(async () => {
    await api('/api/session', { method: 'DELETE' }).catch(() => null);
    setBoot(null);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      boot,
      loading,
      error,
      module,
      setModule,
      addSignal,
      requestAdd,
      view,
      setView,
      toasts,
      toast,
      dismissToast,
      refresh,
      createRecord,
      updateRecord,
      removeRecord,
      toggleStatus,
      addCheckinItem,
      editCheckinItem,
      removeCheckinItem,
      sendHug,
      enterDemo,
      startSpace,
      joinSpace,
      rename,
      logout,
    }),
    [
      boot, loading, error, module, setModule, addSignal, requestAdd, view, setView, toasts, toast, dismissToast,
      refresh, createRecord, updateRecord, removeRecord, toggleStatus,
      addCheckinItem, editCheckinItem, removeCheckinItem, sendHug,
      enterDemo, startSpace, joinSpace, rename, logout,
    ]
  );

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData() {
  const ctx = useContext(DataCtx);
  if (!ctx) throw new Error('useData 必须在 DataProvider 内使用');
  return ctx;
}
