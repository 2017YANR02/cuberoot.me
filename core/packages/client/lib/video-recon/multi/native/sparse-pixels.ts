import type { VideoSample } from 'mediabunny';
import type { PixelCrop } from '../../engine/source-crop';
import { VIDEO_RECON_ASSETS } from '../../engine/worker-assets';

interface CameraKernel {
  memory: WebAssembly.Memory;
  __heap_base: WebAssembly.Global;
  render(input: number, output: number, width: number, height: number, nv12: number,
    bt709: number, dx: number, dy: number, side: number): void;
}

async function load() {
  const response = await fetch(VIDEO_RECON_ASSETS + 'nxn/sparse-pixels.wasm');
  if (!response.ok) throw Error('Missing camera pixel module');
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
  return instance.exports as unknown as CameraKernel;
}

/** The CLI reads detector and follow images with VideoCapture. Leave
 * unsupported colour spaces and display transforms to the canvas path. */
export function fourPixels() {
  let module: CameraKernel | undefined;
  let unavailable = false;
  return async (sample: VideoSample, view: PixelCrop, w: number, h: number, moving: boolean) => {
    const { format, colorSpace, visibleRect, displayWidth, displayHeight } = sample;
    const matrix = colorSpace.matrix;
    const nv12 = format === 'NV12';
    if (unavailable || (!nv12 && format !== 'I420') || colorSpace.fullRange !== false ||
        (matrix !== 'bt709' && matrix !== 'bt470bg' && matrix !== 'smpte170m') ||
        sample.rotation || sample.flip || visibleRect.left || visibleRect.top ||
        displayWidth !== visibleRect.width || displayHeight !== visibleRect.height) return;
    // Include a full chroma pair at either odd edge. Remove the margin in
    // RGB coordinates, before resizing the original square.
    const dx = view.x & 1, dy = view.y & 1;
    const x = view.x - dx, y = view.y - dy;
    const width = (view.width + dx + 1) & ~1, height = (view.height + dy + 1) & ~1;
    if (width < 2 || height < 2 || width > 8192 || height > 8192 ||
        x < 0 || y < 0 || x + width > displayWidth || y + height > displayHeight) return;
    if (moving ? w !== 256 || h !== 256 || view.width !== view.height
      : w !== view.width || h !== view.height) return;
    const area = width * height, n = area * 3 / 2;
    const options = { rect: { x, y, width, height } };
    try {
      if (sample.allocationSize(options) !== n) return;
      module ??= await load();
      const { memory, __heap_base } = module;
      const src = Number(__heap_base.value), dst = src + n, length = 4 * (moving ? w * h : area);
      const extra = dst + length - memory.buffer.byteLength;
      if (extra > 0) memory.grow(Math.ceil(extra / 65536));
      const layout = await sample.copyTo(new Uint8Array(memory.buffer, src, n), options);
      if (layout.length !== (nv12 ? 2 : 3) || layout[0].offset !== 0 || layout[0].stride !== width ||
          layout[1].offset !== area || layout[1].stride !== (nv12 ? width : width / 2) ||
          (!nv12 && (layout[2].offset !== area * 5 / 4 || layout[2].stride !== width / 2))) return;
      module.render(src, dst, width, height, +nv12, +(matrix === 'bt709'), dx, dy, moving ? view.width : 0);
      const rgba = new Uint8ClampedArray(memory.buffer, dst, length);
      if (moving || (width === w && height === h)) return rgba.slice();
      // The unscaled detector pass converts the whole aligned YUV rectangle.
      // Discard only its extra RGB border, keeping the exact requested origin.
      const selected = new Uint8ClampedArray(w * h * 4);
      for (let row = 0; row < h; row++) {
        const offset = ((row + dy) * width + dx) * 4;
        selected.set(rgba.subarray(offset, offset + w * 4), row * w * 4);
      }
      return selected;
    } catch {
      unavailable = true;
      return;
    }
  };
}
