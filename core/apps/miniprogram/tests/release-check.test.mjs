import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { transform } from 'esbuild';

import { resolveWorkspacePath } from '../../../scripts/resolve-workspace-path.mjs';

import { BUILD_ASSETS } from '../scripts/build-assets.mjs';
import {
  collectDouyinSensitiveApiAudit,
} from '../scripts/douyin-audit-lib.mjs';
import {
  BUILD_STATE_VERSION,
  collectBuildInputFiles,
} from '../scripts/build-state.mjs';
import {
  EXPECTED_APP_PAGES,
  EXPECTED_APP_SUBPACKAGES,
  EXPECTED_TAB_BAR,
  MAX_UPLOAD_FILE_BYTES,
  MAX_UPLOAD_PACKAGE_BYTES,
  MIN_TEXT_CONTRAST_RATIO,
  PUBLIC_INDEXED_PAGES,
  PRODUCTION_APP_ID,
  REQUIRED_RELEASE_CONFIRMATIONS,
  collectReleaseFailures,
  colorContrastRatio,
  isReleaseAuditTextFile,
  releaseConfirmationsFromEnv,
} from '../scripts/release-check-lib.mjs';

function sizesFor(paths, bytes = 1) {
  return paths.map((path) => ({ path, bytes }));
}

const validBuiltFiles = [
  'app.js',
  'app.json',
  'app.wxss',
  'sitemap.json',
  ...BUILD_ASSETS.map(({ output }) => output),
  ...[
    ...EXPECTED_APP_PAGES,
    ...EXPECTED_APP_SUBPACKAGES.flatMap(({ root, pages }) => pages.map((page) => `${root}/${page}`)),
  ].flatMap((page) => [
    `${page}.js`,
    `${page}.json`,
    `${page}.wxml`,
    `${page}.wxss`,
  ]),
];

const validInput = {
  projectConfig: {
    appid: PRODUCTION_APP_ID,
    compileType: 'miniprogram',
    libVersion: '3.17.1',
    miniprogramRoot: 'dist/',
    setting: {
      minified: true,
      minifyWXML: true,
      minifyWXSS: true,
      urlCheck: true,
    },
  },
  privateConfig: {},
  appConfig: {
    pages: EXPECTED_APP_PAGES,
    subPackages: EXPECTED_APP_SUBPACKAGES,
    lazyCodeLoading: 'requiredComponents',
    darkmode: true,
    themeLocation: 'theme.json',
    sitemapLocation: 'sitemap.json',
    window: {
      backgroundColor: '@backgroundColor',
      backgroundTextStyle: '@backgroundTextStyle',
      navigationBarBackgroundColor: '@navigationBarBackgroundColor',
      navigationBarTextStyle: '@navigationBarTextStyle',
    },
    tabBar: {
      color: '@tabBarColor',
      selectedColor: '@tabBarSelectedColor',
      backgroundColor: '@tabBarBackgroundColor',
      borderStyle: '@tabBarBorderStyle',
      list: EXPECTED_TAB_BAR,
    },
  },
  themeConfig: {
    light: {
      backgroundColor: '#fafafa',
      backgroundTextStyle: 'dark',
      navigationBarBackgroundColor: '#fafafa',
      navigationBarTextStyle: 'black',
      tabBarColor: '#737373',
      tabBarSelectedColor: '#a94f31',
      tabBarBackgroundColor: '#fafafa',
      tabBarBorderStyle: 'white',
    },
    dark: {
      backgroundColor: '#111111',
      backgroundTextStyle: 'light',
      navigationBarBackgroundColor: '#111111',
      navigationBarTextStyle: 'white',
      tabBarColor: '#a3a3a3',
      tabBarSelectedColor: '#d47a58',
      tabBarBackgroundColor: '#111111',
      tabBarBorderStyle: 'black',
    },
  },
  sitemapConfig: {
    rules: [
      ...PUBLIC_INDEXED_PAGES.map((page) => ({ action: 'allow', page })),
      { action: 'disallow', page: '*' },
    ],
  },
  confirmedStableVersion: '3.17.1',
  releaseConfirmations: Object.fromEntries(
    REQUIRED_RELEASE_CONFIRMATIONS.map(({ key }) => [key, true]),
  ),
  sourceFiles: [{ path: 'src/app.ts', source: 'App({})' }],
  builtFiles: validBuiltFiles,
  builtFileSizes: sizesFor(validBuiltFiles),
  buildState: {
    version: BUILD_STATE_VERSION,
    buildGraphInputs: ['src/app.ts'],
    sourceFingerprint: 'current-source',
    outputFingerprint: 'current-output',
  },
  currentSourceFingerprint: 'current-source',
  currentOutputFingerprint: 'current-output',
};

