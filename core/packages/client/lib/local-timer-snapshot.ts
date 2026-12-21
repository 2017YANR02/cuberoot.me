// Reading outside the timer must never initialize, migrate, or replace it.
// A malformed newer store takes precedence over any older copy.
export function localTimerSnapshot() {
  return localStorage.getItem('cuberoot-timer.v3') ?? localStorage.getItem('cuberoot-timer.v2') ?? localStorage.getItem('cuberoot-timer.v1');
}
