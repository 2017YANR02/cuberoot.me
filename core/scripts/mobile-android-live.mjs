import { androidJava, prepareAndroidAvd } from './mobile-android-setup.mjs';
import { previewStage } from './mobile-preview-setup.mjs';
import { launchedPreviewPid } from './mobile-preview-watch.mjs';
import { ensurePreviewInstalled } from './mobile-preview-install.mjs';
import { syncPreviewWeb } from './mobile-preview-assets.mjs';
import { focusEmulatorWindow } from './mobile-emulator-window.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const packageId = 'me.cuberoot.app.debug';
const liveAction = `${packageId}.LIVE_RELOAD`;
const liveActivity = 'me.cuberoot.app.LiveReloadActivity';

function androidTools() {
  const windows = process.platform === 'win32';
  const adb = windows ? 'adb.exe' : 'adb';
  const defaultSdk = windows ? join(process.env.LOCALAPPDATA || join(homedir(), 'AppData/Local'), 'Android/Sdk')
    : join(homedir(), 'Library/Android/sdk');
  const sdk = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, defaultSdk]
    .find(path => path && existsSync(join(path, 'platform-tools', adb))) || process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || defaultSdk;
  return { sdk, adb: join(sdk, 'platform-tools', adb), emulator: join(sdk, 'emulator', windows ? 'emulator.exe' : 'emulator') };
}

export function androidSdkVersion() {
  const { sdk } = androidTools();
  const versions = [sdk];
  for (const group of ['platforms', 'build-tools', 'ndk', 'cmake']) {
    const directory = join(sdk, group);
    if (!existsSync(directory)) continue;
    for (const release of readdirSync(directory).sort()) {
      const metadata = join(directory, release, 'source.properties');
      if (existsSync(metadata)) versions.push(group, release, readFileSync(metadata, 'utf8'));
    }
  }
  return JSON.stringify(versions);
}

function androidDevices(adb, run) {
  return run(adb, ['devices', '-l']).split(/\r?\n/).flatMap(line => {
    const [serial, state] = line.trim().split(/\s+/);
    if (state !== 'device' && !serial.startsWith('emulator-')) return [];
    const model = line.match(/\bmodel:(\S+)/)?.[1].replaceAll('_', ' ');
    return [{ serial, state, model, emulator: serial.startsWith('emulator-') }];
  });
}

function connectedAndroids(adb, run) {
  return androidDevices(adb, run).filter(device => device.state === 'device');
}

function avdName(adb, serial, run) {
  return run(adb, ['-s', serial, 'emu', 'avd', 'name'], { timeout: 2000 }).split(/\r?\n/)[0].trim();
}

function listAvds(tools, run) {
  return existsSync(tools.emulator) ? run(tools.emulator, ['-list-avds']).split(/\r?\n/).filter(Boolean) : [];
}

export function listAndroidTargets(run) {
  const tools = androidTools();
  let avds = [], connected = [], complete = false;
  const runtimes = new Map();
  if (existsSync(tools.adb)) {
    try { avds = listAvds(tools, run); } catch (error) { console.error(error.message); }
    try {
      connected = androidDevices(tools.adb, run);
      complete = true;
      for (const device of connected.filter(item => item.emulator)) {
        let name;
        try { name = avdName(tools.adb, device.serial, run); } catch { /* Not all booting emulators answer. */ }
        if (!avds.includes(name)) { complete = false; continue; }
        runtimes.set(name, device.state === 'device' ? 'running' : 'starting');
      }
    } catch (error) { console.error(error.message); }
  }
  const simulators = avds.map(avd => ({
    id: `avd:${avd}`,
    name: avds.length === 1 ? 'Android 模拟器' : `Android 模拟器（${avd.replaceAll('_', ' ')}）`,
    runtime: runtimes.get(avd) ?? (complete ? 'stopped' : 'unknown'),
  }));
  if (!avds.length) simulators.push({ id: 'setup', name: 'Android 手机模拟器（未安装 · 自动配置）', needsSetup: true });
  const phones = connected.filter(device => !device.emulator && device.state === 'device')
    .map(({ serial, model }) => ({ id: `phone:${serial}`, name: `${model ?? 'Android'}（安卓真机）` }));
  return [...simulators, ...phones];
}

function runningAvd(adb, avd, run) {
  return connectedAndroids(adb, run).find(device => {
    if (!device.emulator) return false;
    try { return avdName(adb, device.serial, run) === avd; }
    catch { return false; }
  });
}

export function controlAndroidSimulator(target, run, action) {
  if (!target.startsWith('avd:')) return false;
  const { adb } = androidTools();
  let unidentified = false;
  for (const device of androidDevices(adb, run).filter(item => item.emulator)) {
    let name;
    try { name = avdName(adb, device.serial, run); }
    catch { unidentified = true; continue; }
    if (!name) { unidentified = true; continue; }
    if (name !== target.slice(4)) continue;
    if (device.state !== 'device') throw new Error('这个模拟器正在启动。');
    if (action === 'stop') run(adb, ['-s', device.serial, 'emu', 'kill']);
    else focusEmulatorWindow(Number(device.serial.slice('emulator-'.length)), run);
    return true;
  }
  if (unidentified) throw new Error('无法确认模拟器是否已运行。');
  return false;
}

