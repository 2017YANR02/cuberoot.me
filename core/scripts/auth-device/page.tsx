// Built in memory only. Use the installed app's real React form and session client.
import { createRoot } from 'react-dom/client';
import { InstalledSignIn } from '../../packages/app-ui/src/auth/InstalledSignIn';
import { InstalledAuthClient } from '../../packages/app-ui/src/auth/installed-auth';
import type { InstalledAppAuth } from '../../packages/app-ui/src/platform';
import '../../packages/app-ui/src/auth/credential-forms.css';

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
  if (url.origin !== location.origin || !url.pathname.startsWith('/v1/auth/')) throw Error('offline only');
  return endpoint(url.pathname, init);
};
const info = document.querySelector('output')!;
const container = document.querySelector('main')!;
const values = new Map<string, string>();
const unsupported = async (): Promise<never> => { throw Error('unsupported'); };
function client() {
  return new InstalledAuthClient({
    storage: {
      async getItem(k) { return values.get(k) ?? null; },
      async setItem(k, v) { values.set(k, v); },
      async removeItem(k) { values.delete(k); },
    },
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
async function signIn(first: boolean) {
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
  root.render(<InstalledSignIn auth={auth} language="zh" onClose={() => { closed = true; }}
    openPolicy={() => {}} recovering={false} onRecoveryChange={() => {}} />);
  await fill('input[type=email]', 'device@example.com');
  await click('发送验证码');
  await wait(() => container.querySelector('[autocomplete=one-time-code]'));
  await fill('[autocomplete=one-time-code]', await (await endpoint('/delivery')).text());
  if (first) {
    const consent = await wait(() => container.querySelector<HTMLInputElement>('.auth-agreement input'));
    consent.click();
    await click('创建新账号');
  }
  await wait(() => closed);
  root.unmount();
  const next = client();
  if (!uid || (await next.restore())?.user.uid !== uid) throw Error('restore');
  await next.logout();
  if (await client().restore()) throw Error('logout');
  return uid;
}
async function run() {
  if (!secret) throw Error('expired');
  const id = await signIn(true);
  if (await signIn(false) !== id) throw Error('identity');
  const result = await endpoint('/complete', { method: 'POST', body: String(id) });
  if (!result.ok) throw Error('failed');
  info.textContent = 'PASS';
}
run().catch(() => {
  info.textContent = 'FAIL';
  void endpoint('/failed', { method: 'POST' }).catch(() => {});
});
