import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { createTimerStoreSettings } from '@cuberoot/shared/timer/persistence';
import { TIMER_SETTING_FIELD_CONTRACTS, type TimerSettingFieldId } from '@cuberoot/shared/timer/settings-contract';
import { nativeTimerLocalBackupControls } from '../src/lib/native-timer-backup';
import { nativeTimerSettingsModel } from '../src/lib/native-timer-settings';
import { nativeTimerSettingsDataCommands } from '../src/lib/native-timer-settings-data';

// Each exception needs a platform reason. An implemented exception must leave this list.
const unsupported = {
  'settings.advanced.keymap': 'No desktop keyboard bindings',
  'settings.advanced.reset-keymap': 'No desktop keyboard bindings',
  'settings.smart-cube.fake-cube': 'No admin virtual device',
  'settings.appearance.cube-3d': 'Static scramble preview only, independent of the live cube',
  'settings.training.start-mode': 'No selectable smart-cube training start strategy',
  'settings.data.reanalyze': 'No batch stage reanalysis worker',
} satisfies Partial<Record<TimerSettingFieldId, string>>;

it('accounts for every shared timer setting through native controls or an explicit platform exception', () => {
  const ids = new Set<string>();
  const template = readFileSync(new URL('../src/templates/native-timer.wxml', import.meta.url), 'utf8');
  expect(template).toContain('wx:for="{{settingSections}}"');
  expect(template).toContain('wx:for="{{section.rows}}"');

  for (const [event, currentSource, signedIn] of [
    ['333', 'wca', true], ['333bld', 'random', false], ['oll', 'random', true],
  ] as const) {
    const settings = createTimerStoreSettings('zh');
    settings.round.on = true;
    const model = nativeTimerSettingsModel({ event, currentSource, settings, busy: false, solves: [] }, {
      signedIn, backupAvailable: true, smartCubeReadyAvailable: true, liveAnalysisAvailable: true,
      correctionAvailable: true, recapAvailable: true, resetDefaultsAvailable: true, syncSeedAvailable: true,
      soundAvailable: true, voiceAvailable: true, metronomeAvailable: true, colorNeutralAvailable: true,
      rollingStatsAvailable: true,
    }, 'zh');
    for (const section of model.sections) {
      for (const row of section.rows) ids.add(row.id);
    }
    for (const command of model.cloudCommands) ids.add(command.id);
    if (model.rollingStats) ids.add(model.rollingStats.id);
    if (model.resetDefaults) ids.add(model.resetDefaults.id);
    if (model.syncSeed) ids.add(model.syncSeed.id).add(model.syncSeed.counterId);
    if (model.showRankCountry && template.includes('bindchange="changeRankCountry"')) ids.add('settings.appearance.ranking-region');

    // The dedicated training controls expose shared labels rather than field IDs.
    const training = model.training;
    const labels = [
      ...[...training.splits, ...training.goals, ...training.inputs].map(row => row.label),
      training.roundTitle, training.formatLabel, training.basisLabel,
    ];
    for (const label of labels) {
      const fields = TIMER_SETTING_FIELD_CONTRACTS.filter(field => field.category === 'training' && field.copy.zh === label);
      expect(fields, label).toHaveLength(1);
      ids.add(fields[0].id);
    }
  }

  const backups = nativeTimerLocalBackupControls(false, true, 'zh');
  ids.add(backups.create.id).add(backups.list.id).add(backups.restore.id);
  const data = nativeTimerSettingsDataCommands(false, 'zh');
  ids.add(data.importControl.id);
  for (const command of data.exports) ids.add(command.id);
  if (template.includes('bindtap="toggleRankScope"')) ids.add('settings.appearance.rank-scopes');
  if (template.includes('bindchange="setTimerImportEvent"')) ids.add('settings.data.import-session-mapping');
  if (template.includes('bindtap="finishTimerImport"')) ids.add('settings.data.import-complete');

  expect([...ids, ...Object.keys(unsupported)].sort()).toEqual(TIMER_SETTING_FIELD_CONTRACTS.map(field => field.id).sort());
});

// The 2x2 generator preference lives in timer persistence outside the field manifest.
it('also exposes the random 2x2 scramble type in the scramble panel', () => {
  const model = nativeTimerSettingsModel({
    event: '222', currentSource: 'random', settings: createTimerStoreSettings('zh'), busy: false, solves: [],
  }, {}, 'zh');
  expect(model.sections.filter(section => section.category === 'scramble').flatMap(section => section.rows))
    .toContainEqual(expect.objectContaining({ key: 'scramble222Mode' }));
});
