'use client';

import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import StarIcon from './StarIcon';
import { Modal } from './ui';
import { useData } from './DataProvider';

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

type Platform = 'ios' | 'android' | 'desktop';

function detectPlatform(): Platform {
  if (typeof window === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore iOS Safari
    window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}

const STEPS: Record<Platform, { name: string; icon: string; steps: string[] }> = {
  ios: {
    name: 'iPhone / iPad',
    icon: 'mood',
    steps: [
      '用 Safari 打开拾光工作台的网址（必须是 https 开头）。',
      '点屏幕底部的「分享」按钮（方框向上箭头）。',
      '往下滑，选择「添加到主屏幕」。',
      '名字保持「拾光」，点右上角「添加」。',
      '回到桌面，就能看到你们的合照图标了。',
    ],
  },
  android: {
    name: '安卓手机',
    icon: 'fitness',
    steps: [
      '用 Chrome 打开拾光工作台的网址。',
      '点右上角「⋮」菜单。',
      '选择「安装应用」或「添加到主屏幕」。',
      '确认后桌面会出现合照图标。',
    ],
  },
  desktop: {
    name: '电脑',
    icon: 'ledger',
    steps: [
      '用 Chrome 或 Edge 打开网址。',
      '点地址栏右侧的「安装」小图标。',
      '点「安装」，就可以像普通软件一样打开。',
    ],
  },
};

export default function InstallShareView({ onClose }: { onClose?: () => void }) {
  const { boot, toast, rename } = useData();
  const [qr, setQr] = useState('');
  const [renameOpen, setRenameOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [platform, setPlatform] = useState<Platform>('desktop');
  const [standalone, setStandalone] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setPlatform(detectPlatform());
    setStandalone(isStandalone());
    const url = window.location.origin;
    setOrigin(url);
  }, []);

  const inviteLink = useMemo(
    () => (boot ? `${origin}/?invite=${boot.session.space.inviteCode}` : ''),
    [boot, origin]
  );
  const isLocal = /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(origin);

  useEffect(() => {
    if (!inviteLink) return;
    QRCode.toDataURL(inviteLink, {
      width: 360,
      margin: 1,
      color: { dark: '#463F36', light: '#FFFDF7' },
    })
      .then(setQr)
      .catch(() => setQr(''));
  }, [inviteLink]);

  if (!boot) return null;
  const members = boot.session.members;
  const me = boot.session.user;
  const partner = members.find((m) => m.id !== me.id);

  return (
    <div className="mx-auto max-w-[860px]">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[24px] border border-line bg-card shadow-tiny sm:h-[86px] sm:w-[86px]">
            <StarIcon action="brand" size={62} className="sm:h-[70px] sm:w-[70px]" />
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-muted">SHIGUANG · INSTALL & SHARE</p>
            <h1 className="title-serif mt-0.5 text-[26px] font-bold sm:text-[32px]">安装与分享</h1>
            <p className="mt-1 text-[12px] text-muted">把它装进手机，再邀请那个重要的人进来。</p>
          </div>
        </div>
        {onClose && <button className="btn-ghost self-center" onClick={onClose}>← 回到手账</button>}
      </header>

      {isLocal && (
        <div className="mb-5 rounded-[16px] border border-[#F0D9D2] bg-[#FFF7F3] px-4 py-3 text-[12px] leading-relaxed text-[#9A6B62]">
          ⚠️ 当前是本机地址 <span className="font-mono">{origin}</span>，手机和另一半都无法直接打开。
          要让手机安装、分享给 TA，需要先把应用部署到公网 HTTPS 地址（见下方「先部署」）。
          同一 Wi-Fi 下想先在手机上预览，可以运行 <code className="rounded bg-white/70 px-1">npm run lan</code> 拿到局域网地址。
        </div>
      )}

      <section className="card-big mb-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 bg-[#FFF9E8] px-5 py-4">
          <div className="flex items-center gap-3">
            <StarIcon action="hug" size={38} />
            <div>
              <h2 className="title-serif text-[16px] font-semibold">邀请另一半</h2>
              <p className="mt-0.5 text-[12px] text-muted">对方打开链接、填个昵称，就能看到同一份数据。</p>
            </div>
          </div>
          <span className="rounded-full bg-goose px-3 py-1 text-[12px] font-semibold text-[#4A3A1B]">
            {members.length} / 2 人
          </span>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[200px_1fr]">
          <div className="flex flex-col items-center">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="邀请链接二维码" className="h-[180px] w-[180px] rounded-[16px] border border-line bg-card p-2" />
            ) : (
              <div className="flex h-[180px] w-[180px] items-center justify-center rounded-[16px] border border-dashed border-line text-[12px] text-muted">
                二维码生成中…
              </div>
            )}
            <p className="mt-2 text-center text-[11px] text-muted">手机扫码加入</p>
          </div>
          <div className="min-w-0 space-y-4">
            <div>
              <label className="label">邀请码</label>
              <div className="flex gap-2">
                <div className="input flex-1 select-all text-center text-[19px] font-semibold tracking-[0.28em]">
                  {boot.session.space.inviteCode}
                </div>
                <button
                  className="btn-ghost shrink-0"
                  onClick={() => copy(boot.session.space.inviteCode, () => toast('邀请码已复制'))}
                >
                  复制
                </button>
              </div>
            </div>
            <div>
              <label className="label">邀请链接</label>
              <div className="flex gap-2">
                <div className="input flex-1 truncate text-[13px]">{inviteLink}</div>
                <button
                  className="btn-ghost shrink-0"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({ title: '拾光工作台', text: '一起来写我们的拾光吧', url: inviteLink }).catch(() => null);
                    } else {
                      copy(inviteLink, () => toast('邀请链接已复制'));
                    }
                  }}
                >
                  分享
                </button>
              </div>
            </div>
            <div>
              <label className="label">当前成员</label>
              <div className="space-y-2">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center gap-2 rounded-[14px] border border-line bg-[#FFFEF9] px-3 py-2 text-[13px]">
                    <span className="h-6 w-6 rounded-full" style={{ background: m.avatarColor }} />
                    <span>{m.nickname}</span>
                    {m.id === me.id ? (
                      <button
                        onClick={() => { setNewName(m.nickname); setRenameOpen(true); }}
                        className="ml-auto text-[11px] text-[#9A7828] underline-offset-4 hover:underline"
                      >
                        修改昵称
                      </button>
                    ) : (
                      <span className="ml-auto text-[11px] text-muted">另一半</span>
                    )}
                  </div>
                ))}
                {!partner && (
                  <p className="text-[12px] text-muted">还没有另一半加入。把上面的链接发给 TA 就好。</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="card-big mb-5 border border-[#D8E8D5] bg-[#F7FBF5] p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <StarIcon action="hug" size={38} className="shrink-0" />
          <div className="min-w-0">
            <h2 className="title-serif text-[16px] font-semibold">发给微信里的 TA</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-[#6A5F52]">
              直接把上面的邀请链接发到微信聊天就行，会显示「拾光工作台」和你们的合照封面。
              但**微信内置浏览器不能把网页装到桌面**——TA 收到后点右上角 <span className="font-semibold">···</span> →
              <span className="font-semibold">「在浏览器中打开」</span>，iPhone 用 Safari、安卓用 Chrome，再添加到主屏幕。
            </p>
            <button
              className="btn-ghost mt-3 min-h-[40px] text-[12px]"
              onClick={() => copy(inviteLink, () => toast('邀请链接已复制，去微信粘贴给 TA 吧'))}
            >
              复制邀请链接
            </button>
          </div>
        </div>
      </section>

      <section className="card mb-5 p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="title-serif text-[16px] font-semibold">怎么装到手机上</h2>
          {standalone && (
            <span className="rounded-full bg-[#E7F2E3] px-3 py-1 text-[11px] text-[#61835C]">✓ 已经以 App 形式打开</span>
          )}
        </div>
        <div className="mb-4 flex gap-2">
          {(['ios', 'android', 'desktop'] as Platform[]).map((p) => (
            <button
              key={p}
              onClick={() => setPlatform(p)}
              className={`chip flex-1 ${platform === p ? 'chip-on' : ''}`}
            >
              {STEPS[p].name}
            </button>
          ))}
        </div>
        <div className="flex gap-3 rounded-[16px] bg-rice/70 p-4">
          <StarIcon action={STEPS[platform].icon} size={40} className="shrink-0" />
          <ol className="space-y-1.5 text-[12px] leading-relaxed text-[#6A5F52]">
            {STEPS[platform].steps.map((s, i) => (
              <li key={i}><span className="mr-1 font-semibold text-[#9A7828]">{i + 1}.</span>{s}</li>
            ))}
          </ol>
        </div>
        <p className="mt-3 text-[11px] text-muted">
          图标就是你们选的合照。iPhone 需要用 Safari 打开，微信内置浏览器不支持添加到主屏幕。
        </p>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="title-serif mb-3 text-[16px] font-semibold">以后想改、想优化怎么办</h2>
        <div className="space-y-2 text-[12px] leading-relaxed text-[#6A5F52]">
          <p>✓ 随时在这里把需求告诉我，我直接改代码，本地开发会自动热更新。</p>
          <p>✓ 已部署的版本：代码推送到仓库后，平台会自动重新构建；数据库文件挂在持久化目录，记录不会丢。</p>
          <p>✓ 换照片、改提醒时间、加字段、改界面都可以；改完重新打开就是新版，无需重装。</p>
          <p>✓ 手机已经添加到主屏幕的图标不用删，PWA 会在下次打开时自动更新到新版本。</p>
        </div>
      </section>

      <Modal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="改个昵称"
        subtitle="改完两边看到的记录归属都会更新。"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setRenameOpen(false)}>取消</button>
            <button
              className="btn-primary min-w-[120px]"
              disabled={renaming}
              onClick={async () => {
                if (renaming) return;
                setRenaming(true);
                const ok = await rename(newName);
                setRenaming(false);
                if (ok) setRenameOpen(false);
              }}
            >
              {renaming ? '正在保存…' : '保存修改'}
            </button>
          </>
        }
      >
        <label className="label">你的昵称</label>
        <input
          className="input"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          maxLength={12}
          placeholder="比如：小满"
        />
        <p className="mt-2 text-[11px] text-muted">最多 12 个字，TA 那边会同步显示。</p>
      </Modal>
    </div>
  );
}
