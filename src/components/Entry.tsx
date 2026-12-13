'use client';

import { useEffect, useState } from 'react';
import StarIcon from './StarIcon';
import { useData } from './DataProvider';
import { Modal, ToastHost } from './ui';
import { AVATAR_COLORS } from '@/lib/constants';

function copy(text: string, done: () => void) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallback());
  } else fallback();
  function fallback() {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    try {
      document.execCommand('copy');
      done();
    } catch {
      /* ignore */
    }
    document.body.removeChild(el);
  }
}

export function Onboarding() {
  const { startSpace, joinSpace, enterDemo, loading, toast } = useData();
  const [mode, setMode] = useState<'start' | 'join'>('start');
  const [nickname, setNickname] = useState('');
  const [spaceName, setSpaceName] = useState('我们的拾光');
  const [code, setCode] = useState('');
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const invite = new URLSearchParams(window.location.search).get('invite');
    if (invite) {
      setCode(invite.toUpperCase());
      setMode('join');
    }
  }, []);

  const submit = async () => {
    if (!nickname.trim()) return toast('先给自己起个昵称吧', 'warn');
    setBusy(true);
    const ok = mode === 'start'
      ? await startSpace(nickname, spaceName)
      : await joinSpace(code, nickname);
    setBusy(false);
    if (ok) toast(mode === 'start' ? '我们的小空间建好啦' : '已经和 TA 汇合啦', 'ok');
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="text-center">
          <StarIcon action="happy" size={104} className="mx-auto drop-shadow-[0_10px_16px_rgba(245,200,91,0.35)]" />
          <h1 className="title-serif mt-2 text-[32px] font-bold tracking-wide">拾光工作台</h1>
          <p className="text-[11px] tracking-[0.26em] text-muted">SHIGUANG DAYBOOK</p>
          <p className="mt-3 text-[13px] text-muted">把生活一点点收好 · 和 TA 一起</p>
        </div>

        <div className="card mt-7 p-5 sm:p-6">
          <div className="mb-5 flex rounded-full bg-rice p-1">
            {([['start', '建一个小空间'], ['join', '加入 TA 的空间']] as const).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setMode(k)}
                className={`flex-1 rounded-full py-2 text-[13px] transition-all ${
                  mode === k ? 'bg-card font-semibold text-[#8B6A1E] shadow-tiny' : 'text-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="label">怎么称呼你</label>
          <input
            className="input mb-4"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="比如：小满"
            maxLength={12}
          />

          <div className="mb-5 flex items-center gap-2">
            <span className="mr-1 text-[12px] text-muted">选个头像色</span>
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                aria-label={`选择颜色 ${c}`}
                className={`h-7 w-7 rounded-full transition-all ${color === c ? 'scale-110 ring-2 ring-[#8B6A1E] ring-offset-2' : ''}`}
                style={{ background: c }}
              />
            ))}
          </div>

          {mode === 'start' ? (
            <>
              <label className="label">空间名字（可以之后再改）</label>
              <input
                className="input"
                value={spaceName}
                onChange={(e) => setSpaceName(e.target.value)}
                placeholder="我们的拾光"
                maxLength={20}
              />
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                先自己用也可以。建好后在「邀请 TA 一起写」里拿到邀请码，对方加入后，你的记录会自动并进来。
              </p>
            </>
          ) : (
            <>
              <label className="label">TA 给你的邀请码</label>
              <input
                className="input uppercase tracking-[0.16em]"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="例如 A1B2C3D4"
                maxLength={12}
              />
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                输入昵称即可加入，加入后两个人看到同一份记录。
              </p>
            </>
          )}

          <button
            className="btn-primary mt-5 w-full"
            onClick={submit}
            disabled={busy || loading}
          >
            {busy ? '正在准备…' : mode === 'start' ? '开始记录 ✦' : '加入空间 ✦'}
          </button>

          <div className="my-5 flex items-center gap-3 text-[11px] text-muted">
            <span className="h-px flex-1 bg-line" />
            或者
            <span className="h-px flex-1 bg-line" />
          </div>
          <button
            className="btn-ghost w-full"
            onClick={enterDemo}
            disabled={loading}
          >
            <StarIcon action="mood" size={22} />
            先去示例空间逛逛
          </button>
        </div>
        <p className="mt-5 text-center text-[11px] leading-relaxed text-muted">
          所有数据保存在你自己的空间里 · 经期记录默认仅自己可见
        </p>
      </div>
      <ToastHost />
    </div>
  );
}

export function SharePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { boot, view, setView, logout, toast, refresh } = useData();
  const [busy, setBusy] = useState(false);
  const session = boot?.session;
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  const link = session ? `${base}/?invite=${session.space.inviteCode}` : '';

  const regenerate = async () => {
    if (!session || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/space/invite', { method: 'POST' });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      await refresh();
      toast('新邀请码已生成，旧码已失效');
    } catch (e: any) {
      toast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  if (!session) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="邀请 TA 一起写"
      subtitle="把邀请码或链接发给另一半，就能共用这本手账"
      action="hug"
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={async () => {
              await logout();
              onClose();
            }}
            className="text-[12px] text-muted underline-offset-4 hover:underline"
          >
            退出当前空间
          </button>
          <button className="btn-primary" onClick={onClose}>
            好啦
          </button>
        </div>
      }
    >
      <div className="mb-5 overflow-hidden rounded-[18px] border border-line">
        <img src="/icons/share-cover.png" alt="拾光工作台分享封面" className="h-32 w-full object-cover" />
      </div>

      <label className="label">邀请码</label>
      <div className="mb-3 flex gap-2">
        <div className="input flex-1 select-all text-center text-[19px] font-semibold tracking-[0.28em]">
          {session.space.inviteCode}
        </div>
        <button
          className="btn-ghost shrink-0"
          onClick={() => copy(session.space.inviteCode, () => toast('邀请码已复制'))}
        >
          复制
        </button>
      </div>

      <label className="label">邀请链接</label>
      <div className="flex gap-2">
        <div className="input flex-1 truncate text-[13px]">{link}</div>
        <button
          className="btn-ghost shrink-0"
          onClick={() => {
            if (navigator.share) {
              navigator.share({ title: '拾光工作台', text: '一起来写我们的拾光吧', url: link }).catch(() => null);
            } else {
              copy(link, () => toast('邀请链接已复制'));
            }
          }}
        >
          分享
        </button>
      </div>
      <button
        onClick={regenerate}
        disabled={busy}
        className="mt-3 text-[12px] text-muted underline-offset-4 hover:underline"
      >
        {busy ? '生成中…' : '邀请码不安全？换一个'}
      </button>

      <div className="my-5 border-t border-line" />
      <label className="label">空间成员 · {session.members.length} 人</label>
      <div className="space-y-2">
        {session.members.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-[14px] border border-line bg-[#FFFEF9] px-3 py-2">
            <div className="flex items-center gap-2.5">
              <span className="h-7 w-7 rounded-full" style={{ background: m.avatarColor }} />
              <span className="text-[13px]">{m.nickname}</span>
              {m.id === session.user.id && <span className="text-[11px] text-muted">（我）</span>}
            </div>
            <span className="text-[11px] text-muted">{m.id === session.user.id ? '空间创建者' : '成员'}</span>
          </div>
        ))}
      </div>

      <div className="my-5 border-t border-line" />
      <label className="label">看谁的记录</label>
      <div className="flex gap-2">
        <button className={`chip flex-1 ${view === 'me' ? 'chip-on' : ''}`} onClick={() => setView('me')}>
          只看我
        </button>
        <button className={`chip flex-1 ${view === 'we' ? 'chip-on' : ''}`} onClick={() => setView('we')}>
          看我们
        </button>
      </div>
    </Modal>
  );
}
