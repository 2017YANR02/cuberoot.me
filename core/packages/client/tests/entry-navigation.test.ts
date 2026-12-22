// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  currentEntryHref, entryNavigationBack, entryNavigationHref, installEntryNavigation, rememberPlatformReceipt,
} from '@/lib/entry-navigation';

const nativeReplace = window.history.replaceState.bind(window.history);
let dispose: () => void;
const current = () => window.location.pathname + window.location.search + window.location.hash;
const back = () => entryNavigationBack(current());
function visit(path: string) {
  dispose?.();
  sessionStorage.clear();
  nativeReplace({ __NA: true, tree: 'next-router' }, '', path);
  dispose = installEntryNavigation();
}
function go(path: string, mode: 'push' | 'replace' | 'return' | 'none' = 'push') {
  const href = currentEntryHref(path, mode);
  window.history[mode === 'replace' ? 'replaceState' : 'pushState']({ __NA: true, tree: 'next-router' }, '', href);
  expect(current()).toBe(href);
  expect(href).not.toMatch(/navBack|accountBack|shopBack/);
  return href;
}
async function traverse(delta: number) {
  const restored = new Promise<void>(resolve => window.addEventListener('popstate', () => resolve(), { once: true }));
  window.history.go(delta);
  await restored;
}
beforeEach(() => visit('/'));
afterEach(() => { dispose(); vi.restoreAllMocks(); });

