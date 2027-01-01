'use client';

import { Crop, Maximize, MoveHorizontal, MoveVertical, RotateCcw } from 'lucide-react';
import { Tooltip } from '../Tooltip';
type VideoRotation = 0 | 90 | 180 | 270;
import './video-tools.css';

export interface VideoImageTransform {
  rotation: VideoRotation;
  flipH: boolean;
  flipV: boolean;
}

export interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const INITIAL_VIDEO_TRANSFORM: VideoImageTransform = { rotation: 0, flipH: false, flipV: false };

export function isIdentityVideoTransform(transform?: VideoImageTransform | null): boolean {
  return !transform || (transform.rotation === 0 && !transform.flipH && !transform.flipV);
}

export function transformVideoDimensions(width: number, height: number, transform?: VideoImageTransform | null) {
  return transform && transform.rotation % 180 !== 0 ? { width: height, height: width } : { width, height };
}

/** Map a normalized point [0, 1]^2 from untransformed source space to transformed display space. */
export function transformVideoPoint(x: number, y: number, transform?: VideoImageTransform | null): [number, number] {
  if (isIdentityVideoTransform(transform)) return [x, y];
  const { rotation, flipH, flipV } = transform!;
  const fx = flipH ? 1 - x : x;
  const fy = flipV ? 1 - y : y;
  switch (rotation) {
    case 90: return [1 - fy, fx];
    case 180: return [1 - fx, 1 - fy];
    case 270: return [fy, 1 - fx];
    default: return [fx, fy];
  }
}

/** Map a normalized point [0, 1]^2 from transformed display space back to untransformed source space. */
export function untransformVideoPoint(x: number, y: number, transform?: VideoImageTransform | null): [number, number] {
  if (isIdentityVideoTransform(transform)) return [x, y];
  const { rotation, flipH, flipV } = transform!;
  let fx: number, fy: number;
  switch (rotation) {
    case 90: fx = y; fy = 1 - x; break;
    case 180: fx = 1 - x; fy = 1 - y; break;
    case 270: fx = 1 - y; fy = x; break;
    default: fx = x; fy = y; break;
  }
  return [flipH ? 1 - fx : fx, flipV ? 1 - fy : fy];
}

/** Map a normalized crop box drawn on the transformed preview back to untransformed source coordinates. */
export function mapTransformedCropToSource(
  bounds: { left: number; top: number; right: number; bottom: number },
  transform?: VideoImageTransform | null,
): NormalizedRect {
  const [x1, y1] = untransformVideoPoint(bounds.left, bounds.top, transform);
  const [x2, y2] = untransformVideoPoint(bounds.right, bounds.bottom, transform);
  const left = Math.max(0, Math.min(x1, x2));
  const right = Math.min(1, Math.max(x1, x2));
  const top = Math.max(0, Math.min(y1, y2));
  const bottom = Math.min(1, Math.max(y1, y2));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Map a normalized source crop box into transformed display coordinates. */
export function mapSourceCropToTransformed(
  crop: NormalizedRect,
  transform?: VideoImageTransform | null,
): NormalizedRect {
  const [x1, y1] = transformVideoPoint(crop.x, crop.y, transform);
  const [x2, y2] = transformVideoPoint(crop.x + crop.width, crop.y + crop.height, transform);
  const left = Math.max(0, Math.min(x1, x2));
  const right = Math.min(1, Math.max(x1, x2));
  const top = Math.max(0, Math.min(y1, y2));
  const bottom = Math.min(1, Math.max(y1, y2));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Inverse-transform wireframe polygons from transformed space back to untransformed source coordinates. */
export function untransformWireframePolygons(
  polygons: [number, number][][],
  width: number,
  height: number,
  transform?: VideoImageTransform | null,
): { polygons: [number, number][][]; width: number; height: number } {
  if (isIdentityVideoTransform(transform) || !(width > 0 && height > 0)) return { polygons, width, height };
  const source = transformVideoDimensions(width, height, transform);
  return {
    width: source.width,
    height: source.height,
    polygons: polygons.map(face => face.map(([x, y]) => {
      const [u, v] = untransformVideoPoint(x / width, y / height, transform);
      return [u * source.width, v * source.height];
    })),
  };
}

export function videoImageTransformCss({ rotation, flipH, flipV }: VideoImageTransform) {
  return [rotation && `rotate(${rotation}deg)`, flipH && 'scaleX(-1)', flipV && 'scaleY(-1)'].filter(Boolean).join(' ');
}

const NEXT_ROTATION: Record<VideoRotation, VideoRotation> = { 0: 90, 90: 180, 180: 270, 270: 0 };

export function VideoImageTools({ transform, onTransform, onCrop, onResetCrop, cropping, cropDisabled, disabled, labels, showCropLabels }: {
  labels: { flipV: string; flipH: string; rotate: string; crop: string; reset: string };
  transform: VideoImageTransform;
  onTransform?: (next: VideoImageTransform) => void;
  onCrop: () => void;
  onResetCrop?: () => void;
  cropping?: boolean;
  cropDisabled?: boolean;
  showCropLabels?: boolean;
  disabled?: boolean;
}) {
  const { rotation, flipH, flipV } = transform;
  const actions: {
    Icon: typeof Crop; label: string; activate: () => void;
    pressed?: boolean; disabled?: boolean; text?: boolean;
  }[] = [
    ...(onTransform ? [
      { Icon: MoveVertical, label: labels.flipV, pressed: flipV, activate: () => onTransform({ ...transform, flipV: !flipV }) },
      { Icon: MoveHorizontal, label: labels.flipH, pressed: flipH, activate: () => onTransform({ ...transform, flipH: !flipH }) },
      { Icon: RotateCcw, label: labels.rotate, activate: () => onTransform({ ...transform, rotation: NEXT_ROTATION[rotation] }) },
    ] : []),
    { Icon: Crop, label: labels.crop, pressed: cropping, activate: onCrop, disabled: cropDisabled, text: showCropLabels },
    ...(onResetCrop ? [{ Icon: Maximize, label: labels.reset, pressed: undefined, activate: onResetCrop, disabled: cropDisabled, text: showCropLabels }] : []),
  ];
  return <div className="video-image-tools" data-crop-labels={showCropLabels || undefined}>
    {actions.map(({ Icon, label, pressed, activate, disabled: unavailable, text }) => text ? (
      <button key={Icon.displayName ?? label} type="button" className="btn-secondary" aria-pressed={pressed}
        disabled={disabled || unavailable} onClick={activate}>
        <Icon size={16} aria-hidden />{label}
      </button>
    ) : (
      <Tooltip key={Icon.displayName ?? label} content={label}>{tip =>
        <button {...tip} type="button" className="video-image-tool" aria-label={label} aria-pressed={pressed}
          disabled={disabled || unavailable} onClick={activate}>
          <Icon size={16} aria-hidden />
        </button>
      }</Tooltip>
    ))}
  </div>;
}
