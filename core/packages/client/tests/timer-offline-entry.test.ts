// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { DEFAULTS } from '@/app/[lang]/timer/_lib/settings';
import { soloEntrySource, soloSourceParam, soloSourceSettings } from '@/app/[lang]/timer/_shell/soloSource';
import { timerSessionScramble } from '@cuberoot/shared/timer/persistence';

it('temporarily substitutes a local source without changing a saved real scramble session', () => {
  const preferences = { ...DEFAULTS, scrambleSource: 'wca' as const, wcaComp: 'TestOpen2026' };
  const saved = timerSessionScramble({ ...preferences, scramble222Mode: 'wca', scramble222Type: 'full' }, 'wca');
  const param = soloSourceParam(saved.scrambleSource, true, false);
  expect(param).toBeNull();
  const display = soloSourceSettings(preferences, param, true);
  expect(display.scrambleSource).toBe('random');
  expect(soloSourceSettings(preferences, param, false)).toMatchObject({
    scrambleSource: 'wca', wcaComp: 'TestOpen2026',
  });
});

it.each(['random', 'manual', 'wca'] as const)('honors explicit %s links on an offline revisit', param => {
  const preferred = soloEntrySource('manual', param);
  const route = soloSourceParam(preferred, true, true);
  expect(route).toBe(param);
  expect(soloSourceSettings({ ...DEFAULTS, scrambleSource: preferred }, route, true).scrambleSource).toBe(param);
});

it('leaves a local manual queue available without connectivity', () => {
  const preferences = { ...DEFAULTS, scrambleSource: 'manual' as const, manualScrambles: "U F'" };
  expect(soloSourceSettings(preferences, null, true)).toBe(preferences);
});
