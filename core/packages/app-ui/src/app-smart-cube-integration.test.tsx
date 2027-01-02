// @vitest-environment jsdom
import type { ExternalTimerEvent } from '@cuberoot/shared/timer/external/types';
import type { StackmatMicSource } from '@cuberoot/shared/timer/external/stackmat-state';

// Real App, timer/controller, repository and reconstruction UI. Only IndexedDB
// IO, host radio and WebGL are replaced; this is not a physical GAN acceptance.
import { activeTimerSolves, createTimerStoreData, TIMER_SCRAMBLE_SOURCE_COPY, type TimerPhase, type TimerStoreData } from '@cuberoot/shared/timer';
import { importedFeedback, localReplay } from './replay-feedback';
import { encodeReplayUrl } from '@cuberoot/shared/timer/replay-encode';
import { buildReconText } from '@cuberoot/shared/timer/reconstruct/recon-text';
import { cubeMove, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { decodeGyroTrack } from '@cuberoot/shared/smart-cube/gyro-track';
import { setHostViewportLayout, TIMER_WIDE_QUERY } from '@cuberoot/timer-ui';
import { reconstructionAnalyzer } from '@cuberoot/timer-ui/reconstruct-analysis';
import { act, useContext, useState, type ReactNode } from 'react';
import { SolverTargetContext } from '@cuberoot/timer-ui/TimerSolverPanel';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InstalledAppHost, InstalledAppSmartCube, InstalledAppSmartCubeOptions } from './platform';
import { writeRealScrambleCache } from './data/real-scramble-pool';
import { useCompetitionEntry } from './data/competition-entry';
import { readAppearancePreferences } from './appearance';
import { generateSeededTimerScramble } from '@cuberoot/shared/timer/seeded/generate';
import { timerSessionScramble, serializeTimerStoreData, parseTimerStoreJson } from '@cuberoot/shared/timer';
import { ivyScrambleToRlub } from '@cuberoot/puzzle-solvers/ivy';
import * as seedWorker from './data/sync-seed';

const memory = vi.hoisted(() => ({ data: undefined as unknown,
  fixup: vi.fn<(from: string, to: string) => Promise<string | null>>(),
}));
vi.mock('./smart-cube/fixup', async (original) => ({
  ...await original<typeof import('./smart-cube/fixup')>(),
  solveMobileSmartCubeFixup: (from: string, to: string) => memory.fixup(from, to),
}));
vi.mock('./data/timer-repository', async (original) => ({
  ...await original<typeof import('./data/timer-repository')>(),
  IndexedDbTimerStoreDriver: class {
    async read() { return structuredClone(memory.data); }
    async readRecovery() { return undefined; }
    async write(data: TimerStoreData) { memory.data = structuredClone(data); }
    async writeWithRecovery(data: TimerStoreData) { memory.data = structuredClone(data); }
  },
}));
vi.mock('@cuberoot/timer-ui/SimCubeView', () => ({
  default: ({ moves, ariaLabel }: { moves: string[]; ariaLabel: string }) => (
    <output data-webgl-mock aria-label={ariaLabel}>{moves.join(' ')}</output>
  ),
}));

// Worker execution is covered by solver tests and browser checks; this suite
// exercises App/device/history lifecycles, including a mounted desktop rail.
vi.mock('@cuberoot/timer-ui/TimerSolverBody', () => ({ default: function SolverFixture(
  { solutionsFooter, scramble }: { solutionsFooter?: ReactNode; scramble: string },
) {
  const target = useContext(SolverTargetContext);
  return <div data-solver-body-fixture={scramble} data-target={JSON.stringify(target)}>{solutionsFooter}</div>;
} }));

import { App } from './App';
import { TimerRepository } from './data/timer-repository';
import * as liveModule from '@cuberoot/timer-ui/live-share';

let options: InstalledAppSmartCubeOptions;
let setRadio: (value: InstalledAppSmartCube) => void;
let radio: InstalledAppSmartCube;
let backListener: ((source?: 'edge') => void) | null = null;
let backSurface: () => HTMLElement | null;
const backPreview = vi.fn();
const pressKey = (code: string) => act(async () => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: code, code, bubbles: true }));
});
let now = 1_000;
let phase: TimerPhase = 'idle';
const stackmatListeners = new Set<(event: ExternalTimerEvent) => void>();
let stackmatListening = false;
const stackmatSource: StackmatMicSource = {
  kind: 'stackmat-mic', deviceName: 'Stackmat', deviceId: '', state: 'IDLE', lastTimeMs: 0,
  get connected() { return stackmatListening; },
  connect: async () => { stackmatListening = true; },
  disconnect: async () => { stackmatListening = false; },
  subscribe: listener => { stackmatListeners.add(listener); return () => { stackmatListeners.delete(listener); }; },
  subscribeSnapshot: () => () => {}, listInputDevices: async () => [],
  snapshot: () => ({phase:'idle', ms:0, listening:stackmatListening, signalLevel:0, signalPresent:false, noise:0, stateByte:'', unit:0, deviceId:''}),
};
let extraRadio: { options?: InstalledAppSmartCubeOptions; state: InstalledAppSmartCube;
  update?: (cube: InstalledAppSmartCube) => void } | undefined;
const host: InstalledAppHost = {
  createStackmatSource: () => stackmatSource,
  setBackPreview: backPreview,
  addBackButtonListener: async (listener, surface) => {
    backSurface = surface;
    backListener = listener;
    return { remove: async () => { if (backListener === listener) backListener = null; } };
  },
  addNetworkListener: async () => ({ remove: async () => undefined }),
  getNetworkStatus: async () => false,
  isInstalled: () => true,
  openExternal: async () => undefined,
  print: async () => undefined,
  writeClipboardText: async () => undefined,
  useAuth: () => ({ busy: false, error: false, accountReadError: false, loading: false, session: null,
    login: async () => undefined, logout: async () => undefined,
    issueWebSessionTicket: async () => { throw new Error('offline test'); },
    installCredentialSession: async () => false,
    refreshAccountSession: async () => undefined,
    retryAccountRead: async () => undefined,
  }),
  useSmartCube: (callbacks) => {
    const [extra] = useState(() => extraRadio);
    const [state, setState] = useState<InstalledAppSmartCube>(() => ({
      connect: async () => 'GAN16ui', disconnect: async () => undefined,
      deviceName: '', facelets: '', lastMove: '', phase: 'idle',
    }));
    const [other, update] = useState(extra?.state);
    if (extra && other) {
      extra.options = callbacks;
      extra.update = update;
      extra.state = other;
      return other;
    }
    options = callbacks;
    setRadio = setState;
    radio = state;
    return state;
  },
  useTimerEffects: (nextPhase) => { phase = nextPhase; },
  version: 'test',
};

let wideViewport = false;
const mediaListeners = new Set<() => void>();
let root: Root;
let container: HTMLDivElement;
const saved = () => activeTimerSolves(memory.data as TimerStoreData, '333');
// A previous completed attempt may advance the cached WCA pool to its second slot.
const displayedScramble = () => vi.waitFor(() => {
  const displayed = container.querySelector('.scramble-moves')?.textContent?.trim() ?? '';
  expect(['R', 'F']).toContain(displayed);
  return displayed;
}, { timeout: 3_000 });
const move = (token: string, at: number) => {
  now = at;
  const facelets = cubeMove(radio.facelets, token);
  setRadio({ ...radio, facelets, lastMove: token });
  options.onMove(token, at, facelets);
};
async function chooseManualScrambles() {
  const method = container.querySelector<HTMLButtonElement>('[aria-label="Practice method"]');
  if (method) {
    await act(async () => method.click());
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
      .find(button => button.textContent === 'Training')!.click());
  } else {
    await act(async () => container.querySelector<HTMLButtonElement>('.timer-scramble-source-trigger')!.click());
  }
  const selector = method ? '.pp-cascade-options [role="menuitem"]' : '.timer-scramble-source-option';
  const manual = [...document.querySelectorAll<HTMLButtonElement>(selector)]
    .find(button => button.textContent?.includes(TIMER_SCRAMBLE_SOURCE_COPY.manualOption.en))!;
  await act(async () => manual.click());
}
const settle = async () => { await act(async () => { await new Promise((done) => setTimeout(done, 30)); }); };

// AccountHome loads lazily on the first visit, including isolated test runs.
const waitForAccountHome = () => vi.waitFor(async () => {
  await settle();
  expect(container.querySelector('.installed-account-action')).not.toBeNull();
}, { timeout: 5000 });

beforeEach(async () => {
  extraRadio = undefined;
  memory.fixup.mockReset().mockResolvedValue(null);
  stackmatListening = false;
  now = 1_000;
  backListener = null;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  // JSDOM has no constructable stylesheet adoption; preserve the real App/corner
  // lifecycle while supplying the browser API surface this device test needs.
  Object.defineProperty(document, 'adoptedStyleSheets', { configurable: true, writable: true, value: [] });
  vi.stubGlobal('CSSStyleSheet', class { replaceSync(_css: string) {} });
  wideViewport = false;
  mediaListeners.clear();
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() { return query === TIMER_WIDE_QUERY && wideViewport; },
    addEventListener: (_: string, fn: () => void) => mediaListeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => mediaListeners.delete(fn),
  }));
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  localStorage.clear();
  const data = createTimerStoreData(Date.now(), 'test-session', 'en');
  data.settings = { ...data.settings, event: '333', language: 'en', liveCubeView: '3d',
    scrambleClickAction: 'start',
    recordGyro: true, autoRecap: true, bluetoothAutoReady: 'scrambled', inspectionSec: 0,
    showCubePreview: false, wcaUseOptimal: false };
  memory.data = data;
  writeRealScrambleCache({ ...data.settings, event: '333' }, [
    { competitionId: 'Test2026', competitionName: 'Test 2026', eventId: '333', groupId: 'A',
      roundTypeId: '1', scramble: 'R', scrambleNumber: 1, isExtra: false },
    { competitionId: 'Test2026', competitionName: 'Test 2026', eventId: '333', groupId: 'A',
      roundTypeId: '1', scramble: 'F', scrambleNumber: 2, isExtra: false },
  ]);
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<App host={host} />));
  await settle();
  await act(async () => setRadio({ ...radio, phase: 'connected', deviceName: 'GAN16ui', facelets: SOLVED_3X3 }));
  await settle();
});

afterEach(async () => {
  vi.useRealTimers();
  await act(async () => root.unmount()); container.remove();
  Reflect.deleteProperty(document, 'adoptedStyleSheets');
  vi.restoreAllMocks(); vi.unstubAllGlobals();
});

