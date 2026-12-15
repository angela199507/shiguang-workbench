'use client';

import { useEffect, useRef, useState } from 'react';
import StarIcon from './StarIcon';
import { useData } from './DataProvider';

/**
 * 带 ?invite=CODE 打开时，无论是否已有会话，都给一次明确的加入机会。
 * 解决「对方已有旧会话→直接进自己空间→没走加入流程→仍显示 1 人」的问题。
 */
export default function InvitePrompt() {
  const { boot, joinSpace, toast, loading } = useData();
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const closed = useRef(false);

  useEffect(() => {
    if (loading || closed.current) return;
    const invite = new URLSearchParams(window.location.search).get('invite')?.trim().toUpperCase();
    if (!invite) return;
    setCode(invite);
    // 已经在目标空间里就不再提示
    if (boot?.session.space.inviteCode.toUpperCase() === invite) return;
    setShow(true);
  }, [loading, boot?.session.space.inviteCode]);

  if (!show) return null;

  const submit = async () => {
    if (!nickname.trim()) return toast('先写个昵称，TA 才知道是谁加入啦', 'warn');
    setBusy(true);
    const ok = await joinSpace(code, nickname.trim());
    setBusy(false);
    if (ok) {
      closed.current = true;
      setShow(false);
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const skip = () => {
    closed.current = true;
    setShow(false);
    window.history.replaceState({}, '', window.location.pathname);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#2E2820]/45 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-[420px] animate-rise rounded-[26px] border border-line bg-[#FFFDF7] p-6 shadow-lift">
        <div className="flex flex-col items-center text-center">
          <StarIcon action="hug" size={72} />
          <h2 className="title-serif mt-2 text-[22px] font-bold">TA 邀请你一起写</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            输入昵称就能加入同一个空间，之后你们看到的就是同一份记录啦。
          </p>
        </div>
        <div className="mt-5 space-y-3">
          <div>
            <label className="label">怎么称呼你</label>
            <input
              className="input"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="比如：阿澈"
              maxLength={12}
              autoFocus
            />
          </div>
          <div className="rounded-[14px] bg-rice/70 px-3 py-2 text-center text-[12px] tracking-[0.12em] text-muted">
            邀请码 {code}
          </div>
        </div>
        <button className="btn-primary mt-5 w-full" onClick={submit} disabled={busy || loading}>
          {busy ? '正在汇合…' : '加入 TA 的空间 ✦'}
        </button>
        <button className="mt-3 w-full py-1 text-[12px] text-muted underline-offset-4 hover:underline" onClick={skip}>
          先不加入，我自己看看
        </button>
      </div>
    </div>
  );
}
