import { createFilmScene } from '@/lib/video-tools/round/scene';
import { bounds } from '@/lib/video-tools/round/project';
import { framingKey } from '@/lib/video-tools/round/framing';
window.prepare = async (take) => {
  const { clip, tableKey } = take;
  if (!['222', '333', '444'].includes(clip.replay?.manual?.puzzle) || !clip.replay.simulation)
    throw Error('Expected one manual 2x2, 3x3 or 4x4 film');
  const sync = clip.replay.manual.sync;
  if (!clip.source?.file?.name || !tableKey) throw Error('Provide a source name and table key');
  if (sync?.alignment && sync.view !== framingKey(clip)) throw Error('Mismatched video alignment');
  const { start, stop, from, ready } = bounds(clip, true);
  if (!ready || start !== sync?.start || stop !== sync.stop) throw Error('Stale or incomplete solve timing');
  if (take.readyAt != null && (!Number.isFinite(take.readyAt) || take.readyAt > start - 0.06))
    throw Error('Hands must settle before lift');
  clip.replay.hands = true;
  const film = await createFilmScene(clip, new AbortController().signal, tableKey, { ...take, zoom: 1, checkContact: true });
  const out = document.createElement('canvas');
  out.width = 1080;
  out.height = 988;
  const ctx = out.getContext('2d');
  const exposure = out.cloneNode();
  const sum = exposure.getContext('2d');
  window.getFrame = (elapsed) => {
    const t = from + elapsed;
    const moving = (t > start - 0.046 && t < stop + 0.17) || (take.readyAt != null && t < take.readyAt),
      n = moving ? 9 : t >= stop + 0.17 && t <= stop + 0.81 ? 3 : 1;
    const shutter = t < start + 0.194 || t > stop - 0.13 ? 0.0065 : 0.0072;
    for (let i = 0; i < n; i++) {
      const ts = n === 1 ? t : t + (i / (n - 1) - 0.5) * shutter;
      film.drawTable(ctx, ts);
      sum.globalAlpha = 1 / (i + 1);
      sum.drawImage(out, 0, 0);
    }
    return exposure.toDataURL('image/jpeg', 0.974);
  };
};
