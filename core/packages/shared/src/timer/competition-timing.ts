import { SOLVED_SMART_CUBE_FACELETS } from '../smart_cube/cubie';
import type { MoveClockSample } from '../smart_cube/move_clock';
import type { Quat } from '../smart_cube/orientation';
import { SmartCubeAttemptProducer, type SmartCubeAttemptDevice, type SmartCubeStartingGrip } from './smart-cube-attempt';

export const COMPETITION_STAGE_LIMIT_MS = 120_000;
export const COMPETITION_SCRAMBLE_CONFIRM_MS = 1_300;
export const COMPETITION_INSPECTION_MS = 15_000;
export const COMPETITION_OBSERVATION_WINDOW_MS = COMPETITION_SCRAMBLE_CONFIRM_MS + COMPETITION_INSPECTION_MS;
export const COMPETITION_CHECK_IN_LEAD_MS = 5 * 60_000;
// The commerce checkout reserves each paid ticket for 30 minutes. Leave one
// additional minute for the bracket scheduler before check-in opens.
export const COMPETITION_RESERVATION_MS = 30 * 60_000;
export const COMPETITION_PAID_BRACKET_LEAD_MS = COMPETITION_RESERVATION_MS + 60_000 + COMPETITION_CHECK_IN_LEAD_MS;
export const COMPETITION_MATCH_NO_SHOW_MS = 5 * 60_000;
export const COMPETITION_STREAM_MBPS = 0.75;
export const COMPETITION_START_BUFFER_MS = 5_000;
export const COMPETITION_INTERMISSION_MS = 7_000;

export function competitionProjectSupported(mode: string, format: string | null, device: string) {
  if (format === 'advancement') return mode !== 'self_service' || device === 'smart';
  return mode !== 'offline' || device !== 'smart';
}

export const COMPETITION_REFUND_TEMPLATES = {
  before_24h: { zh: '全额退款申请截至开赛前 24 小时', en: 'Request a full refund up to 24 hours before the competition starts' },
  before_start: { zh: '须在开赛前申请全额退款', en: 'Request a full refund before the competition starts' },
} as const;

export type CompetitionDnfReason = 'scramble_timeout' | 'solve_timeout' | 'disconnected' | 'abandoned';

export function competitionSolveStart(inspectAt: number, firstTurnAt?: number | null, observationWindowMs = COMPETITION_OBSERVATION_WINDOW_MS) {
  return Math.max(inspectAt, Math.min(firstTurnAt ?? Infinity, inspectAt + observationWindowMs));
}

export function competitionDeadline(issuedAt: number, inspectAt?: number | null, solveAt?: number | null, observationWindowMs = COMPETITION_OBSERVATION_WINDOW_MS) {
  return (inspectAt == null ? issuedAt : competitionSolveStart(inspectAt, solveAt, observationWindowMs)) + COMPETITION_STAGE_LIMIT_MS;
}

export type CompetitionCubePhase =
  | { kind: 'scrambling'; at: number }
  | { kind: 'confirming'; at: number }
  | { kind: 'inspecting'; at: number }
  | { kind: 'running'; at: number; inspectionMs: number }
  | { kind: 'finished'; at: number; durationMs: number; reason?: CompetitionDnfReason };

type Move = { move: string; at: number; facelets: string; clock?: MoveClockSample };

/** The host supplies a monotonic clock and feeds verified device state and move edges. */
export class CompetitionCubeAttempt {
  readonly recording = new SmartCubeAttemptProducer();
  phase: CompetitionCubePhase;
  private alignedAt: number | null = null;

  constructor(
    private readonly issuedAt: number,
    private readonly targetFacelets: string,
    private readonly callbacks: {
      change(phase: CompetitionCubePhase): void;
      finish(phase: Extract<CompetitionCubePhase, { kind: 'finished' }>, inspectionMs: number, recording: ReturnType<SmartCubeAttemptProducer['finish']>): void;
      device(): { device?: SmartCubeAttemptDevice; grip?: SmartCubeStartingGrip };
    },
    private readonly options: { firstTurnRequired?: boolean; keepScrambleUntilAligned?: boolean; lateConnection?: boolean } = {},
  ) {
    this.phase = { kind: 'scrambling', at: issuedAt };
  }

