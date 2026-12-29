import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lockPreviewResource } from './mobile-preview-resource.mjs';
import { previewStage } from './mobile-preview-setup.mjs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const mobile = 'apps/mobile/';
const ios = mobile + 'ios/App/';
const client = 'packages/client/';

const watchInputs = [
  ios + 'CubeRootWatch', ios + 'WatchJS', ios + 'WatchShared', ios + 'App.xcodeproj',
  mobile + 'ios/debug.xcconfig', mobile + 'scripts/build-watch-*', 'scripts/mobile-ios-toolchain.mjs',
];
const reviewInputs = [
  mobile + 'scripts/build-review-*', client + 'scripts/build-native-review.mjs',
  client + 'lib/video-recon/pose-fitter', client + 'public/vendor/video-recon/pose/geometry*.json',
];
// These scripts are injected by the native WebView even when the page is served by Vite.
const embeddedScripts = ['packages/app-ui/src/embedded-*.js'];
// Vite emits these files into Capacitor's native bundle during cap sync.
const capacitorAssets = [mobile + 'vite.config.ts', 'scripts/installed-vite.mts', 'assets/brand/CubeRoot-mark.svg',
  client + 'public/assets/home-backgrounds/v1/*.webp',
  'packages/app-ui/src/embedded-layout.css', ...embeddedScripts];
const platformInputs = {
  harmony: ['apps/harmony/AppScope', 'apps/harmony/build-profile.json5', 'apps/harmony/hvigor*',
    'apps/harmony/oh-package*', 'apps/harmony/entry', 'scripts/mobile-harmony-live.mjs', ...embeddedScripts],
  watchOS: watchInputs,
  iOS: ['packages/app-ui/apple/*', ...capacitorAssets, ...watchInputs, ...reviewInputs, mobile + 'ios', mobile + 'scripts/build-ios-*',
    'packages/app-ui/src/guest-tour.js', 'packages/app-ui/src/artwork/home-toolbar-icons.json',
    'packages/timer-ui/src/video/*-record.wav', 'packages/event-icon/svg', 'packages/timer-ui/src/timer-device-menu-icons.ts'],
  android: [...capacitorAssets, ...reviewInputs, mobile + 'android', mobile + 'scripts/*android*',
    ios + 'WatchJS/Sources/WatchJS/vendor', ios + 'App/ReviewKernels.h', client + 'public/vendor/video-recon/models'],
};

// QuickJS and JavaScriptCore bundle some workspace modules into the installed app.
// Resolve those dependencies on a cache miss. Reopening only hashes their current bytes.
function runtimeInputs(core, platform) {
  if (platform === 'harmony') return [];
  const entries = [mobile + 'scripts/watch-lookup-build.ts'];
  if (platform !== 'android') {
    for (const name of ['cube', 'scene', 'scramble', 'replay']) entries.push(mobile + 'src/watch-' + name + '-runtime.ts');
  }
  if (platform !== 'watchOS') entries.push(client + 'lib/video-recon/native-review-runtime.ts');
  const { metafile } = require('esbuild').buildSync({
    absWorkingDir: core, entryPoints: entries, bundle: true, metafile: true, write: false,
    outdir: 'out', platform: 'browser', format: 'esm', logLevel: 'silent', tsconfig: client + 'tsconfig.json',
    external: ['cubing/search', 'cubing/scramble', 'node:*'],
  });
  return Object.keys(metafile.inputs).filter(path => !path.includes('node_modules/') && !path.startsWith('<')).sort();
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function previewReceiptPath(cache, platform, target) {
  return join(cache, 'install-receipts', digest(platform + ':' + target) + '.json');
}

// The running preview and the first install use exactly the same source manifest.
export function previewRevisionReader({ core, platform, run, sdkVersion }) {
  let refreshAt = 0;
  let toolchain;
  const files = new Map();
  const sharedInputs = ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'patches', 'vendor',
    'apps/*/package.json', 'packages/*/package.json', 'jobs/*/package.json'];
  if (platform !== 'harmony') sharedInputs.push(mobile + 'capacitor.config.ts',
    mobile + 'scripts/build-review-algorithms.ts', mobile + 'scripts/watch-lookup-build.ts');
  return runtime => {
    if (Date.now() >= refreshAt) {
      toolchain = sdkVersion(platform);
      refreshAt = Date.now() + 60_000;
    }
    const sources = run('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--',
      ...platformInputs[platform], ...sharedInputs, 'scripts/mobile-preview-install.mjs',
    ], { cwd: core }).split('\0').filter(Boolean);
    const hash = createHash('sha256').update(platform).update(toolchain);
    for (const path of [...new Set([...sources, ...runtime])].sort()) {
      const fullPath = join(core, path);
      const stat = statSync(fullPath, { throwIfNoEntry: false });
      if (!stat?.isFile()) continue;
      const stamp = [stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs].join(':');
      if (files.get(path)?.stamp !== stamp) files.set(path, { stamp, hash: digest(readFileSync(fullPath)) });
      hash.update(path).update('\0').update(files.get(path).hash);
    }
    return hash.digest('hex');
  };
}

export function ensurePreviewInstalled({ core, cache, run, platform, target, installedIdentity, install, force, sdkVersion }) {
  mkdirSync(join(cache, 'install-receipts'), { recursive: true });
  const receiptPath = previewReceiptPath(cache, platform, target);
  let receipt;
  if (existsSync(receiptPath)) {
    try { receipt = JSON.parse(readFileSync(receiptPath, 'utf8')); }
    catch (error) { if (!(error instanceof SyntaxError)) throw error; }
  }
  const revision = previewRevisionReader({ core, platform, run, sdkVersion });
  if (!force && Array.isArray(receipt?.runtime) && receipt.revision === revision(receipt.runtime)
      && receipt.identity && installedIdentity() === receipt.identity) {
    console.log('设备上的开发版已是当前版本，直接打开。');
    return;
  }
  const runtime = runtimeInputs(core, platform);
  const expected = revision(runtime);
  previewStage('build');
  console.log('正在构建并安装当前开发版。');
  // Android and Apple builds both regenerate apps/mobile/dist. Harmony has its own tree.
  const lock = lockPreviewResource(cache, platform === 'harmony' ? 'build-harmony' : 'build-mobile');
  try {
    install();
  } finally { lock.close(); }
  const identity = installedIdentity();
  if (!identity) throw new Error('安装后未能在所选设备上确认开发版。');
  const temp = receiptPath + '.' + randomUUID();
  writeFileSync(temp, JSON.stringify({ runtime, revision: expected, identity }));
  renameSync(temp, receiptPath);
}
