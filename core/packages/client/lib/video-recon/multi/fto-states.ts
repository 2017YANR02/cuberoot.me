import { clamp, type FtoReading } from './fto-observation';
import type { FtoTrack } from './fto-trajectory';

export interface FtoPause extends FtoReading {
  start: number;
  end: number;
  startTime: number;
  endTime: number;
  center: number;
  support: number;
}

export function reliability(row: FtoTrack) {
  return clamp((row.fit - .15) / .24) * clamp(row.total / 10);
}

/** Each visible slot votes for a piece colour. In a pause an uncovered
 * sticker should retain its colour even while the grip changes. Minimise
 * disagreement plus a boundary cost, carrying no penalty across occlusion. */
export function ftoStates(track: FtoTrack[]) {
  const n = track.length;
  const source = track.map(row => {
    const scale = reliability(row);
    const slots = [];
    for (let k = 0; k < 72; k++) if (row.weight[k] > .08) slots.push({ k, index: k*8+row.ink[k], weight: row.weight[k]*scale });
    return slots;
  });
  // Every temporal resolution uses the same interval disagreement. Build
  // this triangular table once, bounded by the tracker's frame limit.
  const costs = Array.from({ length: n+1 }, (_, end) => new Float64Array(end));
  const votes = new Float64Array(72*8), largest = new Float64Array(72);
  for (let end = 1; end <= n; end++) {
    votes.fill(0); largest.fill(0);
    let cost = 0;
    for (let i = end-1; i >= 0; i--) {
      for (const { k, index, weight } of source[i]) {
        const v = votes[index] += weight;
        cost += weight - Math.max(0, v - largest[k]);
        if (v > largest[k]) largest[k] = v;
      }
      costs[end][i] = cost;
    }
  }
  function pause(start: number, end: number): FtoPause {
    votes.fill(0);
    let support = 0, moment = 0;
    for (let i = start; i < end; i++) {
      const taper = Math.min(1, .47 * (i+1-start), .47 * (end-i));
      const s = reliability(track[i]) * taper;
      moment += i*s;
      support += s;
      for (const {index, weight} of source[i]) votes[index] += weight * taper;
    }
    const ink = new Uint8Array(72), weight = new Float32Array(72);
    let total = 0;
    for (let k = 0; k < 72; k++) {
      let best = 0, count = 0;
      for (let c = 0; c < 8; c++) {
        const v = votes[k*8+c];
        if (v > best) { best = v; ink[k] = c; }
        count += v;
      }
      if (!best) continue;
      const observed = clamp(count / Math.max(1.5,.73*support));
      weight[k] = Math.sqrt(observed) * clamp((1.85*best - .85*count) / count);
      total += weight[k];
    }
    return { start, end: end-1, startTime: track[start].time, endTime: track[end-1].time,
      center: support ? Math.round(moment / support) : start, ink, weight, total, support };
  }
  function partition(boundary: number) {
    const loss = new Float64Array(n+1), split = new Int16Array(n+1);
    for (let end = 1; end <= n; end++) {
      loss[end] = Infinity;
      for (let i = end-1; i >= 0; i--) {
        const value = loss[i] + costs[end][i] + boundary;
        if (value < loss[end]) { split[end] = i; loss[end] = value; }
      }
    }
    const pauses: FtoPause[] = [];
    for (let end = n; end > 0; end = split[end]) {
      const p = pause(split[end], end);
      if (p.support > .5 && p.total > 4) pauses.push(p);
    }
    return pauses.reverse();
  }
  return { pause, partition };
}
