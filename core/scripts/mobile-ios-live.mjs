import { spawn, spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { BlockList, createConnection, createServer, isIPv6 } from 'node:net';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { launchAndroid, listAndroidTargets } from './mobile-android-live.mjs';
import { devicePreviewDerivedData } from './mobile-ios-preview-cache.mjs';

const mobile = realpathSync(fileURLToPath(new URL('../apps/mobile/', import.meta.url)));
const cache = fileURLToPath(new URL('../../.tmp/cache/ios-live/', import.meta.url));
const bundleId = 'me.cuberoot.app';
const watchBundleId = `${bundleId}.watchkitapp`;
const simulatorProducts = join(tmpdir(), 'cuberoot-mobile-ios-derived-data/Build/Products');
const pairedPreviewBuild = 26;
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
  const result = spawnSync(command, args, { encoding: 'utf8', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `${command} ${args.join(' ')} failed.`);
  return result.stdout?.trim();
}

const sim = (...args) => run('xcrun', ['simctl', ...args]);
const device = (...args) => run('xcrun', ['devicectl', ...args]);
const listDeviceHub = () => JSON.parse(device('list', 'devices', '--quiet', '--json-output', '-')).result.devices;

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

function simulatorTargets() {
  const simulators = availableSimulators();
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
    if (!target) return [];
    const { id, platform, version } = target;
    return [{ id, name: `${name}（${platform} ${version} 模拟器）` }];
  });
}

function findSimulator(selected) {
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

function hasMobileServer() {
  const pids = listeners('127.0.0.1');
  if (!pids.length) return false;
  if (pids.length === 1) {
    const pid = pids[0];
    const cwd = run('/usr/sbin/lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn']);
    const command = run('/bin/ps', ['-p', pid, '-o', 'command=']);
    if (cwd.split('\n').includes(`n${mobile}`) && command.includes('/vite/bin/vite.js')) return true;
  }
  throw new Error(`端口 ${port} 已被其他程序占用。关闭该程序后再打开 CubeRoot Dev。`);
}

async function startDetached(command, args, logPath) {
  const output = openSync(logPath, 'a');
  const child = spawn(command, args, { cwd: mobile, detached: true, stdio: ['ignore', output, output] });
  closeSync(output);
  await new Promise((resolve, reject) => {
    child.once('spawn', resolve);
    child.once('error', reject);
  });
  child.unref();
}

async function startServer() {
  if (!hasMobileServer()) {
    await startDetached('pnpm', ['dev', '--port', port, '--strictPort'], log);
  }

  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(700) });
      if (response.ok && (await response.text()).includes('/src/main.tsx') && hasMobileServer()) return;
    } catch (error) {
      if (!(error instanceof TypeError) && error.name !== 'TimeoutError') throw error;
    }
    await delay(250);
  }
  throw new Error(`CubeRoot 开发服务未能启动。日志位于 ${log}`);
}