describe('local entry navigation', () => {
  it('retains algorithm list filters on return without copying editor state or credentials', () => {
    const list = '/zh/alg/3x3/zbll/u?tag=oh&hand=right&diagram=simplified&moves=12&op=lte&metric=htm&collapse-groups=true&open-group=U%2FU1';
    visit(list + '&edit=true&token=secret');
    go('/zh/alg/3x3/zbll/u-1');
    expect(back()).toBe(list);
    go(back()!, 'return');
    expect(current()).toBe(list);
    expect(JSON.stringify(window.history.state)).not.toContain('secret');
  });
  it('keeps algorithm-only filters out of unrelated navigation snapshots', () => {
    visit('/shop?tag=oh&moves=12&open-group=U&q=mat'); go('/contact');
    expect(back()).toBe('/shop?q=mat');
  });
  it('restores the learner entry, not the login or an unrelated course, on classroom return', () => {
    const source = '/zh/platform/account/notes?page=2&pageSize=30';
    const lesson = '/zh/platform/courses/one/learn/first?t=52';
    visit(source);
    go(lesson);
    go('/zh/account?next=' + encodeURIComponent(lesson));
    go(lesson, 'replace');
    expect(back()).toBe(source);
    go(back()!, 'return');
    expect(back()).toBeNull();
  });
  it('keeps the learning puzzle and list state through a detail and its classroom', () => {
    const home = '/platform?puzzle=pyram';
    const courses = '/platform/courses?puzzle=pyram&price=paid&level=intermediate&owned=1&trial=1&pageSize=50&page=2';
    visit(home + '&view=browse&filter=444');
    go(courses);
    go('/platform/courses/one');
    go('/platform/courses/one/learn/first');
    go('/platform/courses/one/learn/first?lesson=second', 'replace');
    expect(back()).toBe('/platform/courses/one');
    go(back()!, 'return');
    expect(back()).toBe(courses);
    go(back()!, 'return');
    expect(back()).toBe(home);
  });
  it.each([
    ['/zh/platform/?stage=sub20', '/zh/platform/courses/new'],
    ['/platform/events?q=live&eventFormat=online&eventStatus=current&pageSize=50&page=3', '/platform/events/show'],
    ['/zh/platform/account/favorites?pageSize=100&page=2', '/zh/platform/teachers/42'],
    ['/platform/account/courses?page=3&pageSize=60', '/platform/account/invites'],
    ['/platform/orders?page=2&pageSize=50', '/platform/orders/order'],
    ['/platform/instructor', '/platform/instructor/courses/one'],
    ['/zh/platform/instructor/courses?q=one&pageSize=10&page=2', '/zh/platform/instructor/courses/one'],
    ['/zh/platform/courses/course/sections/core?lesson=next&t=42.5', '/zh/platform/courses/course'],
  ])('restores only the safe fields of %s', (source, target) => {
    visit(source + (source.includes('?') ? '&' : '?') + 'checkout=1&payment=private&code=private&token=private');
    go(target);
    expect(back()).toBe(source);
    expect(JSON.stringify(window.history.state)).not.toContain('private');
  });
  it('does not extend platform-specific selection fields to other pages', () => {
    visit('/shop?stage=sub20&filter=pyram&eventFormat=online&eventStatus=current&pageSize=12&owned=1&lesson=one&t=42');
    go('/contact');
    expect(back()).toBe('/shop');
  });

  it.each([
    '/zh/wca/comp?view=globe&country=AS&basis=wca&from=2025-01&to=2025-12',
    '/scramble/gen?mode=batch&batchEvent=444&count=20',
    '/zh/timer?players=net', '/timer?content=pll&source=cases&view=select',
    '/zh/recon?favorites=true', '/tutorial/lbl?step=lesson-3', '/zh/platform/courses/a/learn/b?t=91',
  ])('preserves scoped tool state on return to %s', source => {
    visit(source + '&draft=ignored');
    go('/zh/contact');
    expect(back()).toBe(source);
  });

  it('preserves recent-scramble filters and loaded count only on that page', () => {
    const source = '/zh/scramble?view=custom&method=eo&stage=xc&colors=W&moves=4&match=max&count=48&scope=recent';
    visit(source);
    go('/zh/recon/submit');
    expect(back()).toBe(source);
    visit('/zh/shop?method=eo&count=48&scope=recent');
    go('/zh/contact');
    expect(back()).toBe('/zh/shop');
  });
  it.each([
    ['/zh/frame-count?mode=detector', '/zh/frame-count?mode=detector'],
    ['/zh/frame-count?mode=record', '/zh/frame-count?mode=record'],
    ['/frame-count?mode=timer', '/frame-count'],
    ['/zh/video-recon', '/zh/frame-count?mode=detector'],
    ['/video-recon?mode=timer', '/frame-count?mode=detector'],
    ['/frame-count?mode=unknown', '/frame-count'],
    ['/shop?mode=timer', '/shop'],
  ])('retains only supported video modes when returning from help (%s)', (source, target) => {
    visit(source);
    go('/video-recon-about');
    expect(back()).toBe(target);
  });
  it.each([
    ['/platform/orders', '/shop'],
    ['/zh/platform/account/shipping', '/zh/shop?q=mat'],
    ['/wca/persons/2017TEST01', '/wca/results?tab=records'],
    ['/timer', '/alg/3x3/oll'],
    ['/teachers?teacher=42', '/platform/courses'],
    ['/zh/platform/org/demo/sessions/a', '/zh/platform/org/demo/schedule?date=2028-02-29&page=2'],
    ['/platform/org/demo/students/a/responsibilities', '/platform/org/demo/students?q=alice&page=2'],
    ['/platform/org/demo/training/templates/a', '/platform/org/demo/training?tab=templates&page=2'],
    ['/zh/platform/courses/beginner', '/zh/platform/courses?pageSize=50&sort=title&puzzle=333&page=2'],
    ['/zh/platform/teachers/1', '/zh/platform/teachers?teachingMode=online&location=shanghai&specialty=roux&q=li'],
    ['/membership', '/account?settings=account'],
    ['/recon/123', '/recon?q=OLL&page=3'],
    ['/forum/t/12', '/forum/feed?forum=general&sort=latest&page=2'],
    ['/docs/edit?id=123', '/docs'],
  ])('returns %s to %s without putting provenance in the link', (target, source) => {
    visit(source);
    expect(entryNavigationHref(target, source)).toBe(target);
    go(target);
    expect(back()).toBe(source);
    expect(window.history.state.tree).toBe('next-router');
  });
  it('keeps creation intents and invalid or unrelated date filters out of the organization trail', () => {
    visit('/platform/org/demo/schedule?create=1&date=2026-02-29');
    go('/platform/org/demo/students?date=2026-12-19&create=1');
    expect(back()).toBe('/platform/org/demo/schedule');
    go('/platform/org/demo/students/a/responsibilities');
    expect(back()).toBe('/platform/org/demo/students');
  });
  it('unwinds a multi-module journey across reloads', () => {
    visit('/zh/shop?q=mat');
    go('/zh/platform/orders'); go('/zh/platform/orders/123'); go('/zh/contact');
    dispose(); dispose = installEntryNavigation();
    expect(back()).toBe('/zh/platform/orders/123');
    go(back()!, 'return'); expect(back()).toBe('/zh/platform/orders');
    go(back()!, 'return'); expect(back()).toBe('/zh/shop?q=mat');
    go(back()!, 'return'); expect(back()).toBeNull();
  });
  it('keeps separate histories for repeated visits to the same destination', async () => {
    visit('/shop'); go('/contact'); go('/'); go('/wca'); go('/contact');
    expect(back()).toBe('/wca');
    await traverse(-3); expect(current()).toBe('/contact'); expect(back()).toBe('/shop');
    await traverse(3); expect(current()).toBe('/contact'); expect(back()).toBe('/wca');
  });
  it('does not leak local history into a shared or independently opened URL', () => {
    visit('/shop'); const shared = go('/contact');
    expect(shared).toBe('/contact');
    visit(shared); expect(back()).toBeNull();
  });
  it('distinguishes document identities but preserves filters, anchors and replacements', () => {
    visit('/docs'); go('/docs/edit?id=1'); go('/docs/edit?id=2');
    expect(back()).toBe('/docs/edit?id=1');
    window.history.replaceState({ nuqs: 'preserved' }, '', '/docs/edit?id=2&tab=comments#top');
    expect(back()).toBe('/docs/edit?id=1'); expect(window.history.state.nuqs).toBe('preserved');
    go('/zh/docs/edit?id=2&tab=comments', 'replace'); expect(back()).toBe('/docs/edit?id=1');
  });
  it('collapses ancestor links and clears explicit home/opt-out journeys', () => {
    visit('/a'); go('/b'); go('/c'); go('/b'); expect(back()).toBe('/a');
    go('/'); expect(back()).toBeNull();
    go('/contact', 'none'); expect(back()).toBeNull();
  });
  it('hands off full-page navigation once without URL metadata', () => {
    visit('/shop?q=mat');
    const href = currentEntryHref('/contact');
    dispose(); nativeReplace(null, '', href); dispose = installEntryNavigation();
    expect(back()).toBe('/shop?q=mat');
    dispose(); nativeReplace(null, '', href); dispose = installEntryNavigation();
    expect(back()).toBeNull();
  });
  it('does not reuse an expired handoff from a cancelled navigation', () => {
    visit('/shop'); currentEntryHref('/contact');
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 31_000);
    dispose(); nativeReplace(null, '', '/contact'); dispose = installEntryNavigation();
    expect(back()).toBeNull();
  });
  it('restores the filtered orders list after an external return with a different order identifier', () => {
    visit('/zh/platform/orders?page=2&pageSize=30');
    go('/zh/platform/orders/order-uuid');
    const number = 'PLT-1234567890ABCDEF1234';
    rememberPlatformReceipt(number, 'zh');
    dispose();
    nativeReplace(null, '', '/zh/platform/orders/' + number);
    dispose = installEntryNavigation();
    expect(back()).toBe('/zh/platform/orders?page=2&pageSize=30');
    expect(sessionStorage.getItem('cuberoot.entry-handoff.v1')).toBeNull();
  });
  it('returns from the receipt to the public course without reopening checkout', () => {
    visit('/platform/courses?puzzle=222');
    go('/platform/courses/example?checkout=1&token=private');
    go('/platform/orders/order-uuid', 'replace');
    expect(back()).toBe('/platform/courses/example');
    go(back()!, 'return');
    expect(back()).toBe('/platform/courses?puzzle=222');
  });
  it('keeps the login next URL intact and resumes after an external auth round trip', () => {
    visit('/recon?page=3'); go('/recon/123');
    const login = go('/account?next=%2Frecon%2F123');
    expect(new URL(login, window.location.origin).searchParams.get('next')).toBe('/recon/123');
    expect(back()).toBe('/recon/123');
    dispose(); nativeReplace(null, '', '/auth/callback'); dispose = installEntryNavigation();
    window.history.replaceState({ __NA: true }, '', currentEntryHref('/recon/123', 'replace'));
    expect(back()).toBe('/recon?page=3');
  });
  it('keeps nested membership continuations outside the URL', () => {
    visit('/alg'); go('/timer');
    go('/account?next=%2Fmembership%3Fnext%3D%252Ftimer');
    go('/membership?next=%2Ftimer', 'replace');
    expect(back()).toBe('/timer');
    go('/timer', 'replace'); expect(back()).toBe('/alg');
  });
  it('excludes credentials and private share paths from local provenance', () => {
    visit('/shop?q=mat&ticket=secret&token=secret&next=%2Faccount&order=123'); go('/contact');
    expect(back()).toBe('/shop?q=mat');
    expect(JSON.stringify(window.history.state)).not.toMatch(/secret|ticket|token|order/);
    visit('/calendar/s/private-token'); go('/contact'); expect(back()).toBeNull();
  });
  it('bounds the trail while URLs remain constant length', () => {
    visit('/page0');
    for (let i = 1; i <= 100; i++) go('/page' + i);
    const trail: string[] = [];
    while (back()) { trail.push(back()!); go(back()!, 'return'); }
    expect(trail).toEqual(Array.from({ length: 8 }, (_, i) => '/page' + (99 - i)));
  });
  it.each(['https://evil.test', '//evil.test', '/\\evil.test', 'javascript:alert(1)', '/api/test', '/auth/login', '/icons/logo.svg', '#section', 'mailto:a@example.com'])('leaves non-product target %s alone', target => {
    expect(entryNavigationHref(target, '/shop')).toBe(target);
  });
  it.each(['not-json', '["https://evil.test"]', '["//evil.test"]', '["/zh//evil.test"]', '["/en//evil.test"]', '["/auth/login"]', '[12]', '{}', JSON.stringify(Array(9).fill('/shop'))])('discards and removes malformed legacy trail %s', value => {
    visit('/contact?navBack=' + encodeURIComponent(value));
    expect(back()).toBeNull(); expect(current()).toBe('/contact');
  });
  it.each([
    ['/contact?navBack=%5B%22%2Fshop%22%5D', '/contact', '/shop'],
    ['/pets?accountBack=%2Faccount%3Fsettings%3Dappearance&accountEntry=%2Fpets', '/pets', '/account?settings=appearance'],
    ['/platform/orders?shopBack=%2Fshop&shopEntry=%2Fplatform%2Forders', '/platform/orders', '/shop'],
  ])('migrates legacy %s into history without losing router state', (legacy, clean, expected) => {
    visit(legacy); expect(current()).toBe(clean); expect(back()).toBe(expected);
    expect(window.history.state.tree).toBe('next-router');
  });
  it('preserves target business payloads and encoding', () => {
    visit('/alg/3x3');
    const target = '/sim?alg=R%20U%20R%27&token=required';
    expect(go(target)).toBe(target); expect(back()).toBe('/alg/3x3');
  });
  it('cleans provenance inside old login continuations without dropping product state', () => {
    const old = '/account?next=' + encodeURIComponent('/recon/123?tab=solution&navBack=' + encodeURIComponent('["/recon"]'));
    visit(old);
    expect(new URL(window.location.href).searchParams.get('next')).toBe('/recon/123?tab=solution');
    expect(current()).not.toContain('navBack');
  });
  it('supports client navigation when sessionStorage is disabled', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('denied'); });
    go('/shop'); go('/contact'); expect(back()).toBe('/shop');
  });
});
