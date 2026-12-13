/**
 * 拾光工作台 · 星星人视觉资产生成器
 * 生成统一画风的 8 个功能动作 + 品牌 / 开心 / 抱抱形象，并导出 PWA PNG 图标。
 * 运行：npm run assets
 *
 * 如需换成你自己的星星人图片：把同名文件替换为 PNG/JPG 即可，
 * 组件读取路径为 /stars/<action>.svg（扩展名见 src/components/StarIcon.tsx 的 ASSET_EXT）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STAR_DIR = path.join(ROOT, 'public/stars');
const ICON_DIR = path.join(ROOT, 'public/icons');
fs.mkdirSync(STAR_DIR, { recursive: true });
fs.mkdirSync(ICON_DIR, { recursive: true });

const INK = '#5A4B36';
const SHADOW = '#B98A2E';

export function starPath(cx, cy, R, r, n = 5, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 === 0 ? R : r;
    const a = rot + (i * Math.PI) / n;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)} ${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

function face({ eyes = 'open', mouth = 'smile' } = {}) {
  let e = '';
  if (eyes === 'open') {
    e = `<ellipse cx="49.5" cy="55" rx="3.1" ry="3.7" fill="${INK}"/><ellipse cx="70.5" cy="55" rx="3.1" ry="3.7" fill="${INK}"/>`;
  } else if (eyes === 'sleepy') {
    e = `<path d="M45.5 56 q4 4.5 8 0 M66.5 56 q4 4.5 8 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  } else if (eyes === 'happy') {
    e = `<path d="M45 57 q4.5 -5 9 0 M66 57 q4.5 -5 9 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  } else if (eyes === 'focus') {
    e = `<ellipse cx="49.5" cy="55" rx="2.6" ry="3.4" fill="${INK}"/><ellipse cx="70.5" cy="55" rx="2.6" ry="3.4" fill="${INK}"/><path d="M44 47 l9 3 M76 47 l-9 3" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
  }

  let m = '';
  if (mouth === 'smile') {
    m = `<path d="M53 66 q7 7 14 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  } else if (mouth === 'open') {
    m = `<path d="M51 65 q9 12 18 0 z" fill="${INK}"/><path d="M55 69 q5 3 10 0 z" fill="#F1A6A2"/>`;
  } else if (mouth === 'soft') {
    m = `<path d="M55 67 q5 4 10 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  }

  return `${e}<ellipse cx="40" cy="63" rx="5.4" ry="3" fill="#F0A9A2" opacity="0.5"/><ellipse cx="80" cy="63" rx="5.4" ry="3" fill="#F0A9A2" opacity="0.5"/>${m}`;
}

export const ACTIONS = {
  home: {
    back: `<ellipse cx="60" cy="105" rx="27" ry="4.5" fill="${SHADOW}" opacity="0.13"/>
           <path d="M48 89 q-1 12 -10 13 M72 89 q1 12 10 13" stroke="#E3AC43" stroke-width="6.5" fill="none" stroke-linecap="round"/>
           <path d="M31 68 q-9 8 -3 15 M89 68 q9 8 3 15" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'open', mouth: 'smile' },
    front: '',
  },
  todo: {
    back: `<path d="M31 69 q-12 -8 -8 -19 M89 69 q12 -8 8 -19" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'focus', mouth: 'soft' },
    front: `<path d="M35 41 q25 -15 50 0" stroke="#E8897A" stroke-width="7" fill="none" stroke-linecap="round"/>
            <path d="M84 41 q7 4 10 10 M84 41 q9 -1 13 3" stroke="#E8897A" stroke-width="5" fill="none" stroke-linecap="round"/>
            <text x="60" y="37" text-anchor="middle" font-size="9" font-family="sans-serif" font-weight="700" fill="#FFFDF7">加油</text>`,
  },
  ledger: {
    back: `<path d="M32 72 q-8 10 -2 17 M88 70 q10 8 6 18" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'open', mouth: 'smile' },
    front: `<g stroke="#6B5B45" stroke-width="2.4" fill="rgba(255,255,255,0.42)">
              <circle cx="48" cy="55" r="9"/><circle cx="72" cy="55" r="9"/>
              <path d="M57 55 q3 -3 6 0" fill="none"/>
              <path d="M39 53 l-8 -3 M81 53 l8 -3" fill="none"/>
            </g>
            <g transform="rotate(28 94 82)"><rect x="91" y="66" width="5" height="21" rx="2.5" fill="#8FA9B5"/><path d="M91 87 l2.5 6 2.5 -6 z" fill="#6B5B45"/></g>`,
  },
  fitness: {
    back: `<path d="M49 90 l-2 13 M71 90 l2 13" stroke="#E3AC43" stroke-width="6.5" fill="none" stroke-linecap="round"/>
           <path d="M30 67 q-13 -13 -9 -25 M90 67 q13 -13 9 -25" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'happy', mouth: 'open' },
    front: `<g transform="rotate(-18 20 42)"><rect x="10" y="38" width="20" height="6" rx="3" fill="#94A8AE"/><rect x="6" y="33" width="5" height="16" rx="2" fill="#788F97"/><rect x="29" y="33" width="5" height="16" rx="2" fill="#788F97"/></g>`,
  },
  cycle: {
    back: `<path d="M49 90 q-1 11 -9 13 M71 90 q1 11 9 13" stroke="#E3AC43" stroke-width="6.5" fill="none" stroke-linecap="round"/>
           <path d="M30 71 q-8 7 -3 13" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'sleepy', mouth: 'soft' },
    front: `<path d="M90 80 q5 -17 -12 -19" stroke="#E3AC43" stroke-width="7" fill="none" stroke-linecap="round"/>
            <circle cx="78" cy="61" r="7.5" fill="#FFD97A" stroke="#E3AC43" stroke-width="2"/>
            <path d="M102 30 q5 6 0 12 q-5 -6 0 -12 z" fill="#D9CDE8" opacity="0.9"/>
            <path d="M110 20 q3 4 0 8 q-3 -4 0 -8 z" fill="#D9CDE8" opacity="0.7"/>`,
  },
  memo: {
    back: `<path d="M31 70 q-8 9 -2 16 M89 70 q8 9 2 16" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'focus', mouth: 'smile' },
    front: `<g transform="rotate(-9 78 88)"><rect x="58" y="72" width="38" height="30" rx="5" fill="#FFFDF7" stroke="#EEE4D2" stroke-width="2"/><path d="M64 80 h24 M64 87 h18 M64 94 h21" stroke="#D9CBB2" stroke-width="2" stroke-linecap="round"/></g>
            <g transform="rotate(34 46 78)"><rect x="43" y="61" width="6" height="25" rx="3" fill="#F0C15C"/><path d="M43 86 l3 6 3 -6 z" fill="#6B5B45"/></g>`,
  },
  mood: {
    back: `<path d="M30 66 q-14 4 -17 -6 M90 66 q14 4 17 -6" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>
           <path d="M48 90 l-2 12 M72 90 l2 12" stroke="#E3AC43" stroke-width="6.5" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'happy', mouth: 'open' },
    front: `<g fill="#F5C85B"><path d="M18 28 l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4 z"/><path d="M103 28 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8 z"/></g>`,
  },
  checkin: {
    back: `<path d="M31 70 q-8 8 -2 14 M89 70 q8 8 2 14" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'happy', mouth: 'smile' },
    front: `<g transform="rotate(-5 60 86)"><rect x="42" y="71" width="36" height="30" rx="6" fill="#FFFDF7" stroke="#E7D9BF" stroke-width="2"/><path d="M50 84 l5 5 10 -11" stroke="#8FB58D" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
            <path d="M38 74 q-4 10 5 14 M82 74 q4 10 -5 14" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  },
  brand: {
    back: `<ellipse cx="60" cy="105" rx="27" ry="4.5" fill="${SHADOW}" opacity="0.13"/>
           <path d="M48 89 q-1 12 -10 13 M72 89 q1 12 10 13" stroke="#E3AC43" stroke-width="6.5" fill="none" stroke-linecap="round"/>
           <path d="M31 68 q-9 8 -3 15 M89 68 q9 8 3 15" stroke="#E3AC43" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'open', mouth: 'smile' },
    front: `<path d="M18 26 l2 4.6 4.6 2 -4.6 2 -2 4.6 -2 -4.6 -4.6 -2 4.6 -2 z" fill="#F5C85B"/>`,
  },
  happy: {
    back: `<path d="M26 64 q-15 3 -19 -9 M94 64 q15 3 19 -9" stroke="#E3AC43" stroke-width="6.5" fill="none" stroke-linecap="round"/>
           <path d="M47 91 l-4 12 M73 91 l4 12" stroke="#E3AC43" stroke-width="7" fill="none" stroke-linecap="round"/>
           <ellipse cx="60" cy="107" rx="30" ry="5" fill="${SHADOW}" opacity="0.12"/>`,
    face: { eyes: 'happy', mouth: 'open' },
    front: `<g fill="#F5C85B">
              <path d="M14 24 l3 6.5 6.5 3 -6.5 3 -3 6.5 -3 -6.5 -6.5 -3 6.5 -3 z"/>
              <path d="M106 20 l2.4 5.2 5.2 2.4 -5.2 2.4 -2.4 5.2 -2.4 -5.2 -5.2 -2.4 5.2 -2.4 z"/>
              <circle cx="24" cy="52" r="2.6"/><circle cx="99" cy="44" r="2.2"/>
            </g>`,
  },
  hug: {
    back: `<path d="M49 90 q-1 12 -10 13 M71 90 q1 12 10 13" stroke="#E3AC43" stroke-width="6.5" fill="none" stroke-linecap="round"/>`,
    face: { eyes: 'happy', mouth: 'smile' },
    front: `<path d="M34 66 q-6 16 12 22 M86 66 q6 16 -12 22" stroke="#E3AC43" stroke-width="7" fill="none" stroke-linecap="round"/>
            <path d="M60 87 c-13 -8 -17 -14 -17 -19 c0 -5 6 -8 10 -5 c3 2 5 5 7 7 c2 -2 4 -5 7 -7 c4 -3 10 0 10 5 c0 5 -4 11 -17 19 z" fill="#F0A9A2" opacity="0.92"/>`,
  },
};

export function buildSvg(action, { withBg = false, layer = 'all' } = {}) {
  const cfg = ACTIONS[action] || ACTIONS.brand;
  const body = starPath(60, 58, 38, 18.5);
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="星星人 ${action}">
  <defs>
    <linearGradient id="body" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0" stop-color="#FFDE86"/><stop offset="0.55" stop-color="#F7C85C"/><stop offset="1" stop-color="#EEB443"/>
    </linearGradient>
    <filter id="drop" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="3.5" stdDeviation="3" flood-color="${SHADOW}" flood-opacity="0.24"/>
    </filter>
  </defs>`;
  if (layer === 'front') return `${head}${cfg.front}</svg>`;
  return `${head}
  ${withBg ? `<rect width="120" height="120" rx="30" fill="#FFFAF0"/>` : ''}
  ${cfg.back}
  <path d="${body}" fill="url(#body)" stroke="url(#body)" stroke-width="11" stroke-linejoin="round" filter="url(#drop)"/>
  <ellipse cx="45" cy="37" rx="10" ry="5" fill="#FFF6D8" opacity="0.55" transform="rotate(-24 45 37)"/>
  ${layer === 'base' ? '' : face(cfg.face)}
  ${layer === 'base' ? '' : cfg.front}
</svg>`;
}

export { SHADOW, INK };

export const COVER_BASE = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F9F5EB"/><stop offset="1" stop-color="#FFF6DC"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1010" cy="120" r="190" fill="#FFF1B9" opacity="0.55"/>
  <circle cx="140" cy="560" r="120" fill="#FFF8DE" opacity="0.8"/>
  <text x="390" y="250" font-family="PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif" font-size="86" font-weight="700" fill="#463F36">拾光工作台</text>
  <text x="396" y="296" font-family="sans-serif" font-size="20" letter-spacing="7" fill="#BDAF98">SHIGUANG DAYBOOK</text>
  <text x="394" y="372" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="40" fill="#8D8375">把生活一点点收好</text>
  <text x="396" y="424" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="24" fill="#A79B8A">两个人一起写的电子手账</text>
  <rect x="396" y="466" width="180" height="6" rx="3" fill="#F5C85B"/>
</svg>`;

export async function generateDefault() {
  for (const action of Object.keys(ACTIONS)) {
    fs.writeFileSync(path.join(STAR_DIR, `${action}.svg`), buildSvg(action), 'utf8');
  }
  fs.writeFileSync(path.join(STAR_DIR, 'starlight.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 1 l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6z" fill="#F5C85B"/></svg>`, 'utf8');
  console.log(`✓ 已生成 ${Object.keys(ACTIONS).length + 1} 个星星人 SVG → public/stars/`);

  const iconSvg = buildSvg('brand', { withBg: true });
  const targets = [
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['apple-touch-icon.png', 180],
    ['favicon-32.png', 32],
  ];
  for (const [name, size] of targets) {
    await sharp(Buffer.from(iconSvg)).resize(size, size).png().toFile(path.join(ICON_DIR, name));
  }
  console.log(`✓ 已导出 ${targets.length} 个 PNG 图标 → public/icons/`);

  const starPng = await sharp(Buffer.from(buildSvg('happy'))).resize(360, 360).png().toBuffer();
  await sharp(Buffer.from(COVER_BASE))
    .composite([{ input: starPng, left: 20, top: 135 }])
    .png()
    .toFile(path.join(ICON_DIR, 'share-cover.png'));
  console.log('✓ 已生成分享封面 → public/icons/share-cover.png');

  // 恢复前端读取 SVG（从照片版切回时适用）
  const starComponent = path.join(ROOT, 'src/components/StarIcon.tsx');
  if (fs.existsSync(starComponent)) {
    fs.writeFileSync(
      starComponent,
      fs.readFileSync(starComponent, 'utf8').replace(/export const ASSET_EXT = '[^']+';/, "export const ASSET_EXT = 'svg';")
    );
  }
  const sw = path.join(ROOT, 'public/sw.js');
  if (fs.existsSync(sw)) {
    fs.writeFileSync(
      sw,
      fs.readFileSync(sw, 'utf8')
        .replace(/shiguang-shell-v\d+(-photo)*/, 'shiguang-shell-v1')
        .replace(/\/stars\/([a-z-]+)\.png/g, '/stars/$1.svg')
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await generateDefault();
}
