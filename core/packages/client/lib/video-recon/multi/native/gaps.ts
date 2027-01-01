import { bytes } from '../../../../scripts/video-recon-data/nxn/job.mts';
import type { Files } from '../../../../scripts/video-recon-data/nxn/shared.mts';
import type { Camera, GapReview } from './camera';

/** Adapt job-relative files to the same Python gap review used by the CLI.
 * The Pyodide instance is private to this review. Never import paths from
 * a different recording, crop or camera calibration. */
export function measuredGaps(camera: Camera, files: Files, frames: number) {
  const { py } = camera;
  const root = '/gaps/';
  let review: GapReview | undefined;
  function put(file: string) {
    py.FS.writeFile(root + file, bytes(files, file));
  }
  return {
    needsConfirmation: () => review?.needs_confirmation() ?? false,
    destroy: () => review?.destroy(),
    async consider(name: string, sample: (frames: number) => Promise<Files[] | undefined>) {
      if (!review) {
        py.FS.mkdirTree(root);
        put('shape.txt');
        put('crop.json');
        review = py.pyimport('gap_fusion').GapReview(root);
      }
      py.FS.mkdirTree(root + name);
      for (const file of ['joined.json', 'window.json', 'forward.path', 'reverse.path',
        'forward.anchors', 'reverse.anchors']) put(name + '/' + file);
      if (!review.inspect(name)) return false;
      const votes = await sample(frames);
      if (!votes) return false;
      for (const side of votes) for (const [file, data] of side) py.FS.writeFile(root + file, data);
      if (!review.offer()) return false;
      for (const file of ['window.json', 'forward.path', 'reverse.path', 'inferred.json'])
        files.set('gap/' + file, py.FS.readFile(root + 'gap/' + file));
      return true;
    },
  };
}
