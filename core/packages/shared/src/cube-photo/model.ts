import type { PhotoPixels } from './detect.ts';
import {
  decode, decodeCube, letterbox, rgbaToChw, RoiTracker, roiTransform,
  type Box, type ModelManifest, type ModelVariant, type Transform,
} from './model-math.ts';
import { clearPixelScratch, paddedPixels, posePixels, resizeLinear } from './model-pixels.ts';

export * from './model-math.ts';
export { areaAxis, linearAxis, paddedPixels, posePixels, resizeArea, resizeLinear, roundEven } from './model-pixels.ts';
export type { PhotoPixels } from './detect.ts';

export interface FrameDetection {
  box: Box | null;
  stickers: { x: number; y: number; color: string; score: number }[];
  landmarks: number;
}

/** The host owns the sessions and must return data valid after tensor disposal. */
export type RunModel = (
  model: ModelVariant, chw: Float32Array, dims: [number, number, number, number],
) => Promise<{ data: Float32Array; dims: readonly number[] }>;

export function defaultPoseModel(manifest: ModelManifest): ModelVariant {
  const variant = manifest.variants.find(v => v.size === manifest.defaultSize);
  if (!variant) throw new Error('Missing default video pose model');
  return variant;
}

function poseInput(image: PhotoPixels, t: Transform, viewSize: number) {
  const pixels = new Uint8ClampedArray(t.cropWidth * t.cropHeight * 4);
  for (let row = 0; row < t.cropHeight; row++) {
    const offset = ((row + t.cropY) * image.width + t.cropX) * 4;
    pixels.set(image.data.subarray(offset, offset + t.cropWidth * 4), row * t.cropWidth * 4);
  }
  try {
    return rgbaToChw(posePixels(pixels, t.cropWidth, t.cropHeight, viewSize, t.size));
  } finally {
    clearPixelScratch();
  }
}

/** Reacquire the cube on each image. Only the model settings persist between calls. */
export function createFrameDetector(manifest: ModelManifest, run: RunModel) {
  const { bbox } = manifest;
  const pose = defaultPoseModel(manifest);
  const settings = {
    thresholds: manifest.classThresholds, presenceThreshold: manifest.presenceThreshold,
    bboxThreshold: bbox.threshold, roiPadding: manifest.tracking.roiPadding,
  };

  async function acquire({ width, height, data }: PhotoPixels) {
    const t = letterbox(width, height, bbox.size, false, bbox.rect ? bbox.stride : 0);
    const scaled = resizeLinear(data, width, height, t.resizedWidth, t.resizedHeight);
    const padded = paddedPixels(scaled, t.resizedWidth, t.resizedHeight, t.inputWidth, t.inputHeight, t.padX, t.padY);
    const result = await run(bbox, rgbaToChw(padded), [1, 3, t.inputHeight, t.inputWidth]);
    return decodeCube(result.data, result.dims, t, settings.bboxThreshold);
  }

  async function probe(image: PhotoPixels): Promise<FrameDetection> {
    const { width, height, data } = image;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1
      || data.length !== width * height * 4) throw new Error('Expected an RGBA image');
    const cube = await acquire(image);
    if (!cube) return { box: null, stickers: [], landmarks: 0 };

    const roi = new RoiTracker().initialize(cube, width, height, settings.roiPadding);
    const region = roiTransform(width, height, pose.size, roi);
    const input = poseInput(image, region, manifest.viewSize);
    const result = await run(pose, input, [1, 3, region.inputHeight, region.inputWidth]);
    const points = decode(result.data, result.dims, region, manifest, settings);
    const stickers = points.filter(p => p.classId >= 3).map(({ classId, x, y, score }) =>
      ({ x, y, color: manifest.classes[classId], score }));
    return { box: cube.box, stickers, landmarks: points.length - stickers.length };
  }

  return { probe };
}
