import { watch as watchSource } from 'node:fs';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import process from 'node:process';
import { BUILD_ASSETS } from './build-assets.mjs';
import { buildWechatBundle } from './build-wechat-bundle.mjs';
import { nativePdfPlugin } from './build-pdf-runtime.mjs';
import { buildAccountIcons, buildTabIcons } from './build-tab-icons.mjs';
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
const converterLogRoot = join(packageRoot, '.tmp', 'wx-to-tt-log');
const backupRoot = join(packageRoot, '.tmp', douyin ? 'dist-douyin-previous' : 'dist-previous');
const projectConfigPath = join(packageRoot, douyin ? 'project.douyin.config.json' : 'project.config.json');
const douyinApp = join(sourceRoot, 'douyin', 'app.json');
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
      const path = normalizedRelativePath(sourceRoot, file);
      const output = join(compileRoot, path.replace(/^douyin\//, ''));
      await mkdir(dirname(output), { recursive: true });
      await copyFile(file, output);
    }));
  if (douyin) return;
  await Promise.all(BUILD_ASSETS.map(async (asset) => {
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
  const douyinPages = JSON.parse(await readFile(douyinApp, 'utf8')).pages;
  const isQueryPage = path => douyinPages.some(page => path.startsWith(dirname(page) + '/'));
  const sourceFiles = (await walkFiles(sourceRoot)).filter(file => {
    const path = normalizedRelativePath(sourceRoot, file);
    // Native assistant and legal documents are shared by both targets.
    const sharedPage = /^pages\/(assistant|privacy)\//.test(path);
    const querySource = path.startsWith('douyin/') || (isQueryPage(path) && (douyin || !sharedPage));
    const wallpaperAsset = ['templates/native-appearance.wxml', 'templates/wallpaper-editor.wxml', 'templates/wallpaper.wxss'].includes(path);
    return douyin ? querySource || wallpaperAsset : !querySource && !path.startsWith('custom-tab-bar/');
  });
  const appConfigPath = douyin ? douyinApp : join(sourceRoot, 'app.json');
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
    entryPoints: douyin
      ? [{ in: join(sourceRoot, 'douyin/app.ts'), out: 'app' }, ...douyinPages.map(page => join(sourceRoot, page + '.ts'))]
      : entryPoints(sourceFiles),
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
    charset: 'utf8',
    define: {
      __MINI_PROGRAM_TARGET__: JSON.stringify(target),
      __DOUYIN_MINI_PROGRAM_APP_ID__: JSON.stringify(douyin && config.appid !== 'testAppId' ? config.appid : ''),
    },
    plugins: douyin ? [] : [nativePdfPlugin(packageRoot)],
  });
  const graphInputFiles = buildGraphInputFiles(packageRoot, buildResult.metafile);
  if (douyin) {
    // Preserve WeChat page styling without passing unsupported page-meta to wx2tt.
    const assistantTemplate = join(compileRoot, 'pages/assistant/index.wxml');
    const template = await readFile(assistantTemplate, 'utf8');
    await writeFile(assistantTemplate, template.replace(/^<page-meta[^>]*>\s*/, ''), 'utf8');
    await convertToDouyin();
    await normalizeDouyinAppConfig();
    await writeFile(join(stagingRoot, 'project.config.json'), `${JSON.stringify(config, null, 2)}\n`, 'utf8');
    await validateDouyinOutput(douyinPages);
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
      bundleInputs: Object.fromEntries(Object.entries(buildResult.metafile.outputs).map(([path, output]) => [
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
  const normalized = JSON.parse(await readFile(appConfigPath, 'utf8'));
  normalized.usePrivacyCheck = true;
  normalized.tabBar.list = await buildTabIcons(stagingRoot, normalized.tabBar);
  await writeFile(appConfigPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
}

async function validateDouyinOutput(douyinPages) {
  const files = await walkFiles(stagingRoot);
  const sourceFiles = files.filter((file) => ['.js', '.json', '.ttml', '.ttss'].includes(extname(file)));
  const forbiddenFile = files.find((file) => ['.wxml', '.wxss'].includes(extname(file)));
  if (forbiddenFile) {
    throw new Error(`抖音产物残留微信模板：${normalizedRelativePath(stagingRoot, forbiddenFile)}`);
  }
  const appConfig = JSON.parse(await readFile(join(stagingRoot, 'app.json'), 'utf8'));
  if (appConfig.workers || appConfig.permission || JSON.stringify(appConfig.pages) !== JSON.stringify(douyinPages)
    || JSON.stringify(appConfig.tabBar.list.map(tab => tab.pagePath)) !== JSON.stringify(douyinPages.filter(page => page !== 'pages/privacy/index'))) {
    throw new Error('抖音查询版路由、权限或标签栏配置异常');
  }
  await validateNativePages(stagingRoot, appConfig.pages);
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
