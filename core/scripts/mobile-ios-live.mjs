import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { execFile, spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { BlockList, createConnection, createServer, isIPv6 } from 'node:net';
import { homedir, networkInterfaces, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { ensurePreviewInstalled, previewReceiptPath } from './mobile-preview-install.mjs';
import { lockPreviewResource } from './mobile-preview-resource.mjs';
import { startNativeWatch, watchNativePreview } from './mobile-preview-watch.mjs';
import { previewStage, setupError } from './mobile-preview-setup.mjs';
import { harmonySdkVersion, harmonyPreviewPid, controlHarmonySimulator, launchHarmony, listHarmonyTargets } from './mobile-harmony-live.mjs';
import { androidSdkVersion, androidPreviewPid, controlAndroidSimulator, launchAndroid, listAndroidTargets } from './mobile-android-live.mjs';
import { appleBuildEnvironment, buildAppleSimulator, devicePreviewDerivedData } from './mobile-ios-preview-cache.mjs';
import { syncPreviewWeb } from './mobile-preview-assets.mjs';

const mobile = realpathSync(fileURLToPath(new URL('../apps/mobile/', import.meta.url)));
const cache = fileURLToPath(new URL('../../.tmp/cache/ios-live/', import.meta.url));
const bundleId = 'me.cuberoot.app';
const watchBundleId = `${bundleId}.watchkitapp`;
const simulatorProducts = join(tmpdir(), 'cuberoot-mobile-ios-derived-data/Build/Products');
const installContext = { core: join(mobile, '../..'), cache, run, force: process.argv.includes('--rebuild'),
  sdkVersion(platform) {
    if (platform === 'android') return androidSdkVersion();
    if (platform === 'harmony') return harmonySdkVersion();
    return run('xcrun', ['xcodebuild', '-version']) + run('xcrun', ['--sdk',
      platform === 'watchOS' ? 'watchos' : 'iphoneos', '--show-sdk-build-version']);
  } };
// The API already permits this loopback origin for installed-client development.
const port = '1420';
const url = `http://127.0.0.1:${port}`;
const log = join(cache, 'vite.log');
const script = fileURLToPath(import.meta.url);
const launcherSimulatorNames = [
  'iPhone Duo',
  'iPhone 18 Pro',
  'iPad (A16)',
  'iPad mini (A20 Pro)',
  'iPad Pro 11-inch (M5)',
  'iPad Pro 13-inch (M5)',
  'Apple Watch Ultra 4 (49mm)',
  'CubeRoot Watch Store zh-Hans',
];

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `${command} ${args.join(' ')} failed.`);
  return result.stdout?.trim();
}

const exec = promisify(execFile);
const sim = (...args) => run('xcrun', ['simctl', ...args]);
const device = (...args) => run('xcrun', ['devicectl', ...args]);
const listDeviceHub = () => JSON.parse(device('list', 'devices', '--quiet', '--json-output', '-')).result.devices;

// Older installed pickers already call --list-simulators on each open. Upgrade that
// calling app once; ordinary CLI listings and current pickers do not run the installer here.
function migrateLegacyLauncher() {
  if (process.platform !== 'darwin' || process.env.CUBEROOT_LAUNCHER_CHECKED === '1') return;
  const caller = run('/bin/ps', ['-p', String(process.ppid), '-o', 'comm=']);
  if (!caller.endsWith('/CubeRoot Dev.app/Contents/MacOS/Launch')) return;
  const applications = dirname(dirname(dirname(dirname(caller))));
  run('/bin/zsh', [join(dirname(script), '安装 CubeRoot Dev.command'), applications, '--if-needed']);
}

function availableSimulators() {
  const { devices } = JSON.parse(sim('list', 'devices', 'available', '-j'));
  return Object.entries(devices).flatMap(([runtime, entries]) => {
    const match = runtime.match(/^com\.apple\.CoreSimulator\.SimRuntime\.(iOS|watchOS)-(\d+)-(\d+)(?:-(\d+))?/);
    if (!match) return [];
    const [, platform, major, minor, patch] = match;
    const version = [major, minor, patch].filter(Boolean).join('.');
    return entries.map(({ udid, name, state }) => ({ id: udid, name, state, platform, version }));
  });
}

// The store screenshot watch is a locally configured device, not a stock Xcode model.
const stockModels = launcherSimulatorNames.filter(name => name !== 'CubeRoot Watch Store zh-Hans');
const setupPrefix = 'setup:';
function missingModel(name) {
  return { id: setupPrefix + name, name: name + '（未安装 · 自动配置）' };
}

