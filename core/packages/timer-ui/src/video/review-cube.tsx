import { useCallback, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { Solve } from '@cuberoot/shared/timer';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { SmartCubeStateTracker, smartCubeTargetFacelets, SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import { GyroRecorder, type GyroSample } from '@cuberoot/shared/smart-cube/gyro-track';

import type { MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import { SmartCubeAttemptProducer } from '@cuberoot/shared/timer/smart-cube-attempt';

export interface RecordingWindow { start: number; end: number }
type Device = NonNullable<Solve['device']>;
type CaptureResult = { raw: string; status: 'empty' | 'partial' | 'disconnected'; solve?: undefined }
  | { raw: string; status: 'complete'; solve: Solve };
type Turn = { m: string; at: number; timestamp: number; facelets?: string; clock?: MoveClockSample };

/** One open video review, using the BLE clock mapped to the recording's epoch milliseconds. */
export class ReviewCubeCapture {
  private turns: Turn[] = [];
  private gyro = new GyroRecorder();
  private disconnectedAt = Infinity;
  private listeners = new Set<() => void>();
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  revision(end: number) {
    if (this.disconnectedAt <= end) return -1 - this.turns.length;
    for (let i = this.turns.length - 1; i >= 0; i--) {
      if (this.turns[i].at <= end) return i + 1;
    }
    return 0;
  }

  constructor(readonly device: Device, private readonly event: Solve['event'],
    private readonly startingReference?: GyroSample['q']) {}

  move(m: string, timestamp: number, facelets?: string, clock?: MoveClockSample) {
    const at = performance.timeOrigin + (clock?.hostTime ?? timestamp);
    if (at >= this.disconnectedAt) return;
    this.turns.push({ m, at, timestamp, facelets, clock });
    this.listeners.forEach(listener => listener());
  }

  pose(q: GyroSample['q'], timestamp: number) {
    if (performance.timeOrigin + timestamp < this.disconnectedAt) this.gyro.push(q, timestamp);
  }

  disconnect() {
    this.disconnectedAt = Math.min(this.disconnectedAt, performance.timeOrigin + performance.now());
    this.listeners.forEach(listener => listener());
  }

  read(start: number, end: number, scramble: string): CaptureResult {
    let turns = this.turns.filter(turn => turn.at >= start && turn.at <= end);
    const raw = turns.map(turn => turn.m).join(' ');
    if (this.disconnectedAt <= end) return { raw, status: 'disconnected' as const };
    if (!turns.length) return { raw, status: 'empty' as const };
    // A known scramble can be performed after pressing Record. Start after it.
    const target = scramble && smartCubeTargetFacelets(scramble);
    const startsAtTarget = !!target && smartCubeTargetFacelets(scramble + ' ' + turns[0].m) === turns[0].facelets;
    let scrambleCompletedAt: number | undefined;
    if (target && !startsAtTarget) {
      const match = turns.findIndex(turn => turn.facelets === target);
      if (match >= 0) {
        scrambleCompletedAt = turns[match].at;
        turns = turns.slice(match + 1);
      }
    }
    const last = turns.at(-1);
    const partial = { raw, status: 'partial' as const };
    if (!last || last.facelets !== SOLVED_SMART_CUBE_FACELETS) return partial;
    if (!turns.every(turn => /^[URFDLB](?:2'?|')?$/.test(turn.m))) return partial;
    const first = turns[0];
    const opening = target && smartCubeTargetFacelets(scramble + ' ' + first.m) === first.facelets
      ? scramble : invertMoveString(turns.map(turn => turn.m).join(' '));
    const state = new SmartCubeStateTracker();
    const initial = smartCubeTargetFacelets(opening);
    if (!initial || initial === SOLVED_SMART_CUBE_FACELETS || !state.adoptFacelets(initial)) return partial;
    for (const turn of turns) {
      const solved = state.applyMove(turn.m);
      if (state.getFacelets() !== turn.facelets || (solved && turn !== last)) return partial;
    }

    const samples = this.gyro.snapshot();
    let initialPose: GyroSample | undefined;
    let reference = this.startingReference;
    for (const sample of samples) {
      const at = performance.timeOrigin + sample.tMs;
      if (at > first.at) break;
      initialPose = sample;
      if (scrambleCompletedAt !== undefined && at <= scrambleCompletedAt) reference = sample.q;
    }
    const producer = new SmartCubeAttemptProducer();
    const grip = initialPose && reference ? { reference, initial: initialPose.q } : undefined;
    producer.begin(first.timestamp, this.device, grip, first.clock ? { sample: first.clock } : undefined);
    for (const turn of turns) producer.recordMove(turn.m, turn.timestamp, turn.clock);
    if (initialPose && !grip) producer.recordGyro(initialPose.q, 0);
    for (const sample of samples) {
      const at = performance.timeOrigin + sample.tMs;
      if (at > first.at && at <= last.at) producer.recordGyro(sample.q, Math.max(0, sample.tMs - first.timestamp));
    }
    const { moves, device, gyro } = producer.finish();
    const solve: Solve = { id: 'video-cube-' + start + '-' + end, ts: first.at, event: this.event, penalty: 'ok',
      device, scramble: opening, timeMs: moves.at(-1)!.ts, gyro: gyro ?? undefined, moves };
    return { raw, solve, status: 'complete' as const };
  }
}

export interface ReviewCubeComparison {
  capture: ReviewCubeCapture;
  render(solve: Solve): ReactNode;
}

export function ReviewCubeResult({ comparison, start, end, scramble, t }: RecordingWindow & {
  comparison: ReviewCubeComparison; scramble: string; t(zh: string, en: string): string;
}) {
  const { capture, render } = comparison;
  const snapshot = useCallback(() => capture.revision(end), [capture, end]);
  const revision = useSyncExternalStore(capture.subscribe, snapshot, snapshot);
  const result = useMemo(() => capture.read(start, end, scramble), [capture, start, end, scramble, revision]);
  const report = useMemo(() => result.solve && render(result.solve), [result, render]);
  return <section aria-label={t('智能魔方复盘', 'Smart cube reconstruction')}>
    <h3>{t('智能魔方复盘', 'Smart cube reconstruction')} · {comparison.capture.device.name}</h3>
    {result.solve ? report : <>
      <p role="status">{result.status === 'empty' ? t('这段录像没有收到蓝牙转动。', 'No Bluetooth turns were received during this recording.')
        : result.status === 'disconnected' ? t('魔方连接已中断，请重新打开视频复盘后再录制。', 'Cube disconnected. Reopen video review to record another comparison.')
        : t('未能从所选区间的蓝牙动作确认一次完整还原。', 'Could not verify one complete solve from the Bluetooth turns in this range.')}</p>
      {result.raw && <pre className="detail-solution-text">{result.raw}</pre>}
    </>}
  </section>;
}
