// Shared by the local server command, pnpm prepare, and post-pull hooks.
import { execFileSync, spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

function registerWindowsHandler() {
  const key = 'HKCU\\Software\\Classes\\cuberoot-dev';
  const shellKey = key + '\\shell\\open\\command';
  const wscript = join(process.env.SystemRoot, 'System32', 'wscript.exe');
  const entry = fileURLToPath(new URL('./deskpet-server-url.vbs', import.meta.url));
  const command = `"${wscript}" //nologo "${entry}" "%1"`;
  const opts = { encoding: 'utf8', windowsHide: true };
  const current = spawnSync('reg.exe', ['query', key], opts);
  const label = 'URL:CubeRoot Desk Pet';
  if (current.status === 0 && !current.stdout.includes(label)) throw Error('cuberoot-dev 已由其他程序登记。');
  if (current.status === 0 && spawnSync('reg.exe', ['query', shellKey, '/ve'], opts).stdout?.includes(command)
    && spawnSync('reg.exe', ['query', key, '/v', 'URL Protocol'], opts).status === 0) return;
  for (const [path, option, data] of [[key, ['/ve'], label], [key, ['/v', 'URL Protocol'], ''], [shellKey, ['/ve'], command]]) {
    execFileSync('reg.exe', ['add', path, ...option, '/t', 'REG_SZ', '/d', data, '/f'], opts);
  }
}

export function ensureDeskPetServer() {
  if (!['darwin', 'win32'].includes(process.platform) || process.env.CI) return;
  try {
    if (process.platform === 'win32') return registerWindowsHandler();
    const support = join(homedir(), 'Library', 'Application Support', 'CubeRoot');
    const installer = fileURLToPath(new URL('./安装 CubeRoot Dev.command', import.meta.url));
    const result = spawnSync('/bin/zsh', [installer, support, '--deskpet-server'], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status === 0) return;
  } catch (error) {
    console.warn(error.message);
  }
  console.warn('桌宠的本地服务器入口未配置成功。配好本机开发工具后，下次运行 cuberoot 时会重试。');
}

export function ensureDevelopmentApps() {
  ensureDeskPetServer();
  if (process.platform === 'win32' && !process.env.CI && !process.env.DEV_WORKSPACE_CHILD) {
    const entry = fileURLToPath(new URL('./windows-dev.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [entry], { stdio: 'inherit', windowsHide: true });
    if (result.status !== 0) console.warn('CubeRoot Dev 更新未完成，请在 core 运行 pnpm run prepare。');
  }
  if (process.platform !== 'darwin' || process.env.CI) return;
  const installer = fileURLToPath(new URL('./安装 CubeRoot Dev.command', import.meta.url));
  try {
    execFileSync('/bin/zsh', [installer, join(homedir(), 'Applications'), '--if-needed'], { stdio: 'inherit' });
  } catch {
    console.warn('CubeRoot Dev 更新未完成。请检查上方的安装提示，下次运行 cuberoot 时会重试。');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  ensureDevelopmentApps();
}
