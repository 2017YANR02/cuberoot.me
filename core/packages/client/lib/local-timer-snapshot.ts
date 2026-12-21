// Reading outside the timer must never initialize, migrate, or replace it.
// A malformed newer store takes precedence over any older copy.
export async function localTimerSnapshot() {
  if (typeof indexedDB !== 'undefined') {
    const { TimerRecordStore, indexedTimerRows, webTimerDatabaseName } = await import('@cuberoot/timer-ui/timer-storage');
    const snapshot = await new TimerRecordStore(indexedTimerRows(webTimerDatabaseName)).load();
    if (snapshot) return JSON.stringify(snapshot.database);
  }
  return localStorage.getItem('cuberoot-timer.v3') ?? localStorage.getItem('cuberoot-timer.v2') ?? localStorage.getItem('cuberoot-timer.v1');
}
