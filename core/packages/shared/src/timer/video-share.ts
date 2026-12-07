// A portable result records the notation the sender actually saw. All times in
// the notation are relative to start, which is measured in seconds in the movie.
export interface VideoReviewSnapshot {
  cubeReplay?: CapturedCubeReplay;
  wireframes?: SharedWireframe[];
  start: number;
  end: number;
  scramble: string;
  text: string;
  captionHeader: string;
  timeline: { offset: number; timestampMs: number }[];
  rawScramble: string;
  rawMoves: { m: string; ts: number }[];
  openingMs: number;
}

export const videoShareId = (id: string) => /^v_[A-Za-z0-9_-]{12}$/.test(id);
export const VIDEO_SHARE_MAX_BYTES = 200 * 1024 * 1024;

const snapshotFields = new Set(['start', 'end', 'scramble', 'text', 'captionHeader', 'timeline', 'rawScramble', 'rawMoves', 'openingMs', 'cubeReplay', 'wireframes']);

export function isVideoReviewSnapshot(value: unknown): value is VideoReviewSnapshot {
  if (!value || typeof value !== 'object') return false;
  if (Object.keys(value).some(key => !snapshotFields.has(key))) return false;
  const v = value as Partial<VideoReviewSnapshot>;
  const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  const string = (s: unknown, max: number) => typeof s === 'string' && s.length <= max;
  return (v.wireframes === undefined || Array.isArray(v.wireframes) && v.wireframes.every(row =>
    row && finite(row.timestamp) && Array.isArray(row.polygons) && row.polygons.every(poly => Array.isArray(poly)
      && poly.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)))))
    && (v.cubeReplay === undefined || validReplay(v.cubeReplay)) && finite(v.start) && v.start >= 0 && finite(v.end) && v.end > v.start
    && finite(v.openingMs) && string(v.scramble, 16000) && string(v.rawScramble, 16000)
    && string(v.captionHeader, 256) && typeof v.text === 'string' && !!v.text.trim() && v.text.length <= 64000
    && Array.isArray(v.timeline) && v.timeline.length <= 10000 && v.timeline.every(row => row
      && Number.isSafeInteger(row.offset) && row.offset >= 0 && row.offset <= v.text!.length && finite(row.timestampMs))
    && Array.isArray(v.rawMoves) && v.rawMoves.length <= 10000 && v.rawMoves.every(row => row && string(row.m, 20) && finite(row.ts));
}

type V3 = [number, number, number];
type Quaternion = [number, number, number, number];
export interface CapturedCubeReplay {
  moves: string[][];
  rows: { frame: number; pose: { rotation: Quaternion; axis: number; angles: V3; state: number };
    phases: { axis: number; start: V3; end: V3; state: number }[] }[];
  views: Record<string, Quaternion>;
}

function validReplay(replay: CapturedCubeReplay) {
  const vector = (v: unknown, n: number) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
  const state = (n: number) => Number.isInteger(n) && n >= 0 && n < replay.moves.length;
  const axis = (n: number) => Number.isInteger(n) && n >= 0 && n <= 2;
  return replay && Array.isArray(replay.moves) && replay.moves.every(row => Array.isArray(row)
    && row.every(m => typeof m === 'string' && m.length <= 24))
    && !!replay.views && typeof replay.views === 'object' && Object.values(replay.views).every(q => vector(q, 4))
    && Array.isArray(replay.rows) && replay.rows.every(row => row && Number.isFinite(row.frame)
      && row.pose && vector(row.pose.rotation, 4) && vector(row.pose.angles, 3) && axis(row.pose.axis) && state(row.pose.state)
      && Array.isArray(row.phases) && row.phases.every(p => p && axis(p.axis) && state(p.state) && vector(p.start, 3) && vector(p.end, 3)));
}

/** Image coordinates in ten-thousandths of the original movie dimensions. */
export interface SharedWireframe { timestamp: number; polygons: [number, number][][] }
