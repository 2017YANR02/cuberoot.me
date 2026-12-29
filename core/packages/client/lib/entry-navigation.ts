import { safeNext } from './safe-next';

const BASE = 'https://cuberoot.invalid';
const ENTRY_NAVIGATION_KEY = 'navBack'; // Read old shared links once, then remove it.
const HISTORY_KEY = '__cuberootEntry';
const HANDOFF_KEY = 'cuberoot.entry-handoff.v1';
const CHANGE_EVENT = 'cuberoot:entry-navigation';
const MAX_DEPTH = 8;
const MAX_CONTEXT_LENGTH = 4096;
const STATE_KEYS = new Set(['q', 'tab', 'page', 'sort', 'forum', 'event', 'eventId', 'country', 'region', 'year', 'view', 'settings', 'section', 'pet', 'puzzle', 'category', 'teacher', 'id']);
const RECENT_SCRAMBLE_KEYS = new Set(['method', 'stage', 'colors', 'moves', 'match', 'count', 'scope']);
const ALG_LIBRARY_KEYS = new Set(['tag', 'hand', 'notation', 'black', 'sq1-notation', 'setup', 'other-algs', 'all', 'simplified', 'diagram', 'angle', 'orientation', 'metric', 'op', 'moves', 'parity', 'collapse-groups', 'open-group']);
const TEACHER_CATALOG_KEYS = new Set(['teachingMode', 'location', 'specialty']);
const PLATFORM_LISTS = new Set([
  '/platform/courses', '/platform/events', '/platform/orders', '/platform/paths', '/platform/news',
  '/platform/account/courses', '/platform/account/notes', '/platform/account/favorites', '/platform/progress',
  '/platform/instructor/courses',
]);
const LEGACY_KEYS = ['accountBack', 'accountEntry', 'shopBack', 'shopEntry'];
const EXCLUDED = /^\/(?:api|v1|auth|_next|stats|tools|icons|images|fonts|contact\/[^/]+\.[^/]+)(?:\/|$)/;
const VIDEO_TOOL_DOCUMENT = /^\/(?:en\/|zh\/)?frame-count\/?$/;
const bare = (path: string) => path.replace(/^\/(en|zh)(?=\/|$)/, '') || '/';
function parse(raw: string): URL | null {
  const path = safeNext(raw);
  if (!path) return null;
  const url = new URL(path, BASE);
  const route = bare(url.pathname);
  if (route.startsWith('//') || EXCLUDED.test(route) || /\.[a-z0-9]{2,8}$/i.test(url.pathname)) return null;
  return url;
}
function pathOf(url: URL) { return url.pathname + url.search + url.hash; }
function samePage(a: URL, b: URL) {
  return bare(a.pathname).replace(/\/$/, '') === bare(b.pathname).replace(/\/$/, '')
    && a.searchParams.get('id') === b.searchParams.get('id');
}

