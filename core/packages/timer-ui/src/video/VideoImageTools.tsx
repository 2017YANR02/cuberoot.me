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

export const INITIAL_VIDEO_TRANSFORM: VideoImageTransform = { rotation: 0, flipH: false, flipV: false };

export function videoImageTransformCss({ rotation, flipH, flipV }: VideoImageTransform) {
  return [rotation && `rotate(${rotation}deg)`, flipH && 'scaleX(-1)', flipV && 'scaleY(-1)'].filter(Boolean).join(' ');
}

const NEXT_ROTATION: Record<VideoRotation, VideoRotation> = { 0: 90, 90: 180, 180: 270, 270: 0 };

export function VideoImageTools({ transform, onTransform, onCrop, onResetCrop, cropping, cropDisabled, disabled, labels }: {
  labels: { flipV: string; flipH: string; rotate: string; crop: string; reset: string };
  transform: VideoImageTransform;
  onTransform: (next: VideoImageTransform) => void;
  onCrop: () => void;
  onResetCrop?: () => void;
  cropping?: boolean;
  cropDisabled?: boolean;
  disabled?: boolean;
}) {
  const { rotation, flipH, flipV } = transform;
  const actions = [
    { Icon: MoveVertical, label: labels.flipV, pressed: flipV, activate: () => onTransform({ ...transform, flipV: !flipV }) },
    { Icon: MoveHorizontal, label: labels.flipH, pressed: flipH, activate: () => onTransform({ ...transform, flipH: !flipH }) },
    { Icon: RotateCcw, label: labels.rotate, activate: () => onTransform({ ...transform, rotation: NEXT_ROTATION[rotation] }) },
    { Icon: Crop, label: labels.crop, pressed: cropping, activate: onCrop, disabled: cropDisabled },
    ...(onResetCrop ? [{ Icon: Maximize, label: labels.reset, pressed: undefined, activate: onResetCrop, disabled: cropDisabled }] : []),
  ];
  return <div className="video-image-tools">
    {actions.map(({ Icon, label, pressed, activate, disabled: unavailable }) => (
      <Tooltip key={Icon.displayName ?? label} content={label}>{tip =>
        <button {...tip} type="button" className="video-image-tool" aria-label={label} aria-pressed={pressed}
          disabled={disabled || unavailable} onClick={activate}>
          <Icon size={16} aria-hidden />
        </button>
      }</Tooltip>
    ))}
  </div>;
}
