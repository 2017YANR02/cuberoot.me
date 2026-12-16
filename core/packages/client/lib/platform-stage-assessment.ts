import { persistItem } from './safe-storage';
import { PLATFORM_COURSE_EVENT_IDS } from '@cuberoot/shared/platform';
import { timerEventIdFromSelector } from '@cuberoot/shared/timer/event-catalog';
import { timerScrambleCapability } from '@cuberoot/shared/timer/scramble-capabilities';
import { eventDefaultFormat } from '@cuberoot/shared/timer/stats';
import { toWcaSpelling, type EventId } from '@cuberoot/shared/timer/types';
import {
  assessmentAverage, assessmentTime, isAssessmentSolve, assessmentStages, isStageAssessment, stageFromAo5,
  type AssessmentSolve, type AssessmentStage, type MeasuredStage, type StageAssessment,
} from '@cuberoot/shared/timer/stage-assessment';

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

// The course catalog, unlike the timer, also lists non-time events and puzzles
// without an automatic scramble. Never let a missing mapping fall through to 333.
const puzzleAliases = new Map<string, EventId>([
  ['redi_cube', 'redi'], ['mpyrso', 'mpyram'], ['mirror_333', '333mr'],
]);

export function assessmentEvent(id: string) {
  const event = puzzleAliases.get(id) ?? timerEventIdFromSelector(id);
  if (!event) return;
  const puzzle = [...puzzleAliases].find(([, timer]) => timer === event)?.[0] ?? toWcaSpelling(event);
  if (!PLATFORM_COURSE_EVENT_IDS.includes(puzzle)) return;
  const format = eventDefaultFormat(event);
  if (format.kind !== 'ao5' && format.kind !== 'bo3') return;
  const capability = timerScrambleCapability(event);
  if (!capability || capability.kind === 'unsupported' || capability.kind === 'manual') return;
  return { event, puzzle, count: format.n };
}

export type AssessmentEvent = NonNullable<ReturnType<typeof assessmentEvent>>;
export type PracticeMeasurement = { solves: AssessmentSolve[]; measuredAt: string };
export type PracticeStage = { manual?: number; measurement?: PracticeMeasurement };

export function assessmentScore(solves: AssessmentSolve[], count: number) {
  if (solves.length !== count) return null;
  if (count === 5) return assessmentAverage(solves);
  const valid = solves.map(assessmentTime).filter(time => time >= 0);
  return valid.length ? Math.min(...valid) * 10 : null;
}

// Personal time milestones, not the 3×3 syllabus. Keep the selected time in
// seconds so adding another milestone cannot reinterpret a saved choice.
export const practiceMilestones = [0, 3600, 1800, 1200, 900, 600, 480, 360, 300, 240, 180, 150, 120, 90, 75,
  60, 50, 40, 35, 30, 25, 20, 15, 12, 10, 8, 6, 5, 4, 3, 2, 1];

export function practiceMilestone(ms: number | null) {
  if (ms === null) return 0;
  let reached = 0;
  for (const seconds of practiceMilestones) if (seconds * 1000 >= ms) reached = seconds;
  return reached;
}

export function practiceMilestoneName(seconds: number) {
  if (seconds >= 120 && seconds % 60 === 0) return { zh: `${seconds / 60} 分钟以内`, en: `Within ${seconds / 60} min` };
  return seconds ? { zh: `${seconds} 秒以内`, en: `Within ${seconds}s` } : { zh: '入门复原', en: 'First solve' };
}

const practiceKey = (owner: string, event: EventId) => `cuberoot:platform:practice-result:v1:${owner}:${event}`;

export function readPracticeStage(owner: string, test: AssessmentEvent): PracticeStage {
  try {
    const value = JSON.parse(localStorage.getItem(practiceKey(owner, test.event)) ?? 'null');
    const measurement = value?.measurement;
    return {
      manual: practiceMilestones.includes(value?.manual) ? value.manual : undefined,
      measurement: typeof measurement?.measuredAt === 'string' && Number.isFinite(Date.parse(measurement.measuredAt))
        && Array.isArray(measurement.solves) && measurement.solves.length === test.count
        && measurement.solves.every(isAssessmentSolve) ? measurement : undefined,
    };
  } catch { return {}; }
}

export function savePracticeStage(owner: string, test: AssessmentEvent, value: PracticeStage) {
  return test.event !== '333' && persistItem(practiceKey(owner, test.event), JSON.stringify(value));
}
