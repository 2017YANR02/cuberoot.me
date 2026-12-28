import type { Clip } from './project';
import { prepareCaptions } from '../recon-captions';

// Only verified reconstructions with real per-move timing drive an animation.
// A missing renderer or gesture time leaves the subtitle track intact.
export async function filmCube(clip: Clip, signal: AbortSignal) {
  if (!clip.replay || !clip.captions?.length) return;
  const { solution, scramble } = clip.replay;
  try {
    const { createCaptionCube } = await import('../caption-cube');
    signal.throwIfAborted();
    const model = await createCaptionCube(scramble, solution, prepareCaptions(clip.captions), 'three', signal);
    if (!signal.aborted) return model;
    model.dispose();
  } catch (error) {
    if (!signal.aborted) console.warn('Film animation unavailable', error);
  }
}