// Only the public filter/selection fields belonging to this specific surface.
// In particular checkout, invitation codes and payment state never travel back.
function platformSelection(path: string, key: string, value: string) {
  if (key === 'pageSize') return PLATFORM_LISTS.has(path) && /^\d{1,3}$/.test(value);
  if (path === '/platform') return key === 'stage';
  if (path === '/platform/courses') return ((key === 'owned' || key === 'trial') && value === '1')
    || (key === 'price' && ['free', 'paid'].includes(value))
    || (key === 'level' && ['beginner', 'intermediate', 'advanced', 'unknown'].includes(value));
  if (path === '/platform/events') return key === 'eventStatus' || key === 'eventFormat';
  if (key === 'date' && /^\/platform\/org\/[^/]+\/(?:schedule|sessions)$/.test(path) && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  if (path === '/platform/teachers') return TEACHER_CATALOG_KEYS.has(key);
  if (/^\/platform\/courses\/[^/]+\/(learn|sections)\/[^/]+$/.test(path)) {
    return key === 'lesson' || (key === 't' && /^\d+(?:\.\d+)?$/.test(value));
  }
  return false;
}

/** Store only navigation state. Auth, payments, private document/share tokens and nested continuations never enter the trail. */
function snapshot(url: URL): string | null {
  const pathname = bare(url.pathname);
  if (pathname.replace(/\/$/, '') === '/video-recon') {
    return url.pathname.startsWith('/zh/') ? '/zh/frame-count?mode=detector' : '/frame-count?mode=detector';
  }
  if (/^\/(?:calendar\/s|docs\/s|sheets\/s|share|q)(?:\/|$)/.test(pathname)) return null;
  const clean = new URL(url.pathname, BASE);
  const platformPath = pathname.startsWith('/platform') && pathname.replace(/\/$/, '');
  if (pathname === '/chat' && url.searchParams.has('settings')) clean.pathname = url.pathname.startsWith('/zh/') ? '/zh/account' : '/account';
  for (const [key, value] of url.searchParams) {
    if (platformPath === '/platform' && key === 'view') continue;
    const recentFilter = pathname === '/scramble' && RECENT_SCRAMBLE_KEYS.has(key);
    const algFilter = pathname.startsWith('/alg/') && ALG_LIBRARY_KEYS.has(key);
    const competitionFilter = (pathname === '/wca/comp' && ['month', 'cuber', 'from', 'to', 'basis'].includes(key))
      || (pathname === '/competitions' && ['mode', 'device', 'status', 'mine'].includes(key));
    const toolFilter = (pathname === '/scramble/gen' && ['mode', 'batchEvent', 'count'].includes(key))
      || (pathname === '/timer' && ['players', 'content', 'source'].includes(key))
      || (pathname === '/recon' && key === 'favorites' && value === 'true')
      || (/^\/tutorial\/(?:lbl|f2l)$/.test(pathname) && key === 'step' && /^lesson-\d+$/.test(value));
    const platformFilter = platformPath && platformSelection(platformPath, key, value);
    const videoMode = key === 'mode' && VIDEO_TOOL_DOCUMENT.test(pathname)
      && (value === 'cut' || value === 'film' || value === 'detector' || value === 'record');
    if ((STATE_KEYS.has(key) || recentFilter || algFilter || competitionFilter || toolFilter || platformFilter || videoMode) && value.length <= 200) clean.searchParams.append(key, value);
  }
  if (/^#[a-zA-Z0-9_%:/.-]{1,160}$/.test(url.hash)) clean.hash = url.hash;
  return pathOf(clean);
}
function legacyTrail(url: URL): string[] {
  for (const [backKey, entryKey, root] of [['accountBack', 'accountEntry', '/account'], ['shopBack', 'shopEntry', '/shop']]) {
    const back = parse(url.searchParams.get(backKey) ?? '');
    const entry = parse(url.searchParams.get(entryKey) ?? '');
    if (!back || bare(back.pathname) !== root || !entry) continue;
    const path = bare(url.pathname), entryPath = bare(entry.pathname).replace(/\/$/, '');
    if (path !== entryPath && !path.startsWith(entryPath + '/')) continue;
    const result = [snapshot(back), samePage(url, entry) ? null : snapshot(entry)].filter((value): value is string => !!value);
    return result;
  }
  return [];
}
function validatedTrail(values: unknown, url: URL): string[] {
  if (!Array.isArray(values) || values.length > MAX_DEPTH || JSON.stringify(values).length > MAX_CONTEXT_LENGTH) return [];
  const result: string[] = [];
  for (const value of values) {
    if (typeof value !== 'string' || value.length > 1024) return [];
    const parsed = parse(value);
    const clean = parsed && snapshot(parsed);
    if (!clean) return [];
    if (!samePage(parsed!, url) && !result.includes(clean)) result.push(clean);
  }
  return result;
}
function urlTrail(url: URL): string[] {
  const raw = url.searchParams.get(ENTRY_NAVIGATION_KEY);
  if (!raw) return legacyTrail(url);
  if (raw.length > MAX_CONTEXT_LENGTH) return [];
  try {
    return validatedTrail(JSON.parse(raw), url);
  } catch { return []; }
}
function cleanUrl(target: URL): string {
  target.searchParams.delete(ENTRY_NAVIGATION_KEY);
  for (const key of LEGACY_KEYS) target.searchParams.delete(key);
  return pathOf(target);
}

export type EntryNavigationMode = 'push' | 'replace' | 'back' | 'return' | 'none';

/** Pure link rendering: provenance must never be serialized into an href. */
export function entryNavigationHref(href: string, current: string, mode: EntryNavigationMode = 'push', depth = 0): string {
  if (mode === 'back') return entryNavigationBack(current) ?? href;
  const target = parse(href);
  if (!target) return href;
  const next = target.searchParams.get('next');
  if (next && depth < MAX_DEPTH && ['/account', '/membership'].includes(bare(target.pathname))) {
    const cleanNext = entryNavigationHref(next, '', 'none', depth + 1);
    if (cleanNext !== next) {
      target.searchParams.set('next', cleanNext);
      return cleanUrl(target);
    }
  }
  // Preserve product payloads and their encoding unless removing old provenance.
  if (![ENTRY_NAVIGATION_KEY, ...LEGACY_KEYS].some(key => target.searchParams.has(key))) return href;
  return cleanUrl(target);
}

const currentPath = () => window.location.pathname + window.location.search + window.location.hash;
function currentTrail(source: URL): string[] {
  const state: unknown = window.history.state?.[HISTORY_KEY];
  return Array.isArray(state) ? validatedTrail(state, source) : urlTrail(source);
}
function nextTrail(target: URL, source: URL | null, mode: EntryNavigationMode): string[] {
  // A deliberate Home/brand link leaves the current navigation journey.
  if (mode === 'none' || bare(target.pathname) === '/' || !source) return [];
  let entries = currentTrail(source);
  const existing = entries.findIndex(entry => samePage(parse(entry)!, target));
  if (existing >= 0) entries = entries.slice(0, existing);
  else if (mode === 'return' || mode === 'back') return [];
  // A confirmed checkout replaces the form. Returning should still reach the
  // original course, with the transient checkout flag removed by snapshot().
  else if ((mode === 'push' || (mode === 'replace' && source.searchParams.get('checkout') === '1'
    && /^\/platform\/courses\/[^/]+$/.test(bare(source.pathname)) && /^\/platform\/orders\/[^/]+$/.test(bare(target.pathname))))
    && !samePage(source, target)
    && !(source.searchParams.has('next') && ['/account', '/membership'].includes(bare(source.pathname)))) {
    const origin = snapshot(source);
    if (origin) entries.push(origin);
  }
  entries = entries.slice(-MAX_DEPTH);
  while (entries.length && JSON.stringify(entries).length > MAX_CONTEXT_LENGTH) entries.shift();
  return entries;
}

/** The recorded entry wins; without provenance the caller retains its explicit hierarchy fallback. */
export function entryNavigationBack(current: string, _parentHref = '/'): string | null {
  const source = parse(current);
  if (!source || typeof window === 'undefined' || current !== currentPath()) return null;
  return currentTrail(source).at(-1) ?? null;
}

/** Look past nested workspaces without inventing a second global last-page history. */
export function readEntryNavigationAncestor(accept: (href: string) => boolean): string | null {
  if (typeof window === 'undefined') return null;
  const source = parse(currentPath());
  return source ? currentTrail(source).reverse().find(accept) ?? null : null;
}

/** The same allowlist applies to query state kept when signing into a public page. */
export function readCurrentEntrySnapshot(): string | null {
  if (typeof window === 'undefined') return null;
  const current = parse(currentPath());
  return current && snapshot(current);
}

type Handoff = { target: string; entries: string[]; expires: number };
let handoffs: Handoff[] = [];
function readHandoffs(): Handoff[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(HANDOFF_KEY) ?? '[]');
    if (Array.isArray(value)) handoffs = value.slice(0, MAX_DEPTH).filter(item => item
      && typeof item.target === 'string' && typeof item.expires === 'number' && Array.isArray(item.entries));
  } catch { /* Storage-disabled tabs still support client navigation. */ }
  return handoffs.filter(item => item.expires > Date.now());
}
function saveHandoffs(values: Handoff[]) {
  handoffs = values;
  try {
    if (values.length) sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(values));
    else sessionStorage.removeItem(HANDOFF_KEY);
  } catch { /* Browser history remains the source of truth. */ }
}
function takeHandoff(target: URL): string[] | null {
  const values = readHandoffs();
  const index = values.findIndex(item => item.target === snapshot(target));
  if (index < 0) return null;
  const [match] = values.splice(index, 1);
  saveHandoffs(values);
  return validatedTrail(match.entries, target);
}

