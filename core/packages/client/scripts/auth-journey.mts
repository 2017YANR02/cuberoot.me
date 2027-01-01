import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { chromium, firefox, webkit } from '@playwright/test';
import * as session from '../app/api/web-session/route';
import * as account from '../app/api/web-session/account/[...path]/route';
import * as choice from '../app/api/identity-choice/route';

import { Scenario } from '../../../scripts/auth-scenario.mts';
import type { Fixture } from '../../../scripts/auth-clients.mts';

const accountPrefix = '/api/web-session/account/';
async function dispatch(request: Request, localFetch: typeof fetch): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const { method } = request;
  if (method === 'GET' && (['/account', '/zh/account', '/auth/callback'].includes(path) || path.startsWith('/_next/static/'))) {
    const workspace = process.env.AUTH_TEST_WEB_PORT === '3040';
    const origin = workspace ? 'http://127.0.0.1:3040' : 'http://127.0.0.1:3000';
    const pagePath = workspace && path === '/account' ? '/en/account' : path;
    const asset = await localFetch(origin + pagePath + (url.searchParams.get('view') === 'signin' ? '?view=signin' : ''), {
      headers: { 'accept-language': path.startsWith('/zh/') ? 'zh' : 'en' }, redirect: 'error',
    });
    return new Response(asset.body, { status: asset.status, headers: { 'content-type': asset.headers.get('content-type') ?? '' } });
  }
  let response: Response;
  if (path.startsWith('/v1/auth/')) {
    response = await fetch('https://auth.invalid' + path + url.search, {
      method, headers: request.headers, body: request.body ? await request.text() : undefined,
    });
  } else if (path === '/api/identity-choice') {
    response = await choice.POST(request);
  } else if (path === '/api/web-session') {
    response = await session[method as 'GET' | 'POST' | 'PATCH' | 'DELETE'](request);
  } else if (path.startsWith(accountPrefix)) {
    response = await account[method as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'](request, {
      params: Promise.resolve({ path: path.slice(accountPrefix.length).split('/') }),
    });
  } else {
    return Response.json({});
  }
  return response;
}

