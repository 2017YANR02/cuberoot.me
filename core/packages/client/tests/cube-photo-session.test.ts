// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { PhotoWorkers } from '@/lib/cube-photo/workers';
import { PhotoCatalogCache } from '@/lib/cube-photo/catalog-cache';
import PhotoModelAssist from '@/components/cube-photo/PhotoModelAssist';
import { loadModelBytes, ModelCacheMiss } from '@/lib/video-recon/engine/model-cache';
import PhotoResults from '@/components/cube-photo/PhotoResults';
import { CubePhotoTool } from '@/components/cube-photo/CubePhotoTool';
import type { AlgFile } from '@cuberoot/shared/alg';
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
vi.mock('@/lib/site-assistant-images', () => ({ loadAssistantAttachment: vi.fn() }));
vi.mock('@/lib/cube-photo/image', () => ({ readPhoto: async () => ({ src: 'test.jpg', width: 1, height: 1, pixels: input.pixels }) }));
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
  vi.spyOn(PhotoWorkers.prototype, 'modelReady').mockResolvedValue(true);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host); roots.push(root);
  await act(async () => root.render(createElement(NuqsTestingAdapter, {
    hasMemory: true, children: createElement(CubePhotoTool, {}),
  })));
  const file = host.querySelector<HTMLInputElement>('input[type=file]')!;
  Object.defineProperty(file, 'files', { value: [new File(['test'], 'test.jpg')] });
  return {
    host,
    click: (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click()),
    upload: () => act(async () => { file.dispatchEvent(new Event('change', { bubbles: true })); }),
  };
}

it('locks an explicit size before and after upload and discards an old 2×2 stage even without a grid', async () => {
  const { click, upload } = await photoPage();
  await click('[data-event="333"]');
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  const noGrid = (puzzleSize: number) => act(async () => detector.reply(detector.request.id, { puzzleSize, detection: { candidates: [] } }));
  expect(detector.request.input).toMatchObject({ puzzleSize: 3, lockSize: true });
  await noGrid(3);
  const three = FakeWorker.instances[2];
  expect(three.request.input.lockedSize).toBe(3);
  await click('[data-event="222"]');
  expect(three.terminate).toHaveBeenCalledOnce();
  expect(detector.request.input).toMatchObject({ puzzleSize: 2, lockSize: true });
  await noGrid(2);
  const eg = FakeWorker.instances[3];
  expect(eg.request.input).toMatchObject({ lockedSize: 2, pocketStage: 'eg' });
  await click('[aria-label="二阶识别阶段"]');
  expect(eg.terminate).toHaveBeenCalledOnce();
  const lastSlot = FakeWorker.instances[4];
  expect(lastSlot.request.input).toMatchObject({ lockedSize: 2, pocketStage: 'last-slot' });
  const fit = { type: 'fit', pose: { puzzleSize: 2, corners: input.corners }, elapsedMs: 9 };
  await act(async () => eg.reply(eg.request.id, fit));
  expect(analyzer.postMessage).not.toHaveBeenCalled();
  await act(async () => lastSlot.reply(lastSlot.request.id, fit));
  expect(analyzer.request.input).toMatchObject({ puzzleSize: 2, pocketStage: 'last-slot', model: fit.pose });
  await click('[aria-label="二阶识别阶段"]');
  expect(analyzer.request.input).toMatchObject({ pocketStage: 'eg', model: fit.pose });
  expect(lastSlot.postMessage).toHaveBeenCalledOnce();
  await upload();
  expect(detector.request.input.lockSize).toBe(false);
});

it('corrects an unlocked size with a cached model and restores the same photo without re-running it', async () => {
  const { click, upload, host } = await photoPage();
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  await act(async () => detector.reply(detector.request.id, { puzzleSize: 3, detection: { candidates: [{ corners: input.corners }] } }));
  await act(async () => {
    analyzer.reply(analyzer.request.id, { type: 'state', recognition: { status: 'invalid', samples: [], candidates: [] } });
    analyzer.reply(analyzer.request.id, { type: 'done' });
  });
  const model = FakeWorker.instances[2];
  expect(model.request.cacheOnly).toBe(true);
  expect(model.request.input.lockedSize).toBeUndefined();
  const pose = { puzzleSize: 4, corners: input.corners };
  await act(async () => model.reply(model.request.id, { type: 'fit', pose, elapsedMs: 3 }));
  expect(host.querySelector('[data-event="444"]')?.getAttribute('aria-pressed')).toBe('true');
  expect(analyzer.request.input).toMatchObject({ puzzleSize: 4, model: pose });
  await act(async () => analyzer.reply(analyzer.request.id, { type: 'done' }));
  await click('.cube-photo-enhance button');
  expect(analyzer.request.input.puzzleSize).toBe(3);
  expect(analyzer.request.input.model).toBeUndefined();
  await act(async () => analyzer.reply(analyzer.request.id, { type: 'done' }));
  expect(model.postMessage).toHaveBeenCalledOnce();
  expect(detector.postMessage).toHaveBeenCalledOnce();
  await click('[data-event="333"]');
  expect(model.request.input.lockedSize).toBe(3);
});