describe('installed App GAN lifecycle integration', () => {
  it('keeps a foreign replay rating out of other accounts and unrelated timed solves', () => {
    const solve = { id: 'replay', event: '333' as const, scramble: 'U R', timeMs: 900, ts: Date.now(), penalty: 'ok' as const,
      moves: [{ m: "R'", ts: 100 }, { m: "U'", ts: 900 }] };
    expect(localReplay(solve, [{ ...solve, id: 'manual', moves: undefined }])).toBeUndefined();
    importedFeedback(101, 'same-group', solve, { reconOk: false });
    expect(importedFeedback(101, 'same-group', { ...solve, id: 'reopen' })).toBe(false);
    expect(importedFeedback(202, 'same-group', solve)).toBeUndefined();
    importedFeedback(101, 'same-group', solve, { reconOk: undefined });
    expect(importedFeedback(101, 'same-group', solve)).toBeUndefined();
  });

  it.each(['333', '222'] as const)('keeps imported %s replay bound to its own history and scramble', async event => {
    // JSDOM has no Worker. Compute the real notation on the test thread.
    let analysis: Promise<void> | undefined;
    vi.spyOn(reconstructionAnalyzer, 'subscribe').mockImplementation((input, publish) => {
      let active = true;
      analysis = buildReconText(input.text).then(text => {
        if (active) publish({ text, reference: null, slotReference: null, status: 'complete' });
      });
      return () => { active = false; };
    });
    await act(async () => root.unmount());
    const data = createTimerStoreData(Date.now(), 'replay', 'en');
    const solve = { id: 'original', event, scramble: 'U R', timeMs: 900, ts: Date.now(), penalty: 'ok' as const,
      moves: [{ m: "R'", ts: 100 }, { m: "U'", ts: 900 }] };
    data.database.dataBySession.replay[event] = [solve];
    memory.data = data;
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await settle();
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.settings-category-button[data-category="training"]')!.click());
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>('.timer-settings-action')]
      .find(el => el.textContent?.includes('Paste replay URL'))!.click());
    const input = document.querySelector<HTMLInputElement>('.timer-replay-import input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, encodeReplayUrl(solve, 'https://cuberoot.me/timer'));
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-replay-import button[type=submit]')!.click());
    await act(async () => vi.dynamicImportSettled());
    await vi.waitFor(async () => { await settle(); expect(document.querySelector('.reconstruct-modal')).toBeTruthy(); });
    if (event === '333') {
      // The notation and its feedback buttons are inside a second lazy boundary
      // (InstalledReconLineDiagrams) which only loads after analysis publishes.
      await act(async () => { await analysis; });
      await act(async () => vi.dynamicImportSettled());
    }
    const use = [...document.querySelectorAll<HTMLButtonElement>('.reconstruct-modal button')].find(el => el.textContent?.includes('Use this scramble'));
    if (event === '222') { expect(use).toBeUndefined(); return; }
    const feedback = await vi.waitFor(async () => {
      await settle();
      const button = document.querySelector<HTMLButtonElement>('.reconstruct-modal .rc-feedback-btn');
      expect(button).toBeTruthy();
      return button!;
    }, { timeout: 5_000 });
    await act(async () => feedback.click());
    await settle();
    expect(activeTimerSolves(memory.data as TimerStoreData, event)[0].reconOk).toBe(true);
    await act(async () => use!.click());
    expect(document.querySelector('.reconstruct-modal')).toBeNull();
    expect(container.querySelector('.scramble-moves')?.textContent).toContain('U R');
  }, 15_000);

  it('restores Ivy notation from a web backup and switches it without changing the seed sequence', async () => {
    await act(async () => root.unmount());
    const data = createTimerStoreData(Date.now(), 'ivy-session', 'en');
    data.settings = { ...data.settings, event: 'ivy', language: 'en', syncSeed: 'ivy-test', syncSeedCounter: 0 };
    data.database.sessions[0].event = 'ivy';
    data.database.sessions[0].scrambleSettings = { ...timerSessionScramble(data.settings, 'random'), ivyMode: 'rlub' };
    memory.data = parseTimerStoreJson(serializeTimerStoreData(data), data.settings);
    vi.spyOn(seedWorker, 'nextSeededScramble').mockImplementation(async request => generateSeededTimerScramble(request));
    const expected = (index: number) => generateSeededTimerScramble({
      event: 'ivy', ticket: { seed: 'ivy-test', revision: data.settings.syncSeedRevision, index },
    }).scramble;
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await settle();
    const text = () => container.querySelector('.scramble-moves')?.textContent?.trim();
    await vi.waitFor(() => expect(text()).toBe(ivyScrambleToRlub(expected(0))));
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Ivy scramble type"]')!.click());
    await act(async () => [...document.querySelectorAll<HTMLButtonElement>('button[role="option"]')]
      .find(button => button.textContent?.includes('R L D B'))!.click());
    await settle();
    await vi.waitFor(() => expect(text()).toBe(expected(1)));
    const persisted = memory.data as TimerStoreData;
    expect(persisted.settings.syncSeedCounter).toBe(2);
    expect(persisted.database.sessions[0].scrambleSettings?.ivyMode).toBe('rldb');
  });

  it('keeps the first manual scramble when an unrelated source setting refreshes', async () => {
    await act(async () => root.unmount());
    const data = createTimerStoreData(Date.now(), 'manual-refresh', 'en');
    data.settings = { ...data.settings, manualScrambles: 'R\nF\nU', wcaUseOptimal: false };
    data.database.sessions[0].scrambleSettings = timerSessionScramble(data.settings, 'manual');
    memory.data = data;
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await settle();
    await act(async () => setRadio({ ...radio, phase: 'connected', deviceName: 'GAN16ui', facelets: SOLVED_3X3 }));
    await settle();
    expect(container.querySelector('.scramble-moves')?.textContent?.trim()).toBe('R');
  });

  it('falls back to local random on an offline WCA restore without changing the stored profile', async () => {
    await act(async () => root.unmount());
    localStorage.clear();
    const data = createTimerStoreData(Date.now(), 'offline-profile', 'en');
    data.settings = { ...data.settings, event: '333', syncSeed: 'offline-profile', syncSeedCounter: 0 };
    data.database.sessions[0].scrambleSettings = timerSessionScramble(data.settings, 'wca');
    memory.data = data;
    vi.spyOn(seedWorker, 'nextSeededScramble').mockResolvedValue({ scramble: 'B R2', caseId: null });
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await vi.waitFor(() => expect(container.querySelector('.scramble-moves')?.textContent).toContain('B R2'));
    expect((memory.data as TimerStoreData).database.sessions[0].scrambleSettings?.scrambleSource).toBe('wca');
  });

  it.each(['333bld', '333ni'] as const)('starts %s manually and records through cube completion', async event => {
    await act(async () => root.unmount());
    const data = createTimerStoreData(Date.now(), 'blind-session', 'en');
    data.settings = { ...data.settings, event, language: 'en', manualScrambles: 'R',
      bluetoothAutoReady: 'scrambled', inspectionSec: 0, autoRecap: false };
    memory.data = data;
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await settle();
    await chooseManualScrambles();
    await settle();
    await act(async () => setRadio({ ...radio, phase: 'connected', deviceName: 'GAN16ui', facelets: SOLVED_3X3 }));
    await act(async () => move('R', 1_100));
    expect(phase).toBe('idle');
    const press = async (down: boolean) => act(async () => {
      if (event === '333bld') {
        document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'Space', bubbles: true }));
      } else {
        const input = new Event(down ? 'pointerdown' : 'pointerup', { bubbles: true, cancelable: true });
        Object.assign(input, { pointerType: 'touch', pointerId: 1, button: 0, clientX: 100, clientY: 100 });
        container.querySelector('.timer-display-value')!.dispatchEvent(input);
      }
    });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await press(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(650); });
    expect(phase).toBe('ready');
    now = 2_000;
    await press(false);
    vi.useRealTimers();
    expect(phase).toBe('running');
    await act(async () => move("R'", 2_750));
    await act(async () => options.onSolved?.(2_750));
    await settle();
    expect(phase).toBe('stopped');
    expect(activeTimerSolves(memory.data as TimerStoreData, event)).toMatchObject([
      { timeMs: 750, moves: [{ m: "R'", ts: 750 }] },
    ]);
  });

  it('warns only about live face turns during manual smart cube inspection', async () => {
    await act(async () => root.unmount());
    const data = createTimerStoreData(Date.now(), 'inspection', 'en');
    data.settings = { ...data.settings, event: '333ni', manualScrambles: 'R', inspectionSec: 15,
      bluetoothAutoReady: 'scrambled' };
    data.database.sessions[0].scrambleSettings = timerSessionScramble(data.settings, 'manual');
    memory.data = data;
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await settle();
    await act(async () => setRadio({ ...radio, phase: 'connected', deviceName: 'GAN16ui', facelets: SOLVED_3X3 }));
    await act(async () => move('R', 1100));
    await pressKey('Space');
    expect(phase).toBe('inspecting');
    await act(async () => options.onMove('x', 1150, radio.facelets));
    await act(async () => options.onMove('U', 1160, radio.facelets, { delayed: true }));
    expect(container.querySelector('.inspection-illegal-warn')).toBeNull();
    await act(async () => move('U', 1200));
    expect(container.querySelector('.inspection-illegal-warn')?.textContent).toContain('WCA 4d');
  });

  it('retains in-app fullscreen after OS denial and exposes an iOS edge return to the timer', async () => {
    const request = vi.fn().mockRejectedValue(new DOMException('Denied'));
    Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: request });
    try {
      await pressKey('KeyF');
      expect(request).toHaveBeenCalledOnce();
      expect(backPreview).toHaveBeenLastCalledWith(expect.objectContaining({ page: 'timer/fullscreen', parent: 'timer' }));
      expect(backSurface()).toBe(container.querySelector('.view-container'));
      expect(backSurface()).not.toBeNull();
      await act(async () => backListener?.('edge'));
      expect(backPreview).toHaveBeenLastCalledWith(expect.objectContaining({ page: 'timer', parent: null }));
      expect(backSurface()).toBeNull();
    } finally {
      Reflect.deleteProperty(document.documentElement, 'requestFullscreen');
    }
  });

  it.each([
    ['content picker', '.timer-practice-control--content button'],
    ['quick practice', '.timer-quick-trigger'],
  ])('keeps floating navigation and its clearance while %s is open', async (_, selector) => {
    vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
    await act(async () => root.render(<App host={{ ...host, floatingNavigation: 'draggable' }} />));
    const shell = container.querySelector('.app-shell[data-floating-navigation]')!;
    const trigger = shell.querySelector<HTMLButtonElement>(selector)!;
    expect(shell.hasAttribute('data-navigation-covered')).toBe(false);
    await act(async () => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(shell.hasAttribute('data-navigation-layout')).toBe(true);
    expect(shell.hasAttribute('data-navigation-covered')).toBe(false);
    await act(async () => backListener?.());
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(shell.hasAttribute('data-navigation-covered')).toBe(false);
  });

  it('keeps the timer and native navigation layout through camera cancellation and video review', async () => {
    const renders = vi.fn<NonNullable<InstalledAppHost['primaryNavigation']>['render']>(async () => true);
    const nativeHost: InstalledAppHost = {
      ...host,
      primaryNavigation: { render: renders, addSelectListener: async () => ({ remove: async () => {} }) },
    };
    const pendingPicks: ((movie?: Awaited<ReturnType<NonNullable<InstalledAppHost['videoReviewProcessing']>['pick']>>) => void)[] = [];
    nativeHost.videoReviewProcessing = {
      pick: () => new Promise(resolve => pendingPicks.push(resolve)),
      thumbnails: async () => [],
      reconstruct: async () => { throw new Error('No reconstruction expected'); },
      release: async () => {},
    };
    const measure = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.matches('.primary-nav')) return new DOMRect(107, 700, 176, 56);
      if (this.matches('.tools-search-toggle')) return new DOMRect(291, 700, 56, 56);
      if (this.matches('.app-shell')) return new DOMRect(0, 0, 390, 768);
      return measure.call(this);
    });
    await act(async () => root.render(<App host={nativeHost} />));
    const shell = container.querySelector('.app-shell')!;
    const nav = shell.querySelector('nav.primary-nav')!;
    const timer = shell.querySelector('.timing-surface')!;
    const camera = shell.querySelector<HTMLButtonElement>('button[aria-label="Video review"]')!;
    const frame = renders.mock.lastCall?.[0]?.frame;
    expect(frame).toBeDefined();
    renders.mockClear();

    const expectLayout = (presentation: 'inactive' | 'covered' | undefined) => {
      expect(shell.hasAttribute('data-navigation-layout')).toBe(true);
      expect(shell.hasAttribute('data-navigation-covered')).toBe(presentation === 'covered');
      expect(shell.querySelector('nav.primary-nav')).toBe(nav);
      expect(shell.querySelector('.timing-surface')).toBe(timer);
      expect(renders.mock.lastCall?.[0]).toMatchObject({ frame, presentation });
    };

    await act(async () => camera.click());
    await vi.waitFor(() => expect(pendingPicks.length).toBeGreaterThanOrEqual(1));
    await settle();
    expectLayout('inactive');
    await act(async () => pendingPicks[0]());
    expectLayout(undefined);

    await act(async () => camera.click());
    await vi.waitFor(() => expect(pendingPicks.length).toBeGreaterThanOrEqual(2));
    await settle();
    expectLayout('inactive');
    await act(async () => pendingPicks[1]({ id: 'clip', url: 'capacitor://localhost/clip.mov', duration: 4, fps: 30, width: 640, height: 360 }));
    expect(document.querySelector('.installed-video-review')).not.toBeNull();
    expectLayout('covered');
    await act(async () => backListener?.());
    expectLayout(undefined);
    expect(renders.mock.calls.some(([state]) => state === null)).toBe(false);
  });

  const stopTimedSolve = async () => {
    await act(async () => setRadio({ ...radio, phase: 'idle', deviceName: '', facelets: '' }));
    await settle();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await pressKey('Space');
    await act(async () => { await vi.advanceTimersByTimeAsync(650); });
    await act(async () => { document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true })); });
    vi.useRealTimers();
    now += 1234;
    await pressKey('Space');
    await settle();
    expect(phase).toBe('stopped');
  };
  const clickText = (text: string) => act(async () => {
    const button = [...document.querySelectorAll('button')].find(b => b.textContent === text);
    expect(button, text).toBeDefined();
    button!.click();
  });
  const clickControl = (selector: string) => act(async () => {
    const button = document.querySelector<HTMLButtonElement>(selector);
    expect(button, selector).not.toBeNull();
    button!.click();
  });

  it('keeps the timed readout through manual edits and restores a deleted non-tail time', async () => {
    const live = vi.spyOn(liveModule, 'useTimerLiveShare');
    const snapshot = () => live.mock.lastCall![1].snapshot();
    await stopTimedSolve();
    const timed = saved()[0];
    await clickControl('[aria-label="Settings"]');
    await clickControl('.settings-category-button[data-category="data"]');
    await clickText('Manual entry');
    const field = document.querySelector<HTMLInputElement>('.timer-manual-entry__input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, '1.234');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await clickControl('.timer-manual-entry__action--primary');
    await settle();
    expect(saved()).toHaveLength(2);
    await pressKey('Digit2');
    await settle();
    expect(saved()[1].penalty).toBe('+2');
    expect(snapshot().state).toMatchObject({ phase: 'stopped', elapsedMs: 1234, lastPenalty: 'ok' });
    expect(container.querySelector('.timer-display-value')?.textContent).toContain('1.23');
    await pressKey('KeyZ');
    await settle();
    expect(saved()).toEqual([timed]);
    expect(phase).toBe('stopped');
    await clickText('Undo');
    await settle();
    await clickControl('.shell-stat-rail');
    await vi.waitFor(async () => {
      await settle();
      expect(container.querySelectorAll('.timer-history-row')).toHaveLength(2);
    }, { timeout: 5000 });
    const quickAction = async (action: string) => {
      const row = [...container.querySelectorAll('.timer-history-row')].find(r => r.querySelector('.idx')?.textContent === '1')!;
      await act(async () => { row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })); });
      await clickControl('[data-history-action-id="history.quick.' + action + '"]');
      await settle();
    };
    await quickAction('penalty-dnf');
    expect(snapshot().state.lastPenalty).toBe('DNF');
    await quickAction('delete');
    expect(saved()).toHaveLength(1);
    expect(phase).toBe('idle');
    await clickText('Undo');
    await settle();
    expect(saved()[0].id).toBe(timed.id);
    expect(snapshot().state).toMatchObject({ phase: 'stopped', elapsedMs: 1234, lastPenalty: 'DNF' });
  }, 15000);

  it('leaves a cleared readout idle when undoing a history deletion', async () => {
    await stopTimedSolve();
    await pressKey('Escape');
    expect(phase).toBe('idle');
    await pressKey('KeyZ');
    await settle();
    expect(saved()).toHaveLength(0);
    await clickText('Undo');
    await settle();
    expect(saved()).toHaveLength(1);
    expect(phase).toBe('idle');
    expect(container.querySelector('.timer-display-value')?.textContent).toMatch(/^0\.0+$/);
  });

  it('clears deleted and cleared times and restores the penalty with Undo', async () => {
    await stopTimedSolve();
    await pressKey('Digit2');
    await settle();
    const digits = () => container.querySelector('.timer-display-value')?.textContent;
    const penalized = digits();
    expect(penalized).toContain('3.23');
    await pressKey('KeyZ');
    await settle();
    expect(saved()).toHaveLength(0);
    expect(digits()).toMatch(/^0\.0+$/);
    await clickText('Undo');
    await settle();
    expect(saved()).toHaveLength(1);
    expect(digits()).toBe(penalized);
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.settings-category-button[data-category="data"]')!.click());
    await clickText('Clear current data');
    await clickText('Clear');
    await settle();
    expect(saved()).toHaveLength(0);
    expect(digits()).toMatch(/^0\.0+$/);
  });

  it.each(['metaKey', 'ctrlKey', 'altKey'])('cancels a solo hold if Space is released with %s', async modifier => {
    await act(async () => setRadio({ ...radio, phase: 'idle', deviceName: '', facelets: '' }));
    await settle();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      await pressKey('Space');
      await act(async () => { await vi.advanceTimersByTimeAsync(650); });
      expect(phase).toBe('ready');
      const release = new KeyboardEvent('keyup', { code: 'Space', [modifier]: true, bubbles: true, cancelable: true });
      await act(async () => { document.body.dispatchEvent(release); });
      expect(release.defaultPrevented).toBe(false);
      expect(phase).toBe('idle');
      expect(saved()).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(['blur', 'hidden'])('releases a solo hold on %s without interrupting a run', async reason => {
    await act(async () => setRadio({ ...radio, phase: 'idle', deviceName: '', facelets: '' }));
    await settle();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const loseFocus = () => act(async () => {
      if (reason === 'blur') window.dispatchEvent(new Event('blur'));
      else {
        hidden.mockReturnValue(true);
        document.dispatchEvent(new Event('visibilitychange'));
        hidden.mockReturnValue(false);
      }
    });
    const release = () => act(async () => { document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true })); });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      for (const delay of [0, 650]) {
        await pressKey('Space');
        await act(async () => { await vi.advanceTimersByTimeAsync(delay); });
        expect(phase).toBe(delay ? 'ready' : 'holding');
        await loseFocus();
        await act(async () => { await vi.advanceTimersByTimeAsync(650); });
        await release();
        expect(phase).toBe('idle');
      }
      await pressKey('Space');
      await act(async () => { await vi.advanceTimersByTimeAsync(650); });
      await release();
      await loseFocus();
      expect(phase).toBe('running');
      expect(saved()).toHaveLength(0);
    } finally {
      hidden.mockRestore();
      vi.useRealTimers();
    }
  });

  it('resets a keyboard-only run on Escape without creating a solve', async () => {
    await act(async () => setRadio({ ...radio, phase: 'idle', deviceName: '', facelets: '' }));
    await settle();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await pressKey('Space');
    await act(async () => { await vi.advanceTimersByTimeAsync(650); });
    await act(async () => { document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true })); });
    vi.useRealTimers();
    expect(phase).toBe('running');
    await pressKey('Escape');
    expect(phase).toBe('idle');
    expect(saved()).toHaveLength(0);
  });

  it('refreshes the completed cube attempt in live snapshots after a penalty edit', async () => {
    const live = vi.spyOn(liveModule, 'useTimerLiveShare');
    const snapshot = () => live.mock.lastCall![1].snapshot();
    const scramble = await displayedScramble();
    await act(async () => move(scramble, 1_000));
    await act(async () => move('U', 2_000));
    now = 3_000;
    await pressKey('Escape');
    await settle();
    expect(snapshot().attempt?.solve).toMatchObject({ id: saved()[0].id, penalty: 'DNF' });
    await act(async () => backListener?.());
    await settle();
    await pressKey('Digit2');
    await settle();
    expect(snapshot().attempt?.solve).toMatchObject({ id: saved()[0].id, penalty: '+2' });
    expect(snapshot().state.lastPenalty).toBe('+2');
  });

  it('shows live move metrics from the first timed turn until stop', async () => {
    const readout = () => Array.from(container.querySelectorAll('.timer-live-move-metrics > span'), el => el.textContent);
    const scramble = await displayedScramble();
    await act(async () => move(scramble, 1_000));
    expect(readout()).toEqual([]);
    await act(async () => move('U', 2_000));
    expect(readout()).toEqual(['1 move', '0.00 TPS']);
    await act(async () => move('R', 2_100));
    expect(readout()).toEqual(['2 moves', '10.00 TPS']);
    await pressKey('Escape');
    expect(readout()).toEqual([]);
  });

  it('finishes the smart cube recording exactly once on Escape', async () => {
    const scramble = await displayedScramble();
    await act(async () => move(scramble, 1_000));
    await act(async () => move('U', 2_000));
    expect(phase).toBe('running');
    now = 3_000;
    await pressKey('Escape');
    await settle();
    expect(phase).toBe('stopped');
    expect(saved()[0]).toMatchObject({ penalty: 'DNF', timeMs: 1000, moves: [{ m: 'U', ts: 0 }] });
    await act(async () => options.onSolved?.(3_100));
    expect(saved()).toHaveLength(1);
  });

  it.each([false, true])('stops from the visible button and saves one DNF (disconnected: %s)', async (disconnected) => {
    const stopButton = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.getAttribute('aria-label') === 'Stop (DNF)');
    const scramble = await displayedScramble();
    expect(stopButton()).toBeUndefined();
    await act(async () => move(scramble, 1_000));
    await act(async () => move('U', 2_000));
    expect(phase).toBe('running');
    if (disconnected) await act(async () => setRadio({ ...radio, phase: 'idle', deviceName: '', facelets: '' }));
    const button = stopButton()!;
    expect(button).toBeDefined();
    expect(button.textContent).toBe('');
    expect(button.querySelector('svg')).not.toBeNull();
    expect(button.hasAttribute('data-no-timer')).toBe(true);
    expect(button.closest('.surface-chrome')).toBeNull();
    now = 3_000;
    await act(async () => button.click());
    await settle();
    expect(phase).toBe('stopped');
    expect(stopButton()).toBeUndefined();
    expect(saved()).toHaveLength(1);
    expect(saved()[0]).toMatchObject({ penalty: 'DNF', timeMs: 1000 });
    await act(async () => { button.click(); options.onSolved?.(3_100); });
    await settle();
    expect(saved()).toHaveLength(1);
  });

  it('opens the matching solver when a scramble statistics number is tapped', async () => {
    const steps = [6, 6, 4, 6, 6, 6];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => url.includes('/comp_steps/')
      ? new Response(JSON.stringify({ R: steps, F: steps }))
      : new Response('{}', { status: 404 })));
    await act(async () => root.render(<App host={{ ...host, getNetworkStatus: async () => true }} />));
    const scramble = container.querySelector('.scramble-moves')!.textContent!.trim();
    await act(async () => container.querySelector<HTMLButtonElement>('.solver-light-trigger')!.click());
    const link = await vi.waitFor(() => {
      const anchor = document.querySelector<HTMLAnchorElement>('.scramble-statistics-matrix tbody td a');
      expect(anchor?.textContent).toBe('4');
      return anchor!;
    });
    await act(async () => link.click());
    expect(Object.fromEntries(new URL(link.href).searchParams)).toMatchObject({
      hints: 'true', compId: 'Test2026', scramble, stage: 'cross', subset: 'BGORWY', bottom: 'R',
    });
    await vi.waitFor(() => expect(document.querySelector('.solver-sheet [data-solver-body-fixture]')?.getAttribute('data-solver-body-fixture')).toBe(scramble));
    const target = document.querySelector('.solver-sheet [data-target]')!.getAttribute('data-target')!;
    expect(JSON.parse(target)).toMatchObject({ stage: 'cross', subset: 'BGORWY', bottom: 'R' });
    expect(container.querySelector('iframe[src*="/timer?"]')).toBeNull();
    await act(async () => document.querySelector<HTMLButtonElement>('.solver-sheet-close')!.click());
    expect(document.querySelector('.solver-sheet')).toBeNull();
    expect(container.querySelector('.scramble-moves')?.textContent?.trim()).toBe(scramble);
  });

  it.each([
    ['2', '333', 'OLL'], ['net', '333', 'PLL'], ['2', '333', 'LSLL'],
    ['net', '333', 'ZBLL'], ['2', '333', 'CMLL'], ['2', '222', 'EG1'], ['2', '222', 'CLL'],
  ])('opens the installed workspace from %s-player %s battle content %s', async (players, puzzle, name) => {
    localStorage.setItem('battle_puzzle', puzzle);
    const openExternal = vi.fn(async () => {});
    const onlineHost: InstalledAppHost = { ...host, openExternal, getNetworkStatus: async () => true,
      netBattle: {
        client: {} as NonNullable<InstalledAppHost['netBattle']>['client'],
        sessions: { load: async () => null, save: async () => {}, clear: async () => {} },
      },
    };
    await act(async () => root.render(<App host={onlineHost} />));
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Assistant"]')!.click());
    const source = container.querySelector<HTMLIFrameElement>('.web-surface[aria-label="Assistant"]:not([hidden]) iframe')!.contentWindow;
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://cuberoot.me', source,
        data: { type: 'cuberoot:mobile:practice', href: 'https://cuberoot.me/timer?players=' + players } }));
    });
    await act(async () => vi.dynamicImportSettled());
    await settle();
    const picker = container.querySelector<HTMLButtonElement>('.timer-practice-control--content button')!;
    await act(async () => picker.click());
    const items = () => [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
    const pick = async (label: string) => {
      const item = items().find(node => node.textContent?.trim() === label);
      expect(item, items().map(node => node.textContent).join(',')).toBeDefined();
      await act(async () => item!.click());
    };
    await pick(puzzle === '222' ? 'EG' : name === 'CMLL' ? 'Roux' : ['LSLL', 'ZBLL'].includes(name) ? 'ZB' : 'CFOP');
    await pick(name);
    await act(async () => vi.dynamicImportSettled());
    await settle();
    const workspace = container.querySelector('.installed-practice:not([hidden])');
    expect(workspace?.querySelector('.timer-practice-control--content button')?.textContent).toContain(name);
    if (name === 'OLL') {
      await act(async () => workspace!.querySelector<HTMLButtonElement>('[aria-label="Back"]')!.click());
      await settle();
      expect(container.querySelector('.installed-practice')).toBeNull();
      expect(container.querySelector('.scramble-moves')?.textContent?.trim()).toMatch(/^[RF]/);
    }
    expect(openExternal).not.toHaveBeenCalled();
    expect((memory.data as TimerStoreData).settings.event).toBe('333');
  });

  it.each(['players=2', 'players=3', 'players=4', 'players=net', 'hints=true&scramble=R+U&stage=cross',
    'event=333&coachSession=example&source=random'])('handles an embedded timer destination in the App (%s)', async query => {
    const openExternal = vi.fn(async () => {});
    await act(async () => root.render(<App host={{ ...host, openExternal, getNetworkStatus: async () => true }} />));
    const tab = query.startsWith('hints') ? 'Competitions' : 'Assistant';
    await act(async () => container.querySelector<HTMLButtonElement>(`.primary-nav button[aria-label="${tab}"]`)!.click());
    const source = container.querySelector<HTMLIFrameElement>(`.web-surface[aria-label="${tab}"]:not([hidden]) iframe`)!.contentWindow;
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://cuberoot.me', source,
        data: { type: 'cuberoot:mobile:practice', href: 'https://cuberoot.me/zh/timer?' + query } }));
    });
    await act(async () => vi.dynamicImportSettled());
    expect(openExternal).not.toHaveBeenCalled();
    if (query.includes('coachSession')) {
      const frame = container.querySelector<HTMLIFrameElement>('.web-surface:not([hidden]) iframe')!;
      expect(frame.src).toContain(query);
      const consumed = new URL(frame.src);
      consumed.searchParams.delete('coachSession');
      await act(async () => {
        window.dispatchEvent(new MessageEvent('message', {
          origin: consumed.origin, source: frame.contentWindow,
          data: { type: 'cuberoot:mobile:navigation', surface: 'tools', href: consumed.href, depth: 0 },
        }));
      });
      expect(container.querySelector('.web-surface:not([hidden]) iframe')).toBe(frame);
      expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Timer');
      return;
    }
    expect(container.querySelector('iframe[src*="/timer?"]')).toBeNull();
    if (query === 'players=net') expect(container.querySelector('.battle-mode--net')).not.toBeNull();
    else if (query.startsWith('players')) expect(container.querySelectorAll('.battle-mode--local .battle-readout-label')).toHaveLength(Number(query.at(-1)));
    else expect(document.querySelector('.solver-sheet [data-solver-body-fixture]')?.getAttribute('data-solver-body-fixture')).toBe('R U');
  });

  it('opens the room lobby from the native Players menu on iOS without a region check', async () => {
    const labels: string[] = [];
    const onlineHost: InstalledAppHost = {
      ...host, nativePlatform: 'ios', appleMembership: vi.fn(), getNetworkStatus: async () => true,
      nativeTimerEventMenu: async (_, { groups }) => {
        const items = groups.flatMap(group => group.items);
        labels.push(...items.map(item => item.label));
        return items.find(item => item.label === 'Online')?.id;
      },
      netBattle: {
        client: {} as NonNullable<InstalledAppHost['netBattle']>['client'],
        sessions: { load: async () => null, save: async () => {}, clear: async () => {} },
      },
    };
    await act(async () => root.render(<App host={onlineHost} />));
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    expect(document.querySelector('.settings-modal .timer-live-share')).not.toBeNull();
    await act(async () => document.querySelector<HTMLButtonElement>('.settings-modal .shell-players-select .timer-native-menu-trigger')!.click());
    expect(labels).toEqual(['1P', '2P', '3P', '4P', 'Online']);
    expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).includes('/api/installed-forum'))).toBe(false);
    await act(async () => vi.dynamicImportSettled());
    expect(container.querySelector('.timer-room-lobby-create')?.textContent).toContain('Create room');
    expect(container.querySelector('.timer-room-lobby-join')).not.toBeNull();
  });

  it('routes a Tools invitation through the installed lobby', async () => {
    const joinNetRoom = vi.fn(async () => { throw new Error('room not found'); });
    const onlineHost: InstalledAppHost = { ...host, getNetworkStatus: async () => true,
      netBattle: {
        client: { joinNetRoom } as unknown as NonNullable<InstalledAppHost['netBattle']>['client'],
        sessions: { load: async () => null, save: async () => {}, clear: async () => {} },
      },
    };
    await act(async () => root.render(<App host={onlineHost} />));
    const tools = await vi.waitFor(() => {
      const button = container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Tools"]');
      expect(button?.disabled).toBe(false);
      return button!;
    });
    await act(async () => tools.click());
    const source = await vi.waitFor(() => {
      const frame = container.querySelector<HTMLIFrameElement>('.web-surface[aria-label="Tools"]:not([hidden]) iframe');
      expect(frame?.contentWindow).toBeTruthy();
      return frame!.contentWindow!;
    });
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'https://cuberoot.me', source,
        data: { type: 'cuberoot:mobile:practice', href: 'https://cuberoot.me/zh/timer?players=net&room=0123' },
      }));
    });
    await act(async () => vi.dynamicImportSettled());
    await vi.waitFor(() => expect(joinNetRoom).toHaveBeenCalledExactlyOnceWith('0123', expect.any(Object)));
    expect(container.querySelector('.timer-room-lobby h2')?.textContent).toContain('0123');
  });

  it('defers the remote tools frame until opened on privacy-sensitive hosts', async () => {
    const onlineHost = { ...host, getNetworkStatus: async () => true, deferToolsUntilOpened: true };
    await act(async () => root.render(<App host={onlineHost} />));
    await act(async () => { await new Promise(done => setTimeout(done, 300)); });
    expect(container.querySelector('iframe')).toBeNull();
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Tools"]')!.click());
    expect(container.querySelector<HTMLIFrameElement>('iframe')?.src).toBe('https://cuberoot.me/en');
  });

  it('preloads tools behind the timer, reuses its frame, and rejects foreign or hidden navigation', async () => {
    expect(container.querySelector('iframe')).toBeNull();
    const onlineHost = { ...host, getNetworkStatus: async () => true };
    await act(async () => root.render(<App host={onlineHost} />));
    await act(async () => { await new Promise((done) => setTimeout(done, 300)); });
    const frame = container.querySelector<HTMLIFrameElement>('iframe')!;
    expect(frame.src).toBe('https://cuberoot.me/en');
    expect(frame.closest('section')?.hidden).toBe(true);
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Timer');
    const tabs = [...container.querySelectorAll<HTMLButtonElement>('.primary-nav button[data-destination]')];
    expect(tabs.map(tab => [tab.dataset.destination, tab.getAttribute('aria-label'), tab.textContent])).toEqual([
      ['timer', 'Timer', ''], ['tools', 'Tools', ''], ['chat', 'Assistant', ''], ['competition', 'Competitions', ''], ['account', 'Me', ''],
    ]);
    const select = async (name: string) => {
      const button = [...container.querySelectorAll<HTMLButtonElement>('.primary-nav button')]
        .find(item => item.getAttribute('aria-label') === name)!;
      await act(async () => button.click());
    };
    await select('Tools');
    expect(container.querySelector('iframe')).toBe(frame);
    const loading = container.querySelector('.web-surface [role="status"]')!;
    expect(loading.querySelector('.installed-page-skeleton')).not.toBeNull();
    expect(loading.querySelector('p')).toBeNull();
    const navigate = async (target: HTMLIFrameElement, depth: number, href = target.src) => act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'https://cuberoot.me', source: target.contentWindow,
        data: { type: 'cuberoot:mobile:navigation', surface: 'tools', href, depth },
      }));
    });
    await navigate(frame, 0);
    expect(container.querySelector('.web-surface-state')).toBeNull();
    const message = { type: 'cuberoot:mobile:select-tab', surface: 'tools', tab: 'timer' };
    const send = async (origin: string, source: MessageEventSource | null) => {
      await act(async () => window.dispatchEvent(new MessageEvent('message', { origin, source, data: message })));
    };
    await send('https://foreign.example', frame.contentWindow);
    expect(frame.closest<HTMLElement>('.web-surface')?.hidden).toBe(false);
    await send('https://cuberoot.me', window);
    expect(frame.closest<HTMLElement>('.web-surface')?.hidden).toBe(false);
    await send('https://cuberoot.me', frame.contentWindow);
    expect(frame.closest<HTMLElement>('.web-surface')?.hidden).toBe(true);
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Timer');
    // The competition preload may already have completed on a slow test host.
    expect(container.querySelector('.web-surface[aria-label="Tools"] iframe')).toBe(frame);
    // Both public pages use the Tools protocol. Back must follow the active
    // document's history without disturbing the other tab or remounting it.
    await select('Tools');
    await act(async () => window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://cuberoot.me', source: frame.contentWindow, data: { ...message, tab: 'competition' },
    })));
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Competitions');
    const competition = container.querySelector<HTMLIFrameElement>('.web-surface[aria-label="Competitions"] iframe')!;
    expect(competition.src).toBe('https://cuberoot.me/en/wca/comp');
    expect(container.querySelectorAll('iframe')).toHaveLength(2);
    await navigate(competition, 1, competition.src + '/Test2026');
    await send('https://cuberoot.me', frame.contentWindow);
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Competitions');
    await select('Tools');
    expect(container.querySelector('.web-surface:not([hidden]) iframe')).toBe(frame);
    await act(async () => backListener?.());
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Timer');
    await select('Competitions');
    expect(container.querySelector('.web-surface:not([hidden]) iframe')).toBe(competition);
    const sendToTools = vi.spyOn(frame.contentWindow!, 'postMessage');
    const sendToCompetition = vi.spyOn(competition.contentWindow!, 'postMessage');
    await act(async () => backListener?.());
    const back = { type: 'cuberoot:mobile:back', surface: 'tools' };
    expect(sendToCompetition).toHaveBeenCalledWith(back, 'https://cuberoot.me');
    expect(sendToTools).not.toHaveBeenCalledWith(back, 'https://cuberoot.me');
    await navigate(competition, 0);
    await act(async () => backListener?.());
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Timer');
    await select('Me');
    await send('https://cuberoot.me', frame.contentWindow);
    await send('https://cuberoot.me', competition.contentWindow);
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Me');
  });

  it('keeps the assistant in primary navigation without duplicating it in Me', async () => {
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Me"]')!.click());
    await act(async () => vi.dynamicImportSettled());
    const actions = container.querySelector('.installed-account-actions');
    expect(actions).not.toBeNull();
    expect(actions!.textContent).not.toContain('Chat assistant');
    expect(container.querySelector('.primary-nav button[aria-label="Assistant"]')).not.toBeNull();
  });

  it('applies Account settings through the bundled appearance screen', async () => {
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Me"]')!.click());
    await act(async () => vi.dynamicImportSettled());
    const settings = container.querySelector<HTMLButtonElement>('.installed-account-header button[aria-label="Settings"]')!;
    await act(async () => settings.click());
    expect(container.querySelector('.app-shell--appearance')).not.toBeNull();
    expect(container.querySelector('iframe')).toBeNull();

    const chinese = [...container.querySelectorAll<HTMLButtonElement>('[aria-label="Language"] button')]
      .find(option => option.textContent?.trim() === '中')!;
    await act(async () => chinese.click());
    expect(readAppearancePreferences().locale).toBe('zh');
    expect(localStorage.getItem('trainer-lang')).toBe('zh');
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="返回"]')!.click());
    expect(container.querySelector('.installed-account h1')?.textContent).toBe('我的');
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('keeps the bundled account form visible when native sign-in fails', async () => {
    let authError = false;
    const accountHost: InstalledAppHost = { ...host,
      getNetworkStatus: async () => true,
      useAuth: () => ({ ...host.useAuth('en'), error: authError }),
    };
    await act(async () => root.render(<App host={accountHost} />));
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Me"]')!.click());
    const signInCta = container.querySelector<HTMLButtonElement>('.installed-account-signin-cta')!;
    expect(signInCta).not.toBeNull();
    await act(async () => signInCta.click());
    const form = container.querySelector('.installed-account-signin')!;
    expect(form).not.toBeNull();
    expect(form.querySelector('input')).not.toBeNull();

    authError = true;
    await act(async () => root.render(<App host={accountHost} />));

    expect(container.querySelector('.installed-account-signin')).toBe(form);
    expect(container.querySelector('.web-surface--account iframe')).toBeNull();
    expect(container.textContent).toContain('Account sign-in is temporarily unavailable. Try again.');
  });

  it('joins the pending competitions preload when opening the tab and cancels on account change', async () => {
    const signals: AbortSignal[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, options: RequestInit) => {
      if (!url.includes('/person-page?')) return new Response('[]');
      const signal = options.signal!;
      signals.push(signal);
      return new Promise<Response>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    }));
    function Entry({ active, owner }: { active: boolean; owner: string }) {
      return useCompetitionEntry(active, true, owner, '2019TEST01', 0, true) ?? null;
    }
    await act(async () => root.render(<Entry active={false} owner="one" />));
    await act(async () => root.render(<Entry active owner="one" />));
    expect(signals).toHaveLength(1);
    expect(signals[0].aborted).toBe(false);
    await act(async () => root.render(<Entry active owner="two" />));
    expect(signals).toHaveLength(2);
    expect(signals[0].aborted).toBe(true);
  });

  it('bounds public frame session recovery even when each successful exchange is followed by a new request', async () => {
    const issueWebSessionTicket = vi.fn(async () => ({ ticket: 'a'.repeat(43), expiresIn: 90 }));
    let network!: (online: boolean) => void;
    const online: InstalledAppHost = { ...host, getNetworkStatus: async () => true,
      addNetworkListener: async listener => { network = listener; return { remove: async () => undefined }; },
      useAuth: () => ({ ...host.useAuth('en'), issueWebSessionTicket,
        session: { token: 'test-session', user: {
          uid: 7, wcaId: null, name: 'Test', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false,
        } } }),
    };
    await act(async () => root.render(<App host={online} />));
    const select = (tab: 'competition' | 'tools' | 'timer') => act(async () => {
      container.querySelector<HTMLButtonElement>(`.primary-nav [data-destination="${tab}"]`)!.click();
    });
    await select('tools');
    const tools = container.querySelector<HTMLIFrameElement>('.web-surface[aria-label="Tools"] iframe')!;
    const toolHref = 'https://cuberoot.me/en/wiki?q=cube';
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://cuberoot.me', source: tools.contentWindow,
        data: { type: 'cuberoot:mobile:navigation', surface: 'tools', href: toolHref, depth: 1 } }));
    });
    await select('competition');
    const section = container.querySelector<HTMLElement>('.web-surface[aria-label="Competitions"]')!;
    const frame = section.querySelector('iframe')!;
    const send = (data: object) => act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://cuberoot.me', source: frame.contentWindow, data }));
    });
    const request = (requestId: string, uid = 7) => send({
      type: 'cuberoot:mobile:navigation', surface: 'tools', href: frame.src, depth: 0, sessionRequest: { uid, requestId },
    });
    await request('different-user', 8);
    expect(issueWebSessionTicket).not.toHaveBeenCalled();
    for (const requestId of ['first-request', 'recovery-request']) {
      await request(requestId);
      await request(requestId);
      await send({ type: 'cuberoot:mobile:web-session-result', surface: 'tools', requestId, ok: true });
      expect(section.querySelector('.web-surface-state')).toBeNull();
      expect(tools.isConnected).toBe(true);
    }
    await request('third-request');
    await request('fourth-request');
    expect(issueWebSessionTicket).toHaveBeenCalledTimes(2);
    expect(section.querySelector('[role="alert"]')).not.toBeNull();
    await act(async () => section.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
    const replacement = section.querySelector('iframe')!;
    expect(replacement).not.toBe(frame);
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://cuberoot.me', source: replacement.contentWindow,
        data: { type: 'cuberoot:mobile:navigation', surface: 'tools', href: replacement.src, depth: 0,
          sessionRequest: { uid: 7, requestId: 'manual-retry' } } }));
    });
    expect(issueWebSessionTicket).toHaveBeenCalledTimes(3);
    await select('timer');
    expect(replacement.isConnected).toBe(true);
    await select('tools');
    expect(replacement.isConnected).toBe(true);
    expect(container.querySelector('.web-surface[aria-label="Tools"] iframe')).toBe(tools);
    const post = vi.spyOn(tools.contentWindow!, 'postMessage');
    const issue = () => new Promise<{ ticket: string; expiresIn: number }>(resolve => pending.push(resolve));
    const pending: ((value: { ticket: string; expiresIn: number }) => void)[] = [];
    issueWebSessionTicket.mockImplementation(issue);
    const ask = (requestId: string) => act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://cuberoot.me', source: tools.contentWindow,
        data: { type: 'cuberoot:mobile:navigation', surface: 'tools', href: toolHref, depth: 1, sessionRequest: { uid: 7, requestId } } }));
    });
    for (let attempt = 0; attempt < 3; attempt++) {
      await select('competition');
      await select('tools');
      await ask('new-visit-' + attempt);
    }
    expect(pending).toHaveLength(3);
    await act(async () => { pending.forEach(resolve => resolve({ ticket: 'b'.repeat(43), expiresIn: 90 })); });
    expect(post.mock.calls.filter(([data]) => data.ticket).map(([data]) => data.requestId)).toEqual(['new-visit-2']);
    post.mockClear();
    await ask('reconnect');
    expect(pending).toHaveLength(4);
    await act(async () => network(false));
    await ask('offline');
    expect(pending).toHaveLength(4);
    await act(async () => network(true));
    await ask('reconnect');
    await ask('reconnect');
    expect(pending).toHaveLength(5);
    await act(async () => pending[3]({ ticket: 'c'.repeat(43), expiresIn: 90 }));
    await act(async () => pending[4]({ ticket: 'd'.repeat(43), expiresIn: 90 }));
    expect(post.mock.calls.filter(([data]) => data.ticket).map(([data]) => data.ticket)).toEqual(['d'.repeat(43)]);
  });

  it.each(['My space', 'Account & security'])('opens %s after one web handoff retry without losing native sign-in', async (label) => {
    const logout = vi.fn(async () => undefined);
    const refreshAccountSession = vi.fn(async () => undefined);
    const issueWebSessionTicket = vi.fn(async () => ({ ticket: 'a'.repeat(43), expiresIn: 90 }));
    const accountHost: InstalledAppHost = { ...host, getNetworkStatus: async () => true,
      useAuth: () => ({ ...host.useAuth('en'), logout, refreshAccountSession,
        issueWebSessionTicket,
        session: { token: 'test-session', user: {
        uid: 7, wcaId: null, name: 'Test', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false,
      } } }),
    };
    await act(async () => root.render(<App host={accountHost} />));
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Me"]')!.click());
    await waitForAccountHome();
    const detail = [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
      .find(button => button.textContent?.trim() === label)!;
    await act(async () => detail.click());
    const frame = container.querySelector<HTMLIFrameElement>('.web-surface--account iframe')!;
    const post = vi.spyOn(frame.contentWindow!, 'postMessage');
    const send = (data: object, source = frame.contentWindow) => act(async () => window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://cuberoot.me', source, data,
    })));
    expect(issueWebSessionTicket).toHaveBeenCalledOnce();
    expect(frame.getAttribute('aria-hidden')).toBe('true');
    expect(frame.closest('section')?.querySelector('[role="status"]')).not.toBeNull();
    const clear = { type: 'cuberoot:mobile:auth-clear', surface: 'account' };
    const navigation = { type: 'cuberoot:mobile:navigation', surface: 'account', href: frame.src, depth: 0 };
    await send(clear);
    expect(container.querySelector('.web-surface--account iframe')).toBe(frame);
    await send(navigation);
    const handoff = post.mock.calls.find(([data]) => data.type === 'cuberoot:mobile:web-session')?.[0];
    expect(handoff?.requestId).toBeDefined();
    await act(async () => frame.dispatchEvent(new Event('load')));
    await send({ type: 'cuberoot:mobile:navigation', surface: 'account', href: frame.src, depth: 0 });
    expect(issueWebSessionTicket).toHaveBeenCalledOnce();
    expect(post.mock.calls.filter(([data]) => data.type === 'cuberoot:mobile:web-session')).toHaveLength(1);
    expect(frame.getAttribute('aria-hidden')).toBe('true');

    const firstSource = frame.contentWindow;
    await send(clear, firstSource);
    const retriedFrame = container.querySelector<HTMLIFrameElement>('.web-surface--account iframe')!;
    expect(retriedFrame).not.toBe(frame);
    expect(issueWebSessionTicket).toHaveBeenCalledTimes(2);
    expect(retriedFrame.getAttribute('aria-hidden')).toBe('true');
    expect(logout).not.toHaveBeenCalled();

    const retryPost = vi.spyOn(retriedFrame.contentWindow!, 'postMessage');
    const retrySource = retriedFrame.contentWindow;
    const loadingSkeleton = retriedFrame.closest('section')?.querySelector('.installed-page-skeleton');
    const documentStarted = (accountDocumentId: string) => send({
      type: 'cuberoot:mobile:embedded-top-ready', surface: 'account', accountDocumentId,
    }, retrySource);
    const ownPage = label === 'My space' ? 'profile' : 'security';
    const contentReady = (documentId: string, page = ownPage) => {
      const href = new URL(retriedFrame.src);
      if (page === 'security') href.searchParams.set('view', 'signin');
      else href.searchParams.delete('view');
      return send({ type: 'cuberoot:mobile:embedded-account-content-ready', documentId, page, href: href.href }, retrySource);
    };
    const originalDocument = 'a'.repeat(36);
    const stableDocument = label === 'My space' ? 'b'.repeat(36) : originalDocument;
    await documentStarted(originalDocument);
    await send(navigation, retrySource);
    const retryHandoff = retryPost.mock.calls.find(([data]) => data.type === 'cuberoot:mobile:web-session')?.[0];
    expect(retryHandoff?.requestId).not.toBe(handoff.requestId);
    await send({ type: 'cuberoot:mobile:web-session-result', surface: 'account', requestId: handoff.requestId, ok: true }, firstSource);
    expect(retriedFrame.getAttribute('aria-hidden')).toBe('true');
    await send({ type: 'cuberoot:mobile:web-session-result', surface: 'account', requestId: retryHandoff.requestId, ok: true,
      ...(stableDocument === originalDocument && { keepsDocument: true }) }, retrySource);
    expect(retriedFrame.getAttribute('aria-hidden')).toBe('true');
    if (stableDocument !== originalDocument) {
      await contentReady(originalDocument);
      expect(retriedFrame.getAttribute('aria-hidden')).toBe('true');
      await documentStarted(stableDocument);
    }
    expect(loadingSkeleton).toBeTruthy();
    expect(retriedFrame.closest('section')?.querySelector('.installed-page-skeleton')).toBe(loadingSkeleton);
    await contentReady(stableDocument);
    expect(retriedFrame.getAttribute('aria-hidden')).toBe('false');

    const backToMe = () => act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Back to My account"]')!.click());
    const openDetail = (name: string) => act(async () => [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
      .find(button => button.textContent?.trim() === name)!.click());
    await backToMe();
    await openDetail(label);
    expect(container.querySelector('.web-surface--account iframe')).toBe(retriedFrame);
    expect(retriedFrame.getAttribute('aria-hidden')).toBe('false');
    expect(issueWebSessionTicket).toHaveBeenCalledTimes(2);

    await backToMe();
    const otherPage = ownPage === 'profile' ? 'security' : 'profile';
    const otherLabel = otherPage === 'security' ? 'Account & security' : 'My space';
    await openDetail(otherLabel);
    expect(retriedFrame.closest('section')?.hidden).toBe(true);
    expect(retryPost).toHaveBeenCalledWith({
      type: 'cuberoot:mobile:embedded-account-switch', surface: 'account', documentId: stableDocument, page: otherPage,
    }, 'https://cuberoot.me');
    await contentReady(stableDocument, otherPage);
    expect(retriedFrame.closest('section')?.hidden).toBe(false);
    expect(retriedFrame.closest('section')?.querySelector('header strong')?.textContent).toBe(otherLabel);

    await send(clear, retriedFrame.contentWindow);
    expect(logout).not.toHaveBeenCalled();
    expect(issueWebSessionTicket).toHaveBeenCalledTimes(2);
    expect(retriedFrame.closest('section')?.querySelector('[role="alert"] button')?.textContent).toBe('Try again');
    await send({ ...clear, reason: 'user-action' }, retriedFrame.contentWindow);
    expect(logout).toHaveBeenCalledOnce();
    expect(refreshAccountSession).toHaveBeenCalledTimes(2);
    expect(retriedFrame.closest('section')?.hidden).toBe(true);
  });

  it('opens device competition notifications from the signed-out account home', async () => {
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Me"]')!.click());
    const openAnnouncements = async () => {
      const entry = [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
        .find(button => button.textContent?.trim() === 'Competition notifications')!;
      await act(async () => entry.click());
    };
    const notificationSwitch = () => container.querySelector<HTMLButtonElement>('[role="switch"][aria-label="Receive system notifications"]')!;
    await openAnnouncements();
    expect(container.querySelector('.installed-account h1')?.textContent).toBe('Competition notifications');
    expect(container.querySelector('.web-surface--account iframe')).toBeNull();
    expect(notificationSwitch().getAttribute('aria-checked')).toBe('true');
    await act(async () => notificationSwitch().click());
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Back to My account"]')!.click());
    await openAnnouncements();
    expect(notificationSwitch().getAttribute('aria-checked')).toBe('false');
  });

  it.each([
    { label: 'Notifications', route: '/en/notifications' },
    { label: 'System notification', route: '/en/notifications?open=42' },
    { label: 'Competition notifications', route: '/en/notifications?settings=competition' },
    { label: 'My space', route: '/en/account', preview: true },
    { label: 'Account & security', route: '/en/account?view=signin', preview: true },
    { label: 'Pro', route: '/en/membership', preview: true },
    { label: 'Subscribe to Pro', route: '/en/membership', preview: true, membership: null },
    { label: 'Pro', route: '/en/membership', preview: true, membership: { active: true, lifetime: false } },
    { label: 'Lifetime Pro', route: '/en/membership', preview: true, membership: { active: true, lifetime: true } },
    { label: 'Renew Pro', route: '/en/membership', preview: true, membership: { active: false, lifetime: false } },
    { label: 'Notifications', route: '/en/notifications', preview: true },
    { label: 'Competition notifications', route: '/en/notifications?settings=competition', preview: true },
  ])('opens $label with the native session ($route, preview: $preview)', async ({ label, route, preview, membership }) => {
    if (membership !== undefined) {
      vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) =>
        url.endsWith('/v1/membership/me') && new Headers(init?.headers).get('Authorization') === 'Bearer test-session'
          ? Response.json({ membership, isMember: true }) : new Response('{}', { status: 503 })));
    }
    const issueWebSessionTicket = vi.fn(async () => ({ ticket: 'a'.repeat(43), expiresIn: 90 }));
    let tap: Parameters<NonNullable<InstalledAppHost['addNotificationOpenListener']>>[0] | undefined;
    let nativeSelect: Parameters<NonNullable<InstalledAppHost['primaryNavigation']>['addSelectListener']>[0] | undefined;
    const siteOrigin = 'https://cuberoot.me';
    const accountOrigin = preview ? 'http://127.0.0.1:3000' : siteOrigin;
    const accountHost: InstalledAppHost = { ...host, getNetworkStatus: async () => true,
      primaryNavigation: label === 'System notification' ? {
        render: async () => true,
        addSelectListener: async listener => { nativeSelect = listener; return { remove: async () => {} }; },
      } : undefined,
      accountPreviewOrigin: preview ? accountOrigin : undefined,
      addNotificationOpenListener: async listener => { tap = listener; return { remove: async () => {} }; },
      useAuth: () => ({ ...host.useAuth('en'), issueWebSessionTicket,
        session: { token: 'test-session', user: {
          uid: 7, wcaId: null, name: 'Test', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false,
        } },
      }),
    };
    await act(async () => root.render(<App host={accountHost} />));
    if (label !== 'System notification') {
      await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Me"]')!.click());
      const button = [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action, .installed-account-membership')]
        .find(button => button.textContent?.trim() === label)!;
      await act(async () => button.click());
      expect(container.querySelector('.installed-account-detail-header strong')?.textContent).toBe(route === '/en/membership' ? 'Pro' : label);
    } else {
      await act(async () => tap!({ kind: 'inbox', link: '/notifications', notificationId: '42', recipientUid: '7' }));
      // An older UIKit host may echo the programmatic selection before auth.
      await act(async () => nativeSelect!('account'));
      expect(container.querySelector('.web-surface--account:not([hidden]) iframe')).not.toBeNull();
    }
    const frame = container.querySelector<HTMLIFrameElement>('.web-surface--account iframe')!;
    expect(frame.src).toBe(accountOrigin + route);
    expect(frame.getAttribute('aria-hidden')).toBe('true');
    const post = vi.spyOn(frame.contentWindow!, 'postMessage');
    const send = (data: object, origin = accountOrigin) => act(async () => window.dispatchEvent(new MessageEvent('message', {
      origin, source: frame.contentWindow, data,
    })));
    const navigation = { type: 'cuberoot:mobile:navigation', surface: 'account', href: frame.src, depth: 0 };
    if (preview) {
      await send(navigation, siteOrigin);
      expect(post.mock.calls.some(([data]) => data.type === 'cuberoot:mobile:web-session')).toBe(false);
    }
    await send(navigation);
    const [handoff, targetOrigin] = post.mock.calls.find(([data]) => data.type === 'cuberoot:mobile:web-session') ?? [];
    expect(handoff?.requestId).toBeDefined();
    expect(targetOrigin).toBe(accountOrigin);
    await send({ type: 'cuberoot:mobile:web-session-result', surface: 'account', requestId: handoff.requestId, ok: true, keepsDocument: true });
    expect(frame.getAttribute('aria-hidden')).not.toBe('true');
    expect(issueWebSessionTicket).toHaveBeenCalledOnce();
    if (label === 'System notification') {
      const next = { kind: 'inbox' as const, link: '/notifications', notificationId: '43', recipientUid: '7' };
      await act(async () => tap!(next));
      const second = container.querySelector<HTMLIFrameElement>('.web-surface--account:not([hidden]) iframe')!;
      expect(second.src).toBe(accountOrigin + '/en/notifications?open=43');
      await act(async () => tap!(next));
      expect(container.querySelector('.web-surface--account iframe')).toBe(second);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        const waitForTimeout = async (entry: HTMLIFrameElement) => {
          await act(async () => window.dispatchEvent(new MessageEvent('message', {
            origin: accountOrigin, source: entry.contentWindow, data: { ...navigation, href: entry.src },
          })));
          await act(async () => vi.advanceTimersByTimeAsync(15_100));
          return container.querySelector<HTMLIFrameElement>('.web-surface--account:not([hidden]) iframe')!;
        };
        const retry = await waitForTimeout(second);
        expect(retry).not.toBe(second);
        expect(retry.src).toBe(second.src);
        expect(await waitForTimeout(retry)).toBe(retry);
        expect(issueWebSessionTicket).toHaveBeenCalledTimes(3);
      } finally { vi.useRealTimers(); }
      await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Back to My account"]')!.click());
      await act(async () => [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
        .find(button => button.textContent?.trim() === 'Notifications')!.click());
      expect(container.querySelector<HTMLIFrameElement>('.web-surface--account iframe')!.src).toBe(accountOrigin + '/en/notifications');
    }
  });

  it('keeps the Pro loading screen through the legacy reload until membership content is ready', async () => {
    const issueWebSessionTicket = vi.fn(async () => ({ ticket: 'a'.repeat(43), expiresIn: 90 }));
    const accountHost: InstalledAppHost = { ...host, getNetworkStatus: async () => true,
      useAuth: () => ({ ...host.useAuth('en'), issueWebSessionTicket,
        session: { token: 'test-session', user: {
          uid: 7, wcaId: null, name: 'Test', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false,
        } },
      }),
    };
    await act(async () => root.render(<App host={accountHost} />));
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Me"]')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('.installed-account-membership')!.click());
    const frame = container.querySelector<HTMLIFrameElement>('.web-surface--account iframe')!;
    const source = frame.contentWindow!;
    const post = vi.spyOn(source, 'postMessage');
    const skeleton = frame.closest('section')?.querySelector('.installed-page-skeleton');
    const send = (data: object) => act(async () => window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://cuberoot.me', source, data,
    })));
    const documentStarted = (accountDocumentId: string) => send({
      type: 'cuberoot:mobile:embedded-top-ready', surface: 'account', accountDocumentId,
    });
    const initialDocument = 'a'.repeat(36);
    const settledDocument = 'b'.repeat(36);
    await documentStarted(initialDocument);
    await send({ type: 'cuberoot:mobile:navigation', surface: 'account', href: frame.src, depth: 0 });
    const handoff = post.mock.calls.find(([data]) => data.type === 'cuberoot:mobile:web-session')?.[0];
    await send({ type: 'cuberoot:mobile:web-session-result', surface: 'account', requestId: handoff.requestId, ok: true });
    await documentStarted(settledDocument);
    expect(frame.getAttribute('aria-hidden')).toBe('true');
    expect(frame.closest('section')?.querySelector('.installed-page-skeleton')).toBe(skeleton);

    const content = { type: 'cuberoot:mobile:embedded-account-content-ready', documentId: settledDocument };
    await send({ ...content, page: 'profile', href: 'https://cuberoot.me/en/account' });
    expect(frame.getAttribute('aria-hidden')).toBe('true');
    await send({ ...content, page: 'membership', href: frame.src });
    expect(frame.getAttribute('aria-hidden')).toBe('false');

    const back = () => act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Back to My account"]')!.click());
    const openPro = () => act(async () => container.querySelector<HTMLButtonElement>('.installed-account-membership')!.click());
    await back();
    await openPro();
    expect(container.querySelector('.web-surface--account iframe:not([hidden])')).toBe(frame);
    expect(issueWebSessionTicket).toHaveBeenCalledOnce();

    await back();
    await act(async () => [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
      .find(button => button.textContent?.trim() === 'My space')!.click());
    const profile = container.querySelector<HTMLIFrameElement>('.web-surface--account iframe:not([hidden])')!;
    expect(profile).not.toBe(frame);
    expect(frame.hidden).toBe(true);
    const postProfile = vi.spyOn(profile.contentWindow!, 'postMessage');
    const sendProfile = (data: object) => act(async () => window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://cuberoot.me', source: profile.contentWindow, data,
    })));
    await sendProfile({ type: 'cuberoot:mobile:embedded-top-ready', surface: 'account', accountDocumentId: initialDocument });
    await sendProfile({ type: 'cuberoot:mobile:navigation', surface: 'account', href: profile.src, depth: 0 });
    const profileHandoff = postProfile.mock.calls.find(([data]) => data.type === 'cuberoot:mobile:web-session')?.[0];
    await sendProfile({ type: 'cuberoot:mobile:web-session-result', surface: 'account', requestId: profileHandoff.requestId, ok: true, keepsDocument: true });
    await sendProfile({ ...content, documentId: initialDocument, page: 'profile', href: profile.src });
    await back();
    await openPro();
    expect(container.querySelector('.web-surface--account iframe:not([hidden])')).toBe(frame);
    expect(frame.getAttribute('aria-hidden')).toBe('false');
    expect(profile.hidden).toBe(true);
    expect(issueWebSessionTicket).toHaveBeenCalledTimes(2);
  });

  it('clears the website session when signing out after returning from account details', async () => {
    const logout = vi.fn(async () => undefined);
    const accountHost: InstalledAppHost = { ...host, getNetworkStatus: async () => true,
      useAuth: () => ({ ...host.useAuth('en'), logout, session: { token: 'test-session', user: {
        uid: 7, wcaId: null, name: 'Test', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false,
      } } }),
    };
    await act(async () => root.render(<App host={accountHost} />));
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Me"]')!.click());
    const clickAccountAction = async (label: string) => {
      const button = [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
        .find(action => action.textContent?.trim() === label)!;
      await act(async () => button.click());
    };
    await clickAccountAction('Account & security');
    const frame = container.querySelector<HTMLIFrameElement>('.web-surface--account iframe')!;
    expect(new URL(frame.src).searchParams.get('view')).toBe('signin');
    const post = vi.spyOn(frame.contentWindow!, 'postMessage');
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Back to My account"]')!.click());
    expect(container.querySelector('.web-surface--account iframe')).toBe(frame);
    expect(frame.closest('section')?.hidden).toBe(true);
    await act(async () => window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://cuberoot.me', source: frame.contentWindow,
      data: { type: 'cuberoot:mobile:select-tab', surface: 'account', tab: 'timer' },
    })));
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Me');
    const dialog = container.querySelector<HTMLDialogElement>('dialog.auth-consent-dialog')!;
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = () => { dialog.open = false; };
    await clickAccountAction('Sign out');
    expect(dialog.open).toBe(true);
    expect(logout).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalledWith({ type: 'cuberoot:mobile:auth-clear', surface: 'account' }, 'https://cuberoot.me');
    await act(async () => dialog.querySelector<HTMLButtonElement>('.auth-primary')!.click());
    expect(dialog.open).toBe(false);
    expect(post).toHaveBeenCalledWith({ type: 'cuberoot:mobile:auth-clear', surface: 'account' }, 'https://cuberoot.me');
    expect(logout).toHaveBeenCalledOnce();
  });

  it.each([false, true])('returns to the retained Assistant after sign-in only while its request is active (cancelled: %s)', async cancelled => {
    let signedIn = false;
    const onlineHost: InstalledAppHost = { ...host, getNetworkStatus: async () => true,
      useAuth: () => ({ ...host.useAuth('en'), session: signedIn ? { token: 'test-session', user: {
        uid: 7, wcaId: null, name: 'Test', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false,
      } } : null }),
    };
    await act(async () => root.render(<App host={onlineHost} />));
    await act(async () => container.querySelector<HTMLButtonElement>('[data-destination="chat"]')!.click());
    const frame = container.querySelector<HTMLIFrameElement>('.web-surface[aria-label="Assistant"] iframe')!;
    await act(async () => window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://cuberoot.me', source: frame.contentWindow,
      data: { type: 'cuberoot:mobile:select-tab', surface: 'tools', tab: 'account' },
    })));
    await act(async () => vi.dynamicImportSettled());
    expect(container.querySelector('.installed-account-signin')).not.toBeNull();
    if (cancelled) {
      await act(async () => container.querySelector<HTMLButtonElement>('.installed-account-back')!.click());
      await act(async () => container.querySelector<HTMLButtonElement>('.installed-account-signin-cta')!.click());
    }
    signedIn = true;
    await act(async () => root.render(<App host={onlineHost} />));
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('data-destination'))
      .toBe(cancelled ? 'account' : 'chat');
    expect(container.querySelector('.web-surface[aria-label="Assistant"] iframe')).toBe(frame);
  });

  it('opens the installed sign-in form from a signed-out Tools account link', async () => {
    const onlineHost = { ...host, getNetworkStatus: async () => true };
    await act(async () => root.render(<App host={onlineHost} />));
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Tools"]')!.click());
    const frame = container.querySelector<HTMLIFrameElement>('.web-surface iframe')!;
    await act(async () => window.dispatchEvent(new MessageEvent('message', {
      origin: 'https://cuberoot.me', source: frame.contentWindow,
      data: { type: 'cuberoot:mobile:select-tab', surface: 'tools', tab: 'account' },
    })));
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Me');
    await act(async () => vi.dynamicImportSettled());
    expect(container.querySelector('.installed-account .auth-flow input[autocomplete=username]')).not.toBeNull();
  });

  it('opens competition notifications directly in the Competitions surface after auth and ignores duplicate/foreign taps', async () => {
    let loading = true;
    let accountReadError = true;
    let nativeSelect!: Parameters<NonNullable<InstalledAppHost['primaryNavigation']>['addSelectListener']>[0];
    let receive!: (value: import('@cuberoot/shared/notification-push').NotificationOpen) => void;
    const tap = { kind: 'comp_announcement' as const, notificationId: '42', recipientUid: '7', link: '/zh/wca/comp/Test2026' };
    const external = vi.fn(async () => undefined);
    const notificationHost: InstalledAppHost = { ...host, openExternal: external,
      getNetworkStatus: async () => true, deferToolsUntilOpened: true,
      primaryNavigation: { render: async () => true,
        addSelectListener: async listener => { nativeSelect = listener; return { remove: async () => {} }; } },
      useAuth: () => ({ ...host.useAuth('en'), loading, accountReadError, session: { token: 'local-fixture', user: {
        uid: 7, wcaId: null, name: 'Test', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false,
      } } }),
      addNotificationOpenListener: async listener => {
        receive = listener; listener(tap);
        return { remove: async () => undefined };
      },
    };
    await act(async () => root.render(<App host={notificationHost} />));
    expect(container.querySelector('iframe')).toBeNull();
    loading = false;
    await act(async () => root.render(<App host={notificationHost} />));
    expect(container.querySelector('iframe')).toBeNull();
    accountReadError = false;
    await act(async () => root.render(<App host={notificationHost} />));
    const first = container.querySelector<HTMLIFrameElement>('iframe')!;
    expect(new URL(first.src).pathname).toBe('/en/wca/comp/Test2026');
    expect(first.closest<HTMLElement>('.web-surface')?.getAttribute('aria-label')).toBe('Competitions');
    expect(first.closest<HTMLElement>('.web-surface')?.hidden).toBe(false);
    expect(container.querySelector('main.app-shell--competition')).not.toBeNull();
    expect(container.querySelector('main.app-shell--tools')).toBeNull();
    await act(async () => nativeSelect('competition'));
    expect(container.querySelector('iframe')).toBe(first);
    expect(new URL(first.src).pathname).toBe('/en/wca/comp/Test2026');
    expect(first.closest<HTMLElement>('.web-surface')?.hidden).toBe(false);
    await act(async () => receive(tap));
    expect(container.querySelector('iframe')).toBe(first);
    await act(async () => receive({ ...tap, notificationId: '43', link: '/wca/comp/Next2026' }));
    const second = container.querySelector<HTMLIFrameElement>('iframe')!;
    expect(new URL(second.src).pathname).toBe('/en/wca/comp/Next2026');
    expect(second.closest<HTMLElement>('.web-surface')?.getAttribute('aria-label')).toBe('Competitions');
    expect(second).not.toBe(first);
    await act(async () => receive({ ...tap, notificationId: '44', recipientUid: '8' }));
    expect(container.querySelector('iframe')).toBe(second);
    expect(external).not.toHaveBeenCalled();
    expect(saved()).toHaveLength(0);
  });

  it.each(['cases', 'random'])('creates a room from installed LSLL training settings (%s)', async source => {
    let keys: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).endsWith('/trainer/rooms')) {
        const request = JSON.parse(String(init?.body));
        keys = request.keys;
        return Response.json({ code: '0123', puzzle: request.puzzle, set: request.set, order: request.order, round: 1, total: keys.length });
      }
      if (String(url).endsWith('/trainer/rooms/0123/claim')) {
        return Response.json({ round: 1, total: keys.length, cases: keys.slice(0, 2).map((caseKey, index) => ({ caseKey, index })) });
      }
      return new Response('{}', { status: 503 });
    }));
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[aria-label="Assistant"]')!.click());
    const frame = container.querySelector<HTMLIFrameElement>('.web-surface[aria-label="Assistant"]:not([hidden]) iframe')!;
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://cuberoot.me', source: frame.contentWindow,
        data: { type: 'cuberoot:mobile:practice', href: 'https://cuberoot.me/timer?content=lsll&source=' + source } }));
    });
    await act(async () => vi.dynamicImportSettled());
    await vi.waitFor(async () => {
      await settle();
      expect(container.querySelector('.installed-practice .trainer-opts-gear')).toBeTruthy();
    }, { timeout: 5000 });
    await act(async () => container.querySelector<HTMLButtonElement>('.installed-practice .trainer-opts-gear')!.click());
    expect(document.querySelector('.trainer-room-row input')).toBeTruthy();
    await act(async () => document.querySelector<HTMLButtonElement>('.trainer-room-row .trainer-opts-btn')!.click());
    expect(keys).toHaveLength(302);
    const { useTrainerStore } = await import('@cuberoot/timer-ui/practice/trainer-store');
    expect(useTrainerStore.getState().room?.code).toBe('0123');
    expect(useTrainerStore.getState().currentKey).toBe(keys[0]);
    await vi.waitFor(async () => {
      await settle();
      const st = useTrainerStore.getState();
      expect(st.caseResolveErrors[keys[0]]).toBeFalsy();
      expect(st.currentScramble).toBeTruthy();
    }, { timeout: 2000 });
    await act(async () => document.querySelector<HTMLButtonElement>('.trainer-room-row .is-ghost')!.click());
    expect(useTrainerStore.getState().room).toBeNull();
    expect(useTrainerStore.getState().mode).toBe(source === 'random' ? 'train' : 'recap');
  });

  it.each(['Recall', 'Recognition', 'manual', 'virtual', 'Random state', 'Custom scrambles'])('opens recall or the installed trainer in Timer for PLL (%s)', async method => {
    const { useTrainerStore } = await import('@cuberoot/timer-ui/practice/trainer-store');
    useTrainerStore.getState().resetProfile();
    const item = { name: 'Aa', subgroup: 'Adj', sticker: { kind: 'raw', tag: '', attrs: {} },
      setup: 'R U', algs: [[{ alg: "U' R'" }]] };
    vi.stubGlobal('fetch', vi.fn(async (url: string) => String(url).includes('/alg/sets/3x3/pll')
      ? Response.json({ puzzle: '3x3', set: 'pll', cases: [item] }) : new Response('{}', { status: 503 })));
    if (method === 'manual' || method === 'virtual') localStorage.setItem('guest:trainer:smart-cube-practice', method);
    const openExternal = vi.spyOn(host, 'openExternal');
    const clickText = async (selector: string, text: string) => {
      const button = [...document.querySelectorAll<HTMLButtonElement>(selector)].find(node => node.textContent?.trim() === text)!;
      expect(button).toBeDefined();
      await act(async () => button.click());
    };
    await act(async () => container.querySelector<HTMLButtonElement>('.timer-practice-control--content button')!.click());
    await clickText('[role="menuitem"]', 'CFOP');
    await clickText('[role="menuitem"]', 'PLL');
    await settle();
    await act(async () => vi.dynamicImportSettled());
    await vi.waitFor(async () => {
      await settle();
      expect(container.querySelector('.installed-practice .trainer-timer')).toBeTruthy();
    }, { timeout: 5_000 });
    // Full-pool training leaves the solo session unchanged.
    expect((memory.data as TimerStoreData).settings.event).toBe('333');
    if (method === 'Recall' || method === 'Recognition') {
      await act(async () => container.querySelector<HTMLButtonElement>('.installed-practice [aria-label="Practice method"]')!.click());
      await clickText('[role="menuitem"]', method);
      if (method === 'Recall') await clickText('[role="menuitem"]', 'Selected cases');
      if (method === 'Recognition') {
        await settle();
        const start = container.querySelector<HTMLButtonElement>('.installed-practice .training-page .btn-primary')!;
        await act(async () => start.click());
        const { sessionStoreFor } = await import('@cuberoot/timer-ui/practice/session-store');
        const session = sessionStoreFor('pll');
        const answer = session.getState().currentCase()!.name;
        const guess = answer === 'Jb' ? 'Gb' : 'Jb';
        await clickText('.kbd-btn', guess);
        const compare = container.querySelector('.installed-practice .training-page [role="slider"]')!;
        expect(compare.querySelectorAll('figure [role="img"] svg')).toHaveLength(2);
        expect([...compare.querySelectorAll('figcaption strong')].map(el => el.textContent)).toEqual([answer, guess]);
        expect(container.querySelector('.kbd-btn[data-correction]')?.textContent).toBe(answer);
        expect(container.querySelector('.kbd-btn--wrong')?.textContent).toBe(guess);
        expect(container.querySelector('a[href*="/cubing-lab/peek"]')).toBeNull();
        expect(openExternal).not.toHaveBeenCalled();
        await act(async () => container.querySelector<HTMLButtonElement>('.kbd-btn[data-correction]')!.click());
        expect(compare.isConnected).toBe(false);
        expect(session.getState().results[0].mistake).toBe(guess);
        return;
      }
    } else {
      await act(async () => container.querySelector<HTMLButtonElement>('.installed-practice [aria-label="Practice method"]')!.click());
      await clickText('[role="menuitem"]', 'Training');
      if (method === 'Random state' || method === 'Custom scrambles') {
        if (method === 'Random state') {
          // Start from the selector to prove that random restores the full pool.
          await clickText('[role="menuitem"]', 'Selected cases');
          await vi.waitFor(async () => { await settle(); expect(container.querySelector('.trainer-start-btn')).toBeTruthy(); });
          await act(async () => container.querySelector<HTMLButtonElement>('.installed-practice [aria-label="Practice method"]')!.click());
          await clickText('[role="menuitem"]', 'Training');
        }
        await clickText('[role="menuitem"]', method);
        await settle();
        if (method === 'Random state') {
          await vi.waitFor(async () => { await settle(); expect(container.querySelector('.installed-practice .trainer-timer')).toBeTruthy(); });
          expect(useTrainerStore.getState().randomPairKeys).toHaveLength(1);
          expect((memory.data as TimerStoreData).settings.event).toBe('333');
          expect(useTrainerStore.getState().set).toBe('pll');
          return;
        }
        expect(container.querySelector('.installed-practice')).toBeNull();
        expect((memory.data as TimerStoreData).settings.event).toBe('pll');
        expect(container.querySelector('[aria-label="Manual scrambles"]')).toBeTruthy();
        return;
      }
      await clickText('[role="menuitem"]', 'Selected cases');
    }
    // InstalledPractice is lazy. Finish loading it inside act before interacting
    // or tearing down the app so a cold import cannot leak into the next case.
    await act(async () => vi.dynamicImportSettled());
    await vi.waitFor(async () => { await settle(); expect(container.querySelector('.trainer-start-btn')).toBeTruthy(); }, { timeout: 5_000 });
    await act(async () => container.querySelector<HTMLButtonElement>('.trainer-start-btn')!.click());
    await vi.waitFor(async () => {
      await settle();
      expect(container.querySelector(method === 'Recall' ? '.srs-root' : '.trainer-timer')).toBeTruthy();
    }, { timeout: 5_000 });
    expect(container.querySelector('.installed-practice')?.closest('[hidden]')).toBeNull();
    expect(container.querySelector('.web-surface:not([hidden])')).toBeNull();
    expect(openExternal).not.toHaveBeenCalled();
    if (method === 'Recall') return;
    await act(async () => useTrainerStore.setState({ currentScramble: 'R U' }));
    await settle();
    if (method === 'virtual') {
      const practice = container.querySelector('.installed-practice')!;
      const stage = practice.querySelector('.timer-training-workspace__content')!;
      for (const selector of ['.pp-trigger', '.timer-practice-control--content button',
        '[aria-label="Practice method"]']) {
        const button = practice.querySelector<HTMLButtonElement>(selector)!;
        const before = useTrainerStore.getState();
        await act(async () => button.click());
        expect(stage.hasAttribute('inert'), selector).toBe(true);
        if (selector === '[aria-label="Practice method"]') {
          await clickText('[role="menuitem"]', 'Training');
          expect(document.querySelector('.pp-cascade-options')).toBeTruthy();
          expect(stage.hasAttribute('inert')).toBe(true);
        }
        await pressKey('Space');
        await act(async () => {
          document.body.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true }));
          move("U'", 1_100);
        });
        await act(async () => {
          const readout = stage.querySelector('.trainer-timer')!;
          for (const type of ['pointerdown', 'pointerup']) {
            readout.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch' }));
          }
        });
        expect(useTrainerStore.getState().timerState, selector).toBe(before.timerState);
        expect(useTrainerStore.getState().currentScramble, selector).toBe('R U');
        expect(useTrainerStore.getState().solves, selector).toHaveLength(0);
        // Outside presses dismiss the pointer menu, while some pickers consume them.
        if (button.getAttribute('aria-expanded') === 'true') await act(async () => button.click());
        expect(stage.hasAttribute('inert'), selector).toBe(false);
      }
    }
    if (method === 'manual') {
      await act(async () => move('R', 1_200));
      await act(async () => move('U', 1_500));
      expect(useTrainerStore.getState().solves).toHaveLength(0);
    }
    await act(async () => move("U'", 2_000));
    await act(async () => move("R'", 2_500));
    expect(useTrainerStore.getState().solves).toMatchObject([{ ms: 500 }]);
    expect(saved()).toHaveLength(0);
  }, 30_000);

  it('edits and persists layout while blocking cube auto-start, and Back exits editing', async () => {
    const gear = container.querySelector<HTMLButtonElement>('.timer-solo-topbar .settings-popover-trigger')!;
    await act(async () => gear.click());
    const edit = document.querySelector<HTMLButtonElement>('.settings-modal-head [aria-label="Edit layout"]')!;
    expect(edit.nextElementSibling?.classList.contains('settings-modal-close')).toBe(true);
    await act(async () => edit.click());
    expect(document.querySelector('.settings-modal')).toBeNull();
    expect(container.querySelector('[data-layout-editing]')).not.toBeNull();
    const handle = container.querySelector<HTMLButtonElement>('[aria-label="Timer digits Drag vertically"]')!;
    expect(handle).not.toBeNull();
    // jsdom has no layout. Give the movable region a visible box with room below it.
    const digits = handle.closest('.solo-layout-handles')!.parentElement!;
    vi.spyOn(digits, 'getBoundingClientRect').mockReturnValue(new DOMRect(40, 220, 300, 100));
    await act(async () => handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })));
    await settle();
    expect((memory.data as TimerStoreData).settings.soloLayout).toMatchObject({ timerGap: 20, timerOffsetY: 4 });
    const scrambleBefore = container.querySelector('.scramble-moves')!.textContent;
    await act(async () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', key: 'ArrowRight', bubbles: true })));
    await settle();
    expect(container.querySelector('.scramble-moves')!.textContent).toBe(scrambleBefore);
    await act(async () => move('R', 1100));
    await act(async () => move("R'", 1300));
    expect(phase).toBe('idle');
    expect(saved()).toHaveLength(0);
    await act(async () => backListener?.());
    expect(container.querySelector('[data-layout-editing]')).toBeNull();
    expect(gear.isConnected).toBe(true);
  });

  it('continues from an unfinished cube into the next training target without a reset', async () => {
    await act(async () => root.unmount());
    const data = createTimerStoreData(Date.now(), 'continuous-session', 'en');
    data.settings = { ...data.settings, event: 'oll', language: 'en', preScrT: 'z2',
      manualScrambles: 'U R2\nF R2', bluetoothAutoReady: 'scrambled', inspectionSec: 0,
      showCubePreview: false, autoRecap: false };
    memory.data = data;
    const firstEnd = cubeMove(SOLVED_3X3, 'D');
    const secondTarget = cubeMove(cubeMove(SOLVED_3X3, 'F'), 'L2');
    // Replace only Worker transport; the controller verifies and displays this physical path.
    memory.fixup.mockImplementation(async (from, to) => from === firstEnd && to === secondTarget ? "D' F L2" : null);
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await settle();
    await chooseManualScrambles();
    await settle();
    await act(async () => setRadio({ ...radio, phase: 'connected', deviceName: 'GAN16ui', facelets: SOLVED_3X3 }));
    await expectExternalStartBlocked();
    for (const [token, timestamp] of [['D', 2000], ['L2', 2100], ['L', 3000], ['L', 3250]] as const) {
      await act(async () => move(token, timestamp));
    }
    expect(phase).toBe('stopped');
    expect(radio.facelets).toBe(firstEnd);
    await settle();
    expect(memory.fixup).toHaveBeenCalledWith(firstEnd, secondTarget);
    expect(container.querySelector('[data-hint="current"]')?.textContent).toBe("U'");
    for (const [token, timestamp] of [["D'", 4000], ['F', 4100], ['L2', 4200]] as const) {
      await act(async () => move(token, timestamp));
    }
    expect(phase).toBe('ready');
    for (const [token, timestamp] of [['L', 5000], ['L', 5250], ["F'", 5500]] as const) {
      await act(async () => move(token, timestamp));
    }
    expect(phase).toBe('stopped');
    await settle();
    const solves = activeTimerSolves(memory.data as TimerStoreData, 'oll');
    expect(solves).toHaveLength(2);
    expect(solves[1]).toMatchObject({ timeMs: 500, scramble: 'F L2',
      moves: [{ m: 'L', ts: 0 }, { m: 'L', ts: 250 }, { m: "F'", ts: 500 }] });
  });

  it.each(['cross', 'f2l', 'oll', 'coll', 'cmll', 'cll', 'ollcp', 'eocp', 'zbls'] as const)('persists %s at its shared partial finish line in the selected grip', async (event) => {
    await act(async () => root.unmount());
    const data = createTimerStoreData(Date.now(), 'training-session', 'en');
    data.settings = { ...data.settings, event, language: 'en', preScrT: 'z2',
      manualScrambles: 'U R2', bluetoothAutoReady: 'scrambled', inspectionSec: 0,
      showCubePreview: false, autoRecap: false };
    memory.data = data;
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await settle();
    await chooseManualScrambles();
    await settle();
    await act(async () => setRadio({ ...radio, phase: 'connected', deviceName: 'GAN16ui', facelets: SOLVED_3X3 }));
    await act(async () => move('D', 2_000));
    await act(async () => move('L2', 2_100));
    expect(phase).toBe('ready');
    await act(async () => move('L', 3_000));
    expect(phase).toBe('running');
    await act(async () => move('L', 3_250));
    expect(phase).toBe('stopped');
    expect(radio.facelets).toBe(cubeMove(SOLVED_3X3, 'D'));
    await settle();
    const solves = activeTimerSolves(memory.data as TimerStoreData, event);
    expect(solves).toHaveLength(1);
    expect(solves[0]).toMatchObject({ event, timeMs: 250, penalty: 'ok',
      scramble: 'D L2', moves: [{ m: 'L', ts: 0 }, { m: 'L', ts: 250 }] });
  });

  it('switches the folded upper pane between the original solver and results or reconstruction', async () => {
    const bounds = { x: 0, y: 0, width: 669, height: 951 };
    const folded = { bounds, content: bounds, hinge: { x: 0, y: 456, width: 669, height: 40 } };
    const click = async (selector: string) => act(async () => container.querySelector<HTMLButtonElement>(selector)!.click());
    const bulb = '.solver-light-trigger';
    const solver = '.timer-solver-rail .solver-panel-body';
    try {
      await act(async () => setHostViewportLayout(folded));
      await vi.waitFor(() => expect(container.querySelector(solver)).not.toBeNull());
      await click(bulb);
      expect(container.querySelector('.history-view')).not.toBeNull();
      expect(container.querySelector(solver)).toBeNull();
      await click('.history-view .shell-panel-tabs [role="radio"]:nth-child(2)');
      expect(container.querySelector('.history-view .shell-panel-tabs [role="radio"][aria-checked="true"]')?.textContent).toContain('Stats');
      await click('.history-view .shell-panel-close');
      expect(container.querySelector(solver)).not.toBeNull();
      await act(async () => move('R', 1_000));
      expect(container.querySelector(solver)).not.toBeNull();
      await click(bulb);
      await act(async () => move('U', 2_000));
      await act(async () => move("U'", 2_250));
      await vi.waitFor(async () => { await settle(); expect(container.querySelector('.shell-recap-rail .timer-live-solution')).not.toBeNull(); });
      await act(async () => move("R'", 2_500));
      await act(async () => options.onSolved?.(2_500));
      await vi.waitFor(async () => { await settle(); expect(container.querySelector('.shell-recap-x')).not.toBeNull(); });
      await click('.shell-recap-x');
      expect(container.querySelector('.history-view')).not.toBeNull();
      await click(bulb);
      expect(container.querySelector(solver)).not.toBeNull();
      expect(container.querySelector('.shell-recap-rail, .history-view')).toBeNull();
      await act(async () => setHostViewportLayout(null));
      await act(async () => setHostViewportLayout(folded));
      expect(container.querySelector(solver)).not.toBeNull();
    } finally {
      await act(async () => setHostViewportLayout(null));
    }
  });

  it('keeps the timer mounted beside wide history and switches to a full page on narrow screens', async () => {
    await act(async () => { wideViewport = true; mediaListeners.forEach(fn => fn()); });
    const timerNode = container.querySelector('.timing-surface');
    const nav = container.querySelectorAll<HTMLButtonElement>('.primary-nav button');
    await act(async () => container.querySelector<HTMLButtonElement>('.shell-stat-rail')!.click());
    expect(container.querySelector('.timing-surface')).toBe(timerNode);
    expect(container.querySelector('.timer-workspace[data-panel-open]')).not.toBeNull();
    expect(container.querySelector('.history-view .shell-panel-tabs')).not.toBeNull();
    await act(async () => nav[0].click());
    expect(container.querySelector('.timing-surface')).toBe(timerNode);
    await act(async () => container.querySelector<HTMLButtonElement>('.shell-stat-rail')!.click());
    await act(async () => { wideViewport = false; mediaListeners.forEach(fn => fn()); });
    expect(container.querySelector('.timing-surface')).toBeNull();
    expect(container.querySelector('.app-shell--history .history-view .shell-panel-tabs')).not.toBeNull();
    const closeHistory = container.querySelector<HTMLButtonElement>('.history-view .shell-panel-close');
    expect(closeHistory).not.toBeNull();
    await act(async () => closeHistory!.click());
    expect(container.querySelector('.history-view')).toBeNull();
    expect(container.querySelector('.timing-surface')).not.toBeNull();
  });

  it.each(['pll-chain', '333'] as const)('opens imported history for %s with the same preview and report rules as web', async event => {
    await act(async () => root.unmount());
    const data = createTimerStoreData(Date.now(), 'imported', 'en');
    data.settings.event = event;
    data.database.dataBySession[data.database.activeSessionId] = {
      [event]: [{ id: 'imported-solve', event, ts: Date.now(), timeMs: 3400, penalty: 'ok' as const,
        scramble: event === '333' ? 'R' : '', moves: [{ m: "R'", ts: 100 }] }],
    };
    memory.data = data;
    root = createRoot(container);
    await act(async () => root.render(<App host={host} />));
    await settle();
    await act(async () => container.querySelector<HTMLButtonElement>('.shell-stat-rail')!.click());
    await vi.waitFor(async () => {
      await settle();
      expect(container.querySelector('.timer-history-row')).not.toBeNull();
    }, { timeout: 5000 });
    await act(async () => container.querySelector<HTMLElement>('.timer-history-row')!.click());
    await settle();
    const dialog = document.querySelector('.timer-solve-detail-modal')!;
    expect(dialog.classList.contains('timer-solve-detail-modal--full')).toBe(event === '333');
    if (event === 'pll-chain') expect(dialog.querySelector('.timer-solve-detail-preview')).toBeNull();
  });

  it('keeps reanalyzing when switching settings categories and preserves the result', async () => {
    let finish!: () => void;
    const wait = new Promise<void>(resolve => { finish = resolve; });
    const run = vi.spyOn(TimerRepository.prototype, 'reanalyze').mockImplementation(async () => {
      await wait;
      return { data: memory.data as TimerStoreData, scanned: 12, updated: 3 };
    });
    const category = (id: string) => act(async () => document.querySelector<HTMLButtonElement>(
      '.settings-category-button[data-category="' + id + '"]')!.click());
    const selector = '[data-setting-id="settings.data.reanalyze"]';
    const button = () => document.querySelector<HTMLButtonElement>(selector + ' button')!;
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    await category('data');
    await act(async () => button().click());
    await category('timer');
    expect(document.querySelector(selector)).toBeNull();
    await category('data');
    expect(button().disabled).toBe(true);
    await act(async () => button().click());
    expect(run).toHaveBeenCalledOnce();
    await category('timer');
    await act(async () => finish());
    await category('data');
    expect(button().disabled).toBe(false);
    expect(document.querySelector(selector + ' [role="status"]')?.textContent).toBe('Scanned 12 solves; updated 3.');
  });

  it('applies shared typography settings to the installed timing surface', async () => {
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    const timerNode = container.querySelector('.timing-surface');
    const dialog = document.querySelector<HTMLElement>('.settings-modal')!;
    expect(dialog).not.toBeNull();
    await act(async () => move('R', 2_000));
    expect(phase).toBe('idle');
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }));
    });
    expect(phase).toBe('idle');
    const appearanceBtn = dialog.querySelector<HTMLButtonElement>('.settings-category-button[data-category="appearance"]')!;
    await act(async () => appearanceBtn.click());
    await act(async () => dialog.querySelector<HTMLButtonElement>('.tfp-trigger')!.click());
    const sans = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(node => node.textContent?.includes('SF Pro'))!;
    await act(async () => sans.click());
    await settle();
    expect((memory.data as TimerStoreData).settings.timerFont).toBe('sans');
    await act(async () => dialog.querySelector<HTMLButtonElement>('.settings-modal-close')!.click());
    expect(container.querySelector('.timing-surface')).toBe(timerNode);
    expect(container.querySelector('.tf-sans')).not.toBeNull();
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    await act(async () => backListener?.());
    expect(document.querySelector('.settings-modal')).toBeNull();
  });

  it.each(['2', '3', '4'])('shares device operations in %s-player mode without disconnecting on entry', async (mode) => {
    const disconnect = vi.fn(async () => undefined);
    const resetState = vi.fn();
    await act(async () => setRadio({ ...radio, disconnect, resetState }));
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    const trigger = document.querySelector<HTMLButtonElement>('.settings-modal .shell-players-select .compact-select-trigger')!;
    await act(async () => trigger.click());
    const option = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
      .find((node) => node.textContent === `${mode}P`)!;
    await act(async () => option.click());
    // The first battle loads its module. Never exercise the solo device
    // shortcut behind the settings panel while that transition is pending.
    await act(async () => vi.dynamicImportSettled());
    expect(container.querySelectorAll('.battle-player')).toHaveLength(Number(mode));
    await act(async () => container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    // Both the chooser and the connected shortcut lead to the same operation dialog.
    await act(async () => container.querySelector<HTMLButtonElement>('[role="menuitem"]')?.click());
    const dialog = document.querySelector<HTMLElement>('.timer-smart-cube-device__modal')!;
    expect(dialog).not.toBeNull();
    expect(disconnect).not.toHaveBeenCalled();
    const reset = [...dialog.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent === 'Reset')!;
    await act(async () => reset.click());
    expect(resetState).toHaveBeenCalledOnce();
    await act(async () => backListener?.());
    expect(document.querySelector('.timer-smart-cube-device__modal')).toBeNull();
    expect(container.querySelectorAll('.battle-player')).toHaveLength(Number(mode));
  });

  it('opens the disconnected device menu and starts scanning from its action', async () => {
    const scanDevices = vi.fn(async () => undefined);
    await act(async () => setRadio({ ...radio, phase: 'idle', deviceName: '', scanDevices }));
    await settle();
    const trigger = container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!;
    await act(async () => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const item = container.querySelector<HTMLButtonElement>('[role="menuitem"]');
    expect(item).not.toBeNull();
    await act(async () => item!.click());
    expect(document.querySelector('.timer-smart-cube-device__modal')).not.toBeNull();
    expect(scanDevices).toHaveBeenCalledOnce();
  });

  it('preserves the first device through native picker cancellation and separate scrambler connections', async () => {
    const firstDisconnect = vi.fn(async () => undefined);
    await act(async () => setRadio({ ...radio, disconnect: firstDisconnect }));
    await act(async () => container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('[role="menuitem"]')?.click());
    const add = async () => {
      await act(async () => document.querySelector<HTMLButtonElement>('.bt-cube-add')!.click());
      await settle();
    };
    extraRadio = { state: { ...radio, phase: 'idle', deviceName: '',
      connect: async () => { throw new DOMException('Cancelled', 'AbortError'); } } };
    await add();
    expect(document.querySelectorAll('.bt-cube-option')).toHaveLength(1);
    const extraDisconnect = vi.fn(async () => undefined);
    for (const name of ['GANi3', 'GAN16ui_2']) {
      extraRadio = { state: { ...radio, phase: 'idle', deviceName: '', disconnect: extraDisconnect,
        connect: async () => {
          extraRadio!.update!({ ...extraRadio!.state, phase: 'connected', deviceName: name });
          return name;
        } } };
      await add();
    }
    expect(document.querySelectorAll('.bt-cube-option')).toHaveLength(3);
    const count = document.querySelector<HTMLSelectElement>('.bt-scrambler-count select')!;
    await act(async () => { count.value = '2'; count.dispatchEvent(new Event('change', { bubbles: true })); });
    await settle();
    expect(document.querySelectorAll('.training-scramblers section')).toHaveLength(2);
    await act(async () => document.querySelectorAll<HTMLButtonElement>('.bt-cube-option')[1].click());
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-smart-cube-device__action--danger')!.click());
    await settle();
    expect(extraDisconnect).toHaveBeenCalledOnce();
    expect(firstDisconnect).not.toHaveBeenCalled();
    expect([...document.querySelectorAll('.bt-cube-name')].map(node => node.textContent)).toEqual(['GAN16ui', 'GAN16ui_2']);
  });

  it('queues a second GAN without recording its scramble on the running cube', async () => {
    expect(container.querySelector('[aria-label="Video review"]')).not.toBeNull();
    const scanDevices = vi.fn(async () => undefined);
    const disconnect = vi.fn(async () => undefined);
    extraRadio = { state: { phase: 'idle', deviceName: '', facelets: '', lastMove: '', scanDevices, disconnect,
      availableDevices: [{ id: 'second', name: 'GANi3', rssi: -51 }],
      connect: async id => {
        expect(id).toBe('second');
        extraRadio!.update!({ ...extraRadio!.state, phase: 'connected', deviceName: 'GANi3', facelets: SOLVED_3X3 });
        return 'GANi3';
      } } };
    await act(async () => container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('[role="menuitem"]')?.click());
    await act(async () => document.querySelector<HTMLButtonElement>('.bt-cube-add')!.click());
    expect(scanDevices).toHaveBeenCalledOnce();
    await act(async () => document.querySelector<HTMLButtonElement>('.timer-smart-cube-device__device')!.click());
    await settle();
    expect([...document.querySelectorAll('.bt-cube-name')].map(node => node.textContent)).toEqual(['GAN16ui', 'GANi3']);
    expect(document.querySelectorAll('.training-cube-preview')).toHaveLength(2);
    expect(container.querySelector('[aria-label="Video review"]')).toBeNull();
    await act(async () => move('R', 1000));
    await settle();
    expect(phase).toBe('ready');
    await act(async () => move('U', 2000));
    expect(phase).toBe('running');
    const turnSecond = (token: string, at: number) => {
      now = at;
      const facelets = cubeMove(extraRadio!.state.facelets, token);
      extraRadio!.update!({ ...extraRadio!.state, lastMove: token, facelets });
      extraRadio!.options!.onMove(token, at, facelets);
    };
    await act(async () => turnSecond('F', 2100));
    expect(phase).toBe('running');
    await act(async () => move("U'", 2250));
    await act(async () => move("R'", 2500));
    await act(async () => options.onSolved?.(2500));
    await settle();
    expect(saved()[0]).toMatchObject({ scramble: 'R', device: { name: 'GAN16ui' },
      moves: [{ m: 'U' }, { m: "U'" }, { m: "R'" }] });
    expect(phase).toBe('ready');
    await act(async () => turnSecond('U', 3000));
    await act(async () => turnSecond("U'", 3250));
    await act(async () => turnSecond("F'", 3500));
    await act(async () => extraRadio!.options!.onSolved?.(3500));
    await settle();
    expect(saved()).toHaveLength(2);
    expect(saved()[1]).toMatchObject({ scramble: 'F', device: { name: 'GANi3' } });
    expect(disconnect).not.toHaveBeenCalled();
  });

  it('dismisses the cube panel on a live turn without disconnecting or swallowing repeated moves', async () => {
    const disconnect = vi.fn(async () => undefined);
    await act(async () => setRadio({ ...radio, disconnect, lastMove: 'R' }));
    await act(async () => container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('[role="menuitem"]')?.click());
    const panel = () => document.querySelector('.timer-smart-cube-device__modal');
    expect(panel()).not.toBeNull();
    await act(async () => options.onMove('R', 800, radio.facelets, { futureHistory: true }));
    await act(async () => options.onMove('R', 900, radio.facelets, { delayed: true }));
    expect(panel()).not.toBeNull();
    await act(async () => move('R', 1000));
    expect(panel()).toBeNull();
    expect(disconnect).not.toHaveBeenCalled();
  });

  it('opens the shared device modal and routes reset, disconnect, and Android Back', async () => {
    const connect = vi.fn(async () => 'GAN16ui');
    const disconnect = vi.fn(async () => undefined);
    const requestState = vi.fn(async () => undefined);
    const resetDeviceState = vi.fn(async () => undefined);
    const resetState = vi.fn();
    await act(async () => setRadio({
      ...radio,
      connect,
      disconnect,
      quaternion: { w: 1, x: 0, y: 0, z: 0 },
      requestState,
      resetDeviceState,
      resetState,
      solved: false,
      status: {
        badFrames: 0,
        battery: 72,
        moveCounter: 3,
        pendingMoves: 0,
        protocol: 'gan-v4',
        stateReady: true,
      },
    }));
    await settle();

    const trigger = container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!;
    await act(async () => trigger.click());
    await act(async () => container.querySelector<HTMLButtonElement>('[role="menuitem"]')?.click());
    await settle();
    expect(connect).not.toHaveBeenCalled();

    const dialog = document.querySelector<HTMLElement>('.timer-smart-cube-device__modal')!;
    expect(dialog.textContent).toContain('GAN16ui');
    expect(dialog.textContent).not.toContain('Connected, unsolved');
    expect(dialog.querySelector('.bt-cube-battery')?.getAttribute('aria-label')).toBe('Battery 72%');
    expect(dialog.textContent).not.toContain('gan-v4');
    expect(dialog.textContent).not.toContain('Last move');
    const button = (label: string) => [...dialog.querySelectorAll<HTMLButtonElement>('button')]
      .find((candidate) => candidate.textContent?.includes(label))!;

    await act(async () => button('Reset').click());
    expect(resetDeviceState).toHaveBeenCalledOnce();
    expect(resetState).not.toHaveBeenCalled();
    expect(requestState).not.toHaveBeenCalled();
    expect(dialog.textContent).not.toContain('Reset gyroscope');

    await act(async () => button('Disconnect').click());
    expect(disconnect).toHaveBeenCalledOnce();
    expect(document.querySelector('.timer-smart-cube-device__modal')).toBeNull();

    await act(async () => trigger.click());
    await act(async () => container.querySelector<HTMLButtonElement>('[role="menuitem"]')?.click());
    expect(document.querySelector('.timer-smart-cube-device__modal')).not.toBeNull();
    await act(async () => backListener?.());
    expect(document.querySelector('.timer-smart-cube-device__modal')).toBeNull();
  });

  it('opens the desktop scan list and connects the selected smart cube', async () => {
    const connect = vi.fn(async () => 'WCU_MY32_A1B2');
    const scanDevices = vi.fn(async () => undefined);
    await act(async () => setRadio({
      ...radio,
      availableDevices: [{ id: 'moyu', name: 'WCU_MY32_A1B2', rssi: -43 }],
      connect,
      deviceName: '',
      phase: 'idle',
      scanDevices,
      scanning: false,
      stopScan: vi.fn(async () => undefined),
    }));
    await settle();

    await act(async () => container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('[role="menuitem"]')?.click());
    await settle();
    expect(scanDevices).toHaveBeenCalledOnce();
    const dialog = document.querySelector<HTMLElement>('.timer-smart-cube-device__modal')!;
    expect(dialog.textContent).toContain('WCU_MY32_A1B2');
    await act(async () => dialog.querySelector<HTMLButtonElement>('[aria-label="Connect WCU_MY32_A1B2"]')!.click());
    expect(connect).toHaveBeenCalledWith('moyu');
  });

  it.each([
    ['touch', '.timer-display-value'], ['mouse', '.timer-display-value'],
    ['touch', '.scramble-moves'], ['mouse', '.scramble-moves'],
  ])('uses the shared %s press lifecycle on %s', async (pointerType, selector) => {
    // Manual timing owns input only after the cube disconnects.
    await act(async () => setRadio({ ...radio, phase: 'idle', deviceName: '', facelets: '' }));
    await settle();
    const clipboard = vi.spyOn(host, 'writeClipboardText');
    const scramble = container.querySelector<HTMLElement>('.scramble-moves')!;
    const originalScramble = scramble.textContent;
    await act(async () => scramble.click());
    expect(clipboard).not.toHaveBeenCalled();
    expect(scramble.textContent).toBe(originalScramble);
    expect(scramble.closest('[data-interactive="true"]')).toBeNull();
    for (const type of ['touchstart', 'selectstart']) {
      expect(scramble.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))).toBe(true);
    }
    expect(scramble.dispatchEvent(new Event('contextmenu', {
      bubbles: true,
      cancelable: true,
    }))).toBe(false);
    const timingText = container.querySelector<HTMLElement>(selector)!;
    // Hold readiness must be deterministic even on a busy build machine.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const pointer = async (type: string, x = 100) => act(async () => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, {
        pointerType: { value: pointerType }, pointerId: { value: 1 }, button: { value: 0 },
        clientX: { value: x }, clientY: { value: 100 },
      });
      timingText.dispatchEvent(event);
    });
    await pointer('pointerdown');
    expect(phase).toBe('holding');
    await pointer('pointermove', 220);
    expect(container.querySelector('.gesture-wheel.is-visible')).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(650); });
    expect(phase).toBe('ready');
    now = 2_000;
    await pointer('pointerup', 220);
    expect(phase).toBe('running');
    now = 2_600;
    await pointer('pointerdown');
    await pointer('pointerup');
    vi.useRealTimers();
    await settle();
    expect(phase).toBe('stopped');
    expect(saved()).toHaveLength(1);
    expect(saved()[0].timeMs).toBe(600);
    expect(clipboard).not.toHaveBeenCalled();
  });

  it.each(['copy', 'none', 'next'])('keeps the selected %s action separate from timer presses', async (action) => {
    const clipboard = vi.spyOn(host, 'writeClipboardText');
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    const dialog = document.querySelector<HTMLElement>('.settings-modal')!;
    const appearanceBtn = dialog.querySelector<HTMLButtonElement>('.settings-category-button[data-category="appearance"]')!;
    await act(async () => appearanceBtn.click());
    const clickActionTrigger = dialog.querySelector<HTMLButtonElement>('[data-setting-id="settings.appearance.scramble-click-action"] .compact-select-trigger')!;
    expect(clickActionTrigger.textContent).toBe('Start timing');
    await act(async () => clickActionTrigger.click());
    const actionLabel = { copy: 'Copy to clipboard', none: 'Nothing', next: 'Next scramble' }[action];
    const actionOption = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
      .find(node => node.textContent === actionLabel)!;
    await act(async () => actionOption.click());
    await settle();
    await act(async () => dialog.querySelector<HTMLButtonElement>('.settings-modal-close')!.click());
    const moves = container.querySelector<HTMLElement>('.scramble-moves')!;
    const original = moves.textContent;
    await act(async () => {
      for (const type of ['pointerdown', 'pointerup']) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperties(event, { pointerType: { value: 'touch' }, pointerId: { value: 1 }, button: { value: 0 } });
        moves.dispatchEvent(event);
      }
      moves.click();
    });
    await settle();
    expect(phase).toBe('idle');
    expect(saved()).toHaveLength(0);
    if (action === 'copy') expect(clipboard).toHaveBeenCalledWith(original);
    else expect(clipboard).not.toHaveBeenCalled();
    if (action === 'next') expect(container.querySelector('.scramble-moves')?.textContent).not.toBe(original);
    else expect(container.querySelector('.scramble-moves')?.textContent).toBe(original);
  });

  it.each([false, true])('routes the live cube, saved recap and full report (wide=%s)', async (wide) => {
    // JSDOM has no Worker. Compute the real notation on the test thread.
    vi.spyOn(reconstructionAnalyzer, 'subscribe').mockImplementation((input, publish) => {
      let active = true;
      void buildReconText(input.text).then(text => {
        if (active) publish({ text, reference: null, slotReference: null, status: 'complete' });
      });
      return () => { active = false; };
    });
    await act(async () => { wideViewport = wide; mediaListeners.forEach(fn => fn()); });
    expect(container.querySelector('[aria-label="Live 3D smart-cube state"]')).not.toBeNull();
    await act(async () => move('R', 1_000));
    expect(container.querySelector('[aria-label="Live 3D smart-cube state"]')?.textContent).toBe('R');
    await act(async () => options.onGyro?.({ w: 1, x: 0, y: 0, z: 0 }, 1_010));
    await act(async () => move('U', 2_000));
    expect(phase).toBe('running');
    await act(async () => options.onGyro?.({ w: Math.SQRT1_2, x: 0, y: Math.SQRT1_2, z: 0 }, 2_100));
    await act(async () => move("U'", 2_250));
    await act(async () => move("R'", 2_500));
    expect(saved()).toHaveLength(0);
    expect(phase).toBe('running');
    await act(async () => options.onSolved?.(2_500));
    await settle();
    expect(saved()).toHaveLength(1);
    expect(phase).toBe('stopped');
    expect(saved()[0]).toMatchObject({ timeMs: 500, scramble: 'R', device: { model: 'gan-v4', name: 'GAN16ui' },
      moves: [{ m: 'U', ts: 0 }, { m: "U'", ts: 250 }, { m: "R'", ts: 500 }] });
    const gyro = decodeGyroTrack(saved()[0].gyro!);
    expect(gyro?.map((sample) => sample.tMs)).toEqual([0, 100]);
    await act(async () => options.onSolved?.(2_500));
    await settle();
    expect(saved()).toHaveLength(1);
    await vi.waitFor(async () => {
      await settle();
      expect(document.querySelector(wide ? '.shell-recap' : '.timer-solve-detail-overlay')).not.toBeNull();
    });
    expect(container.querySelector('.timer-workspace > .shell-recap-rail .shell-recap') !== null).toBe(wide);
    expect(container.querySelector('.timer-view .shell-recap')).toBeNull();
    if (!wide) {
      expect(document.querySelector('.timer-solve-detail-overlay--full')).not.toBeNull();
      expect(container.querySelector('.app-shell--timer')).not.toBeNull();
      await act(async () => {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true }));
      });
      expect(phase).toBe('stopped');
      expect(saved()).toHaveLength(1);
    }
    expect(container.querySelector('.timer-workspace[data-recap-open]') !== null).toBe(wide);
    if (wide) {
      const timerNode = container.querySelector('.timing-surface');
      await act(async () => container.querySelector<HTMLButtonElement>('.shell-stat-rail')!.click());
      expect(container.querySelector('.shell-recap-rail')).toBeNull();
      expect(container.querySelector('.timer-workspace[data-recap-open]')).toBeNull();
      expect(container.querySelector('.timing-surface')).toBe(timerNode);
      await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button')!.click());
      await act(async () => { wideViewport = false; mediaListeners.forEach(fn => fn()); });
      expect(container.querySelector('.shell-recap-rail')).toBeNull();
      expect(container.querySelector('.timer-view .shell-recap')).toBeNull();
      await act(async () => { wideViewport = true; mediaListeners.forEach(fn => fn()); });
      await vi.waitFor(async () => { await settle(); expect(container.querySelector('.shell-recap-rail .shell-recap')).not.toBeNull(); }, { timeout: 5000 });
    }
    if (wide) await act(async () => container.querySelector<HTMLButtonElement>('.shell-recap-btn')!.click());
    await settle();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    await vi.waitFor(() => expect(document.body.textContent).toContain('Move stream (3)'), { timeout: 15_000 });
    expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe('#1');
    await vi.waitFor(async () => {
      await settle();
      expect(document.querySelector('[role="dialog"] .sml-diagram svg')).not.toBeNull();
    }, { timeout: 5_000 });
    if (wide) {
      await act(async () => document.querySelector<HTMLButtonElement>('[data-history-action-id="solve.detail.close"]')!.click());
    } else {
      // Wait for the actual full-detail entrance; BLE turns only dismiss after it is visible.
      await act(async () => { await new Promise(resolve => setTimeout(resolve, 300)); });
      await act(async () => { wideViewport = true; mediaListeners.forEach(fn => fn()); });
      await act(async () => { wideViewport = false; mediaListeners.forEach(fn => fn()); });
      await act(async () => move('U', 3_000));
      expect(document.querySelector('[role="dialog"]')).not.toBeNull();
      await act(async () => move("U'", 3_100));
      expect(phase).toBe('stopped');
      expect(saved()).toHaveLength(1);
    }
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
    if (!wide) expect(container.querySelector('.app-shell--timer')).not.toBeNull();

    // A second real attempt must be independent of the closed detail. Exercise
    // both the automatic recap entry and the actual history row activation.
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button')!.click());
    await settle();
    await act(async () => move('F', 4_000));
    expect(phase).toBe('ready');
    await act(async () => move('U', 5_000));
    expect(phase).toBe('running');
    await act(async () => move("U'", 5_250));
    await act(async () => move("F'", 5_500));
    await act(async () => options.onSolved?.(5_500));
    await settle();
    expect(saved()).toHaveLength(2);
    expect(saved()[1]).toMatchObject({ timeMs: 500, scramble: 'F' });
    expect(saved()[1].id).not.toBe(saved()[0].id);
    await vi.waitFor(async () => {
      await settle();
      expect(document.querySelector(wide ? '.shell-recap' : '.timer-solve-detail-overlay')).not.toBeNull();
    });
    if (wide) await act(async () => container.querySelector<HTMLButtonElement>('.shell-recap-btn')!.click());
    await settle();
    expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe('#2');
    await act(async () => backListener?.());
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
    if (!wide) {
      expect(container.querySelector('.app-shell--timer')).not.toBeNull();
      await act(async () => container.querySelector<HTMLButtonElement>('.shell-stat-rail')!.click());
    }
    const firstRow = Array.from(container.querySelectorAll<HTMLButtonElement>('.timer-history-row'))
      .find((row) => row.querySelector('.idx')?.textContent === '1')!;
    await act(async () => firstRow.click());
    await settle();
    expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe('#1');
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 300)); });
    await act(async () => move('U', 6_000));
    await act(async () => move("U'", 6_100));
    expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe('#1');
  }, 30_000);

  it('cancels pending preparation on disconnect and does not start on a stray post-disconnect turn', async () => {
    await act(async () => move('R', 1_000));
    expect(phase).toBe('ready');
    await act(async () => setRadio({ ...radio, phase: 'idle', deviceName: '', facelets: '' }));
    expect(phase).toBe('idle');
    now = 2_000;
    await act(async () => options.onMove('U', 2_000, cubeMove(cubeMove(SOLVED_3X3, 'R'), 'U')));
    await act(async () => options.onSolved?.(2_500));
    await settle();
    expect(saved()).toHaveLength(0);
    expect(phase).toBe('idle');
    expect(container.querySelector('.shell-recap')).toBeNull();
  });
});