function installedLiveApp(udid) {
  const result = spawnSync('xcrun', ['simctl', 'get_app_container', udid, bundleId, 'app'], { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) return false;
  const config = JSON.parse(readFileSync(join(result.stdout.trim(), 'capacitor.config.json'), 'utf8'));
  return config.server?.url === url;
}

function installLiveApp(udid) {
  run('pnpm', ['ios:build'], { cwd: mobile, stdio: 'inherit' });
  const builtApp = join(simulatorProducts, 'Debug-iphonesimulator/App.app');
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
    sim('install', udid, app);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

function pairedPhones() {
  return listDeviceHub().filter(({ hardwareProperties, connectionProperties }) =>
    hardwareProperties.reality === 'physical' && hardwareProperties.productType.startsWith('iPhone')
    && connectionProperties.pairingState === 'paired')
    .map(({ hardwareProperties, deviceProperties, connectionProperties }) => ({
      id: hardwareProperties.udid,
      name: deviceProperties.name,
      connected: connectionProperties.tunnelState === 'connected',
    }));
}

function pairedTunnel(udid) {
  const { result } = JSON.parse(device('device', 'info', 'details', '--device', udid, '--timeout', '15', '--quiet', '--json-output', '-'));
  const peer = result.connectionProperties.tunnelIPAddress;
  if (!isIPv6(peer) || !peer.startsWith('fd')) throw new Error('请解锁 iPhone 并确认它已连接到 Mac。');
  const route = run('/sbin/route', ['-n', 'get', '-inet6', peer]);
  const iface = route.match(/interface:\s+(utun\d+)\b/)?.[1];
  for (const address of networkInterfaces()[iface] ?? []) {
    if (address.family !== 'IPv6' || !address.address.startsWith('fd') || !address.cidr) continue;
    const subnet = new BlockList();
    subnet.addSubnet(address.address, Number(address.cidr.split('/')[1]), 'ipv6');
    if (subnet.check(peer, 'ipv6')) return { host: address.address, peer };
  }
  throw new Error('暂时无法连接 iPhone。请解锁手机后再试一次。');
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
  if (!listeners(host, listenPort).length) await startDetached(process.execPath, args, join(cache, 'duo-device.log'));
  for (let attempt = 0; attempt < 30; attempt++) {
    const [pid] = listeners(host, listenPort);
    if (pid) {
      const command = run('/bin/ps', ['-p', pid, '-o', 'command=']);
      if (command.endsWith(args.join(' '))) return;
      break;
    }
    await delay(200);
  }
  throw new Error(`iPhone 的 ${listenPort} 端口转发未能启动。`);
}

function installOnPhoneIfNeeded(udid) {
  // Build 26 streams fitted wireframes to the player during native video review.
  const { result } = JSON.parse(device('device', 'info', 'apps', '--device', udid, '--timeout', '15',
    '--filter', `bundleIdentifier == '${bundleId}'`, '--quiet', '--json-output', '-'));
  const installed = result.apps[0];
  if (installed?.builtByDeveloper && Number(installed.bundleVersion) >= pairedPreviewBuild) return;

  run('pnpm', ['cap:sync:ios'], { cwd: mobile, stdio: 'inherit' });
  const derivedData = devicePreviewDerivedData(mobile);
  run('xcrun', ['xcodebuild', '-project', 'ios/App/App.xcodeproj', '-scheme', 'App', '-configuration', 'Debug',
    '-destination', `platform=iOS,id=${udid}`, '-derivedDataPath', derivedData, `CURRENT_PROJECT_VERSION=${pairedPreviewBuild}`, 'build'],
    { cwd: mobile, stdio: 'inherit' });
  const app = join(derivedData, 'Build/Products/Debug-iphoneos/App.app');
  console.log(device('device', 'install', 'app', '--device', udid, '--timeout', '90', app));
}

async function launchPairedPhone(selected) {
  const phones = pairedPhones();
  const connected = phones.filter(phone => phone.connected);
  const defaultPhone = phones.length === 1 ? phones[0] : connected.length === 1 ? connected[0] : undefined;
  const phone = selected ? phones.find(({ id }) => id === selected) : defaultPhone;
  if (!phone) throw new Error('请选择一台已配对的 iPhone。首次连接请先在 Device Hub 中配对。');
  const udid = phone.id;
  await startServer();
  installOnPhoneIfNeeded(udid);
  // Xcode may switch the pairing transport while building or installing.
  // Read its current address immediately before starting the phone session.
  const tunnel = pairedTunnel(udid);
  await startPairedProxy(tunnel);
  await startPairedProxy(tunnel, '3000');
  const environment = JSON.stringify({ CUBEROOT_IOS_LIVE_URL: `http://[${tunnel.host}]:${port}` });
  const { result } = JSON.parse(device('device', 'process', 'launch', '--device', udid, '--terminate-existing',
    '--timeout', '20', '--quiet', '--json-output', '-', '--environment-variables', environment, bundleId));
  // Keep a CoreDevice session for this app's lifetime. Otherwise the idle
  // pairing tunnel can disappear while WebKit still uses its forwarded ports.
  await startDetached('xcrun', ['devicectl', 'device', 'process', 'awaitTermination',
    '--device', udid, '--pid', String(result.process.processIdentifier), '--quiet'], join(cache, 'duo-device.log'));
  console.log('CubeRoot Dev 已在 iPhone 上打开。');
}

async function launchSimulator(selected) {
  const { id: udid, state, platform } = findSimulator(selected);
  if (platform === 'iOS') await startServer();
  if (state === 'Shutdown') sim('boot', udid);
  sim('bootstatus', udid, '-b');
  if (platform === 'watchOS') {
    run('pnpm', ['watch:build'], { cwd: mobile, stdio: 'inherit' });
    sim('install', udid, join(simulatorProducts, 'Debug-watchsimulator/CubeRootWatch.app'));
    console.log(sim('launch', '--terminate-running-process', udid, watchBundleId));
  } else {
    if (process.argv.includes('--rebuild') || !installedLiveApp(udid)) installLiveApp(udid);
    console.log(sim('launch', udid, bundleId));
  }
  run('/usr/bin/open', ['-b', 'com.apple.dt.Devices', `devices://device/open?id=${udid}`]);
}

try {
  const [mode, host, peer, listenPort = port] = process.argv.slice(2);
  if (mode === '--paired-proxy') {
    forwardPairedDevice(host, peer, listenPort);
  } else if (mode === '--list-simulators') {
    console.log(JSON.stringify(simulatorTargets()));
  } else if (mode === '--list-apple-devices') {
    console.log(JSON.stringify(pairedPhones().map(({ id, name }) => ({ id, name: `${name}（iPhone 真机）` }))));
  } else if (mode === '--list-phones') {
    console.log(JSON.stringify(pairedPhones().map(({ id, name }) => ({ id, name }))));
  } else if (mode === '--list-android') {
    console.log(JSON.stringify(listAndroidTargets(run)));
  } else {
    mkdirSync(cache, { recursive: true });
    if (mode === '--device') await launchPairedPhone(host);
    else if (mode === '--android') await launchAndroid(host, { run, mobile, startServer, startDetached, port, log: join(cache, 'android-emulator.log') });
    else await launchSimulator(mode === '--simulator' ? host : undefined);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
