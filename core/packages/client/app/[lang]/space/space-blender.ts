import { loadRoomAsset, type SpaceAssetProgress } from '@app-foundation/space-viewer/room';
export type { SpaceAssetProgress };

// Local authoring uses Blender. A release must provision the separate asset
// bundle before explicitly enabling it; ordinary CI has no heavy binaries.
export const SPACE_ASSET_SOURCE: 'blender' | 'bootstrap' = process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_SPACE_BLENDER !== '1' ? 'bootstrap' : 'blender';

export async function loadSpaceBlender(asset: string, onProgress?: (progress: SpaceAssetProgress) => void,
  signal?: AbortSignal) {
  if (!/^(shanghai|(minimal|modern|cyberpunk|vintage|italian|penthouse|japanese|company)-(original|island|shanghai))$/.test(asset)) throw new Error('Unknown Blender asset');
  const base = `/assets/space/blender-v1/${asset}`;
  return loadRoomAsset(base, onProgress, signal, asset === 'shanghai');
}