const expectExternalStartBlocked = async () => {
  expect(stackmatListeners.size).toBeGreaterThan(0);
  await act(async () => { for (const listener of stackmatListeners) listener({ state: 'RUNNING' }); });
  expect(phase).toBe('idle');
  await act(async () => { for (const listener of stackmatListeners) listener({ state: 'STOPPED', solveTime: 20 }); });
  await settle();
  expect(saved()).toHaveLength(0);
};

it.each([{ timingEnabled: false }, { manualInput: true }])('rejects external starts with %o', async settings => {
  const data = memory.data as TimerStoreData;
  data.settings = { ...data.settings, ...settings };
  await act(async () => root.render(<App key="blocked" host={host} />));
  await settle();
  await expectExternalStartBlocked();
});

it.each(['menu', 'shell mouse', 'iframe mouse'])('navigates the active desktop account document with %s', async input => {
  let command!: Parameters<NonNullable<InstalledAppHost['listenDesktopNavigation']>>[1];
  await act(async () => root.render(<App host={{ ...host, getNetworkStatus: async () => true,
    listenDesktopNavigation: async (_, cb) => {
      command = cb;
      return { remove: async () => undefined };
    },
    useAuth: () => ({ ...host.useAuth('en'), issueWebSessionTicket: async () => ({ ticket: 'a'.repeat(43), expiresIn: 90 }),
      session: { token: 'test-session', user: {
        uid: 7, wcaId: null, name: 'Test', avatar: '', avatarSource: 'auto', avatarPreset: null, isAdmin: false,
      } } }),
  }} />));
  await act(async () => command('account'));
  await waitForAccountHome();
  await act(async () => container.querySelector<HTMLButtonElement>('.installed-account-membership')!.click());
  const activeFrame = () => container.querySelector<HTMLIFrameElement>('.web-surface--account:not([hidden]) iframe');
  const frame = activeFrame()!;
  const origin = new URL(frame.src).origin;
  const post = vi.spyOn(frame.contentWindow!, 'postMessage');
  const send = (data: object, from = origin) => act(async () => window.dispatchEvent(new MessageEvent('message', {
    origin: from, source: frame.contentWindow, data,
  })));
  const navigation = { type: 'cuberoot:mobile:navigation', surface: 'account', href: frame.src };
  await send({ ...navigation, depth: 1 });
  const backMessage = { type: 'cuberoot:desktop:tools-input', command: 'back' };
  const back = () => input === 'menu' ? act(async () => command('back'))
    : input === 'iframe mouse' ? send(backMessage)
      : act(async () => window.dispatchEvent(new MouseEvent('mouseup', { button: 3 })));
  await back();
  expect(post).toHaveBeenCalledWith({ type: 'cuberoot:mobile:back', surface: 'account' }, origin);
  await send({ ...navigation, depth: 0 });
  await send(backMessage, 'https://example.com');
  expect(activeFrame()).toBe(frame);
  await act(async () => command('refresh'));
  expect(post).toHaveBeenCalledWith({ type: 'cuberoot:desktop:reload-tool' }, origin);
  await back();
  expect(activeFrame()).toBeNull();
});

