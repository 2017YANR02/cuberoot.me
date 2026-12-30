import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_APPEARANCE_PREFERENCES, HOME_BACKGROUNDS, NATIVE_APPEARANCE_TOKENS, decodeNativeAppearance, type NativeAppearance } from '@cuberoot/shared/appearance';

function appearance(): NativeAppearance {
  return { type: 'cuberoot:appearance', scheme: 'dark', followSystem: false,
    colors: Object.fromEntries(Object.keys(NATIVE_APPEARANCE_TOKENS).map((key) => [key, '#142b32'])) as NativeAppearance['colors'] };
}
afterEach(() => { vi.resetModules(); vi.unstubAllGlobals(); });

describe('native appearance', () => {
  it('applies the same Douyin fallback colors to every tab when no palette is saved', async () => {
    let theme: 'light' | 'dark' = 'light';
    const timer = { data: { nativeTimerPage: true }, setData: vi.fn() };
    const tools = { setData: vi.fn() };
    const account = { setData: vi.fn() };
    vi.stubGlobal('__MINI_PROGRAM_TARGET__', 'douyin');
    vi.stubGlobal('getCurrentPages', () => [timer, tools, account]);
    vi.stubGlobal('tt', { getStorageSync: () => null, getAppBaseInfo: () => ({ theme }) });
    const { applyNativeAppearance } = await import('../src/lib/appearance');
    for (const mode of ['light', 'dark'] as const) {
      theme = mode;
      applyNativeAppearance();
      const appearanceStyle = tools.setData.mock.lastCall?.[0]?.appearanceStyle;
      expect(appearanceStyle).toContain(`--cr-bg:var(--cr-${mode}-bg)`);
      expect(appearanceStyle).toContain(`--cr-text:var(--cr-${mode}-text)`);
      expect(timer.setData).toHaveBeenLastCalledWith({ appearanceStyle, appearanceScheme: mode });
      expect(account.setData).toHaveBeenLastCalledWith({ appearanceStyle });
    }
  });

  it('validates the complete color boundary and rejects CSS injection', () => {
    const value = appearance();
    expect(decodeNativeAppearance(value)).toEqual(value);
    expect(decodeNativeAppearance({ ...value, colors: {} })).toBeNull();
    value.colors['--cr-bg'] = 'red;background:url(https://example.com)';
    expect(decodeNativeAppearance(value)).toBeNull();
  });
  it('persists and applies the latest WebView appearance to existing pages and native chrome', async () => {
    const setData = vi.fn();
    const setTabBarStyle = vi.fn();
    const setNavigationBarColor = vi.fn();
    let stored: unknown = null;
    const setStorageSync = vi.fn((_key: string, value: unknown) => { stored = value; });
    vi.stubGlobal('getCurrentPages', () => [{ setData }]);
    vi.stubGlobal('wx', { getStorageSync: () => stored, setStorageSync,
      getSystemInfoSync: () => ({ theme: 'light' }), setTabBarStyle, setNavigationBarColor, setBackgroundColor: vi.fn() });
    const { receiveNativeAppearance, nativeAppearanceStyle } = await import('../src/lib/appearance');
    receiveNativeAppearance(appearance());
    expect(setStorageSync).toHaveBeenCalledWith('cuberoot.appearance.v1', appearance());
    expect(nativeAppearanceStyle()).toContain('--cr-bg:#142b32');
    expect(setData).toHaveBeenCalledWith({ appearanceStyle: nativeAppearanceStyle() });
    expect(setNavigationBarColor).toHaveBeenLastCalledWith({ backgroundColor: '#142b32', frontColor: '#ffffff' });
    expect(setTabBarStyle).toHaveBeenLastCalledWith({ backgroundColor: '#142b32', color: '#142b32', selectedColor: '#142b32', borderStyle: 'black' });
    receiveNativeAppearance({ ...appearance(), followSystem: true });
    expect(nativeAppearanceStyle()).toBe('');
    expect(setNavigationBarColor).toHaveBeenLastCalledWith({ backgroundColor: '#fafafa', frontColor: '#000000' });
  });

  it('refreshes an already loaded account bundle after the tools bundle saves a new appearance', async () => {
    let stored: unknown = null;
    const setData = vi.fn();
    vi.stubGlobal('getCurrentPages', () => [{ setData }]);
    vi.stubGlobal('wx', { getStorageSync: () => stored,
      setStorageSync: (_key: string, value: unknown) => { stored = value; },
      getAppBaseInfo: () => ({ theme: 'light' }), setTabBarStyle: vi.fn(),
      setNavigationBarColor: vi.fn(), setBackgroundColor: vi.fn() });
    // The build bundles each entry separately, so each page has its own module state.
    const account = await import('../src/lib/appearance');
    expect(account.nativeAppearanceStyle()).toBe('');
    vi.resetModules();
    const tools = await import('../src/lib/appearance');
    tools.receiveNativeAppearance(appearance());
    account.applyNativeAppearance();
    expect(account.nativeAppearanceStyle()).toContain('--cr-bg:#142b32');
    expect(setData).toHaveBeenLastCalledWith({ appearanceStyle: account.nativeAppearanceStyle() });
    tools.receiveNativeAppearance({ ...appearance(), followSystem: true });
    expect(account.nativeAppearanceStyle()).toBe('');
  });
});

