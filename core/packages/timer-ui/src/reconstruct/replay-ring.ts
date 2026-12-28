import { CUBE_FACE_FOR_COLOR_LETTER, CUBE_FILL, type CubeColorLetter } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { TIMER_COLOR_DUAL_PAIRS } from '@cuberoot/shared/timer/color-subsets';
import type { SolveMove } from '@cuberoot/shared/timer/types';
import { crossColorFromLabels, cubeColorGroups, f2lDisplayColors } from '../cube-color-model';

export type RingStage = {
  fromMs: number;
  toMs: number;
  label: string;
  kind: string;
  comment?: string | null;
};

const tau = 2 * Math.PI;
const seconds = (ms: number) => (ms / 1000).toFixed(2);
const point = (t: number, radius: number) => {
  const angle = t * tau;
  return [radius * Math.sin(angle), -radius * Math.cos(angle)].map(n => +n.toFixed(2));
};

// Leave a narrow seam between the two endpoints so both are selectable.
export const ringAngle = (t: number) => 3 + 354 * t;
export function ringFraction(x: number, y: number, previous?: number) {
  const angle = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
  if (previous !== undefined && previous > .9 && angle < 36) return 1;
  if (previous !== undefined && previous < .1 && angle > 324) return 0;
  return Math.min(1, Math.max(0, (angle - 3) / 354));
}

export function ringSector(start: number, end: number, inner: number, outer: number) {
  const a = ringAngle(start) / 360, b = ringAngle(end) / 360;
  const arc = (r: number, sweep: number, t: number) =>
    `A${r} ${r} 0 ${b - a > .5 ? 1 : 0} ${sweep} ${point(t, r)}`;
  return `M${point(a, outer)}${arc(outer, 1, b)}L${point(b, inner)}${arc(inner, 0, a)}Z`;
}

const sticker = (letter: string) => CUBE_FILL[CUBE_FACE_FOR_COLOR_LETTER[letter as CubeColorLetter]];
const fallback = ['#d4b85a', '#5aa8d4', '#d4885a', '#ad8bfa'];

export function replayRing(stages: RingStage[], moves: SolveMove[], totalMs: number, cfop: boolean) {
  const span = Math.max(1, totalMs);
  const cross = crossColorFromLabels(stages.map(stage => stage.comment));
  const top = TIMER_COLOR_DUAL_PAIRS.find(pair => cross && pair.letters.includes(cross))?.letters.find(c => c !== cross);
  const bars: { start: number; mid: number; width: number; height: number; fills: string[] }[] = [];
  const paths: { start: number; d: string; preview: string; fill: string }[] = [];
  const labels: { text: string; transform: string; pause: boolean }[] = [];
  const rails: string[] = [];
  function caption(start: number, end: number, name: string, pause = false) {
    const radius = pause ? 171 : 131;
    const angle = ringAngle((start + end) / 2) / 360;
    const space = (end - start) * radius * (ringAngle(1) - ringAngle(0)) * tau / 360 - 6;
    const full = pause ? seconds((end - start) * span) : name + ' ' + seconds((end - start) * span);
    const fits = (text: string) => text.replace(/[^\x00-\x7f]/g, 'xx').length * 8 <= space;
    const text = fits(full) ? full : pause ? '' : name;
    if (!text || !fits(text)) return;
    const rotation = angle * 360 + (angle > .25 && angle < .75 ? 180 : 0);
    labels.push({ text, pause, transform: `translate(${point(angle, radius)}) rotate(${rotation})` });
  }

  // Sample a moving 400 ms window. Count the recorded turns (including
  // recognition AUFs), never the number of displayed notation tokens.
  const times = moves.filter(move => !/^[xyz]/.test(move.m)).map(move => move.ts);
  // A short break between stages is meaningful even below the report's
  // 500 ms threshold for a pause within an algorithm.
  const boundaries = new Set(stages.map(stage => stage.fromMs));
  const runs: { start: number; end: number }[] = [];
  for (const time of times) {
    const last = runs.at(-1);
    if (last && time - last.end <= (boundaries.has(last.end) ? 250 : 500)) last.end = time;
    else runs.push({ start: time, end: time });
  }
  let previous = 0;
  for (const run of runs) {
    // Encoder timestamps are completions. Give isolated turns a visible footprint.
    if (run.start - previous > 250) caption(previous / span, run.start / span, '', true);
    if (run.start === run.end) {
      run.start = Math.max(0, run.start - 80);
      if (run.end === 0) run.end = Math.min(span, 80);
    }
    previous = run.end;
  }
  if (span - previous > 500) caption(previous / span, 1, '', true);

  let left = 0, right = 0;
  const sections = [...stages];
  const tail = sections.at(-1)?.toMs ?? 0;
  if (tail < span) sections.push({ fromMs: tail, toMs: span, kind: '', label: '' });
  for (const [i, stage] of sections.entries()) {
    const start = Math.max(0, stage.fromMs) / span, end = Math.min(span, stage.toMs) / span;
    if (end <= start) continue;
    const gap = Math.min(.002, (end - start) / 5);
    rails.push(ringSector(start + gap, end - gap, 143, 145));
    if (stage.label) caption(start, end, stage.label);
    const pair = cubeColorGroups(stage.comment ?? '').find(group => group.colors.length === 2)?.colors;
    const letters = !cfop ? null : stage.kind === 'cross' ? cross : stage.kind === 'oll' ? top
      : stage.kind === 'f2l' && pair ? f2lDisplayColors(pair, cross) : null;
    const tone = cfop ? ['cross', 'f2l', 'oll', 'pll'].indexOf(stage.kind) : i % 4;
    const fills = letters ? [...letters].map(sticker) : [fallback[tone < 0 ? 1 : tone]];
    for (const run of runs) {
      const a = Math.max(start, run.start / span), b = Math.min(end, run.end / span);
      if (b <= a) continue;
      const count = Math.ceil((b - a) * Math.min(110, span / 120));
      for (let j = 0; j < count; j++) {
        const width = (b - a) / count;
        const mid = a + (j + .5) * width;
        while (left < times.length && times[left] < mid * span - 200) left++;
        while (right < times.length && times[right] <= mid * span + 200) right++;
        const height = 9 + 35 * (1 - Math.exp(-(right - left) / 4));
        const half = width / 2 - Math.min(.00065, width * .08);
        // Keep both stickers visible at a uniform height until the playhead passes.
        const band = (h: number, k: number) => ringSector(mid - half, mid + half,
          150 + h * k / fills.length, 150 + h * (k + 1) / fills.length);
        bars.push({ start: mid - half, mid, width: half * 2, height, fills });
        fills.forEach((fill, k) => paths.push({ start: mid - half, fill, d: band(height, k), preview: band(6, k) }));
      }
    }
  }
  return { paths, bars, rails, labels };
}