it.each([false, true])('keeps desktop assistant refresh in the active document and respects restrictions (%s)', async restricted => {
  let command!: Parameters<NonNullable<InstalledAppHost['listenDesktopNavigation']>>[1];
  await act(async () => root.render(<App host={{ ...host,
    getNetworkStatus: async () => true, deferToolsUntilOpened: true, generativeAiDisabled: restricted,
    listenDesktopNavigation: async (_, cb) => {
      command = cb;
      return { remove: async () => undefined };
    },
  }} />));
  await act(async () => command('chat'));
  const activeFrame = () => container.querySelector<HTMLIFrameElement>('.web-surface:not([hidden]) iframe');
  if (restricted) {
    expect(activeFrame()).toBeNull();
    expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toBe('Timer');
    return;
  }
  const frame = activeFrame()!;
  expect(new URL(frame.src).pathname).toBe('/en/chat');
  await act(async () => window.dispatchEvent(new MessageEvent('message', {
    origin: 'https://cuberoot.me', source: frame.contentWindow,
    data: { type: 'cuberoot:mobile:navigation', surface: 'tools', href: frame.src, depth: 0 },
  })));
  const post = vi.spyOn(frame.contentWindow!, 'postMessage');
  await act(async () => command('refresh'));
  expect(post).toHaveBeenCalledWith({ type: 'cuberoot:desktop:refresh-chat' }, 'https://cuberoot.me');
  expect(activeFrame()).toBe(frame);
});

