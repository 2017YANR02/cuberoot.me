import { getSettings } from '../_lib/settings';

// Native Tools embeds forward the host's inspection choice to guided runs.
export function embeddedInspectionSec() {
  if (typeof document === 'undefined') return undefined;
  let choice = document.documentElement.dataset.installedTimerInspection;
  try { choice ??= sessionStorage.getItem('cuberoot.native-timer-inspection') ?? undefined; }
  catch { /* Browser settings are used when the host preference is unavailable. */ }
  return choice === '15' ? 15 : choice === '0' ? 0 : undefined;
}

export function assessmentInspectionSec() {
  return embeddedInspectionSec() ?? getSettings().inspectionSec;
}
