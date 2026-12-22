import type { SystemAppearanceState } from './platform';

const LIGHT_DEFAULTS: Omit<SystemAppearanceState, 'dark'> = {
  background: '#fafafa',
  popover: '#ffffff',
  foreground: '#171717',
  muted: '#f5f5f5',
  mutedForeground: '#737373',
  primary: '#171717',
  primaryForeground: '#fafafa',
  accent: '#c15f3c',
  border: '#e5e5e5',
};

const DARK_DEFAULTS: Omit<SystemAppearanceState, 'dark'> = {
  background: '#000000',
  popover: '#262626',
  foreground: '#ededed',
  muted: '#262626',
  mutedForeground: '#a3a3a3',
  primary: '#ededed',
  primaryForeground: '#171717',
  accent: '#d97757',
  border: '#333333',
};

function toHexByte(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');
}

function linearToSrgbByte(linear: number): number {
  const clamped = Math.max(0, Math.min(1, linear));
  const encoded = clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * (clamped ** (1 / 2.4)) - 0.055;
  return Math.round(encoded * 255);
}

function hexLuminance(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function normalizeHexColor(value: string | null | undefined, fallback: string): string {
  const raw = value?.trim();
  if (!raw) return fallback;
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`.toLowerCase();
  }
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(raw);
  if (rgb) {
    return `#${toHexByte(Number(rgb[1]))}${toHexByte(Number(rgb[2]))}${toHexByte(Number(rgb[3]))}`;
  }
  const srgb = /^color\(\s*srgb\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)/i.exec(raw);
  if (srgb) {
    return `#${toHexByte(Number(srgb[1]) * 255)}${toHexByte(Number(srgb[2]) * 255)}${toHexByte(Number(srgb[3]) * 255)}`;
  }
  const oklab = /^oklab\(\s*([\d.eE+-]+%?)\s+([\d.eE+-]+)\s+([\d.eE+-]+)/i.exec(raw);
  if (oklab) {
    const lRaw = oklab[1].endsWith('%') ? Number(oklab[1].slice(0, -1)) / 100 : Number(oklab[1]);
    const a = Number(oklab[2]);
    const b = Number(oklab[3]);
    const l_ = lRaw + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = lRaw - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = lRaw - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    const r = linearToSrgbByte(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
    const g = linearToSrgbByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
    const bl = linearToSrgbByte(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
    return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(bl)}`;
  }
  return fallback;
}

function resolveCssToken(token: string, fallback: string, probe: HTMLSpanElement | null): string {
  if (typeof document === 'undefined' || !document.body) return fallback;
  const direct = getComputedStyle(document.body).getPropertyValue(token).trim()
    || getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const directHex = normalizeHexColor(direct, '');
  if (directHex) return directHex;
  if (!probe) return fallback;
  probe.style.color = '';
  probe.style.color = `var(${token})`;
  const resolved = probe.style.color ? getComputedStyle(probe).color : '';
  return normalizeHexColor(resolved, fallback);
}

export function readSystemAppearance(dark: boolean): SystemAppearanceState {
  const defaults = dark ? DARK_DEFAULTS : LIGHT_DEFAULTS;
  if (typeof document === 'undefined' || !document.body) {
    return { dark, ...defaults };
  }
  let probe: HTMLSpanElement | null = null;
  try {
    probe = document.createElement('span');
    probe.style.position = 'fixed';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    document.body.appendChild(probe);
    const background = resolveCssToken('--background', defaults.background, probe);
    const backgroundIsDark = hexLuminance(background) < 0.5;
    // Guard against mid-transition reads where the DOM still reflects the previous
    // scheme: never pair a light background with dark-mode status bar icons or vice versa.
    if (backgroundIsDark !== dark) {
      return { dark, ...defaults };
    }
    return {
      dark,
      background,
      popover: resolveCssToken('--popover', defaults.popover, probe),
      foreground: resolveCssToken('--foreground', defaults.foreground, probe),
      muted: resolveCssToken('--muted', defaults.muted, probe),
      mutedForeground: resolveCssToken('--muted-foreground', defaults.mutedForeground, probe),
      primary: resolveCssToken('--primary', defaults.primary, probe),
      primaryForeground: resolveCssToken('--primary-foreground', defaults.primaryForeground, probe),
      accent: resolveCssToken('--accent', defaults.accent, probe),
      border: resolveCssToken('--border-default', defaults.border, probe),
    };
  } finally {
    probe?.remove();
  }
}

export function syncThemeColorMeta(background: string): void {
  if (typeof document === 'undefined' || !document.head) return;
  let tag = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-app-theme]');
  if (!tag) {
    for (const existing of document.head.querySelectorAll('meta[name="theme-color"]')) {
      existing.remove();
    }
    tag = document.createElement('meta');
    tag.name = 'theme-color';
    tag.dataset.appTheme = 'true';
    document.head.appendChild(tag);
  }
  if (tag.content !== background) tag.content = background;
}
