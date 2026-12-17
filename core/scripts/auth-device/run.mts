import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import type { startFixture } from '../../apps/api/scripts/auth-check-fixture.ts';

const privateIp = /^(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
const api = '/v1/auth/';
const allowed = new Set(['GET providers', 'POST email/send', 'POST email/verify', 'POST identity/complete', 'GET me']);
const email = 'device@example.com';
type Target = 'device' | 'device-check' | 'safari' | 'mac-app';
export async function deviceRun(fixture: Awaited<ReturnType<typeof startFixture>>, target: Target) {
  const local = target !== 'device';
  const desktop = target === 'mac-app';
  const passwordTest = desktop || target === 'safari';
  const host = local ? '127.0.0.1' : Object.values(networkInterfaces()).flat()
    .find(n => n?.family === 'IPv4' && privateIp.test(n.address) && (!process.env.AUTH_DEVICE_IP || process.env.AUTH_DEVICE_IP === n.address))?.address;
  assert.ok(host, 'A private network interface is required');
  const { outputFiles } = await build({
    entryPoints: ['scripts/auth-device/page.tsx'], bundle: true, format: 'esm', platform: 'browser',
    nodePaths: [resolve('packages/app-ui/node_modules')], jsx: 'automatic', minify: true, target: 'es2022',
    write: false, outdir: 'device', define: {
      __CUBEROOT_DEV_API_ORIGIN__: 'location.origin', __TEST_KEYCHAIN__: String(desktop), __TEST_PASSWORD__: String(passwordTest),
    },
  });
  const nonce = randomBytes(24).toString('base64url');
  let peer: string | undefined;
  let verified = 0, created = 0, restored = 0, passwordSets = 0, passwordLogins = 0;
  let settle!: (ok: boolean) => void;
  const finished = new Promise<boolean>(resolve => { settle = resolve; });
  const server = createServer(async (req, res) => {
    const send = (status: number, body = '', type = 'text/plain') => {
      res.writeHead(status, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store',
        'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'self'; connect-src 'self'" +
          (desktop ? ' ipc: http://ipc.localhost' : '') + "; frame-ancestors 'none'; form-action 'none'; base-uri 'none'" });
      res.end(body);
    };
    try {
      if (req.headers.host !== origin.slice(7)) return send(403);
      if (req.method === 'GET' && req.url === '/') return send(200,
        '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>CubeRoot Test</title>' +
        '<link rel=stylesheet href=/page.css><output>CubeRoot Test</output><main></main><script type=module src=/page.js></script>', 'text/html');
      if (req.method === 'GET' && (req.url === '/page.js' || req.url === '/page.css')) {
        return send(200, outputFiles.find(f => f.path.endsWith(req.url!))!.text, req.url.endsWith('js') ? 'text/javascript' : 'text/css');
      }
      if (req.headers['x-device-run'] !== nonce || (peer && req.socket.remoteAddress !== peer)
        || (req.method === 'POST' && req.headers.origin !== origin)) return send(403);
      if (target === 'safari' && !/Version\/[^ ]+ Safari\//.test(req.headers['user-agent'] ?? '')) return send(403);
      peer ??= req.socket.remoteAddress;
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 12000) return send(413);
      }
      if (req.url === '/delivery') return send(200, fixture.code(email));
      if (req.url === '/failed') { send(200); settle(false); return; }
      if (req.url === '/complete') {
        const users = await fixture.users();
        const ok = req.method === 'POST' && users.length === 1 && body === String(users[0])
          && restored === 2 && created === 1
          && (passwordTest ? verified === 1 && passwordSets === 1 && passwordLogins === 1 : verified === 2);
        send(ok ? 200 : 400);
        settle(ok);
        return;
      }
      const path = req.url ?? '';
      const key = req.method + ' ' + path.slice(api.length);
      const passwordRoute = passwordTest && (key === 'POST password/set' || key === 'POST email/password');
      if (!path.startsWith(api) || !(allowed.has(key) || passwordRoute)) return send(404);
      if (key.includes('email/') && JSON.parse(body).email !== email) return send(403);
      const response = await fetch('https://auth.invalid' + path, {
        method: req.method, headers: { 'Content-Type': 'application/json', Authorization: req.headers.authorization ?? '' },
        body: body || undefined,
      });
      if (response.status >= 400 && response.status !== 409) console.log('ISSUE ' + key + ' ' + response.status);
      if (key === 'POST email/verify' && response.status === (verified ? 200 : 409)) verified++;
      if (key === 'POST password/set' && response.ok) passwordSets++;
      if (key === 'POST email/password' && response.ok) passwordLogins++;
      if (key === 'POST identity/complete' && response.ok) created++;
      if (key === 'GET me' && response.ok && ++restored === 1) await fixture.advanceCooldown();
      send(response.status, await response.text(), 'application/json');
    } catch { send(500); settle(false); }
  });
  server.listen(0, host);
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const origin = 'http://' + host + ':' + address.port;
  const url = origin + '/#' + nonce;
  const timer = setTimeout(() => settle(false), local ? 35000 : 120000);
  let app: ReturnType<typeof spawn> | undefined;
  let exited: Promise<unknown> | undefined;
  try {
    console.log('STEP 共享 App 登录表单、注册、会话恢复、退出和再次登录');
    if (target === 'safari') {
      console.log('STEP 在 Safari 验证共享表单的自动填充字段和密码提交');
      // The page drives its own synthetic inputs. No WebDriver or automation permission.
      const opened = spawnSync('/usr/bin/open', ['-g', '-b', 'com.apple.Safari', url], { timeout: 6000 });
      assert.equal(opened.status, 0, 'Safari failed to open');
    } else if (desktop) {
      console.log('STEP 在 Tauri 验证钥匙串写入、读取和退出清理');
      const executable = resolve('apps/desktop/src-tauri/target/debug/examples/auth-check');
      app = spawn(executable, [], { stdio: ['pipe', 'ignore', 'inherit'] });
      exited = once(app, 'exit').catch(() => null);
      void exited.then(() => settle(false));
      app.stdin!.on('error', () => settle(false));
      app.stdin!.write(url + '\n');
    } else if (target === 'device-check') {
      const { webkit } = createRequire(resolve('packages/client/package.json'))('@playwright/test');
      const browser = await webkit.launch();
      try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
        await page.goto(url);
        const result = page.locator('output');
        await result.filter({ hasText: /^(PASS|FAIL)$/ }).waitFor({timeout: 30000});
        assert.equal(await result.textContent(), 'PASS');
      } finally { await browser.close(); }
    } else {
      console.error('请在同一局域网的测试设备浏览器打开，链接仅本轮有效，两分钟后关闭');
      console.error(url);
      const qr = spawnSync('qrencode', ['-t', 'ANSIUTF8', '-m', '1'], { input: url, encoding: 'utf8', timeout: 2000 });
      if (qr.status === 0) console.error(qr.stdout);
    }
    assert.ok(await finished, 'Device scenario failed or expired');
    console.log('METRIC restoredSessions', restored);
    if (passwordTest) console.log('METRIC passwordLogins', passwordLogins);
  } finally {
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
    if (app && exited) {
      app.stdin!.end();
      const stop = setTimeout(() => app?.kill(), 5000);
      await exited;
      clearTimeout(stop);
      assert.equal(app.exitCode, 0, 'Desktop test host did not exit cleanly');
    }
  }
}
