'use client';

import { useEffect, useState } from 'react';
import { useData } from './DataProvider';

const DISMISS_KEY = 'shiguang-wx-guide-dismissed';

function isWeChat(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger/i.test(navigator.userAgent);
}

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

export default function WeChatGuide() {
  const { toast } = useData();
  const [show, setShow] = useState(false);
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!isWeChat()) return;
    try {
      if (sessionStorage.getItem(DISMISS_KEY)) return;
    } catch {
      /* ignore */
    }
    setShow(true);
    setUrl(window.location.href);
  }, []);

  const dismiss = () => {
    setShow(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[80] animate-rise px-3 pt-3">
      <div className="mx-auto max-w-[520px] rounded-[18px] border border-[#E6D3A5] bg-[#FFFDF6] p-4 shadow-lift">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="title-serif text-[15px] font-bold text-[#5A4B36]">在微信里没法装到桌面哦</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              点右上角 <span className="font-semibold text-[#9A7828]">···</span> → 选择
              <span className="font-semibold text-[#9A7828]">「在浏览器中打开」</span>
              ，iPhone 用 Safari、安卓用 Chrome，就能像 App 一样添加到主屏幕，图标是你们的合照。
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                className="btn-primary min-h-[40px] text-[12px]"
                onClick={() => copy(url, () => toast('网址已复制，粘贴到浏览器打开'))}
              >
                复制网址
              </button>
              <button className="px-2 py-1 text-[12px] text-muted underline-offset-4 hover:underline" onClick={dismiss}>
                知道了，先继续浏览
              </button>
            </div>
          </div>
          <button
            aria-label="关闭提示"
            onClick={dismiss}
            className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[18px] text-muted hover:bg-rice"
          >
            ×
          </button>
        </div>
        <div className="pointer-events-none absolute right-6 top-0 -translate-y-full">
          <span className="block text-[24px] leading-none text-[#FFFDF6]">▲</span>
        </div>
      </div>
    </div>
  );
}
