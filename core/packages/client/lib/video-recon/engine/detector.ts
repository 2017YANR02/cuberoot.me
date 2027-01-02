import type {
  Box, CubeBox, Detection, ModelManifest, Settings, Transform,
} from "@cuberoot/shared/cube-photo/model";
import type { FittedPose } from "./pose-types";

export {
  decode, decodeCube, letterbox, rgbaToChw, roiTransform, RoiTracker, squareRoi,
  type Box, type CubeBox, type Detection, type ModelManifest, type ModelVariant,
  type Settings, type TrackingState, type Transform,
} from "@cuberoot/shared/cube-photo/model";

export interface StageTimings {
  preprocessing?: "cpu" | "gpu";
  gpuSubmitMs?: number;
  graphCapture?: boolean;
  pixelReadMs: number;
  resizeMs: number;
  tensorMs: number;
  executionProvider?: "wasm" | "webgpu" | "coreml";
  inferenceMs: number;
  copyCleanupMs: number;
}
export interface FrameProfile {
  bbox: StageTimings | null;
  pose: StageTimings | null;
  bboxDecodeMs: number;
  poseDecodeMs: number;
  trackingDecodeMs: number;
  roiUpdateMs: number;
  nonInferenceMs: number;
  otherMs: number;
}
export interface FrameResult {
  inputCrop?: import('./source-crop').InputCrop;
  detectorHashes?:{pose:string;bbox:string};
  fittedPose?: FittedPose;
  fittingError?: string;
  pipeline?: {
    acquireMs?: number;
    pacingMs?: number;
    detectorStartedAtMs: number;
    detectorCompletedAtMs: number;
    fitStartedAtMs?: number;
    fitCompletedAtMs?: number;
    presentedAtMs: number;
    presentationMs: number;
    camera?:{captureFps:number;queuedFrames:number;bufferedFits:number;sourceAgeMs:number;skippedFrames:number;browserSkippedFrames:number;copyMs?:number;deliveryMs?:number};
  };
  detections: Detection[];
  transform: Transform;
  inferenceMs: number;
  bboxMs: number | null;
  poseMs: number | null;
  cube: CubeBox | null;
  roi: Box | null;
  roiSource: "detector" | "tracker" | "none";
  trackingLost: boolean;
  totalMs: number;
  profile: FrameProfile;
}
export type InferenceBackend = "webgpu" | "wasm";
/** The grid reader already letterboxes in source coordinates. It uses the
 * same bounding-box model without allocating the fixed 3x3 pose network. */
export type DetectorInput =
  | { type: 'init-bbox'; baseUrl: string; backend: InferenceBackend; model: Uint8Array }
  | { type: 'bbox'; values: Float32Array; shape: number[] }
  | { type: 'stickers'; values: Float32Array; shape: number[] };
export type WorkerRequest =
  | {
      type: "init";
      baseUrl: string;
      nativePose?: string;
      manifest: ModelManifest;
      size: number;
      backend: InferenceBackend;
      /** Developer benchmark override; GPU preprocessing is the WebGPU default. */
      preprocessing?: "cpu" | "gpu";
    }
  | { type: "native-pose-result"; requestId: number; output?: Float32Array }
  | {
      type: "frame";
      bitmap: ImageBitmap;
      crop?: import('./source-crop').PixelCrop;
      settings: Settings;
      resetTracking: boolean;
      recordingCache?: import('./recorded-frame-observations').RecordingCacheRequest;
      /** Preserve the existing canvas alpha conversion for still images. */
      preserveAlpha?: boolean;
    };
export type WorkerResponse =
  | { type: "native-pose"; requestId: number; rgba: Uint8ClampedArray }
  | { type: "progress"; receivedBytes: number; totalBytes: number }
  | {
      type: "ready";
      threads: number;
      isolated: boolean;
      preprocessing: "cpu" | "gpu";
      models?:{pose:{file:string;size:number;bytes:number;sha256:string};bbox:{file:string;size:number;bytes:number;sha256:string}};
    }
  | { type: "error"; message: string; retry?: Extract<WorkerRequest, { type: "frame" }> }
  | { type: "result"; result: FrameResult; reused?: boolean };

export const COLORS = [
  "#ffffff",
  "#ffe052",
  "#e68eff",
  "#ffffff",
  "#ffe052",
  "#ff9b45",
  "#ff5555",
  "#57a0ff",
  "#48d88c",
];
export const LABELS = [
  "Corner",
  "Edge landmark",
  "Face landmark",
  "White",
  "Yellow",
  "Orange",
  "Red",
  "Blue",
  "Green",
];
