import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { STAGE_SOLVER_ASSETS } from './copy-stage-solver-assets.mts';

// Include paths and contents. A different checkout, a deleted file or a
// partially overwritten Xcode output must not look like a cache hit.
export function previewDigest(paths, settings = []) {
  const hash = createHash('sha256').update(JSON.stringify(settings));
  function add(path) {
    hash.update(path).update('\0');
    const stat = statSync(path, { throwIfNoEntry: false });
    if (!stat) hash.update('missing');
    else if (stat.isDirectory()) {
      hash.update('directory');
      for (const entry of readdirSync(path).sort()) add(join(path, entry));
    } else {
      hash.update('file').update(createHash('sha256').update(readFileSync(path)).digest());
    }
  }
  for (const path of paths) add(path);
  return hash.digest('hex');
}

// Generic simulator packages can be installed on another simulator for the
// same SDK. Never share physical signatures or skip a requested rebuild.
export function buildSimulatorProduct({ cache, platform, product, revision, force, build }) {
  const stamp = join(cache, 'simulator-' + platform + '.sha256');
  const before = revision();
  if (!force && statSync(product, { throwIfNoEntry: false }) && statSync(stamp, { throwIfNoEntry: false })
      && readFileSync(stamp, 'utf8') === before + previewDigest([product])) {
    console.log('Reusing verified ' + platform + ' simulator build.');
    return;
  }
  build();
  if (before === revision()) writeFileSync(stamp, before + previewDigest([product]));
}

// A native edit doesn't normally change the offline web bundle. Check
// both sides: a release sync can replace the assets without changing sources.
export function syncPreviewWeb({ mobile, cache, platform, run }) {
  const core = resolve(mobile, '../..');
  const stamp = join(cache, 'capacitor-' + platform + '.sha256');
  const inputs = [import.meta.filename,
    ...['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'patches', 'tsconfig.base.json',
      'assets/brand', 'packages/client/public/assets/home-backgrounds/v1', 'scripts/build-cubing-worker.mjs', 'scripts/copy-stage-solver-assets.mts', 'scripts/installed-vite.mts',
      '../tools/cstimer-scramble', ...STAGE_SOLVER_ASSETS.map(name => '../tools/solver/rust-cross/' + name)]
      .map(path => resolve(core, path)),
    ...['src', 'public', 'index.html', 'vite.config.ts', 'capacitor.config.ts', 'package.json',
      'tsconfig.json', '.env', '.env.local', '.env.production', '.env.production.local']
      .map(path => join(mobile, path))];
  const seen = new Set();
  function addDependencies(directory) {
    const { dependencies } = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
    for (const [name, version] of Object.entries(dependencies ?? {})) {
      if (!version.startsWith('workspace:') || seen.has(name)) continue;
      seen.add(name);
      const workspace = realpathSync(join(directory, 'node_modules', name));
      for (const entry of ['package.json', 'tsconfig.json', 'src', 'dist', 'pkg', 'data', 'svg', 'apple']) {
        inputs.push(join(workspace, entry));
      }
      addDependencies(workspace);
    }
  }
  addDependencies(mobile);
  const settings = [platform, process.version, process.env.NODE_ENV, process.env.CUBEROOT_PUSH_ACCEPTANCE,
    Object.entries(process.env).filter(([key]) => key.startsWith('VITE_')).sort()];
  const files = platform === 'ios'
    ? ['App/App/public', 'App/App/config.xml', 'App/App/capacitor.config.json',
      'App/CapApp-SPM/Package.swift', 'capacitor-cordova-ios-plugins']
    : ['app/src/main/assets/public', 'app/src/main/assets/capacitor.config.json',
      'app/src/main/assets/capacitor.plugins.json', 'app/src/main/res/xml/config.xml',
      'app/capacitor.build.gradle', 'capacitor.settings.gradle', 'capacitor-cordova-android-plugins/src',
      'capacitor-cordova-android-plugins/build.gradle', 'capacitor-cordova-android-plugins/cordova.variables.gradle'];
  const outputs = files.map(path => join(mobile, platform, path));
  const before = previewDigest(inputs, settings);
  if (statSync(stamp, { throwIfNoEntry: false }) && readFileSync(stamp, 'utf8') === before + previewDigest(outputs)) {
    console.log('Reusing verified ' + platform + ' preview web bundle.');
    return;
  }
  run('pnpm', ['cap:sync:' + platform], {
    cwd: mobile, shell: process.platform === 'win32', env: { ...process.env, CUBEROOT_LIVE_PREVIEW: '1' }, stdio: 'inherit',
  });
  // If files changed while Vite ran, let the next sync rebuild them.
  if (before === previewDigest(inputs, settings)) writeFileSync(stamp, before + previewDigest(outputs));
}
