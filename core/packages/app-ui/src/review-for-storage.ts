import { htm, stm } from '@cuberoot/shared/alg-notation';
import { findTokenPositions } from '@cuberoot/timer-ui/recon/text-tokens';
import type { ReviewResult } from '@cuberoot/timer-ui/video/review';

// Keep the measured turns and camera poses intact. The report plays the
// corrected notation against those turns via its gesture index ranges.
export function reviewForStorage(review: ReviewResult): ReviewResult {
  const { notation, text, rawMoves } = review;
  if (!notation?.analysis.solved || !rawMoves?.length) return review;
  const { analysis } = notation;
  const result = { ...analysis.result, cameraNotation: true };
  if (text !== result.text) {
    const times = new Map(review.timeline.map(row => [row.offset, row.timestampMs]));
    const origin = notation.observation.solveStartMs ?? 0;
    const lines: typeof result.lines = [];
    let offset = 0;
    let cursor = 0;
    let inspection = '';
    for (const row of text.split('\n')) {
      const base = offset;
      offset += row.length + 1;
      const tokens = findTokenPositions(row);
      if (!tokens.length) continue;
      const label = row.split('//')[1]?.trim() || null;
      if (!lines.length && label && /^(?:insp|inspection|观察)$/i.test(label)) {
        inspection = tokens.map(token => token.text).join(' ');
        continue;
      }
      const moveRanges = tokens.map(token => {
        const time = times.get(base + token.end) ?? rawMoves[cursor].ts;
        while (cursor + 1 < rawMoves.length && rawMoves[cursor].ts < time) cursor++;
        const ts = Math.max(0, time - origin);
        return { token: token.text, ts, endTs: ts, startIdx: cursor, endIdx: cursor };
      });
      const stage = result.lines[lines.length];
      lines.push({
        key: stage?.key ?? `edit-${lines.length}`, kind: stage?.kind ?? 'training', label,
        moves: moveRanges.map(move => move.token), moveRanges, fromIdx: moveRanges[0].startIdx,
        toIdx: moveRanges.at(-1)!.endIdx, recognitionMs: null, executionMs: null, stepMs: null,
      });
    }
    result.lines = lines;
    result.inspection = inspection;
    result.presentation = undefined;
    result.methodStages = undefined;
    result.text = text;
    result.turns = htm(text);
    result.stm = stm(text);
    result.tps = result.seconds > 0 ? result.turns / result.seconds : null;
  }
  return { ...review, notation: { ...notation, analysis: { ...analysis, result } } };
}
