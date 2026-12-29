import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  TIMER_SETTING_CATEGORY_IDS,
  TIMER_SETTING_FIELD_CONTRACTS,
  TIMER_SETTING_FIELD_IDS,
} from '@cuberoot/shared/timer';

import {
  TimerAttemptSplitSettings,
  TIMER_SCRAMBLE_PREVIEW_SETTING_FIELD_IDS,
  TIMER_SMART_CUBE_SETTING_FIELD_IDS,
  TIMER_TIMING_SETTING_FIELD_IDS,
  TIMER_TYPOGRAPHY_SETTING_FIELD_IDS,
  TIMER_TRAINING_SETTING_FIELD_IDS,
  TIMER_KEYMAP_SETTING_FIELD_IDS,
  TIMER_DISPLAY_SETTING_FIELD_IDS,
  TIMER_PRE_SCRAMBLE_SETTING_FIELD_IDS,
  TIMER_COLOR_NEUTRAL_SETTING_FIELD_IDS,
  TIMER_SOUND_SETTING_FIELD_IDS,
  TIMER_METRONOME_SETTING_FIELD_IDS,
  TIMER_RESET_SETTING_FIELD_IDS,
  TIMER_EXPORT_SETTING_FIELD_IDS,
  TIMER_BACKUP_SETTING_FIELD_IDS,
  TIMER_IMPORT_SETTING_FIELD_IDS,
  TIMER_REANALYZE_SETTING_FIELD_IDS,
  TIMER_RANK_SETTING_FIELD_IDS,
  TIMER_SYNC_SEED_SETTING_FIELD_IDS,
} from '@cuberoot/timer-ui';

import {
  MOBILE_TIMER_SETTING_EFFECT_FIELD_IDS,
  MOBILE_TIMER_SETTING_PARITY_FIELD_IDS,
} from './mobile-timer-settings-contract';

