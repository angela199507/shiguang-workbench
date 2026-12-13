/**
 * 把真人照片合成进星星人身体，生成全站图标。
 *
 * 用法：
 *   node scripts/gen-photo-assets.mjs --me /绝对路径/我的照片.jpg --ta /绝对路径/TA的照片.jpg
 *   可选 --couple /绝对路径/合照.jpg --me-focus 0.5,0.4 --ta-focus 0.5,0.4
 *
 * 只会读取你通过参数明确指定的文件。
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { buildSvg, COVER_BASE } from './gen-assets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STAR_DIR = path.join(ROOT, 'public/stars');
const ICON_DIR = path.join(ROOT, 'public/icons');
const BACKUP = path.join(STAR_DIR, 'original-svg');
fs.mkdirSync(STAR_DIR, { recursive: true });
fs.mkdirSync(ICON_DIR, { recursive: true });
fs.mkdirSync(BACKUP, { recursive: true });

function args() {
  const out = {};
  const raw = process.argv.slice(2);
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].startsWith('--') && raw[i + 1] && !raw[i + 1].startsWith('--')) {
      out[raw[i].slice(2)] = raw[++i];
    }
  }
  return out;
}

const opts = args();
const missing = ['me', 'ta'].filter((k) => !opts[k]);
if (missing.length) {
  console.error('缺少参数：' + missing.map((k) => `--${k} <照片路径>`).join(' '));
  process.exit(1);
}

for (const key of ['me', 'ta', 'couple']) {
  if (!opts[key]) continue;
  const p = path.resolve(opts[key]);
  if (!fs.existsSync(p)) {
    console.error(`找不到文件：${p}`);
    process.exit(1);
  }
  if (/\.heic$/i.test(p)) {
    console.error('暂不支持 HEIC，请先把照片导出为 JPG 或 PNG 再试：' + p);
    process.exit(1);
  }
  opts[key] = p;
}

const parseFocus = (s, fallback) => {
  if (!s) return fallback;
  const [x, y] = s.split(',').map(Number);
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : fallback;
};
const ME_FOCUS = parseFocus(opts['me-focus'], [0.5, 0.42]);
const TA_FOCUS = parseFocus(opts['ta-focus'], [0.5, 0.42]);
const COUPLE_FOCUS = parseFocus(opts['couple-focus'], [0.5, 0.45]);

const parseCrop = (s) => {
  if (!s) return null;
  const [left, top, width, height] = s.split(',').map(Number);
  return [left, top, width, height].every(Number.isFinite)
    ? { left, top, width, height }
    : null;
};
const ME_CROP = parseCrop(opts['me-crop']);
const TA_CROP = parseCrop(opts['ta-crop']);
const COUPLE_CROP = parseCrop(opts['couple-crop']);

/** 按自定义裁切框 / 焦点 / 自动取景裁出圆形头像 */
async function circleAvatar(file, [fx, fy], crop = null, attention = false) {
  const mask = Buffer.from(
    '<svg width="240" height="240" viewBox="0 0 240 240"><circle cx="120" cy="120" r="117" fill="white"/></svg>'
  );
  let pipeline = sharp(file);
  if (crop) {
    pipeline = pipeline.extract(crop);
  } else if (!attention) {
    const meta = await sharp(file).metadata();
    const side = Math.max(80, Math.round(Math.min(meta.width, meta.height) * 0.64));
    const left = Math.max(0, Math.min(meta.width - side, Math.round(meta.width * fx - side / 2)));
    const top = Math.max(0, Math.min(meta.height - side, Math.round(meta.height * fy - side / 2)));
    pipeline = pipeline.extract({ left, top, width: side, height: side });
  }
  return pipeline
    .resize(240, 240, { fit: 'cover', ...(attention ? { position: 'attention' } : {}) })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

const avatars = {
  me: await circleAvatar(opts.me, ME_FOCUS, ME_CROP),
  ta: await circleAvatar(opts.ta, TA_FOCUS, TA_CROP),
};
if (opts.couple) {
  avatars.couple = await circleAvatar(
    opts.couple, COUPLE_FOCUS, COUPLE_CROP, process.argv.includes('--couple-attention')
  );
}

// 两人交替：首页 / 记账 / 备忘录 / 打卡用「我」，待办 / 健身 / 经期 / 心情用「TA」
const OWNER = {
  home: 'me', ledger: 'me', memo: 'me', checkin: 'me',
  todo: 'ta', fitness: 'ta', cycle: 'ta', mood: 'ta',
  brand: avatars.couple ? 'couple' : 'me',
  happy: avatars.couple ? 'couple' : 'ta',
  hug: avatars.couple ? 'couple' : 'me',
};

const SIZE = 512;
const FACE_X = (60 / 120) * SIZE;
const FACE_Y = (56 / 120) * SIZE;

/** 把头像 + 动作配件合成到星星人身体上 */
async function makeIcon(action, person, { withBg = false, size = SIZE } = {}) {
  const base = await sharp(Buffer.from(buildSvg(action, { withBg, layer: 'base' })))
    .resize(SIZE, SIZE).png().toBuffer();
  const front = await sharp(Buffer.from(buildSvg(action, { layer: 'front' })))
    .resize(SIZE, SIZE).png().toBuffer();
  const ring = Buffer.from(
    '<svg width="164" height="164" viewBox="0 0 164 164"><circle cx="82" cy="82" r="79" fill="#FFFDF7"/></svg>'
  );
  const avatar = await sharp(avatars[person]).resize(150, 150).png().toBuffer();
  const composed = await sharp(base)
    .composite([
      { input: ring, left: Math.round(FACE_X - 82), top: Math.round(FACE_Y - 82) },
      { input: avatar, left: Math.round(FACE_X - 75), top: Math.round(FACE_Y - 75) },
      { input: front, left: 0, top: 0 },
    ])
    .png()
    .toBuffer();
  // sharp 在 composite 后直接 resize 会报尺寸错误，拆成两步管线
  return sharp(composed).resize(size, size).png().toBuffer();
}

// 备份原矢量图，方便随时切回
for (const action of Object.keys(OWNER)) {
  const svg = path.join(STAR_DIR, `${action}.svg`);
  if (fs.existsSync(svg) && !fs.existsSync(path.join(BACKUP, `${action}.svg`))) {
    fs.copyFileSync(svg, path.join(BACKUP, `${action}.svg`));
  }
}

for (const [action, person] of Object.entries(OWNER)) {
  const png = await makeIcon(action, person);
  await sharp(png).toFile(path.join(STAR_DIR, `${action}.png`));
}

// PWA / Apple / favicon
for (const [name, size] of [
  ['icon-192.png', 192], ['icon-512.png', 512],
  ['apple-touch-icon.png', 180], ['favicon-32.png', 32],
]) {
  await sharp(await makeIcon('brand', OWNER.brand, { withBg: true, size }))
    .toFile(path.join(ICON_DIR, name));
}

// 分享封面
const coverStar = await makeIcon('happy', OWNER.happy, { size: 360 });
await sharp(Buffer.from(COVER_BASE))
  .composite([{ input: coverStar, left: 20, top: 135 }])
  .png()
  .toFile(path.join(ICON_DIR, 'share-cover.png'));

// 切换前端读取扩展名，并刷新 Service Worker 缓存
const starComponent = path.join(ROOT, 'src/components/StarIcon.tsx');
fs.writeFileSync(
  starComponent,
  fs.readFileSync(starComponent, 'utf8').replace(/export const ASSET_EXT = '[^']+';/, "export const ASSET_EXT = 'png';")
);
const sw = path.join(ROOT, 'public/sw.js');
fs.writeFileSync(
  sw,
  fs.readFileSync(sw, 'utf8')
    .replace(/shiguang-shell-v\d+(-photo)*/, 'shiguang-shell-v2-photo')
    .replace(/\/stars\/([a-z-]+)\.svg/g, '/stars/$1.png')
);

console.log(`✓ 已生成 ${Object.keys(OWNER).length} 个照片版星星人图标 → public/stars/*.png`);
console.log('✓ 已更新 PWA 图标、分享封面、StarIcon 扩展名与 Service Worker 缓存');
console.log('  矢量原图备份在 public/stars/original-svg/，运行 npm run assets 可切回');
