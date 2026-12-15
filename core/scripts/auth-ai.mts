// Offline inference. Never include HTTP bodies, test console output, screenshots or user data.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';

const digest = '3d0b790534fe4b79525fc3692950408dca41171676ed7e21db57af5c65ef6ab6';
const cache = resolve(import.meta.dirname, '../../.tmp/cache/auth-check');
const model = join(cache, 'qwen3-1.7b.gguf');
async function verify(file: string) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  if (hash.digest('hex') !== digest) throw Error('Qwen3 model digest mismatch');
}
async function prepareModel() {
  if (existsSync(model)) return verify(model);
  mkdirSync(cache, { recursive: true });
  const file = model + '.' + randomUUID();
  try {
    // Resume stalled downloads rather than discarding a partial 1.36 GB file.
    for (let attempt = 0; attempt < 4; attempt++) {
      const pull = spawnSync('curl', ['-fsSL', '--proto', '=https', '--continue-at', '-', '--max-time', '150',
        '--speed-limit', '10000', '--speed-time', '25', '-o', file,
        'https://registry.ollama.ai/v2/library/qwen3/blobs/sha256:' + digest], { stdio: 'ignore', timeout: 160000 });
      if (pull.status === 0) break;
      if (attempt === 3 || pull.error) throw Error('Model download failed');
    }
    await verify(file);
    renameSync(file, model);
  } finally { rmSync(file, { force: true }); }
}

type Row = {
  name: string; passed: boolean; cases?: number; steps?: string[]; issues?: string[]; detail: string;
};
// Keep device claims, timing and procedures out of generated prose. The model
// prioritizes review topics from the current run, each mapped to a reproducible check.
const checks = {
  '测试环境': '先确认本地账号页返回 HTTP 200、浏览器引擎和 PostgreSQL 工具就绪。只重跑未执行的组，取得登录断言后再判断。',
  '页面渲染': '保留相同语言、视图参数和窗口宽度，对照首屏 HTML 与水合后的标签选中态，检查是否出现空白、溢出或水合告警。',
  '验证码与注册': '先输错一次测试验证码，再用正确码继续。拒绝协议时应无新增账号，同意后只应创建一个账号。',
  '会话恢复': '在测试设备登录后关闭并重开应用，核对仍为原账号。退出后再次启动，应保持退出状态。',
  '跨端交接': '用测试账号从 App 或小程序进入网页，核对两端用户 ID 相同，再次使用同一张交接票据应失败。',
  '凭据与自动填充': '用专用测试账号验证设备是否提示保存密码，退出后检查自动填充能否匹配原账号，避免录制或导出密码。',
  '平台授权': '在平台客户端取消一次授权，确认不会创建账号或留下半登录状态。再完成授权，核对再次进入指向同一账号。',
};
type Topic = keyof typeof checks;
function evidence(row: Row) {
  const tags = (row.issues ?? []).filter(s => /^(hydration|bootstrap|ResizeObserver|pageerror|(?:GET|POST|PATCH|DELETE) \/[a-z/\-]+ \d{3})$/.test(s));
  const blocked = !row.passed && /未执行|PostgreSQL|依赖|本地 Next|Playwright/.test(row.detail);
  return { 范围: row.name, 通过: row.passed, 未就绪: blocked, 停止步骤: row.passed ? undefined : row.steps?.at(-1), 异常: tags };
}
function candidates(rows: Row[]): Topic[] {
  if (rows.every(row => row.passed)) return ['会话恢复', '跨端交接', '凭据与自动填充', '平台授权', '验证码与注册', '页面渲染'];
  const failures = rows.filter(row => !row.passed).map(evidence);
  if (failures.every(f => f.未就绪)) return ['测试环境'];
  return Object.keys(checks).filter(key => key !== '测试环境' || failures.some(f => f.未就绪)) as Topic[];
}