it.each(['escape', 'dismiss', 'back'])('returns desktop search focus to the original control on %s', async close => {
  let command!: Parameters<NonNullable<InstalledAppHost['listenDesktopNavigation']>>[1];
  await act(async () => root.render(<App host={{ ...host, listenDesktopNavigation: async (_, cb) => {
    command = cb;
    return { remove: async () => undefined };
  } }} />));
  const trigger = container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!;
  trigger.focus();
  expect(document.activeElement).toBe(trigger);
  await act(async () => command('search'));
  const overlay = container.querySelector<HTMLElement>('.navigation-search-overlay:not([hidden])')!;
  const iframe = overlay.querySelector('iframe')!;
  iframe.focus();
  expect(document.activeElement).toBe(iframe);
  await act(async () => command('search'));
  await act(async () => {
    if (close === 'escape') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    else if (close === 'back') backListener?.();
    else overlay.click();
  });
  expect(overlay.hidden).toBe(true);
  expect(document.activeElement).toBe(trigger);
});

it('pauses timer inputs for desktop search and refuses search during an attempt', async () => {
  let command!: Parameters<NonNullable<InstalledAppHost['listenDesktopNavigation']>>[1];
  await act(async () => root.render(<App host={{ ...host, listenDesktopNavigation: async (_, cb) => {
    command = cb;
    return { remove: async () => undefined };
  } }} />));
  const scramble = await displayedScramble();
  const overlay = () => document.querySelector('.navigation-search-overlay:not([hidden])');
  await act(async () => command('search'));
  expect(overlay()).not.toBeNull();
  await expectExternalStartBlocked();
  await act(async () => move(scramble, 1100));
  await act(async () => move('U', 1200));
  expect(phase).toBe('idle');
  await act(async () => move("U'", 1250));
  await act(async () => move(scramble + "'", 1270));
  await act(async () => backListener?.());
  expect(overlay()).toBeNull();
  await act(async () => move(scramble, 1300));
  expect(phase).toBe('ready');
  await act(async () => move('U', 1400));
  expect(phase).toBe('running');
  await act(async () => command('search'));
  expect(overlay()).toBeNull();
  expect(phase).toBe('running');
});

