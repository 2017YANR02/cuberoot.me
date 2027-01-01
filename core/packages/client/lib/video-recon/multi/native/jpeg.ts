import { VIDEO_RECON_ASSETS } from '../../engine/worker-assets';

interface JpegModule {
  HEAPU8: Uint8Array<ArrayBuffer>;
  _reserve_input(size: number): number;
  _encode_bgr(width: number, height: number): number;
  _decode_bgr(size: number, reduced: number): number;
  _result_size(): number;
  _release_buffers(): void;
}

/** One scratch buffer per survey. A copy of each result survives the next call. */
export async function createJpeg() {
  const path = VIDEO_RECON_ASSETS + 'nxn/jpeg.mjs';
  const create: () => Promise<JpegModule> = (await import(path)).default;
  const mod = await create();

  function input(bytes: Uint8Array) {
    const ptr = mod._reserve_input(bytes.length);
    if (!ptr) throw Error('Invalid JPEG input size');
    mod.HEAPU8.set(bytes, ptr);
  }
  function result(ptr: number) {
    if (!ptr) throw Error('Invalid survey JPEG');
    return mod.HEAPU8.slice(ptr, ptr + mod._result_size());
  }
  return {
    encode(bgr: Uint8Array, width: number, height: number) {
      if (bgr.length !== width * height * 3) throw Error('Expected packed BGR pixels');
      input(bgr);
      return result(mod._encode_bgr(width, height));
    },
    decode(jpeg: Uint8Array, reduced: boolean) {
      input(jpeg);
      return result(mod._decode_bgr(jpeg.length, +reduced));
    },
    close() { mod._release_buffers(); },
  };
}
