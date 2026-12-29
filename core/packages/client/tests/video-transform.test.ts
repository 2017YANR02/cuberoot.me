// @vitest-environment jsdom
import { isVideoReviewSnapshot, videoReviewForVersion } from "@cuberoot/shared/timer/video-share";
import { drawSharedWireframe } from "@cuberoot/timer-ui/video/wireframe";
import { act, createElement, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import {
  mapSourceCropToTransformed,
  mapTransformedCropToSource,
  transformVideoDimensions,
  transformVideoPoint,
  untransformVideoPoint,
  untransformWireframePolygons,
  type VideoImageTransform,
} from '@cuberoot/timer-ui/video/image-tools';
import { TimerMoviePlayer } from '@cuberoot/timer-ui/video/movie-player';
import { ReconNotationToolbar } from '@cuberoot/timer-ui/recon/notation-toolbar';
import { FramePresenter } from '@/lib/video-recon/engine/frame-presenter';

const ALL_TRANSFORMS: VideoImageTransform[] = ([0, 90, 180, 270] as const).flatMap(rotation =>
  [false, true].flatMap(flipH =>
    [false, true].map(flipV => ({ rotation, flipH, flipV })),
  ),
);

it('round-trips points, crops, and wireframe polygons across all 8 dihedral video transforms', () => {
  const sampleCrop = { x: 0.15, y: 0.2, width: 0.35, height: 0.45 };
  for (const transform of ALL_TRANSFORMS) {
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.23, 0.71]] as const) {
      const [tu, tv] = transformVideoPoint(u, v, transform);
      const [ru, rv] = untransformVideoPoint(tu, tv, transform);
      expect(ru).toBeCloseTo(u, 6);
      expect(rv).toBeCloseTo(v, 6);
    }
    const transformed = mapSourceCropToTransformed(sampleCrop, transform);
    const restored = mapTransformedCropToSource({
      left: transformed.x,
      top: transformed.y,
      right: transformed.x + transformed.width,
      bottom: transformed.y + transformed.height,
    }, transform);
    expect(restored.x).toBeCloseTo(sampleCrop.x, 6);
    expect(restored.y).toBeCloseTo(sampleCrop.y, 6);
    expect(restored.width).toBeCloseTo(sampleCrop.width, 6);
    expect(restored.height).toBeCloseTo(sampleCrop.height, 6);

    const dims = transformVideoDimensions(400, 200, transform);
    const [tx, ty] = transformVideoPoint(0.25, 0.75, transform);
    const mapped = untransformWireframePolygons([[[tx * dims.width, ty * dims.height]]], dims.width, dims.height, transform);
    expect(mapped.width).toBe(400);
    expect(mapped.height).toBe(200);
    expect(mapped.polygons[0][0][0]).toBeCloseTo(100, 4);
    expect(mapped.polygons[0][0][1]).toBeCloseTo(150, 4);
  }
});

it('maps crop box drawn on rotated + flipped preview to exact source crop', () => {
  // Rotate 90 CW + flipH: bottom half [0..1] x [0.5..1] in transformed view corresponds to left half [0..0.5] x [0..1] in source.
  const crop = mapTransformedCropToSource(
    { left: 0, top: 0.5, right: 1, bottom: 1 },
    { rotation: 90, flipH: true, flipV: false },
  );
  expect(crop.x).toBeCloseTo(0, 6);
  expect(crop.y).toBeCloseTo(0, 6);
  expect(crop.width).toBeCloseTo(0.5, 6);
  expect(crop.height).toBeCloseTo(1, 6);
});

