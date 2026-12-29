// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { resolveWorkspacePath } from '../../../scripts/resolve-workspace-path.mjs';
import { join, resolve } from 'node:path';
import { createTimerStoreData, type TimerStoreData } from '@cuberoot/shared/timer';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { normalizeHexColor, readSystemAppearance } from './system-appearance';
import type { InstalledAppHost, InstalledAppSmartCube, SystemAppearanceState } from './platform';

const memory = vi.hoisted(() => ({ data: undefined as unknown }));
vi.mock('./data/timer-repository', async (original) => ({
  ...await original<typeof import('./data/timer-repository')>(),
  IndexedDbTimerStoreDriver: class {
    async read() { return structuredClone(memory.data); }
    async readRecovery() { return undefined; }
    async write(data: TimerStoreData) { memory.data = structuredClone(data); }
    async writeWithRecovery(data: TimerStoreData) { memory.data = structuredClone(data); }
  },
}));

describe('installed app native feel polish', () => {
  let root: Root;
  let container: HTMLDivElement;
  let backListener: (() => void) | null;
  let haptics: string[];
  let syncedAppearances: SystemAppearanceState[];

  const createHost = (overrides: Partial<InstalledAppHost> = {}): InstalledAppHost => ({
    addBackButtonListener: async (listener) => {
      backListener = listener;
      return { remove: async () => { if (backListener === listener) backListener = null; } };
    },
    addNetworkListener: async () => ({ remove: async () => undefined }),
    getNetworkStatus: async () => false,
    isInstalled: () => true,
    openExternal: async () => undefined,
    print: async () => undefined,
    writeClipboardText: async () => undefined,
    syncSystemAppearance: (state) => { syncedAppearances.push(state); },
    triggerHaptic: (kind) => { haptics.push(kind); },
    useAuth: () => ({
      busy: false, error: false, accountReadError: false, loading: false, session: null,
      login: async () => undefined, logout: async () => undefined,
      issueWebSessionTicket: async () => { throw new Error('offline'); },
      installCredentialSession: async () => false,
      refreshAccountSession: async () => undefined,
      retryAccountRead: async () => undefined,
    }),
    useSmartCube: () => {
      const [state] = useState<InstalledAppSmartCube>(() => ({
        connect: async () => 'GAN16ui', disconnect: async () => undefined,
        deviceName: '', facelets: '', lastMove: '', phase: 'idle',
      }));
      return state;
    },
    useTimerEffects: () => undefined,
    version: '1.0.8',
    ...overrides,
  });

  beforeEach(() => {
    backListener = null;
    haptics = [];
    syncedAppearances = [];
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
    Object.defineProperty(document, 'adoptedStyleSheets', { configurable: true, writable: true, value: [] });
    vi.stubGlobal('CSSStyleSheet', class { replaceSync() {} });
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })));
    localStorage.clear();
    const data = createTimerStoreData(Date.now(), 'test-session', 'en');
    data.settings = { ...data.settings, event: '333', language: 'en', showCubePreview: false };
    memory.data = data;
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    vi.useRealTimers();
    await act(async () => root.unmount());
    container.remove();
    Reflect.deleteProperty(document, 'adoptedStyleSheets');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('replaces window.confirm on reset defaults, supports back dismissal, and emits haptics', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await act(async () => root.render(<App host={createHost()} />));
    await act(async () => { await new Promise(done => setTimeout(done, 40)); });

    // Switch primary tab triggers selection haptic
    const meTab = container.querySelector<HTMLButtonElement>('.primary-nav button[data-destination="account"]')!;
    await act(async () => meTab.click());
    expect(haptics).toContain('selection');

    // Open Appearance settings from Account home and verify compliance footer links are preserved
    const settingsBtn = await vi.waitFor(() => {
      const btn = [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
        .find(item => item.textContent?.trim() === 'Settings');
      expect(btn).toBeDefined();
      return btn!;
    });
    await act(async () => settingsBtn.click());
    await vi.waitFor(() => expect(container.querySelector('.app-appearance-settings-footer')?.textContent).toContain('User agreement'));
    expect(container.querySelector('.app-appearance-settings-footer')?.textContent).toContain('Privacy');
    expect(container.querySelector('.app-appearance-settings-footer')?.textContent).toContain('1.0.8');

    // Return to Timer and open Timer settings -> verify Reset defaults lives in the header bar
    // and Advanced no longer contains legacy Account / Full website / Privacy blocks
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Back"]')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[data-destination="timer"]')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Settings"]')!.click());
    const resetBtn = await vi.waitFor(() => {
      const btn = document.querySelector<HTMLButtonElement>('.settings-modal-head .settings-global-reset .reset-defaults-btn');
      expect(btn).not.toBeNull();
      return btn!;
    });
    const advancedTab = [...document.querySelectorAll<HTMLButtonElement>('.settings-category-button')]
      .find(btn => btn.textContent?.includes('Advanced'))!;
    await act(async () => advancedTab.click());
    const advancedMain = document.querySelector('.settings-main')?.textContent ?? '';
    expect(advancedMain).not.toContain('Full website');
    expect(advancedMain).not.toContain('Open cuberoot.me');
    expect(advancedMain).not.toContain('Privacy');
    expect(document.querySelector('.settings-main .reset-defaults-btn')).toBeNull();
    await act(async () => resetBtn!.click());

    expect(confirmSpy).not.toHaveBeenCalled();
    const dialog = document.querySelector('[role="alertdialog"]');
    expect(dialog).not.toBeNull();
    expect(haptics).toContain('warning');

    // Back button dismisses the confirmation dialog cleanly
    await act(async () => backListener?.());
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it('syncs resolved system appearance tokens and theme-color metadata', async () => {
    await act(async () => root.render(<App host={createHost()} />));
    await act(async () => { await new Promise(done => setTimeout(done, 50)); });
    expect(syncedAppearances.length).toBeGreaterThan(0);
    const latest = syncedAppearances[syncedAppearances.length - 1];
    expect(latest.dark).toBe(false);
    expect(latest.background).toMatch(/^#[0-9a-f]{6}$/);
    const meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-app-theme]');
    expect(meta?.content).toBe(latest.background);
  });

  it('preloads tools first and then preloads competition gently without blocking first paint', async () => {
    await act(async () => root.render(
      <App host={createHost({ getNetworkStatus: async () => true, toolsPreloadDelayMs: 220 })} />,
    ));
    expect(container.querySelector('iframe')).toBeNull();
    await act(async () => { await new Promise(done => setTimeout(done, 320)); });
    const toolsFrame = container.querySelector<HTMLIFrameElement>('.web-surface[aria-label="Tools"] iframe');
    expect(toolsFrame?.src).toBe('https://cuberoot.me/en');
    expect(container.querySelector('.web-surface[aria-label="Competitions"] iframe')).toBeNull();

    // Mark tools ready; competition preloads shortly after while staying hidden in the background
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'https://cuberoot.me',
        source: toolsFrame!.contentWindow,
        data: { type: 'cuberoot:mobile:navigation', surface: 'tools', href: toolsFrame!.src, depth: 0 },
      }));
    });
    await act(async () => { await new Promise(done => setTimeout(done, 320)); });
    const compFrame = container.querySelector<HTMLIFrameElement>('.web-surface[aria-label="Competitions"] iframe');
    expect(compFrame?.src).toBe('https://cuberoot.me/en/wca/comp');
    expect(compFrame?.closest<HTMLElement>('.web-surface')?.hidden).toBe(true);
  });

  it('keeps slow Windows entries alive and retries each failed preload only once', async () => {
    vi.useFakeTimers();
    await act(async () => root.render(
      <App host={createHost({ nativePlatform: 'windows', getNetworkStatus: async () => true, toolsPreloadDelayMs: 20 })} />,
    ));
    const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
    await tick(50);
    await tick(2000);
    const frames = () => Array.from(container.querySelectorAll<HTMLIFrameElement>('.web-surface[data-warm-page][hidden] iframe'));
    const initial = frames();
    expect(initial).toHaveLength(3);
    await act(async () => container.querySelector<HTMLButtonElement>('.chat-navigation-icon')!.closest('button')!.click());
    await act(async () => { initial.forEach(frame => frame.dispatchEvent(new Event('load'))); });
    await tick(24000);
    expect(initial.every(frame => frame.isConnected)).toBe(true);
    expect(container.querySelector('.web-surface [role=alert]')).toBeNull();
    await tick(6100);
    expect(initial.every(frame => !frame.isConnected)).toBe(true);
    const retried = Array.from(container.querySelectorAll('.web-surface iframe'));
    expect(retried).toHaveLength(3);
    await tick(31000);
    expect(retried.every(frame => frame.isConnected)).toBe(true);
    expect(container.querySelector('.web-surface:not([hidden]) [role=alert]')).toBeTruthy();
  });

  it('keeps both tools and competition deferred on privacy-gated hosts', async () => {
    await act(async () => root.render(
      <App host={createHost({ getNetworkStatus: async () => true, deferToolsUntilOpened: true, toolsPreloadDelayMs: 60 })} />,
    ));
    await act(async () => { await new Promise(done => setTimeout(done, 240)); });
    expect(container.querySelectorAll('iframe')).toHaveLength(0);
  });

  it('hides duplicate landing auth/membership controls and website footer ONLY when embedded in the installed app', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/embedded-layout.css'), 'utf8');
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(stripped).toContain('.landing-auth-btn');
    expect(stripped).toContain('.landing-membership-icon');
    expect(stripped).toContain('.landing-footer-layout');
    expect(stripped).toContain('-webkit-tap-highlight-color: transparent');
    // Shift-left guard: embedded-layout.css is imported globally by client/app/globals.css,
    // so hiding landing auth/membership/footer or setting overscroll-behavior-y: contain
    // MUST be gated by an installed/embedded/native root attribute so the standalone website is untouched.
    const splitTopLevelSelectors = (raw: string): string[] => {
      const parts: string[] = [];
      let depth = 0;
      let start = 0;
      for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        if (ch === '(') depth++;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        else if (ch === ',' && depth === 0) {
          parts.push(raw.slice(start, i).trim());
          start = i + 1;
        }
      }
      parts.push(raw.slice(start).trim());
      return parts.filter(Boolean);
    };
    const rules = stripped.match(/[^{}@]+\{[^{}]+\}/g) ?? [];
    for (const rule of rules) {
      const [selectorPart, bodyPart] = rule.split('{');
      if (!selectorPart || !bodyPart) continue;
      const hidesLandingChrome = /display\s*:\s*none/.test(bodyPart)
        && /(\.landing-auth-btn|\.landing-membership-icon|\.landing-footer-layout)/.test(selectorPart)
        && !/\.landing-auth-btn\.is-login\s*>\s*span/.test(selectorPart);
      const blocksOverscroll = /overscroll-behavior-y\s*:\s*contain/.test(bodyPart);
      if (hidesLandingChrome || blocksOverscroll) {
        for (const selector of splitTopLevelSelectors(selectorPart)) {
          expect(selector).toMatch(/data-(?:installed|embedded|native)-/);
        }
      }
    }
  });

  it('prevents regressions back to browser confirm/alert or legacy Android AlertDialog', () => {
    const walk = (dir: string, exts: string[]): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walk(full, exts));
        else if (exts.some(ext => entry.name.endsWith(ext)) && !entry.name.includes('.test.')) out.push(full);
      }
      return out;
    };
    const uiFiles = walk(resolve(process.cwd(), 'src'), ['.ts', '.tsx']);
    const badUi = uiFiles.filter(file => /\bwindow\.(confirm|alert)\b/.test(readFileSync(file, 'utf8')));
    expect(badUi).toEqual([]);
  });

  it('opens mobile option bottom sheet with drag handle on narrow viewports and eliminates raw core settings selects', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width: 640px'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    await act(async () => root.render(<App host={createHost()} />));
    await act(async () => { await new Promise(done => setTimeout(done, 40)); });

    // Open Settings from Account home and tap Appearance -> opens mobile bottom sheet
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[data-destination="account"]')!.click());
    const settingsBtn = await vi.waitFor(() => {
      const btn = [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
        .find(item => item.textContent?.trim() === 'Settings');
      expect(btn).toBeDefined();
      return btn!;
    });
    await act(async () => settingsBtn.click());
    const appearanceTrigger = await vi.waitFor(() => {
      const btn = container.querySelector<HTMLButtonElement>('[aria-label="Appearance"].compact-select-trigger');
      expect(btn).not.toBeNull();
      return btn!;
    });
    expect(container.querySelector('select')).toBeNull();
    await act(async () => appearanceTrigger.click());
    expect(document.querySelector('.compact-select-sheet-overlay')).not.toBeNull();
    expect(document.querySelector('.compact-select-sheet .timer-sheet-handle')).not.toBeNull();

    // Dragging the mobile bottom sheet partway down and releasing continues smoothly from the dragged offset without snapping back up
    const sheet = document.querySelector<HTMLElement>('.compact-select-sheet')!;
    const animateCalls: Array<{ target: Element; frames: Keyframe[]; options?: KeyframeAnimationOptions }> = [];
    const originalAnimate = HTMLElement.prototype.animate;
    const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { return this === sheet ? 400 : 0; } });
    HTMLElement.prototype.animate = function mockAnimate(frames: Keyframe[] | PropertyIndexedKeyframes | null, options?: number | KeyframeAnimationOptions) {
      if (Array.isArray(frames)) {
        animateCalls.push({ target: this, frames, options: typeof options === 'object' ? options : undefined });
      }
      return { playState: 'finished', cancel() {}, finished: Promise.resolve() } as unknown as Animation;
    };
    try {
      const makeTouch = (type: string, clientY: number) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'touches', { value: type === 'touchend' ? [] : [{ clientX: 200, clientY }] });
        return event;
      };
      await act(async () => {
        sheet.dispatchEvent(makeTouch('touchstart', 300));
        sheet.dispatchEvent(makeTouch('touchmove', 460));
      });
      expect(sheet.style.translate).toBe('0 160px');
      await act(async () => {
        sheet.dispatchEvent(makeTouch('touchend', 460));
      });
      const panelExit = animateCalls.find(call => call.target === sheet);
      expect(panelExit).toBeDefined();
      expect(panelExit!.frames[0]).toMatchObject({ translate: '0 160px' });
      expect(panelExit!.frames[1]).toMatchObject({ translate: '0 424px' });
      expect(panelExit!.options?.easing).toBe('cubic-bezier(0.22, 1, 0.36, 1)');
    } finally {
      HTMLElement.prototype.animate = originalAnimate;
      if (originalOffsetHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight);
    }

    // Appearance rows have no horizontal divider lines, matching the website settings panel,
    // and mobile bottom sheets suppress the desktop-only leading checkmark to prevent double checkmarks
    const appearanceCss = readFileSync(resolve(process.cwd(), 'src/app-appearance-settings.css'), 'utf8');
    expect(appearanceCss).not.toContain('box-shadow: 0 -0.5px 0');
    expect(appearanceCss).not.toMatch(/\.app-appearance-settings-language\s*\{[^}]*border-bottom:/);
    expect(appearanceCss).toMatch(/\.compact-select-popup\.compact-select-sheet\.accent-color-menu\s+\.accent-color-check\s*\{\s*display:\s*none;\s*\}/);
    expect(appearanceCss).toContain('.accent-color-menu:not(.compact-select-sheet) .compact-select-option.active');

    // Verify AppearanceSettings and unified timer settings pickers stay free of raw <select> dropdowns
    expect(readFileSync(resolve(process.cwd(), 'src/AppearanceSettings.tsx'), 'utf8')).not.toMatch(/<select\b/);
    // Verify leftover App Appearance shortcut is not rendered inside Timer Settings
    const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSource).not.toContain('copy.appAppearance');
    expect(appSource).not.toMatch(/<TimerPlayersSelect[\s\S]*?ariaLabel=\{copy\.onePlayer\}/);
    const battleSource = readFileSync(resolve(process.cwd(), 'src/BattleModes.tsx'), 'utf8');
    expect(battleSource).not.toMatch(/<TimerPlayersSelect[\s\S]*?ariaLabel=\{copy\.onePlayer\}/);

    const timerUiSrc = resolve(process.cwd(), '../..', resolveWorkspacePath('@cuberoot/timer-ui'), 'src');
    const unifiedSheetFiles = [
      'TimerTimingSettingsSections.tsx',
      'TimerChrome.tsx',
      'TimerTrainingSettings.tsx',
      'stackmat/TimerDisplayModeSetting.tsx',
      'TimerBattleSettings.tsx',
      'TimerBattleSourceSettings.tsx',
      'TimerSolveDetailModal.tsx',
      'TimerScramble222Config.tsx',
      'TimerByStepsConfig.tsx',
      'TimerWcaSourceConfig.tsx',
      'wca-competition-filters.tsx',
      'external/StackmatModal.tsx',
      'TimerDifficultyEditor.tsx',
      'TimerBldHelperModal.tsx',
      'TimerDrillPicker.tsx',
      'TimerSoundSettings.tsx',
      'TimerSmartCubeSettingsFields.tsx',
      'TimerColorNeutralSetting.tsx',
      'TimerScrambleClickActionSetting.tsx',
      'TimerFontPicker.tsx',
      'TimerRollingStatsPicker.tsx',
      'CubeOrientationSelect.tsx',
    ];
    for (const rel of unifiedSheetFiles) {
      const code = readFileSync(join(timerUiSrc, rel), 'utf8');
      expect(code, `${rel} must not use raw <select>`).not.toMatch(/<select\b/);
      expect(code, `${rel} must enable mobileSheet on CompactSelect`).toContain('mobileSheet');
    }
    expect(readFileSync(join(timerUiSrc, 'workspace/DailyStatsPanel.tsx'), 'utf8')).not.toMatch(/<select\b/);
    expect(readFileSync(join(timerUiSrc, 'TimerTimingSettingsSections.tsx'), 'utf8')).not.toContain('LiquidGlassChips');

    // Return to Timer and open Smart Cube popover -> bottom navigation must remain visible
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Back"]')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[data-destination="timer"]')!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    const nav = container.querySelector<HTMLElement>('.primary-nav')!;
    expect(nav.getAttribute('aria-hidden')).toBeNull();
    expect(nav.hasAttribute('inert')).toBe(false);
  });

  it('never syncs stale light/dark status-bar background across async ViewTransition theme switches', async () => {
    const originalStartViewTransition = document.startViewTransition;
    let pendingCommit: (() => void) | null = null;
    document.startViewTransition = ((cb: () => void) => {
      pendingCommit = cb;
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
        updateCallbackDone: Promise.resolve(),
        skipTransition: () => {},
        types: new Set<string>(),
      };
    }) as unknown as Document['startViewTransition'];
    document.body.style.setProperty('--background', '#fafafa');
    try {
      await act(async () => root.render(<App host={createHost()} />));
      await act(async () => { await new Promise(done => setTimeout(done, 40)); });
      syncedAppearances = [];

      // Open Settings and switch from System (light) to Dark while startViewTransition defers DOM commit
      await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[data-destination="account"]')!.click());
      const settingsBtn = [...container.querySelectorAll<HTMLButtonElement>('.installed-account-action')]
        .find(btn => btn.textContent?.trim() === 'Settings')!;
      await act(async () => settingsBtn.click());
      await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Appearance"].compact-select-trigger')!.click());
      const darkOption = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
        .find(el => el.textContent?.trim() === 'Dark')!;
      await act(async () => darkOption.click());
      // Let rAF fire BEFORE ViewTransition commit runs: must not sync dark=true with light #fafafa
      await act(async () => { await new Promise(done => setTimeout(done, 30)); });
      expect(syncedAppearances.some(s => s.dark && s.background === '#fafafa')).toBe(false);

      // Now commit the ViewTransition (and simulate CSS dark background token taking effect)
      document.body.style.setProperty('--background', '#000000');
      await act(async () => pendingCommit?.());
      expect(syncedAppearances.length).toBeGreaterThan(0);
      expect(syncedAppearances[syncedAppearances.length - 1]).toMatchObject({ dark: true, background: '#000000' });

      // Direct luminance guard: even if DOM still reports light #fafafa for dark=true, readSystemAppearance refuses mismatch
      document.body.style.setProperty('--background', '#fafafa');
      expect(readSystemAppearance(true).background).toBe('#000000');
      document.body.style.setProperty('--background', '#000000');
      expect(readSystemAppearance(false).background).toBe('#fafafa');

      // Also verifies oklab/srgb color resolution used in soft-contrast mode
      expect(normalizeHexColor('color(srgb 0 0 0)', '#123456')).toBe('#000000');
      expect(normalizeHexColor('oklab(1 0 0)', '#123456')).toBe('#ffffff');
    } finally {
      document.body.style.removeProperty('--background');
      document.startViewTransition = originalStartViewTransition;
    }
  });

  it('shows a unified two-card guest Account home and opens Sign in as a dedicated backable subpage', async () => {
    vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
    await act(async () => root.render(<App host={createHost({ floatingNavigation: 'draggable' })} />));
    await act(async () => { await new Promise(done => setTimeout(done, 40)); });
    const shell = container.querySelector('.app-shell')!;

    // Switching to Me while signed out lands on the unified 2-card home (not auto-redirected to the raw sign-in form)
    await act(async () => container.querySelector<HTMLButtonElement>('.primary-nav button[data-destination="account"]')!.click());
    expect(container.querySelector('.installed-account h1')?.textContent).toBe('My account');
    expect(container.querySelector('.installed-account-guest')).not.toBeNull();
    expect(container.querySelector('.installed-account-signin')).toBeNull();
    expect(container.querySelector('.installed-account-actions')).not.toBeNull();
    expect(shell.hasAttribute('data-navigation-covered')).toBe(false);

    // Tapping Sign in / Register pushes the dedicated Sign in subpage with a back button, hides floating nav, and removes the duplicate action card
    const cta = container.querySelector<HTMLButtonElement>('.installed-account-signin-cta')!;
    await act(async () => cta.click());
    expect(container.querySelector('.installed-account h1')?.textContent).toBe('Sign in');
    expect(container.querySelector('.installed-account-back')).not.toBeNull();
    expect(container.querySelector('.installed-account-signin-card')).not.toBeNull();
    expect(container.querySelector('.installed-account-actions')).toBeNull();
    expect(shell.hasAttribute('data-navigation-covered')).toBe(true);

    // Android Back returns from Sign in to the guest Account home and restores floating nav rather than leaving the tab
    await act(async () => backListener?.());
    expect(container.querySelector('.installed-account h1')?.textContent).toBe('My account');
    expect(container.querySelector('.installed-account-guest')).not.toBeNull();
    expect(shell.hasAttribute('data-navigation-covered')).toBe(false);

    // Re-entering and tapping the header back arrow also returns cleanly to Account home
    await act(async () => container.querySelector<HTMLButtonElement>('.installed-account-signin-cta')!.click());
    expect(container.querySelector('.installed-account h1')?.textContent).toBe('Sign in');
    expect(shell.hasAttribute('data-navigation-covered')).toBe(true);
    await act(async () => container.querySelector<HTMLButtonElement>('.installed-account-back')!.click());
    expect(container.querySelector('.installed-account h1')?.textContent).toBe('My account');
    expect(shell.hasAttribute('data-navigation-covered')).toBe(false);
  });

  it.each(['chat', 'competition'])('hands practice and Bluetooth from the visible %s page to the installed shell', async tab => {
    const createBleTransport = vi.fn(() => ({ disconnect: vi.fn() })) as unknown as NonNullable<InstalledAppHost['createBleTransport']>;
    const host = createHost({ getNetworkStatus: async () => true, createBleTransport });
    await act(async () => root.render(<App host={host} />));
    const tabButton = (id: string) => container.querySelector<HTMLButtonElement>(`.primary-nav button[data-destination="${id}"]`);
    await vi.waitFor(() => expect(tabButton(tab)?.disabled).toBe(false));
    await act(async () => tabButton(tab)!.click());
    const frame = await vi.waitFor(() => {
      const iframe = container.querySelector<HTMLIFrameElement>('.web-surface:not([hidden]) iframe');
      expect(iframe?.contentWindow).toBeTruthy();
      return iframe!;
    });
    const source = frame.contentWindow!;
    const posted = vi.spyOn(source, 'postMessage');
    await act(async () => frame.dispatchEvent(new Event('load')));
    expect(posted).toHaveBeenCalledWith(expect.objectContaining({ practiceNavigation: true, bluetooth: true }), 'https://cuberoot.me');
    const message = async (data: object, ports: MessagePort[] = []) => act(async () => {
      window.dispatchEvent(new MessageEvent('message', { origin: 'https://cuberoot.me', source, data, ports }));
    });
    vi.mocked(createBleTransport).mockClear();
    const port = { close: vi.fn(), postMessage: vi.fn() } as unknown as MessagePort;
    await message({ type: 'cuberoot:mobile:ble-open' }, [port]);
    expect(createBleTransport).toHaveBeenCalledTimes(1);
    await message({ type: 'cuberoot:mobile:practice', href: 'https://cuberoot.me/en/timer?content=pll&source=cases' });
    await act(async () => vi.dynamicImportSettled());
    expect(tabButton('timer')?.getAttribute('aria-current')).toBe('page');
    expect(container.querySelector('.installed-practice:not([hidden])')).toBeTruthy();
    expect(port.close).toHaveBeenCalledTimes(1);
    await message({ type: 'cuberoot:mobile:ble-open' }, [port]);
    expect(createBleTransport).toHaveBeenCalledTimes(1);
  });

  it('preserves already-loaded online surfaces offline with a non-blocking banner, handles pull-refresh/haptics, and supports active-tab re-tap', async () => {
    let networkListener: ((connected: boolean) => void) | null = null;
    await act(async () => root.render(
      <App host={createHost({
        getNetworkStatus: async () => true,
        addNetworkListener: async (listener) => {
          networkListener = listener;
          return { remove: async () => { if (networkListener === listener) networkListener = null; } };
        },
      })} />,
    ));
    await act(async () => { await new Promise(done => setTimeout(done, 40)); });

    // Open Tools while online and complete the embedded navigation handshake
    const toolsTab = container.querySelector<HTMLButtonElement>('.primary-nav button[data-destination="tools"]')!;
    await act(async () => toolsTab.click());
    const toolsSurface = container.querySelector<HTMLElement>('.web-surface[aria-label="Tools"]')!;
    const toolsFrame = toolsSurface.querySelector<HTMLIFrameElement>('iframe')!;
    const posted: unknown[] = [];
    const postSpy = vi.fn((msg: unknown) => { posted.push(msg); });
    Object.defineProperty(toolsFrame, 'contentWindow', {
      configurable: true,
      value: { postMessage: postSpy },
    });

    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'https://cuberoot.me',
        source: toolsFrame.contentWindow,
        data: { type: 'cuberoot:mobile:navigation', surface: 'tools', href: 'https://cuberoot.me/en', depth: 0 },
      }));
    });
    expect(toolsFrame.getAttribute('aria-hidden')).toBe('false');
    expect(toolsSurface.querySelector('.web-surface-state')).toBeNull();

    // Forward embedded haptic message to native host
    haptics = [];
    await act(async () => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: 'https://cuberoot.me',
        source: toolsFrame.contentWindow,
        data: { type: 'cuberoot:mobile:haptic', surface: 'tools', kind: 'impact' },
      }));
    });
    expect(haptics).toContain('impact');

    // Re-tapping active Tools tab at root posts scroll-top to the embedded frame
    posted.length = 0;
    await act(async () => toolsTab.click());
    expect(posted).toContainEqual({ type: 'cuberoot:mobile:scroll-top', surface: 'tools' });

    // Dropping offline keeps the already-loaded Tools page visible with a floating banner
    await act(async () => { networkListener?.(false); });
    expect(toolsFrame.getAttribute('aria-hidden')).toBe('false');
    expect(toolsSurface.querySelector('.web-surface-state')).toBeNull();
    expect(toolsSurface.querySelector('.web-surface-offline-banner')?.textContent).toContain('Offline');

    // Opening Competitions while offline (never loaded) still shows the full offline blocker
    const compTab = container.querySelector<HTMLButtonElement>('.primary-nav button[data-destination="competition"]')!;
    await act(async () => compTab.click());
    const compSurface = container.querySelector<HTMLElement>('.web-surface[aria-label="Competitions"]')!;
    expect(compSurface.querySelector('.web-surface-state')).not.toBeNull();
    expect(compSurface.querySelector('.web-surface-offline-banner')).toBeNull();

    // Returning online clears the offline banner on Tools
    await act(async () => toolsTab.click());
    await act(async () => { networkListener?.(true); });
    expect(toolsSurface.querySelector('.web-surface-offline-banner')).toBeNull();
  });

  it('guards sheet drag against inner scrollers, applies upward rubber-band resistance, fades backdrop, and exposes Timer Settings sheet handle', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width: 720px') || query.includes('max-width: 640px'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    await act(async () => root.render(<App host={createHost()} />));
    await act(async () => { await new Promise(done => setTimeout(done, 40)); });

    // Open Timer Settings on mobile viewport -> has mobile sheet grabber handle
    await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Settings"]')!.click());
    const settingsModal = document.querySelector<HTMLElement>('.settings-modal')!;
    const settingsHead = document.querySelector<HTMLElement>('.settings-modal-head')!;
    const settingsOverlay = document.querySelector<HTMLElement>('.timer-settings-overlay')!;
    expect(settingsHead.hasAttribute('data-sheet-handle')).toBe(true);
    expect(settingsHead.querySelector('.settings-sheet-grabber')).not.toBeNull();

    const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get() { return this === settingsModal ? 500 : 0; },
    });
    settingsOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    try {
      const makeTouch = (type: string, clientY: number) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'touches', { value: type === 'touchend' ? [] : [{ clientX: 180, clientY }] });
        return event;
      };

      // Dragging upward from the header applies clamped rubber-band resistance
      await act(async () => {
        settingsHead.dispatchEvent(makeTouch('touchstart', 300));
        settingsHead.dispatchEvent(makeTouch('touchmove', 200));
      });
      const upwardTranslate = settingsModal.style.translate;
      expect(upwardTranslate).toMatch(/^0 -\d+(\.\d+)?px$/);
      const upwardPx = Math.abs(parseFloat(upwardTranslate.split(' ')[1] ?? '0'));
      expect(upwardPx).toBeGreaterThan(0);
      expect(upwardPx).toBeLessThanOrEqual(18);
      await act(async () => {
        settingsHead.dispatchEvent(makeTouch('touchend', 200));
      });

      // Dragging downward fades the backdrop scrim proportionally
      await act(async () => {
        settingsHead.dispatchEvent(makeTouch('touchstart', 200));
        settingsHead.dispatchEvent(makeTouch('touchmove', 450));
      });
      expect(settingsModal.style.translate).toBe('0 250px');
      const scrimMatch = settingsOverlay.style.backgroundColor.match(/rgba?\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)/);
      expect(scrimMatch).not.toBeNull();
      expect(parseFloat(scrimMatch![1])).toBeLessThan(0.7);
      await act(async () => {
        settingsHead.dispatchEvent(makeTouch('touchcancel', 450));
      });

      // Dragging inside a scrolled inner panel does not hijack sheet translation
      const settingsMain = document.querySelector<HTMLElement>('.settings-main')!;
      Object.defineProperty(settingsMain, 'scrollTop', { configurable: true, value: 120 });
      Object.defineProperty(settingsMain, 'scrollHeight', { configurable: true, value: 900 });
      Object.defineProperty(settingsMain, 'clientHeight', { configurable: true, value: 300 });
      settingsMain.style.overflowY = 'auto';
      settingsModal.style.translate = '';
      await act(async () => {
        settingsMain.dispatchEvent(makeTouch('touchstart', 200));
        settingsMain.dispatchEvent(makeTouch('touchmove', 340));
      });
      expect(settingsModal.style.translate).toBe('');
    } finally {
      if (originalOffsetHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight);
    }
  });
});