/** Keep only the internal receipt route and the sanitized in-tab trail.
 * A provider can return under the order number instead of the original UUID. */
export function rememberPlatformReceipt(orderNumber: unknown, lang: 'zh' | 'en') {
  if (typeof window === 'undefined' || typeof orderNumber !== 'string' || !/^PLT-[0-9A-F]{20}$/.test(orderNumber)) return;
  const source = parse(currentPath());
  if (!source) return;
  const target = (lang === 'zh' ? '/zh' : '') + '/platform/orders/' + orderNumber;
  const mode = /^\/platform\/orders\/[^/]+$/.test(bare(source.pathname)) ? 'replace' : 'push';
  saveHandoffs([{ target, entries: nextTrail(new URL(target, BASE), source, mode), expires: Date.now() + 2 * 60 * 60 * 1000 }]);
}

/** Event-only adapter. A one-use, tab-local handoff also survives full-page navigation. */
export function currentEntryHref(href: string, mode: EntryNavigationMode = 'push'): string {
  const current = typeof window === 'undefined' ? '' : currentPath();
  const clean = entryNavigationHref(href, current, mode);
  const target = parse(clean);
  if (!current || !target) return clean;
  const source = parse(current);
  // Auth callbacks consume the already prepared continuation when the router commits it.
  if (!source) return clean;
  const values: Handoff[] = [];
  let destination: URL | null = target;
  // Retain login/payment continuations locally, leaving the business `next` URL intact.
  for (let depth = 0; destination && depth < MAX_DEPTH; depth++) {
    const path = snapshot(destination);
    if (path) values.push({ target: path, entries: nextTrail(destination, source, mode),
      expires: Date.now() + (values.length ? 2 * 60 * 60 * 1000 : 30_000) });
    if (!['/account', '/membership'].includes(bare(destination.pathname))) break;
    destination = parse(destination.searchParams.get('next') ?? '');
  }
  saveHandoffs(values);
  return clean;
}

