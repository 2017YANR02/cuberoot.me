import type { CaptionCube } from '../caption-cube';
import { simulated } from './simulation';
import type { Clip } from './project';
import { prepareCaptions } from '../recon-captions';

export type FilmCube = CaptionCube | Awaited<ReturnType<typeof import('./scene').createFilmScene>>;

// The small overlay is for measured 3×3 captions only.
// A missing renderer or gesture time leaves the subtitle track intact.
export async function filmCube(clip: Clip, signal: AbortSignal, tableKey: string, landscape: boolean): Promise<FilmCube | undefined> {
  if (simulated(clip)) {
    const { createFilmScene } = await import('./scene');
    signal.throwIfAborted();
    return createFilmScene(clip, signal, tableKey, { landscape });
  }
  if (!clip.replay || clip.replay.manual || !clip.captions?.length) return;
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
