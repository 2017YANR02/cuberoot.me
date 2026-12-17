import type { SpeedTrack } from '@cuberoot/shared/teaching';
export { LESSONS } from '@cuberoot/shared/speed-training';

export function practicePath(track: SpeedTrack, id?: string, turn = false) {
  const params = new URLSearchParams({ track });
  if (id) params.set('q', id);
  if (turn) params.set('mode', 'turn');
  return '/speed-training?' + params;
}

// Stable for server rendering and for matching paper questions to answer keys.
// New attempts can reorder the options without changing saved choice IDs.
export function answerOrder(id: string, attempt = 0) {
  const seed = Array.from(id).reduce((hash, char) => hash * 31 % 997 + char.charCodeAt(0), 0) + attempt;
  return [0, 1, 2].map(n => (seed + n * (1 + seed % 2)) % 3);
}
