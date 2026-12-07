import { afterEach, describe, expect, it, vi } from 'vitest';
import { SmartCubeStateTracker } from '@cuberoot/shared/smart-cube/cubie';
import { ReviewCubeCapture } from '@cuberoot/timer-ui/video/review-cube';
import { recordingWindows, startCameraRecording } from '@/lib/video-recon/engine/camera-recording';

const device = { model: 'gan', name: 'Test cube' };
const origin = performance.timeOrigin;
afterEach(() => vi.unstubAllGlobals());

function setup(scramble = '') {
  const capture = new ReviewCubeCapture(device, '333');
  const tracker = new SmartCubeStateTracker();
  if (scramble) tracker.applyMove(scramble);
  function move(m: string, at: number) {
    tracker.applyMove(m);
    capture.move(m, at, tracker.getFacelets());
  }
  return { capture, move };
}

describe('smart cube recording paired with a video take', () => {
  it('isolates the take, skips the recorded scramble and can review the same take again', () => {
    const { capture, move } = setup();
    move('F', 10); move("F'", 20);
    move('R', 50); move('U', 60);
    move("U'", 120); move("R'", 350);
    move('L', 410);
    for (const start of [40, 100]) {
      const { solve } = capture.read(origin + start, origin + 400, 'R U');
      expect(solve).toMatchObject({ device, scramble: 'R U', timeMs: 230,
        moves: [{ m: "U'", ts: 0 }, { m: "R'", ts: 230 }] });
    }
    expect(capture.read(origin + 40, origin + 150, 'R U')).toMatchObject({ status: 'partial' });
  });

  it('uses the inferred video setup after locating and verifying the BLE opening', () => {
    const { capture, move } = setup();
    move('F', 10); move("F'", 20);
    move('R', 30); move('L', 40);
    move("L'", 80); move("R'", 120);
    // Opposite faces commute. The timer, video, and recorded setup can spell
    // exactly the same opening differently.
    const result = capture.read(origin, origin + 150, "F F' R L", 'L R');
    expect(result.solve).toMatchObject({scramble: 'L R', moves: [{m: "L'", ts: 0}, {m: "R'", ts: 40}]});
    expect(capture.read(origin, origin + 150, '', 'L R').solve).toEqual(result.solve);
    expect(capture.read(origin, origin + 150, "F F' R L", 'B').solve?.scramble).toBe('R L');
    // Starting after scrambling, R is a real intermediate state. A wrong
    // video inference must not remove the first BLE turn to make it fit.
    expect(capture.read(origin + 50, origin + 150, '', 'R').solve?.moves).toEqual(result.solve?.moves);
  });

  it('keeps a correction that returns to the opening state during the solve', () => {
    const { capture, move } = setup('R U');
    move('F', 50); move("F'", 70); move("U'", 90); move("R'", 130);
    const { solve } = capture.read(origin, origin + 200, 'R U');
    expect(solve?.moves?.map(turn => turn.m)).toEqual(['F', "F'", "U'", "R'"]);
  });

  it('infers the starting state from BLE alone and uses device-clock elapsed time', () => {
    const tracker = new SmartCubeStateTracker();
    const capture = new ReviewCubeCapture(device, '333oh');
    tracker.applyMove('R U');
    for (const [m, timestamp, deviceTime] of [["U'", 100, 1000], ["R'", 210, 1100]] as const) {
      tracker.applyMove(m);
      capture.move(m, timestamp, tracker.getFacelets(), { epoch: 1, deviceTime, hostTime: timestamp, timestamp, rate: 1 });
    }
    expect(capture.read(origin, origin + 300, '').solve).toMatchObject({ event: '333oh', scramble: 'R U', timeMs: 100 });
  });

  it('reports interrupted and empty intervals independently', () => {
    const { capture } = setup();
    const before = performance.now();
    capture.disconnect();
    expect(capture.read(origin, origin + before - 1, '').status).toBe('empty');
    expect(capture.read(origin, origin + performance.now() + 1, '').status).toBe('disconnected');
  });

  it('pairs the recorder output with live turns and leaves a same-name import unpaired', async () => {
    let now = 40;
    vi.stubGlobal('performance', { timeOrigin: origin, now: () => now });
    vi.stubGlobal('MediaStream', class {});
    vi.stubGlobal('MediaRecorder', class {
      static isTypeSupported() { return true; }
      state = 'inactive';
      ondataavailable?: (event: { data: Blob }) => void;
      onstop?: () => void;
      start() { this.state = 'recording'; }
      stop() {
        this.state = 'inactive';
        this.ondataavailable?.({ data: new Blob(['test video'], { type: 'video/mp4' }) });
        this.onstop?.();
      }
    });
    const stream = { getVideoTracks: () => [{ readyState: 'live', getSettings: () => ({}) }] } as unknown as MediaStream;
    const { capture, move } = setup('R U');
    const recorder = startCameraRecording(stream);
    move("U'", 50); move("R'", 70);
    now = 80;
    const take = await recorder.stop();
    move('B', 90);
    const range = recordingWindows.get(take)!;
    expect(range).toEqual({ start: origin + 40, end: origin + 80 });
    expect(capture.read(range.start, range.end, '').solve?.moves).toEqual([{ m: "U'", ts: 0 }, { m: "R'", ts: 20 }]);
    expect(recordingWindows.get(new File([take], take.name))).toBeUndefined();
  });
});
