// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '@cuberoot/shared/appearance';
import { startAccountSiteSettings } from '@/lib/account-site-settings';
import { readDeviceSettings } from '@/lib/site-settings-local';
import { setDisplayTimeZone } from '@/lib/display-time-zone';
import { syncSiteSettings } from '@/lib/account-api';
import { siteSettingEdited } from '@/lib/site-setting-change';
import { setInstalledShellNavigation } from '@/lib/installed-shell-navigation';

const session = vi.hoisted(() => ({ uid: null as number | null, change: () => {} }));
vi.mock('@/lib/auth-store', () => ({
  getAuthUser: () => session.uid === null ? null : { uid: session.uid },
  getRolePreview: () => null,
  subscribeAuthUser: (fn: () => void) => { session.change = fn; return () => {}; },
}));
vi.mock('@/lib/account-api', () => ({ syncSiteSettings: vi.fn() }));
const remote = new Map<number, SiteSettings>();
let stop: () => void;
function login(uid: number | null) { session.uid = uid; session.change(); }
const navigate = (path: string) => history.replaceState(null, '', path);

beforeEach(() => {
  localStorage.clear();
  session.uid = null;
  remote.clear();
  vi.useFakeTimers();
  vi.mocked(syncSiteSettings).mockReset().mockImplementation(async (uid, _signal, update) => {
    if (update) remote.set(uid, { ...(remote.get(uid) ?? update.seed), ...update.patch });
    return remote.get(uid) ?? null;
  });
  navigate('/zh/account?settings=general');
  localStorage.setItem('trainer-lang', 'zh');
  stop = startAccountSiteSettings(navigate);
});
afterEach(() => { stop(); setInstalledShellNavigation(null); vi.useRealTimers(); localStorage.clear(); });

