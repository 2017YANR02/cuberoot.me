import { afterEach, expect, it, vi } from 'vitest';
import { HandSkeleton, type HandPacket } from '@/lib/video-recon/engine/hand-skeleton';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

it('terminates immediately on disable, ignores late results and restarts only for the final trimmed interval', () => {
  vi.useFakeTimers();
  const status = vi.fn();
  const skeleton = new HandSkeleton(status);
  const workers: FakeWorker[] = [];
  class FakeWorker {
    constructor() { workers.push(this); }
    postMessage = vi.fn();
    terminate = vi.fn();
    onmessage!: (event: { data: HandPacket }) => void;
  }
  vi.stubGlobal('Worker', FakeWorker);
  const file = new File([], 'first.mp4');
  skeleton.trim(1, 2);
  vi.advanceTimersByTime(500);
  expect(workers).toHaveLength(0);
  skeleton.toggle(file, true, 1, 2);
  skeleton.toggle(file, true, 1, 2);
  expect(workers).toHaveLength(1);
  const worker = workers[0];
  expect(worker.postMessage).toHaveBeenCalledWith({ file, start: 1, end: 2 });
  worker.onmessage({ data: { frames: [], progress: 20 } });
  skeleton.toggle(file, false);
  expect(worker.terminate).toHaveBeenCalledOnce();
  worker.onmessage({ data: { frames: [], progress: 100 } });
  expect(status).toHaveBeenLastCalledWith('off');
  skeleton.toggle(file, true, 1, 2);
  expect(status).toHaveBeenLastCalledWith(0);
  skeleton.trim(1.3, 2);
  expect(workers[1].terminate).toHaveBeenCalledOnce();
  skeleton.trim(1.4, 2);
  vi.advanceTimersByTime(500);
  expect(workers).toHaveLength(3);
  expect(workers[2].postMessage).toHaveBeenCalledWith({ file, start: 1.4, end: 2 });
  skeleton.trim(1.6, 2);
  skeleton.toggle(file, false);
  vi.advanceTimersByTime(500);
  expect(workers).toHaveLength(3);
});

it('samples at 24 fps only inside the requested clip on the edited movie clock', async () => {
  const detect = vi.fn(() => ({ landmarks: [] }));
  const packets: HandPacket[] = [];
  const requests: number[] = [];
  const dispose = vi.fn();
  const scope = {
    location: { href: 'https://example.org/workers/hand-skeleton.js' },
    postMessage(packet: HandPacket) { packets.push(packet); },
  };
  vi.stubGlobal('self', scope);
  vi.doMock('@/lib/video-tools/video-timeline', async original => ({
    ...await original<typeof import('@/lib/video-tools/video-timeline')>(),
    readVideoTimeline: async () => ({
      videoWindows: [{ start: 0, end: 5, shift: 4 }],
      duration: 5, movieTime: (timestamp: number) => timestamp - 4,
    }),
  }));
  vi.doMock('@mediapipe/tasks-vision', () => ({
    FilesetResolver: { forVisionTasks: vi.fn() },
    HandLandmarker: { createFromOptions: () => ({ detectForVideo: detect, close: vi.fn() }) },
  }));
  vi.doMock('mediabunny', () => ({
    ALL_FORMATS: [], BlobSource: class {},
    Input: class {
      getPrimaryVideoTrack() {
        return { canDecode: () => true, getDisplayWidth: () => 320, getDisplayHeight: () => 240, computeDuration: () => 1 };
      }
      dispose = dispose;
    },
    CanvasSink: class {
      async *canvasesAtTimestamps(times: Iterable<number>) {
        for (const timestamp of times) {
          requests.push(timestamp);
          yield { timestamp, duration: 1 / 120 };
        }
      }
    },
  }));
  await import('@/lib/video-recon/engine/hand-skeleton.worker');
  self.onmessage!({ data: { file: new File([], 'test.mp4'), start: 1, end: 2 } } as MessageEvent);
  await vi.waitFor(() => expect(packets.at(-1)).toMatchObject({ progress: 100 }));
  expect(dispose).toHaveBeenCalledOnce();
  expect(requests).toEqual(Array.from({ length: 24 }, (_, i) => 5 + i / 24));
  expect(detect.mock.calls.map(args => (args as unknown[])[1])).toEqual(requests.map(time => Math.round((time - 4) * 1000)));
  const frames = packets.flatMap(packet => 'frames' in packet ? packet.frames : []);
  expect(frames.map(f => f.time)).toEqual(requests.map(time => time - 4));
  expect(frames.at(-1)!.time + frames.at(-1)!.duration).toBeCloseTo(2);
});
