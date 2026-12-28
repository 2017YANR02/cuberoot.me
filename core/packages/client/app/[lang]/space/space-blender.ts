import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Local authoring uses Blender. A release must provision the separate asset
// bundle before explicitly enabling it; ordinary CI has no heavy binaries.
export const SPACE_ASSET_SOURCE: 'blender' | 'bootstrap' = process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_SPACE_BLENDER !== '1' ? 'bootstrap' : 'blender';

export type SpaceAssetProgress = { phase: 'download' | 'prepare'; loaded: number; total: number };

// The small sidecar changes on every Blender export; binary and texture URLs can
// then be cached without serving an older mesh after the artist saves an edit.
export async function loadSpaceBlender(asset: string, onProgress?: (progress: SpaceAssetProgress) => void,
  signal?: AbortSignal) {
  if (!/^(shanghai|(minimal|modern|cyberpunk|vintage|italian|penthouse|japanese|company)-(original|island|shanghai))$/.test(asset)) throw new Error('Unknown Blender asset');
  const base = `/assets/space/blender-v1/${asset}`;
  const response = await fetch(`${base}.json`, { cache: 'no-store', signal });
  if (!response.ok) throw new Error(`Blender asset manifest HTTP ${response.status}: ${asset}`);
  const manifest = await response.json();
  if (manifest.asset !== asset || manifest.schemaVersion !== 2 || !/^[a-f0-9]{64}$/.test(manifest.sha256)
    || !Number.isSafeInteger(manifest.bytes) || manifest.bytes <= 0 || manifest.bytes > 0xffffffff)
    throw new Error(`Invalid Blender manifest: ${asset}`);
  let loaded = 0, lastPercent = -1;
  const report = (bytes: number) => {
    if (!Number.isFinite(bytes)) return;
    loaded = Math.min(manifest.bytes, Math.max(loaded, bytes));
    const percent = Math.floor(loaded / manifest.bytes * 100);
    if (percent === lastPercent) return;
    lastPercent = percent;
    onProgress?.({ phase: loaded === manifest.bytes ? 'prepare' : 'download', loaded, total: manifest.bytes });
  };
  report(0);
  // Streamed bytes are decoded; the manifest also works when Content-Length is
  // absent or describes compressed transfer bytes. Limit React updates to 1%.
  const url = `${base}.glb?v=${manifest.sha256}`;
  const loader = new GLTFLoader();
  if (asset === 'shanghai') {
    // The uncut authoring model exceeds 2 GiB. FileLoader collects a new
    // Response(stream).arrayBuffer(), which can fail after a successful GET.
    // Copy each decoded chunk straight into its final position instead.
    const body = await fetch(url, { signal });
    if (!body.ok || !body.body) throw new Error('Shanghai GLB HTTP ' + body.status);
    const bytes = new Uint8Array(manifest.bytes);
    const reader = body.body.getReader();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (loaded + value.length > bytes.length) {
        await reader.cancel();
        throw new Error('Shanghai GLB exceeds its manifest size');
      }
      bytes.set(value, loaded);
      report(loaded + value.length);
    }
    signal?.throwIfAborted();
    if (loaded !== bytes.length) throw new Error('Incomplete Shanghai GLB');
    return loader.parseAsync(bytes.buffer, base.slice(0, base.lastIndexOf('/') + 1));
  }
  const model = await loader.loadAsync(url, event => report(event.loaded));
  report(manifest.bytes); // Cache/non-streaming loads may not emit progress.
  return model;
}
