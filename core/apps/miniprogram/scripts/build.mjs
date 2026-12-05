import { watch as watchSource } from 'node:fs';
import { appendFile, copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

import { BUILD_ASSETS, DOUYIN_TIMER_VOICE_ASSETS } from './build-assets.mjs';
import { buildWechatBundle } from './build-wechat-bundle.mjs';
import { nativePdfPlugin } from './build-pdf-runtime.mjs';
import { buildAccountIcons, buildDouyinTimerIcons, buildTabIcons, TIMER_PROJECT_ICONS } from './build-tab-icons.mjs';
import { buildDouyinStageSolver } from './build-douyin-stage-solver.mjs';
import { buildDouyinWcaScramble } from './build-douyin-wca-scramble.mjs';
import { buildDouyinSq1Hint } from './build-douyin-sq1-hint.mjs';
import { buildDouyinCountryFlags } from './build-douyin-country-flags.mjs';
import { resolveProjectConfig } from './build-config.mjs';
import {
  buildGraphInputFiles,
  buildInputFingerprint,
  collectExternalGraphWatchFiles,
  normalizedRelativePath,
  outputFingerprint,
  serializeBuildGraphInputs,
  walkFiles,
  writeBuildState,
} from './build-state.mjs';
import { validateJsonObjectFiles } from './json-object-file.mjs';
import { publishStagedDirectory } from './staged-output.mjs';
import { validateWxmlExpressionFiles } from './wxml-expression.mjs';
import { findUnsupportedPlatformReference } from './douyin-platform-check.mjs';
import { validateNativePages } from './native-page-check.mjs';

const packageRoot = resolve(import.meta.dirname, '..');
const sourceRoot = join(packageRoot, 'src');
const targetArgument = process.argv.find((argument) => argument.startsWith('--target='));
const target = targetArgument?.slice('--target='.length) ?? 'wechat';
if (target !== 'wechat' && target !== 'douyin') {
  throw new Error(`不支持的小程序构建目标：${target}`);
}
const douyin = target === 'douyin';
const outputRoot = join(packageRoot, douyin ? 'dist-douyin' : 'dist');
const stagingRoot = join(packageRoot, '.tmp', douyin ? 'dist-douyin-next' : 'dist-next');
const compileRoot = douyin
  ? join(packageRoot, '.tmp', 'dist-douyin-wechat-next')
  : stagingRoot;
const douyinWorkersDirectory = 'workers';
const douyinTimerWorker = `${douyinWorkersDirectory}/timer.js`;
const converterLogRoot = join(packageRoot, '.tmp', 'wx-to-tt-log');
const backupRoot = join(packageRoot, '.tmp', douyin ? 'dist-douyin-previous' : 'dist-previous');
const projectConfigPath = join(packageRoot, douyin ? 'project.douyin.config.json' : 'project.config.json');
const douyinExcludedPages = new Set(['account-detail', 'assistant', 'membership', 'training']);
const isDouyinExcludedPage = (path) => path.startsWith('pages/') && douyinExcludedPages.has(path.split('/')[1]);
const douyinUnsupportedAppConfigKeys = [
  'darkmode',
  'lazyCodeLoading',
  'sitemapLocation',
  'style',
  'themeLocation',
  'navigateToMiniProgramAppIdList',
];
const watch = process.argv.includes('--watch');

function watchExactFiles(files, onChange) {
  const filenamesByDirectory = new Map();
  for (const file of files) {
    const directory = dirname(file);
    const filenames = filenamesByDirectory.get(directory) ?? new Set();
    filenames.add(basename(file));
    filenamesByDirectory.set(directory, filenames);
  }
  return [...filenamesByDirectory].map(([directory, filenames]) => (
    watchSource(directory, (_eventType, filename) => {
      if (filename && !filenames.has(String(filename))) return;
      onChange();
    })
  ));
}

async function prepareOutput(sourceFiles) {
  await rm(compileRoot, { force: true, recursive: true });
  await mkdir(compileRoot, { recursive: true });
  await Promise.all(sourceFiles
    .filter((file) => extname(file) !== '.ts')
    .map(async (file) => {
      const output = join(compileRoot, relative(sourceRoot, file));
      await mkdir(dirname(output), { recursive: true });
      const path = normalizedRelativePath(sourceRoot, file);
      if (douyin && path === 'app.json') {
        const appConfig = JSON.parse(await readFile(file, 'utf8'));
        appConfig.tabBar.custom = true;
        appConfig.workers = douyinWorkersDirectory;
        appConfig.pages = appConfig.pages.filter(page => !isDouyinExcludedPage(page));
        delete appConfig.subPackages;
        appConfig.tabBar.list = appConfig.tabBar.list.filter(tab => !isDouyinExcludedPage(tab.pagePath));
        await writeFile(output, `${JSON.stringify(appConfig, null, 2)}\n`, 'utf8');
        return;
      }
      // Douyin suppresses its native bar but leaves component mounting to each tab page.
      const tabPage = path.match(/^pages\/(timer|tools|account)\/index\.(json|wxml)$/)?.[1];
      if (douyin && tabPage && path.endsWith('.json')) {
        const config = JSON.parse(await readFile(file, 'utf8'));
        config.usingComponents = { ...config.usingComponents, 'bottom-nav': '/custom-tab-bar/index' };
        await writeFile(output, JSON.stringify(config));
        return;
      }
      if (douyin && tabPage && path.endsWith('.wxml')) {
        const template = tabPage === 'account' ? await readFile(file, 'utf8')
          : `<include src="../../templates/native-${tabPage}.wxml" />`;
        const visible = tabPage === 'timer' ? "sheet !== 'settings' && sheet !== 'solver' && sheet !== 'bulk'" : '!isTimelineEntry';
        await writeFile(output, `${template}\n<bottom-nav id="bottom-nav" wx:if="{{${visible}}}" />\n`);
        return;
      }
      const page = path.match(/^pages\/(web)\/index\.wxml$/)?.[1];
      if (douyin && page) {
        await writeFile(output, `<include src="../../templates/native-${page}.wxml" />\n`);
        return;
      }
      if (tabPage && path.endsWith('.wxml')) {
        const template = await readFile(file, 'utf8');
        // Loaded WeChat web-views own the entire screen and render the website shortcut.
        await writeFile(output, `${template}\n<site-search wx:if="{{!src && !isTimelineEntry}}" />\n`);
        return;
      }
      await copyFile(file, output);
    }));
  const assets = douyin ? [...BUILD_ASSETS, ...DOUYIN_TIMER_VOICE_ASSETS] : BUILD_ASSETS;
  await Promise.all(assets.map(async (asset) => {
    const output = join(compileRoot, asset.output);
    await mkdir(dirname(output), { recursive: true });
    await copyFile(asset.source, output);
  }));
}

function entryPoints(sourceFiles) {
  return sourceFiles.filter((file) => {
    if (extname(file) !== '.ts') return false;
    if (basename(file) === 'app.ts') return true;
    const sourcePath = relative(sourceRoot, file).replaceAll('\\', '/');
    if (sourcePath === 'custom-tab-bar/index.ts' || sourcePath === 'components/site-search/index.ts') return true;
    return /^pages\/[^/]+\/index\.ts$/.test(sourcePath);
  });
}

/** Worker code cannot require chunks placed outside its declared directory. */
function buildNativeTimerWorker() {
  return build({
    absWorkingDir: packageRoot,
    entryPoints: [join(sourceRoot, 'workers', 'timer.ts')],
    outfile: join(compileRoot, douyinTimerWorker),
    bundle: true,
    format: 'cjs',
    external: ['./stage-solver.js', './wca-scramble.js', './sq1-hint.js'],
    minify: true,
    metafile: true,
    platform: 'browser',
    target: 'chrome91',
  });
}

async function buildProject() {
  const config = await resolveProjectConfig({
    templatePath: join(packageRoot, douyin
      ? 'project.douyin.config.template.json'
      : 'project.config.template.json'),
    projectConfigPath,
    ...(douyin ? {
      appIdEnvironmentKey: 'DOUYIN_MINI_APP_ID',
      libVersionEnvironmentKey: '',
      placeholderAppId: 'testAppId',
      projectConfigLabel: 'project.douyin.config.json',
      templateLabel: 'project.douyin.config.template.json',
    } : {}),
  });
  const sourceFiles = (await walkFiles(sourceRoot)).filter(file => {
    const path = normalizedRelativePath(sourceRoot, file);
    return douyin ? !isDouyinExcludedPage(path) : !path.startsWith('custom-tab-bar/');
  });
  const appConfigPath = join(sourceRoot, 'app.json');
  const sourceJsonFiles = [
    appConfigPath,
    ...sourceFiles
      .filter((file) => extname(file) === '.json' && file !== appConfigPath)
      .sort(),
  ];
  await validateJsonObjectFiles(sourceJsonFiles, {
    labelForPath: (file) => normalizedRelativePath(packageRoot, file),
  });
  await validateWxmlExpressionFiles(
    sourceFiles.filter((file) => extname(file) === '.wxml'),
    { labelForPath: (file) => normalizedRelativePath(packageRoot, file) },
  );
  await prepareOutput(sourceFiles);
  const { subPackages } = JSON.parse(await readFile(appConfigPath, 'utf8'));
  const buildResult = await buildWechatBundle({
    absWorkingDir: packageRoot,
    bundle: true,
    conditions: ['module', 'cuberoot-miniprogram'],
    inject: [join(sourceRoot, 'lib/native-timer-runtime.ts')],
    entryPoints: entryPoints(sourceFiles),
    format: 'iife',
    logLevel: 'info',
    metafile: true,
    // Douyin's converter and output guard must not see dead WeChat branches
    // or platform examples in comments, including in watch builds.
    minifySyntax: !watch || douyin,
    minifyWhitespace: !watch || douyin,
    // Only local identifiers: WXML handlers, data keys and native API properties stay intact.
    minifyIdentifiers: !watch,
    outbase: sourceRoot,
    outdir: compileRoot,
    subpackageRoot: douyin ? undefined : subPackages?.[0]?.root,
    platform: 'browser',
    sourcemap: watch,
    target: 'chrome91',
    define: {
      __MINI_PROGRAM_TARGET__: JSON.stringify(target),
      __DOUYIN_MINI_PROGRAM_APP_ID__: JSON.stringify(douyin && config.appid !== 'testAppId' ? config.appid : ''),
    },
    plugins:[nativePdfPlugin(packageRoot)],
  });
  const workerBuild = douyin ? await buildNativeTimerWorker() : undefined;
  const graphInputFiles = buildGraphInputFiles(packageRoot, {
    inputs: { ...buildResult.metafile.inputs, ...workerBuild?.metafile.inputs },
  });
  if (douyin) {
    graphInputFiles.push(...TIMER_PROJECT_ICONS, ...DOUYIN_TIMER_VOICE_ASSETS.map(asset => asset.source));
    await convertToDouyin();
    await appendFile(join(stagingRoot, 'app.ttss'), '\npage { --cr-tab-inset: calc(50px + env(safe-area-inset-bottom)); }\n');
    for (const stylesheet of ['segment-font.css', 'solo-stage.css', 'results-tabs.css', 'smart-cube-device-modal.css', 'liberation-mono.css', 'classic-appearance.css']) {
      const source = new URL(import.meta.resolve(`@cuberoot/shared/timer/${stylesheet}`));
      let css = await readFile(source, 'utf8');
      if (stylesheet === 'liberation-mono.css') {
        const font = new URL('./assets/LiberationMono-Regular.ttf', source);
        const data = await readFile(font);
        css = css.replace('./assets/LiberationMono-Regular.ttf', `data:font/ttf;base64,${data.toString('base64')}`);
        graphInputFiles.push(fileURLToPath(font));
      }
      await appendFile(join(stagingRoot, 'pages/timer/index.ttss'), `\n${css}`);
      graphInputFiles.push(fileURLToPath(source));
    }
    graphInputFiles.push(...await buildDouyinStageSolver(stagingRoot));
    graphInputFiles.push(...await buildDouyinWcaScramble(stagingRoot));
    graphInputFiles.push(...await buildDouyinSq1Hint(stagingRoot));
    graphInputFiles.push(...await buildDouyinCountryFlags(stagingRoot));
    await normalizeDouyinAppConfig();
    await writeFile(join(stagingRoot, 'project.config.json'), `${JSON.stringify(config, null, 2)}\n`, 'utf8');
    await validateDouyinOutput();
  } else {
    await addWechatTabIcons();
    await buildAccountIcons(stagingRoot);
  }
  await writeFile(projectConfigPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  await publishStagedDirectory({
    stagedPath: stagingRoot,
    targetPath: outputRoot,
    backupPath: backupRoot,
    preserveRoot: douyin || process.platform === 'win32',
  });
  {
    await writeBuildState(packageRoot, {
      bundleInputs: Object.fromEntries(Object.entries({ ...buildResult.metafile.outputs, ...workerBuild?.metafile.outputs }).map(([path, output]) => [
        normalizedRelativePath(compileRoot, resolve(packageRoot, path)),
        Object.keys(output.inputs).map(input => normalizedRelativePath(packageRoot, resolve(packageRoot, input))),
      ])),
      buildGraphInputs: serializeBuildGraphInputs(packageRoot, graphInputFiles),
      sourceFingerprint: await buildInputFingerprint(packageRoot, graphInputFiles),
      outputFingerprint: await outputFingerprint(packageRoot, outputRoot),
    }, target);
  }
  return collectExternalGraphWatchFiles(packageRoot, graphInputFiles);
}

async function convertToDouyin() {
  await rm(stagingRoot, { force: true, recursive: true });
  await mkdir(stagingRoot, { recursive: true });
  await rm(converterLogRoot, { force: true, recursive: true });
  await mkdir(converterLogRoot, { recursive: true });
  const require = createRequire(import.meta.url);
  const { wx2tt } = require('wx-to-tt');
  await new Promise((resolveConversion, rejectConversion) => {
    wx2tt({ src: compileRoot, dist: stagingRoot, log: converterLogRoot, type: 'wx2tt' }, (error) => {
      if (error) rejectConversion(error);
      else resolveConversion();
    });
  });
}

async function addWechatTabIcons() {
  const appConfigPath = join(stagingRoot, 'app.json');
  const themePath = join(stagingRoot, 'theme.json');
  const config = JSON.parse(await readFile(appConfigPath, 'utf8'));
  const theme = JSON.parse(await readFile(themePath, 'utf8'));
  const { list } = config.tabBar;
  for (const mode of ['light', 'dark']) {
    const { tabBarColor, tabBarSelectedColor } = theme[mode];
    const tabs = await buildTabIcons(stagingRoot, {
      list, color: tabBarColor, selectedColor: tabBarSelectedColor,
    }, mode === 'dark' ? '-dark' : '');
    for (const [index, tab] of tabs.entries()) {
      theme[mode][`tabIcon${index}`] = tab.iconPath;
      theme[mode][`tabSelectedIcon${index}`] = tab.selectedIconPath;
    }
  }
  config.tabBar.list = list.map((tab, index) => ({
    ...tab,
    text: '',
    iconPath: `@tabIcon${index}`,
    selectedIconPath: `@tabSelectedIcon${index}`,
  }));
  await Promise.all([
    writeFile(appConfigPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8'),
    writeFile(themePath, `${JSON.stringify(theme, null, 2)}\n`, 'utf8'),
  ]);
}

async function normalizeDouyinAppConfig() {
  const appConfigPath = join(stagingRoot, 'app.json');
  const themePath = join(stagingRoot, 'theme.json');
  const config = JSON.parse(await readFile(appConfigPath, 'utf8'));
  const theme = JSON.parse(await readFile(themePath, 'utf8'));
  for (const key of douyinUnsupportedAppConfigKeys) delete config[key];
  const normalized = JSON.parse(JSON.stringify(config, (_key, value) => {
    if (typeof value !== 'string' || !value.startsWith('@')) return value;
    const resolvedValue = theme.light?.[value.slice(1)];
    if (typeof resolvedValue !== 'string') throw new Error(`抖音 app.json 无法解析主题值：${value}`);
    return resolvedValue;
  }));
  // Douyin privacy-related capabilities (including Bluetooth) must enter the
  // platform privacy authorization flow before the native API is invoked.
  normalized.usePrivacyCheck = true;
  normalized.permission = {
    ...normalized.permission,
    'scope.record': { desc: '用于在本机解码 Stackmat 计时器的音频信号' },
  };
  // No Douyin page uses the WeChat-only web container after native routing.
  await rm(join(stagingRoot, 'templates/web-route-view.ttml'), { force: true });
  normalized.tabBar.list = await buildTabIcons(stagingRoot, normalized.tabBar);
  await buildDouyinTimerIcons(stagingRoot, normalized.tabBar.selectedColor);
  await buildAccountIcons(stagingRoot);
  await writeFile(appConfigPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  await Promise.all([
    rm(themePath, { force: true }),
    rm(join(stagingRoot, 'sitemap.json'), { force: true }),
  ]);
}

async function validateDouyinOutput() {
  const files = await walkFiles(stagingRoot);
  const sourceFiles = files.filter((file) => ['.js', '.json', '.ttml', '.ttss'].includes(extname(file)));
  const forbiddenFile = files.find((file) => ['.wxml', '.wxss'].includes(extname(file)));
  if (forbiddenFile) {
    throw new Error(`抖音产物残留微信模板：${normalizedRelativePath(stagingRoot, forbiddenFile)}`);
  }
  const appConfig = JSON.parse(await readFile(join(stagingRoot, 'app.json'), 'utf8'));
  if (appConfig.workers !== douyinWorkersDirectory || !files.includes(join(stagingRoot, douyinTimerWorker))) {
    throw new Error('抖音原生计时 Worker 未打包并注册');
  }
  const timerWorkerCode = await readFile(join(stagingRoot, douyinTimerWorker), 'utf8');
  if (/\brequire\(\s*["']\.\.\//.test(timerWorkerCode)) {
    throw new Error('抖音原生计时 Worker 引用了未注册目录的代码');
  }
  const nativePages = [
    'pages/timer/index', 'pages/tools/index', 'pages/account/index',
    'pages/smart-cube/index', 'pages/external-timer/index', 'pages/privacy/index', 'pages/contact/index', 'pages/account-link/index', 'pages/account-delete/index', 'pages/account-settings/index',
  ];
  for (const page of nativePages) {
    if (!appConfig.pages.includes(page)) throw new Error(`抖音原生页面未登记：${page}`);
  }
  await validateNativePages(stagingRoot, [...new Set([
    ...appConfig.pages,
    ...nativePages, appConfig.pages[0], ...appConfig.tabBar.list.map(tab => tab.pagePath),
  ])]);
  const unsupportedKey = douyinUnsupportedAppConfigKeys.find((key) => key in appConfig);
  if (unsupportedKey) throw new Error(`抖音 app.json 残留微信配置：${unsupportedKey}`);
  if (appConfig.usePrivacyCheck !== true) {
    throw new Error('抖音 app.json 必须开启 usePrivacyCheck');
  }
  if (/\"@[^\"]+\"/.test(JSON.stringify(appConfig))) {
    throw new Error('抖音 app.json 残留微信主题变量');
  }
  for (const file of sourceFiles) {
    const contents = await readFile(file, 'utf8');
    const match = await findUnsupportedPlatformReference(contents, extname(file));
    if (match) {
      throw new Error(`抖音产物含未适配的平台实现：${normalizedRelativePath(stagingRoot, file)} (${match})`);
    }
  }
}

if (!watch) {
  await buildProject();
} else {
  const initialExternalInputs = await buildProject();

  let debounceTimer;
  let rebuilding = false;
  let rebuildQueued = false;
  let externalInputWatchers = [];

  function replaceExternalInputWatchers(files) {
    const nextWatchers = watchExactFiles(files, queueRebuild);
    const previousWatchers = externalInputWatchers;
    externalInputWatchers = nextWatchers;
    for (const watcher of previousWatchers) watcher.close();
  }

  function queueRebuild() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => void rebuild(), 100);
  }

  async function rebuild() {
    if (rebuilding) {
      rebuildQueued = true;
      return;
    }

    rebuilding = true;
    try {
      replaceExternalInputWatchers(await buildProject());
      console.log(`[${new Date().toLocaleTimeString()}] Mini program rebuilt.`);
    } catch (error) {
      console.error(error);
    } finally {
      rebuilding = false;
      if (rebuildQueued) {
        rebuildQueued = false;
        void rebuild();
      }
    }
  }

  const sourceWatcher = watchSource(sourceRoot, { recursive: true }, queueRebuild);
  replaceExternalInputWatchers(initialExternalInputs);
  const assetWatchers = watchExactFiles(
    BUILD_ASSETS.map((asset) => asset.source),
    queueRebuild,
  );

  const stopWatching = () => {
    clearTimeout(debounceTimer);
    sourceWatcher.close();
    for (const inputWatcher of externalInputWatchers) inputWatcher.close();
    for (const assetWatcher of assetWatchers) assetWatcher.close();
    process.exit(0);
  };
  process.once('SIGINT', stopWatching);
  process.once('SIGTERM', stopWatching);
  console.log('Watching mini program source and resolved external build inputs.');
}
