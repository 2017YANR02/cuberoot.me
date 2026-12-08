/** Runtime-neutral cube-face subset vocabulary shared by timer difficulty UIs. */

export type TimerColorLetter = 'B' | 'G' | 'O' | 'R' | 'W' | 'Y';
export type TimerColorMode = 'cn' | 'quad' | 'dual' | 'single';

export const TIMER_COLOR_LETTERS: readonly TimerColorLetter[] = ['B', 'G', 'O', 'R', 'W', 'Y'];

/** Physical sticker colors, intentionally independent from application theme tokens. */
export const TIMER_COLOR_HEX: Readonly<Record<TimerColorLetter, string>> = {
  W: '#FFFFFF',
  Y: '#FEFE00',
  R: '#EE0000',
  O: '#FFA100',
  B: '#0000F2',
  G: '#00D800',
};

export const TIMER_COLOR_NAMES: Readonly<Record<
  TimerColorLetter,
  Readonly<{ en: string; zh: string }>
>> = {
  W: { en: 'White', zh: '白' },
  Y: { en: 'Yellow', zh: '黄' },
  R: { en: 'Red', zh: '红' },
  O: { en: 'Orange', zh: '橙' },
  B: { en: 'Blue', zh: '蓝' },
  G: { en: 'Green', zh: '绿' },
};

export const TIMER_COLOR_GRADIENT_ORDER: readonly TimerColorLetter[] = [
  'W', 'Y', 'G', 'B', 'R', 'O',
];

export interface TimerColorPair {
  key: string;
  letters: readonly [TimerColorLetter, TimerColorLetter];
}

export const TIMER_COLOR_DUAL_PAIRS: readonly TimerColorPair[] = [
  { key: 'WY', letters: ['W', 'Y'] },
  { key: 'BG', letters: ['B', 'G'] },
  { key: 'OR', letters: ['O', 'R'] },
];

export const TIMER_COLOR_MODE_ORDER: readonly TimerColorMode[] = [
  'dual', 'cn', 'single', 'quad',
];

// Clockwise from the left edge: white up, yellow down, opposite faces across the center.
export const TIMER_COLOR_SWATCH_ORDER: readonly TimerColorLetter[] = ['B', 'W', 'R', 'G', 'Y', 'O'];

export function timerColorSwatchBackground(colors: readonly TimerColorLetter[]): string | undefined {
  if (colors.length <= 1) return colors[0] ? TIMER_COLOR_HEX[colors[0]] : undefined;
  const ordered = TIMER_COLOR_SWATCH_ORDER.filter(color => colors.includes(color));
  const step = 360 / ordered.length;
  const stops = ordered.map((color, i) => `${TIMER_COLOR_HEX[color]} ${(i * step).toFixed(3)}deg ${((i + 1) * step).toFixed(3)}deg`);
  return `conic-gradient(from -90deg, ${stops.join(', ')})`;
}

export interface TimerColorSubsetOption {
  colors: readonly TimerColorLetter[];
  id: string;
  key: string;
  mode: TimerColorMode;
}

export function timerColorSubsetKey(letters: readonly TimerColorLetter[]): string {
  return [...letters].sort().join('');
}

export function timerColorSubsetOptions(mode: TimerColorMode): TimerColorSubsetOption[] {
  switch (mode) {
    case 'single':
      return TIMER_COLOR_GRADIENT_ORDER.map((color) => ({
        colors: [color], id: color, key: color, mode,
      }));
    case 'dual':
      return TIMER_COLOR_DUAL_PAIRS.map((pair) => ({
        colors: [...pair.letters],
        id: pair.key,
        key: timerColorSubsetKey(pair.letters),
        mode,
      }));
    case 'quad':
      return TIMER_COLOR_DUAL_PAIRS.map((pair) => {
        const colors = TIMER_COLOR_LETTERS.filter((color) => !pair.letters.includes(color));
        return {
          colors,
          id: pair.key,
          key: timerColorSubsetKey(colors),
          mode,
        };
      });
    case 'cn':
      return [{
        colors: [...TIMER_COLOR_LETTERS],
        id: 'cn',
        key: timerColorSubsetKey(TIMER_COLOR_LETTERS),
        mode,
      }];
  }
}

export const TIMER_COLOR_MODE_LABEL = {
  dual: { en: 'Dual', zh: '双色' },
  cn: { en: 'CN', zh: '六色' },
  single: { en: 'Single', zh: '单色' },
  quad: { en: 'Quad', zh: '四色' },
} as const;

export function timerColorSubsetGroups(language: 'zh' | 'en') {
  return TIMER_COLOR_MODE_ORDER.map(mode => ({
    mode, label: TIMER_COLOR_MODE_LABEL[mode][language], options: timerColorSubsetOptions(mode),
  }));
}

export function timerAllColorSubsetOptions(): TimerColorSubsetOption[] {
  return TIMER_COLOR_MODE_ORDER.flatMap(timerColorSubsetOptions);
}

/** Invalid or legacy subset keys converge to canonical six-color neutrality. */
export function normalizeTimerColorSubsetKey(value: unknown): string {
  if (typeof value !== 'string') return timerColorSubsetKey(TIMER_COLOR_LETTERS);
  const letters = [...new Set(value.toUpperCase().split('').filter(
    (color): color is TimerColorLetter => TIMER_COLOR_LETTERS.includes(color as TimerColorLetter),
  ))];
  const key = timerColorSubsetKey(letters);
  return timerAllColorSubsetOptions().some((option) => option.key === key)
    ? key
    : timerColorSubsetKey(TIMER_COLOR_LETTERS);
}

export function timerColorSubsetOption(value: unknown): TimerColorSubsetOption {
  const key = normalizeTimerColorSubsetKey(value);
  return timerAllColorSubsetOptions().find((option) => option.key === key)
    ?? timerColorSubsetOptions('cn')[0]!;
}

/**
 * 各色十字转到底面以后,F→R→B→L 四个侧面的标准配色。
 *
 * 朝向和 timer/reconstruct/orient.ts 的 ROTATION_TO_D 完全相同:白 U 用 z2、
 * 绿 F 用 x'、蓝 B 用 x、红 R 用 z、橙 L 用 z',黄 D 不动。F2L 的双色块按
 * 这条侧面环里靠前的颜色在左显示,所以白底的 RB 会稳定显示成 BR；另外五种底色
 * 也走同一条几何规则,不是各自碰运气沿用识别器给出的字母顺序。
 */
export const F2L_SIDE_RING_BY_CROSS: Readonly<Record<TimerColorLetter, string>> = Object.freeze({
  W: 'GOBR',
  Y: 'GRBO',
  G: 'WRYO',
  B: 'YRWO',
  R: 'GWBY',
  O: 'GYBW',
});