function simulatorTargets(includeMissing = false) {
  let simulators;
  try { simulators = availableSimulators(); }
  catch (error) {
    if (!includeMissing) throw error;
    console.error(error.message);
    return stockModels.map(missingModel);
  }
  const hubIds = new Set();
  try {
    for (const { hardwareProperties } of listDeviceHub()) {
      if (hardwareProperties.reality === 'simulated') hubIds.add(hardwareProperties.udid.toUpperCase());
    }
  } catch (error) {
    console.error(error.message);
  }
  return launcherSimulatorNames.flatMap(name => {
    const matches = simulators.filter(simulator => simulator.name === name);
    const inHub = matches.filter(({ id }) => hubIds.has(id.toUpperCase()));
    const candidates = inHub.length ? inHub : matches;
    const target = candidates.find(({ state }) => state === 'Booted') ?? candidates[0];
    if (!target) return includeMissing && stockModels.includes(name) ? [missingModel(name)] : [];
    const { id, platform, version, state } = target;
    const runtime = { Booted: 'running', Booting: 'starting', Shutdown: 'stopped', ShuttingDown: 'stopping' }[state];
    return [{ id, name: `${name}（${platform} ${version} 模拟器）`, runtime }];
  });
}

function provisionSimulator(name) {
  if (!stockModels.includes(name)) throw new Error('未知的模拟器机型。');
  try { run('xcrun', ['xcodebuild', '-version']); }
  catch {
    run('/usr/bin/open', ['https://apps.apple.com/app/xcode/id497799835']);
    throw new Error('请安装并打开完整版 Xcode，完成首次配置后重试。');
  }
  const existing = () => availableSimulators().find(device => device.name === name);
  const compatible = () => JSON.parse(sim('list', 'runtimes', '-j')).runtimes
    .filter(runtime => runtime.isAvailable && runtime.supportedDeviceTypes?.some(type => type.name === name))
    .sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }))[0];
  let device = existing();
  if (device) return device.id;
  let runtime = compatible();
  if (!runtime) {
    const platform = name.startsWith('Apple Watch') ? 'watchOS' : 'iOS';
    // Apple's standard iOS 27.2 image excludes iPhone19,4. Pin the official Duo image for our preset.
    const build = name === 'iPhone Duo' ? ['-buildVersion', '24B91016s'] : [];
    console.error(`正在通过 Xcode 下载 ${name} 的模拟器运行时…`);
    try {
      run('xcrun', ['xcodebuild', '-downloadPlatform', platform, ...build], { stdio: ['ignore', 2, 2] });
    } catch (error) {
      throw new Error(`Xcode 下载失败。请在 Xcode 设置的 Components 中安装支持 ${name} 的运行时后重试。 ${error.message}`);
    }
    // Xcode may also have created the default device during installation.
    device = existing();
    if (device) return device.id;
    runtime = compatible();
    if (!runtime) throw new Error(`当前 Xcode 没有支持 ${name} 的运行时。请更新 Xcode 并检查 Components。`);
  }
  const type = runtime.supportedDeviceTypes.find(type => type.name === name);
  return sim('create', name, type.identifier, runtime.identifier);
}

function findSimulator(selected) {
  if (selected?.startsWith(setupPrefix)) {
    const name = selected.slice(setupPrefix.length);
    if (!stockModels.includes(name)) throw new Error('未知的模拟器机型。');
    // Both Finder and the web picker can request the same missing model at once.
    const lock = join(homedir(), 'Library/Caches/me.cuberoot.simulator-setup.lock');
    selected = run('/bin/zsh', ['-ec', 'zmodload zsh/system; : >> "$1"; zsystem flock -t 3600 "$1"; shift; "$@"',
      'cuberoot-simulator', lock, process.execPath, script, '--prepare-simulator', name], { stdio: ['ignore', 'pipe', 'inherit'] });
  }
  const simulators = availableSimulators();
  if (selected) {
    const target = simulators.find(({ id }) => id === selected);
    if (!target) throw new Error('这个模拟器已不可用。请重新打开 CubeRoot Dev 并选择设备。');
    return target;
  }
  const matches = simulators.filter(({ name }) => name === 'iPhone Duo');
  if (matches.length === 1) return matches[0];
  const booted = matches.filter(({ state }) => state === 'Booted');
  if (booted.length === 1) return booted[0];
  throw new Error('请在 Device Hub 中创建或启动一个 iPhone Duo 模拟器。');
}

