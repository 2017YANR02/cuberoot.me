import type { CubePhotoDetection, PhotoPixels } from '@cuberoot/shared/cube-photo/detect';
import type { PhotoAnalysisInput, PhotoAnalysisMessage } from '@cuberoot/shared/cube-photo/analyze';
import type { PhotoPose } from '@cuberoot/shared/cube-photo/pose';
import manifest from '../../public/vendor/video-recon/models/detector.json';
import { hasCachedModels } from '../video-recon/engine/model-cache';
import { VIDEO_RECON_ASSETS } from '../video-recon/engine/worker-assets';
import { CloudBusy, CloudTimeout, detectPhotoCloud, type CloudDetection } from './cloud-detection';

interface WorkerOptions { fresh?: boolean; cacheOnly?: boolean; cloud?: CloudDetection }
export type PhotoWorkerRequest<T> = ({ id: number; input: T } & WorkerOptions) | { id: number; cancel: true };
export interface PhotoWorkerReply<T> { id: number; message: T }
export type PhotoDetectionInput = PhotoPixels & { puzzleSize?: 2 | 3 | 4; lockSize?: boolean };
export type PhotoDetectionMessage = { detection: CubePhotoDetection; puzzleSize: 2 | 3 | 4; elapsedMs: number } | { error: 'detection_failed' };
export type PhotoModelInput = PhotoPixels & { lockedSize?: 2 | 3 | 4; pocketStage?: PhotoAnalysisInput['pocketStage'] };
export type PhotoFit = { type: 'fit'; source: 'local' | 'cloud'; pose: PhotoPose; elapsedMs: number };
export type PhotoModelMessage = { type: 'progress'; percent: number } | PhotoFit | { type: 'uncached' | 'miss' | 'error' | 'timeout' | 'overloaded' };

/** One active request per worker; successful requests keep the worker and its cache. */
class PhotoWorkerChannel<Output> {
  private worker?: Worker;
  private sequence = 0;
  private active?: { id: number; receive: (message: Output) => void; timer: ReturnType<typeof setTimeout> };

  constructor(private create: () => Worker, private timeout: number, private error: Output,
    private finished: (message: Output) => boolean, private mode: 'standard' | 'model' = 'standard') {}

  warmup() {
    if (this.worker) return;
    const worker = this.create();
    this.worker = worker;
    worker.onmessage = (event: MessageEvent<PhotoWorkerReply<Output>>) => {
      const active = this.active;
      if (this.worker !== worker || !active || event.data.id !== active.id) return;
      if (this.finished(event.data.message)) { clearTimeout(active.timer); this.active = undefined; }
      else if (this.mode === 'model') {
        // Time out stalled downloads, not slow downloads that are making progress.
        clearTimeout(active.timer);
        active.timer = setTimeout(() => this.fail(), this.timeout);
      }
      active.receive(event.data.message);
    };
    worker.onerror = () => { if (this.worker === worker) this.fail(); };
    worker.onmessageerror = () => { if (this.worker === worker) this.fail(); };
  }

  start(input: (PhotoDetectionInput & PhotoModelInput) | PhotoAnalysisInput, receive: (message: Output) => void, options: WorkerOptions = {}): () => void {
    this.cancel();
    const id = ++this.sequence;
    this.active = { id, receive, timer: setTimeout(() => this.fail(), this.timeout) };
    try {
      this.warmup();
      const pixels = 'pixels' in input ? input.pixels : input;
      const data = new Uint8ClampedArray(pixels.data);
      // ImageData dimensions are prototype accessors, so do not spread it.
      const copy = { width: pixels.width, height: pixels.height, data };
      const payload = 'pixels' in input ? { ...input, pixels: copy }
        : this.mode === 'model' ? { ...copy, lockedSize: input.lockedSize, pocketStage: input.pocketStage }
        : { ...copy, puzzleSize: input.puzzleSize, lockSize: input.lockSize };
      this.worker!.postMessage({ id, input: payload, ...options }, [data.buffer]);
    } catch { this.fail(); }
    return () => { if (this.active?.id === id) this.cancel(); };
  }

  cancel() {
    const active = this.active;
    if (!active) return;
    if (this.mode === 'model') { this.dispose(); return; }
    clearTimeout(active.timer); this.active = undefined;
    // Stop obsolete async lookups, while retaining in-flight catalog fetches.
    try { this.worker?.postMessage({ id: active.id, cancel: true }); } catch { this.dispose(); }
  }

