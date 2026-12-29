// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { movieLayout, movieTrack } from '@/lib/video-tools/movie-layout';
import { captionCubeRect, initialCaptionStyle, paintCaption, prepareCaptions } from '@/lib/video-tools/recon-captions';
import { paintMovieLabels } from '@/lib/video-tools/movie-labels';
import { oneHanded } from './fixtures/movie-observation';

it('avoids the observed cube after mirroring, rotating and cropping a one-handed recording', () => {
  const ctx = {
    measureText: (s: string) => ({ width: s.length * 15 }),
    save() {}, restore() {}, scale() {}, strokeText() {}, fillText() {},
  } as unknown as CanvasRenderingContext2D;
  const canvas: { getContext(id: '2d'): CanvasRenderingContext2D | null } = HTMLCanvasElement.prototype;
  const context = vi.spyOn(canvas, 'getContext').mockImplementation(id => id === '2d' ? ctx : null);
  const track = movieTrack(oneHanded.frames);
  const cues = prepareCaptions(oneHanded.cues);
  try {
    // Crop 100px off each side. The observed 200px square moves to these corners.
    for (const [rotation, flipH, flipV, left, top] of [
      [90, false, false, 400, 0], [270, false, false, 0, 600], [180, false, false, 600, 400],
      [0, true, false, 600, 0], [0, false, true, 0, 400], [90, false, true, 0, 0],
    ] as const) {
      const width = rotation % 180 ? 600 : 800, height = rotation % 180 ? 800 : 600;
      const center = { x: (left + 100) / width, y: (top + 100) / height };
      const { style, labels } = movieLayout(track, { width: width + 200, height: height + 200 },
        { x: 100, y: 100, width, height }, .6, 1.5, { ...initialCaptionStyle, ...center },
        { startMs: 600, elapsedMs: 900, timer: { ...center, size: 6, text: '' },
          title: { x: 0, y: 0, size: 6, text: '' }, watermark: false },
        cues, true, false, { rotation, flipH, flipV });
      const caption = paintCaption(ctx, cues, .8, width, height, style)!;
      const cube = captionCubeRect(width, height, style.cubePosition);
      const [timer] = paintMovieLabels(ctx, labels, .8, width, height);
      for (const [x, y, w, h] of [
        [caption.x, caption.y, caption.width, caption.height],
        [cube.left + cube.edge / 2, cube.top + cube.edge / 2, cube.edge, cube.edge],
        [timer.x * width, timer.y * height, timer.width * width, timer.height * height],
      ]) {
        expect(Math.abs(x - left - 100) >= 100 + w / 2 || Math.abs(y - top - 100) >= 100 + h / 2).toBe(true);
      }
    }
  } finally {
    context.mockRestore();
  }
});