function listeners(address, listenPort = port) {
  const selector = isIPv6(address) ? `-i6TCP@[${address}]:${listenPort}` : `-i4TCP@${address}:${listenPort}`;
  const listener = spawnSync('/usr/sbin/lsof', ['-nP', selector, '-sTCP:LISTEN', '-t'], { encoding: 'utf8' });
  if (listener.error) throw listener.error;
  if (listener.status === 1 && !listener.stdout.trim() && !listener.stderr.trim()) return [];
  if (listener.status !== 0) throw new Error(`无法检查端口 ${listenPort}。`);
  return listener.stdout.trim().split(/\s+/);
}

function hasMobileServer(directory, listenPort) {
  const pids = listeners('127.0.0.1', listenPort);
  if (!pids.length) return false;
  if (pids.length === 1) {
    const pid = pids[0];
    const cwd = run('/usr/sbin/lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn']);
    const command = run('/bin/ps', ['-p', pid, '-o', 'command=']);
    if (cwd.split('\n').includes(`n${directory}`) && command.includes('/vite/bin/vite.js')) return true;
  }
  throw new Error(`端口 ${listenPort} 已被其他程序占用。关闭该程序后再打开 CubeRoot Dev。`);
}

async function startDetached(command, args, logPath, directory = mobile, env = process.env) {
  const output = openSync(logPath, 'a');
  const child = spawn(command, args, { cwd: directory, env, shell: process.platform === 'win32' && command === 'pnpm', windowsHide: true, detached: true, stdio: ['ignore', output, output] });
  closeSync(output);
  await new Promise((resolve, reject) => {
    child.once('spawn', resolve);
    child.once('error', reject);
  });
  child.unref();
  return child;
}

async function startServer(directory = mobile, listenPort = port, serverLog = log) {
  const lock = lockPreviewResource(cache, 'vite-' + listenPort);
  try {
    await ensureServerReady(directory, listenPort, serverLog);
  } finally { lock.close(); }
}

