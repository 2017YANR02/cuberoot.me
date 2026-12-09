import { DNF, trimmedAverage } from './average-calculator';

export const assessmentStages = ['first-solve', 'sub60', 'sub30', 'sub20', 'sub15', 'sub10'] as const;
export const assessmentLimits = [120000, 60000, 30000, 20000, 15000, 10000] as const;
export type AssessmentStage = typeof assessmentStages[number];
export type AssessmentSolve = { ms: number; penalty: 'ok' | '+2' | 'dnf' };
export type StageAssessment = { ao5Ms: number | null; solves: AssessmentSolve[]; measuredAt: string };
export type MeasuredStage = StageAssessment & { stage: AssessmentStage };

export function stageFromAo5(ao5Ms: number | null): AssessmentStage {
  if (ao5Ms === null) return 'first-solve';
  for (let index = assessmentLimits.length - 1; index > 0; index--) {
    if (ao5Ms <= assessmentLimits[index]!) return assessmentStages[index]!;
  }
  return 'first-solve';
}

export function isAssessmentSolve(value: unknown): value is AssessmentSolve {
  if (!value || typeof value !== 'object') return false;
  const { ms, penalty } = value as AssessmentSolve;
  return Number.isSafeInteger(ms) && ms > 0 && ms <= 86400000 && ['ok', '+2', 'dnf'].includes(penalty);
}

export function assessmentTime(solve: AssessmentSolve): number {
  return solve.penalty === 'dnf' ? DNF : Math.floor(solve.ms / 10) + (solve.penalty === '+2' ? 200 : 0);
}

export function assessmentAverage(solves: AssessmentSolve[]): number | null {
  const average = trimmedAverage(solves.map(assessmentTime), 5);
  return Number.isFinite(average) && average >= 0 ? Math.round(average * 10) : null;
}

export function isStageAssessment(value: unknown): value is StageAssessment {
  if (!value || typeof value !== 'object') return false;
  const { ao5Ms, solves, measuredAt } = value as StageAssessment;
  return typeof measuredAt === 'string' && Number.isFinite(Date.parse(measuredAt))
    && new Date(measuredAt).toISOString() === measuredAt
    && Array.isArray(solves) && solves.length === 5 && solves.every(isAssessmentSolve)
    && ao5Ms === assessmentAverage(solves);
}

export function stageProgress(stage: AssessmentStage, ao5Ms: number | null) {
  const index = assessmentStages.indexOf(stage);
  const next = assessmentStages[index + 1];
  const limit = assessmentLimits[index + 1];
  if (!next || limit === undefined) return null;
  const upper = assessmentLimits[index]!;
  return {
    next, limit,
    gap: ao5Ms === null ? null : Math.max(0, ao5Ms - limit),
    progress: ao5Ms === null ? 0 : Math.max(0, Math.min(1, (upper - ao5Ms) / (upper - limit))),
  };
}