  dispose() {
    if (this.active) clearTimeout(this.active.timer);
    this.active = undefined;
    this.worker?.terminate(); this.worker = undefined;
  }

  private fail() {
    const receive = this.active?.receive;
    this.dispose();
    receive?.(this.error);
  }
}

/** Owned by the page, not a module singleton: photos/caches are released on exit. */
export class PhotoWorkers {
  private detector = new PhotoWorkerChannel<PhotoDetectionMessage>(
    () => new Worker(new URL('./detect.worker.ts', import.meta.url), { type: 'module' }), 20000,
    { error: 'detection_failed' }, () => true);
  private analyzer = new PhotoWorkerChannel<PhotoAnalysisMessage>(
    () => new Worker(new URL('./analyze.worker.ts', import.meta.url), { type: 'module' }), 30000,
    { type: 'error' }, message => message.type === 'done' || message.type === 'error');
  // A synchronous WASM run cannot process a cancel message until it finishes.
  private model = new PhotoWorkerChannel<PhotoModelMessage>(
    () => new Worker(new URL('./model.worker.ts', import.meta.url), { type: 'module' }), 120000,
    { type: 'error' }, message => message.type !== 'progress', 'model');
  private loaded = false;
  private stopCloud?: () => void;

  warmup() {
    // Decode the selected image and load both worker modules concurrently.
    for (const channel of [this.detector, this.analyzer]) {
      try { channel.warmup(); } catch { /* start() reports/retries an unavailable worker */ }
    }
  }
  detect(input: PhotoDetectionInput, receive: (message: PhotoDetectionMessage) => void) { return this.detector.start(input, receive); }
  analyze(input: PhotoAnalysisInput, receive: (message: PhotoAnalysisMessage) => void, fresh = false) { return this.analyzer.start(input, receive, { fresh }); }
  async modelReady() {
    if (this.loaded) return true;
    const pose = manifest.variants.find(v => v.size === manifest.defaultSize);
    return !!pose && hasCachedModels(new URL(VIDEO_RECON_ASSETS, location.origin).href, [manifest.bbox.file, pose.file]);
  }
  enhance(input: PhotoModelInput, receive: (message: PhotoModelMessage) => void, cacheOnly = false) {
    this.stopCloud?.();
    this.loaded = false;
    return this.model.start(input, message => {
      if (message.type === 'error' || message.type === 'uncached') this.model.dispose();
      this.loaded = message.type === 'fit' || message.type === 'miss';
      receive(message);
    }, { cacheOnly });
  }
  enhanceCloud(input: PhotoModelInput, receive: (message: PhotoModelMessage) => void) {
    this.cancelEnhancement();
    const start = performance.now(), controller = new AbortController();
    let cancelFit: (() => void) | undefined;
    const finish = (message?: PhotoModelMessage) => {
      if (this.stopCloud !== stop) return;
      this.stopCloud = undefined;
      clearTimeout(timer);
      if (!message || message.type === 'timeout') {
        controller.abort();
        if (cancelFit) { cancelFit(); this.loaded = false; }
      }
      if (message) receive(message.type === 'fit' ? { ...message, elapsedMs: Math.round(performance.now() - start) } : message);
    };
    // Include encoding, upload, inference and the local grid fit in one deadline.
    const stop = () => finish();
    this.stopCloud = stop;
    const timer = setTimeout(() => finish({ type: 'timeout' }), 15000);
    void detectPhotoCloud(input, controller.signal).then(cloud => {
      if (controller.signal.aborted) return;
      cancelFit = this.model.start(input, message => {
        if (message.type === 'error') this.loaded = false;
        finish(message);
      }, { cloud });
    }, error => finish({ type: error instanceof CloudBusy ? 'overloaded' : error instanceof CloudTimeout ? 'timeout' : 'error' }));
    return stop;
  }
  cancelEnhancement() { this.stopCloud?.(); this.model.cancel(); }
  cancel() { this.detector.cancel(); this.analyzer.cancel(); this.cancelEnhancement(); }
  dispose() { this.stopCloud?.(); this.detector.dispose(); this.analyzer.dispose(); this.model.dispose(); this.loaded = false; }
}
