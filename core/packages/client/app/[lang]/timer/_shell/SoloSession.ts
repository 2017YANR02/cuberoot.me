import type { ReactNode } from 'react';
import type { EventId, Penalty, Solve } from '@cuberoot/shared/timer';
import type { PlatformTimerTask } from '@cuberoot/shared/platform';
import type { ContinuityResult } from './LessonContinuityRun';
import type { LessonSensor } from './LessonContinuity';

/** Guided sessions replace free-practice storage and supply the course UI. */
export interface SoloSession {
  solves: Solve[];
  assessmentRound?: { event: EventId; count: number };
  initialScramble?: string;
  ao5Label?: string;
  onScramble?(scramble: string): void;
  onSolve(solve: Solve): void;
  onPenalty?(id: string, penalty: Penalty): void;
  blocked: boolean;
  onExit(): void;
  progress: ReactNode;
  actions?: ReactNode;
  statistics: ReactNode;
  devices: ReactNode;
  lesson?: {
    event: EventId;
    contentLabel?: string;
    scramble?: string;
    round: number;
    rule: PlatformTimerTask;
    sensor?: LessonSensor;
    onFinish(result: ContinuityResult): void;
    onActiveChange(active: boolean): void;
    feedback: ReactNode;
    controls(reset: () => void): ReactNode;
  };
}
