import { RecordedFrameObservations } from './recorded-frame-observations';
import { paddedPixels, posePixels, resizeLinear } from "./preprocess";
import type * as Ort from "onnxruntime-web";
import { loadModelBytes } from "./model-cache";
import { wasmThreadCount } from "./runtime-config";
let ort: typeof import("onnxruntime-web");
import {
  decode,
  decodeCube,
  letterbox,
  rgbaToChw,
  RoiTracker,
  roiTransform,
} from "./detector";
import type {
  FrameResult,
  StageTimings,
  FrameProfile,
  ModelManifest,
  ModelVariant,
  Transform,
  WorkerRequest,
  DetectorInput,
  InferenceBackend,
  WorkerResponse,
} from "./detector";

const scope = self as unknown as {
  onmessage: (event: MessageEvent<WorkerRequest | DetectorInput>) => void;
  postMessage: (message: WorkerResponse | Float32Array, transfer?: Transferable[]) => void;
};
interface StageSurface {
  identity:{file:string;size:number;bytes:number;sha256:string};
  variant: ModelVariant;
  canvas: OffscreenCanvas;
  context: OffscreenCanvasRenderingContext2D;
}
interface OrtStage extends StageSurface {
  session: Ort.InferenceSession;
  gpu?: import("./gpu-preprocess").GpuPreprocessor;
  gpuBuffer?: GPUBuffer;
  gpuTensor?: Ort.Tensor;
  gpuShape?: string;
  graph?: {
    device: GPUDevice;
    input?: Ort.Tensor;
    output: Ort.Tensor;
    buffer: GPUBuffer;
    readback: GPUBuffer;
    baseUrl: string;
  };
}
type Stage = OrtStage | (StageSurface & { fallback: () => Promise<OrtStage> });
let pose: Stage | undefined;
let bbox: Stage | undefined;
let manifest: ModelManifest;
let backend: "webgpu" | "wasm" = "webgpu";
let preprocessing: "cpu" | "gpu" = "cpu";
let frameWidth = 0,
  frameHeight = 0;
const tracker = new RoiTracker();
const observations = new RecordedFrameObservations();
const send = (message: WorkerResponse) => scope.postMessage(message);

async function loadBackend(baseUrl: string, provider: InferenceBackend, threads?: number) {
  backend = provider;
  ort = backend === 'wasm' ? await import('onnxruntime-web/wasm') : await import('onnxruntime-web/webgpu');
  const runtime = new URL('runtime/', baseUrl);
  const loader = backend === 'webgpu' ? 'ort-wasm-simd-threaded.asyncify' : 'ort-wasm-simd-threaded';
  ort.env.wasm.wasmPaths = {
    mjs: new URL(`${loader}.512m.mjs`, runtime).href,
    wasm: new URL(`${loader}.wasm`, runtime).href,
  };
  ort.env.wasm.numThreads = threads ?? wasmThreadCount(backend, self.crossOriginIsolated, navigator.hardwareConcurrency);
}

async function loadSession(baseUrl: string, variant: ModelVariant, reportBytes: (bytes: number) => void, capture: boolean) {
  const { bytes, sha256 } = await loadModelBytes(baseUrl, variant, reportBytes);
  const identity = { file: variant.file, size: variant.size, bytes: bytes.byteLength, sha256 };
  reportBytes(identity.bytes);
  return { session: await createSession(bytes, capture), identity };
}

async function createSession(bytes: Uint8Array, capture = false) {
  try {
    return await ort.InferenceSession.create(bytes, {
      executionProviders: [backend],
      graphOptimizationLevel: 'all',
      ...(capture && { enableGraphCapture: true }),
    });
  } finally {
    // ORT copies the external model into its own WASM heap during create().
    // Release the download before warmup allocates activations and GPU inputs.
    if (bytes.byteLength && bytes.buffer instanceof ArrayBuffer) bytes.buffer.transfer?.(0);
  }
}

function stageSurface(variant: ModelVariant) {
  const canvas = new OffscreenCanvas(variant.size, variant.size);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context)
    throw new Error(
      "This browser does not support offscreen image processing.",
    );
  return { variant, canvas, context };
}

function releaseStage(stage: Stage | undefined) {
  if (!stage || !('session' in stage)) return;
  stage.gpuTensor?.dispose();
  stage.graph?.output.dispose();
  stage.graph?.buffer.destroy();
  stage.graph?.readback.destroy();
  stage.gpu?.dispose();
  // A device loss can leave ORT's outstanding work pending. Do not block
  // handoff to the CPU worker on the old session's completion.
  return stage.session.release().catch(() => {});
}

