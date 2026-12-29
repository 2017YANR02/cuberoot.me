import type { TimerSettings } from '../_lib/settings';

type Source = TimerSettings['scrambleSource'];

/** Only an explicit entry link may replace a saved source on the first visit. */
export function soloEntrySource(preferred: Source, param: string | null): Source {
  if (param === null) return preferred;
  return param === 'manual' || param === 'wca' ? param : 'random';
}

/** An implicit offline fallback is a view of the preference, never a session edit. */
export function soloSourceSettings(preferences: TimerSettings, param: string | null, offline: boolean): TimerSettings {
  if (!offline || param !== null || preferences.scrambleSource !== 'wca') return preferences;
  return { ...preferences, scrambleSource: 'random' };
}

export function soloSourceParam(preferred: Source, offline: boolean, explicit: boolean) {
  // Normally WCA is represented by the absence of a parameter. Offline that
  // would turn an explicit link (or a menu selection) into an implicit fallback.
  return preferred === 'wca' && !(offline && explicit) ? null : preferred;
}