  get lateDeadline() {
    return this.options.lateConnection ? this.issuedAt + COMPETITION_STAGE_LIMIT_MS : null;
  }

  aligned(facelets: string, completedNow: boolean, at: number) {
    if (this.phase.kind !== 'scrambling' || at < this.issuedAt) return;
    this.tick(at);
    if (this.phase.kind !== 'scrambling' || !completedNow || facelets !== this.targetFacelets) return;
    this.alignedAt = at;
    this.setPhase({ kind: 'confirming', at });
  }

  move({ move, at, facelets, clock }: Move) {
    if (this.expireLateConnection(at)) return;
    if (this.phase.kind === 'confirming' || this.phase.kind === 'inspecting') {
      const deadline = competitionSolveStart(this.alignedAt!);
      if (this.options.firstTurnRequired && at >= deadline) {
        this.finish(deadline, 'solve_timeout');
        return;
      }
      this.start(competitionSolveStart(this.alignedAt!, at));
    }
    this.tick(at);
    if (this.phase.kind !== 'running') return;
    this.recording.recordMove(move, at, clock);
    if (facelets === SOLVED_SMART_CUBE_FACELETS) this.finish(at);
  }

  tick(at: number) {
    if (this.expireLateConnection(at)) return;
    if (this.phase.kind === 'confirming' && at >= this.phase.at + COMPETITION_SCRAMBLE_CONFIRM_MS) {
      this.setPhase({ kind: 'inspecting', at: this.phase.at + COMPETITION_SCRAMBLE_CONFIRM_MS });
    }
    if (this.phase.kind === 'inspecting' && at >= competitionSolveStart(this.alignedAt!)) {
      const deadline = competitionSolveStart(this.alignedAt!);
      if (this.options.firstTurnRequired) this.finish(deadline, 'solve_timeout');
      else this.start(deadline);
    }
    if (this.phase.kind === 'scrambling' && !this.options.keepScrambleUntilAligned && at >= this.issuedAt + COMPETITION_STAGE_LIMIT_MS) {
      this.finish(this.issuedAt + COMPETITION_STAGE_LIMIT_MS, 'scramble_timeout');
    } else if (this.phase.kind === 'running' && at >= this.phase.at + COMPETITION_STAGE_LIMIT_MS) {
      this.finish(this.phase.at + COMPETITION_STAGE_LIMIT_MS, 'solve_timeout');
    }
  }

  abandon(at: number) {
    if (this.phase.kind !== 'running') return;
    this.tick(at);
    if (this.phase.kind === 'running') this.finish(at, 'abandoned');
  }

  disconnected(at: number) {
    this.tick(at);
    if (this.options.keepScrambleUntilAligned && this.phase.kind === 'scrambling') return;
    if (at >= this.issuedAt && this.phase.kind !== 'finished') this.finish(at, 'disconnected');
  }

  gyro(pose: Quat, at: number) {
    if (this.phase.kind === 'running') this.recording.recordGyro(pose, at - this.phase.at);
  }

  private expireLateConnection(at: number) {
    const deadline = this.lateDeadline;
    if (deadline === null || at < deadline || this.phase.kind === 'finished') return false;
    this.finish(deadline, this.phase.kind === 'scrambling' ? 'scramble_timeout' : 'solve_timeout');
    return true;
  }

  private start(at: number) {
    const { device, grip } = this.callbacks.device();
    this.recording.begin(at, device, grip);
    this.setPhase({ kind: 'running', at, inspectionMs: at - this.alignedAt! });
  }

  private finish(at: number, reason?: CompetitionDnfReason) {
    const running = this.phase.kind === 'running' ? this.phase : null;
    const recording = this.recording.finish();
    const durationMs = Math.max(running ? Math.floor(at - running.at) : 0, Math.floor(recording.moves.at(-1)?.ts ?? 0), reason ? 0 : 1);
    const phase = { kind: 'finished', at, durationMs, reason } as const;
    this.setPhase(phase);
    this.callbacks.finish(phase, running?.inspectionMs ?? (this.alignedAt == null ? 0 : Math.max(0, at - this.alignedAt)), recording);
  }

  private setPhase(phase: CompetitionCubePhase) {
    this.phase = phase;
    this.callbacks.change(phase);
  }
}
