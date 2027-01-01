import type { VideoSample } from 'mediabunny';
import type { PixelCrop } from '../../engine/source-crop';
import { VIDEO_RECON_ASSETS } from '../../engine/worker-assets';

interface ScaleModule {
  HEAPU8: Uint8Array<ArrayBuffer>;
  _reserve_source(bytes: number): number;
  _to_rgba(planar: number, matrix: number, full: number, width: number, height: number,
    targetWidth: number, targetHeight: number, fast: number, dx: number, dy: number): number;
  _drop_scaler(): void;
}

/** Keep UV pairs intact and include neighbouring pixels for chroma filtering.
 * An odd source extent changes the phase of the filter along the whole axis.
 * In that case keep that axis at its original length, even for a small box. */
function sourceAxis(origin: number, extent: number, offset: number, length: number, survey: boolean) {
  const start = origin + offset;
  const end = origin + extent;
  const whole = survey || (end & 1);
  const from = whole ? origin & ~1 : Math.max(origin & ~1, (start & ~1) - 4);
  const to = whole ? end : Math.min(end, ((start + length + 1) & ~1) + 4);
  return [from, to - from, start - from] as const;
}

/** Each sequential decode pass owns its FFmpeg context and scratch memory.
 * Leave unsupported color spaces and display transforms to the canvas path. */
export function createScaler(crop?: PixelCrop, videoToolbox = false) {
  let module: ScaleModule | undefined;
  let failed = false;

  async function scale(sample: VideoSample, view: PixelCrop, w: number, h: number, survey: boolean) {
    const { visibleRect, displayWidth, displayHeight, colorSpace, format } = sample;
    // Preserve the source matrix when passing YUV to the native scaler.
    // Both BT.601 variants are common in competition camera recordings.
    const matrix = colorSpace.matrix === 'bt709' ? 1 : colorSpace.matrix === 'bt470bg' ? 5 :
      colorSpace.matrix === 'smpte170m' ? 6 : undefined;
    if (failed || (format !== 'NV12' && format !== 'I420') || matrix === undefined ||
        sample.rotation || sample.flip || visibleRect.left || visibleRect.top ||
        displayWidth !== visibleRect.width || displayHeight !== visibleRect.height) return;
    const region = crop ?? { x: 0, y: 0, width: displayWidth, height: displayHeight };
    if (survey ? view.x || view.y || view.width !== region.width || view.height !== region.height
      : w !== view.width || h !== view.height) return;
    const [x, width, dx] = sourceAxis(region.x, region.width, view.x, view.width, survey);
    const [y, height, dy] = sourceAxis(region.y, region.height, view.y, view.height, survey);
    const dw = survey ? w : width, dh = survey ? h : height;
    const opts = { rect: { x, y, width, height } };
    try {
      if (!module) {
        const path = VIDEO_RECON_ASSETS + 'nxn/scale.mjs';
        const create: () => Promise<ScaleModule> = (await import(path)).default;
        module = await create();
      }
      const n = sample.allocationSize(opts);
      const src = module._reserve_source(n);
      if (!src) throw Error('Cannot allocate video sample');
      // MediaBunny forwards copyTo to the underlying VideoFrame. Omitting
      // format avoids the browser's RGB conversion and its rounding rules.
      await sample.copyTo(module.HEAPU8.subarray(src, src + n), opts);
      const planar = format === 'NV12' ? 0 : videoToolbox ? 2 : 1;
      const dst = module._to_rgba(planar, matrix, +!!colorSpace.fullRange,
        width, height, dw, dh, +survey, survey ? dx : 0, survey ? dy : 0);
      if (!dst) throw Error('Cannot convert video sample');
      const data = new Uint8ClampedArray(w * h * 4);
      const start = survey ? dst : dst + 4 * (dy * dw + dx);
      const bytes = module.HEAPU8;
      if (dw === w) data.set(bytes.subarray(start, start + data.length));
      else for (let row = 0; row < h; row++) {
        const p = start + 4 * row * dw;
        data.set(bytes.subarray(p, p + 4 * w), 4 * row * w);
      }
      return data;
    } catch {
      failed = true;
    }
  }

  return { scale, close() { module?._drop_scaler(); module = undefined; } };
}