describe('native background inheritance', () => {
  it.each(['wechat', 'douyin'])('round-trips every shared background in the %s native picker', async target => {
    const storage = new Map<string, unknown>();
    vi.stubGlobal('__MINI_PROGRAM_TARGET__', target);
    vi.stubGlobal(target === 'douyin' ? 'tt' : 'wx', {
      getStorageSync: (key: string) => storage.get(key),
      setStorageSync: (key: string, value: unknown) => storage.set(key, value),
    });
    const { localAppearanceView, appearanceOptionPatch, saveLocalAppearanceSettings, readLocalAppearanceSettings } =
      await import('../src/lib/local-appearance-settings');
    const view = localAppearanceView();
    expect(view.list.backdrop[view.backdropIndex].value).toBe('transparent');
    for (const theme of ['light', 'dark'] as const) {
      const key = theme === 'light' ? 'lightBackground' : 'darkBackground';
      for (const locale of ['en', 'zh'] as const) {
        for (const image of ['auto', ...HOME_BACKGROUNDS.map(scene => scene.id)] as const) {
          const initial = { ...DEFAULT_APPEARANCE_PREFERENCES, locale, theme, [key]: image };
          expect(saveLocalAppearanceSettings(initial)).toBe(true);
          for (const mode of ['none', 'transparent', 'auto'] as const) {
            const before = localAppearanceView();
            const patch = appearanceOptionPatch('backdrop', before.list.backdrop.findIndex(item => item.value === mode));
            expect(saveLocalAppearanceSettings({ ...readLocalAppearanceSettings(), ...patch })).toBe(true);
            expect(readLocalAppearanceSettings()[key]).toBe(mode === 'auto' ? image : mode);
            const current = localAppearanceView();
            expect(current.list.backdrop[current.backdropIndex].value).toBe(mode);
            expect(current.scenes).toHaveLength(mode === 'auto' ? HOME_BACKGROUNDS.length : 0);
            if (mode === 'transparent') {
              expect(current.list.backdrop[current.backdropIndex].label).toBe({ zh: '动态背景', en: 'Dynamic' }[locale]);
            }
          }
        }
      }
    }
  });

  it('preserves old messages and rejects invalid background metadata', () => {
    expect(decodeNativeAppearance(appearance())).toEqual(appearance());
    const decoded = decodeNativeAppearance({ ...appearance(), backgrounds: {
      light: { id: '../secret', position: '50%;color:red' }, dark: { id: '08', position: '30%' },
    } });
    expect(decoded?.backgrounds).toEqual({ light: null, dark: { id: '08', position: '30%' } });
  });
  it.each([
    [true, 'light', 'dark', '01'], [true, 'dark', 'light', '03'],
    [false, 'dark', 'light', '01'], [false, 'light', 'dark', '03'],
  ] as const)('resolves system and explicit schemes (%s, %s, %s)', async (followSystem, system, scheme, id) => {
    let stored: unknown = null;
    const setData = vi.fn();
    vi.stubGlobal('getCurrentPages', () => [{ data: { nativeTimerPage: true }, setData }]);
    vi.stubGlobal('wx', { getStorageSync: () => stored,
      setStorageSync: (_key: string, value: unknown) => { stored = value; },
      getAppBaseInfo: () => ({ theme: system }) });
    const native = await import('../src/lib/appearance');
    native.receiveNativeAppearance({ ...appearance(), followSystem, scheme,
      backgrounds: { light: { id: '01', position: '50%' }, dark: { id: '03', position: '65%' } }, softBackground: true });
    expect(native.nativeAppearanceStyle()).toContain(`/assets/home-backgrounds/v1/${id}.webp`);
    expect(setData).toHaveBeenLastCalledWith({
      appearanceStyle: native.nativeAppearanceStyle(), appearanceScheme: followSystem ? system : scheme,
    });
    expect(native.nativeAppearanceStyle()).toContain('--cr-scene-filter:saturate(.65) contrast(.85)');
    native.receiveNativeAppearance({ ...appearance(), followSystem, scheme, backgrounds: { light: null, dark: null } });
    expect(native.nativeAppearanceStyle()).toContain('--cr-scene-image:none');
    expect(native.nativeAppearanceStyle()).not.toContain('.webp');
  });
});

it.each(['light', 'dark'] as const)('restores both system color snapshots after a cold launch: %s', async scheme => {
  const colors = appearance().colors;
  const saved = { ...appearance(), followSystem: true, systemColors: {
    light: { ...colors, '--cr-bg': '#fafafa' }, dark: { ...colors, '--cr-bg': '#171717' },
  } };
  vi.stubGlobal('wx', { getStorageSync: () => saved, getAppBaseInfo: () => ({ theme: scheme }) });
  const { nativeAppearanceStyle } = await import('../src/lib/appearance');
  expect(nativeAppearanceStyle()).toContain(`--cr-bg:${saved.systemColors[scheme]['--cr-bg']}`);
});
