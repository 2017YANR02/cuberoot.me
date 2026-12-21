// A busy frame can delay dispatch past the start signal. Use the instant
// the player pressed, normalizing older epoch timestamps to the page clock.
export function inputTime(stamp: number): number {
  const now = performance.now();
  const ms = stamp >= 1e12 ? stamp - performance.timeOrigin : stamp;
  return Number.isFinite(ms) && ms >= 0 ? Math.min(ms, now) : now;
}
