import {
  timerSmartCubeStartsAttemptOnTurn,
  timerSupportsSmartCubeAutoTiming,
} from '../timer/event-catalog';
import type { TimerPhase } from '../timer/machine';
import type { MoveClockSample } from './move_clock';
import type { EventId } from '../timer/types';
import { timerSmartCubeTrainingComplete, timerSmartCubeTrainingFrames, timerSmartCubeTrainingStep } from '../timer/smart-cube-training';
import type { CnMode } from '../timer/color-neutral';
import {
  createSmartCubeGuidanceController,
  type SmartCubeGuidanceState,
} from './scramble_guidance';

export interface SmartCubeSoloTimerContext {
  event: EventId;
  id: string | number;
  scramble: string;
  targetFacelets: string | null;
  orientation?: string;
  cnMode?: CnMode;
}

export interface SmartCubeSoloMoveMetadata {
  futureHistory?: boolean;
}

export interface SmartCubeSoloMove<Metadata extends SmartCubeSoloMoveMetadata = SmartCubeSoloMoveMetadata> {
  clock?: MoveClockSample;
  facelets: string | null;
  metadata?: Metadata;
  move: string;
  timestamp: number;
}

export interface SmartCubeSoloMoveOutcome {
  delivered: boolean;
  futureHistory: boolean;
  guidanceCompleted: boolean;
  guidancePenultimate: boolean;
  recorded: boolean;
  started: boolean;
}

export interface SmartCubeSoloTimerControllerOptions<
  Metadata extends SmartCubeSoloMoveMetadata = SmartCubeSoloMoveMetadata,
> {
  armFromCube(timestamp?: number, clock?: MoveClockSample): boolean | void;
  autoReadyOnScramble(): boolean;
  correctionLimit?(): number | undefined;
  canStartAttempt(): boolean;
  /** Pause preparation while a recap owns cube input; keep delivering its gestures. */
  isInputBlocked?(): boolean;
  /** External timing takes over the clock while the cube still guides and records. */
  isExternalTimerActive?(): boolean;
  getPhase(): TimerPhase;
  isTimingEnabled(): boolean;
  onGuidanceChange?(state: SmartCubeGuidanceState): void;
  onMove?(event: SmartCubeSoloMove<Metadata>): void;
  recordMove(event: SmartCubeSoloMove<Metadata>): void;
  /** Sequence goals reuse the same start, recorder and stop pipeline. */
  sequenceComplete?(event: SmartCubeSoloMove<Metadata>): boolean;
  solve(fromFacelets: string, targetFacelets: string): Promise<string | null>;
  startFromCube(timestamp: number, clock?: MoveClockSample): boolean;
  stopFromCube(timestamp?: number, clock?: MoveClockSample): boolean;
}

const EMPTY_OUTCOME: SmartCubeSoloMoveOutcome = {
  delivered: false,
  futureHistory: false,
  guidanceCompleted: false,
  guidancePenultimate: false,
  recorded: false,
  started: false,
};

/**
 * Runtime-neutral orchestration for one Solo smart-cube timer surface.
 *
 * The host owns transport, React state and persistence. This controller owns
 * the order-sensitive path between a normalized move and the timer: an armed
 * first turn starts before it is recorded, running history recovery is still
 * recorded, scramble completion can arm exactly once, and solved edges stop
 * only the event that entered the running phase.
 */
export class SmartCubeSoloTimerController<
  Metadata extends SmartCubeSoloMoveMetadata = SmartCubeSoloMoveMetadata,
