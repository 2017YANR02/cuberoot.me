import { assessmentLimits, assessmentStages, stageFromAo5 } from '@cuberoot/shared/timer/stage-assessment';
import { practiceMilestone } from './platform-stage-assessment';
import { persistItem } from './safe-storage';

// A recommendation preference never enters the assessment or homework APIs.
export type StageEstimate =
  | { kind: 'beginner' | 'unsure' | 'inconsistent' }
  | { kind: 'time' | 'single'; ms: number }
  | { kind: 'recent'; ms: number; count: number };

export type EstimateChoice = { at: number; estimate?: StageEstimate; previous?: StageEstimate };
export const estimatePrefix = (owner: string) => `cuberoot:platform:estimate:v1:${owner}:`;
const key = (owner: string, event: string) => estimatePrefix(owner) + event;

function validEstimate(value: StageEstimate | undefined) {
  if (!value || typeof value !== 'object') return;
  if (value.kind === 'beginner' || value.kind === 'unsure' || value.kind === 'inconsistent') return { kind: value.kind };
  if (!('ms' in value) || !Number.isFinite(value.ms) || value.ms <= 0 || value.ms > 86_402_000) return;
  if (value.kind === 'time' || value.kind === 'single') return { kind: value.kind, ms: value.ms };
  if (value.kind === 'recent' && Number.isInteger(value.count) && value.count >= 5 && value.count <= 12) return value;
}

export function readEstimateChoice(owner: string, event: string): EstimateChoice | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(key(owner, event)) ?? 'null');
    if (Number.isSafeInteger(value?.at) && value.at > 0) {
      return { at: value.at, estimate: validEstimate(value.estimate), previous: validEstimate(value.previous) };
    }
  } catch { /* Recommendations still work without storage. */ }
}

export function saveStageEstimate(owner: string, event: string, estimate?: StageEstimate, previous?: StageEstimate, at = Date.now()) {
  return persistItem(key(owner, event), JSON.stringify({ at, estimate, previous }));
}

// The first 3×3 time goal is also useful after a slower successful solve.
// This is a course target, never a claim about the learner's consistency.
export function estimateTarget(event: string, ms: number) {
  if (event !== '333') return practiceMilestone(ms) || Math.ceil(ms / 1000);
  const stage = stageFromAo5(ms);
  return assessmentLimits[Math.max(1, assessmentStages.indexOf(stage))]! / 1000;
}
