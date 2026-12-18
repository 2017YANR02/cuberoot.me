// Run from core/. Only whitelisted, non-secret process settings reach the test workers.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

const tests = (names: string) => names.split(' ').map(name => 'tests/' + name + '.test.ts');
const suites: Record<string, [string, string[]]> = {
  '网站表单、水合、回调和会话交接': ['packages/client', tests([
    'account-session-render auth-hydration auth-render-imports auth-store-quota auth_request_recovery identity_choice_ui',
    'web-session web-session-server chat-account-settings wca_link_onboarding apple_auth apple_login_ui google_calendar_auth',
    'auth_next_redirect safe_next auth_callback_canonical_session apple_auth_callback account_link_safety_ui wca_identity_callback',
    'mobile_auth_handoff mobile_embed_auth miniprogram_auth_handoff miniprogram_auth_hydration miniprogram_auth_retry timer-miniprogram-session social_auth social_auth_return',
  ].join(' '))],
  '认证 API 与第三方协议': ['apps/api', tests([
    'browser-access account_password_reset phone_code_auth identity_choice_routes wca_identity_choice_auth apple_auth_routes',
    'email_transport web_session_ticket auth_web_session_wire_contract wechat_miniprogram douyin_miniprogram social_login_douyin',
  ].join(' '))],
  '五端 App 共享表单与会话': ['packages/app-ui', [
    'src/auth/InstalledSignIn.test.tsx', 'src/auth/use-installed-auth.test.tsx',
    'src/auth/installed-auth.test.ts', 'src/auth/account-management.test.ts',
  ]],
  '移动端存储和外链适配': ['apps/mobile', ['src/native/secure-storage.test.ts', 'src/native-external.test.ts']],
  '桌面端外链适配': ['apps/desktop', ['src/native-external.test.ts']],
  '微信和抖音小程序运行时与账号': ['apps/miniprogram',
    tests([
      'auth account-page native-account-link native-account-settings native-account-delete platform-runtime',
      'required-session web-view-page smart-cube-page assistant-page membership-page payment-page payouts-page',
    ].join(' '))],
};
const targets = {
  'device-check': '设备入口自测（本机 WebKit）',
  device: '局域网设备浏览器（待人工确认设备型号）',
  installed: 'App 共享客户端与网页会话交接',
  wechat: '微信小程序与手机号授权模拟',
  douyin: '抖音小程序与平台授权模拟',
  chromium: 'Chromium', webkit: 'WebKit', firefox: 'Firefox',
  safari: 'macOS Safari 共享登录表单',
  'mac-app': 'macOS Tauri 测试窗口与系统钥匙串',
};
const args = process.argv.slice(2);
const options = ['quick', 'web', 'native', 'mac', ...Object.keys(targets)];
if (args.includes('--help') || args.length > 1 || (args.length && !options.includes(args[0]))) {
  console.log('pnpm test:auth [' + options.join('|') + ']\n默认运行跨平台回归。mac 单独启动 Safari 和桌面测试窗口，device 单独启动局域网测试。quick 只跑 Vitest。集成测试依赖 initdb 和 pg_ctl。网页依赖本地 Next 3000 端口和 Playwright 浏览器。');
  process.exit(args.includes('--help') ? 0 : 2);
}
const mode = args[0];
const env = {
  PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, LANG: 'C', LC_ALL: 'C',
  PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH, CI: 'true', NODE_ENV: 'test' as const,
};
const root = resolve('../.local-data/auth-check');
const scratch = resolve('../.tmp/scratch');
mkdirSync(root, { recursive: true });
mkdirSync(scratch, { recursive: true });
const report = mkdtempSync(join(root, new Date().toISOString().replaceAll(':', '-') + '-'));
const temp = mkdtempSync(join(scratch, 'auth-check-'));
const unverified = [
  mode === 'device' ? '局域网设备型号需现场确认' : '手机、平板及其他电脑上的实际运行',
  '已安装的发行版 App、系统密码保存提示与自动填充、深链',
  'iOS、iPadOS、Android、鸿蒙和 Windows 的系统凭据库',
  '微信和抖音客户端内真实授权、外部 OAuth、真实邮件和短信送达',
  '生产环境性能和线上账号',
];
interface Row {
  name: string; passed: boolean; durationMs: number; detail: string;
  cases?: number; steps?: string[]; metrics?: Record<string, number>; issues?: string[];
}
const rows: Row[] = [];
function record(row: Row) {
  rows.push(row);
  if (!row.passed) process.exitCode = 1;
  console.log(row.passed ? '通过' : '失败', row.name, row.detail);
}
function unit(name: string, cwd: string, files: string[]) {
  const start = Date.now();
  const output = join(temp, 'vitest.json');
  // Each suite uses the version installed in its own workspace, including on Windows.
  const manifest = createRequire(resolve(cwd, 'package.json')).resolve('vitest/package.json');
  const run = spawnSync(process.execPath, [join(dirname(manifest), 'vitest.mjs'), 'run', ...files, '--reporter=json', '--outputFile=' + output], {
    cwd, env, encoding: 'utf8', timeout: 150000, maxBuffer: 8 * 1024 * 1024,
  });
  if (!existsSync(output)) {
    record({ name, passed: false, durationMs: Date.now() - start, detail: '未生成 Vitest 结果，请检查 ' + cwd + ' 的依赖' });
    return;
  }
  const data = JSON.parse(readFileSync(output, 'utf8'));
  rmSync(output);
  const failures = data.testResults.flatMap((suite: { name: string; status: string; assertionResults: {status: string; fullName: string}[] }) =>
    suite.status !== 'passed' ? [suite.name.split(cwd + '/').pop(), ...suite.assertionResults.filter(t => t.status === 'failed').map(t => t.fullName)] : []);
  const passed = run.status === 0 && data.numPassedTests > 0 && data.numPassedTests === data.numTotalTests
    && files.every(file => data.testResults.some((result: { name: string }) => result.name.endsWith('/' + file)));
  record({ name, passed, durationMs: Date.now() - start, cases: data.numPassedTests, issues: failures,
    detail: data.numPassedTests + '/' + data.numTotalTests + ' 项通过' + (passed ? '' : '，请检查失败、跳过或缺失的测试 ' + failures.join('，')) });
}

