import { persistItem } from './safe-storage';
import { assessmentStages, isStageAssessment, stageFromAo5, type AssessmentStage, type MeasuredStage, type StageAssessment } from '@cuberoot/shared/timer/stage-assessment';

export type AccountStage = { stage: string | null; assessment?: StageAssessment | null };

export function asAssessmentStage(value: string | null | undefined): AssessmentStage | undefined {
  return assessmentStages.find(stage => stage === value);
}

export function resolveStageSource(account?: AccountStage, local?: MeasuredStage, reference?: AssessmentStage | null) {
  if (account?.assessment) {
    const measured = stageFromAo5(account.assessment.ao5Ms);
    const stage = asAssessmentStage(account.stage) ?? measured;
    return { source: stage === measured ? 'assessed' : 'manual', stage, assessment: account.assessment } as const;
  }
  if (local) return { source: 'assessed', stage: local.stage, assessment: local } as const;
  const legacy = asAssessmentStage(account?.stage);
  if (legacy) return { source: 'legacy', stage: legacy } as const;
  if (reference) return { source: 'reference', stage: reference } as const;
  return { source: 'untested', stage: 'first-solve' } as const;
}

const key = (owner: string) => `cuberoot-platform-stage-assessment:v1:${owner}`;

export function readStageAssessment(owner: string): MeasuredStage | undefined {
  try {
    const record: unknown = JSON.parse(localStorage.getItem(key(owner)) ?? 'null');
    if (isStageAssessment(record)) return { ...record, stage: stageFromAo5(record.ao5Ms) };
  } catch { /* Storage may be unavailable. */ }
}

export function storeStageAssessment(owner: string, record: MeasuredStage) {
  persistItem(key(owner), JSON.stringify(record));
}

export function stageAssessmentReturn(value: string | null) {
  if (!value || !/^\/(?:zh\/)?platform(?:[/?#]|$)/.test(value) || /[\\\u0000-\u001f]/.test(value)) return '/platform';
  const resolved = new URL(value, 'https://cuberoot.me');
  if (!/^\/(?:zh\/)?platform(?:\/|$)/.test(resolved.pathname)) return '/platform';
  return resolved.pathname + resolved.search + resolved.hash;
}

export function stageAssessmentHref(returnTo: string) {
  return `/timer?${new URLSearchParams({ event: '333', assess: 'stage', return: returnTo })}`;
}
