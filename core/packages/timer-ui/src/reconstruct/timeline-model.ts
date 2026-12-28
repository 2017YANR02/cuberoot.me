import type { ReconTextLine } from '@cuberoot/shared/timer/reconstruct/recon-text';
import type { SolveMove } from '@cuberoot/shared/timer/reconstruct/stage-segments';
import { METHODS } from '@cuberoot/shared/timer/reconstruct/methods';
import type { ReconstructionType } from '@cuberoot/shared/timer/reconstruct/recon-text';
type StageKey = 'cross' | 'f2l' | 'oll' | 'pll';

interface StageSpan {
  comment?: string | null;
  key: string;
  color: StageKey;
  label: string;
  fromMs: number;
  toMs: number;
  ms: number;
}

/** 轨道上的一段:一步的「在看」或「在拧」。 */
interface Seg {
  key: string;
  stage: string;
  color: StageKey;
  pause: boolean;
  fromMs: number;
  toMs: number;
  moves: string;
  label: string;
}

export function timelineExecutionAt(segs: readonly Seg[], at: number) {
  return segs.find(segment => !segment.pause && at >= segment.fromMs && at < segment.toMs);
}

export function timelineTooltipOffset(left: number, right: number, viewportWidth: number) {
  return right > viewportWidth - 8 ? viewportWidth - 8 - right : left < 8 ? 8 - left : 0;
}

const stageOfLine = (kind: ReconTextLine['kind']): StageKey => (
  kind === 'inspection' || kind === 'cross' ? 'cross' : kind === 'f2l' ? 'f2l' : kind === 'training' ? 'pll' : kind
);


export function reconstructionTimeline(lines: ReconTextLine[], moves: SolveMove[], method: ReconstructionType, tr: (text: {zh:string;en:string}) => string) {
  const segs: Seg[] = [];
  const stages: StageSpan[] = [];
  const names: Record<StageKey, string> = {
    cross: tr({ zh: '十字', en: 'CROSS' }), f2l: 'F2L', oll: 'OLL', pll: 'PLL',
  };
  let pairNumber = 0;
  for (const line of lines) {
    const color = stageOfLine(line.kind);
    const stage = line.stageKey ?? (method === 'cfop' ? color
      : line.key === 'tail' && method !== 'training' ? METHODS[method].stages.at(-1)!.key : line.key);
    const fromMs = line.fromMs ?? (line.fromIdx > 0 ? (moves[line.fromIdx - 1]?.ts ?? 0) : 0);
    const toMs = line.toMs ?? moves[line.toIdx]?.ts ?? fromMs;
    // Hover follows the report's recognition/execution split. The ring samples
    // actual motion separately, since recognition can include adjustment turns.
    const recog = Math.max(0, Math.min(line.recognitionMs ?? 0, toMs - fromMs));
    const details = { stage, color, moves: line.moves.join(' '), label: line.label ?? stage };
    if (recog > 0) {
      segs.push({ key: line.key + '-p', pause: true, fromMs, toMs: fromMs + recog, ...details });
    }
    segs.push({ key: line.key, pause: method === 'training' && line.kind === 'inspection',
      fromMs: fromMs + recog, toMs, ...details });

    if (toMs <= fromMs) continue;
    const last = stages.at(-1);
    const pair = method === 'cfop' && line.kind === 'f2l' && line.key !== 'f2l';
    if (last && last.key === stage && !pair) {
      last.toMs = toMs;
      last.ms += toMs - fromMs;
      continue;
    }
    const definition = method === 'training' ? undefined : METHODS[method].stages.find(item => item.key === stage);
    const name = method === 'cfop' ? names[color] : definition ? tr(definition) : line.label ?? stage;
    stages.push({ key: stage, color, comment: line.label, label: pair ? 'F' + ++pairNumber : name,
      fromMs, toMs, ms: toMs - fromMs });
  }
  return { segs, stages: stages.map(stage => ({ ...stage, timeText: (stage.ms / 1000).toFixed(2) })) };
}

export { replayRing, ringAngle, ringFraction, type RingStage } from './replay-ring';