async function ensureServerReady(directory, listenPort, serverLog) {
  const windows = process.platform === 'win32';
  const previewId = createHash('sha256').update(realpathSync(directory)).digest('hex');
  // A running preview identifies its checkout. Keep the process checks for older servers.
  if (!windows) {
    const response = await fetch('http://127.0.0.1:' + listenPort, { signal: AbortSignal.timeout(700), redirect: 'error' }).catch(() => null);
    if (response?.ok && response.headers.get('X-CubeRoot-Preview') === previewId &&
        (await response.text()).includes('/src/main.tsx')) return;
  }
  async function running() {
    if (!windows) return hasMobileServer(directory, listenPort);
    let response;
    try {
      response = await fetch(`http://127.0.0.1:${listenPort}/`, { method: 'HEAD', signal: AbortSignal.timeout(2500) });
    } catch (error) {
      if (error.cause?.code === 'ECONNREFUSED') return false;
      throw error;
    }
    if (response.headers.get('X-CubeRoot-Preview') === previewId) return true;
    throw new Error(`端口 ${listenPort} 已被其他开发服务占用。`);
  }
  if (!await running()) {
    const args = directory === mobile ? ['dev', '--port', listenPort, '--strictPort'] : ['dev'];
    await startDetached('pnpm', args, serverLog, directory, { ...process.env, CUBEROOT_VITE_PREVIEW_ID: previewId });
  }

  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${listenPort}`, { signal: AbortSignal.timeout(700) });
      if (response.ok && (await response.text()).includes('/src/main.tsx') && await running()) return;
    } catch (error) {
      if (!(error instanceof TypeError) && error.name !== 'TimeoutError') throw error;
    }
    await delay(250);
  }
  throw new Error(`CubeRoot 开发服务未能启动。日志位于 ${serverLog}`);
}

function simulatorInstallIdentity(udid, id) {
  const result = spawnSync('xcrun', ['simctl', 'get_app_container', udid, id, 'app'], { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) return;
  const app = result.stdout.trim();
  if (id === bundleId) {
    const config = JSON.parse(readFileSync(join(app, 'capacitor.config.json'), 'utf8'));
    if (config.server?.url !== url) return;
  }
  // Installing into the same simulator path can replace the signed executable and assets.
  const signature = spawnSync('/usr/bin/codesign', ['-dvvv', app], { encoding: 'utf8' });
  if (signature.status !== 0) throw new Error(signature.stderr);
  return signature.stderr.match(/^CDHash=(.+)$/m)?.[1];
}

function prepareReviewRust(triple) {
  // Start the optimized Rust build alongside asset sync and Xcode preparation.
  // Cargo serializes access to the target. The Xcode phase still verifies the
  // same inputs and handles missing targets or a failed speculative build.
  spawn('/bin/sh', ['../../scripts/build-ios-review.sh', '--prepare-rust', triple], {
    cwd: join(mobile, 'ios/App'), stdio: 'inherit',
    env: { ...process.env, SRCROOT: join(mobile, 'ios/App'), CONFIGURATION: 'Debug' },
  }).on('error', error => console.warn(error.message));
}

function prepareIosPreview(triple) {
  previewStage('sync');
  prepareReviewRust(triple);
  syncPreviewWeb({ mobile, cache, platform: 'ios', run });
}

function installLiveApp(udid, waitForBoot) {
  prepareIosPreview('aarch64-apple-ios-sim');
  previewStage('compile');
  const builtApp = join(simulatorProducts, 'Debug-iphonesimulator/App.app');
  buildAppleSimulator({ ...installContext, platform: 'iOS', product: builtApp, mobile });
  const stage = mkdtempSync(join(cache, 'install-'));
  try {
    const app = join(stage, 'App.app');
    run('/usr/bin/ditto', [builtApp, app]);
    const path = join(app, 'capacitor.config.json');
    const config = JSON.parse(readFileSync(path, 'utf8'));
    config.server = { ...config.server, url };
    writeFileSync(path, JSON.stringify(config, null, 2));
    // Only the staged simulator package sees this URL. Refresh its ad-hoc resource seal.
    run('/usr/bin/codesign', ['--force', '--sign', '-', '--preserve-metadata=entitlements', app]);
    waitForBoot();
    previewStage('install');
    sim('install', udid, app);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

function pairedAppleDevices(devices = listDeviceHub()) {
  return devices.filter(({ hardwareProperties, connectionProperties }) =>
    hardwareProperties.reality === 'physical' && /^(iPhone|iPad|Watch)/.test(hardwareProperties.productType)
    && connectionProperties.pairingState === 'paired')
    .map(({ hardwareProperties, deviceProperties, connectionProperties }) => ({
      id: hardwareProperties.udid,
      name: deviceProperties.name,
      family: hardwareProperties.productType.startsWith('Watch') ? 'Apple Watch' : hardwareProperties.productType.split(/\d/)[0],
      peer: connectionProperties.tunnelIPAddress,
      connected: connectionProperties.tunnelState === 'connected',
    }));
}

const tunnelQuery = udid => ['device', 'info', 'details', '--device', udid, '--timeout', '15', '--quiet', '--json-output', '-'];
const tunnelAddress = output => JSON.parse(output).result.connectionProperties.tunnelIPAddress;
const pairedTunnel = udid => tunnelRoute(tunnelAddress(device(...tunnelQuery(udid))));

function tunnelRoute(peer) {
  if (!isIPv6(peer) || !peer.startsWith('fd')) throw new Error('请解锁设备并确认它已连接到 Mac。');
  const route = run('/sbin/route', ['-n', 'get', '-inet6', peer]);
  const iface = route.match(/interface:\s+(utun\d+)\b/)?.[1];
  for (const address of networkInterfaces()[iface] ?? []) {
    if (address.family !== 'IPv6' || !address.address.startsWith('fd') || !address.cidr) continue;
    const subnet = new BlockList();
    subnet.addSubnet(address.address, Number(address.cidr.split('/')[1]), 'ipv6');
    if (subnet.check(peer, 'ipv6')) return { host: address.address, peer };
  }
  throw new Error('暂时无法连接设备。请解锁手机后再试一次。');
}

// Open the installed app without rebuilding it or putting pairing secrets on
// the command line. The same on-screen code check as Bonjour is still required.
function openWiredTrackpad(listener) {
  if (!/^\d+$/.test(listener) || Number(listener) < 1024 || Number(listener) > 65535) {
    throw new Error('无效的触控板端口。');
  }
  const devices = listDeviceHub().filter(({ hardwareProperties: hw, connectionProperties: connection }) =>
    hw.reality === 'physical' && /^(iPhone|iPad)/.test(hw.productType) &&
    connection.pairingState === 'paired' && connection.transportType === 'wired');
  if (devices.length !== 1) throw new Error('请只用数据线连接一台已配对的 iPhone 或 iPad。');
  const udid = devices[0].hardwareProperties.udid;
  const url = new URL('me.cuberoot.app://trackpad');
  url.searchParams.set('host', pairedTunnel(udid).host);
  url.searchParams.set('port', listener);
  device('device', 'process', 'launch', '--device', udid, '--payload-url', url.href,
    '--timeout', '12', '--quiet', '--json-output', '-', bundleId);
}

function forwardPairedDevice(host, peer, listenPort) {
  if (![port, '3000'].includes(listenPort)) throw new Error('未知的开发预览端口。');
  const server = createServer(client => {
    if (client.remoteAddress !== peer) {
      client.destroy();
      return;
    }
    const upstream = createConnection({ host: '127.0.0.1', port: Number(listenPort) });
    client.on('error', () => upstream.destroy());
    upstream.on('error', () => client.destroy());
    client.on('close', () => upstream.destroy());
    upstream.on('close', () => client.destroy());
    client.pipe(upstream).pipe(client);
  });
  server.listen({ host, port: Number(listenPort), ipv6Only: true });
  setInterval(() => {
    const addresses = Object.values(networkInterfaces()).flat();
    if (!addresses.some(address => address.address === host)) process.exit();
  }, 10_000).unref();
}

async function startPairedProxy({ host, peer }, listenPort = port) {
  const args = [script, '--paired-proxy', host, peer];
  // Older launchers already forward 1420 with these same arguments.
  if (listenPort !== port) args.push(listenPort);
  let spawned = false;
  for (let attempt = 0; attempt < 30; attempt++) {
    const { stdout } = await exec('/usr/sbin/lsof', ['-nP', `-i6TCP@[${host}]:${listenPort}`, '-sTCP:LISTEN', '-t'])
      .catch(error => {
        if (error.code === 1 && !error.stderr && !error.stdout) return { stdout: '' };
        throw error;
      });
    const pid = stdout.trim();
    if (pid) {
      const command = run('/bin/ps', ['-p', pid, '-o', 'command=']);
      if (command.endsWith(args.join(' '))) return;
      break;
    }
    if (!spawned) {
      await startDetached(process.execPath, args, join(cache, 'duo-device.log'));
      spawned = true;
    }
    await delay(200);
  }
  throw new Error(`设备的 ${listenPort} 端口转发未能启动。`);
}

function appQuery(udid, id) {
  return ['device', 'info', 'apps', '--device', udid, '--timeout', '15',
    '--filter', `bundleIdentifier == '${id}'`, '--quiet', '--json-output', '-'];
}

// The CLI may report only a generic launch failure on stderr. Inspect the
// structured cause in memory without recording arguments or the device report.
async function openInstalledApp(args, id, udid) {
  const launch = spawnSync('xcrun', ['devicectl', ...args, id], { encoding: 'utf8' });
  if (launch.error) throw launch.error;
  if (launch.status !== 0) {
    const report = (launch.stderr || '') + (launch.stdout || '');
    if (/0xe8008026|provisioning profile requires online authorization/i.test(report)) {
      throw setupError('appleAuthorization', 'Apple 开发版联网验证失败（0xe8008026）。请换一个能访问 ppq.apple.com 的网络后重试。');
    }
    if (/NSPOSIXErrorDomain error 85\b|Launchd job spawn failed|CoreDeviceError error 10004\b/.test(report)) {
      throw setupError('appleLaunchExit', '开发版已安装，但启动时退出。请检查设备联网验证和系统日志。');
    }
    throw new Error(launch.stderr?.trim() || '无法启动设备上的开发版。');
  }
  const pid = JSON.parse(launch.stdout).result?.process?.processIdentifier;
  if (!Number.isSafeInteger(pid) || pid <= 0) throw setupError('appleLaunchExit', '未取得开发版进程编号。');
  // CoreDevice can return a PID before the system finishes authorizing the app.
  await delay(1200);
  const { result } = JSON.parse(device('device', 'info', 'processes', '--device', udid, '--timeout', '10',
    '--filter', `processIdentifier == ${pid}`, '--quiet', '--json-output', '-'));
  if (!result.runningProcesses.some(row => row.processIdentifier === pid)) {
    throw setupError('appleLaunchExit', '开发版已安装，但进程在启动后立即退出。');
  }
  return pid;
}

function physicalInstallIdentity(output) {
  const { result } = JSON.parse(output);
  const installed = result.apps[0];
  // CoreDevice assigns a fresh bundle container to each installed build.
  if (installed?.builtByDeveloper && installed.url) return JSON.stringify([installed.url, installed.bundleVersion]);
}

// Look only in the preview app's own model cache. An absent or inaccessible
// container (including first install) always gets the complete signed package.
function cachedPreviewWeights(udid) {
  try {
    const { result } = JSON.parse(device('device', 'info', 'files', '--device', udid,
      '--domain-type', 'appDataContainer', '--domain-identifier', bundleId, '--no-recurse',
      '--subdirectory', 'Library/Application Support/ReviewWeights', '--quiet', '--timeout', '5', '--json-output', '-'));
    return result.files.filter(file => /^Preview-Review(?:BBox|Pose)-[a-f0-9]{64}\.bin$/.test(file.name)
      && file.resources?.isReadable && !file.resources.isSymbolicLink && !file.resources.isDirectory
      && Number.isSafeInteger(file.metadata?.size)).map(file => file.name + ':' + file.metadata.size).sort().join(',') || 'none';
  } catch { return 'none'; }
}

function installOnAppleDevice(udid, watch) {
  if (!watch) prepareIosPreview('aarch64-apple-ios');
  previewStage('compile');
  const derivedData = devicePreviewDerivedData(mobile);
  run('xcrun', ['xcodebuild', '-project', 'ios/App/App.xcodeproj', '-scheme', watch ? 'CubeRootWatch' : 'App', '-configuration', 'Debug', '-skipPackageUpdates', '-allowProvisioningUpdates',
    '-destination', `platform=${watch ? 'watchOS' : 'iOS'},id=${udid}`, '-derivedDataPath', derivedData,
    ...(watch ? [] : ['CUBEROOT_PREVIEW_WEIGHTS=' + cachedPreviewWeights(udid)]), 'build'],
    { cwd: mobile, stdio: 'inherit', env: appleBuildEnvironment() });
  const app = join(derivedData, 'Build/Products', watch ? 'Debug-watchos/CubeRootWatch.app' : 'Debug-iphoneos/App.app');
  previewStage('install');
  console.log(device('device', 'install', 'app', '--device', udid, '--timeout', '90', app));
}

// Resume only the preview we launched on this device and tunnel. A stale PID,
// a replaced app or a new transport requires a fresh launch with the new URL.
function livePreview(path, key, udid) {
  try {
    const live = JSON.parse(readFileSync(path, 'utf8'));
    if (live.key !== key || !Number.isSafeInteger(live.pid)) return;
    const command = run('/bin/ps', ['-p', String(live.pid), '-o', 'command=']);
    if (command.endsWith(`/devicectl device process awaitTermination --device ${udid} --pid ${live.appPid} --quiet`)) return live;
  } catch { /* Missing or expired session. */ }
}

async function launchPairedDevice(selected) {
  const listing = exec('xcrun', ['devicectl', 'list', 'devices', '--quiet', '--json-output', '-']);
  // Query the correct bundle in parallel with discovery for returning watches
  // too. Discovery is authoritative if the cached platform hint was wrong.
  const probeId = selected && existsSync(previewReceiptPath(cache, 'watchOS', selected)) ? watchBundleId : bundleId;
  const probe = selected && !installContext.force
    ? exec('xcrun', ['devicectl', ...appQuery(selected, probeId)]).then(({ stdout }) => physicalInstallIdentity(stdout)).catch(() => undefined)
    : undefined;
  previewStage('check');
  const devices = pairedAppleDevices(JSON.parse((await listing).stdout).result.devices);
  const connected = devices.filter(device => device.connected);
  const defaultDevice = devices.length === 1 ? devices[0] : connected.length === 1 ? connected[0] : undefined;
  const target = selected ? devices.find(({ id }) => id === selected) : defaultDevice;
  if (!target) throw new Error('请选择一台已配对的 Apple 设备。首次连接请先在 Device Hub 中配对。');
  const udid = target.id;
  const watch = target.family === 'Apple Watch';
  const platform = watch ? 'watchOS' : 'iOS';
  const id = watch ? watchBundleId : bundleId;
  if (!watch) await startServer();
  let installed = false;
  let identity = id === probeId ? await probe : undefined;
  let newPeer;
  ensurePreviewInstalled({ ...installContext, platform, target: udid,
    installedIdentity: () => identity ??= physicalInstallIdentity(device(...appQuery(udid, id))),
    install() {
      installOnAppleDevice(udid, watch);
      installed = true;
      identity = undefined;
      // Read the post-install route while the new app identity is verified.
      if (!watch) newPeer = exec('xcrun', ['devicectl', ...tunnelQuery(udid)])
        .then(({ stdout }) => tunnelAddress(stdout)).catch(() => undefined);
    } });
  const args = ['device', 'process', 'launch', '--device', udid, '--timeout', '20', '--quiet', '--json-output', '-'];
  const path = previewReceiptPath(cache, platform, udid) + '.live';
  let key, live;
  if (!watch) {
    previewStage('connect');
    // Installation can change the transport. Only reuse a connected route on a cache hit.
    let tunnel;
    const peer = installed ? await newPeer : target.connected && target.peer;
    if (peer) {
      try { tunnel = tunnelRoute(peer); } catch { /* Re-query after a transport change. */ }
    }
    tunnel ??= pairedTunnel(udid);
    await Promise.all([startPairedProxy(tunnel), startPairedProxy(tunnel, '3000')]);
    args.push('--environment-variables', JSON.stringify({ CUBEROOT_IOS_LIVE_URL: `http://[${tunnel.host}]:${port}` }));
    key = createHash('sha256').update(JSON.stringify([identity, tunnel])).digest('hex');
    if (!installed) live = livePreview(path, key, udid);
  }
  if (!live) args.push('--terminate-existing');
  previewStage(live ? 'resume' : 'launch');
  const appPid = watch
    ? JSON.parse(device(...args, id)).result.process.processIdentifier
    : await openInstalledApp(args, id, udid).catch(error => {
        // The phone may only retry Apple's online check at installation. Let
        // the next explicit attempt re-install in place after changing networks.
        if (error.previewReason === 'appleAuthorization' || (installed && error.previewReason === 'appleLaunchExit')) {
          rmSync(previewReceiptPath(cache, platform, udid), { force: true });
        }
        throw error;
      });
  if (live && live.appPid === appPid) return { mode: '--device', platform, target: udid, pid: live.pid };
  // Keep a CoreDevice session for this app's lifetime. Otherwise the idle
  // pairing tunnel can disappear while WebKit still uses its forwarded ports.
  const lifetime = await startDetached('xcrun', ['devicectl', 'device', 'process', 'awaitTermination',
    '--device', udid, '--pid', String(appPid), '--quiet'], join(cache, 'duo-device.log'));
  if (key) writeFileSync(path, JSON.stringify({ key, pid: lifetime.pid, appPid }));
  console.log('CubeRoot Dev 已在 ' + target.name + ' 上打开。');
  return { mode: '--device', platform, target: udid, pid: lifetime.pid };
}

