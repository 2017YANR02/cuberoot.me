// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { PhotoWorkers } from '@/lib/cube-photo/workers';
import { detectPhotoCloud } from '@/lib/cube-photo/cloud-detection';
import { apiUrl } from '@/lib/api-base';
import { loadAssistantAttachment } from '@/lib/site-assistant-images';
import { PhotoCatalogCache } from '@/lib/cube-photo/catalog-cache';
import { loadModelBytes, ModelCacheMiss } from '@/lib/video-recon/engine/model-cache';
import PhotoResults from '@/components/cube-photo/PhotoResults';
import { CubePhotoTool } from '@/components/cube-photo/CubePhotoTool';
import type { AlgFile } from '@cuberoot/shared/alg';
import { SOLVED_FACELET } from '@cuberoot/shared/cube-facelet';
import type { PhotoAnalysisInput, PhotoAnalysisMessage } from '@cuberoot/shared/cube-photo/analyze';
import type { CubeCorners } from '@cuberoot/shared/cube-photo/geometry';
import { findPhotoAlg } from '@cuberoot/shared/cube-photo/lookup';
import { classifyPhotoColors, COLOR_RGB } from '@cuberoot/shared/cube-photo/recognize';
import fixture from '@cuberoot/shared/testing/cube-photo-algs';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'zh' } }) }));
vi.mock('@/i18n/tr', () => ({ tr: ({ zh }: { zh: string }) => zh }));
vi.mock('@/components/AppLink', () => ({ default: () => null }));
vi.mock('@/components/HeaderToggles', () => ({ default: () => null }));
vi.mock('@/components/InfoTooltip/InfoTooltip', () => ({ InfoTooltip: () => null }));
vi.mock('@/components/VisualCube', () => ({ VisualCube: () => null }));
vi.mock('@/components/cube-photo/PuzzlePhotoTool', () => ({ default: () => null }));
vi.mock('@/lib/site-assistant-images', () => ({ loadAssistantAttachment: vi.fn() }));
vi.mock('@/lib/cube-photo/image', () => ({ readPhoto: async (file: File) => ({
  src: file.name, width: 1, height: 1, pixels: { ...input.pixels, data: input.pixels.data.slice() },
}) }));
vi.mock('@/components/WcaEventSelector', () => ({
  default: ({ onSelect, selectedEvent }: { onSelect: (value: string) => void; selectedEvent: string }) =>
    ['222', '333', '444'].map(id => createElement('button', { key: id, 'data-event': id,
      'aria-pressed': selectedEvent === id, onClick: () => onSelect(id) }, id)),
}));
vi.mock('@/components/CompactSelect', () => ({
  CompactSelect: ({ onChange, value, ariaLabel }: { onChange: (value: string) => void; value: string; ariaLabel: string }) =>
    createElement('button', { 'aria-label': ariaLabel, onClick: () => onChange(value === 'eg' ? 'last-slot' : value === 'last-slot' ? 'eg' : 'red') }, value),
}));
vi.mock('@/components/CaseThumb', () => ({ CaseThumb: () => createElement('svg') }));
vi.mock('@/components/ReconCaseLink', () => ({ default: ({ children, ...props }: any) => createElement('a', props, children) }));

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  onmessageerror?: () => void;
  postMessage = vi.fn();
  terminate = vi.fn();
  constructor(readonly url: URL) { FakeWorker.instances.push(this); }
  reply(id: number, message: unknown) { this.onmessage?.({ data: { id, message } }); }
  get request() { return this.postMessage.mock.calls.filter(([m]) => 'input' in m).at(-1)![0]; }
}
const sessions: PhotoWorkers[] = [], roots: ReturnType<typeof createRoot>[] = [];
function session() {
  vi.stubGlobal('Worker', FakeWorker);
  const workers = new PhotoWorkers(); sessions.push(workers); return workers;
}
const input: PhotoAnalysisInput = { pixels: { width: 1, height: 1, data: new Uint8ClampedArray([1, 2, 3, 255]) },
  corners: [{ x: 1, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 3 }, { x: 2, y: 2 }, { x: 0, y: 4 }, { x: 1, y: 5 }, { x: 2, y: 4 }], corrections: {} };
