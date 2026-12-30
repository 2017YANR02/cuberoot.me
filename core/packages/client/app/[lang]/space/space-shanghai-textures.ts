import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

type Variant = {
  webp: string;
  sha256: string;
  bytes: number;
  format: 'ktx2';
  width: number;
  height: number;
  colorSpace: 'srgb' | 'linear';
};
export type ShanghaiBasis = { version: 1; source: string; variants: Variant[] };
type Pack = { source: string; textures?: { sha256: string; format: string }[]; basis?: ShanghaiBasis };
const digest = /^[a-f0-9]{64}$/;

// The GLB keeps its ordinary WebP URI. Only match a variant paired with a
// texture in this exact city export. Neither the asset nor the worker path
// comes from a manifest URL.
function variantsFor({ basis, source, textures }: Pack, maxSize: number) {
  if (basis?.version !== 1 || basis.source !== source || !digest.test(source) ||
      !Array.isArray(textures) || !Array.isArray(basis.variants) || basis.variants.length > textures.length) return;
  const originals = new Set(textures.filter(t => t.format === 'webp').map(t => t.sha256));
  const variants = new Map<string, Variant>();
  for (const v of basis.variants) {
    if (!v || v.format !== 'ktx2' || !originals.delete(v.webp) || !digest.test(v.webp) ||
        typeof v.sha256 !== 'string' || !digest.test(v.sha256) ||
        !Number.isSafeInteger(v.bytes) || v.bytes < 80 || v.bytes > 64 * 1024 * 1024 ||
        (v.colorSpace !== 'srgb' && v.colorSpace !== 'linear')) return;
    if ([v.width, v.height].every(n => Number.isSafeInteger(n) && n > 0 && n <= maxSize && n % 4 === 0))
      variants.set(v.webp + '.webp', v);
  }
  return variants;
}

// Bind only the set to the city's signal. Keep the GLTF parser, decode
// closure and model reader out of that long-lived event listener.
function closeBitmaps(owned:Set<ImageBitmap>) {
  for (const bitmap of owned) bitmap.close();
  owned.clear();
}

async function transcode(url: string, variant: Variant, decoder: KTX2Loader, signal: AbortSignal) {
  const response = await fetch(url.slice(0, url.lastIndexOf('/') + 1) + variant.sha256 + '.ktx2', {
    mode: 'same-origin', signal,
  });
  if (!response.ok || !response.body) throw Error('Shanghai KTX2 HTTP ' + response.status);
  const reader = response.body.getReader();
  const bytes = new Uint8Array(variant.bytes);
  let offset = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (offset + value.length > bytes.length) {
      await reader.cancel();
      throw Error('Oversized Shanghai KTX2');
    }
    bytes.set(value, offset);
    offset += value.length;
  }
  if (offset !== bytes.length) throw Error('Incomplete Shanghai KTX2');
  const data = bytes.buffer;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  if (Array.from(hash, b => b.toString(16).padStart(2, '0')).join('') !== variant.sha256)
    throw Error('Shanghai KTX2 checksum mismatch');
  const header = new DataView(data);
  const levels = 1 + Math.floor(Math.log2(Math.max(variant.width, variant.height)));
  if (header.getUint32(0, false) !== 0xab4b5458 || header.getUint32(4, false) !== 0x203230bb ||
      header.getUint32(8, false) !== 0x0d0a1a0a || header.getUint32(12, true) !== 0 || header.getUint32(20, true) !== variant.width ||
      header.getUint32(24, true) !== variant.height || header.getUint32(28, true) !== 0 ||
      header.getUint32(32, true) !== 0 || header.getUint32(36, true) !== 1 || header.getUint32(40, true) !== levels)
    throw Error('Unexpected Shanghai KTX2 dimensions or mip levels');
  signal.throwIfAborted();
  return new Promise<THREE.CompressedTexture>((resolve, reject) => {
    const cancel = () => reject(signal.reason);
    signal.addEventListener('abort', cancel, { once: true });
    decoder.parse(data, texture => {
      signal.removeEventListener('abort', cancel);
      if (signal.aborted || !texture.isCompressedTexture || Number(texture.format) === THREE.RGBAFormat ||
          texture.mipmaps.length !== levels || (texture.colorSpace === THREE.SRGBColorSpace) !== (variant.colorSpace === 'srgb')) {
        texture.dispose();
        reject(Error('Unsupported Shanghai texture format'));
      } else resolve(texture);
    }, error => {
      signal.removeEventListener('abort', cancel);
      reject(error);
    });
  });
}