describe('mini program release check', () => {
  it('requires reviewed original inputs and matching fingerprints for shared Bluetooth chunks', () => {
    const path = 'shared/chunk-ABC123.js';
    const input = 'src/lib/smart-cube/encrypted-ble.ts';
    const fixture = {
      ...validInput,
      sourceFiles: [{ path: input, source: 'wx.openBluetoothAdapter({})' }],
      uploadFiles: [{ path, source: 'wx.openBluetoothAdapter({})' }],
      buildState: { ...validInput.buildState, bundleInputs: { [path]: [input] } },
    };
    expect(collectReleaseFailures(fixture)).toEqual([]);
    for (const extra of [
      { currentOutputFingerprint: 'changed' },
      { sourceFiles: [] },
      { buildState: { ...fixture.buildState, bundleInputs: { [path]: ['unknown.ts'] } } },
    ]) {
      expect(collectReleaseFailures({ ...fixture, ...extra }).some(failure => failure.includes('蓝牙能力'))).toBe(true);
    }
  });
  it('builds public images from their canonical Mini Program assets', async () => {
    expect(BUILD_ASSETS.filter(asset => /\.(png|jpg)$/.test(asset.output))).toHaveLength(16);
    expect(BUILD_ASSETS).toContainEqual({
      source: expect.stringMatching(/external-timer\.css$/),
      output: 'templates/external-timer.wxss',
    });
    expect(BUILD_ASSETS[0].output).toBe('assets/cuberoot-logo.png');
    expect(BUILD_ASSETS[0].source.replaceAll('\\', '/')).toMatch(
      /\/assets\/brand\/icon-192\.png$/,
    );
    expect(BUILD_ASSETS.map(({ output }) => output)).toEqual(expect.arrayContaining([
      'assets/share-cover.png',
      'assets/contact/youtube.png',
      'assets/contact/wechat.png',
      'assets/contact/ruimin-wechat-qr.jpg',
    ]));
    const packageRoot = resolve(import.meta.dirname, '..');
    const coreRoot = resolve(packageRoot, '..', '..');
    const sharedRoot = resolve(coreRoot, resolveWorkspacePath('@cuberoot/shared'));
    const buildInputs = await collectBuildInputFiles(packageRoot, [
      resolve(sharedRoot, 'src', 'smart_cube', 'relay.ts'),
    ]);
    expect(buildInputs).toContain(BUILD_ASSETS[0].source);
    expect(buildInputs.some((file) => file.replaceAll('\\', '/').endsWith(
      '/packages/shared/src/smart_cube/relay.ts',
    ))).toBe(true);
    expect(buildInputs.some((file) => file.replaceAll('\\', '/').endsWith(
      '/core/package.json',
    ))).toBe(true);
    expect(buildInputs.some((file) => file.replaceAll('\\', '/').endsWith(
      '/core/pnpm-lock.yaml',
    ))).toBe(true);
    expect(buildInputs.some((file) => file.replaceAll('\\', '/').endsWith(
      '/packages/shared/package.json',
    ))).toBe(true);
    const packageJson = JSON.parse(await readFile(
      resolve(packageRoot, 'package.json'),
      'utf8',
    ));
    expect(packageJson.scripts['release:check']).toContain('node scripts/build.mjs');
    const source = await readFile(BUILD_ASSETS[0].source);
    expect(source.subarray(0, 8)).toEqual(Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]));
  });

  it('scans code-like and unknown files without decoding known binary assets', () => {
    expect(isReleaseAuditTextFile('src/app.ts')).toBe(true);
    expect(isReleaseAuditTextFile('src/.env')).toBe(true);
    expect(isReleaseAuditTextFile('dist/runtime.custom')).toBe(true);
    expect(isReleaseAuditTextFile('src/assets/logo.PNG')).toBe(false);
    expect(isReleaseAuditTextFile('dist/engine.wasm')).toBe(false);
  });

  it('accepts a production-shaped configuration', () => {
    expect(collectReleaseFailures(validInput)).toEqual([]);
  });

  it('reports unsafe project configuration instead of silently uploading', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      projectConfig: {
        appid: 'touristappid',
        compileType: 'plugin',
        libVersion: 'trial',
        miniprogramRoot: 'src/',
        setting: {
          minified: false,
          minifyWXML: false,
          minifyWXSS: false,
          urlCheck: false,
        },
      },
      confirmedStableVersion: '3.17.1',
      appConfig: { pages: [] },
    });

    expect(failures).toEqual(expect.arrayContaining([
      'AppID 不是正式小程序 AppID。',
      '基础库仍是 trial 或无效值，请在开发者工具中选择稳定版本。',
      '开发者工具当前基础库 trial 与确认版本 3.17.1 不一致。',
      '上传前必须开启合法域名校验。',
      '上传前必须开启代码压缩：JavaScript、WXML、WXSS。',
      'compileType 必须保持为 miniprogram，避免上传成其他微信项目类型。',
      'miniprogramRoot 必须保持为 dist/。',
      'src/app.json 没有有效页面声明。',
    ]));
  });

  it('honors private developer-tool overrides for compression', () => {
    expect(collectReleaseFailures({
      ...validInput,
      privateConfig: {
        setting: {
          minified: false,
          minifyWXML: true,
          minifyWXSS: true,
          urlCheck: true,
        },
      },
    })).toContain('上传前必须开启代码压缩：JavaScript。');
  });

  it('rejects a valid-shaped AppID belonging to another mini program', () => {
    expect(collectReleaseFailures({
      ...validInput,
      projectConfig: {
        ...validInput.projectConfig,
        appid: 'wx0000000000000000',
      },
    })).toContain('AppID 与 CubeRoot 正式小程序不一致，当前为 wx0000000000000000。');
  });

  it('requires a freshly confirmed matching stable base library', () => {
    expect(collectReleaseFailures({
      ...validInput,
      confirmedStableVersion: '',
    })).toContain('请在开发者工具确认稳定基础库后，用 WECHAT_MINI_LIB_VERSION 明确传入该版本。');

    expect(collectReleaseFailures({
      ...validInput,
      confirmedStableVersion: '3.16.0',
    })).toContain('开发者工具当前基础库 3.17.1 与确认版本 3.16.0 不一致。');
  });

  it('requires every human release gate to be explicitly confirmed', () => {
    expect(releaseConfirmationsFromEnv({
      WECHAT_MINI_SOCKET_DOMAIN_CONFIGURED: '1',
      WECHAT_MINI_BASIC_INFO_APPROVED: '1',
      WECHAT_MINI_FILING_COMPLETED: '0',
      WECHAT_MINI_PRIVACY_REVIEWED: '1',
      WECHAT_MINI_IOS_REAL_DEVICE_TESTED: '1',
      WECHAT_MINI_ANDROID_REAL_DEVICE_TESTED: 'yes',
      WECHAT_MINI_GAN16UI_TESTED: '0',
      WECHAT_MINI_GOCUBE_TESTED: '1',
      WECHAT_MINI_GIIKER_TESTED: '1',
      WECHAT_MINI_MOYU_TESTED: '1',
    })).toEqual({
      externalTimerReviewed: false,
      socketDomainConfigured: true,
      basicInfoApproved: true,
      filingCompleted: false,
      privacyReviewed: true,
      wallpaperAlbumReviewed: false,
      phoneAuthorizationReviewed: false,
      iosRealDeviceTested: true,
      androidRealDeviceTested: false,
      gan16UiTested: false,
      goCubeTested: true,
      giikerTested: true,
      moyuTested: true,
    });

    expect(collectReleaseFailures({
      ...validInput,
      releaseConfirmations: {
        ...validInput.releaseConfirmations,
        filingCompleted: false,
        wallpaperAlbumReviewed: false,
        androidRealDeviceTested: false,
        gan16UiTested: false,
      },
    })).toEqual(expect.arrayContaining([
      '小程序备案尚未确认完成；备案状态完成后，上传时设置 WECHAT_MINI_FILING_COMPLETED=1。',
      '自定义背景相册选图尚未确认在微信后台用户隐私保护指引中声明相册/选图用途及完成真机回归；完成后才能设置 WECHAT_MINI_WALLPAPER_ALBUM_REVIEWED=1。',
      '本次候选版本尚未确认完成 Android 真机回归；回归通过后，上传时设置 WECHAT_MINI_ANDROID_REAL_DEVICE_TESTED=1。',
      'GAN 16 ui 尚未完成 Android 真机连接、转动同步、电量和断线重连回归；通过后，上传时设置 WECHAT_MINI_GAN16UI_TESTED=1。',
    ]));
  });

  it('requires all WeChat assets but excludes Douyin-only files', () => {
    const failures = collectReleaseFailures({
      douyinPages: ['pages/players/index'],
      ...validInput,
      sourceFiles: [
        ...validInput.sourceFiles,
        { path: 'src/douyin/app.json', source: '{}' },
        { path: 'src/custom-tab-bar/index.wxml', source: '' },
        { path: 'src/pages/players/index.wxss', source: '' },
        { path: 'src/assets/logo.png', source: '' },
        { path: 'src/templates/web-route-view.wxml', source: '<template />' },
      ],
      builtFiles: validInput.builtFiles.filter((path) => (
        path !== 'pages/timer/index.wxml'
      )),
    });

    expect(failures).toContain(
      'dist 缺少构建产物：assets/logo.png、pages/timer/index.wxml、templates/web-route-view.wxml。',
    );
  });

  it('rejects a release missing an external build asset', () => {
    const builtFiles = validInput.builtFiles.filter((path) => (
      path !== 'assets/share-cover.png'
    ));

    expect(collectReleaseFailures({
      ...validInput,
      builtFiles,
      builtFileSizes: sizesFor(builtFiles),
    })).toContain('dist 缺少构建产物：assets/share-cover.png。');
  });

  it('rejects development source maps in the upload package', () => {
    const builtFiles = [
      ...validInput.builtFiles,
      'app.js.map',
      'pages/timer/index.js.map',
    ];
    expect(collectReleaseFailures({
      ...validInput,
      builtFiles,
      builtFileSizes: sizesFor(builtFiles),
    })).toContain(
      '正式上传包不能包含 source map：app.js.map、pages/timer/index.js.map。请重新运行非监听构建。',
    );
  });

  it('rejects unexpectedly large upload files and packages', () => {
    const builtFileSizes = sizesFor(
      validBuiltFiles,
      Math.floor(MAX_UPLOAD_PACKAGE_BYTES / validBuiltFiles.length),
    );
    builtFileSizes[0] = {
      path: validBuiltFiles[0],
      bytes: MAX_UPLOAD_FILE_BYTES + 1,
    };
    const totalKibibytes = Math.ceil(
      builtFileSizes.reduce((sum, { bytes }) => sum + bytes, 0) / 1024,
    );

    expect(collectReleaseFailures({
      ...validInput,
      builtFileSizes,
    })).toEqual(expect.arrayContaining([
      'dist 单文件超过项目预算 128 KiB：app.js（129 KiB）。',
      `dist 总体积 ${totalKibibytes} KiB 超过项目预算 512 KiB。`,
    ]));
  });

  it('rejects upload files without measurable size metadata', () => {
    expect(collectReleaseFailures({
      ...validInput,
      builtFileSizes: validInput.builtFileSizes.slice(1),
    })).toContain('dist 缺少体积信息：app.js。');
  });

  it('rejects search indexing of account and generic web routes', () => {
    expect(collectReleaseFailures({
      ...validInput,
      sitemapConfig: {
        rules: [{ action: 'allow', page: '*' }],
      },
    })).toContain(
      'sitemap 只能收录计时和工具页，账号页与通用网页壳必须保持禁止收录。',
    );
  });

  it('rejects a valid sitemap that is detached from the published app config', () => {
    expect(collectReleaseFailures({
      ...validInput,
      appConfig: {
        ...validInput.appConfig,
        sitemapLocation: 'debug-sitemap.json',
      },
    })).toContain(
      'src/app.json 必须继续引用 sitemap.json，避免搜索收录边界与实际发布配置脱钩。',
    );
  });

  it('rejects page and tab bar drift inside the release audit itself', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      appConfig: {
        ...validInput.appConfig,
        pages: [...EXPECTED_APP_PAGES, 'pages/debug/index'],
        tabBar: {
          ...validInput.appConfig.tabBar,
          list: [...EXPECTED_TAB_BAR].reverse(),
        },
      },
    });

    expect(failures).toEqual(expect.arrayContaining([
      `src/app.json 页面清单或顺序已漂移，应为：${EXPECTED_APP_PAGES.join('、')}。`,
      '底部导航必须保持“计时、工具、助手、赛事、我的”五个正式入口及既定顺序。',
    ]));
  });

  it('rejects missing or stale build state', () => {
    expect(collectReleaseFailures({
      ...validInput,
      buildState: null,
    })).toContain('缺少有效的小程序构建状态，请重新运行 build。');

    expect(collectReleaseFailures({
      ...validInput,
      buildState: {
        ...validInput.buildState,
        buildGraphInputs: [],
      },
    })).toContain('缺少有效的小程序构建状态，请重新运行 build。');

    expect(collectReleaseFailures({
      ...validInput,
      currentSourceFingerprint: 'changed-source',
      currentOutputFingerprint: 'changed-output',
    })).toEqual(expect.arrayContaining([
      'dist 不是由当前源码生成，请重新运行 build。',
      'dist 在构建后发生变化，请重新运行 build。',
    ]));
  });

  it('blocks newly introduced privacy-sensitive capabilities', () => {
    const builtFiles = [
      ...validInput.builtFiles,
      'pages/login/index.wxml',
      'pages/profile/index.wxml',
    ];
    const failures = collectReleaseFailures({
      ...validInput,
      builtFiles,
      builtFileSizes: sizesFor(builtFiles),
      sourceFiles: [
        { path: 'src/pages/device/index.ts', source: 'wx.openBluetoothAdapter({})' },
        { path: 'src/pages/login/index.wxml', source: '<button open-type="getPhoneNumber">登录</button>' },
        { path: 'src/pages/profile/index.wxml', source: '<button open-type="chooseAvatar">头像</button>' },
        { path: 'src/pages/import/index.ts', source: 'wx.chooseMessageFile({ count: 1 })' },
      ],
    });

    expect(failures).toEqual([
      'src/pages/profile/index.wxml 使用了微信用户资料能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
      'src/pages/import/index.ts 使用了文件、图片或媒体能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
      'src/pages/device/index.ts 使用了蓝牙能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
      'src/pages/login/index.wxml 使用了手机号能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
    ]);
  });

  it('allows real-time phone authorization only in the reviewed account entry and never quick authorization', () => {
    const realTime = '<button open-type="getRealtimePhoneNumber" />';
    expect(collectReleaseFailures({ ...validInput,
      sourceFiles: [{ path: 'src/pages/account/index.wxml', source: realTime }],
      uploadFiles: [{ path: 'pages/account/index.wxml', source: realTime }],
    })).toEqual([]);
    expect(collectReleaseFailures({ ...validInput,
      sourceFiles: [{ path: 'src/pages/other/index.wxml', source: realTime }],
    }).some((failure) => failure.includes('实时验证手机号'))).toBe(true);
    expect(collectReleaseFailures({ ...validInput,
      sourceFiles: [{ path: 'src/pages/account/index.wxml', source: '<button open-type="getPhoneNumber" />' }],
    }).some((failure) => failure.includes('手机号能力'))).toBe(true);
    expect(collectReleaseFailures({ ...validInput,
      releaseConfirmations: { ...validInput.releaseConfirmations, phoneAuthorizationReviewed: false },
    }).some((failure) => failure.includes('WECHAT_MINI_PHONE_AUTHORIZATION_REVIEWED'))).toBe(true);
  });

  it('blocks privacy declarations that are outside the current review boundary', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      appConfig: {
        ...validInput.appConfig,
        requiredPrivateInfos: [],
        permission: {},
      },
    });

    expect(failures).toContain(
      '当前版本未批准原生隐私能力，src/app.json 不得声明：requiredPrivateInfos、permission。先完成代码、隐私政策和后台指引的联合复核。',
    );
  });

  it('enforces readable native tab bar colors', () => {
    expect(colorContrastRatio('#a94f31', '#fafafa')).toBeGreaterThanOrEqual(
      MIN_TEXT_CONTRAST_RATIO,
    );
    expect(colorContrastRatio('not-a-color', '#fafafa')).toBeNull();

    const failures = collectReleaseFailures({
      ...validInput,
      themeConfig: {
        ...validInput.themeConfig,
        light: {
          ...validInput.themeConfig.light,
          tabBarSelectedColor: '#c15f3c',
        },
      },
    });

    expect(failures).toContain(
      'theme.json 的 tabBar 文字对比度不得低于 4.5:1：light.tabBarSelectedColor/tabBarBackgroundColor（4.05:1）。',
    );
  });

  it('blocks incomplete native theme configuration', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      appConfig: {
        ...validInput.appConfig,
        darkmode: false,
        tabBar: {
          ...validInput.appConfig.tabBar,
          selectedColor: '#c15f3c',
        },
      },
      themeConfig: {
        ...validInput.themeConfig,
        dark: {
          ...validInput.themeConfig.dark,
          navigationBarTextStyle: '',
        },
      },
    });

    expect(failures).toEqual(expect.arrayContaining([
      'src/app.json 必须开启 darkmode 并将 themeLocation 设为 theme.json。',
      '原生窗口和 tabBar 必须完整引用 theme.json 变量：tabBar.selectedColor。',
      'theme.json 必须完整定义浅色和深色原生主题：dark.navigationBarTextStyle。',
    ]));
  });

  it('blocks disabling official on-demand code injection', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      appConfig: {
        ...validInput.appConfig,
        lazyCodeLoading: 'all',
      },
    });

    expect(failures).toContain(
      'src/app.json 必须将 lazyCodeLoading 设为 requiredComponents。',
    );
  });

  it('blocks credentials from entering the upload package', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      sourceFiles: [
        { path: 'src/config.ts', source: "const appSecret = 'do-not-upload';" },
        { path: 'src/key.pem', source: '-----BEGIN PRIVATE KEY-----' },
      ],
    });

    expect(failures).toEqual(expect.arrayContaining([
      'src/config.ts 包含小程序 AppSecret；小程序源码和上传包禁止保存服务端凭据。',
      'src/key.pem 包含私钥；小程序源码和上传包禁止保存服务端凭据。',
    ]));
  });

  it('audits the actual upload output for generated sensitive content', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      uploadFiles: [
        { path: 'app.js', source: "const appSecret = 'generated-secret';" },
        { path: 'pages/timer/index.js', source: 'wx.openBluetoothAdapter({})' },
      ],
    });

    expect(failures).toEqual([
      'app.js 包含小程序 AppSecret；小程序源码和上传包禁止保存服务端凭据。',
      'pages/timer/index.js 使用了蓝牙能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
    ]);
  });

  it('detects privacy-sensitive APIs after the upload bundle aliases wx', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      uploadFiles: [
        {
          path: 'pages/device/index.js',
          source: 'const api=wx;const open=api.openBluetoothAdapter;const profile=api["getUserProfile"]',
        },
      ],
    });

    expect(failures).toEqual([
      'pages/device/index.js 使用了微信用户资料能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
      'pages/device/index.js 使用了蓝牙能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
    ]);
  });

  it('keeps release privacy and credential scanning effective on identifier-minified output', async () => {
    const { code } = await transform(`(() => {
      const nativePlatformApi = wx;
      nativePlatformApi.getLocation({});
      nativePlatformApi.openBluetoothAdapter({});
      nativePlatformApi.request({ data: { appSecret: 'synthetic-forbidden-test-value' } });
    })();`, { minifyIdentifiers: true, minifyWhitespace: true, minifySyntax: true, format: 'iife' });
    expect(code).not.toContain('nativePlatformApi');
    expect(collectReleaseFailures({ ...validInput, uploadFiles: [{ path: 'pages/fixture/index.js', source: code }] }))
      .toEqual(expect.arrayContaining([
        'pages/fixture/index.js 使用了定位能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
        'pages/fixture/index.js 使用了蓝牙能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
        'pages/fixture/index.js 包含小程序 AppSecret；小程序源码和上传包禁止保存服务端凭据。',
      ]));
  });

  it('detects destructured privacy-sensitive APIs in source and upload output', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      sourceFiles: [
        {
          path: 'src/pages/location/index.ts',
          source: 'const { getLocation: locate } = wx;locate({})',
        },
      ],
      uploadFiles: [
        {
          path: 'pages/import/index.js',
          source: 'const api=wx;const {chooseImage:pick}=api;pick({})',
        },
      ],
    });

    expect(failures).toEqual([
      'src/pages/location/index.ts 使用了定位能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
      'pages/import/index.js 使用了文件、图片或媒体能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
    ]);
  });

  it('allows Bluetooth only in the reviewed native smart-cube boundary', () => {
    expect(collectReleaseFailures({
      ...validInput,
      sourceFiles: [
        {
          path: 'src/lib/smart-cube/discover-driver.ts',
          source: 'const api=wx;api.openBluetoothAdapter({});api.startBluetoothDevicesDiscovery({})',
        },
        {
          path: 'src/lib/smart-cube/gan-v4-ble.ts',
          source: 'wx.startBluetoothDevicesDiscovery({});wx.onBLEConnectionStateChange(() => {})',
        },
      ],
      uploadFiles: [
        {
          path: 'pages/smart-cube/index.js',
          source: 'const api=wx;api.notifyBLECharacteristicValueChange({});api.closeBLEConnection({})',
        },
      ],
    })).toEqual([]);
  });

  it('keeps lookalike smart-cube paths outside the Bluetooth boundary', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      sourceFiles: [
        {
          path: 'src/lib/smart-cube/gan-v4-ble-copy.ts',
          source: 'wx.openBluetoothAdapter({})',
        },
      ],
      uploadFiles: [
        {
          path: 'pages/smart-cube/debug.js',
          source: 'const api=wx;api.openBluetoothAdapter({})',
        },
      ],
    });

    expect(failures).toEqual([
      'src/lib/smart-cube/gan-v4-ble-copy.ts、pages/smart-cube/debug.js 使用了蓝牙能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
    ]);
  });

  it('keeps unbundled transport abstractions outside the release privacy boundary', () => {
    expect(collectReleaseFailures({
      ...validInput,
      sourceFiles: [
        {
          path: 'src/lib/smart-cube/transport.ts',
          source: 'export const open = (api) => api.openBluetoothAdapter({})',
        },
      ],
    })).toEqual([]);
  });

  it('detects bracket-form wx calls in source before bundling', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      sourceFiles: [
        { path: 'src/pages/device/index.ts', source: 'const open = wx["openBluetoothAdapter"]' },
      ],
    });

    expect(failures).toEqual([
      'src/pages/device/index.ts 使用了蓝牙能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
    ]);
  });

  it('ignores binary content placeholders while retaining their release metadata', () => {
    expect(collectReleaseFailures({
      ...validInput,
      uploadFiles: [{ path: 'assets/logo.png', source: null }],
    })).toEqual([]);
  });

  it('reports one finding when source and upload output contain the same sensitive content', () => {
    const failures = collectReleaseFailures({
      ...validInput,
      sourceFiles: [{ path: 'src/pages/device/index.ts', source: 'wx.openBluetoothAdapter({})' }],
      uploadFiles: [{ path: 'pages/device/index.js', source: 'wx.openBluetoothAdapter({})' }],
    });

    expect(failures).toEqual([
      'src/pages/device/index.ts、pages/device/index.js 使用了蓝牙能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
    ]);
  });

  it('narrowly allows album photo picking only for native wallpaper and still blocks video/other pages', () => {
    expect(collectReleaseFailures({
      ...validInput,
      sourceFiles: [
        { path: 'src/lib/native-wallpaper.ts', source: 'wx.chooseMedia({});wx.chooseImage({});' },
      ],
      uploadFiles: [
        { path: 'pages/account/index.js', source: 'const api=wx;api.chooseMedia({});api.chooseImage({});' },
        { path: 'pages/account-detail/index.js', source: 'const api=wx;api.chooseMedia({});' },
      ],
    })).toEqual([]);

    expect(collectReleaseFailures({
      ...validInput,
      sourceFiles: [
        { path: 'src/lib/native-wallpaper.ts', source: 'wx.chooseVideo({});' },
      ],
      uploadFiles: [
        { path: 'pages/timer/index.js', source: 'const api=wx;api.chooseImage({});' },
      ],
    })).toEqual([
      'src/lib/native-wallpaper.ts 使用了文件、图片或媒体能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
      'pages/timer/index.js 使用了文件、图片或媒体能力；先更新隐私政策、后台用户隐私保护指引和本检查器的复核边界。',
    ]);
  });

  it('audits Douyin sensitive APIs and reports declared album picking while blocking undeclared APIs', () => {
    const allowed = collectDouyinSensitiveApiAudit({
      sourceFiles: [
        { path: 'src/lib/native-wallpaper.ts', source: 'wx.chooseImage({});wx.chooseMedia({});' },
      ],
      uploadFiles: [
        { path: 'shared/chunk-WALL.js', source: 'const api=tt;api.chooseImage({});api.chooseMedia({});' },
      ],
      buildState: {
        sourceFingerprint: 'src-fp',
        outputFingerprint: 'out-fp',
        bundleInputs: { 'shared/chunk-WALL.js': ['src/lib/native-wallpaper.ts'] },
      },
      currentSourceFingerprint: 'src-fp',
      currentOutputFingerprint: 'out-fp',
    });
    expect(allowed.failures).toEqual([]);
    expect(allowed.declared).toEqual([
      expect.objectContaining({ label: '相册选图', paths: ['shared/chunk-WALL.js'] }),
    ]);

    const blocked = collectDouyinSensitiveApiAudit({
      sourceFiles: [
        { path: 'src/pages/records/index.ts', source: 'tt.chooseMedia({});' },
      ],
      uploadFiles: [
        { path: 'pages/players/index.js', source: 'const api=tt;api.chooseImage({});api.getRecorderManager();' },
        { path: 'shared/chunk-UNVERIFIED.js', source: 'const api=tt;api.chooseMedia({});' },
      ],
      buildState: {
        sourceFingerprint: 'src-fp',
        outputFingerprint: 'out-fp',
        bundleInputs: { 'shared/chunk-UNVERIFIED.js': ['src/pages/records/index.ts'] },
      },
      currentSourceFingerprint: 'src-fp',
      currentOutputFingerprint: 'out-fp',
    });
    expect(blocked.failures).toEqual([
      'pages/players/index.js、shared/chunk-UNVERIFIED.js 使用了未在抖音查询版白名单登记的相册选图能力',
      'pages/players/index.js 使用了未在抖音查询版白名单登记的录音能力',
    ]);
  });
});