> {
  private connected = false;
  private context: SmartCubeSoloTimerContext | null = null;
  private contextRevision = 0;
  private disposed = false;
  private running = false;
  private runningEvent: EventId | null = null;
  private runningOrientations: readonly string[] = [''];
  private lastFacelets: string | null = null;
  private trainingComplete: boolean | null = null;
  private penultimateObserved = false;
  private readonly guidance: ReturnType<typeof createSmartCubeGuidanceController>;

  constructor(private readonly options: SmartCubeSoloTimerControllerOptions<Metadata>) {
    this.guidance = createSmartCubeGuidanceController({
      onChange: options.onGuidanceChange,
      solve: options.solve,
      correctionLimit: options.correctionLimit,
    });
  }

  getGuidanceSnapshot(): SmartCubeGuidanceState {
    return this.guidance.snapshot();
  }

  setConnected(connected: boolean): void {
    if (this.disposed || this.connected === connected) return;
    this.connected = connected;
    if (!connected) this.lastFacelets = null;
    this.guidance.setConnected(connected);
  }

  setContext(context: SmartCubeSoloTimerContext | null): void {
    if (this.disposed || (
      this.context?.event === context?.event
      && this.context?.id === context?.id
      && this.context?.scramble === context?.scramble
      && this.context?.orientation === context?.orientation
      && this.context?.cnMode === context?.cnMode
      && this.context?.targetFacelets === context?.targetFacelets
    )) return;
    this.context = context;
    this.penultimateObserved = false;
    this.contextRevision++;
    this.guidance.setContext(context?.targetFacelets ? {
      id: context.id,
      scramble: context.scramble,
      targetFacelets: context.targetFacelets,
      orientation: context.orientation,
    } : null);
  }

  setRunning(running: boolean): void {
    if (this.disposed || this.running === running) return;
    if (running) {
      this.enterRunning(this.context);
      return;
    }
    this.running = false;
    this.runningEvent = null;
    this.trainingComplete = null;
    this.guidance.setRunning(running);
  }

  /** Refresh visible guidance from authoritative state without creating a completion edge. */
  syncFacelets(facelets: string): SmartCubeGuidanceState {
    this.lastFacelets = facelets;
    if (this.running) this.trainingComplete = this.isTrainingComplete(facelets);
    if (this.options.isInputBlocked?.()) return this.guidance.snapshot();
    return this.guidance.syncFacelets(facelets);
  }

  move(event: SmartCubeSoloMove<Metadata>): SmartCubeSoloMoveOutcome {
    const outcome = { ...EMPTY_OUTCOME };
    outcome.futureHistory = event.metadata?.futureHistory === true;
    if (this.disposed || !this.connected) return outcome;

    const context = this.context;
    const contextRevision = this.contextRevision;
    try {
      if (this.running || this.options.getPhase() === 'running') {
        this.enterRunning(context);
        this.options.recordMove(event);
        outcome.recorded = true;
        this.observeTrainingFinish(event);
        return outcome;
      }
      if (outcome.futureHistory) return outcome;
      // The recap's exit gesture is delivered in finally, but must never
      // advance the next scramble or leave completed correction tokens in it.
      if (this.options.isInputBlocked?.()) return outcome;

      const phase = this.options.getPhase();
      if (context
        && (phase === 'inspecting' || phase === 'holding' || phase === 'ready')
        && !this.options.isExternalTimerActive?.()
        && timerSmartCubeStartsAttemptOnTurn(context.event)
        && this.options.isTimingEnabled()
        && this.options.canStartAttempt()
        && this.options.startFromCube(event.timestamp, event.clock)) {
        this.enterRunning(context);
        this.options.recordMove(event);
        outcome.recorded = true;
        outcome.started = true;
        this.observeTrainingFinish(event);
        return outcome;
      }

      if (!event.facelets
        || !context?.targetFacelets
        || !timerSupportsSmartCubeAutoTiming(context.event)
        || contextRevision !== this.contextRevision) return outcome;
      const observation = this.guidance.observe(event.facelets, event.move);
      outcome.guidanceCompleted = observation.completedNow;
      const hint = observation.state.hint;
      if (!this.penultimateObserved && hint && !hint.complete
        && !hint.corrections?.length
        && hint.done.length > 0 && hint.current !== null && hint.pending.length === 0) {
        this.penultimateObserved = true;
        outcome.guidancePenultimate = true;
      }
      if (observation.completedNow
        && contextRevision === this.contextRevision
        && !this.options.isExternalTimerActive?.()
        && timerSmartCubeStartsAttemptOnTurn(context.event)
        && this.options.isTimingEnabled()
        && this.options.canStartAttempt()
        && this.options.autoReadyOnScramble()) {
        const currentPhase = this.options.getPhase();
        if (currentPhase === 'idle' || currentPhase === 'stopped') this.options.armFromCube(event.timestamp, event.clock);
      }
      return outcome;
    } finally {
      if (event.facelets) this.lastFacelets = event.facelets;
      if (!outcome.futureHistory && this.connected && !this.disposed) {
        this.options.onMove?.(event);
        outcome.delivered = true;
      }
    }
  }

  solved(timestamp?: number, clock?: MoveClockSample): boolean {
    if (this.disposed || !this.connected) return false;
    const running = this.running || this.options.getPhase() === 'running';
    const event = this.runningEvent ?? this.context?.event ?? null;
    if (!running || !event || !timerSupportsSmartCubeAutoTiming(event)) return false;
    // Partial goals are judged from moves in the pinned training frame, never a transport's solved flag.
    if (event === 'pll-chain' || timerSmartCubeTrainingStep(event)) return false;
    return this.finish(timestamp, clock);
  }

  private finish(timestamp?: number, clock?: MoveClockSample): boolean {
    if (this.options.isExternalTimerActive?.()) return false;
    const stopped = this.options.stopFromCube(timestamp, clock);
    if (stopped) this.setRunning(false);
    return stopped;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.connected = false;
    this.context = null;
    this.running = false;
    this.runningEvent = null;
    this.lastFacelets = null;
    this.trainingComplete = null;
    this.contextRevision++;
    this.guidance.dispose();
  }

  private enterRunning(context: SmartCubeSoloTimerContext | null): void {
    if (!this.running) {
      this.running = true;
      this.runningEvent = context?.event ?? null;
      this.runningOrientations = context ? timerSmartCubeTrainingFrames(
        context.event, context.targetFacelets, context.orientation ?? '', context.cnMode ?? 'none',
      ) : [''];
      this.trainingComplete = this.isTrainingComplete(this.lastFacelets ?? context?.targetFacelets ?? null);
    }
    this.guidance.setRunning(true);
  }

  private isTrainingComplete(facelets: string | null): boolean | null {
    return facelets && this.runningEvent && timerSmartCubeTrainingStep(this.runningEvent)
      ? this.runningOrientations.some(orientation => timerSmartCubeTrainingComplete(this.runningEvent!, facelets, orientation))
      : null;
  }

  private observeTrainingFinish(event: SmartCubeSoloMove<Metadata>): void {
    if (this.runningEvent === 'pll-chain') {
      if (this.options.sequenceComplete?.(event)) this.finish(event.timestamp, event.clock);
      return;
    }
    const complete = this.isTrainingComplete(event.facelets);
    if (complete === null) return;
    const becameComplete = this.trainingComplete === false && complete;
    this.trainingComplete = complete;
    if (becameComplete) this.finish(event.timestamp, event.clock);
  }
}
