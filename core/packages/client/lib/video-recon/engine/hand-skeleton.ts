import { transformVideoPoint, type VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import { VIDEO_RECON_ASSETS } from './worker-assets';
import type { SourceCrop } from './source-crop';

export type HandFrame = { time: number; duration: number; hands: Float32Array[] };
export type HandPacket = { frames: HandFrame[]; progress: number } | { error: true };
export type HandStatus = 'off' | 'ready' | 'error' | number;
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

// Same anatomical colours and 21-point topology as /sim's handSkeleton.
const fingers = ['#ffe5b4', '#804080', '#ffcc00', '#30ff30', '#1565c0'];
const palm = [0, 1, 5, 9, 13, 17];
const full = { x: 0, y: 0, width: 1, height: 1 };

function draw(ctx: Context, points: Float32Array, crop: SourceCrop, transform?: VideoImageTransform) {
  const width = ctx.canvas.width, height = ctx.canvas.height;
  const swapped = Boolean(transform && transform.rotation % 180 !== 0);
  const cropW = swapped ? crop.height : crop.width;
  const cropH = swapped ? crop.width : crop.height;
  const fullWidth = width / cropW, fullHeight = height / cropH;
  const unit = Math.max(1, Math.min(fullWidth, fullHeight) / 480);
  const point = (i: number): [number, number] => {
    const cu = (points[i * 2] - crop.x) / crop.width;
    const cv = (points[i * 2 + 1] - crop.y) / crop.height;
    const [tu, tv] = transformVideoPoint(cu, cv, transform);
    return [tu * width, tv * height];
  };
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  function line(indices: number[], color: string, weight: number) {
    ctx.beginPath();
    const [x0, y0] = point(indices[0]);
    ctx.moveTo(x0, y0);
    for (const i of indices.slice(1)) {
      const [xi, yi] = point(i);
      ctx.lineTo(xi, yi);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = weight * unit;
    ctx.stroke();
  }
  line([1, 0, 5, 9, 13, 17, 0], '#808080', 2.4);
  fingers.forEach((color, index) => {
    const i = index * 4 + 1;
    line([i, i + 1, i + 2, i + 3], color, 1.8);
  });
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth = unit;
  for (let i = 0; i < 21; i++) {
    const [xi, yi] = point(i);
    ctx.beginPath();
    ctx.arc(xi, yi, unit * 2.8, 0, Math.PI * 2);
    ctx.fillStyle = palm.includes(i) ? '#ff3030' : fingers[Math.floor((i - 1) / 4)];
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export class HandSkeleton {
  private frames: HandFrame[] = [];
  private file?: File;
  private worker?: Worker;
  private visible = false;
  private progress = 0;
  constructor(private readonly update: (status: HandStatus) => void) {}

  reset() {
    this.worker?.terminate();
    this.worker = undefined;
    this.file = undefined;
    this.frames = [];
    this.progress = 0;
    this.visible = false;
  }

  toggle(file: File, enabled: boolean) {
    if (!enabled) {
      if (this.visible) this.worker?.postMessage('pause');
      this.visible = false;
      this.update('off');
      return;
    }
    if (this.file === file) {
      if (this.visible) return;
      this.visible = true;
      this.worker?.postMessage('resume');
      this.update(this.worker ? this.progress : 'ready');
      return;
    }
    this.reset();
    this.file = file;
    this.visible = true;
    this.update(0);
    const fail = () => {
      const notify = this.visible;
      this.reset();
      if (notify) this.update('error');
    };
    try {
      const worker = this.worker = new Worker(VIDEO_RECON_ASSETS + 'workers/hand-skeleton.js');
      worker.onerror = () => { if (worker === this.worker) fail(); };
      worker.onmessage = ({ data }: MessageEvent<HandPacket>) => {
        if (worker !== this.worker) return;
        if ('error' in data) return fail();
        this.frames.push(...data.frames);
        this.progress = data.progress;
        if (data.progress === 100) {
          worker.terminate();
          this.worker = undefined;
        }
        if (this.visible) this.update(this.worker ? this.progress : 'ready');
      };
      worker.postMessage(file);
    } catch { fail(); }
  }

  paint(ctx: Context, file: File | undefined, time: number, crop = full, transform?: VideoImageTransform) {
    if (!this.visible || this.file !== file) return;
    // Select the frame covering this PTS. Never bridge a missing hand or a gap in decoded data.
    let low = 0, high = this.frames.length;
    const target = time + 0.000001;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (this.frames[mid].time <= target) low = mid + 1;
      else high = mid;
    }
    const frame = this.frames[low - 1];
    if (!frame || target >= frame.time + frame.duration) return;
    for (const points of frame.hands) draw(ctx, points, crop, transform);
  }
}