describe('Mobile timer settings parity ledger', () => {
  it('records all real shared effects and no unverified device parity', () => {
    expect(MOBILE_TIMER_SETTING_EFFECT_FIELD_IDS).toEqual([
      ...TIMER_TIMING_SETTING_FIELD_IDS,
      'settings.timer.rolling-statistics',
      ...TIMER_SMART_CUBE_SETTING_FIELD_IDS,
      'settings.training.stage-splits',
      'settings.training.bld-memo-split',
      'settings.scramble.optimal',
      'settings.scramble.auto-mark-wca',
      ...TIMER_SCRAMBLE_PREVIEW_SETTING_FIELD_IDS,
      ...TIMER_TYPOGRAPHY_SETTING_FIELD_IDS,
      ...TIMER_TRAINING_SETTING_FIELD_IDS,
      ...TIMER_KEYMAP_SETTING_FIELD_IDS,
      ...TIMER_DISPLAY_SETTING_FIELD_IDS,
      ...TIMER_PRE_SCRAMBLE_SETTING_FIELD_IDS,
      ...TIMER_COLOR_NEUTRAL_SETTING_FIELD_IDS,
      ...TIMER_SOUND_SETTING_FIELD_IDS,
      ...TIMER_METRONOME_SETTING_FIELD_IDS,
      ...TIMER_RESET_SETTING_FIELD_IDS,
      ...TIMER_EXPORT_SETTING_FIELD_IDS,
  ...TIMER_BACKUP_SETTING_FIELD_IDS,
  ...TIMER_IMPORT_SETTING_FIELD_IDS,
  ...TIMER_REANALYZE_SETTING_FIELD_IDS,
  ...TIMER_RANK_SETTING_FIELD_IDS,
  ...TIMER_SYNC_SEED_SETTING_FIELD_IDS,
    ]);
    expect(MOBILE_TIMER_SETTING_EFFECT_FIELD_IDS).toContain(
      'settings.appearance.scramble-click-action',
    );
    expect(TIMER_SETTING_FIELD_IDS.filter(id =>
      !MOBILE_TIMER_SETTING_EFFECT_FIELD_IDS.some(effect => effect === id),
    )).toEqual(['settings.smart-cube.fake-cube']);
    expect(MOBILE_TIMER_SETTING_PARITY_FIELD_IDS).toEqual([]);
  });

  it('locks the canonical category gap counts so a new Web field fails here', () => {
    expect(TIMER_SETTING_FIELD_IDS).toContain('settings.smart-cube.live-finish');
    expect(TIMER_SETTING_FIELD_IDS).toHaveLength(72);
    expect(TIMER_SMART_CUBE_SETTING_FIELD_IDS).toContain('settings.smart-cube.turn-sound');
    expect(TIMER_SETTING_CATEGORY_IDS.map((category) => (
      TIMER_SETTING_FIELD_CONTRACTS.filter((field) => field.category === category).length
    ))).toEqual([9, 12, 4, 10, 11, 6, 15, 5]);

    const parity = new Set<string>(MOBILE_TIMER_SETTING_PARITY_FIELD_IDS);
    expect(TIMER_SETTING_CATEGORY_IDS.map((category) => (
      TIMER_SETTING_FIELD_CONTRACTS.filter((field) => (
        field.category === category
        && field.visibility !== 'admin-only'
        && !parity.has(field.id)
      )).length
    ))).toEqual([9, 11, 4, 10, 11, 6, 15, 5]);
  });

  it('renders the shared settings UI and keeps its runtime effects wired', () => {
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).toContain('<TimerTimingSettingsSections');
    expect(app).toContain('<TimerSmartCubeSettingsFields');
    expect(app).toContain('turnSound={store!.settings.liveCubeTurnSound}');
    expect(app).toMatch(/<button[^>]*disabled=\{!sourceControlsEnabled\}[^>]*onClick=\{undoImport\}/);
    expect(app).toMatch(/<details className="settings-disclosure">\s*<MoreToggle as="summary">[^<]*<\/MoreToggle>\s*<TimerSyncSeedSettings/);
    expect(app).toContain('<TimerAttemptSplitSettings');
    expect(app).toContain('<TimerAttemptSplitStatus');
    expect(app).not.toContain('<TimerScrambleClickActionSetting');
    expect(app).toContain('<TimerSoloAppearanceSections');
    expect(app).toMatch(/<TimerSoloResultSettings[^>]*columns=\{store!\.settings\.statsRollingColumns\}/);
    expect(app).toContain('<TimerPreScrambleSettings');
    expect(app).toContain("'timer', 'smart-cube', 'scramble', 'training', 'appearance', 'sound', 'data', 'advanced'");
    expect(app).toContain('applyOrientationPrefix(scramble, preScrambleFor(activeEvent, store!.settings.preScr, store!.settings.preScrT))');
    expect(app).toContain('<TimerBooleanSettingRow');
    expect(app).toContain('store!.settings.showCubePreview && !store!.settings.soloLayout.hideCubePreview && scrambleReady');
    expect(app).toContain("visualization={store!.settings.prefer3D ? '3D' : '2D'}");
    expect(app).toContain('onChange={updateSettings}');
    expect(app).toContain('value={store!.settings}');
    expect(app).toContain('<TimerPillToggle');
    expect(app).toContain('formatTimerTimingDisplay({');
    expect(app).toContain('&& timingEnabled');
    expect(app).toContain('hideTime: hideRunningTime');
    expect(app).toContain('runningPrecision,');
    expect(app).toContain('precision: resultPrecision');
    expect(app).toContain('timerScrambleClickEffect(');
    expect(app).toContain("field={timerSettingFieldContract('settings.scramble.auto-mark-wca')}");
    expect(app).toContain('onChange={(autoMarkWcaScramble) => updateSettings({ autoMarkWcaScramble })}');
    expect(app).toContain('value={store!.settings.autoMarkWcaScramble}');
    expect(app).toContain('nextDisplayedScramble');
    expect(app).not.toContain('copyCurrentScramble');
    expect(app).toContain('new TimerAttemptSplitRecorder');
    expect(app).toContain('attemptSplitRecorder.markStage');
    expect(app).toContain('attemptSplitRecorder.markMemo');
    expect(app).toContain('<TimerReadout');
    expect(app).toContain('<TimerDisplayModeSetting');
    expect(app).toContain('usesStackmatPads(displaySettings)');
    expect(app).toContain('fixedHoldMs={padMode ? STACKMAT_PAD_HOLD_MS : undefined}');
    expect(app).toContain('onReviewSnapshot={receiveDetailReview}');
    expect(app).toContain('mergeSlot={wcaMergeSlot}');
    expect(app).toContain("openToolsRoute('/timer/accuracy')");
    expect(app).toContain('copy.optimalSyncSeedHint');
    expect(app).toContain('copy.optimalUnavailableHint');
    expect(app).toContain('desktopPublicHistory.current[view]');

    const battle = readFileSync('src/BattleModes.tsx', 'utf8');
    expect(battle).toContain('<TimerReadout');
    expect(battle).toContain('usesStackmatPads(displaySettings)');
    expect(battle).toContain('STACKMAT_PAD_HOLD_MS');
    expect(TimerAttemptSplitSettings).toBeTypeOf('function');
    expect(app).not.toContain('<option value="300">300 ms</option>');
  });
});
