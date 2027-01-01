import { isIdentityVideoTransform, type VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import {cropPixels, type PixelCrop, type SourceCrop} from './source-crop';

export type OpeningFrame = HTMLVideoElement | HTMLCanvasElement;
export type FrameSource = HTMLImageElement | ImageBitmap | OffscreenCanvas | OpeningFrame;

export function frameDimensions(source: FrameSource) {
  if ('videoWidth' in source) return { width: source.videoWidth, height: source.videoHeight };
  if ('naturalWidth' in source) return { width: source.naturalWidth, height: source.naturalHeight };
  return source;
}

export type OverlayPainter = (
  context: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  width: number,
  height: number,
) => void;

/** Keeps the visible canvas on a completed frame until its successor is ready. */
export class FramePresenter {
  private pending?: OffscreenCanvas;
  private displayed?: OffscreenCanvas;
  private overlayOnly = false;
  private composite?: OffscreenCanvas;
  private reusable: OffscreenCanvas[] = [];
  previewCrop?: SourceCrop;
  displayCropOverride?: SourceCrop | null;

  get framing() {
    return this.displayCropOverride === undefined ? this.previewCrop : this.displayCropOverride ?? undefined;
  }

  get snapshot() {
    return this.displayed;
  }

  capture(source: HTMLImageElement | ImageBitmap | OffscreenCanvas) {
    if (this.pending) this.releaseFrame(this.pending);
    this.pending = this.captureFrame(source);
  }

  private takeFrame(width: number, height: number) {
    const frame = this.reusable.pop() ?? new OffscreenCanvas(width, height);
    if (frame.width !== width) frame.width = width;
    if (frame.height !== height) frame.height = height;
    return frame;
  }

  /** Worker samples already include the selection, rotation and flips. */
  presentPixels(target: HTMLCanvasElement, pixels: ImageData) {
    const frame = this.takeFrame(pixels.width, pixels.height);
    frame.getContext('2d')!.putImageData(pixels, 0, 0);
    this.presentFrame(target, frame);
  }

  /** Detached raw frame: its pixels cannot be overwritten by later admissions. */
  captureFrame(source: FrameSource, crop?: PixelCrop, transform?: VideoImageTransform) {
    const { width: sw, height: sh } = crop ?? frameDimensions(source);
    const transformed = !isIdentityVideoTransform(transform);
    const rotation = transform?.rotation ?? 0;
    const quarter = rotation % 180 !== 0;
    const width = quarter ? sh : sw;
    const height = quarter ? sw : sh;
    const frame = this.takeFrame(width, height);
    const context = frame.getContext("2d")!;
    context.clearRect(0, 0, width, height);
    if (!transformed) {
      if (crop) context.drawImage(source, crop.x, crop.y, sw, sh, 0, 0, sw, sh);
      else context.drawImage(source, 0, 0);
      return frame;
    }
    context.save();
    context.translate(width / 2, height / 2);
    if (rotation) context.rotate(rotation * Math.PI / 180);
    if (transform?.flipH || transform?.flipV) context.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
    if (crop) context.drawImage(source, crop.x, crop.y, sw, sh, -sw / 2, -sh / 2, sw, sh);
    else context.drawImage(source, -sw / 2, -sh / 2, sw, sh);
    context.restore();
    return frame;
  }

  releaseFrame(frame: OffscreenCanvas | undefined) {
    if (frame && frame !== this.displayed && this.reusable.length < 4) this.reusable.push(frame);
  }

  presentFrame(target: HTMLCanvasElement, frame: OffscreenCanvas, overlay?: OverlayPainter, overlayOnly = false) {
    this.overlayOnly = overlayOnly;
    const old = this.displayed;
    this.displayed = frame;
    if (old && old !== frame) this.releaseFrame(old);
    this.redraw(target, overlay);
  }

  present(target: HTMLCanvasElement, overlay?: OverlayPainter) {
    if (!this.pending) return;
    const frame = this.pending;
    this.pending = undefined;
    this.presentFrame(target, frame, overlay);
  }

  redraw(target: HTMLCanvasElement, overlay?: OverlayPainter) {
    if (!this.displayed) return;
    const source = this.displayed;
    const scale = Math.min(1, 1920 / Math.max(source.width, source.height));
    const width = Math.round(source.width * scale),
      height = Math.round(source.height * scale);
    if (this.overlayOnly) {
      if (target.width !== width) target.width = width;
      if (target.height !== height) target.height = height;
      const context = target.getContext('2d')!;
      context.clearRect(0, 0, width, height);
      overlay?.(context, width, height);
      return;
    }
    const framing = this.framing;
    // On a stable, uncropped canvas both draws finish in the same JS task.
    // Keep the raw frame for redraws, but skip the full-size intermediate blit.
    if (overlay && !framing && target.width === width && target.height === height) {
      const ctx = target.getContext("2d")!;
      ctx.save();
      try {
        ctx.globalCompositeOperation = "copy";
        ctx.drawImage(source, 0, 0, width, height);
        ctx.globalCompositeOperation = "source-over";
        overlay(ctx, width, height);
      } finally {
        ctx.restore();
      }
      return;
    }
    let image = source;
    if (overlay) {
      if (
        !this.composite ||
        this.composite.width !== width ||
        this.composite.height !== height
      )
        this.composite = new OffscreenCanvas(width, height);
      const context = this.composite.getContext("2d")!;
      context.clearRect(0, 0, width, height);
      context.drawImage(source, 0, 0, width, height);
      overlay(context, width, height);
      image = this.composite;
    }
    // Only this final blit touches the visible frame. Resizing happens after
    // composition too, so a new source size cannot clear the old view early.
    const crop = cropPixels(framing, width, height);
    const targetWidth = crop?.width ?? width, targetHeight = crop?.height ?? height;
    if (target.width !== targetWidth) target.width = targetWidth;
    if (target.height !== targetHeight) target.height = targetHeight;
    const visible = target.getContext("2d")!;
    visible.globalCompositeOperation = "copy";
    const sourceCrop = image === this.composite ? crop : cropPixels(framing, image.width, image.height);
    if (sourceCrop) {
      visible.drawImage(image, sourceCrop.x, sourceCrop.y, sourceCrop.width, sourceCrop.height,
        0, 0, targetWidth, targetHeight);
    } else visible.drawImage(image, 0, 0, targetWidth, targetHeight);
    visible.globalCompositeOperation = "source-over";
  }

  clear(target?: HTMLCanvasElement) {
    this.pending = undefined;
    this.displayed = undefined;
    this.composite = undefined;
    this.reusable = [];
    this.previewCrop = undefined;
    this.displayCropOverride = undefined;
    target?.getContext("2d")?.clearRect(0, 0, target.width, target.height);
  }
}
