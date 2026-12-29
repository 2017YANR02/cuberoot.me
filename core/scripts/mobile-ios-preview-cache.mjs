import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { previewRevisionReader } from './mobile-preview-install.mjs';
import { buildSimulatorProduct, previewDigest } from './mobile-preview-assets.mjs';

const originFile = '.cuberoot-preview-origin';

export { previewDigest };

export function appleBuildEnvironment() {
  // SwiftPM includes the environment in its manifest cache key.
  const env = { ...process.env };
  delete env.CUBEROOT_PREVIEW_NAME;
  delete env.CODEX_TOOL_CALL_ID;
  return env;
}

// Both simulator schemes build for a generic destination. Include workspace
// runtimes and Capacitor's actual offline assets in addition to native inputs.
export function buildAppleSimulator({ platform, product, mobile, ...context }) {
  const { core, cache, run, force } = context;
  const watch = platform === 'watchOS';
  const readRevision = previewRevisionReader({ ...context, platform });
  const revision = () => {
    const files = run('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--',
      'apps/mobile/src/watch-*', 'packages/*/src/*', 'packages/shared/data', 'packages/stack-kernel/pkg',
      ...(!watch ? ['packages/client/lib', 'packages/client/public/vendor/video-recon/models/detector.json'] : []),
    ], { cwd: core, maxBuffer: 8 * 1024 * 1024 }).split('\0').filter(Boolean);
    const inputs = [import.meta.filename, ...(!watch ? [join(mobile, 'ios/App/App/public'),
      join(mobile, 'ios/App/App/capacitor.config.json'), join(mobile, 'ios/App/App/config.xml')] : [])];
    return previewDigest(inputs, [readRevision(files), process.version, process.env.DEVELOPER_DIR]);
  };
  buildSimulatorProduct({ cache, platform, product, revision, force: force || process.env.WATCH_REFRESH_ALGORITHMS === '1',
    build: () => run(process.execPath, [join(core, 'scripts/mobile-ios-toolchain.mjs'), watch ? 'watch-build' : 'build'],
      { cwd: mobile, stdio: 'inherit', env: appleBuildEnvironment() }) });
}

function readIfPresent(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    return undefined;
  }
}

function canReusePreviewCache(derivedData) {
  // SwiftPM and Xcode record absolute paths. A copied directory is never reusable.
  if (readIfPresent(join(derivedData, originFile)) !== derivedData) return false;
  const packages = join(derivedData, 'SourcePackages');
  const state = readIfPresent(join(packages, 'workspace-state.json'));
  if (state === undefined) {
    const packagesStat = statSync(packages, { throwIfNoEntry: false });
    return !packagesStat || packagesStat.isDirectory();
  }

  let artifacts;
  try {
    artifacts = JSON.parse(state)?.object?.artifacts;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return false;
  }
  if (!Array.isArray(artifacts)) return true; // Let Xcode handle newer layouts.

  const artifactRoot = join(packages, 'artifacts') + sep;
  return artifacts.every(artifact => {
    if (artifact?.source?.type !== 'remote') return true;
    const path = typeof artifact.path === 'string' ? resolve(artifact.path) : '';
    if (!path.startsWith(artifactRoot)) return false;
    const artifactStat = statSync(path, { throwIfNoEntry: false });
    if (!artifactStat) return false;
    return !path.endsWith('.xcframework') || (
      artifactStat.isDirectory() && statSync(join(path, 'Info.plist'), { throwIfNoEntry: false })?.isFile()
    );
  });
}

export function devicePreviewDerivedData(mobileDirectory, root) {
  return previewDerivedData(mobileDirectory, 'Device', root);
}

export function simulatorSourcePackages(mobileDirectory, root) {
  return join(previewDerivedData(mobileDirectory, 'Simulator', root), 'SourcePackages');
}

function previewDerivedData(mobileDirectory, kind, root = join(homedir(), 'Library/Developer/Xcode/DerivedData')) {
  mkdirSync(root, { recursive: true });
  const prefix = join(realpathSync(root), `CubeRoot-${kind}-Preview-${createHash('sha256').update(realpathSync(mobileDirectory)).digest('hex').slice(0, 16)}`);
  for (let generation = 1; ; generation++) {
    const derivedData = `${prefix}-${generation}`;
    try {
      mkdirSync(derivedData);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (canReusePreviewCache(derivedData)) return derivedData;
      // Leave stale caches in place so recovery cannot move another build's files.
      continue;
    }
    writeFileSync(join(derivedData, originFile), derivedData);
    return derivedData;
  }
}
