import type { TimerSettings } from '../_lib/settings';

// Keep the Solo display and scramble preview preferences. Only the test's
// input, scramble source and solution aids need overrides.
const overrides = {
  timingEnabled: true, manualInput: false, hideTime: false, stackmatInputMode: 'normal',
  scrambleSource: 'random', wcaUseOptimal: false, syncSeed: null,
  autoOpenSolution: false, autoRecap: false, liveSolutionAnalysis: false,
} satisfies Partial<TimerSettings>;

export function assessmentSettings(preferences: TimerSettings): TimerSettings {
  return { ...preferences, ...overrides };
}

export function fixedAssessmentSetting(path: string | null) {
  return path !== null && Object.hasOwn(overrides, path);
}
