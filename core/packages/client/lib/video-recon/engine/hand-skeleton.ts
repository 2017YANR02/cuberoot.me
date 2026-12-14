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

function draw(ctx: Context, points: Float32Array, crop: SourceCrop) {
  const width = ctx.canvas.width / crop.width, height = ctx.canvas.height / crop.height;
  const unit = Math.max(1, Math.min(width, height) / 480);
  const x = (i: number) => (points[i * 2] - crop.x) * width;
  const y = (i: number) => (points[i * 2 + 1] - crop.y) * height;
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  function line(indices: number[], color: string, weight: number) {
    ctx.beginPath();
    ctx.moveTo(x(indices[0]), y(indices[0]));
    for (const i of indices.slice(1)) ctx.lineTo(x(i), y(i));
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
    ctx.beginPath();
    ctx.arc(x(i), y(i), unit * 2.8, 0, Math.PI * 2);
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
  constructor(private readonly update: (status: HandStatus) => void) {}

  reset() {
    this.worker?.terminate();
    this.worker = undefined;
    this.file = undefined;
    this.frames = [];
    this.visible = false;
  }

  toggle(file: File, enabled: boolean) {
    if (!enabled) {
      if (this.worker) this.reset();
      this.visible = false;
      this.update('off');
      return;
    }
    if (this.file === file && !this.worker) {
      this.visible = true;
      this.update('ready');
      return;
    }
    this.reset();
    this.file = file;
    this.visible = true;
    this.update(0);
    const fail = () => { this.reset(); this.update('error'); };
    try {
      const worker = this.worker = new Worker(VIDEO_RECON_ASSETS + 'workers/hand-skeleton.js');
      worker.onerror = () => { if (worker === this.worker) fail(); };
      worker.onmessage = ({ data }: MessageEvent<HandPacket>) => {
        if (worker !== this.worker) return;
        if ('error' in data) return fail();
        this.frames.push(...data.frames);
        if (data.progress === 100) {
          worker.terminate();
          this.worker = undefined;
          this.update('ready');
        } else this.update(data.progress);
      };
      worker.postMessage(file);
    } catch { fail(); }
  }

  paint(ctx: Context, file: File | undefined, time: number, crop = full) {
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
    for (const points of frame.hands) draw(ctx, points, crop);
  }
}
