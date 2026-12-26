// Run from core/. Only whitelisted, non-secret process settings reach the test workers.
import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { startCluster } from './auth-pg.mts';
import { appendFileSync, existsSync, statSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import type { Result } from './auth-matrix.mts';

const tests = (names: string) => names.split(' ').map(name => 'tests/' + name + '.test.ts');
const suites: Record<string, [string, string[]]> = {
  '网站表单、水合、回调和会话交接': ['packages/client', tests([
    'account_delete account-session-render auth-hydration auth-render-imports auth-store-quota auth_request_recovery identity_choice_ui',
    'web-session web-session-server chat-account-settings wca_link_onboarding apple_auth apple_login_ui google_calendar_auth',
    'auth_next_redirect safe_next auth_callback_canonical_session apple_auth_callback account_link_safety_ui wca_identity_callback',
    'mobile_auth_handoff mobile_embed_auth mobile_embed_apple_bridge miniprogram_auth_handoff miniprogram_auth_hydration miniprogram_auth_retry timer-miniprogram-session social_auth social_auth_return',
  ].join(' '))],
  '认证 API 与第三方协议': ['apps/api', tests([
    'browser-access account_password_reset phone_code_auth identity_choice_routes wca_identity_choice_auth apple_auth_routes',
    'email_transport web_session_ticket auth_web_session_wire_contract wechat_miniprogram douyin_miniprogram social_login_douyin',
    'social_link_routes douyin_allied_id account_wca_profile admin_account_delete',
    'account_apple_atomic account_apple_revocation account_identity_errors apple_login account-delete-membership app_user_auth',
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
  matrix: '注册、绑定、换端及账号生命周期',
  random: '多设备随机连续操作',
  'device-check': '设备入口自测（本机 WebKit）',
  device: '局域网设备浏览器（待人工确认设备型号）',
  installed: 'App 共享客户端与网页会话交接',
  wechat: '微信小程序与手机号授权模拟',
  douyin: '抖音小程序授权模块模拟（不代表发布包有入口）',
  chromium: 'Chromium', webkit: 'WebKit', firefox: 'Firefox',
  safari: 'macOS Safari 共享登录表单',
  'mac-app': 'macOS Tauri 测试窗口与系统钥匙串',
};
const args = process.argv.slice(2);
const options = ['quick', 'web', 'native', 'mac', 'postgres', ...Object.keys(targets)];
// Next consumes source, while Node workers and the Dev App catalog import the compiled contract.
// Refresh before the catalog or any worker imports it, including on a clean checkout.
if (!args.includes('--help')) {
  const js = statSync('packages/shared/dist/auth/web_session.js', { throwIfNoEntry: false });
  if (!js || js.mtimeMs < statSync('packages/shared/src/auth/web_session.ts').mtimeMs) {
    const cwd = resolve('packages/shared');
    const tsc = createRequire(join(cwd, 'package.json')).resolve('typescript/bin/tsc');
    execFileSync(process.execPath, [tsc, '-b'], { cwd, timeout: 120000, stdio: ['ignore', 2, 2] });
  }
}
// The native workbench reads the same definitions as the test worker, without starting a database.
if (args.length === 1 && args[0] === '--list') {
  const { tsImport } = await import('tsx/esm/api');
  const { matrixCatalog } = await tsImport('./auth-matrix.mts', {
    parentURL: import.meta.url, tsconfig: resolve('packages/client/tsconfig.json'),
  });
  console.log(JSON.stringify({ modes: ['all', ...options], scenarios: matrixCatalog }));
  process.exit(0);
}
const extraValid = args[0] === 'matrix' ? args.slice(1).every(id => /^[a-z0-9-]+$/.test(id))
  : args[0] === 'random' && args.length <= 3 && /^\d{1,10}$/.test(args[1]) && Number(args[1]) <= 0xffffffff
    && (args.length < 3 || (/^[1-9]\d{0,2}$/.test(args[2]) && Number(args[2]) <= 500));
if (args.includes('--help') || (args.length > 1 && !extraValid) || (args.length && !options.includes(args[0]))) {
  console.log('列出场景用 pnpm test:auth --list，复现用 pnpm test:auth matrix <场景 ID> [其他场景 ID] 或 pnpm test:auth random <种子> [1-500 步]');
  console.log('pnpm test:auth [' + options.join('|') + ']\n默认运行跨平台回归。mac 单独启动 Safari 和桌面测试窗口，device 单独启动局域网测试。quick 只跑 Vitest。集成测试依赖 initdb 和 pg_ctl。网页依赖本地 Next 3000 端口和 Playwright 浏览器。');
  process.exit(args.includes('--help') ? 0 : 2);
}
const mode = args[0];
// Optionally read only the rendered account pages and chunks from an already
// running isolated Next workspace. Do not start or stop the workspace itself.
const workspacePages = process.env.AUTH_TEST_WEB_PORT === '3040';
const env = {
  PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, LANG: 'C', LC_ALL: 'C',
  PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH, CI: 'true', NODE_ENV: 'test' as const,
  AUTH_TEST_WEB_PORT: workspacePages ? '3040' : '3000',
};
const root = resolve('../.local-data/auth-check');
const scratch = resolve('../.tmp/scratch');
mkdirSync(root, { recursive: true });
mkdirSync(scratch, { recursive: true });
const startedAt = new Date().toISOString();
const report = mkdtempSync(join(root, startedAt.replaceAll(':', '-') + '-'));
const panel = process.env.AUTH_TEST_PANEL === '1';
// Finish the current worker and its database cleanup instead of killing its process tree.
const stopping = () => panel && existsSync(join(report, 'request-stop'));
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
  cases?: number; steps?: string[]; metrics?: Record<string, number>; issues?: string[]; scenarios?: Result[];
}
const rows: Row[] = [];
function snapshot(state: 'running' | 'completed' | 'stopped') {
  const data = { mode: mode ?? 'all', args, startedAt, state, pageServerPort: env.AUTH_TEST_WEB_PORT,
    passed: state === 'completed' && rows.length > 0 && rows.every(r => r.passed), rows, unverified };
  const path = join(report, 'report.json');
  writeFileSync(path + '.tmp', JSON.stringify(data, null, 2) + '\n');
  renameSync(path + '.tmp', path);
  return data;
}
function stage(name: string) {
  if (panel) console.log('AUTH_STAGE ' + name);
}
if (panel) {
  snapshot('running');
  console.log('AUTH_REPORT ' + basename(report));
}
function record(row: Row) {
  rows.push(row);
  if (panel) {
    snapshot('running');
    console.log('AUTH_PROGRESS');
  }
  if (!row.passed) process.exitCode = 1;
  console.log(row.passed ? '通过' : '失败', row.name, row.detail);
}
function unit(name: string, cwd: string, files: string[], overrides: Record<string,string> = {}) {
  const start = Date.now();
  stage(name);
  const output = join(temp, 'vitest.json');
  // Each suite uses the version installed in its own workspace, including on Windows.
  const manifest = createRequire(resolve(cwd, 'package.json')).resolve('vitest/package.json');
  const run = spawnSync(process.execPath, [join(dirname(manifest), 'vitest.mjs'), 'run', ...files, '--reporter=json', '--outputFile=' + output], {
    cwd, env: { ...env, ...overrides }, encoding: 'utf8', timeout: 150000, maxBuffer: 8 * 1024 * 1024,
  });
  if (!existsSync(output)) {
    record({ name, passed: false, durationMs: Date.now() - start, detail: '未生成 Vitest 结果，请检查 ' + cwd + ' 的依赖' });
    return;
  }
  const data = JSON.parse(readFileSync(output, 'utf8'));
  rmSync(output);
  const failures = data.testResults.flatMap((suite: { name: string; status: string; assertionResults: {status: string; fullName: string}[] }) =>
    suite.status !== 'passed' || suite.assertionResults.some(t => t.status !== 'passed')
      ? [suite.name.split(cwd + '/').pop(), ...suite.assertionResults.filter(t => t.status !== 'passed').map(t => t.fullName)] : []);
  const passed = run.status === 0 && data.numPassedTests > 0 && data.numPassedTests === data.numTotalTests
    && files.every(file => data.testResults.some((result: { name: string }) => result.name.endsWith('/' + file)));
  record({ name, passed, durationMs: Date.now() - start, cases: data.numPassedTests, issues: failures,
    detail: data.numPassedTests + '/' + data.numTotalTests + ' 项通过' + (passed ? '' : '，请检查失败、跳过或缺失的测试 ' + failures.join('，')) });
}

function databaseSuites() {
  const cluster = startCluster();
  try {
    for (const [test, flag, title] of [
      ['email_code_auth_pg', 'EMAIL_CODE_PG_TEST', '邮件投递和核销'],
      ['identity_choice_pg', 'IDENTITY_CHOICE_PG_TEST', '身份确认与事务'],
      ['account_merge', 'DESKPET_TEST_PG', '合并事务与桌宠归属'],
      ['timer_sync_pg', 'TIMER_SYNC_PG_TEST', '计时同步与归属切换'],
    ]) {
      if (stopping()) break;
      const database = test.replace('_auth_pg', '').replace('_pg', '') + '_test';
      execFileSync('createdb', ['-h', cluster.data, '-p', '5432', '-U', 'auth_fixture', database], { env });
      unit('PostgreSQL ' + title, 'apps/api', tests(test), {
        DB_HOST: cluster.data, DB_PORT: '5432', DB_USER: 'auth_fixture', DB_NAME: database,
        AUTH_ISOLATED_PG: '1', [flag]: '1', AUTH_CODE_PEPPER: randomBytes(32).toString('hex'),
        JWT_SECRET: randomBytes(32).toString('hex'), RESEND_API_KEY: 'fixture', MAIL_FROM: 'Test <test@example.invalid>',
      });
    }
  } finally { cluster.cleanup(); }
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
  const matrix = target === 'matrix' || target === 'random';
  const run = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/auth-journey.mts', target, ...args.slice(1)], {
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
  if (matrix) {
    const scenarios: Result[] = lines.filter(l => l.startsWith('SCENARIO ')).map(l => JSON.parse(l.slice(9)));
    const failures = scenarios.filter(s => s.issue);
    const complete = scenarios.length > 0 && scenarios.length === metrics.scenarios && failures.length === metrics.failures;
    const passed = run.status === 0 && complete && !failures.length;
    const detail = complete ? (scenarios.length - failures.length) + '/' + scenarios.length + ' 条场景通过'
      : '未得到完整报告，请检查场景 ID、PostgreSQL 和测试依赖';
    record({ name, passed, durationMs: Date.now() - start, detail, metrics, issues, scenarios });
    for (const failed of failures) console.error(failed.replay, failed.steps.at(-1), failed.issue);
    if (!complete) console.error(run.error?.name ?? 'worker stopped', ...issues);
    return;
  }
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
    const response = await fetch(workspacePages ? 'http://127.0.0.1:3040/en/account' : 'http://127.0.0.1:3000/account',
      { redirect: 'manual', signal: AbortSignal.timeout(45000) });
    await response.body?.cancel();
    return response.status;
  } catch (err) {
    return (err as { cause?: { code?: string } }).cause?.code === 'ECONNREFUSED' ? 0 : -1;
  }
}
async function prepareWeb() {
  const status = await webStatus();
  if (workspacePages || status !== 0) return status;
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
  if (!mode || mode === 'quick') for (const [name, [cwd, files]] of Object.entries(suites)) {
    if (stopping()) break;
    unit(name, cwd, files);
  }
  if ((!mode || mode === 'postgres') && !stopping()) {
    stage('PostgreSQL');
    try { databaseSuites(); }
    catch { record({ name:'PostgreSQL', passed:false, durationMs:0, detail:'请检查 initdb、pg_ctl 和 createdb' }); }
  }
  for (const [target, name] of Object.entries(targets)) {
    const web = ['chromium', 'webkit', 'firefox'].includes(target);
    const group = target === 'safari' || target === 'mac-app' ? 'mac'
      : target.startsWith('device') || target === 'matrix' || target === 'random' ? target : web ? 'web' : 'native';
    if (mode ? mode !== target && mode !== group : group === 'mac' || target === 'device') continue;
    if (stopping()) break;
    stage(name);
    if (web) {
      status ??= await prepareWeb();
      if (stopping()) break;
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
const data = snapshot(stopping() ? 'stopped' : 'completed');
const scenarios = rows.flatMap(r => r.scenarios ?? []);
if (!data.passed) process.exitCode = 1;
const failures = scenarios.filter(s => s.issue);
const md = [
  '# 注册登录自动化测试', '', ...(data.state === 'stopped' ? ['本轮已停止，仅列出已完成的测试。', ''] : []), '本轮范围 ' + data.mode + '，' + rows.filter(r => r.passed).length + '/' + rows.length + ' 组通过。',
  ...(failures.length ? [
    '', '## 需排查的场景', '',
    ...failures.map(s => '- **' + s.title + '**  ' + s.issue + '。' + s.steps.at(-1) + '。复跑 \`' + s.replay + '\`'),
  ] : []),
  '', '| 测试范围 | 结果 | 说明 |', '|---|---|---|',
  ...rows.map(r => '| ' + r.name + ' | ' + (r.passed ? '通过' : '失败') + ' | ' + r.detail.replaceAll('|', '\\|') + ' |'),
  '', '网页耗时来自本地开发站 ' + data.pageServerPort + ' 端口。小程序使用模拟授权。仅 mac-app 组使用独立的系统钥匙串条目，其余组不读写系统凭据。',
  ...rows.filter(r => r.steps?.length).map(r => '\n**' + r.name + '** ' + r.steps!.join(' → ')
    + (r.issues?.length ? '。' + r.issues.join('，') : '')),
  ...(scenarios.length ? [
    '', '## 隔离环境场景', '', '外部授权和送达为模拟。组合按身份方式计数，各发行包与系统授权需另验。完整步骤见 report.json。',
    ...(scenarios.some(s => !s.issue) ? ['', '| 场景 | 结果 | 本地复跑 |', '|---|---|---|'] : []),
    ...scenarios.filter(s => !s.issue).map(s => '| ' + s.title + ' | ' + '通过'
      + ' | `' + s.replay + '` |'),
  ] : []),
  '', '## 未验证', '', ...unverified.map(item => '- ' + item),
  '', '## 登录页截图', '', ...['chromium','webkit','firefox'].flatMap(engine => ['desktop','phone'].map(view => engine + '-' + view + '.png'))
    .filter(file => existsSync(join(report, file))).map(file => '- [' + file + '](' + file + ')'),
];
writeFileSync(join(report, 'report.md'), md.join('\n') + '\n');
console.log(join(report, 'report.md'));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'directory=' + report + '\n');