export function subscribeEntryNavigation(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

// Match the query predicates in next.config.ts. Other events on this same
// pathname need ordinary documents so their cross-origin assets stay usable.
export function isIsolatedSolverHref(href: string | URL): boolean {
  const url = typeof href === 'string' ? new URL(href, BASE) : href;
  return bare(url.pathname).replace(/\/$/, '') === '/scramble/solver'
    && (url.searchParams.get('event') ?? '333') === '333';
}

function isolatedDocument(url: URL): string | null {
  if (!VIDEO_TOOL_DOCUMENT.test(url.pathname) && !isIsolatedSolverHref(url)) return null;
  return url.pathname.replace(/\/$/, '');
}

/** COOP/COEP are document headers. Mode changes inside a document stay soft. */
export function navigateIsolatedToolDocument(href: string, replace = false): boolean {
  const current = window.location;
  let target: URL;
  try { target = new URL(href, current.href); } catch { return false; }
  if (target.origin !== current.origin
    || isolatedDocument(new URL(current.href)) === isolatedDocument(target)) return false;
  if (replace) current.replace(target.href);
  else current.assign(target.href);
  return true;
}
export function readEntryNavigationBack(): string | null { return entryNavigationBack(currentPath()); }

/** allow-raw-history: shared navigation infrastructure stores metadata, not page query state.
 * Preserve Next/nuqs state and keep each browser history entry independent, including Back/Forward.
 */
export function installEntryNavigation(): () => void {
  const history = window.history;
  const push = history.pushState;
  const replace = history.replaceState;
  let active = true;
  // Next may wrap these methods after this effect; inactive wrappers remain transparent on teardown.
  const notify = () => queueMicrotask(() => { if (active) window.dispatchEvent(new Event(CHANGE_EVENT)); });
  function write(original: History['pushState'], mode: 'push' | 'replace'): History['pushState'] {
    return function (data, unused, raw) {
      if (!active) return original.call(history, data, unused, raw);
      const current = currentPath();
      const url = new URL(raw ?? current, window.location.href);
      const target = url.origin === window.location.origin ? parse(pathOf(url)) : null;
      if (!target) return original.call(history, data, unused, raw);
      const entries = takeHandoff(target) ?? nextTrail(target, parse(current), mode);
      original.call(history, { ...data, [HISTORY_KEY]: entries }, unused, entryNavigationHref(pathOf(url), current));
      notify();
    };
  }
  const wrappedPush = write(push, 'push');
  const wrappedReplace = write(replace, 'replace');
  history.pushState = wrappedPush;
  history.replaceState = wrappedReplace;
  const restore = () => {
    const path = currentPath(), source = parse(path);
    if (source) {
      const entries = Array.isArray(history.state?.[HISTORY_KEY]) ? currentTrail(source) : takeHandoff(source) ?? urlTrail(source);
      const clean = entryNavigationHref(path, path);
      if (clean !== path || JSON.stringify(history.state?.[HISTORY_KEY]) !== JSON.stringify(entries)) {
        replace.call(history, { ...history.state, [HISTORY_KEY]: entries }, '', clean);
      }
    }
    notify();
  };
  restore();
  // eslint-disable-next-line no-restricted-syntax, no-restricted-globals -- per-entry provenance restoration, not page state.
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', notify);
  return () => {
    active = false;
    if (history.pushState === wrappedPush) history.pushState = push;
    if (history.replaceState === wrappedReplace) history.replaceState = replace;
    window.removeEventListener('popstate', restore);
    window.removeEventListener('hashchange', notify);
  };
}

// Update only the current entry, preserving router state and the URL.
export function updateEntryMetadata(key: 'cuberootChatReturn', value: object | undefined): void {
  try {
    const state = { ...window.history.state };
    if (value === undefined) delete state[key];
    else state[key] = value;
    window.history.replaceState(state, '');
  } catch { /* Navigation remains available when history storage is disabled. */ }
}

/** Restore a previously visited route in the current iframe entry. WKWebView
 * can delegate history traversal to the native main-frame handler. Replay the
 * browser's original state intact so the router restores its cached page. */
export function restoreFrameHistoryEntry(path: string, state: object): void {
  window.history.replaceState(state, '', path);
  window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
}