it('records one exact Stackmat reading with its starting scramble and keeps the panel reset-free', async () => {
  await act(async () => setRadio({...radio, phase: 'idle', deviceName: ''}));
  await act(async () => container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
  const item = [...container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find(button => button.textContent?.includes('Stackmat'))!;
  await act(async () => item.click());
  const dialog = document.querySelector<HTMLElement>('.stackmat-modal')!;
  expect(dialog).not.toBeNull();
  expect(dialog.textContent).not.toContain('Reset cube');
  expect(dialog.textContent).toContain('Stop listening');
  await expectExternalStartBlocked();
  await act(async () => backListener?.());
  expect(document.querySelector('.stackmat-modal')).toBeNull();
  await act(async () => { for(const listener of stackmatListeners) listener({state:'RUNNING'}); });
  expect(phase).toBe('running');
  await pressKey('Escape');
  expect(phase).toBe('running');
  await act(async () => { for(const listener of stackmatListeners) listener({state:'STOPPED',solveTime:12345}); });
  await settle();
  await act(async () => { for(const listener of stackmatListeners) listener({state:'STOPPED',solveTime:12345}); });
  await settle();
  expect(saved()).toHaveLength(1);
  expect(saved()[0]).toMatchObject({timeMs:12345, penalty:'ok', event:'333', scramble:'R'});
});

it('lets Stackmat stop a solve while the connected cube supplies the replay', async () => {
  const disconnect = vi.fn(async () => undefined);
  await act(async () => setRadio({ ...radio, disconnect }));
  await act(async () => move('R', 1_100));
  expect(phase).toBe('ready');
  await act(async () => container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
  const item = [...container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find(button => button.textContent?.includes('Stackmat'))!;
  await act(async () => item.click());
  expect(disconnect).not.toHaveBeenCalled();
  expect(phase).toBe('idle');

  await act(async () => backListener?.());
  const emit = async (event: ExternalTimerEvent) => act(async () => {
    for (const listener of stackmatListeners) listener(event);
  });
  now = 2_000;
  await emit({ state: 'RUNNING' });
  await act(async () => {
    options.onGyro?.({ w: 1, x: 0, y: 0, z: 0 }, 2_100);
    move("R'", 2_300);
    options.onSolved?.(2_300);
  });
  expect(phase).toBe('running');
  expect(saved()).toHaveLength(0);

  await emit({ state: 'STOPPED', solveTime: 1_234 });
  await settle();
  expect(saved()).toHaveLength(1);
  expect(saved()[0]).toMatchObject({
    timeMs: 1_234, scramble: 'R', moves: [{ m: "R'", ts: 300 }],
    device: { model: 'gan-v4', name: 'GAN16ui' }, gyro: expect.any(String),
    stageSegments: { solvedMs: 1_234 },
  });
});

it('blocks cube starts in full statistics and Back closes the dialog before history', async () => {
  await act(async () => { wideViewport = true; mediaListeners.forEach(fn => fn()); });
  await act(async () => container.querySelector<HTMLButtonElement>('.shell-stat-rail')!.click());
  const view = [...container.querySelectorAll<HTMLButtonElement>('.shell-panel-tabs [role="radio"]')].find(button => button.textContent === 'Stats')!;
  await act(async () => view.click());
  const full = await vi.waitFor(() => {
    const btn = [...container.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'Full stats');
    expect(btn).toBeDefined();
    return btn!;
  });
  await act(async () => full.click());
  await vi.waitFor(() => expect(document.querySelector('.stats-modal')).not.toBeNull());
  await act(async () => move('R',1_100));
  await act(async () => move('U',2_000));
  expect(phase).not.toBe('running');
  expect(saved()).toHaveLength(0);
  await act(async () => backListener?.());
  expect(document.querySelector('.stats-modal')).toBeNull();
  expect(container.querySelector('.history-view')).not.toBeNull();
});

it('opens a tool from the gear, blocks cube starts, and routes Back through its nested picker', async () => {
  expect(container.querySelector('.more-menu-btn')).toBeNull();
  await act(async () => container.querySelector<HTMLButtonElement>('.timer-solo-topbar .settings-popover-trigger')!.click());
  await expectExternalStartBlocked();
  const scrambleBtn = document.querySelector<HTMLButtonElement>('.settings-category-button[data-category="scramble"]')!;
  await act(async () => scrambleBtn.click());
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('.timer-settings-action')].find(button => button.textContent === 'Bulk scrambles')!.click());
  await vi.waitFor(async () => { await settle(); expect(document.querySelector('.bulk-scramble-modal')).not.toBeNull(); });
  expect(document.querySelector('.settings-modal')).toBeNull();
  expect(container.querySelector('.timer-solo-main')).not.toBeNull();
  expect(container.querySelector('.primary-nav [aria-current="page"]')?.getAttribute('aria-label')).toContain('Timer');
  await act(async () => move('R', 1_100));
  await act(async () => move('U', 2_000));
  expect(phase).not.toBe('running');
  await act(async () => document.querySelector<HTMLButtonElement>('.bulk-scramble-modal .pp-trigger')!.click());
  await act(async () => backListener?.());
  expect(document.querySelector('.bulk-scramble-modal [role="menu"]')).toBeNull();
  expect(document.querySelector('.bulk-scramble-modal')).not.toBeNull();
  await act(async () => backListener?.());
  expect(document.querySelector('.bulk-scramble-modal')).toBeNull();
  expect(container.querySelector('.timer-solo-main')).not.toBeNull();
});

it.each(['.pp-trigger', '.timer-scramble-source-trigger', '.shell-device-center-trigger', '.shell-players-select .compact-select-trigger'])(
  'blocks smart cube and external starts while the iOS menu is open on %s', async selector => {
    let dismiss!: () => void;
    const menu = vi.fn(() => new Promise<undefined>(resolve => { dismiss = () => resolve(undefined); }));
    await act(async () => root.render(<App host={{ ...host, nativeTimerEventMenu: menu }} />));
    const scramble = await displayedScramble();
    const inSettings = selector.startsWith('.shell-players-select');
    if (inSettings) await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Settings"]')!.click());
    const button = document.querySelector<HTMLButtonElement>(selector + '.timer-native-menu-trigger')!;
    await act(async () => { button.click(); button.click(); });
    expect(menu).toHaveBeenCalledTimes(1);
    for (const type of ['keydown', 'keyup']) {
      const shortcut = new KeyboardEvent(type, { code: 'KeyF', key: 'f', cancelable: true, bubbles: true });
      expect(button.dispatchEvent(shortcut)).toBe(false);
    }
    await act(async () => move(scramble, 1100));
    await act(async () => move('U', 1200));
    expect(phase).toBe('idle');
    expect(stackmatListeners.size).toBeGreaterThan(0);
    await act(async () => { for (const listener of stackmatListeners) listener({ state: 'RUNNING' }); });
    expect(phase).toBe('idle');
    await act(async () => move("U'", 1250));
    await act(async () => move(scramble + "'", 1270));
    await act(async () => dismiss());
    if (inSettings) await act(async () => document.querySelector<HTMLButtonElement>('.settings-modal-close')!.click());
    await act(async () => move(scramble, 1300));
    expect(phase).toBe('ready');
    await act(async () => move('U', 1400));
    expect(phase).toBe('running');
  },
);

it('pauses automatic starts while the shared device menu is open and resumes on dismissal', async () => {
  const scramble = await displayedScramble();
  const trigger = container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!;
  await act(async () => trigger.click());
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  await act(async () => move(scramble, 1100));
  await act(async () => move('U', 1200));
  expect(phase).toBe('idle');
  await expectExternalStartBlocked();
  await act(async () => move("U'", 1250));
  await act(async () => move(scramble + "'", 1270));
  await act(async () => trigger.click());
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  await act(async () => move(scramble, 1300));
  expect(phase).toBe('ready');
  await act(async () => move('U', 1400));
  expect(phase).toBe('running');
});
