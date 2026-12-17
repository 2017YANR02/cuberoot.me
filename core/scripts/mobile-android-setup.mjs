import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openOfficialPage, previewStage, setupError, waitForTool } from './mobile-preview-setup.mjs';

const windows = process.platform === 'win32';
const javaExe = windows ? 'bin/java.exe' : 'bin/java';
export function androidJava() {
  const candidates = [process.env.JAVA_HOME, windows
    ? join(process.env.ProgramFiles || 'C:/Program Files', 'Android/Android Studio/jbr')
    : '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
    '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home',
  ].filter(path => path && existsSync(join(path, javaExe)));
  // Gradle 8.14 cannot run on the JBR 25 bundled with newer Android Studio.
  return candidates.find(path => {
    try { return /^JAVA_VERSION="21[."]/m.test(readFileSync(join(path, 'release'), 'utf8')); }
    catch { return false; }
  }) ?? candidates[0];
}

function managerBin(root) {
  if (!existsSync(root)) return;
  const versions = readdirSync(root).filter(name => name === 'latest' || /^[\d.]+$/.test(name))
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  return versions.map(name => join(root, name, 'bin')).find(bin =>
    ['sdkmanager', 'avdmanager'].every(name => existsSync(join(bin, name + (windows ? '.bat' : '')))));
}

// Digests published by Google on developer.android.com/studio (command-line tools).
const archives = {
  win: '90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a',
  mac_arm64: '835b62a26162b229b441d1f6d4680383815a270809eb33522c0d480fa5002c4e',
  mac_x86_64: 'c5a6378ab5cf7e0d5701921405115befff13e9ff7417fb588389338f8bd050f3',
};

function studioExecutable() {
  const file = windows ? join(process.env.ProgramFiles || 'C:/Program Files', 'Android/Android Studio/bin/studio64.exe')
    : '/Applications/Android Studio.app/Contents/MacOS/studio';
  return existsSync(file) ? file : undefined;
}

async function ensureStudio(run) {
  if (studioExecutable()) return studioExecutable();
  previewStage('androidStudio');
  try {
    if (windows) run('winget.exe', ['install', '--id', 'Google.AndroidStudio', '--exact', '--interactive'], { stdio: 'inherit' });
    else run('brew', ['install', '--cask', 'android-studio'], { stdio: 'inherit' });
  } catch { openOfficialPage('https://developer.android.com/studio', run); }
  const studio = await waitForTool(studioExecutable);
  if (!studio) throw setupError('androidSdk', '请完成 Android Studio 的首次安装。');
  return studio;
}

async function ensureManagers(sdk, run) {
  const root = join(sdk, 'cmdline-tools');
  const existing = managerBin(root);
  if (existing && existsSync(join(sdk, 'licenses/android-sdk-license'))) return existing;
  // An initial SDK installation includes Google's agreement. A new user reviews it in Studio.
  if (!existsSync(join(sdk, 'licenses/android-sdk-license'))) {
    const studio = await ensureStudio(run);
    previewStage('androidLicense');
    if (windows) {
      const child = spawn(studio, [], { detached: true, stdio: 'ignore', windowsHide: true });
      await new Promise((ok, fail) => { child.once('spawn', ok); child.once('error', fail); });
      child.unref();
    } else run('/usr/bin/open', ['-a', '/Applications/Android Studio.app']);
    if (!await waitForTool(() => existsSync(join(sdk, 'licenses/android-sdk-license')))) {
      throw setupError('androidSdk', '请完成 Android Studio 的首次 SDK 配置。');
    }
    const configured = managerBin(root);
    if (configured) return configured;
  }
  previewStage('download');
  const variant = windows ? 'win' : process.arch === 'arm64' ? 'mac_arm64' : 'mac_x86_64';
  const response = await fetch('https://dl.google.com/android/repository/commandlinetools-' + variant + '-15859902_latest.zip',
    { signal: AbortSignal.timeout(600000) });
  if (!response.ok) throw setupError('androidSdk', 'Google SDK 工具下载失败。');
  const bytes = Buffer.from(await response.arrayBuffer());
  if (createHash('sha256').update(bytes).digest('hex') !== archives[variant]) throw setupError('androidSdk', 'Google SDK 工具校验失败。');
  mkdirSync(root, { recursive: true });
  const temp = mkdtempSync(join(root, '.cuberoot-'));
  try {
    const archive = join(temp, 'tools.zip');
    writeFileSync(archive, bytes);
    if (windows) run('tar.exe', ['-xf', archive, '-C', temp]);
    else run('/usr/bin/unzip', ['-q', archive, '-d', temp]);
    if (!managerBin(root)) {
      try { renameSync(join(temp, 'cmdline-tools'), join(root, '15859902')); }
      catch (error) { if (!managerBin(root)) throw error; }
    }
  } finally { rmSync(temp, { recursive: true, force: true }); }
  const bin = managerBin(root);
  if (!bin) throw setupError('androidSdk', 'Android SDK 命令行工具不可用。');
  return bin;
}

