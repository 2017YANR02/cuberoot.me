// Inline <script> body injected before hydration so html[data-theme] /
// html[data-palette] is set BEFORE any CSS resolves. Avoids the white→dark FOUC
// on first paint.
//
// The runtime script body is self-contained (no imports). The palette→scheme
// map below is baked into the string at build time from lib/palettes.ts, so it
// can't drift from the real palette list.

import { decodeMiniProgramPreferences, MINI_PROGRAM_PREFERENCES_QUERY } from '@cuberoot/shared/appearance';
import { PALETTES } from './palettes';
import { ACCENT_KEY, ACCENT_COLORS, customAccentColor, setAccentRoot } from './accent-colors';

const PALETTE_SCHEMES = JSON.stringify(
  Object.fromEntries(PALETTES.map((p) => [p.id, p.scheme])),
);

export const THEME_BOOTSTRAP = `(() => {
  try {
    var incoming = new URLSearchParams(location.search).get('${MINI_PROGRAM_PREFERENCES_QUERY}');
    if (incoming) {
      var snapshot = JSON.parse(incoming);
      sessionStorage.setItem('cuberoot.native-preferences', snapshot.version === 3 ? '3' : '2');
      if (snapshot.timerInspectionSec === 0 || snapshot.timerInspectionSec === 15) {
        sessionStorage.setItem('cuberoot.native-timer-inspection', String(snapshot.timerInspectionSec));
      }
      if (sessionStorage.getItem('cuberoot.native-preferences.applied') !== incoming) {
        if (['tools', 'timer', 'chat', 'competition', 'web'].includes(snapshot.tab)) sessionStorage.setItem('cuberoot.native-tab', snapshot.tab);
        if (snapshot.assistantTab === true) sessionStorage.setItem('cuberoot.native-assistant-tab', '1');
        else sessionStorage.removeItem('cuberoot.native-assistant-tab');
        var preferences = (${decodeMiniProgramPreferences.toString()})(snapshot.preferences);
        if (preferences) {
          document.cookie = 'lang=' + preferences.locale + '; max-age=31536000; path=/; samesite=lax';
          var values = { 'trainer-lang': preferences.locale, theme: preferences.theme,
            palette: preferences.palette, contrast: preferences.contrast,
            'home-background.v1.light': preferences.lightBackground,
            'home-background.v1.dark': preferences.darkBackground };
          if (preferences.accent !== undefined) values['${ACCENT_KEY}'] = preferences.accent;
          Object.keys(values).forEach(function(key) {
            try {
              if (values[key] === null) localStorage.removeItem(key);
              // allow-raw-localstorage: standalone pre-hydration script; each write is caught so quota failures cannot stop theme initialization.
              else localStorage.setItem(key, values[key]);
            } catch (_) {}
          });
        }
        sessionStorage.setItem('cuberoot.native-preferences.applied', incoming);
      }
    }
    var de = document.documentElement;
    // The Dev window's native appearance drives its WebViews' color scheme.
    var followsWorkbench = window.name === 'cuberoot-dev-window'
      || navigator.userAgent.split(/\\s+/).includes('EmployeeWorkspaceDesktop/1');
    if (followsWorkbench) de.setAttribute('data-workbench-appearance', '');
    var nativeTab = sessionStorage.getItem('cuberoot.native-tab');
    if (nativeTab) de.setAttribute('data-miniprogram-tab', nativeTab);
    if (nativeTab && sessionStorage.getItem('cuberoot.native-assistant-tab') === '1') de.setAttribute('data-miniprogram-assistant-tab', '');
    var schemes = ${PALETTE_SCHEMES};
    var pal = followsWorkbench ? null : localStorage.getItem('palette');
    var eff;
    if (pal && schemes[pal]) {
      // 配色主题优先:整套覆盖 light/dark,自带明暗。
      de.setAttribute('data-palette', pal);
      de.setAttribute('data-palette-scheme', schemes[pal]);
      // 配色也驱动 data-theme,让页面级 html[data-theme=dark] / prefers-dark 规则跟配色翻明暗
      // (否则 OS 暗 + 浅配色时暗色文字规则照样命中 → 看不清)。首屏即设,避免 FOUC。
      de.setAttribute('data-theme', schemes[pal]);
      eff = schemes[pal];
      de.style.colorScheme = eff;
    } else {
      var t = followsWorkbench ? 'system' : localStorage.getItem('theme');
      if (t === 'light' || t === 'dark') {
        de.setAttribute('data-theme', t);
        de.style.colorScheme = t;
      }
      eff = (t === 'light' || t === 'dark')
        ? t
        : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    }
    // 柔和度(降对比护眼)— 正交于明暗/配色,首屏即设,避免高对比闪一下。
    if (localStorage.getItem('contrast') === 'soft') de.setAttribute('data-contrast', 'soft');
    var accentId = localStorage.getItem('${ACCENT_KEY}');
    var accent = ${JSON.stringify(ACCENT_COLORS)}.find(function(color) { return color.id === accentId; }) || (${customAccentColor.toString()})(accentId);
    (${setAccentRoot.toString()})(de, accent);
    // iOS Safari tints its top/bottom chrome from <meta name=theme-color>;
    // without it dark mode leaks white at the screen edges. Set a pre-paint
    // guess here (ThemeColorSync refines it to the exact page bg after render).
    var tc = document.getElementById('app-theme-color');
    if (tc) tc.setAttribute('content', eff === 'dark' ? '#000000' : '#fafafa');
  } catch (_) {}
})();`;

// Sets html[lang] from the URL locale prefix before paint. Root layout is now
// static (no cookies/headers) so it can't read the request locale at render;
// the /en /zh content language is owned by I18nProvider in [lang]/layout — this
// only fixes the <html lang> attribute for the current page.
export const LANG_BOOTSTRAP = `(() => {
  try {
    var p = location.pathname;
    var lang = 'en';
    if (p === '/zh' || p.indexOf('/zh/') === 0) lang = 'zh';
    document.documentElement.lang = lang;
  } catch (_) {}
})();`;