afterEach(async () => {
  for (const root of roots.splice(0)) await act(async () => root.unmount());
  sessions.splice(0).forEach(s => s.dispose());
  FakeWorker.instances = []; document.body.replaceChildren(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
});

async function photoPage() {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('Worker', FakeWorker);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host); roots.push(root);
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    searchParams: window.location.search, hasMemory: true, children: createElement(CubePhotoTool, {}),
  })));
  const file = host.querySelector<HTMLInputElement>('input[type=file]')!;
  let photoIndex = 0;
  return {
    host,
    click: (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click()),
    noGrid: (puzzleSize: 2 | 3 | 4) => act(async () => {
      const [detector] = FakeWorker.instances;
      detector.reply(detector.request.id, { puzzleSize, detection: { candidates: [] } });
    }),
    upload: () => act(async () => {
      const name = `test-${++photoIndex}.jpg`;
      Object.defineProperty(file, 'files', { configurable: true, value: [new File([name], name)] });
      file.dispatchEvent(new Event('change', { bubbles: true }));
    }),
  };
}

function expectNoEnhanceButton(host: HTMLElement) {
  for (const button of host.querySelectorAll('button')) {
    expect(`${button.textContent} ${button.getAttribute('aria-label') ?? ''}`).not.toMatch(/云端增强|本地增强/);
  }
}

function cloudMocks() {
  const encoded = new Blob(['thumbnail'], { type: 'image/webp' });
  const image = { data: new Uint8ClampedArray(4) };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    createImageData: () => image, putImageData: vi.fn(),
  } as unknown as ReturnType<HTMLCanvasElement['getContext']>);
  const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(done => done(encoded));
  const detection = { box: [0, 0, 1, 1], stickers: [{ x: .5, y: .5, color: 'blue', score: .99 }] };
  const response = { status: 200, json: async () => detection };
  const fetch = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetch);
  return { encode, encoded, image, detection, fetch, response };
}

it('does not read a leftover chat attachment on a local-only puzzle page', async () => {
  const { fetch } = cloudMocks();
  const before = window.location.href;
  try {
    window.history.replaceState(null, '', '?puzzle=skewb&attachment=11111111-1111-1111-1111-111111111111');
    const { host } = await photoPage();
    expect(host.textContent).not.toContain('自动上传');
    expect(loadAssistantAttachment).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    window.history.replaceState(null, '', before);
  }
});

it('does not upload if the browser cannot run the detection worker', async () => {
  const { fetch } = cloudMocks();
  const { upload, host } = await photoPage();
  vi.stubGlobal('Worker', undefined);
  await upload();
  expect(host.textContent).toContain('检测未完成');
  expect(fetch).not.toHaveBeenCalled();
});

