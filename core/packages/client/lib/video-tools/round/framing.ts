import { orientedDimensions, type VideoRotation } from '../orientation';
import type { Clip } from './project';

export type Framing = Pick<Clip, 'rotation' | 'flipH' | 'flipV' | 'zoom' | 'x' | 'y'> & { table: boolean };

export function framing(clip: Clip): Framing {
  const { rotation, flipH, flipV, zoom, x, y } = clip;
  return { rotation, flipH, flipV, zoom, x, y, table: !!clip.replay?.simulation };
}

export function framingKey(clip: Clip) {
  const { rotation, flipH, flipV, zoom, x, y, table } = framing(clip);
  return [rotation, +!!flipH, +!!flipV, zoom, x, y, +table].join('/');
}

// The film shows a centered foreground plus blurred margins when the source
// is too narrow to fill the slot. Ignore those duplicated pixels in the scan.
export function filmScale(width: number, height: number, slot: number, zoom: number) {
  const fill = Math.max(1080 / width, slot / height);
  return { fill, scale: Math.min(fill, 1.62 * Math.min(1080 / width, slot / height)) * zoom };
}

export function scanView(view: Framing, w: number, h: number, metadata: VideoRotation, barZoom = 1) {
  const { width, height } = orientedDimensions(w, h, view.rotation);
  const slot = view.table ? 608 : 926;
  const { scale } = filmScale(width, height, slot, view.zoom * barZoom);
  const cw = Math.max(1, Math.round(Math.min(width, 1080 / scale)));
  const ch = Math.max(1, Math.round(Math.min(height, slot / scale)));
  // CanvasSink crops after rotation. Reflect the crop center into the
  // unflipped frame: aggregate chroma motion is invariant to mirroring.
  const sideways = view.rotation % 180 !== 0;
  const x = (sideways ? view.flipV : view.flipH) ? 1 - view.x : view.x;
  const y = (sideways ? view.flipH : view.flipV) ? 1 - view.y : view.y;
  const resize = Math.min(1, 128 / Math.max(cw, ch));
  return {
    rotation: (metadata + view.rotation) % 360 as VideoRotation,
    crop: { left: Math.round((width - cw) * x), top: Math.round((height - ch) * y), width: cw, height: ch },
    width: Math.max(1, Math.round(cw * resize)), height: Math.max(1, Math.round(ch * resize)),
  };
}
