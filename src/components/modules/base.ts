'use client';

import { useEffect, useMemo, useState } from 'react';
import { useData } from '../DataProvider';
import type { ModuleKey, RecordItem } from '@/lib/types';

export function useModuleBase(module: ModuleKey) {
  const data = useData();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState<{ open: boolean; record: RecordItem | null }>({
    open: false,
    record: null,
  });
  const [deleting, setDeleting] = useState<RecordItem | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data.addSignal > 0) setEditing({ open: true, record: null });
  }, [data.addSignal]);

  const records = useMemo(() => {
    let list = data.boot?.records.filter((r) => r.module === module) || [];
    if (data.view === 'me') {
      list = list.filter((r) => r.userId === data.boot?.session.user.id);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((r) => `${r.title} ${r.content} ${JSON.stringify(r.meta)}`.toLowerCase().includes(q));
    }
    return list;
  }, [data.boot, data.view, module, search]);

  const add = () => setEditing({ open: true, record: null });
  const edit = (r: RecordItem) => setEditing({ open: true, record: r });
  const close = () => setEditing({ open: false, record: null });

  const confirmDelete = async () => {
    if (!deleting || busy) return;
    setBusy(true);
    const ok = await data.removeRecord(deleting.id);
    setBusy(false);
    if (ok) setDeleting(null);
  };

  return {
    ...data,
    search,
    setSearch,
    filter,
    setFilter,
    records,
    editing,
    edit,
    add,
    close,
    deleting,
    setDeleting,
    busy,
    confirmDelete,
  };
}

export type ModuleBase = ReturnType<typeof useModuleBase>;