async function bootEmulator({ adb, emulator }, avd, { run, startDetached, log }) {
  if (!existsSync(emulator) || !run(emulator, ['-list-avds']).split(/\r?\n/).includes(avd)) {
    throw new Error('找不到这个安卓模拟器。请在 Android Studio 中打开设备管理器检查。');
  }
  function findSerial() {
    return runningAvd(adb, avd, run)?.serial;
  }
  let serial = findSerial();
  if (!serial) await startDetached(emulator, ['-avd', avd], log);
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    serial ??= findSerial();
    if (serial) {
      try {
        if (run(adb, ['-s', serial, 'shell', 'getprop', 'sys.boot_completed'], { timeout: 5000 }) === '1') return serial;
      } catch {
        serial = undefined;
      }
    }
    await delay(1000);
  }
  throw new Error(`安卓模拟器未能启动。日志位于 ${log}`);
}

function cachedModels(adb) {
  try {
    const names = ['bbox', 'pose'].map(name => 'no_backup/review-models/' + name + '.bin');
    const rows = adb('shell', 'run-as', packageId, 'sha256sum', ...names).split(/\r?\n/);
    const hashes = names.map((name, i) => {
      const [digest, file] = rows[i]?.trim().split(/\s+/) ?? [];
      return file === name && /^[a-f0-9]{64}$/.test(digest) ? digest : null;
    });
    if (hashes.every(Boolean)) return hashes.join(',');
  } catch { /* First install, or run-as unavailable: include both models. */ }
  return '';
}

function installDebugApp(adb, { run, mobile, cache, sdk }) {
  const java = androidJava() ?? (process.platform === 'darwin' ? run('/usr/libexec/java_home', ['-v', '21']) : undefined);
  previewStage('sync');
  syncPreviewWeb({ mobile, cache, platform: 'android', run });
  previewStage('compile');
  run(process.execPath, ['scripts/build-android.ts', 'debug'], {
    cwd: mobile, env: { ...process.env, CUBEROOT_LIVE_PREVIEW: '1', ...(java && { JAVA_HOME: java }), ANDROID_HOME: sdk,
      CUBEROOT_PREVIEW_ABI: adb('shell', 'getprop', 'ro.product.cpu.abi'), CUBEROOT_PREVIEW_WEIGHTS: cachedModels(adb) },
    stdio: 'inherit',
  });
  const apk = join(mobile, 'android/app/build/outputs/apk/debug/app-debug.apk');
  previewStage('install');
  console.log(adb('install', '-r', apk));
}

export function androidPreviewPid(serial, run) {
  return run(androidTools().adb, ['-s', serial, 'shell', 'pidof', packageId], { timeout: 5000 });
}

export async function launchAndroid(target, context) {
  const { run, startServer, port, mobile } = context;
  const tools = androidTools();
  if (target === 'setup') target = 'avd:' + await prepareAndroidAvd(tools, () => listAvds(tools, run), run);
  previewStage('boot');
  const id = target?.slice(target.indexOf(':') + 1);
  let serial;
  if (id && target.startsWith('avd:')) {
    [serial] = await Promise.all([bootEmulator(tools, id, context), startServer()]);
  } else if (id && target.startsWith('phone:')) {
    serial = connectedAndroids(tools.adb, run).find(device => !device.emulator && device.serial === id)?.serial;
    if (serial) await startServer();
  }
  if (!serial) throw new Error('请解锁安卓手机，并通过无线调试配对或用数据线连接后允许 USB 调试。');
  const adb = (...args) => run(tools.adb, ['-s', serial, ...args]);
  const endpoint = `tcp:${port}`;
  const forwards = adb('reverse', '--list').split(/\r?\n/).map(line => line.trim().split(/\s+/));
  const existing = forwards.find(([, devicePort]) => devicePort === endpoint);
  if (existing && existing[2] !== endpoint) throw new Error(`安卓设备上的端口 ${port} 已被其他调试任务占用。`);
  if (!existing) adb('reverse', '--no-rebind', endpoint, endpoint);
  // The timer's embedded review uses the checkout's Next dev server.
  if (!forwards.some(([, devicePort]) => devicePort === 'tcp:3000')) {
    adb('reverse', '--no-rebind', 'tcp:3000', 'tcp:3000');
  }
  ensurePreviewInstalled({ ...context, platform: 'android', target,
    installedIdentity() {
      const suffix = '=' + packageId;
      const packages = adb('shell', 'cmd', 'package', 'list', 'packages', '-f', packageId);
      const line = packages.split(/\r?\n/).find(row => row.startsWith('package:') && row.endsWith(suffix));
      if (!line) return;
      const apk = line.slice('package:'.length, -suffix.length);
      return adb('shell', 'sha256sum', apk).split(/\s+/)[0];
    },
    install: () => installDebugApp(adb, { run, mobile, cache: context.cache, sdk: tools.sdk }),
  });
  previewStage('launch');
  const result = adb('shell', 'am', 'start', '-W', '-S', '-a', liveAction, '-n', `${packageId}/${liveActivity}`);
  if (!result.includes('Status: ok')) throw new Error(result);
  console.log(result);
  return { mode: '--android', platform: 'android', target, serial, pid: await launchedPreviewPid(() => androidPreviewPid(serial, run)) };
}
