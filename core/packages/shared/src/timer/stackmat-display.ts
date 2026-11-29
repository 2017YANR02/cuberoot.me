/** The artwork, gallery and timer settings share this catalogue. */
export const STACKMAT_GENERATIONS = [1, 2, 3, 4, 5] as const;
export type StackmatGeneration = typeof STACKMAT_GENERATIONS[number];
export const STACKMAT_G5_SKINS = ['classic', 'blackout', 'black-mist', 'phantom'] as const;
export type StackmatG5Skin = typeof STACKMAT_G5_SKINS[number];
export const STACKMAT_G5_SKIN_LABELS = {
  classic: { zh: '原版', en: 'Original' },
  blackout: { zh: 'Blackout', en: 'Blackout' },
  'black-mist': { zh: 'Black Mist', en: 'Black Mist' },
  phantom: { zh: 'Phantom', en: 'Phantom' },
};
export const STACKMAT_PAD_HOLD_MS = 550;
export type StackmatInputMode = 'normal' | '2-pad' | '4-pad';
const TIMER_DISPLAY_MODES = ['digits', 'stackmat', 'stackmat-g1', 'stackmat-g2', 'stackmat-g3', 'stackmat-g4', 'stackmat-g5'] as const;
export type TimerDisplayMode = typeof TIMER_DISPLAY_MODES[number];
export interface StackmatDisplaySettings {
  timerDisplayMode: TimerDisplayMode;
  stackmatSkin: StackmatG5Skin;
  stackmatInputMode: StackmatInputMode;
}

export const normalizeStackmatSkin = (value: unknown): StackmatG5Skin =>
  STACKMAT_G5_SKINS.find(skin => skin === value) ?? 'classic';
export const normalizeStackmatInput = (value: unknown): StackmatInputMode =>
  value === '2-pad' || value === '4-pad' ? value : 'normal';
export function normalizeStackmatDisplaySettings(value: Partial<Record<keyof StackmatDisplaySettings, unknown>> = {}): StackmatDisplaySettings {
  return {
    timerDisplayMode: TIMER_DISPLAY_MODES.find(mode => mode === value.timerDisplayMode) ?? 'digits',
    stackmatSkin: normalizeStackmatSkin(value.stackmatSkin),
    stackmatInputMode: normalizeStackmatInput(value.stackmatInputMode),
  };
}
export function effectiveStackmatInput(settings: { timerDisplayMode: string; stackmatInputMode: StackmatInputMode }): StackmatInputMode {
  if (!/^stackmat-g[1-5]$/.test(settings.timerDisplayMode)) return 'normal';
  if (settings.stackmatInputMode === '4-pad' && settings.timerDisplayMode !== 'stackmat-g5') return '2-pad';
  return settings.stackmatInputMode;
}
export function usesStackmatPads(settings: { timerDisplayMode: string; stackmatInputMode: StackmatInputMode }) {
  return effectiveStackmatInput(settings) !== 'normal';
}
