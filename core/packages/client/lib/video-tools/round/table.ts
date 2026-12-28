import { DIGITS, SEGMENTS } from '@cuberoot/timer-ui/stackmat-artwork';
import type { PerformanceTrack } from './simulation';

// Both Cycles plates share a 1080 × 988 camera gate and the same G5 screen projection.
const segments = Object.entries(SEGMENTS).map(([key, path]) => ({ key, path: new Path2D(path) }));
export function drawTimer(ctx: CanvasRenderingContext2D, track: PerformanceTrack, time: number) {
  const text = track.reading(time);
  const width = [...text].reduce((n, digit) => n + (DIGITS[digit] ? 80 : 22), 0);
  ctx.save();
  const k = Math.min(.208, 102 / width);
  ctx.translate(548 - width * k / 2, 643);
  ctx.transform(k, 0, -.01, .211, 0, 0);
  for (const digit of text) {
    ctx.fillStyle = '#152824';
    if (digit === '.' || digit === ':') {
      ctx.fillRect(0, digit === '.' ? 101 : 77, 13, 13);
      if (digit === ':') ctx.fillRect(0, 28, 13, 13);
      ctx.translate(22, 0);
      continue;
    }
    for (const { key, path } of segments) {
      ctx.globalAlpha = (DIGITS[digit] ?? 'g').includes(key) ? .96 : .055;
      ctx.fill(path);
    }
    ctx.globalAlpha = 1;
    ctx.translate(80, 0);
  }
  ctx.restore();
  const elapsed = time - track.start;
  const color = elapsed < -.45 ? '#ff4123' : time >= track.stop ? '#279bff' : '#58ff87';
  ctx.save();
  ctx.translate(440.66, 638);
  ctx.globalAlpha = elapsed >= 0 && time < track.stop && elapsed * 8 % 1 > .5 ? .24 : 1;
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 15);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(.31, color);
  glow.addColorStop(.43, color);
  glow.addColorStop(.48, color + '56');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(-16, -16, 32, 32);
  ctx.restore();
}

export function drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, lift: number) {
  ctx.save();
  ctx.translate(x + 24 * lift, y);
  ctx.scale(1 + .35 * lift, .71 + .15 * lift);
  const shade = ctx.createRadialGradient(0, 0, 8, 0, 0, 213);
  shade.addColorStop(0, '#070f24d9');
  shade.addColorStop(.44, '#070f248f');
  shade.addColorStop(.71, '#070f2438');
  shade.addColorStop(1, '#070f2400');
  ctx.fillStyle = shade;
  ctx.globalAlpha = 1 - .57 * lift;
  ctx.fillRect(-214, -214, 428, 428);
  ctx.restore();
}
