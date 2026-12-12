// 从中性品牌源生成 Web/PWA 图标，并同步 Web 的部署副本和品牌下载包。
//
//   node scripts/gen-brand-assets.mjs
//
// 应用图标源是 assets/brand/CubeRoot-mark.svg。下载包同时使用 public/icons 下
// 带文字及深底版的转曲 SVG。改 logo 后重跑这个脚本，别手动导图。
//
// 两条硬约束(踩过):
//   1) **必须不透明**。iOS 把带 alpha 的 apple-touch-icon 合成到黑底上,透明底 logo 会
//      变成"黑方块里一个深灰根号"。所以统一 flatten 到白底。
//   2) maskable 那张要留 20% 安全边 —— Android launcher 会把它裁成圆 / 圆角方,art 只能
//      占中间 80%。
//
// sharp 是 core 根工具依赖,由 pnpm-lock.yaml 锁定,不扫描 pnpm 私有目录。
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

import { resolveWorkspacePath } from './resolve-workspace-path.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const CORE_ROOT = join(HERE, '..');
const BRAND_ASSETS = join(CORE_ROOT, 'assets', 'brand');
const CLIENT_ROOT = join(CORE_ROOT, resolveWorkspacePath('@cuberoot/client'));
const WEB_ICONS = join(CLIENT_ROOT, 'public', 'icons');

const BG = '#ffffff';

const raw = readFileSync(join(BRAND_ASSETS, 'CubeRoot-mark.svg'), 'utf8');
const markViewBox = raw.match(/<svg[^>]*\bviewBox="([^"]+)"/)?.[1];
if (!markViewBox) throw new Error('CubeRoot-mark.svg must declare a viewBox');
const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

/** 把横版 mark 居中嵌进一个 size×size 的不透明方块。pad 是四边留白占比。 */
function compose(size, pad) {
  const inset = Math.round(size * pad);
  const box = size - inset * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`
    + `<rect width="${size}" height="${size}" fill="${BG}"/>`
    + `<svg x="${inset}" y="${inset}" width="${box}" height="${box}" viewBox="${markViewBox}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`
    + `</svg>`;
}

const JOBS = [
  ['apple-touch-icon.png', 180, 0.07],
  ['icon-192.png', 192, 0.07],
  ['icon-512.png', 512, 0.07],
  ['icon-maskable-512.png', 512, 0.20],
];

for (const [name, size, pad] of JOBS) {
  await sharp(Buffer.from(compose(size, pad)), { density: 512 })
    .resize(size, size)
    .flatten({ background: BG })
    .png({ compressionLevel: 9 })
    .toFile(join(BRAND_ASSETS, name));
  console.log('wrote', name, `${size}×${size}`);
}

mkdirSync(WEB_ICONS, { recursive: true });
for (const name of ['CubeRoot-mark.svg', ...JOBS.map(([file]) => file)]) {
  copyFileSync(join(BRAND_ASSETS, name), join(WEB_ICONS, name));
}

// Transparent square marks for navigation, sharing, the globe and favicon.
for (const suffix of ['', '-dark']) {
  const name = `CubeRoot${suffix}.png`;
  const output = join(WEB_ICONS, name);
  await sharp(join(WEB_ICONS, `CubeRoot-mark${suffix}.svg`), { density: 288 })
    .resize(640, 640, { fit: 'contain', background: '#00000000' })
    .png({ compressionLevel: 9 })
    .toFile(output);
  copyFileSync(output, join(WEB_ICONS, '..', suffix ? name : 'favicon.ico'));
}

// 直接运行时生成 /icon 的下载包。原生图标脚本导入本文件时无需安装 Web 依赖。
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { zipSync } = createRequire(join(CLIENT_ROOT, 'package.json'))('fflate');
  const downloads = join(CLIENT_ROOT, 'public', 'brand');
  mkdirSync(downloads, { recursive: true });
  const files = {};
  for (const variant of ['mark', 'mark-dark', 'lockup', 'lockup-dark']) {
    const name = `CubeRoot-${variant}`;
    const svg = readFileSync(join(WEB_ICONS, `${name}.svg`));
    const png = await sharp(svg, { density: 288 })
      .resize({ width: 2048 })
      .png({ compressionLevel: 9 })
      .toBuffer();
    writeFileSync(join(downloads, `${name}.png`), png);
    files[`logos/${name}.svg`] = svg;
    files[`logos/${name}.png`] = [png, { level: 0 }];
  }
  // 与页面共用完整目录，搜索条件不参与打包。不同分类可有同名 SVG。
  const { tsImport } = await import('tsx/esm/api');
  const catalog = join(CLIENT_ROOT, 'app', '[lang]', 'icon', '_catalog.ts');
  const { ICON_GROUPS } = await tsImport(pathToFileURL(catalog).href, import.meta.url);
  for (const { category, entries } of ICON_GROUPS) {
    for (const { slug, svg } of entries) {
      files[`icons/${category}/${slug}.svg`] = Buffer.from(svg);
    }
  }
  const iconRoot = join(CORE_ROOT, resolveWorkspacePath('@cuberoot/event-icon'));
  files['icons/cubing-icons-LICENSE.txt'] = readFileSync(join(iconRoot, 'svg', 'LICENSE'));
  // 固定 ZIP 条目时间，避免相同资源每次生成都产生差异。
  writeFileSync(join(downloads, 'CubeRoot-logos.zip'), zipSync(files, { mtime: new Date(1980, 0, 1) }));
}