it('automatically uploads one thumbnail per photo after grid detection fails and fits the selected size and stage', async () => {
  const { fetch, encoded, image, detection } = cloudMocks();
  const { click, upload, host, noGrid } = await photoPage();
  expect(host.textContent).not.toMatch(/640|不保存|云端/);
  await click('[data-event="222"]');
  await click('[aria-label="二阶识别阶段"]');
  await upload();
  const [, analyzer] = FakeWorker.instances;
  expect(fetch).not.toHaveBeenCalled();
  await noGrid(2);
  expectNoEnhanceButton(host);
  expect(image.data).toEqual(input.pixels.data);
  expect(fetch).toHaveBeenCalledExactlyOnceWith(apiUrl('/v1/alg/photo/detect'), expect.objectContaining({
    method: 'POST', headers: { 'Content-Type': 'image/webp' }, credentials: 'omit', redirect: 'error',
    cache: 'no-store', referrerPolicy: 'no-referrer',
  }));
  expect(fetch.mock.calls[0][1].body).toBe(encoded);
  const model = FakeWorker.instances[2];
  expect(model.request).toMatchObject({ cloud: detection, input: { lockedSize: 2, pocketStage: 'last-slot' } });
  const pose = { puzzleSize: 2, corners: input.corners };
  await act(async () => model.reply(model.request.id, { type: 'fit', pose, elapsedMs: 4 }));
  expect(analyzer.request.input).toMatchObject({ model: pose, puzzleSize: 2, pocketStage: 'last-slot' });
  await act(async () => analyzer.reply(analyzer.request.id, { type: 'done' }));
  expect(host.textContent).not.toMatch(/云端|普通识别|4 ms/);
  expect(host.querySelector('.cube-photo-enhance')).toBeNull();
  expect(model.postMessage).toHaveBeenCalledOnce();
  await click('[aria-label="二阶识别阶段"]');
  expectNoEnhanceButton(host);
  expect(fetch).toHaveBeenCalledOnce();
  await upload();
  await noGrid(2);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('enforces thumbnail limits and rejects out-of-range server observations before fitting', async () => {
  const { encode, fetch } = cloudMocks();
  const signal = new AbortController().signal;
  const oversized = new Blob([new Uint8Array(512 * 1024 + 1)], { type: 'image/png' });
  const jpeg = new Blob(['fallback'], { type: 'image/jpeg' });
  await expect(detectPhotoCloud({ ...input.pixels, width: 641, data: new Uint8ClampedArray(641 * 4) }, signal)).rejects.toThrow();
  encode.mockImplementation(done => done(oversized));
  await expect(detectPhotoCloud(input.pixels, signal)).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
  encode.mockImplementationOnce(done => done(oversized)).mockImplementationOnce(done => done(jpeg));
  fetch.mockResolvedValueOnce({ status: 200, json: async () => ({ box: [0, 0, 1, 1], stickers: [{ x: 2, y: 0, color: 'red', score: 1 }] }) });
  await expect(detectPhotoCloud(input.pixels, signal)).rejects.toThrow('invalid-photo-stickers');
  expect(fetch.mock.calls[0][1].body).toBe(jpeg);
  expect(fetch.mock.calls[0][1].headers['Content-Type']).toBe('image/jpeg');
});

it('reports a miss when the cloud returns no cube', async () => {
  const worker = { postMessage: vi.fn(), onmessage: undefined as ((event: MessageEvent) => Promise<void>) | undefined };
  vi.stubGlobal('self', worker);
  await import('@/lib/cube-photo/model.worker');
  await worker.onmessage!(new MessageEvent('message', { data: { id: 1, input: input.pixels, cloud: { box: null, stickers: [] } } }));
  expect(worker.postMessage).toHaveBeenCalledExactlyOnceWith({ id: 1, message: { type: 'miss' } });
});

it.each(['upload', 'fit'])('prioritizes manual corrections over a late cloud %s', async phase => {
  const { fetch, response } = cloudMocks();
  let release!: (value: typeof response) => void;
  if (phase === 'upload') fetch.mockReturnValueOnce(new Promise(resolve => { release = resolve; }));
  const { click, upload } = await photoPage();
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  await act(async () => detector.reply(detector.request.id, { puzzleSize: 3, detection: { candidates: [{ corners: input.corners }] } }));
  await act(async () => {
    analyzer.reply(analyzer.request.id, { type: 'state', recognition: { status: 'invalid',
      samples: classifyPhotoColors([COLOR_RGB.blue]), candidates: [] } });
    analyzer.reply(analyzer.request.id, { type: 'done' });
  });
  expect(fetch).toHaveBeenCalledOnce();
  await click('.cube-photo-color-grid button');
  if (phase === 'upload') {
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    await act(async () => release(response));
    expect(FakeWorker.instances).toHaveLength(2);
  } else {
    const model = FakeWorker.instances[2];
    expect(model.terminate).toHaveBeenCalledOnce();
    await act(async () => model.reply(model.request.id, { type: 'fit', pose: { puzzleSize: 4, corners: input.corners } }));
  }
  expect(analyzer.request.input).toMatchObject({ puzzleSize: 3, corrections: { 0: 'red' } });
  await act(async () => {
    analyzer.reply(analyzer.request.id, { type: 'state', recognition: { status: 'invalid', samples: [], candidates: [] } });
    analyzer.reply(analyzer.request.id, { type: 'done' });
  });
  expect(fetch).toHaveBeenCalledOnce();
});

it('aborts canceled and timed-out uploads, ignores late responses and reuses detections for a different fit', async () => {
  vi.useFakeTimers();
  const workers = session(), receive = vi.fn();
  const { fetch, response } = cloudMocks();
  let release!: (value: typeof response) => void;
  fetch.mockReturnValueOnce(new Promise(resolve => { release = resolve; })).mockReturnValueOnce(new Promise(() => {}));
  workers.beginPhoto();
  const cancel = workers.enhanceCloud(input.pixels, receive);
  await vi.advanceTimersByTimeAsync(0);
  cancel();
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  workers.beginPhoto();
  workers.enhanceCloud(input.pixels, receive);
  release(response);
  await vi.advanceTimersByTimeAsync(15000);
  expect(fetch.mock.calls[1][1].signal.aborted).toBe(true);
  expect(receive).toHaveBeenCalledExactlyOnceWith({ type: 'timeout' });
  for (const status of [429, 503, 504]) {
    workers.beginPhoto();
    fetch.mockResolvedValueOnce({ status });
    workers.enhanceCloud(input.pixels, receive);
    await vi.advanceTimersByTimeAsync(0);
    expect(receive).toHaveBeenLastCalledWith({ type: status === 504 ? 'timeout' : 'overloaded' });
  }
  expect(FakeWorker.instances).toHaveLength(0);
  workers.beginPhoto();
  workers.enhanceCloud(input.pixels, receive);
  await vi.advanceTimersByTimeAsync(0);
  const model = FakeWorker.instances[0];
  model.reply(model.request.id, { type: 'miss' });
  expect(receive).toHaveBeenLastCalledWith({ type: 'miss' });
  workers.enhanceCloud({ ...input.pixels, lockedSize: 4 }, receive);
  await vi.advanceTimersByTimeAsync(0);
  expect(model.request.input.lockedSize).toBe(4);
  model.reply(model.request.id, { type: 'miss' });
  expect(fetch).toHaveBeenCalledTimes(6);
});

it('locks an explicit size before and after upload and discards an old 2×2 stage even without a grid', async () => {
  const { fetch, detection } = cloudMocks();
  const { click, upload, noGrid } = await photoPage();
  await click('[data-event="333"]');
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  expect(detector.request.input).toMatchObject({ puzzleSize: 3, lockSize: true });
  await noGrid(3);
  const three = FakeWorker.instances[2];
  expect(three.request).toMatchObject({ cloud: detection, input: { lockedSize: 3 } });
  await click('[data-event="222"]');
  expect(three.terminate).toHaveBeenCalledOnce();
  expect(detector.request.input).toMatchObject({ puzzleSize: 2, lockSize: true });
  await noGrid(2);
  const eg = FakeWorker.instances[3];
  expect(eg.request.input).toMatchObject({ lockedSize: 2, pocketStage: 'eg' });
  await click('[aria-label="二阶识别阶段"]');
  expect(eg.terminate).toHaveBeenCalledOnce();
  const lastSlot = FakeWorker.instances[4];
  expect(lastSlot.request).toMatchObject({ cloud: detection, input: { lockedSize: 2, pocketStage: 'last-slot' } });
  const fit = { type: 'fit', pose: { puzzleSize: 2, corners: input.corners }, elapsedMs: 9 };
  await act(async () => eg.reply(eg.request.id, fit));
  expect(analyzer.postMessage).not.toHaveBeenCalled();
  await act(async () => lastSlot.reply(lastSlot.request.id, fit));
  expect(analyzer.request.input).toMatchObject({ puzzleSize: 2, pocketStage: 'last-slot', model: fit.pose });
  await click('[aria-label="二阶识别阶段"]');
  expect(analyzer.request.input).toMatchObject({ pocketStage: 'eg', model: fit.pose });
  expect(lastSlot.postMessage).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledOnce();
  await upload();
  expect(detector.request.input.lockSize).toBe(false);
});

it('corrects an unlocked size with cloud detections and allows switching sizes without another upload', async () => {
  const { fetch, detection } = cloudMocks();
  const { click, upload, host } = await photoPage();
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  await act(async () => detector.reply(detector.request.id, { puzzleSize: 3, detection: { candidates: [{ corners: input.corners }] } }));
  const invalid = () => act(async () => {
    analyzer.reply(analyzer.request.id, { type: 'state', recognition: { status: 'invalid', samples: [], candidates: [] } });
    analyzer.reply(analyzer.request.id, { type: 'done' });
  });
  await invalid();
  const model = FakeWorker.instances[2];
  expect(model.request.cloud).toEqual(detection);
  expect(model.request.input.lockedSize).toBeUndefined();
  const pose = { puzzleSize: 4, corners: input.corners };
  await act(async () => model.reply(model.request.id, { type: 'fit', pose, elapsedMs: 3 }));
  expect(host.querySelector('[data-event="444"]')?.getAttribute('aria-pressed')).toBe('true');
  expect(analyzer.request.input).toMatchObject({ puzzleSize: 4, model: pose });
  await act(async () => analyzer.reply(analyzer.request.id, { type: 'done' }));
  expect(host.querySelector('.cube-photo-enhance')).toBeNull();
  expect(analyzer.request.input.model).toEqual(pose);
  expect(model.postMessage).toHaveBeenCalledOnce();
  await click('[data-event="333"]');
  expect(detector.request.input).toMatchObject({ puzzleSize: 3, lockSize: true });
  await act(async () => detector.reply(detector.request.id, { puzzleSize: 3, detection: { candidates: [] } }));
  expect(model.request.input.lockedSize).toBe(3);
  expect(fetch).toHaveBeenCalledOnce();
});

it('keeps the corrected size on stage changes without retrying detection', async () => {
  const { fetch } = cloudMocks();
  const { click, upload, noGrid } = await photoPage();
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  await noGrid(3);
  const model = FakeWorker.instances[2];
  const pose = { puzzleSize: 2, corners: input.corners };
  await act(async () => model.reply(model.request.id, { type: 'fit', pose, elapsedMs: 3 }));
  await click('[aria-label="二阶识别阶段"]');
  await act(async () => analyzer.reply(analyzer.request.id, { type: 'done' }));
  expect(analyzer.request.input).toMatchObject({ puzzleSize: 2, model: pose, pocketStage: 'last-slot' });
  expect(detector.postMessage).toHaveBeenCalledOnce();
  expect(model.postMessage).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledOnce();
  await upload();
  expect(detector.request.input.lockSize).toBe(false);
});

it.each(['solved cube', 'catalog error'])('skips automatic enhancement after standard recognition: %s', async outcome => {
  const { fetch } = cloudMocks();
  const { upload, host } = await photoPage();
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  await act(async () => detector.reply(detector.request.id, { puzzleSize: 3, detection: { candidates: [{ corners: input.corners }] } }));
  const facelet = outcome === 'solved cube' ? SOLVED_FACELET : fixture.states.cross;
  await act(async () => {
    analyzer.reply(analyzer.request.id, { type: 'state', recognition: { status: 'ok', samples: [], candidates: [{ facelet }] } });
    if (outcome === 'catalog error') analyzer.reply(analyzer.request.id, { type: 'alg', result: { set: 'oll', status: 'error' } });
    analyzer.reply(analyzer.request.id, { type: 'done' });
  });
  expect(fetch).not.toHaveBeenCalled();
  expect(FakeWorker.instances).toHaveLength(2);
  expectNoEnhanceButton(host);
});

it('keeps a verified standard answer without uploading or offering manual enhancement', async () => {
  const { fetch } = cloudMocks();
  const { upload, host } = await photoPage();
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  await act(async () => detector.reply(detector.request.id, { puzzleSize: 3, detection: { candidates: [{ corners: input.corners }] } }));
  const match = findPhotoAlg(fixture.states.cross, 'oll', fixture.libraries.oll as AlgFile)!;
  await act(async () => {
    analyzer.reply(analyzer.request.id, { type: 'state', recognition: { status: 'ok',
      samples: classifyPhotoColors([COLOR_RGB.blue]), candidates: [{ facelet: fixture.states.cross }] } });
    analyzer.reply(analyzer.request.id, { type: 'alg', result: { set: 'zbll', status: 'missing' } });
  });
  expect(fetch).not.toHaveBeenCalled();
  await act(async () => {
    analyzer.reply(analyzer.request.id, { type: 'alg', result: { set: 'oll', status: 'found', match } });
    analyzer.reply(analyzer.request.id, { type: 'done' });
  });
  expect(host.querySelector('code')?.textContent).toBe(match.alg);
  expect(FakeWorker.instances).toHaveLength(2);
  expectNoEnhanceButton(host);
  expect(fetch).not.toHaveBeenCalled();
});

it('keeps successful workers, rejects obsolete replies, recovers after timeout/crash and disposes on exit', () => {
  vi.useFakeTimers();
  const workers = session(); workers.warmup(); workers.warmup();
  expect(FakeWorker.instances).toHaveLength(2);
  const [detector, analyzer] = FakeWorker.instances;
  const detected = vi.fn();
  workers.detect(input.pixels, detected);
  const firstId = detector.request.id;
  const success = { detection: { candidates: [], lineCount: 0, reason: 'no-grid' }, elapsedMs: 2 };
  detector.reply(firstId, success);
  expect(detected).toHaveBeenCalledExactlyOnceWith(success);
  expect(detector.terminate).not.toHaveBeenCalled();
  workers.detect(input.pixels, detected);
  detector.reply(firstId, success);
  expect(detected).toHaveBeenCalledTimes(1);
  expect(detector.request.input.data).not.toBe(input.pixels.data);
  expect(detector.request.input.data).toEqual(input.pixels.data);
  vi.advanceTimersByTime(20000);
  expect(detected).toHaveBeenLastCalledWith({ error: 'detection_failed' });
  expect(detector.terminate).toHaveBeenCalledOnce();
  workers.detect(input.pixels, detected);
  expect(FakeWorker.instances).toHaveLength(3);
  const receive = vi.fn();
  const cancel = workers.analyze(input, receive);
  const oldId = analyzer.request.id;
  workers.analyze(input, receive); cancel(); // an old cleanup cannot cancel the new request
  analyzer.reply(oldId, { type: 'done' });
  expect(receive).not.toHaveBeenCalled();
  analyzer.reply(analyzer.request.id, { type: 'done' });
  expect(receive).toHaveBeenCalledExactlyOnceWith({ type: 'done' });
  expect(analyzer.terminate).not.toHaveBeenCalled();
  workers.analyze(input, receive); analyzer.onerror?.();
  expect(receive).toHaveBeenLastCalledWith({ type: 'error' });
  workers.analyze(input, receive);
  expect(FakeWorker.instances).toHaveLength(4);
  workers.dispose();
  for (const worker of FakeWorker.instances) expect(worker.terminate).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it.each(['cancel', 'switch stage'])('aborts a pending upload on %s and ignores the response without sending another', async action => {
  const { fetch, response } = cloudMocks();
  let release!: (value: typeof response) => void;
  fetch.mockReturnValueOnce(new Promise(resolve => { release = resolve; }));
  const { click, upload, host, noGrid } = await photoPage();
  await click('[data-event="222"]');
  await upload();
  await noGrid(2);
  expect(host.textContent).not.toMatch(/云端|普通识别/);
  expect(host.querySelector('.cube-photo-enhance button')?.textContent).toBe('取消');
  if (action === 'cancel') {
    await click('.cube-photo-enhance button');
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  }
  await click('[aria-label="二阶识别阶段"]');
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  await act(async () => release(response));
  expect(fetch).toHaveBeenCalledOnce();
  expect(FakeWorker.instances).toHaveLength(2);
  expectNoEnhanceButton(host);
});

it('does not fetch a missing or damaged video reconstruction model in cache-only mode', async () => {
  const fetch = vi.fn();
  const cache = { match: vi.fn().mockResolvedValueOnce({ arrayBuffer: async () => new ArrayBuffer(1) }), delete: vi.fn() };
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('caches', { open: async () => cache });
  const model = { file: 'test.0123456789abcdef.onnx', bytes: 2 };
  for (let i = 0; i < 2; i++) {
    await expect(loadModelBytes('https://example.test/', model, vi.fn(), true)).rejects.toBeInstanceOf(ModelCacheMiss);
  }
  expect(cache.delete).toHaveBeenCalledOnce();
  expect(fetch).not.toHaveBeenCalled();
});

it.each([429, 504])('does not retry the same photo after cloud HTTP %i, even when the stage changes', async status => {
  const { fetch } = cloudMocks();
  fetch.mockResolvedValueOnce({ status });
  const { click, upload, host, noGrid } = await photoPage();
  await click('[data-event="222"]');
  await upload();
  await noGrid(2);
  expect(host.querySelector('[role="alert"]')?.textContent).toContain('手动标定');
  expectNoEnhanceButton(host);
  await click('[aria-label="二阶识别阶段"]');
  expect(fetch).toHaveBeenCalledOnce();
  expect(FakeWorker.instances).toHaveLength(2);
});

it('deduplicates catalogs, revalidates after expiry/explicit retry and never caches failures', async () => {
  let now = 0;
  const file = fixture.libraries.oll as AlgFile;
  const fetch = vi.fn(async () => file);
  const cache = new PhotoCatalogCache(fetch, () => now);
  const a = cache.load('oll'), b = cache.load('oll');
  expect(a).toBe(b); await a;
  now = 29999; expect(await cache.load('oll')).toBe(file);
  expect(fetch).toHaveBeenCalledExactlyOnceWith('oll', false);
  now = 30000; await cache.load('oll');
  expect(fetch).toHaveBeenCalledTimes(2);
  await cache.load('oll', true);
  expect(fetch).toHaveBeenLastCalledWith('oll', true);
  fetch.mockRejectedValueOnce(new Error('offline'));
  await expect(cache.load('cmll')).rejects.toThrow('offline');
  await expect(cache.load('cmll')).resolves.toBe(file);
  expect(fetch).toHaveBeenCalledTimes(5);
});

it('an older failed fetch cannot evict a newer forced refresh', async () => {
  let reject!: (error: Error) => void;
  const file = fixture.libraries.oll as AlgFile;
  const fetch = vi.fn().mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }))
    .mockResolvedValue(file);
  const cache = new PhotoCatalogCache(fetch);
  const first = cache.load('oll');
  const rejected = expect(first).rejects.toThrow('old');
  await Promise.resolve();
  const fresh = cache.load('oll', true); await fresh;
  reject(new Error('old')); await rejected;
  expect(cache.load('oll')).toBe(fresh);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('starts first lookup immediately, streams ready formulas, debounces only corner edits and hides old state', async () => {
  vi.useFakeTimers(); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const workers = session();
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host); roots.push(root);
  const props = { workers, pixels: input.pixels, corners: input.corners, width: 1, height: 1 };
  await act(async () => root.render(createElement(PhotoResults, props)));
  const analyzer = FakeWorker.instances[0];
  expect(analyzer.postMessage).toHaveBeenCalledOnce(); // no initial 250ms timer
  const id = analyzer.request.id;
  const centers = classifyPhotoColors([COLOR_RGB.blue, COLOR_RGB.red]);
  const state: PhotoAnalysisMessage = { type: 'state', recognition: { status: 'ok', samples: [],
    centers: { F: centers[0], R: centers[1] }, candidates: [{ facelet: fixture.states.cross, frame: { U: 'yellow', F: 'blue', R: 'red', D: 'white', B: 'green', L: 'orange' } }] } };
  await act(async () => analyzer.reply(id, state));
  expect(host.querySelectorAll('[data-alg-set]')).toHaveLength(4);
  const match = findPhotoAlg(fixture.states.cross, 'oll', fixture.libraries.oll as AlgFile)!;
  await act(async () => analyzer.reply(id, { type: 'alg', result: { set: 'oll', status: 'found', match, alternatives: [] } }));
  expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
  expect(host.querySelector('code')?.textContent).toBe(match.alg); // before other sets/done
  const changed = { ...props, corners: input.corners.map(p => ({ ...p, x: p.x + .1 })) as CubeCorners };
  await act(async () => root.render(createElement(PhotoResults, changed)));
  expect(host.querySelector('code')).toBeNull();
  await act(async () => analyzer.reply(id, { type: 'done' }));
  expect(host.querySelector('code')).toBeNull();
  expect(analyzer.request.id).toBe(id);
  await act(async () => vi.advanceTimersByTime(249));
  expect(analyzer.request.id).toBe(id);
  await act(async () => vi.advanceTimersByTime(1));
  expect(analyzer.request.id).not.toBe(id);
  expect(FakeWorker.instances).toHaveLength(1);
  await act(async () => analyzer.reply(analyzer.request.id, { type: 'error' }));
  await act(async () => host.querySelector<HTMLButtonElement>('.cube-photo-retry')!.click());
  expect(analyzer.request.fresh).toBe(true);
  expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
});
