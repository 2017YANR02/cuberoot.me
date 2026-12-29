import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { tsImport } from 'tsx/esm/api';

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), 'utf8');

const bleSource = read('../entry/src/main/ets/bridge/HarmonyBle.ets');
const bridgeSource = read('../entry/src/main/ets/bridge/HarmonyBridge.ets');
const indexSource = read('../entry/src/main/ets/pages/Index.ets');
const viteConfig = read('../vite.config.ts');
const syncAssets = read('../scripts/sync-web-assets.mjs');

test('page readiness wakes the notification inbox after an early tap', () => {
  const onPageEnd = indexSource.match(/\.onPageEnd\(\(\) => \{([\s\S]*?)\}\)/)?.[1];
  assert.ok(onPageEnd);
  const events = [];
  const page = {
    webReady: false,
    refreshGeometry() {},
    updateFold() {},
    emitNetwork() {},
    dispatch(name) { if (this.webReady) events.push(name); },
  };
  runInNewContext(onPageEnd, page);
  assert.deepEqual(events, ['cuberoot:launch-url', 'cuberoot:notification-open', 'cuberoot:timer-file']);
  assert.match(bridgeSource, /DeepLinkInbox\.shared\(\)\.takeNotification\(\)/);
  assert.match(read('../src/harmony-host.ts'), /window\.addEventListener\('cuberoot:notification-open', receive\);\s*receive\(\)/);
});

test('Harmony BLE allowlists match shared cube and timer discovery exactly', async () => {
  const cube = '../../../packages/app-ui/src/smart-cube/';
  const { CUBE_GATT_SERVICES, DISCOVERABLE_CUBE_SERVICES } = await tsImport(cube + 'discovery.ts', import.meta.url);
  const { createNativeTimerSource } = await tsImport(cube + 'timer-source.ts', import.meta.url);
  // Capture the real picker request so new timer protocols join both comparisons.
  let timer;
  await createNativeTimerSource({
    async initialize() {},
    async requestDevice(request) { timer = request; return null; },
  }, {}, {}).connect();
  assert.ok(timer);

  const entries = (source, pattern) => {
    const literal = source.match(pattern)?.[1];
    assert.ok(literal, String(pattern));
    return runInNewContext(literal, {});
  };
  const cubePrefixes = entries(read(cube + 'use-smart-cube.ts'), /const SMART_CUBE_NAME_PREFIXES\s*=\s*(\[[^\]]+\])/);
  const nativePrefixes = entries(bridgeSource, /private decodePrefixes\([\s\S]*?const allowed:\s*string\[\]\s*=\s*(\[[^\]]+\])/);
  const nativeServices = entries(bleSource, /const SUPPORTED_SERVICES:\s*string\[\]\s*=\s*(\[[^\]]+\])/);
  assert.deepEqual(new Set(nativePrefixes), new Set([...cubePrefixes, ...timer.namePrefixes]));
  assert.deepEqual(new Set(nativeServices), new Set([
    ...DISCOVERABLE_CUBE_SERVICES, ...CUBE_GATT_SERVICES, ...timer.optionalServices, ...(timer.services ?? []),
  ]));
});

test('HarmonyBle supports GAN Gen1 Device Information service 0000180a', () => {
  const servicesLine = bleSource.match(/const SUPPORTED_SERVICES:[\s\S]*?;/)?.[0] ?? '';
  assert.match(servicesLine, /0000180a-0000-1000-8000-00805f9b34fb/);
});

