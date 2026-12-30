import { animationWindows, prepareCaptions } from '../recon-captions';
import { framingKey } from './framing';
import { manualCues } from './manual-timing';
import { bounds, type Clip, type Project } from './project';

export function filmCues(clip: Clip) {
  if (!clip.replay?.manual) return clip.captions ?? [];
  const { start, stop, ready, score } = bounds(clip, false);
  if (!ready || !score?.raw) return [];
  return manualCues(clip.replay.manual, start, stop, framingKey(clip));
}

export function canSimulate(clip: Clip) {
  if (clip.replay?.manual) {
    const { ready, score } = bounds(clip, false);
    return ready && !!score?.raw && !!clip.replay.manual.stages.length;
  }
  return !!clip.replay?.captured?.rows.length && !!clip.captions?.some(c => c.marks?.some(Boolean));
}

export function simulated(clip: Clip) {
  return !!clip.replay?.simulation && canSimulate(clip);
}

const wide = { width: 1920, height: 1080, landscape: true, tableHeight: 944 } as const;

// The hit area and the exported crop share the same coordinates at any preview size.
export function filmInset(position?: Project['inset']) {
  const scale = .44, width = 1080 * scale, height = 608 * scale;
  const margin = 36;
  const x = Math.max(margin, Math.min(position?.x ?? margin, wide.width - width - margin));
  const y = Math.max(margin, Math.min(position?.y ?? margin, wide.tableHeight - height - margin));
  return { x, y, width, height, scale };
}

// One frame size per film, even when only some attempts have reconstructions.
export function filmLayout(project: Project) {
  return project.landscape && project.clips.some(simulated)
    ? wide
    : { width: 1080, height: 1920, landscape: false } as const;
}

export function canShowHands(clip: Clip) {
  if (!simulated(clip) || !['222', '333', '444'].includes(clip.replay?.manual?.puzzle ?? '333')) return false;
  const { ready, score } = bounds(clip, false);
  return ready && !!score?.raw;
}

export class FilmHandsError extends Error {}

export function showHands(clip: Clip) {
  return clip.replay?.hands === true && canShowHands(clip);
}

// The same recording always gets the same table and landing, including after a draft reload.
export function filmSeed(key: string) {
  let seed = 2166136261;
  for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return seed;
}

export function tableVariation(key: string) {
  const seed = filmSeed(key);
  return { cloth: seed & 1 ? 'violet' : 'teal', landing: 1.2 + ((seed >>> 8) % 100) / 100 };
}

export function performanceTrack(clip: Clip) {
  const { start, stop, score } = bounds(clip, false);
  const cues = prepareCaptions(filmCues(clip));
  const moves = cues.flatMap((cue, stage) => cue.turns.map(turn => ({ ...turn, stage })))
    .filter(m => Number.isFinite(m.from) && Number.isFinite(m.to));
  const turns = animationWindows(moves).map((window, i) => ({ ...window, text: moves[i].text, stage: moves[i].stage }));
  // Keep the notation in place between measured turns. Shared commit frames
  // use the same ordered windows as sound, including rewritten gestures.
  const lines = cues.map((cue, i) => ({
    name: cue.text.split('//')[1]?.replace(/\s*\([\d.]+\)\s*$/, '').trim(),
    moves: turns.filter(turn => turn.stage === i),
  })).filter(line => line.moves.length);
  function caption(time: number) {
    return lines.findLast(line => line.moves[0].start <= time) ?? lines[0];
  }
  const first = turns[0]?.start ?? start;
  const last = turns.at(-1)?.end ?? stop;
  // Contact and release are estimates, constrained by the last measured twist.
  const pickup = Math.min(first, Math.max(start, first - .1));
  const impact = Math.max(last, stop - .1);
  const release = Math.max(first, impact - .14);
  const precision = /\.\d{3}(?:\s*\+2)?$/.test(clip.score.trim()) ? 3 : 2;
  function reading(time: number) {
    if (!score?.raw || clip.stop == null) return '—';
    const done = time >= stop - 1e-6;
    const ms = done ? Math.round(score.raw * 1000) : Math.max(0, Math.floor((time - start) * 1000 + 1e-6));
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(done ? precision : 3);
    return minutes ? minutes + ':' + (ms % 60000 < 10000 ? '0' : '') + seconds : seconds;
  }
  return { start, stop, pickup, release, impact, turns, reading, caption };
}

export type PerformanceTrack = ReturnType<typeof performanceTrack>;