async function loadStage(
  baseUrl: string,
  variant: ModelVariant,
  reportBytes: (bytes: number) => void,
  capture = false,
): Promise<OrtStage> {
  const { session, identity } = await loadSession(baseUrl, variant, reportBytes, capture);
  let gpu: OrtStage['gpu'];
  let buffer: GPUBuffer | undefined;
  let readback: GPUBuffer | undefined;
  try {
    const surface = stageSurface(variant);
    if (!capture) {
      const input = new ort.Tensor(
        "float32", new Float32Array(3 * variant.size ** 2), [1, 3, variant.size, variant.size],
      );
      try {
        for (let pass = 0; pass < (backend === "wasm" ? 3 : 1); pass++) {
          const outputs = await session.run({ [variant.inputName]: input });
          Object.values(outputs).forEach((tensor) => tensor.dispose());
        }
      } finally {
        input.dispose();
      }
    }
    if (preprocessing === "gpu") {
      const device = await ort.env.webgpu.device;
      gpu = await (await import("./gpu-preprocess")).GpuPreprocessor.create(device);
      if (capture) {
        // Only the fixed-size pose network can reuse bindings across runs.
        const dims = variant.outputShape;
        const size = dims.reduce((n, d) => n * d, Float32Array.BYTES_PER_ELEMENT);
        buffer = device.createBuffer({ size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST });
        readback = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
        const output = ort.Tensor.fromGpuBuffer(buffer, { dataType: "float32", dims });
        return { ...surface, session, identity, gpu, graph: { baseUrl, device, buffer, readback, output } };
      }
    }
    return { ...surface, session, gpu, identity };
  } catch (error) {
    buffer?.destroy();
    readback?.destroy();
    gpu?.dispose();
    await session.release().catch(() => {});
    throw error;
  }
}

// Only one model inference is outstanding. Ignore a late reply after the
// native predictor was replaced by its ONNX fallback.
let nextNativeRequest = 0;
let pendingNative: { id: number; complete: (output?: Float32Array) => void } | undefined;

function predictNativePose(rgba: Uint8ClampedArray): Promise<Float32Array | undefined> {
  const id = ++nextNativeRequest;
  return new Promise(resolve => {
    const complete = (output?: Float32Array) => {
      clearTimeout(timeout);
      pendingNative = undefined;
      resolve(output);
    };
    const timeout = setTimeout(complete, 3000);
    pendingNative = { id, complete };
    scope.postMessage({ type: 'native-pose', requestId: id, rgba }, [rgba.buffer as ArrayBuffer]);
  });
}

interface ModelOutput {
  data: Float32Array;
  dims: readonly number[];
  ms: number;
  profile: StageTimings;
}

