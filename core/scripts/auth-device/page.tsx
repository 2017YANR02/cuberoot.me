// Built in memory only. Use the installed app's real React form and session client.
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { InstalledSignIn } from '../../packages/app-ui/src/auth/InstalledSignIn';
import { InstalledAuthClient } from '../../packages/app-ui/src/auth/installed-auth';
import type { InstalledAppAuth } from '../../packages/app-ui/src/platform';
import '../../packages/app-ui/src/auth/credential-forms.css';

declare const __TEST_KEYCHAIN__: boolean;
declare const __TEST_PASSWORD__: boolean;
const secret = location.hash.slice(1);
history.replaceState(null, '', '/');
const original = window.fetch.bind(window);
const endpoint = (path: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers);
  headers.set('x-device-run', secret);
  return original(path, { ...init, headers, credentials: 'omit', redirect: 'error' });
};
window.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), location.href);
  if (__TEST_KEYCHAIN__ && url.protocol === 'ipc:') return original(input, init);
  if (url.origin !== location.origin || !url.pathname.startsWith('/v1/auth/')) throw Error('offline only');
  return endpoint(url.pathname, init);
};
const info = document.querySelector('output')!;
const container = document.querySelector('main')!;
const values = new Map<string, string>();
const storage = __TEST_KEYCHAIN__ ? (await import('../../apps/desktop/src/secure-storage')).desktopSecureStorage : {
  async getItem(k: string) { return values.get(k) ?? null; },
  async setItem(k: string, v: string) { values.set(k, v); },
  async removeItem(k: string) { values.delete(k); },
};
const unsupported = async (): Promise<never> => { throw Error('unsupported'); };
function client() {
  return new InstalledAuthClient({
    storage,
    now: Date.now, fetcher: window.fetch, getAppId: async () => 'me.cuberoot.app',
    digestSha256: unsupported, randomBytes: () => { throw Error('unexpected redirect'); },
    openBrowser: unsupported, closeBrowser: unsupported,
  });
}
async function wait<T>(find: () => T | null | undefined | false): Promise<T> {
  for (let i = 0; i < 200; i++) {
    const value = find();
    if (value) return value;
    await new Promise(done => setTimeout(done, 50));
  }
  throw Error('timeout');
}
async function fill(selector: string, text: string) {
  const input = await wait(() => container.querySelector<HTMLInputElement>(selector));
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
async function click(label: string) {
  const button = await wait(() => Array.from(container.querySelectorAll('button'))
    .find(b => b.textContent?.trim() === label && !b.disabled));
  button.click();
}
const email = 'device@example.com';
async function signIn(first: boolean, password?: string) {
  info.textContent = first ? 'Register' : 'Sign in';
  const root = createRoot(container);
  const session = client();
  let closed = false;
  let uid: number | undefined;
  const auth: InstalledAppAuth = {
    busy: false, error: false, accountReadError: false, loading: false, session: null,
    async installCredentialSession(value, current) {
      uid = (await session.installCredentialSession(value, current))?.user.uid;
      return !!uid;
    },
    login: unsupported, logout: unsupported, issueWebSessionTicket: unsupported,
    retryAccountRead: unsupported, refreshAccountSession: unsupported,
  };
  // Commit the form and its mount effects before dispatching synthetic input.
  // Otherwise the remembered-login effect can overwrite the first email in WebKit.
  flushSync(() => root.render(<InstalledSignIn auth={auth} language="zh" onClose={() => { closed = true; }}
    openPolicy={() => {}} recovering={false} onRecoveryChange={() => {}} />));
  if (!first && password) {
    if (container.querySelector('.auth-channel-switch')) await click('邮箱');
    await click('用密码登录');
    const user = await wait(() => container.querySelector<HTMLInputElement>('input[name=username][autocomplete=username]'));
    const field = await wait(() => container.querySelector<HTMLInputElement>('input[name=password][autocomplete=current-password]'));
    if (!field.form || field.form !== user.form || field.type !== 'password') throw Error('credential form');
    // Simulate a password manager updating the native form without React change events.
    user.value = email;
    field.value = password;
    field.form.requestSubmit();
  } else {
    await fill('.auth-clearfield input', email);
    await click('发送验证码');
    await wait(() => container.querySelector('.auth-flow[aria-busy=false] [autocomplete=one-time-code]'));
    await fill('[autocomplete=one-time-code]', await (await endpoint('/delivery')).text());
  }
  if (first) {
    const consent = await wait(() => container.querySelector<HTMLInputElement>('.auth-agreement input'));
    consent.click();
    await click('创建新账号');
  }
  await wait(() => closed);
  root.unmount();
  const next = client();
  const restored = await next.restore();
  if (!uid || !restored || restored.user.uid !== uid) throw Error('restore');
  if (first && password) {
    const result = await endpoint('/v1/auth/password/set', {
      method: 'POST', headers: { Authorization: 'Bearer ' + restored.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!result.ok) throw Error('password setup');
  }
  await next.logout();
  if (await storage.getItem('session') !== null || await client().restore()) throw Error('logout');
  return uid;
}
async function run() {
  if (!secret) throw Error('expired');
  const password = __TEST_PASSWORD__ ? 'Test-' + crypto.randomUUID() : undefined;
  const id = await signIn(true, password);
  if (password) localStorage.removeItem('cuberoot_login_email');
  if (await signIn(false, password) !== id) throw Error('identity');
  if (password) localStorage.removeItem('cuberoot_login_email');
  const result = await endpoint('/complete', { method: 'POST', body: String(id) });
  if (!result.ok) throw Error('failed');
  info.textContent = 'PASS';
}
run().catch(() => {
  info.textContent = 'FAIL';
  void endpoint('/failed', { method: 'POST' }).catch(() => {});
});