it('applies rotation and flip matrix in FramePresenter.captureFrame with swapped output dimensions', () => {
  const ops: unknown[][] = [];
  class FakeOffscreenCanvas {
    width: number;
    height: number;
    constructor(width: number, height: number) {
      this.width = width;
      this.height = height;
    }
    getContext() {
      return {
        clearRect: (...args: unknown[]) => ops.push(['clearRect', ...args]),
        save: () => ops.push(['save']),
        restore: () => ops.push(['restore']),
        translate: (...args: unknown[]) => ops.push(['translate', ...args]),
        rotate: (...args: unknown[]) => ops.push(['rotate', ...args]),
        scale: (...args: unknown[]) => ops.push(['scale', ...args]),
        drawImage: (...args: unknown[]) => ops.push(['drawImage', ...args]),
      };
    }
  }
  vi.stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);
  try {
    const presenter = new FramePresenter();
    const source = new FakeOffscreenCanvas(640, 360) as unknown as OffscreenCanvas;
    const frame = presenter.captureFrame(
      source,
      { x: 40, y: 20, width: 200, height: 100 },
      { rotation: 90, flipH: true, flipV: false },
    );
    expect(frame.width).toBe(100);
    expect(frame.height).toBe(200);
    expect(ops).toContainEqual(['translate', 50, 100]);
    expect(ops).toContainEqual(['rotate', Math.PI / 2]);
    expect(ops).toContainEqual(['scale', -1, 1]);
    expect(ops).toContainEqual(['drawImage', source, 40, 20, 200, 100, -100, -50, 200, 100]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('does not call video.play() during bufferedPreview cleanup when transitioning to completed', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const playerRef = createRef<HTMLVideoElement>();
  try {
    await act(async () => root.render(createElement(TimerMoviePlayer, {
      playerRef,
      url: 'blob:test',
      label: 'Review video',
      start: 0,
      end: 5,
      fittedThrough: 0.5,
      autoPlay: true,
      completed: false,
      onPosition() {},
    })));
    expect(play).not.toHaveBeenCalled();

    // Transition to completed (matching processing -> result): must pause without a spurious play()
    await act(async () => root.render(createElement(TimerMoviePlayer, {
      playerRef,
      url: 'blob:test',
      label: 'Review video',
      start: 0,
      end: 5,
      fittedThrough: undefined,
      autoPlay: false,
      completed: true,
      onPosition() {},
    })));
    expect(play).not.toHaveBeenCalled();
    expect(pause).toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    container.remove();
    play.mockRestore();
    pause.mockRestore();
    load.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('falls back to execCommand copy in ReconNotationToolbar when custom and Clipboard API writes fail', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('navigator', {
    clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
  });
  const execCommand = vi.fn(() => true);
  Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true });
  const copyText = vi.fn().mockRejectedValue(new Error('bridge unavailable'));
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(createElement(ReconNotationToolbar, {
      view: 'recon',
      onChange() {},
      canSolve: false,
      formattedText: "R U R' U'",
      sourceText: "R U R' U'",
      copyKey: 'k1',
      copyText,
      tr: ({ en }) => en,
    })));
    const copyBtn = container.querySelector<HTMLButtonElement>('button[title="Copy reconstruction"]')!;
    await act(async () => { copyBtn.click(); await Promise.resolve(); await Promise.resolve(); });
    expect(copyText).toHaveBeenCalledWith("R U R' U'");
    expect(execCommand).toHaveBeenCalledWith('copy');
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});

it('shares original wireframes in corrected display coordinates and keeps strict legacy readers compatible', () => {
  const original = { start: 0, end: 1, openingMs: 0, scramble: 'R', text: "R'", captionHeader: '',
    timeline: [{ offset: 2, timestampMs: 500 }], rawScramble: 'R', rawMoves: [{ m: "R'", ts: 500 }],
    wireframes: [{ timestamp: .5, polygons: [[[2000, 3000] as [number, number]]] }] };
  expect(isVideoReviewSnapshot(JSON.parse(JSON.stringify(original)))).toBe(true);
  for (const transform of ALL_TRANSFORMS) {
    const snapshot = { ...original, transform };
    const decoded = JSON.parse(JSON.stringify(videoReviewForVersion(snapshot, '2')));
    expect(isVideoReviewSnapshot(decoded)).toBe(true);
    expect(decoded).toEqual(snapshot);
    expect(videoReviewForVersion(decoded)).toEqual(original);
    const moveTo = vi.fn();
    const ctx = { canvas: { width: 300, height: 500 }, moveTo, save() {}, restore() {}, beginPath() {}, closePath() {}, stroke() {} };
    drawSharedWireframe(ctx as unknown as CanvasRenderingContext2D, decoded.wireframes, .5, decoded.transform);
    const [x, y] = transformVideoPoint(.2, .3, transform);
    expect(moveTo).toHaveBeenCalledWith(expect.closeTo(x * 300), expect.closeTo(y * 500));
    expect(decoded.wireframes).toEqual(original.wireframes);
  }
  const identity = ALL_TRANSFORMS[0];
  for (const transform of [null, [], { rotation: 90 }, { ...identity, rotation: 45 }, { ...identity, flipV: 'false' },
    { ...identity, flipH: 1 }, { ...identity, unknown: true }]) {
    expect(isVideoReviewSnapshot({ ...original, transform })).toBe(false);
  }
});
