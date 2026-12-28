import { afterEach, expect, it, vi } from 'vitest';
import { HandSkeleton, type HandPacket } from '@/lib/video-recon/engine/hand-skeleton';

afterEach(() => vi.unstubAllGlobals());

it('pauses the current file without restarting detection or letting late packets turn it back on', () => {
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
  skeleton.toggle(file, true);
  skeleton.toggle(file, true);
  const worker = workers[0];
  worker.onmessage({ data: { frames: [], progress: 20 } });
  skeleton.toggle(file, false);
  worker.onmessage({ data: { frames: [], progress: 25 } });
  expect(status).toHaveBeenLastCalledWith('off');
  skeleton.toggle(file, true);
  expect(status).toHaveBeenLastCalledWith(25);
  expect(worker.postMessage.mock.calls).toEqual([[file], ['pause'], ['resume']]);
  skeleton.toggle(file, false);
  worker.onmessage({ data: { frames: [], progress: 100 } });
  expect(status).toHaveBeenLastCalledWith('off');
  skeleton.toggle(file, true);
  expect(status).toHaveBeenLastCalledWith('ready');
  expect(workers).toHaveLength(1);
  skeleton.toggle(new File([], 'second.mp4'), true);
  expect(workers).toHaveLength(2);
  skeleton.reset();
  expect(workers[1].terminate).toHaveBeenCalledOnce();
});

it('feeds strictly increasing detector milliseconds but returns original submillisecond frame times', async () => {
  const detect = vi.fn(() => ({ landmarks: [] }));
  const packets: HandPacket[] = [];
  const times = [0, 0.0001, 0.0001, 0.0003, 0.04];
  const send = (data: File | string) => self.onmessage!({ data } as MessageEvent);
  const scope = {
    location: { href: 'https://example.org/workers/hand-skeleton.js' },
    postMessage(packet: HandPacket) { packets.push(packet); },
  };
  vi.stubGlobal('self', scope);
  vi.doMock('@/lib/video-tools/video-timeline', () => ({ readVideoTimeline: async () => null }));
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
      dispose() {}
    },
    CanvasSink: class {
      async *canvases() {
        for (const timestamp of times) {
          if (timestamp === 0.0003) send('pause');
          yield { timestamp, duration: 0.0001 };
        }
      }
    },
  }));
  await import('@/lib/video-recon/engine/hand-skeleton.worker');
  send(new File([], 'test.mp4'));
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(detect).toHaveBeenCalledTimes(2);
  send('resume');
  await vi.waitFor(() => expect(packets.at(-1)).toMatchObject({ progress: 100 }));
  expect(detect.mock.calls.map(args => (args as unknown[])[1])).toEqual([0, 1, 2, 40]);
  expect(packets.flatMap(packet => 'frames' in packet ? packet.frames.map(f => f.time) : [])).toEqual([0, 0.0001, 0.0003, 0.04]);
});
