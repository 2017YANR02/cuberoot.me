import { transformVideoPoint, type VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import { VIDEO_RECON_ASSETS } from './worker-assets';
import type { SourceCrop } from './source-crop';

export type HandRequest = { id: number; file: File; start: number; end: number };
export type HandFrame = { time: number; duration: number; hands: Float32Array[] };
export type HandCommand = HandRequest | { reset: true };
export type HandPacket = { id: number } & ({ frames: HandFrame[]; progress: number } | { error: true });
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
  private worker?: Worker;
  private range?: HandRequest;
  private sequence = 0;
  private restart?: ReturnType<typeof setTimeout>;
  constructor(private readonly update: (status: HandStatus) => void) {}

  reset() {
    this.worker?.terminate();
    this.worker = undefined;
    this.frames = [];
    clearTimeout(this.restart);
    this.range = undefined;
  }

  toggle(file: File, enabled: boolean, start = 0, end = Infinity) {
    if (!enabled) {
      this.reset();
      this.update('off');
      return;
    }
    if (this.range?.file === file && this.range.start === start && this.range.end === end) return;
    this.reset();
    this.range = { id: ++this.sequence, file, start, end };
    this.update(0);
    this.scan(this.range);
  }

  // Immediately drop the old scan, but let the trim handle settle before decoding again.
  trim(start: number, end: number) {
    const file = this.range?.file;
    if (!file || this.range?.start === start && this.range.end === end) return;
    clearTimeout(this.restart);
    this.frames = [];
    this.worker?.postMessage({ reset: true } satisfies HandCommand);
    const request = this.range = { id: ++this.sequence, file, start, end };
    this.update(0);
    this.restart = setTimeout(() => this.scan(request), 250);
  }

  private scan(request: HandRequest) {
    if (request !== this.range) return;
    const fail = () => {
      this.reset();
      this.update('error');
    };
    try {
      const worker = this.worker ??= new Worker(VIDEO_RECON_ASSETS + 'workers/hand-skeleton.js');
      worker.onerror = () => { if (worker === this.worker) fail(); };
      worker.onmessage = ({ data }: MessageEvent<HandPacket>) => {
        if (worker !== this.worker || this.range?.id !== data.id) return;
        if ('error' in data) return fail();
        this.frames.push(...data.frames);
        this.update(data.progress === 100 ? 'ready' : data.progress);
      };
      worker.postMessage(request);
    } catch { fail(); }
  }

  paint(ctx: Context, file: File | undefined, time: number, crop = full, transform?: VideoImageTransform) {
    if (!this.range || this.range.file !== file) return;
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