async function infer(rows: Row[]) {
  await prepareModel();
  const host = '127.0.0.1';
  const portProbe = createServer().listen(0, host);
  await once(portProbe, 'listening');
  const addr = portProbe.address();
  portProbe.close();
  if (!addr || typeof addr === 'string') throw Error('Cannot bind local inference server');
  const token = randomBytes(24).toString('hex');
  const base = 'http://' + host + ':' + addr.port;
  const child = spawn('llama-server', ['-m', model, '--host', host, '--port', String(addr.port), '-c', '4096',
    '--parallel', '1', '--threads', '2', '--reasoning-budget', '0', '--no-webui'], {
    stdio: 'ignore', env: { NODE_ENV: 'test', PATH: process.env.PATH, HOME: process.env.HOME, LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH, LLAMA_API_KEY: token },
  });
  let failed = false;
  child.once('error', () => { failed = true; });
  const stop = () => { child.kill('SIGTERM'); };
  process.once('exit', stop);
  try {
    const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
    for (let i = 0; i < 120; i++) {
      if (failed || child.exitCode !== null) throw Error('Cannot start llama-server');
      if ((await fetch(base + '/health', { headers, redirect: 'error', signal: AbortSignal.timeout(1500) }).catch(() => null))?.ok) break;
      if (i === 119) throw Error('Local model startup timeout');
      await delay(400);
    }
    const failedRows = rows.filter(r => !r.passed);
    const choices = candidates(rows);
    const response = await fetch(base + '/v1/chat/completions', {
      method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(120000),
      body: JSON.stringify({
        messages: [
          { role: 'system', content: '你是账号测试工程师。只从候选复查主题中选择最重要的两项。优先匹配失败证据，不凭空假设发生故障。如果全部通过，优先选择模拟环境无法覆盖的真机操作。只输出 JSON。/no_think' },
          { role: 'user', content: '候选主题 ' + choices.join('、') + '。只有一个候选时可以重复，否则两项必须不同。输入为测试记录 ' +
            JSON.stringify((failedRows.length ? failedRows : rows).map(evidence)) },
        ],
        temperature: 0, seed: 1, max_tokens: 300,
        response_format: { type: 'json_schema', json_schema: { name: 'triage', strict: true, schema: {
          type: 'object', additionalProperties: false, required: ['priority', 'secondary'],
          properties: { priority: { type: 'string', enum: choices }, secondary: { type: 'string', enum: choices } },
        } } },
      }),
    });
    if (!response.ok) throw Error('Model HTTP ' + response.status);
    const { priority, secondary } = JSON.parse((await response.json()).choices[0].message.content);
    const selected = [...new Set<Topic>([priority, secondary])];
    if (!selected.every(key => choices.includes(key))) throw Error('Unknown review topic');
    return selected.map(topic => ({ topic, check: checks[topic] }));
  } finally {
    stop();
    process.off('exit', stop);
  }
}

export async function analyze(dir: string) {
  const { rows, passed } = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8')) as { rows: Row[]; passed: boolean };
  if (!rows.length || rows.every(r => r.passed) !== passed) throw Error('Invalid regression report');
  const result = await infer(rows);
  const failures = rows.filter(r => !r.passed);
  const blocked = failures.filter(r => r.detail.includes('未执行'));
  const md = ['## AI 复查建议', '', '本机 Qwen3 1.7B 分析。测试结论以自动化断言为准。', '',
    failures.length ? '需复查的范围为 ' + failures.map(r => r.name).join('、') + '。' : '所选 ' + rows.length + ' 组已通过。',
    ...(blocked.length ? ['其中 ' + blocked.length + ' 组因环境问题未运行，无法判断这些登录流程是否正常。'] : []),
    '', '模型根据本轮证据选择复查顺序，以下是建议验证的场景。', '',
    ...result.map(({ topic, check }) => '- **' + topic + '**　' + check), ''].join('\n');
  writeFileSync(join(dir, 'analysis.md'), md);
  writeFileSync(join(dir, 'analysis.json'), JSON.stringify({ model: 'Qwen3-1.7B', digest, recommendations: result }, null, 2) + '\n');
  const path = join(dir, 'report.md');
  writeFileSync(path, readFileSync(path, 'utf8').split('\n## AI 复查建议')[0].trimEnd() + '\n\n' + md);
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  if (!process.argv[2]) throw Error('Expected an auth report directory');
  await analyze(resolve(process.argv[2]));
}