test('HarmonyBle negotiates ATT MTU > 23 and allows 32B/48B QiYi writes', () => {
  assert.match(bleSource, /const TARGET_ATT_MTU = 517;/);
  assert.match(bleSource, /const MAX_ATT_WRITE_BYTES = 512;/);
  assert.match(bleSource, /gatt\.on\('BLEMtuChange'/);
  assert.match(bleSource, /gatt\.off\('BLEMtuChange'\)/);
  assert.match(bleSource, /session\.gatt\.setBLEMtuSize\(TARGET_ATT_MTU\)/);
  assert.match(bleSource, /await this\.negotiateMtu\(deviceId, session\)/);
  assert.match(bleSource, /getMtu\(deviceId: string\): number \| null \{\s*const session = this\.sessions\.get\(deviceId\);\s*return session\?\.connected \? session\.mtu : null;\s*\}/);
  assert.match(bleSource, /const maxPayload = Math\.max\(DEFAULT_ATT_MTU - 3, session\.mtu - 3\)/);
  assert.doesNotMatch(bleSource, /value\.length > DEFAULT_ATT_MTU - 3/);
});

test('HarmonyBle matches BLE scan prefixes and service UUIDs case-insensitively', () => {
  assert.match(bleSource, /const normalizedPrefixes = prefixes\.map\(/);
  assert.match(bleSource, /const lowerName = name\.toLowerCase\(\);/);
  assert.match(bleSource, /lowerName\.startsWith\(prefix\)/);
  assert.match(bleSource, /const normalizedServices = services\.map\(/);
});

test('HarmonyBridge allows mailto:, https://, and http:// in external URLs', () => {
  const fnBody = bridgeSource.match(/function isExternalUrl\(url: string\): boolean \{([\s\S]*?)\}/)?.[1] ?? '';
  assert.ok(fnBody.includes("url.startsWith('https://')"));
  assert.ok(fnBody.includes("url.startsWith('http://')"));
  assert.ok(fnBody.includes("url.startsWith('mailto:')"));
  assert.ok(!fnBody.includes('javascript:'));
  assert.ok(!fnBody.includes('file:'));
});

test('Harmony bundles embedded-layout.js with table-scroll.js and injects it at document start', () => {
  for (const asset of [
    'embedded-layout.css',
    'installed-page-loading.css',
    'embedded-top-row.js',
    'embedded-search-overlay.js',
    'embedded-page-preview.js',
    'embedded-layout.js',
    'table-scroll.js',
  ]) {
    assert.ok(viteConfig.includes(asset), `vite.config.ts must bundle ${asset}`);
  }
  assert.ok(viteConfig.includes("fileName: 'embedded-layout.js'"));
  assert.ok(viteConfig.includes("'https://localhost'"));

  assert.match(syncAssets, /for \(const name of \['embedded-layout.js', 'startup-mark.svg'\]\)/);
  assert.ok(syncAssets.includes('stat(resolve(targetDir, name))'));
  assert.ok(syncAssets.includes("file === 'embedded-layout.js'"));

  assert.ok(indexSource.includes("await readAppRawfileText(context, 'embedded-layout.js')"));
  assert.ok(indexSource.includes(".javaScriptOnDocumentStart(this.documentStartScripts)"));
  assert.ok(indexSource.includes("scriptRules: ['https://cuberoot.me']"));
});

test('ArkWeb restores each canvas viewport before color clears without resetting subviews', () => {
  const script = read('../entry/src/main/resources/rawfile/webgl-viewport.js');
  assert.ok(indexSource.includes("getRawFileContentSync('webgl-viewport.js')"));
  assert.ok(indexSource.includes("scriptRules: [LOCAL_ORIGIN, 'https://cuberoot.me']"));
  runInNewContext(script, {}); // WebGL2 unavailable

  // Simulate a driver sharing one GPU viewport between independent contexts.
  let active;
  const frames = [];
  class Context {
    COLOR_BUFFER_BIT = 0x4000;
    VIEWPORT = 0x0ba2;
    constructor(rect) { this.rect = rect; }
    getParameter(key) { assert.equal(key, this.VIEWPORT); return this.rect; }
    viewport(...rect) { active = rect; }
    clear(mask) { frames.push([mask, active]); }
  }
  runInNewContext(script, { WebGL2RenderingContext: Context });
  const cube = new Context([0, 0, 945, 585]);
  const inset = new Context([8, 12, 120, 120]);
  cube.clear(0x4100);
  inset.clear(0x4000);
  cube.clear(0x4000);
  inset.clear(0x0100);
  new Context(null).clear(0x4000); // context lost
  assert.deepEqual(frames, [
    [0x4100, cube.rect], [0x4000, inset.rect], [0x4000, cube.rect],
    [0x0100, cube.rect], [0x4000, cube.rect],
  ]);
});

test('WeChat returns allow 1200 ms for a callback and cancel only the matching login', () => {
  const login = read('../entry/src/main/ets/bridge/WechatLogin.ets');
  const ability = read('../entry/src/main/ets/entryability/EntryAbility.ets');
  assert.match(ability, /onBackground\(\)[^{]*\{(?:[^\n]*\n    )*WechatLogin\.noteBackground\(\)/);
  assert.match(ability, /onForeground\(\)[^{]*\{(?:[^\n]*\n    )*WechatLogin\.noteForeground\(\)/);
  assert.match(login, /login\.wentToWechat = true;[\s\S]*clearTimeout\(login\.grace\)/);
  assert.match(login, /!login\.wentToWechat[\s\S]*login\.grace = setTimeout\(\(\) => login\.finish\(\{ cancelled: true \}\), 1200\)/);
  assert.match(login, /if \(WechatLogin\.current !== this\) return;/);
});

test('clipboard writes use the text-only native pasteboard and expose no clipboard reader', () => {
  assert.match(indexSource, /'writeClipboardText'/);
  assert.match(bridgeSource, /pasteboard\.createData\(pasteboard\.MIMETYPE_TEXT_PLAIN, text\)/);
  assert.match(bridgeSource, /await pasteboard\.getSystemPasteboard\(\)\.setData\(data\)/);
  assert.doesNotMatch(bridgeSource, /pasteboard\.getSystemPasteboard\(\)\.getData/);
  assert.match(read('../src/harmony-host.ts'), /await bridgeCall<void>\(bridge\.writeClipboardText\(text\)\)/);
});

test('Harmony opens only an external backup, consumes it once and ignores late shares', async () => {
  const source = read('../entry/src/main/ets/bridge/DeepLinkInbox.ets').replace(/^import .*$/gm, '').replace(/export /g, '');
  const systemShare = { getSharedData: async want => ({ getRecords: () => want.records }) };
  const inbox = runInNewContext(stripTypeScriptTypes(source) + '\nDeepLinkInbox.shared()', { systemShare });
  const open = uri => inbox.acceptWant({ action: 'ohos.want.action.viewData', uri });
  const share = records => inbox.acceptWant({ action: 'ohos.want.action.sendData', records });
  const json = 'file://docs/storage/Users/currentUser/Download/backup.json';
  open(json);
  assert.equal(inbox.takeTimerUri(), json);
  assert.equal(inbox.takeTimerUri(), undefined);
  for (const bad of ['file:///data/storage/private.db', 'file://me.cuberoot.app/private.txt',
    'file://docs/foo/%2e%2e/backup.db', 'file://docs/photo.png']) {
    open(bad);
    assert.equal(inbox.takeTimerUri(), '');
  }
  const uri = 'file://other.app/exports/timer.sqlite3';
  share([{ uri }]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(inbox.takeTimerUri(), uri);
  share([{ uri }]);
  open(json);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(inbox.takeTimerUri(), json);
  assert.equal(inbox.takeAll().length, 0);
  const module = read('../entry/src/main/module.json5');
  for (const utd of ['general.json', 'general.plain-text', 'org.sqlite.database']) {
    assert.ok(module.includes('"' + utd + '", "linkFeature": "FileOpen"'));
    assert.ok(module.includes('"' + utd + '", "maxFileSupported": 1'));
  }
  assert.match(indexSource, /'readTimerFileChunk'/);
});

test('Harmony routes railway and map searches to verified apps, preserving browser fallback', async () => {
  const helpers = bridgeSource.slice(bridgeSource.indexOf('const APP_GALLERY_DETAIL'), bridgeSource.indexOf('const PRINT_WAIT_MS'));
  const external = bridgeSource.slice(bridgeSource.indexOf('  async openExternal('), bridgeSource.indexOf('  async printDocument('));
  const open = runInNewContext(stripTypeScriptTypes(`${helpers}
    const success = () => true, failure = () => false;
    (class Bridge { ${external} }).prototype.openExternal`));
  const calls = [];
  const context = { async openLink(url, { appLinkingOnly }) {
    calls.push([url, appLinkingOnly]);
    if (appLinkingOnly && !installed) throw new Error('no verified app');
  } };
  let installed = false;
  const railway = 'https://kyfw.12306.cn/otn/leftTicket/init?fs=Shanghai&date=2026-12-31';
  const fragment = '#open-railway-app';
  for (const url of [railway, 'https://uri.amap.com/search?keyword=station', 'https://api.map.baidu.com/geocoder?address=station',
    'https://www.google.com/maps/search/?query=station']) {
    const input = url === railway ? url + fragment : url;
    installed = false;
    assert.equal(await open.call({ context }, input), true);
    assert.deepEqual(calls.splice(0), [[url, true], [url, false]]);
    installed = true;
    assert.equal(await open.call({ context }, input), true);
    assert.deepEqual(calls.splice(0), [[url, true]]);
  }
  for (const ordinary of [railway, railway + '#details', railway.replace('kyfw.12306.cn', 'example.org') + fragment]) {
    assert.equal(await open.call({ context }, ordinary), true);
    assert.deepEqual(calls.splice(0), [[ordinary, false]]);
  }
  assert.equal(await open.call({ context }, 'file:///private'), false);
  assert.deepEqual(calls, []);
});

test('direct lookup uses the same service allowlist and name-independent matching as the picker', () => {
  assert.match(bridgeSource, /async bleRequestDevice\(names: string, serviceFilter: string, excludedIds: string\)[\s\S]*?decodeScanServices\(serviceFilter, prefixes\);[\s\S]*?JSON\.parse\(excludedIds\)[\s\S]*?return successValue\(await this\.bluetooth\.requestDevice\(prefixes, services, excluded\)/);
  assert.match(bleSource, /requestDevice\(prefixes: string\[\], services: string\[\], excludedIds: string\[\]\)[\s\S]*?this\.startScan\(id, prefixes, services,/);
  assert.match(bleSource, /!SUPPORTED_SERVICES\.includes\(uuid\)/);
  assert.match(bleSource, /if \(!matchesName && !matchesService && !this\.discoveredIds\.has\(result\.deviceId\)\) continue;/);
});

test('native direct lookup ranks only free cubes across repeated scan batches', async () => {
  const method = bleSource.slice(bleSource.indexOf('  requestDevice('), bleSource.indexOf('  async connect('));
  const scanner = runInNewContext(stripTypeScriptTypes(`class Scan { ${method} } new Scan()`), {
    SCAN_TIMEOUT_MS: 1, setTimeout,
  });
  scanner.startScan = (id, _prefixes, _services, receive) => {
    scanner.scanId = id;
    receive([{ id: 'ee:ff', name: 'GAN', rssi: -9 }]);
    receive([{ id: 'free', name: 'GAN', rssi: -61 }, { id: 'EE:FF', name: 'GAN', rssi: -5 }]);
  };
  scanner.stopScan = () => {};
  assert.equal((await scanner.requestDevice(['GAN'], [], ['EE:FF'])).id, 'free');
  await assert.rejects(scanner.requestDevice(['GAN'], [], ['EE:FF', 'free']), /No smart cube/);
});

test('Harmony retains actual names across split advertisements but isolates scans and unapproved IDs', () => {
  const methods = bleSource.slice(bleSource.indexOf('  private scanCleanup:'), bleSource.indexOf('  requestDevice('));
  const service = '0000180a-0000-1000-8000-00805f9b34fb';
  let receive;
  const ble = {
    on: (_, callback) => { receive = callback; }, off() {}, startBLEScan() {}, stopBLEScan() {},
    ScanDuty: {}, MatchMode: {},
  };
  const scanner = runInNewContext(stripTypeScriptTypes(`class Scan { ${methods} } new Scan()`),
    { ble, SUPPORTED_SERVICES: [service] });
  const seen = [];
  const collect = devices => seen.push(...devices.map(d => d.name));
  scanner.startScan('one', ['GAN'], [service], collect);
  const packet = { deviceId: 'AA:BB', serviceUuids: [service], rssi: -50 };
  receive([packet, { deviceId: 'other', deviceName: 'headphones' }]);
  receive([{ deviceId: packet.deviceId, deviceName: 'GAN16ui' }]);
  receive([packet, { ...packet, deviceName: packet.deviceId }]);
  assert.deepEqual(seen, ['AA:BB', 'GAN16ui', 'GAN16ui', 'GAN16ui']);
  scanner.stopScan('one');
  scanner.startScan('two', ['GAN'], [service], collect);
  receive([packet]);
  assert.equal(seen.at(-1), 'AA:BB');
});

test('ArkWeb fullscreen handles Back before web navigation and restores the normal window on exit', () => {
  const fullscreen = indexSource.match(/private setFullscreen\([\s\S]*?\n  \}/)[0];
  const back = indexSource.match(/onBackPress\(\): boolean \{[\s\S]*?\n  \}/)[0];
  const page = runInNewContext(stripTypeScriptTypes(`class Page { ${fullscreen} ${back} } new Page()`));
  const calls = [];
  page.mainWindow = {
    async setWindowLayoutFullScreen(enabled) { calls.push(enabled); },
    async setWindowSystemBarEnable(bars) { calls.push(Array.from(bars)); },
  };
  page.bridge = { backHandlerReady: false };
  page.dispatch = name => calls.push(name);
  page.setFullscreen({ exitFullScreen() { calls.push('exit'); page.setFullscreen(); } });
  assert.equal(page.onBackPress(), true);
  assert.equal(page.onBackPress(), false);
  page.bridge.backHandlerReady = true;
  assert.equal(page.onBackPress(), true);
  assert.deepEqual(calls, [true, [], 'exit', false, ['status', 'navigation'], 'cuberoot:back']);
  assert.match(indexSource, /\.onFullScreenEnter\(.*this\.setFullscreen\(event\.handler\)/);
  assert.match(indexSource, /\.onFullScreenExit\(.*this\.setFullscreen\(\)/);
  assert.match(indexSource, /restartRenderer\(\): void \{\s*this\.setFullscreen\(\)/);
  assert.match(indexSource, /aboutToDisappear\(\): void \{\s*this\.setFullscreen\(\)/);
});

test('ArkWeb attachments use the original request, a private cache file and the selected document only', async () => {
  const source = read('../entry/src/main/ets/web/DirectDownloads.ets')
    .replace(/^import .*$/gm, '').replace('export class', 'class');
  const events = [];
  const hooks = {};
  class WebDownloadDelegate {
    onBeforeDownload(fn) { hooks.before = fn; }
    onDownloadUpdated(fn) { hooks.update = fn; }
    onDownloadFinish(fn) { hooks.finish = fn; }
    onDownloadFailed(fn) { hooks.fail = fn; }
  }
  const Downloads = runInNewContext(stripTypeScriptTypes(source) + '\nDirectDownloads', {
    webview: { WebDownloadDelegate }, util: { generateRandomUUID: () => 'random' },
    picker: {
      DocumentSaveOptions: class {},
      DocumentViewPicker: class {
        async save(options) { events.push(options.newFileNames[0]); return ['file://picked']; }
      },
    },
    fileIo: {
      OpenMode: { READ_WRITE: 1, TRUNC: 2 },
      async open(uri) { events.push(uri); return { fd: 5 }; },
      async copyFile(src, fd) { events.push([src, fd]); },
      async close() { events.push('close'); },
      async unlink(path) { events.push(['delete', path]); },
    },
  });
  const downloads = new Downloads({ cacheDir: '/cache' }, () => events.push('error'));
  downloads.attach({ setDownloadDelegate: d => assert.ok(d instanceof WebDownloadDelegate) });
  const item = {
    getGuid: () => 'A', getTotalBytes: () => -1, getReceivedBytes: () => 3,
    getUrl: () => 'https://cuberoot.me/asset', getMimeType: () => 'text/csv',
    getSuggestedFileName: () => '比赛.csv', start: path => events.push(path),
    cancel: () => events.push('cancel'),
  };
  for (const invalid of [
    { getUrl: () => 'https://cuberoot.me.evil.invalid/x' },
    { getSuggestedFileName: () => '../bad.csv' },
    { getSuggestedFileName: () => 'bad.exe' },
    { getMimeType: () => 'text/html' },
    { getTotalBytes: () => 32 * 1024 * 1024 + 1 },
  ]) {
    hooks.before({ ...item, ...invalid });
    assert.deepEqual(events.splice(0), ['cancel', 'error']);
  }
  hooks.before(item);
  hooks.update({ ...item, getReceivedBytes: () => 32 * 1024 * 1024 + 1 });
  hooks.finish(item);
  assert.deepEqual(events.splice(0), ['/cache/random', 'cancel', ['delete', '/cache/random'], 'error']);
  hooks.before(item);
  hooks.finish(item);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(events, ['/cache/random', '比赛.csv', 'file://picked', ['/cache/random', 5], 'close', ['delete', '/cache/random']]);
  assert.match(indexSource, /\.onControllerAttached\([\s\S]*?this\.downloads\?\.attach\(this\.controller\)/);
});
