import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lockPreviewResource } from './mobile-preview-resource.mjs';
import { previewStage } from './mobile-preview-setup.mjs';
import { buildSync } from 'esbuild';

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
const embeddedLayoutInputs = ['packages/app-ui/src/embedded-layout.*', 'packages/app-ui/src/embedded-top-row.js'];
const platformInputs = {
  harmony: ['apps/harmony/AppScope', 'apps/harmony/build-profile.json5', 'apps/harmony/hvigor*',
    'apps/harmony/oh-package*', 'apps/harmony/entry/src/main', 'apps/harmony/entry/build-profile.json5',
    'apps/harmony/entry/hvigorfile.ts', 'apps/harmony/entry/oh-package*', 'scripts/mobile-harmony-live.mjs'],
  watchOS: watchInputs,
  iOS: ['packages/app-ui/apple/*', ...embeddedLayoutInputs, ...watchInputs, ...reviewInputs, mobile + 'ios', mobile + 'scripts/build-ios-*',
    mobile + 'vite.config.ts', 'packages/event-icon/svg', 'packages/timer-ui/src/timer-device-menu-icons.ts'],
  android: [...embeddedLayoutInputs, ...reviewInputs, mobile + 'android', mobile + 'scripts/*android*',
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
  const { metafile } = buildSync({
    absWorkingDir: core, entryPoints: entries, bundle: true, metafile: true, write: false,
    outdir: 'out', platform: 'browser', format: 'esm', logLevel: 'silent', tsconfig: client + 'tsconfig.json',
    external: ['cubing/search', 'cubing/scramble', 'node:*'],
  });
  return Object.keys(metafile.inputs).filter(path => !path.includes('node_modules/') && !path.startsWith('<')).sort();
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function ensurePreviewInstalled({ core, cache, run, platform, target, installedIdentity, install, force }) {
  const directory = join(cache, 'install-receipts');
  mkdirSync(directory, { recursive: true });
  const receiptPath = join(directory, digest(platform + ':' + target) + '.json');
  let receipt;
  if (existsSync(receiptPath)) {
    try { receipt = JSON.parse(readFileSync(receiptPath, 'utf8')); }
    catch (error) { if (!(error instanceof SyntaxError)) throw error; }
  }
  const sharedInputs = platform === 'harmony' ? [] : [mobile + 'package.json', mobile + 'capacitor.config.ts', 'pnpm-lock.yaml',
    mobile + 'scripts/build-review-algorithms.ts', mobile + 'scripts/watch-lookup-build.ts', 'packages/*/package.json'];
  const sources = run('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--',
    ...platformInputs[platform], ...sharedInputs, 'scripts/mobile-preview-install.mjs',
  ], { cwd: core }).split('\0').filter(Boolean);
  const toolchain = platform === 'android' || platform === 'harmony' ? '' : run('xcrun', ['xcodebuild', '-version']);
  function revision(runtime) {
    const hash = createHash('sha256').update(platform).update(toolchain);
    for (const path of [...new Set([...sources, ...runtime])].sort()) {
      if (existsSync(join(core, path))) hash.update(path).update('\0').update(digest(readFileSync(join(core, path))));
    }
    return hash.digest('hex');
  }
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
