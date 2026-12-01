import type { Box, FrameResult, RoiTracker, Settings, TrackingState } from './detector';

export interface RecordingCacheRequest {
  mode: 'capture' | 'review';
  takeId: string;
  timestamp: number;
  movieClock?: boolean;
}

interface Observation {
  input: string;
  pixels?: Promise<Uint8Array | undefined>;
  movieClock: boolean;
  output: TrackingState;
  result: FrameResult;
}

// With tracking the pose detector reads exactly its integer ROI. On reacquisition
// the bbox detector reads the whole bitmap. Hash every byte in the region the
// worker will actually read, without scaling or comparing approximate colours.
function pixelFingerprint() {
  let surface: OffscreenCanvas | undefined;
  return async (frame: ImageBitmap, roi: Box | null): Promise<Uint8Array | undefined> => {
    try {
      const [x, y, right, bottom] = roi ?? [0, 0, frame.width, frame.height];
      const width = right - x, height = bottom - y;
      surface ??= new OffscreenCanvas(width, height);
      if (surface.width !== width) surface.width = width;
      if (surface.height !== height) surface.height = height;
      const context = surface.getContext('2d', { willReadFrequently: true });
      if (!context) return;
      context.globalCompositeOperation = 'copy';
      context.drawImage(frame, x, y, width, height, 0, 0, width, height);
      const rgba = context.getImageData(0, 0, width, height);
      return new Uint8Array(await crypto.subtle.digest('SHA-256', rgba.data.buffer as ArrayBuffer));
    } catch {
      return;
    }
  };
}

/** Owned by the detector worker, so observations belong to a single model,
 * backend and preprocessing implementation. At most one take is retained. */
export class RecordedFrameObservations {
  private takeId?: string;
  private rows = new Map<number, Observation>();
  constructor(private fingerprint = pixelFingerprint()) {}

  async probe(request: RecordingCacheRequest, bitmap: ImageBitmap, tracker: RoiTracker, settings: Settings) {
    const { takeId, mode, timestamp } = request;
    if (takeId !== this.takeId) {
      if (mode === 'review') return;
      this.rows.clear();
      this.takeId = takeId;
    }
    // Media timestamps from the same recorded exposure can round differently
    // across the capture clock and the encoded track's time base.
    const movieClock = request.movieClock === true;
    const time = Math.round(timestamp * (movieClock ? 1000 : 1e6));
    const row = this.rows.get(time);
    if (mode === 'review' ? !row : this.rows.size >= 1800) return;
    const input = JSON.stringify([bitmap.width, bitmap.height, settings, movieClock ? null : tracker.state]);
    if (mode === 'review' && (row?.movieClock !== movieClock || row.input !== input)) return;
    // Native preview and encoded movie are two encodings of the same exposure.
    // Keep its observed points, then run fitting in the complete movie sequence.
    if (movieClock && row && mode === 'review') {
      const roi = tracker.roi, cube = row.result.cube?.box;
      if (!cube || row.result.trackingLost || !row.result.detections.length) return;
      if (roi && (cube[2] <= roi[0] || cube[0] >= roi[2] || cube[3] <= roi[1] || cube[1] >= roi[3])) return;
      tracker.restore(row.output);
      return { result: row.result };
    }
    const fingerprint = movieClock ? undefined : this.fingerprint(bitmap, tracker.roi);
    if (mode === 'capture') {
      return { save: (result: FrameResult) => {
        this.rows.set(time, { input, movieClock, pixels: fingerprint, output: tracker.state, result });
      } };
    }
    const [captured, pixels] = await Promise.all([row?.pixels, fingerprint]);
    if (row && captured && pixels && captured.length === pixels.length && captured.every((byte, i) => byte === pixels[i])) {
      tracker.restore(row.output);
      return { result: row.result };
    }
  }
}