// One decoder pool per city parse, shared by all matching materials. Let
// GLTFLoader keep ownership of the samplers, UV transforms and texture cache.
export async function withShanghaiTextures<T>(loader: GLTFLoader, renderer: THREE.WebGLRenderer | undefined,
  signal: AbortSignal, pack: Pack, parse: () => Promise<T>): Promise<T> {
  signal.throwIfAborted();
  // Texture.dispose() releases WebGL state, not GLTFLoader's ImageBitmaps.
  // Only own uncached images from this parser, never shared loaders, HTML
  // images or KTX2 textures. A failed compact parse can retry on this signal.
  const decode=parse;
  parse=async ()=>{
    signal.throwIfAborted();
    const owned=new Set<ImageBitmap>();
    const release=closeBitmaps.bind(null,owned);
    let failed=false;
    let bound=false;
    const install:Parameters<GLTFLoader['register']>[0]=parser=>{
      const images=parser.textureLoader;
      if (!bound && images instanceof THREE.ImageBitmapLoader && images.load===THREE.ImageBitmapLoader.prototype.load) {
        bound=true;
        const load=images.load.bind(images);
        // Never overwrite a loader supplied to more than one parser.
        const local:THREE.ImageBitmapLoader=Object.create(images);
        parser.textureLoader=local;
        local.load=(url,done,progress,error)=>{
          if (THREE.Cache.enabled) return load(url,done,progress,error);
          return load(url,bitmap=>{
            if (!THREE.Cache.enabled) {
              if (failed || signal.aborted) bitmap.close();
              else owned.add(bitmap);
            }
            done?.(bitmap);
          },progress,error);
        };
      }
      return {name:'ShanghaiOwnedBitmaps'};
    };
    loader.register(install);
    signal.addEventListener('abort',release,{once:true});
    try { return await decode(); }
    catch (error) {
      failed=true;
      signal.removeEventListener('abort',release);
      release();
      throw error;
    } finally {
      loader.unregister(install);
    }
  };
  // A sealed offline player can use the original WebP files directly.
  // Its strict script policy forbids the Basis worker's dynamic JS compiler.
  if (process.env.NEXT_PUBLIC_SPACE_BASIS === '0' || !pack.basis || !renderer ||
      typeof Worker === 'undefined' || typeof WebAssembly === 'undefined' ||
      !globalThis.crypto?.subtle) return parse();
  const variants = variantsFor(pack, renderer.capabilities.maxTextureSize);
  if (!variants?.size) return parse();
  // Three r183 cannot transcode ETC1S to ASTC. ETC1 and PVRTC lack
  // sRGB formats in Three's WebGL backend. Skip the decoder chunk too.
  const extensions = renderer.extensions;
  const dxt = extensions.has('WEBGL_compressed_texture_s3tc') && extensions.has('WEBGL_compressed_texture_s3tc_srgb');
  if (!dxt && !extensions.has('WEBGL_compressed_texture_etc') && !extensions.has('EXT_texture_compression_bptc')) return parse();
  let decoder: KTX2Loader;
  try {
    const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js');
    signal.throwIfAborted();
    decoder = new KTX2Loader(new THREE.LoadingManager()).setWorkerLimit(2)
      .setTranscoderPath('/vendor/space-basis/r' + THREE.REVISION + '/').detectSupport(renderer);
    decoder.workerConfig.etc1Supported = decoder.workerConfig.pvrtcSupported = false;
    decoder.workerConfig.dxtSupported = dxt;
  } catch {
    signal.throwIfAborted();
    return parse();
  }

  const original = loader.manager;
  const manager = new THREE.LoadingManager();
  const webp = new THREE.TextureLoader(original);
  const controller = new AbortController();
  const cancel = () => {
    if (controller.signal.aborted) return;
    controller.abort();
    decoder.manager.abort();
    // Three counts active loaders in init(). Browsers without AbortSignal.any
    // can finish init() after cancellation, creating a worker URL to revoke.
    if (decoder.transcoderPending) {
      const release = () => { decoder.dispose(); };
      void decoder.transcoderPending.then(release, release);
    }
  };
  signal.addEventListener('abort', cancel, { once: true });
  // Worker startup can fail silently under a restrictive browser policy.
  // Bound that wait without timing out the GLB or its WebP fallbacks.
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const handler = new THREE.Loader<THREE.Texture>(manager);
  handler.load = (url, onLoad, progress, onError) => {
    timeout ??= setTimeout(cancel, 15000);
    const variant = variants.get(url.slice(url.lastIndexOf('/') + 1))!;
    void transcode(url, variant, decoder, controller.signal).then(onLoad, error => {
      // A rejected GLB can leave image requests in flight. Only retry an
      // individual image while its owning parse is still active.
      if (signal.aborted || loader.manager !== manager) onError?.(error);
      else webp.load(url, onLoad, progress, onError);
    });
  };
  for (const name of variants.keys()) manager.addHandler(new RegExp('^' + name.slice(0, 64) + '\\.webp$'), handler);
  loader.manager = manager;
  try {
    return await parse();
  } finally {
    loader.manager = original;
    clearTimeout(timeout);
    signal.removeEventListener('abort', cancel);
    cancel();
  }
}