async function runStage(
  stage: Stage,
  bitmap: ImageBitmap,
  t: Transform,
  preserveAlpha = false,
): Promise<ModelOutput> {
  const gpu = !preserveAlpha && 'session' in stage ? stage.gpu : undefined;
  const profile: StageTimings = {
    preprocessing: gpu ? "gpu" : "cpu",
    executionProvider: 'fallback' in stage ? 'coreml' : backend,
    gpuSubmitMs: 0,
    pixelReadMs: 0,
    resizeMs: 0,
    tensorMs: 0,
    inferenceMs: 0,
    copyCleanupMs: 0,
  };
  let mark = performance.now();
  const { variant } = stage;
  let input: Ort.Tensor;
  if (gpu && 'session' in stage) {
    const prepared = gpu.prepare(
      bitmap,
      t,
      stage === pose ? manifest.viewSize : undefined,
    );
    profile.gpuSubmitMs = performance.now() - mark;
    mark = performance.now();
    const shape = prepared.dims.join(",");
    if (stage.gpuBuffer !== prepared.buffer || stage.gpuShape !== shape) {
      stage.gpuTensor?.dispose();
      stage.gpuBuffer = prepared.buffer;
      stage.gpuShape = shape;
      stage.gpuTensor = ort.Tensor.fromGpuBuffer(prepared.buffer, {
        dataType: "float32",
        dims: prepared.dims,
      });
    }
    input = stage.gpuTensor!;
    profile.tensorMs = performance.now() - mark;
  } else {
    const { context, canvas } = stage;
    // Crop at native pixel resolution. Resizing is explicit and tested against
    // the renderer's OpenCV kernels, rather than browser-dependent drawImage scaling.
    if (canvas.width !== t.cropWidth) canvas.width = t.cropWidth;
    if (canvas.height !== t.cropHeight) canvas.height = t.cropHeight;
    // Copy replacement preserves alpha even if this surface is reused.
    context.globalCompositeOperation = 'copy';
    context.drawImage(
      bitmap,
      t.cropX,
      t.cropY,
      t.cropWidth,
      t.cropHeight,
      0,
      0,
      t.cropWidth,
      t.cropHeight,
    );
    const source = context.getImageData(0, 0, t.cropWidth, t.cropHeight).data;
    profile.pixelReadMs = performance.now() - mark;
    mark = performance.now();
    const pixels =
      stage === pose
        ? posePixels(
            source,
            t.cropWidth,
            t.cropHeight,
            manifest.viewSize,
            variant.size,
          )
        : paddedPixels(
            resizeLinear(
              source,
              t.cropWidth,
              t.cropHeight,
              t.resizedWidth,
              t.resizedHeight,
            ),
            t.resizedWidth,
            t.resizedHeight,
            t.inputWidth,
            t.inputHeight,
            t.padX,
            t.padY,
          );
    profile.resizeMs = performance.now() - mark;
    mark = performance.now();
    if ('fallback' in stage) {
      const output = await predictNativePose(pixels);
      profile.inferenceMs = performance.now() - mark;
      const dims = variant.outputShape;
      if (output && output.length === dims.reduce((count, dimension) => count * dimension, 1)) {
        return { data: output, dims, ms: profile.inferenceMs, profile };
      }
      // Finish this same frame using the verified ONNX. Subsequent frames
      // use that session directly even if the native bridge remains present.
      pose = await stage.fallback();
      return runStage(pose, bitmap, t, preserveAlpha);
    }
    input = new ort.Tensor("float32", rgbaToChw(pixels), [
      1,
      3,
      t.inputHeight,
      t.inputWidth,
    ]);
    profile.tensorMs = performance.now() - mark;
  }
  if (stage.graph) {
    const { device, buffer, readback, output, baseUrl } = stage.graph;
    if (gpu) {
      stage.graph.input ??= input;
      if (stage.graph.input !== input) throw new Error("Pose input buffer changed");
      mark = performance.now();
      await stage.session.run({ [variant.inputName]: input }, { [variant.outputName]: output });
      const encoder = device.createCommandEncoder();
      encoder.copyBufferToBuffer(buffer, 0, readback, 0, buffer.size);
      device.queue.submit([encoder.finish()]);
      await readback.mapAsync(GPUMapMode.READ);
      try {
        const data = new Float32Array(readback.getMappedRange()).slice();
        profile.graphCapture = true;
        profile.inferenceMs = performance.now() - mark;
        return { data, dims: variant.outputShape, ms: profile.inferenceMs, profile };
      } finally {
        readback.unmap();
      }
    }
    // Transparent stills use CPU input and cannot reuse captured bindings.
    input.dispose();
    await releaseStage(stage);
    pose = undefined;
    pose = await loadStage(baseUrl, variant, () => {});
    return runStage(pose, bitmap, t, preserveAlpha);
  }
  let outputs: Ort.InferenceSession.ReturnType | undefined;
  let resultData: Float32Array;
  let dims: readonly number[];
  try {
    mark = performance.now();
    outputs = await stage.session.run({ [variant.inputName]: input });
    profile.inferenceMs = performance.now() - mark;
    mark = performance.now();
    const tensor = outputs[variant.outputName];
    resultData = (tensor.data as Float32Array).slice();
    dims = tensor.dims;
    profile.copyCleanupMs = performance.now() - mark;
  } finally {
    mark = performance.now();
    // The preprocessor owns GPU buffers; ORT wrappers must not dispose them.
    if (!gpu) input.dispose();
    if (outputs) Object.values(outputs).forEach((tensor) => tensor.dispose());
    profile.copyCleanupMs += performance.now() - mark;
  }
  return { data: resultData!, dims: dims!, ms: profile.inferenceMs, profile };
}

type Frame = Extract<WorkerRequest, { type: 'frame' }>;
let inFlight: Frame | undefined;
let lost: string | undefined;
let failed = false;

