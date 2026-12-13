import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';

import {
  buildGraphInputFiles,
  buildStatePath,
  buildInputFingerprint,
  collectBuildInputFiles,
  collectExternalGraphWatchFiles,
  normalizedRelativePath,
  restoreBuildGraphInputs,
  serializeBuildGraphInputs,
} from '../scripts/build-state.mjs';

const packageRoot = resolve(import.meta.dirname, '..');
let resolvedGraphPromise;

function normalizedPaths(files) {
  return files.map((file) => normalizedRelativePath(packageRoot, file));
}

function resolvedSmartCubeGraph() {
  resolvedGraphPromise ??= build({
    absWorkingDir: packageRoot,
    bundle: true,
    entryPoints: ['src/pages/smart-cube/index.ts'],
    format: 'iife',
    logLevel: 'silent',
    metafile: true,
    outdir: '.tmp/test-build-graph-output',
    platform: 'browser',
    target: 'chrome91',
    write: false,
  }).then((result) => buildGraphInputFiles(packageRoot, result.metafile));
  return resolvedGraphPromise;
}

function externalRelayInput(graphInputFiles) {
  const matches = graphInputFiles.filter((file) => {
    const path = normalizedRelativePath(packageRoot, file);
    return path.startsWith('../') && path.endsWith('/relay.ts');
  });
  expect(matches).toHaveLength(1);
  return matches[0];
}