function openAppleSimulatorWindow(udid) {
  run('/usr/bin/open', ['-b', 'com.apple.dt.Devices', `devices://device/open?id=${udid}`]);
}

function controlRunningSimulator(mode, id, action) {
  if (mode === '--android') return controlAndroidSimulator(id, run, action);
  if (mode === '--harmony') return controlHarmonySimulator(id, run, action);
  if (mode !== '--simulator' || process.platform !== 'darwin') return false;
  const device = availableSimulators().find(item => item.id === id);
  if (device?.state === 'Booting' || device?.state === 'ShuttingDown') throw new Error('模拟器正在切换运行状态。');
  if (device?.state !== 'Booted') return false;
  if (action === 'stop') sim('shutdown', id);
  else openAppleSimulatorWindow(id);
  return true;
}

async function launchSimulator(selected) {
  if (selected?.startsWith(setupPrefix)) previewStage('prepare');
  const { id: udid, state, platform } = findSimulator(selected);
  previewStage('boot');
  if (state === 'Shutdown') sim('boot', udid);
  if (platform === 'iOS') await startServer();
  // Let CoreSimulator finish booting while Xcode builds. Only operations
  // that use the simulated OS must wait for it to be ready.
  let ready = false;
  function waitForBoot() {
    if (ready) return;
    previewStage('waitForSimulator');
    sim('bootstatus', udid, '-b');
    ready = true;
  }
  const id = platform === 'watchOS' ? watchBundleId : bundleId;
  ensurePreviewInstalled({ ...installContext, platform, target: udid,
    installedIdentity() {
      waitForBoot();
      return simulatorInstallIdentity(udid, id);
    },
    install() {
      if (platform === 'iOS') return installLiveApp(udid, waitForBoot);
      previewStage('compile');
      const product = join(simulatorProducts, 'Debug-watchsimulator/CubeRootWatch.app');
      buildAppleSimulator({ ...installContext, platform, product, mobile });
      waitForBoot();
      previewStage('install');
      sim('install', udid, product);
    },
  });
  previewStage('launch');
  const result = sim('launch', '--terminate-running-process', udid, id);
  console.log(result);
  openAppleSimulatorWindow(udid);
  return { mode: '--simulator', platform, target: udid, pid: Number(result.split(':').at(-1).trim()) };
}