it('imports device settings only for a new account, restores guests and applies all saved fields on another browser', async () => {
  setDisplayTimeZone('Asia/Shanghai');
  expect(syncSiteSettings).not.toHaveBeenCalled();
  login(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(remote.get(1)?.timeZone).toBe('Asia/Shanghai');
  const personal: SiteSettings = { ...DEFAULT_SITE_SETTINGS, locale: 'en', theme: 'dark', contrast: 'soft',
    accent: '#123456', timeZone: '', deskPetVisible: false, lightBackground: '02', darkBackground: '05',
    lastLightBackground: '02', lastDarkBackground: '05', homeScene: 'tiles' };
  siteSettingEdited(personal);
  await vi.advanceTimersByTimeAsync(100);
  expect(remote.get(1)).toEqual(personal);
  expect(readDeviceSettings()).toEqual(personal);
  login(null);
  expect(readDeviceSettings()).toMatchObject({ locale: 'zh', theme: 'system', deskPetVisible: true, timeZone: 'Asia/Shanghai', homeScene: 'tide' });

  stop(); localStorage.clear();
  setDisplayTimeZone('Asia/Tokyo');
  stop = startAccountSiteSettings(navigate);
  login(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(readDeviceSettings()).toEqual(personal);
  expect(location.pathname).toBe('/zh/account');
  login(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(remote.get(2)).toMatchObject({ timeZone: 'Asia/Tokyo', deskPetVisible: true });
});

it('keeps an explicit Chinese URL across account sync, reload and focus while retaining the English preference', async () => {
  navigate('/zh?view=list#recent');
  remote.set(1, { ...DEFAULT_SITE_SETTINGS, locale: 'en' });
  login(1); await vi.advanceTimersByTimeAsync(1);
  stop(); stop = startAccountSiteSettings(navigate);
  window.dispatchEvent(new Event('focus')); await vi.advanceTimersByTimeAsync(1);
  expect(location.pathname + location.search + location.hash).toBe('/zh?view=list#recent');
  expect(readDeviceSettings().locale).toBe('en');
  expect(document.cookie).toContain('lang=en');
  expect(remote.get(1)?.locale).toBe('en');
  expect(syncSiteSettings).toHaveBeenCalled();
  expect(vi.mocked(syncSiteSettings).mock.calls.every(([, , update]) => !update)).toBe(true);
});

it('keeps the installed account appearance when website settings sync', async () => {
  setInstalledShellNavigation(() => {}, 'account', true, true);
  remote.set(1, { ...DEFAULT_SITE_SETTINGS, theme: 'light', lightBackground: '02', timeZone: 'Asia/Shanghai' });
  login(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(readDeviceSettings()).toMatchObject({
    theme: DEFAULT_SITE_SETTINGS.theme,
    lightBackground: DEFAULT_SITE_SETTINGS.lightBackground,
    timeZone: 'Asia/Shanghai',
  });
});

it('keeps workbench appearance controlled by the desktop shell when website settings sync', async () => {
  document.documentElement.setAttribute('data-workbench-appearance', '');
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-palette');
  document.documentElement.style.colorScheme = '';
  try {
    remote.set(1, { ...DEFAULT_SITE_SETTINGS, theme: 'light', palette: 'claude', contrast: 'soft', timeZone: 'Asia/Shanghai' });
    login(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(document.documentElement.dataset.palette).toBeUndefined();
    expect(document.documentElement.style.colorScheme).toBe('');
    expect(document.documentElement.dataset.contrast).toBe('soft');
  } finally {
    document.documentElement.removeAttribute('data-workbench-appearance');
    document.documentElement.removeAttribute('data-contrast');
  }
});

it('retains edits when offline and sends only changed fields after reloading', async () => {
  remote.set(1, { ...DEFAULT_SITE_SETTINGS, locale: 'zh', theme: 'dark' });
  login(1); await vi.advanceTimersByTimeAsync(1);
  vi.mocked(syncSiteSettings).mockRejectedValueOnce(new Error('offline'));
  setDisplayTimeZone('America/New_York');
  await vi.advanceTimersByTimeAsync(100);
  stop();
  remote.set(1, { ...remote.get(1)!, accent: 'green' });
  stop = startAccountSiteSettings(navigate);
  await vi.advanceTimersByTimeAsync(1);
  expect(remote.get(1)).toMatchObject({ theme: 'dark', accent: 'green', timeZone: 'America/New_York' });
  expect(vi.mocked(syncSiteSettings).mock.lastCall?.[2]?.patch).toEqual({ timeZone: 'America/New_York' });
});

it('ignores a delayed response after switching accounts', async () => {
  let resolve!: (s: SiteSettings) => void;
  vi.mocked(syncSiteSettings).mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  login(1);
  remote.set(2, { ...DEFAULT_SITE_SETTINGS, locale: 'zh', timeZone: 'Europe/Paris' });
  login(2); await vi.advanceTimersByTimeAsync(1);
  resolve({ ...DEFAULT_SITE_SETTINGS, timeZone: 'Asia/Tokyo' }); await vi.advanceTimersByTimeAsync(1);
  expect(readDeviceSettings().timeZone).toBe('Europe/Paris');
});

it('syncs offline homepage dismissals to another device and keeps accounts and guests separate', async () => {
  const { queueHomeNotice, pendingHomeNotices, accountNoticeHidden } = await import('@/lib/home-notice-dismissals');
  const records = new Map<number, Record<string, true>>();
  vi.mocked(syncSiteSettings).mockImplementation(async (uid, _signal, update) => {
    const ids = { ...records.get(uid) };
    for (const id of update?.dismissIds ?? []) ids[id] = true;
    records.set(uid, ids);
    return { ...DEFAULT_SITE_SETTINGS, dismissedHomeNotices: ids };
  });
  localStorage.setItem('pn-dismissed:guest:50', 'v1');
  login(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(accountNoticeHidden(1, 50)).toBe(false);
  vi.mocked(syncSiteSettings).mockRejectedValueOnce(new Error('offline'));
  queueHomeNotice(1, 32);
  await vi.advanceTimersByTimeAsync(1);
  expect(accountNoticeHidden(1, 32)).toBe(true);
  expect(pendingHomeNotices(1)).toEqual([32]);

  login(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(accountNoticeHidden(2, 32)).toBe(false);
  queueHomeNotice(2, 34);
  await vi.advanceTimersByTimeAsync(1);
  login(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(records.get(1)).toEqual({ 32: true });
  expect(records.get(2)).toEqual({ 34: true });

  stop();
  localStorage.clear(); // A second device has no local dismissal records.
  stop = startAccountSiteSettings(navigate);
  await vi.advanceTimersByTimeAsync(1);
  expect(accountNoticeHidden(1, 32)).toBe(true);
  expect(accountNoticeHidden(1, 34)).toBe(false);
  expect(pendingHomeNotices(1)).toEqual([]);
});