describe('mini program build graph state', () => {
  it('keeps Douyin and WeChat build evidence separate', () => {
    expect(buildStatePath(packageRoot, 'douyin')).not.toBe(buildStatePath(packageRoot));
    expect(buildStatePath(packageRoot, 'wechat')).toBe(buildStatePath(packageRoot));
    expect(() => buildStatePath(packageRoot, 'unknown')).toThrow('Unknown build target');
  });
  it('loads official scrambles with native bindings and no browser globals', async () => {
    const { outputFiles } = await build({ absWorkingDir: packageRoot, bundle: true,
      entryPoints: ['src/lib/native-timer-wca.ts'], inject: ['src/lib/native-timer-runtime.ts'],
      format: 'iife', globalName: 'NativeWca', write: false, minify: true,
      platform: 'browser', target: 'chrome91', define: { __MINI_PROGRAM_TARGET__: '"douyin"' }, logLevel: 'silent' });
    const requests = [];
    const context = { globalThis: undefined, setTimeout, clearTimeout,
      tt: { getStorageSync: () => '', setStorageSync() {}, request(options) {
        requests.push(options.url);
        options.success({ statusCode: 200, data: { scrambles: [{ scramble: 'R U', ci: 'Fixture2026', cn: 'Fixture', e: '333', r: '1', g: 'A', n: 1, x: 0 }] } });
        return { abort() {} };
      } } };
    runInNewContext(outputFiles[0].text, context);
    const pool = context.NativeWca.createNativeWcaPool();
    try {
      const row = await pool.nextWcaRow({ event: '333', mode: 'date', comp: '', compName: '', round: '', group: '', from: '', to: '', optimal: false });
      expect(requests).toEqual(['https://api.cuberoot.me/v1/wca/scrambles/random?event=333&count=50&reserve=1']);
      expect(row).toMatchObject({ scramble: 'R U', meta: { ci: 'Fixture2026', n: 1 } });
    } finally { pool.dispose(); }
  });
  it('tracks published dependency dist files without accepting workspace generated output', () => {
    expect(buildGraphInputFiles(packageRoot, { inputs: { '../../node_modules/cubing/dist/alg.js': {} } }))
      .toEqual([resolve(packageRoot, '../../node_modules/cubing/dist/alg.js')]);
    expect(() => buildGraphInputFiles(packageRoot, { inputs: { '.tmp/node_modules/pkg/dist/index.js': {} } })).toThrow('generated output');
  });
  it.each([
    { target: 'wechat', watch: false }, { target: 'douyin', watch: false },
    { target: 'wechat', watch: true }, { target: 'douyin', watch: true },
  ])('preserves $target handlers, data and login payloads (watch=$watch)', async ({ target, watch }) => {
    const buildSource = await readFile(resolve(packageRoot, 'scripts/build.mjs'), 'utf8');
    expect(buildSource).toContain('minifyIdentifiers: !watch');
    expect(buildSource).toContain('minifySyntax: !watch || douyin');
    expect(buildSource).toContain('minifyWhitespace: !watch || douyin');
    expect(buildSource).toContain('normalized.usePrivacyCheck = true');
    expect(buildSource).toContain("appConfig.usePrivacyCheck !== true");
    expect(buildSource).not.toMatch(/\bmangleProps\s*:/);
    const { outputFiles } = await build({ absWorkingDir: packageRoot, bundle: true,
      entryPoints: ['src/pages/account/index.ts'], format: 'iife', write: false,
      minifyIdentifiers: !watch,
      minifyWhitespace: !watch || target === 'douyin', minifySyntax: !watch || target === 'douyin',
      platform: 'browser', target: 'chrome91', define: { __MINI_PROGRAM_TARGET__: JSON.stringify(target) },
      logLevel: 'silent',
    });
    const source = outputFiles[0].text;
    if (target === 'douyin') {
      expect(source).not.toContain('/auth/wechat/miniprogram');
      expect(source).not.toContain('wechat_redirect');
      expect(source).toContain('/auth/douyin/miniprogram');
    }
    let page;
    let storedSession = null;
    let payload;
    const api = {
      getStorageInfoSync() { return { keys: storedSession === null ? [] : ['cuberoot:session'] }; },
      getStorageSync(key) { return key === 'cuberoot:session' ? storedSession : ''; },
      setStorageSync(_key, value) { storedSession = value; },
      getSystemInfoSync() { return { language: 'en' }; },
      login(options) { options.success({ code: 'minified-native-login-proof' }); },
      request(options) {
        payload = options.data;
        options.success({ statusCode: 200, data: { token: 'synthetic-test-token-not-a-credential', user: { uid: 42, name: 'Fixture', wcaId: null, avatar: '' } } });
      },
    };
    runInNewContext(source, { wx: api, tt: api, setTimeout, clearTimeout, Page(options) { page = options; } });
    const template = await readFile(resolve(packageRoot, 'src/pages/account/index.wxml'), 'utf8');
    const handlers = [...template.matchAll(/bind(?:tap|input|getrealtimephonenumber)="([A-Za-z][A-Za-z0-9]*)"/g)].map((match) => match[1]);
    expect(handlers).toContain('authorizePhone');
    for (const handler of handlers) expect(typeof page[handler], handler).toBe('function');
    expect(page.data.wechatPhoneRequired).toBe(false);
    expect(page.data.accountCanCreate).toBe(false);
    expect(page.data.loginRequired).toBe(true);
    page.setData = function(values) { Object.assign(this.data, values); };
    page.toggleAgreement();
    await page.loginWithMiniProgram();
    expect(page.data.agreementDialogOpen).toBe(false);
    expect(payload).toEqual({ code: 'minified-native-login-proof' });
    expect(storedSession.user.uid).toBe(42);
    expect(page.data.uidText).toBe('42');
    expect(page.data.loginRequired).toBe(false);
    expect(source).not.toMatch(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/);
    expect(source).not.toMatch(/\b(?:WECHAT_MINI_APP_SECRET|APP_SECRET|appSecret|app_secret)\b\s*[:=]\s*["'`][^"'`\r\n]+["'`]/i);
  });

  it('derives cross-package inputs from the esbuild metafile', async () => {
    const graphInputFiles = await resolvedSmartCubeGraph();
    const paths = normalizedPaths(graphInputFiles);

    expect(normalizedRelativePath(packageRoot, externalRelayInput(graphInputFiles)))
      .toMatch(/^(?:\.\.\/)+(?:[^/]+\/)+src\/.+\/relay\.ts$/);
    expect(paths).toContain('src/pages/smart-cube/index.ts');
    expect(paths.every((path) => !path.startsWith('dist/'))).toBe(true);

    const [buildSource, stateSource] = await Promise.all([
      readFile(resolve(packageRoot, 'scripts', 'build.mjs'), 'utf8'),
      readFile(resolve(packageRoot, 'scripts', 'build-state.mjs'), 'utf8'),
    ]);
    const productionBuildSources = `${buildSource}\n${stateSource}`;
    expect(productionBuildSources).not.toContain('sharedSmartCubeSourceRoot');
    expect(productionBuildSources).not.toContain('smart_cube');
  });

  it('fingerprints and watches every resolved external input generically', async () => {
    const firstGraph = await resolvedSmartCubeGraph();
    const externalInput = externalRelayInput(firstGraph);
    const futureExternalInput = resolve(
      externalInput,
      '..',
      '..',
      'comp_schedule.ts',
    );
    const expandedGraph = [...firstGraph, futureExternalInput];

    expect(await buildInputFingerprint(packageRoot, expandedGraph)).not.toBe(
      await buildInputFingerprint(packageRoot, firstGraph),
    );

    const watchPaths = normalizedPaths(
      await collectExternalGraphWatchFiles(packageRoot, expandedGraph),
    );
    expect(watchPaths).toContain(normalizedRelativePath(packageRoot, externalInput));
    expect(watchPaths).toContain(normalizedRelativePath(packageRoot, futureExternalInput));
    expect(watchPaths.some((path) => (
      path.startsWith('../') && path.endsWith('/package.json')
    ))).toBe(true);
    expect(watchPaths.some((path) => path.startsWith('src/'))).toBe(false);

    const allBuildInputs = normalizedPaths(
      await collectBuildInputFiles(packageRoot, expandedGraph),
    );
    expect(allBuildInputs).toEqual(expect.arrayContaining(watchPaths));
  }, 15_000);

  it('stores normalized relative paths and restores the same graph', async () => {
    const externalInput = externalRelayInput(await resolvedSmartCubeGraph());
    const externalPath = normalizedRelativePath(packageRoot, externalInput);
    const graphInputFiles = [externalInput, resolve(packageRoot, 'src', 'app.ts')];
    const storedInputs = serializeBuildGraphInputs(packageRoot, graphInputFiles);

    expect(storedInputs).toEqual([
      externalPath,
      'src/app.ts',
    ]);
    expect(storedInputs.every((path) => !path.includes('\\'))).toBe(true);
    expect(normalizedPaths(restoreBuildGraphInputs(packageRoot, storedInputs)))
      .toEqual(storedInputs);
    expect(() => restoreBuildGraphInputs(packageRoot, ['src\\app.ts']))
      .toThrow('not normalized');
  });

  it('rejects virtual, out-of-workspace, and generated build inputs', async () => {
    const externalPackageRoot = dirname(dirname(dirname(
      externalRelayInput(await resolvedSmartCubeGraph()),
    )));
    const externalGeneratedInput = (directory) => normalizedRelativePath(
      packageRoot,
      resolve(externalPackageRoot, directory, 'auth', 'web_session.js'),
    );

    expect(() => buildGraphInputFiles(packageRoot, { inputs: { '<stdin>': {} } }))
      .toThrow('not file-backed');
    expect(buildGraphInputFiles(packageRoot, { inputs: { '(disabled):fs': { bytes: 0, imports: [] } } })).toEqual([]);
    expect(() => buildGraphInputFiles(packageRoot, { inputs: { '(disabled):fs': { bytes: 1, imports: [] } } }))
      .toThrow('not file-backed');
    expect(() => buildGraphInputFiles(packageRoot, { inputs: { '../../../AGENTS.md': {} } }))
      .toThrow('outside the core workspace');
    expect(() => buildGraphInputFiles(packageRoot, { inputs: { 'dist/app.js': {} } }))
      .toThrow('generated output');
    expect(() => buildGraphInputFiles(packageRoot, {
      inputs: { '.tmp/dist-next/app.js': {} },
    })).toThrow('generated output');
    expect(() => buildGraphInputFiles(packageRoot, {
      inputs: { [externalGeneratedInput('dist')]: {} },
    })).toThrow('generated output');
    expect(() => buildGraphInputFiles(packageRoot, {
      inputs: { [externalGeneratedInput('.tmp')]: {} },
    })).toThrow('generated output');
  });
});