export async function journey(fixture: Fixture, localFetch: typeof fetch, continueOnDevices: (phone: string, uid: number) => Promise<void>) {
  const engine = process.argv[2] as 'chromium' | 'firefox' | 'webkit';
  const runner = { chromium, firefox, webkit }[engine];
  const browser = await runner.launch({ channel: runner === chromium && !existsSync(runner.executablePath()) ? 'chrome' : undefined });
  const nonce = randomBytes(24).toString('hex');
  const errors: string[] = [];
  let expectWrongCode = false;
  const counts = new Map<string, number>();
  const step = (name: string) => console.log('STEP', name);
  const metric = (key: string, value: number) => console.log('METRIC', key, Math.round(value));
  const server = createServer(async (req, res) => {
    try {
      if (req.headers.host !== new URL(site).host || req.headers['x-fixture'] !== nonce) {
        res.writeHead(403).end();
        return;
      }
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const response = await dispatch(new Request(site + req.url, {
        headers: req.headers as Record<string, string>, method: req.method,
        body: chunks.length ? Buffer.concat(chunks) : undefined,
      }), localFetch);
      const path = new URL(site + req.url).pathname;
      if (path.startsWith('/v1/auth/') || path.startsWith('/api/')) {
        const key = req.method + ' ' + path;
        counts.set(key, (counts.get(key) ?? 0) + 1);
        if (expectWrongCode && path === '/v1/auth/email/verify' && response.status === 401) {
          expectWrongCode = false;
        } else if (!response.ok && !(response.status === 409 && /^\/v1\/auth\/(email|phone)\/verify$/.test(path))) {
          errors.push(key + ' ' + response.status);
        }
      }
      res.statusCode = response.status;
      for (const [key, value] of response.headers) if (key !== 'set-cookie') res.setHeader(key, value);
      res.setHeader('set-cookie', response.headers.getSetCookie());
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      // Distinguish a restarted dev server from form failures without logging request data.
      const code = (error as { cause?: { code?: string } })?.cause?.code;
      const kind = req.url?.startsWith('/_next/static/') ? '静态资源' : req.url?.startsWith('/api/') ? '会话接口' : '页面或认证接口';
      errors.push(kind + ' ' + (code && /^[A-Z_]{2,32}$/.test(code) ? code : error instanceof Error ? error.name : 'unknown'));
      res.writeHead(502).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const site = 'http://127.0.0.1:' + address.port;
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', locale: 'en-US', extraHTTPHeaders: { 'x-fixture': nonce } });
    await context.route('**/*', route => new URL(route.request().url()).origin === site ? route.continue() : route.abort());
    await context.routeWebSocket('**/*', () => {});
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message.includes('ResizeObserver') ? 'ResizeObserver' : 'pageerror'));
    page.on('console', msg => {
      if (msg.type() === 'error' && /\[app-bootstrap\]/.test(msg.text())) errors.push('bootstrap');
      if (msg.type() === 'error' && /hydrat|did not match|server rendered/i.test(msg.text())) errors.push('hydration');
    });
    page.setDefaultTimeout(12000);
    // WebKit cancels pending preloads on navigation. Chromium's Next dev HMR can
    // keep a background connection open, so only wait for document load there.
    const settled = () => page.waitForLoadState(runner === webkit ? 'networkidle' : 'load');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const email = 'journey@example.com';
    const identifier = page.locator('.auth-flow input[autocomplete=username]');
    // The keyboard is ready before the delivery fixture has received a code.
    const code = page.locator('.auth-flow[aria-busy=false] input[autocomplete=one-time-code]');
    const uid = () => page.evaluate(() => JSON.parse(localStorage.getItem('wca_user') ?? 'null')?.uid);
    const reloadAccount = async (expected: number) => {
      // The dev page and chunks can take longer to reload than a normal form action.
      const previous = counts.get('GET /api/web-session') ?? 0;
      const [session] = await Promise.all([
        page.waitForResponse(r => r.url() === site + '/api/web-session' && r.request().method() === 'GET', { timeout: 30000 }),
        page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 }),
      ]);
      assert.equal(session.status(), 200);
      assert.equal((await session.json()).user.uid, expected);
      await page.locator('.account-id-row').first().waitFor();
      assert.equal(await uid(), expected);
      await settled();
      assert.equal(counts.get('GET /api/web-session'), previous + 1);
    };
    try {
      const capture = async (view: string) => {
        metric(view + 'ReadyMs', await page.evaluate(() => performance.now()));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'horizontal overflow');
        if (process.env.AUTH_REPORT) await page.screenshot({
          path: process.env.AUTH_REPORT + '/' + engine + '-' + view + '.png', animations: 'disabled',
          style: 'input { color: transparent !important; caret-color: transparent !important; }',
        });
      };
      step('英文桌面首屏和水合');
      const response = await page.goto(site + '/account', { waitUntil: 'domcontentloaded', timeout: 25000 });
      assert.equal(response?.status(), 200);
      assert.ok((await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').includes('settings-panel-content'));
      await identifier.waitFor();
      await capture('desktop');
      step('错误验证码不建号，改正后可继续');
      await identifier.fill(email);
      await button('Send code').click();
      await code.waitFor();
      const delivered = fixture.code(email);
      expectWrongCode = true;
      await code.fill(delivered === '000000' ? '000001' : '000000');
      await page.locator('.auth-error').waitFor();
      assert.equal(expectWrongCode, false);
      assert.equal(await uid(), undefined);
      step('邮箱注册、拒绝和接受协议');
      // Emulate correcting a full code. Focusing the segmented input moves its caret to the end.
      await code.press('ControlOrMeta+a');
      await code.press('Backspace');
      assert.ok((await code.inputValue()).length === 0);
      await code.fill(delivered);
      await button('Create a new account').click();
      await button('Decline').click();
      assert.deepEqual(await fixture.users(), []);
      await page.locator('.auth-agreement input').check();
      await button('Create a new account').click();
      await button("Not now").click();
      await page.locator('.account-id-row').first().waitFor();
      const id = await uid();
      assert.ok(id);
      assert.deepEqual(await fixture.users(), [id]);
      const logout = async () => {
        await settled();
        await page.goto(site + '/account?view=signin', { waitUntil: 'domcontentloaded' });
        await page.locator('.account-logout').click();
        const confirmation = page.getByRole('dialog', { name: 'Sign out of this account?' });
        await confirmation.waitFor();
        assert.equal(await uid(), id);
        const [removed] = await Promise.all([
          page.waitForResponse(r => r.url() === site + '/api/web-session' && r.request().method() === 'DELETE'),
          confirmation.getByRole('button', { name: 'Sign out', exact: true }).click(),
        ]);
        assert.equal(removed.status(), 200);
        await identifier.waitFor();
        assert.equal(await uid(), undefined);
      };
      step('刷新恢复和退出');
      assert.ok((await context.cookies()).some(c => c.name === 'cuberoot-web-session' && c.httpOnly));
      // Let account initialization finish before testing a normal reload.
      await settled();
      await reloadAccount(id);
      await logout();
      assert.ok(!(await context.cookies()).some(c => c.name === 'cuberoot-web-session'));
      step('邮箱找回密码');
      await fixture.advanceCooldown();
      await page.getByRole('radio', { name: 'Email', exact: true }).click();
      await button('Sign in with a password').click();
      await button('Forgot your password?').click();
      await page.locator('input[type=email]').fill(email);
      await button('Send code').click();
      await code.waitFor();
      await code.fill(fixture.code(email));
      const password = 'Test-' + randomBytes(10).toString('hex');
      const fields = page.locator('input[autocomplete=new-password]');
      await fields.first().fill(password);
      await fields.last().fill(password);
      await page.locator('.auth-pwform button[type=submit]').click();
      await page.locator('.account-id-row').first().waitFor();
      await logout();
      step(runner === webkit ? '模拟密码管理器填入后登录原账号' : '密码登录原账号');
      await page.getByRole('radio', { name: 'Email', exact: true }).click();
      await button('Sign in with a password').click();
      if (runner === webkit) {
        // Native autofill can change the form without notifying React.
        await page.locator('form.auth-flow input[autocomplete=current-password]').evaluate((input, credentials) => {
          const field = input as HTMLInputElement;
          const user = field.form?.querySelector<HTMLInputElement>('input[name=username][autocomplete=username]');
          if (!user || !field.form || field.type !== 'password') throw Error('credential form');
          user.value = credentials.email;
          field.value = credentials.password;
          field.form.requestSubmit();
        }, { email, password });
      } else {
        await page.locator('input[autocomplete=username]').fill(email);
        await page.locator('input[autocomplete=current-password]').fill(password);
        await page.locator('form.auth-flow button[type=submit]').click();
      }
      await page.locator('.account-id-row').first().waitFor();
      assert.equal(await uid(), id);
      await logout();
      step('中文窄屏手机号注册');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(site + '/zh/account', { waitUntil: 'domcontentloaded' });
      const channels = page.getByRole('radiogroup', { name: '登录方式', exact: true });
      await channels.getByRole('radio', { name: '手机号', exact: true, checked: true }).waitFor();
      await identifier.waitFor();
      await capture('phone');
      const phone = '13800000000';
      await identifier.fill(phone);
      await button('发送验证码').click();
      await code.waitFor();
      await code.fill(fixture.code(phone));
      await page.locator('.auth-agreement input').check();
      await button('创建新账号').click();
      await button('稍后再说').click();
      await page.locator('.account-id-row').first().waitFor();
      const second = await uid();
      assert.ok(second && second !== id);
      assert.deepEqual(await fixture.users(), [id, second]);
      step('校验重复请求、异常响应和水合告警');
      assert.equal(counts.get('POST /v1/auth/email/send'), 2);
      assert.equal(counts.get('POST /v1/auth/phone/send'), 1);
      assert.equal(counts.get('POST /v1/auth/email/verify'), 3);
      assert.equal(counts.get('POST /v1/auth/phone/verify'), 1);
      assert.equal(counts.get('POST /v1/auth/email/password'), 1);
      const restores = counts.get('GET /api/web-session') ?? 0;
      metric('sessionRestores', restores);
      // One reload and three navigations to account settings. Never restore twice on mount.
      assert.equal(restores, 4);
      await settled();
      step('网页注册后在微信确认绑定，App 再登录、交接和退出');
      await continueOnDevices(phone, second);
      step('微信和 App 完成操作后，再次核对原浏览器的会话');
      await reloadAccount(second);
      step('App 邮箱账号发起绑定，浏览器保留另一个手机号账号，只授权 WCA');
      const scenario = new Scenario(fixture);
      const app = await scenario.request('email/password', { email, password });
      assert.equal(app.user.uid, id);
      const grant = await scenario.request('app-link/start', { expectedUid: id, provider: 'wca',
        returnScheme: 'me.cuberoot.app' }, app);
      // Drive the actual callback pages. Only the provider's consent and token are simulated.
      const linkPage = await context.newPage();
      await linkPage.route('https://www.worldcubeassociation.org/oauth/authorize**', async route => {
        const params = new URL(route.request().url()).searchParams;
        assert.equal(params.get('redirect_uri'), site + '/auth/callback');
        const hash = new URLSearchParams({ state: params.get('state')!, access_token: scenario.provider.code('wca', '2020TEST01') });
        await route.fulfill({ contentType: 'text/html',
          body: '<script>location.replace(' + JSON.stringify(site + '/auth/callback#' + hash) + ')</script>' });
      });
      await linkPage.goto(site + '/auth/callback#app_link=' + grant.browser, { waitUntil: 'domcontentloaded' });
      await linkPage.locator('.auth-callback-status__continue').waitFor({ timeout: 15000 });
      assert.ok((await linkPage.locator('.auth-callback-status bdi').innerText()).includes('ID ' + id));
      assert.equal(new URL(linkPage.url()).hash, '');
      await linkPage.locator('.auth-callback-status__continue').click();
      await linkPage.locator('.auth-callback-status__success').waitFor({ timeout: 10000 });
      assert.equal(await linkPage.locator('.auth-callback-status__continue').count(), 1);
      const confirmation = { expectedUid: id, claim: grant.claim };
      assert.equal((await scenario.request('app-link/status', confirmation, app)).label, '2020TEST01');
      assert.deepEqual(await scenario.owners(id), ['email']);
      await scenario.request('app-link/confirm', confirmation, app);
      assert.deepEqual(await scenario.owners(id), ['email','wca']);
      await linkPage.close();
      await reloadAccount(second);
      assert.deepEqual(await fixture.users(), [id, second]);
      assert.deepEqual(errors, []);
    } catch (error) {
      metric('emailVerifications', counts.get('POST /v1/auth/email/verify') ?? 0);
      metric('sessionRestoresAtFailure', counts.get('GET /api/web-session') ?? 0);
      metric('hasSessionCookie', Number((await context.cookies()).some(c => c.name === 'cuberoot-web-session')));
      for (const error of errors) console.log('ISSUE', error);
      throw error;
    }
  } finally {
    server.close();
    server.closeAllConnections();
    await browser.close();
  }
}