function previewAlive(session) {
  try {
    if (!session.pid) return false;
    if (session.mode === '--android') return androidPreviewPid(session.serial, run) === session.pid;
    if (session.mode === '--harmony') return harmonyPreviewPid(session.serial, run) === session.pid;
    process.kill(session.pid, 0);
    return true;
  } catch { return false; }
}

// Both the Mac launcher and the desk pet consume the same names and launch arguments.
const deviceSources = [
  ...(process.platform === 'darwin' ? [
    { list: '--list-simulators', mode: '--simulator', devices: simulatorTargets },
    { list: '--list-apple-devices', mode: '--device', devices: () => pairedAppleDevices()
      .map(({ id, name, family }) => ({ id, name: `${name}（${family} 真机）` })) },
  ] : []),
  { list: '--list-android', mode: '--android', devices: () => listAndroidTargets(run) },
  { list: '--list-harmony', mode: '--harmony', devices: () => listHarmonyTargets(run) },
];

try {
  const [mode, host, peer, listenPort = port] = process.argv.slice(2);
  const source = deviceSources.find(source => source.list === mode);
  if (mode === '--trackpad-usb') {
    openWiredTrackpad(host);
  } else if (mode === '--watch-native') {
    const { latestLaunch } = await import('./dev-workbench/launch-record.mjs');
    await watchNativePreview(JSON.parse(host), { ...installContext, alive: previewAlive,
      busy: () => latestLaunch(installContext.core)?.state === 'opening',
      launch: session => spawnSync(process.execPath, [script, session.mode, session.target], { stdio: 'inherit' }).status,
    });
  } else if (mode === '--focus-running' || mode === '--stop-running') {
    if (!controlRunningSimulator(host, peer, mode === '--stop-running' ? 'stop' : 'focus')) process.exitCode = 3;
  } else if (mode === '--prepare-simulator' && process.platform === 'darwin') {
    console.log(provisionSimulator(host));
  } else if (mode === '--paired-proxy') {
    forwardPairedDevice(host, peer, listenPort);
  } else if (mode === '--list-preview-targets') {
    console.log(JSON.stringify(deviceSources.flatMap(source => {
      try {
        return source.devices(true).map(({ id, name, needsSetup, runtime }) => ({
          name, runtime, arguments: [source.mode, id], ...((needsSetup || (source.mode === '--simulator' && id.startsWith(setupPrefix))) && { needsSetup: true }),
        }));
      }
      catch (error) { console.error(`${source.list}: ${error.message}`); return []; }
    })));
  } else if (source) {
    if (mode === '--list-simulators') migrateLegacyLauncher();
    console.log(JSON.stringify(source.devices()));
  } else if (mode === '--list-phones') {
    console.log(JSON.stringify(pairedAppleDevices().filter(device => device.family === 'iPhone').map(({ id, name }) => ({ id, name }))));
  } else if (!process.env.CUBEROOT_PREVIEW_EXECUTION) {
    const { runRecordedPreview } = await import('./dev-workbench/launch-record.mjs');
    const targetSource = deviceSources.find(item => item.mode === mode);
    let name = process.env.CUBEROOT_PREVIEW_NAME;
    if (!name && targetSource) {
      try { name = targetSource.devices(true).find(item => item.id === host)?.name; } catch { /* The launch reports discovery errors. */ }
    }
    await runRecordedPreview(installContext.core, name || host || 'iOS 模拟器');
  } else {
    delete process.env.CUBEROOT_PREVIEW_EXECUTION;
    mkdirSync(cache, { recursive: true });
    previewStage('prepare');
    const { prepareWebStartupDependencies } = await import('./check-web-startup-dependencies.mjs');
    const harmony = mode === '--harmony';
    const project = harmony ? join(installContext.core, 'apps/harmony') : mobile;
    const tools = harmony ? ['vite'] : ['vite', 'cap'];
    prepareWebStartupDependencies(installContext.core, tools.map(name =>
      join(project, 'node_modules/.bin', name + (process.platform === 'win32' ? '.cmd' : ''))), 'inherit');
    let session;
    if (mode === '--device') session = await launchPairedDevice(host);
    else if (mode === '--harmony') session = await launchHarmony(host, { ...installContext, startServer, startDetached });
    else if (mode === '--android') session = await launchAndroid(host, { ...installContext, mobile, startServer, startDetached, port, log: join(cache, 'android-emulator.log') });
    else session = await launchSimulator(mode === '--simulator' ? host : undefined);
    await startNativeWatch(session, { cache, script, startDetached });
  }
} catch (error) {
  if (error.previewReason) process.send?.({ reason: error.previewReason });
  console.error(error.message);
  process.exitCode = error.code === 'PREVIEW_BUSY' ? 75 : 1;
}
