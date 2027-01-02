import { reviewMultiVideo } from '../../lib/video-recon/multi/client';
import type { MultiReviewRequest } from '../../lib/video-recon/multi/types';

export type Input = {
  order: number;
  start: number;
  end: number;
  scramble: string;
  seconds?: number;
  crop?: number[];
  exclusions?: number[][];
};

// This page lives only in the isolated development browser. It receives a file
// through the browser file picker, never the recording path or a reference.
export async function recognize(input: Input) {
  const file = document.querySelector('input')!.files![0];
  const request: MultiReviewRequest = {
    file,
    event: String(input.order).repeat(3) as MultiReviewRequest['event'],
    scramble: input.scramble,
    start: input.start,
    end: input.end,
    officialSeconds: input.seconds,
  };
  if (input.crop || input.exclusions?.length) {
    const media = document.createElement('video');
    const url = URL.createObjectURL(file);
    try {
      await new Promise<void>((ok, fail) => {
        media.onloadedmetadata = () => ok();
        media.onerror = () => fail(Error('No source dimensions'));
        media.preload = 'metadata';
        media.src = url;
      });
      const w = media.videoWidth,
        h = media.videoHeight;
      const region = ([x, y, width, height]: number[]) => {
        if (x + width > w || y + height > h) throw Error('Rectangle outside the recording');
        return { x: x / w, y: y / h, width: width / w, height: height / h };
      };
      if (input.crop) request.crop = region(input.crop);
      request.exclusions = input.exclusions?.map(region);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return reviewMultiVideo(
    request,
    (p) =>
      console.log(
        'review ' + JSON.stringify({ phase: p.phase, frames: p.frames, fraction: p.fraction, search: p.search }),
      ),
    new AbortController().signal,
  );
}