function journey(target: string, name: string) {
  const start = Date.now();
  if (target === 'mac-app' || target === 'safari') {
    if (process.platform !== 'darwin' || process.env.CI) {
      record({ name, passed: false, durationMs: 0, detail: '仅支持本地 macOS 图形会话' });
      return;
    }
    if (target === 'mac-app') {
      const build = spawnSync('cargo', ['build', '--locked', '--offline', '--example', 'auth-check'], {
        cwd: 'apps/desktop/src-tauri', env, stdio: 'inherit', timeout: 600000,
      });
      if (build.status !== 0) {
        record({ name, passed: false, durationMs: Date.now() - start, detail: '桌面测试窗口构建失败，请检查 Rust 和本地依赖' });
        return;
      }
    }
  }
  const run = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/auth-journey.mts', target], {
    stdio: ['ignore', 'pipe', target === 'device' ? 'inherit' : 'pipe'],
    env: { ...env, AUTH_DEVICE_IP: process.env.AUTH_DEVICE_IP, TSX_TSCONFIG_PATH: resolve('packages/client/tsconfig.json'), AUTH_REPORT: report }, encoding: 'utf8', timeout: 150000,
  });
  const lines = (run.stdout || '').split('\n');
  const steps = lines.filter(l => l.startsWith('STEP ')).map(l => l.slice(5));
  const metrics = Object.fromEntries(lines.filter(l => l.startsWith('METRIC ')).map(line => {
    const [, key, value] = line.split(' ');
    return [key, Number(value)];
  }));
  const issues = lines.filter(l => l.startsWith('ISSUE ')).map(l => l.slice(6));
  const location = run.stderr?.match(/(?:auth-journey|auth-native|auth-check-fixture)\.[mt]+s:\d+:\d+/);
  if (location) issues.push(location[0]);
  const passed = run.status === 0;
  const reason = target === 'device' ? '未收到设备有效结果或测试失败' : /initdb|pg_ctl/.test(run.stderr) ? '请检查本机 PostgreSQL 工具'
    : /executable doesn't exist|browserType.launch/i.test(run.stderr) ? '请安装 Playwright 浏览器'
    : /ECONNREFUSED|502 !== 200/.test(run.stderr) ? '请检查本地 Next 服务'
    : steps.at(-1) ?? '请检查测试依赖和隔离数据库';
  const detail = passed ? (metrics.desktopReadyMs ? '桌面表单 ' + metrics.desktopReadyMs + ' ms，窄屏表单 ' + metrics.phoneReadyMs + ' ms'
    : metrics.passwordLogins ? '注册、恢复、退出、模拟填入密码后登录' : '注册、恢复会话、退出、再次登录') : reason + '，重跑 pnpm test:auth ' + target;
  record({ name, passed, durationMs: Date.now() - start, detail, steps, metrics, issues });
  if (!passed) {
    // Avoid printing Playwright call logs, which can include field values.
    console.error(run.error?.name ?? 'journey failed', ...issues);
  }
}
// Reuse localhost if present. Never run the normal launcher, which can stop other sessions.
let next: ChildProcess | undefined;
async function webStatus() {
  try {
    const response = await fetch('http://127.0.0.1:3000/account', { redirect: 'manual', signal: AbortSignal.timeout(45000) });
    await response.body?.cancel();
    return response.status;
  } catch (err) {
    return (err as { cause?: { code?: string } }).cause?.code === 'ECONNREFUSED' ? 0 : -1;
  }
}
async function prepareWeb() {
  const status = await webStatus();
  if (status !== 0) return status;
  next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-H', '127.0.0.1', '-p', '3000'], {
    cwd: 'packages/client', stdio: 'ignore', env: { ...env, NODE_ENV: 'development', NEXT_TELEMETRY_DISABLED: '1' },
  });
  for (let i = 0; i < 60 && next.exitCode === null; i++) {
    await delay(300);
    const result = await webStatus();
    if (result !== 0) return result;
  }
  return 0;
}
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => { next?.kill(); process.exit(1); });
try {
  let status: number | undefined;
  if (!mode || mode === 'quick') for (const [name, [cwd, files]] of Object.entries(suites)) unit(name, cwd, files);
  for (const [target, name] of Object.entries(targets)) {
    const web = ['chromium', 'webkit', 'firefox'].includes(target);
    const group = target === 'safari' || target === 'mac-app' ? 'mac' : target.startsWith('device') ? target : web ? 'web' : 'native';
    if (mode ? mode !== target && mode !== group : group === 'mac' || target === 'device') continue;
    if (web) {
      status ??= await prepareWeb();
      if (status !== 200) {
        record({ name, passed: false, durationMs: 0, detail: '未执行，本地账号页不可用 ' + (status > 0 ? 'HTTP ' + status : '或超时') });
        continue;
      }
    }
    journey(target, name);
  }
} finally {
  next?.kill();
  rmSync(temp, { recursive: true, force: true });
}
if (!rows.some(r => r.name === targets['mac-app'] && r.passed)) unverified.push('macOS 钥匙串中的桌面会话读写');
const data = { mode: mode ?? 'all', passed: rows.length > 0 && rows.every(r => r.passed), rows, unverified };
if (!data.passed) process.exitCode = 1;
writeFileSync(join(report, 'report.json'), JSON.stringify(data, null, 2) + '\n');
const md = [
  '# 注册登录自动化测试', '', '本轮范围 ' + data.mode + '，' + rows.filter(r => r.passed).length + '/' + rows.length + ' 组通过。',
  '', '| 测试范围 | 结果 | 说明 |', '|---|---|---|',
  ...rows.map(r => '| ' + r.name + ' | ' + (r.passed ? '通过' : '失败') + ' | ' + r.detail.replaceAll('|', '\\|') + ' |'),
  '', '网页耗时来自本地开发站。小程序使用模拟授权。仅 mac-app 组使用独立的系统钥匙串条目，其余组不读写系统凭据。',
  ...rows.filter(r => r.steps?.length).map(r => '\n**' + r.name + '** ' + r.steps!.join(' → ')
    + (r.issues?.length ? '。' + r.issues.join('，') : '')),
  '', '## 未验证', '', ...unverified.map(item => '- ' + item),
  '', '## 登录页截图', '', ...['chromium','webkit','firefox'].flatMap(engine => ['desktop','phone'].map(view => engine + '-' + view + '.png'))
    .filter(file => existsSync(join(report, file))).map(file => '- [' + file + '](' + file + ')'),
];
writeFileSync(join(report, 'report.md'), md.join('\n') + '\n');
console.log(join(report, 'report.md'));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'directory=' + report + '\n');