it('keeps an explicitly confirmed model size on return to standard recognition', async () => {
  const { click, upload } = await photoPage();
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  const noGrid = (puzzleSize: number) => act(async () => detector.reply(detector.request.id, { puzzleSize, detection: { candidates: [] } }));
  await noGrid(3);
  const model = FakeWorker.instances[2];
  const pose = { puzzleSize: 2, corners: input.corners };
  await act(async () => model.reply(model.request.id, { type: 'fit', pose, elapsedMs: 3 }));
  await click('[aria-label="二阶识别阶段"]');
  await act(async () => analyzer.reply(analyzer.request.id, { type: 'done' }));
  await click('.cube-photo-enhance button');
  expect(detector.request.input).toMatchObject({ puzzleSize: 2, lockSize: true });
  await noGrid(2);
  expect(model.postMessage).toHaveBeenCalledOnce();
  await upload();
  expect(detector.request.input.lockSize).toBe(false);
});

it('keeps a verified answer until requested and gives manual corrections priority over a late fit', async () => {
  const { click, upload, host } = await photoPage();
  await upload();
  const [detector, analyzer] = FakeWorker.instances;
  await act(async () => detector.reply(detector.request.id, { puzzleSize: 3, detection: { candidates: [{ corners: input.corners }] } }));
  const match = findPhotoAlg(fixture.states.cross, 'oll', fixture.libraries.oll as AlgFile)!;
  await act(async () => {
    analyzer.reply(analyzer.request.id, { type: 'state', recognition: { status: 'ok',
      samples: classifyPhotoColors([COLOR_RGB.blue]), candidates: [{ facelet: fixture.states.cross }] } });
    analyzer.reply(analyzer.request.id, { type: 'alg', result: { set: 'oll', status: 'found', match } });
    analyzer.reply(analyzer.request.id, { type: 'done' });
  });
  expect(host.querySelector('code')?.textContent).toBe(match.alg);
  expect(FakeWorker.instances).toHaveLength(2);
  await click('details .cube-photo-enhance button');
  const model = FakeWorker.instances[2];
  expect(model.request.cacheOnly).toBe(false);
  await click('.cube-photo-color-grid button');
  expect(model.terminate).toHaveBeenCalledOnce();
  await act(async () => model.reply(model.request.id, { type: 'fit', pose: { puzzleSize: 4, corners: input.corners } }));
  expect(analyzer.request.input).toMatchObject({ puzzleSize: 3, corrections: { 0: 'red' } });
  await act(async () => analyzer.reply(analyzer.request.id, { type: 'done' }));
  expect(host.querySelector('.cube-photo-enhance')).toBeNull();
  expect(FakeWorker.instances).toHaveLength(3);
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

it('starts the model on demand, times out only stalls and rejects a canceled photo', async () => {
  vi.useFakeTimers();
  const workers = session(), receive = vi.fn();
  workers.warmup();
  expect(FakeWorker.instances).toHaveLength(2);
  const cancel = workers.enhance(input.pixels, receive);
  const first = FakeWorker.instances[2];
  vi.advanceTimersByTime(119000);
  first.reply(first.request.id, { type: 'progress', percent: 40 });
  vi.advanceTimersByTime(119000);
  expect(receive).toHaveBeenCalledExactlyOnceWith({ type: 'progress', percent: 40 });
  cancel();
  expect(first.terminate).toHaveBeenCalledOnce();
  workers.enhance(input.pixels, receive);
  first.reply(first.request.id, { type: 'fit' });
  expect(receive).toHaveBeenCalledOnce();
  const model = FakeWorker.instances[3];
  model.reply(model.request.id, { type: 'miss' });
  expect(await workers.modelReady()).toBe(true);
  workers.enhance(input.pixels, receive, true);
  expect(FakeWorker.instances).toHaveLength(4);
  expect(model.request.cacheOnly).toBe(true);
  vi.advanceTimersByTime(120000);
  expect(model.terminate).toHaveBeenCalledOnce();
  expect(receive).toHaveBeenLastCalledWith({ type: 'error' });
});

it('does not fetch a missing or damaged model during an automatic retry', async () => {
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

it('waits for consent on a cold cache and cancels when edits hide the control', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const workers = session();
  const ready = vi.spyOn(workers, 'modelReady').mockResolvedValue(false);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host); roots.push(root);
  const props = { workers, pixels: input.pixels, auto: true, onStart: vi.fn(), onFit: vi.fn() };
  await act(async () => root.render(createElement(PhotoModelAssist, props)));
  expect(host.textContent).toContain('108 MB');
  expect(FakeWorker.instances).toHaveLength(0);
  await act(async () => host.querySelector('button')!.click());
  const cold = FakeWorker.instances[0];
  expect(cold.request.cacheOnly).toBe(false);
  await act(async () => root.render(null));
  expect(cold.terminate).toHaveBeenCalledOnce();
  ready.mockResolvedValue(true);
  await act(async () => root.render(createElement(PhotoModelAssist, props)));
  const warm = FakeWorker.instances[1];
  expect(warm.request.cacheOnly).toBe(true);
  await act(async () => warm.reply(warm.request.id, { type: 'uncached' }));
  expect(host.textContent).toContain('108 MB');
  expect(props.onFit).not.toHaveBeenCalled();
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
