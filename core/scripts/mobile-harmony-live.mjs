import { existsSync, readFileSync, statSync } from 'node:fs';
import { delimiter, dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { openOfficialPage, previewStage, setupError, waitForTool } from './mobile-preview-setup.mjs';
import { launchedPreviewPid } from './mobile-preview-watch.mjs';
import { ensurePreviewInstalled } from './mobile-preview-install.mjs';
import { buildSimulatorProduct, previewDigest } from './mobile-preview-assets.mjs';
import { focusEmulatorWindow } from './mobile-emulator-window.mjs';

const bundle = 'me.cuberoot.app.dev';
// The shared API allows the installed clients' loopback origin on port 1420.
const devicePort = '1420';
const port = '1430';
const windows = process.platform === 'win32';
const studio = process.env.DEVECO_STUDIO_HOME || (windows
  ? join(process.env.ProgramFiles || 'C:/Program Files', 'Huawei/DevEco Studio') : '/Applications/DevEco-Studio.app/Contents');
const emulator = join(studio, windows ? 'tools/emulator/Emulator.exe' : 'tools/emulator/Emulator');
const sdk = process.env.DEVECO_SDK_HOME || join(studio, 'sdk');
const hdc = join(sdk, 'default/openharmony/toolchains', windows ? 'hdc.exe' : 'hdc');

export function harmonySdkVersion() {
  return sdk + readFileSync(join(sdk, 'default/sdk-pkg.json'), 'utf8');
}

const licensePromptPattern = /Please agree to the agreement first|license agreements? that need to be reviewed/i;

function acceptEmulatorLicense(run) {
  run(emulator, ['-license', 'accept'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 8 * 1024 * 1024,
    timeout: 60_000,
  });
}

function runEmulator(run, args, options) {
  try {
    return run(emulator, args, options);
  } catch (error) {
    if (!licensePromptPattern.test(error?.message || '')) throw error;
    acceptEmulatorLicense(run);
    return run(emulator, args, options);
  }
}

function phones(run) {
  const output = runEmulator(run, ['-list', '-details']);
  if (output === '[Empty]') return [];
  return JSON.parse(output).filter(device => ['phone', 'foldable', 'widefold', 'triplefold'].includes(device.deviceType.toLowerCase())
    && Number(device['os.apiVersion']) >= 22);
}

function physicalPhones(run) {
  if (!existsSync(hdc)) return [];
  const devices = [];
  let targets;
  try { targets = run(hdc, ['list', 'targets'], { timeout: 5000 }); }
  catch { return devices; }
  for (const serial of targets.split(/\s+/).filter(key => key && key !== '[Empty]' && !key.startsWith('127.0.0.1:'))) {
    const param = name => run(hdc, ['-t', serial, 'shell', 'param', 'get', name], { timeout: 3000 });
    try {
      if (param('const.product.devicetype') !== 'phone') continue;
      devices.push({ id: 'phone:' + serial, name: (param('const.product.model') || serial) + '（鸿蒙真机）' });
    } catch { /* A device can disconnect between discovery and the model query. */ }
  }
  return devices;
}

export function listHarmonyTargets(run) {
  const setup = { id: 'setup', name: '鸿蒙手机模拟器（未安装 · 自动配置）', needsSetup: true };
  const physical = physicalPhones(run);
  if (!existsSync(emulator)) return [...physical, setup];
  let installed;
  try { installed = phones(run); }
  catch (error) { console.error(error.message); return [...physical, setup]; }
  const targets = installed.map(device => ({
    id: device.uuid,
    name: `${device.name}（鸿蒙模拟器 · ${device['os.osVersion']}）`,
    runtime: { true: 'running', false: 'stopped' }[String(device.isRunning)],
  }));
  return [...physical, ...(targets.length ? targets : [setup])];
}

export function controlHarmonySimulator(target, run, action) {
  if (target === 'setup' || target.startsWith('phone:')) return false;
  const device = phones(run).find(item => item.uuid === target);
  if (String(device?.isRunning) !== 'true') return false;
  if (action === 'stop') run(emulator, ['-stop', device.name]);
  else focusEmulatorWindow(Number(device['hw.hdc.port']), run);
  return true;
}

async function connect(device, { run, startDetached, cache }) {
  const log = join(cache, 'harmony-emulator.log');
  const launchArgs = ['-hvd', device.name, '-path', dirname(device.instancePath), '-imageRoot', device.imageRoot];
  let logOffset = statSync(log, { throwIfNoEntry: false })?.size ?? 0;
  let licenseAccepted = false;
  let child;
  if (String(device.isRunning) !== 'true') {
    child = await startDetached(emulator, launchArgs, log);
  }
  let deadline = Date.now() + 150_000;
  while (Date.now() < deadline) {
    if (child?.exitCode != null && !phones(run).some(d => d.uuid === device.uuid && String(d.isRunning) === 'true')) {
      const recent = readFileSync(log).subarray(logOffset).toString('utf8');
      if (licensePromptPattern.test(recent)) {
        if (!licenseAccepted) {
          licenseAccepted = true;
          try {
            acceptEmulatorLicense(run);
          } catch {
            throw setupError('harmonyTools', '未能自动确认华为模拟器许可。请在 DevEco Studio 的 Device Manager 中启动模拟器并查看协议。');
          }
          logOffset = statSync(log, { throwIfNoEntry: false })?.size ?? 0;
          child = await startDetached(emulator, launchArgs, log);
          deadline = Date.now() + 150_000;
          continue;
        }
        throw setupError('harmonyTools', '未能自动确认华为模拟器许可。请在 DevEco Studio 的 Device Manager 中启动模拟器并查看协议。');
      }
      throw new Error(`鸿蒙模拟器未能启动。日志位于 ${log}`);
    }
    const localTargets = run(hdc, ['list', 'targets']).split(/\s+/).filter(key => /^127\.0\.0\.1:\d+$/.test(key));
    for (const serial of localTargets) {
      const command = (...args) => run(hdc, ['-t', serial, ...args], { timeout: 30_000 });
      if (command('shell', 'param', 'get', 'ohos.qemu.hvd.name') === device.name
          && command('shell', 'param', 'get', 'bootevent.boot.completed') === 'true') return { serial, command };
    }
    await delay(1000);
  }
  throw new Error(`鸿蒙模拟器「${device.name}」未就绪。请检查 DevEco Studio 的 Device Manager。日志位于 ${log}`);
}

function installedIdentity(command) {
  const dump = command('shell', 'bm', 'dump', '-n', bundle);
  const start = dump.indexOf('{');
  if (start === -1) return;
  const info = JSON.parse(dump.slice(start));
  if (info.name === bundle && info.updateTime) return `${info.versionCode}:${info.updateTime}`;
}

export function harmonyPreviewPid(serial, run) {
  return run(hdc, ['-t', serial, 'shell', 'pidof', bundle], { timeout: 5000 }).trim();
}

// The live host currently has no OHPM dependencies. Defer to OHPM as soon
// as either manifest adds one or uses syntax we cannot verify here.
function needsOhpm(directory) {
  try {
    return ['oh-package.json5', 'entry/oh-package.json5'].some(file => {
      const manifest = JSON.parse(readFileSync(join(directory, file), 'utf8'));
      return Object.entries(manifest).some(([key, value]) =>
        /dependencies$/i.test(key) ? Object.keys(value).length > 0 : key === 'scripts');
    });
  } catch { return true; }
}

export function buildHarmonyPreview({ directory, physical, cache, run, force }) {
  const hap = join(directory, 'entry/build/live/outputs/default', physical ? 'entry-default-signed.hap' : 'entry-default-unsigned.hap');
  const dependencies = needsOhpm(directory);
  const build = () => {
    if (dependencies) {
      previewStage('sync');
      run(join(studio, windows ? 'tools/node/node.exe' : 'tools/node/bin/node'),
        [join(studio, 'tools/ohpm/bin/pm-cli.js'), 'install', '--all'], { cwd: directory, stdio: 'inherit' });
    }
    previewStage('compile');
    const hvigor = join(studio, 'tools/hvigor/bin/hvigorw');
    const nodeDir = join(studio, 'tools/node' + (windows ? '' : '/bin'));
    run(windows ? join(nodeDir, 'node.exe') : hvigor, [
      ...(windows ? [hvigor + '.js'] : []), '--mode', 'module', '-p', 'product=live', '-p', 'module=entry@default',
      '-p', 'buildMode=debug', 'assembleHap',
    ], { cwd: directory, stdio: 'inherit', env: {
      ...process.env, DEVECO_SDK_HOME: sdk, JAVA_HOME: join(studio, windows ? 'jbr' : 'jbr/Contents/Home'),
      PATH: nodeDir + delimiter + process.env.PATH,
    } });
  };
  if (physical || dependencies) build();
  else {
    const inputs = ['AppScope', 'hvigor', 'hvigorfile.ts', 'build-profile.json5', 'oh-package.json5',
      'oh-package-lock.json5', 'entry/oh-package.json5', 'entry/src', 'entry/hvigorfile.ts',
      'entry/build-profile.json5', 'entry/obfuscation-rules.txt'].map(path => join(directory, path));
    buildSimulatorProduct({ cache, platform: 'harmony', product: hap, force, build,
      revision: () => previewDigest([import.meta.filename, ...inputs], [harmonySdkVersion(), studio]) });
  }
  return hap;
}

export async function launchHarmony(target, context) {
  const { core, cache, run, startServer } = context;
  const directory = resolve(core, 'apps/harmony');
  if (target === 'setup' && !existsSync(emulator)) {
    previewStage('deveco');
    openOfficialPage('https://developer.huawei.com/consumer/cn/deveco-studio/', run);
    if (!await waitForTool(() => existsSync(emulator))) {
      throw setupError('deveco', '请安装 DevEco Studio 并完成首次配置后重试。');
    }
  }
  const physical = target.startsWith('phone:');
  let device;
  if (target === 'setup') {
    let installed;
    try { installed = phones(run); }
    catch (error) { throw setupError('harmonyTools', error.message); }
    device = installed.find(item => item.deviceType.toLowerCase() === 'phone') ?? installed[0];
    if (!device) {
      const version = 'HarmonyOS 6.0.2(22)';
      // Accept CLI emulator agreements up front so first-time setup does not stall on stdin prompts.
      try { acceptEmulatorLicense(run); } catch { /* Surface any actual tool failure from the commands below. */ }
      function imageVersion(downloadedOnly) {
        const args = ['-imageList', '-deviceType', 'phone'];
        if (downloadedOnly) args.push('-downloaded', 'true');
        const output = runEmulator(run, args);
        const images = output === '[Empty]' ? [] : JSON.parse(output);
        const compatible = images.filter(image => image.deviceType?.toLowerCase() === 'phone'
          && (!downloadedOnly || String(image.downloaded) === 'true')
          && Number(image.osVersion?.match(/\((\d+)\)/)?.[1]) >= 22);
        return (compatible.find(image => image.osVersion === version)
          || compatible.find(image => image.releaseType === 'Release') || compatible[0])?.osVersion;
      }
      let selectedVersion;
      try {
        selectedVersion = imageVersion(true);
        if (!selectedVersion) {
          previewStage('download');
          selectedVersion = imageVersion(false);
          if (!selectedVersion) throw new Error('华为目录中没有兼容的手机镜像。');
          run(emulator, ['-install', '-deviceType', 'phone', '-osVersion', selectedVersion], { stdio: ['ignore', 'inherit', 'inherit'] });
        }
      } catch (error) { throw setupError('harmonyImage', error.message); }
      previewStage('create');
      const name = 'CubeRoot Phone';
      const existing = phones(run);
      device = existing[0];
      if (!device) {
        try { run(emulator, ['-create', name, '-deviceType', 'phone', '-osVersion', selectedVersion]); }
        catch (error) {
          if (!phones(run).some(phone => phone.name === name)) throw setupError('harmonyImage', error.message);
        }
        device = phones(run).find(phone => phone.name === name);
      }
    }
    if (!device) throw setupError('harmonyImage', '华为工具未能创建手机模拟器。');
    target = device.uuid;
  } else if (!physical) device = phones(run).find(candidate => candidate.uuid === target);
  if (!physical && !device) throw new Error('所选鸿蒙模拟器已不存在，请重新打开 CubeRoot Dev。');
  previewStage('boot');
  const connection = physical ? {
    serial: target.slice(6),
    command: (...args) => run(hdc, ['-t', target.slice(6), ...args], { timeout: 30_000 }),
  } : connect(device, context);
  const [{ serial, command }] = await Promise.all([
    connection, startServer(directory, port, join(cache, 'harmony-vite.log')),
  ]);
  const source = `tcp:${devicePort}`;
  const destination = `tcp:${port}`;
  const hasForward = () => command('fport', 'ls').split('\n').some(line => {
    const [targetSerial, from, to, direction] = line.trim().split(/\s+/);
    return targetSerial === serial && from === source && to === destination && direction === '[Reverse]';
  });
  if (!hasForward()) {
    const result = command('rport', source, destination);
    if (!hasForward()) throw new Error(`鸿蒙开发端口转发失败。 ${result}`);
  }

  ensurePreviewInstalled({ ...context, platform: 'harmony', target,
    installedIdentity: () => installedIdentity(command),
    install: () => {
      const hap = buildHarmonyPreview({ directory, physical, cache, run, force: context.force });
      if (physical) {
        const signed = statSync(hap, { throwIfNoEntry: false });
        const unsigned = statSync(join(dirname(hap), 'entry-default-unsigned.hap'), { throwIfNoEntry: false });
        if (!signed || (unsigned && signed.mtimeMs < unsigned.mtimeMs)) {
          throw new Error('鸿蒙真机需要为 live 产品配置设备调试签名后再安装。');
        }
      }
      previewStage('install');
      const output = command('install', '-r', hap);
      if (!/success/i.test(output)) throw new Error(output || '鸿蒙开发包安装失败。');
    },
  });
  previewStage('launch');
  const result = command('shell', 'aa', 'start', '-a', 'EntryAbility', '-b', bundle);
  if (!/success/i.test(result)) throw new Error(result || 'CubeRoot 鸿蒙开发版启动失败。');
  return { mode: '--harmony', platform: 'harmony', target, serial, pid: await launchedPreviewPid(() => harmonyPreviewPid(serial, run)) };
}
