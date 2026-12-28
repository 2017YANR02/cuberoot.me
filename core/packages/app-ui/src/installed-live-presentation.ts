import { normalizeSoloLayout, normalizeTimerTypography, type TimerStoreSettings } from '@cuberoot/shared/timer';
import type { TimerLiveState } from '@cuberoot/shared/timer/live-share';
import type { SmartCubeGuidanceState } from '@cuberoot/shared/smart-cube/scramble-guidance';
import type { MobileScrambleSource } from './mobile-scramble-history';

// Keep all three fields mandatory for new publishers while the viewer accepts older hosts.
// Only presentational preferences belong on the wire, never the store or its scramble lists.
export function installedLivePresentation(
  contentId: string | undefined,
  source: MobileScrambleSource,
  settings: TimerStoreSettings | undefined,
  guidance: SmartCubeGuidanceState | null,
  displayedMatch: boolean | null,
): Required<Pick<TimerLiveState, 'controls' | 'appearance' | 'guidance'>> {
  return {
    controls: { contentId: contentId ?? 'solve', source },
    appearance: { ...normalizeTimerTypography(settings ?? {}), soloLayout: normalizeSoloLayout(settings?.soloLayout) },
    guidance: {
      hint: guidance?.hint ?? null,
      correctionActive: guidance?.correctionActive ?? false,
      match: guidance ? displayedMatch : null,
    },
  };
}