export async function prepareAndroidAvd(tools, listAvds, run) {
  const existing = existsSync(tools.emulator) && existsSync(tools.adb) ? listAvds() : [];
  if (existing.length) return existing[0];
  let java = androidJava();
  if (!java) {
    await ensureStudio(run);
    java = androidJava();
    if (!java) throw setupError('androidSdk', '请完成 Android Studio 的首次安装。');
  }
  const { sdk } = tools;
  const bin = await ensureManagers(sdk, run);
  const env = { ...process.env, JAVA_HOME: java, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk };
  function manager(tool, args, options) {
    if (!windows) return run(join(bin, tool), args, { ...options, env });
    // Batch tools require cmd. Expand each quoted argument once; paths may contain spaces.
    const vars = { ...env, CUBEROOT_SDK_TOOL: join(bin, tool + '.bat') };
    const tokens = args.map((arg, i) => { vars['CUBEROOT_ARG_' + i] = arg; return '"%CUBEROOT_ARG_' + i + '%"'; });
    return run('cmd.exe', ['/d', '/v:off', '/s', '/c', '""%CUBEROOT_SDK_TOOL%" ' + tokens.join(' ') + '"'],
      { ...options, env: vars, windowsVerbatimArguments: true, windowsHide: true });
  }
  const abi = process.arch === 'arm64' ? 'arm64-v8a' : 'x86_64';
  const image = 'system-images;android-36;google_apis;' + abi;
  // Gradle resolves the app's build dependencies separately. A cached, complete
  // emulator SDK can create a new AVD even if Google's catalog is unreachable.
  const packages = ['platform-tools', 'emulator', image].filter(pkg =>
    !existsSync(join(sdk, ...pkg.split(';'), 'package.xml'))
    || (pkg === 'platform-tools' && !existsSync(tools.adb)) || (pkg === 'emulator' && !existsSync(tools.emulator)));
  if (packages.length) {
    previewStage('download');
    try {
      manager('sdkmanager', ['--sdk_root=' + sdk, ...packages], { stdio: ['ignore', 'inherit', 'inherit'] });
    } catch { throw setupError('androidSdk', '请在 SDK Manager 检查下载、SDK 许可和可用磁盘空间。'); }
  }
  if (!existsSync(join(sdk, ...image.split(';'), 'package.xml')) || !existsSync(tools.emulator) || !existsSync(tools.adb)) {
    throw setupError('androidSdk', 'Android 系统镜像尚未安装，请检查 SDK Manager 的许可和下载状态。');
  }
  const repaired = listAvds();
  if (repaired.length) return repaired[0];
  previewStage('create');
  const name = 'CubeRoot_Phone';
  try { manager('avdmanager', ['create', 'avd', '-n', name, '-k', image, '-d', 'pixel'], { input: 'no\n' }); }
  catch (error) { if (!listAvds().includes(name)) throw error; }
  if (!listAvds().includes(name)) throw setupError('androidSdk', 'Android SDK 未能创建手机模拟器。');
  return name;
}