function fail(message: string) {
  if (failed) return;
  failed = true;
  const retry = backend === 'webgpu' ? inFlight : undefined;
  void releaseStage(pose);
  void releaseStage(bbox);
  pose = bbox = undefined;
  scope.postMessage({ type: 'error', message, retry }, retry ? [retry.bitmap] : []);
}

// A worker owns exactly one inference session configuration. The grid
// survey parallelizes across frames, so each of its sessions uses one thread.
let detector: Promise<Ort.InferenceSession | undefined> | undefined;
async function detectBox(data: DetectorInput) {
  if (data.type === 'init-bbox') {
    detector = loadBackend(data.baseUrl, data.backend, 1)
      .then(() => createSession(data.model)).catch(() => undefined);
    return;
  }
  try {
    const session = await detector;
    if (!session) throw Error('Missing detector');
    const input = new ort.Tensor('float32', data.values, data.shape);
    let outputs: Ort.InferenceSession.ReturnType | undefined;
    try {
      outputs = await session.run({ [session.inputNames[0]]: input });
      const output = outputs[session.outputNames[0]];
      if (output.dims[1] !== (data.type === 'stickers' ? 10 : 5) || !(output.data instanceof Float32Array)) throw Error('Invalid detection');
      const values = output.data.slice();
      scope.postMessage(values, [values.buffer]);
    } finally {
      input.dispose();
      if (outputs) Object.values(outputs).forEach(tensor => tensor.dispose());
    }
  } catch {
    scope.postMessage(new Float32Array());
  }
}

scope.onmessage = async ({ data }) => {
  if (data.type === 'init-bbox' || data.type === 'bbox' || data.type === 'stickers') return detectBox(data);
  let cropped: ImageBitmap | undefined;
  try {
    if (data.type === 'native-pose-result') {
      if (pendingNative?.id === data.requestId) pendingNative.complete(data.output);
      return;
    }
    if (data.type === "init") {
      manifest = data.manifest;
      backend = data.backend;
      preprocessing =
        data.preprocessing ?? (backend === "webgpu" ? "gpu" : "cpu");
      if (backend !== "webgpu" && preprocessing === "gpu")
        throw new Error("GPU preprocessing requires the WebGPU backend.");
      const variant = manifest.variants.find((item) => item.size === data.size);
      if (!variant)
        throw new Error("This pose input size has not been exported.");
      await loadBackend(data.baseUrl, data.backend);
      const bboxBytes = manifest.bbox.bytes;
      const totalBytes = bboxBytes + variant.bytes;
      const report = (receivedBytes: number) => send({ type: "progress", receivedBytes, totalBytes });
      bbox = await loadStage(data.baseUrl, manifest.bbox, report);
      const sha256 = data.nativePose;
      if (sha256 && /^[0-9a-f]{64}$/.test(sha256) && variant.file.endsWith(`.${sha256.slice(0, 16)}.onnx`)) {
        pose = {
          ...stageSurface(variant),
          identity: { file: variant.file, size: variant.size, bytes: variant.bytes, sha256 },
          fallback: () => loadStage(data.baseUrl, variant, () => {}),
        };
        report(totalBytes);
      } else {
        const progress = (received: number) => report(bboxBytes + received);
        const capture = backend === "webgpu" && preprocessing === "gpu" && /Android/i.test(navigator.userAgent);
        pose = await loadStage(data.baseUrl, variant, progress, capture).catch(error => {
          if (!capture) throw error;
          return loadStage(data.baseUrl, variant, progress);
        });
      }
      if (backend === 'webgpu') {
        const device = await ort.env.webgpu.device;
        void device.lost.then(reason => {
          lost = reason.message || 'WebGPU device lost';
          if (inFlight) fail(lost);
        });
      }
      tracker.reset();
      send({
        type: "ready",
        threads: ort.env.wasm.numThreads ?? 1,
        isolated: self.crossOriginIsolated,
        preprocessing,
        models:{pose:pose.identity,bbox:bbox.identity},
      });
      return;
    }
    inFlight = data;
    if (lost) throw new Error(lost);
    if (!pose || !bbox) throw new Error("The detectors are still loading.");
    const inputCrop = data.crop ? {...data.crop, sourceWidth: data.bitmap.width, sourceHeight: data.bitmap.height} : undefined;
    if (data.crop) {
      cropped = await createImageBitmap(data.bitmap, data.crop.x, data.crop.y, data.crop.width, data.crop.height);
    }
    const start = performance.now();
    const profile: FrameProfile = {
      bbox: null,
      pose: null,
      bboxDecodeMs: 0,
      poseDecodeMs: 0,
      trackingDecodeMs: 0,
      roiUpdateMs: 0,
      nonInferenceMs: 0,
      otherMs: 0,
    };
    const { settings } = data;
    const bitmap = cropped ?? data.bitmap;
    const width = bitmap.width,
      height = bitmap.height;
    if (data.resetTracking || width !== frameWidth || height !== frameHeight)
      tracker.reset();
    frameWidth = width;
    frameHeight = height;
    const cached = data.recordingCache && !data.crop && !data.preserveAlpha
      ? await observations.probe(data.recordingCache, bitmap, tracker, settings) : undefined;
    if (cached?.result) {
      send({ type: "result", result: cached.result, reused: true });
      return;
    }
    let roiSource: FrameResult["roiSource"] = tracker.roi ? "tracker" : "none";
    let bboxMs: number | null = null;
    // The full-frame detector runs only to acquire/reacquire, never on a healthy tracked frame.
    if (!tracker.roi) {
      const t = letterbox(
        width,
        height,
        bbox.variant.size,
        false,
        manifest.bbox.rect ? manifest.bbox.stride : 0,
      );
      const output = await runStage(bbox, bitmap, t, data.preserveAlpha);
      bboxMs = output.ms;
      profile.bbox = output.profile;
      const decodeStart = performance.now();
      const cube = decodeCube(
        output.data,
        output.dims,
        t,
        settings.bboxThreshold,
      );
      if (cube) {
        tracker.initialize(cube, width, height, settings.roiPadding);
        roiSource = "detector";
      }
      profile.bboxDecodeMs = performance.now() - decodeStart;
    }
    const roi = tracker.roi
      ? ([...tracker.roi] as [number, number, number, number])
      : null;
    const cube = tracker.cube;
    const transform = roi
      ? roiTransform(width, height, pose.variant.size, roi)
      : letterbox(width, height, pose.variant.size, false);
    let detections: FrameResult["detections"] = [];
    let poseMs: number | null = null;
    let trackingLost = false;
    if (roi) {
      const output = await runStage(
        pose,
        bitmap,
        transform,
        data.preserveAlpha,
      );
      poseMs = output.ms;
      profile.pose = output.profile;
      let postStart = performance.now();
      detections = decode(
        output.data,
        output.dims,
        transform,
        manifest,
        settings,
      );
      profile.poseDecodeMs = performance.now() - postStart;
      postStart = performance.now();
      // Renderer tracking has its own presence filter, separate from display filtering.
      const trackingPoints = settings.presenceThreshold === manifest.tracking.presenceThreshold
        ? detections
        : decode(output.data, output.dims, transform, manifest, {
          ...settings, presenceThreshold: manifest.tracking.presenceThreshold,
        });
      profile.trackingDecodeMs = performance.now() - postStart;
      postStart = performance.now();
      tracker.observe(
        trackingPoints,
        width,
        height,
        manifest.tracking.gain,
        manifest.tracking.padding,
      );
      profile.roiUpdateMs = performance.now() - postStart;
      trackingLost = tracker.roi === null;
    }
    const totalMs = performance.now() - start;
    profile.nonInferenceMs = totalMs - (bboxMs ?? 0) - (poseMs ?? 0);
    const stageOverhead = [profile.bbox, profile.pose].reduce(
      (sum, t) =>
        sum +
        (t
          ? t.pixelReadMs +
            t.resizeMs +
            t.tensorMs +
            t.copyCleanupMs +
            (t.gpuSubmitMs ?? 0)
          : 0),
      0,
    );
    profile.otherMs = Math.max(
      0,
      profile.nonInferenceMs -
        stageOverhead -
        profile.bboxDecodeMs -
        profile.poseDecodeMs -
        profile.trackingDecodeMs -
        profile.roiUpdateMs,
    );
    const result: FrameResult = {
      inputCrop,
      detectorHashes:{pose:pose.identity.sha256,bbox:bbox.identity.sha256},
      detections,
      transform,
      cube,
      roi,
      roiSource,
      trackingLost,
      bboxMs,
      poseMs,
      inferenceMs: (bboxMs ?? 0) + (poseMs ?? 0),
      totalMs,
      profile,
    };
    cached?.save?.(result);
    send({ type: "result", result });
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  } finally {
    cropped?.close();
    if (data.type === "frame") {
      inFlight = undefined;
      data.bitmap.close();
    }
  }
};
