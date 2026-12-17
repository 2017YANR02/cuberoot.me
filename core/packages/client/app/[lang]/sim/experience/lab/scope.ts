// A side view of the selected interaction, with the gap deliberately
// expanded for readability. No polarity assignment is claimed for a SKU.
export const red = '#ec2d4b';
export const blue = '#1176ec';

function magnet(ctx: CanvasRenderingContext2D, side: number, gap: number, tint: string, ring: boolean) {
  const radius = ring ? 32 : 23;
  const depth = ring ? 13 : 24;
  const front = ring ? 10 : 8;
  ctx.save();
  ctx.scale(-side, 1);
  ctx.translate(-gap, 0);
  const metal = ctx.createLinearGradient(0, -radius, 0, radius);
  metal.addColorStop(0, tint);
  metal.addColorStop(.14, 'white');
  metal.addColorStop(.31, tint);
  metal.addColorStop(.78, '#18304c');
  metal.addColorStop(.94, tint);
  metal.addColorStop(1, '#173659');
  ctx.fillStyle = metal;
  ctx.beginPath();
  ctx.ellipse(-depth, 0, front, radius, 0, Math.PI / 2, 1.5 * Math.PI);
  ctx.lineTo(0, -radius);
  ctx.lineTo(0, radius);
  ctx.closePath();
  ctx.fill();

  const face = ctx.createLinearGradient(0, -radius, 0, radius);
  face.addColorStop(0, '#ffffff');
  face.addColorStop(.4, tint);
  face.addColorStop(1, tint);
  ctx.fillStyle = face;
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, front, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (ring) {
    ctx.fillStyle = '#18304c';
    ctx.beginPath();
    ctx.ellipse(0, 0, front * .46, radius * .46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawScope(ctx: CanvasRenderingContext2D, gapRatio: number, power: number, repel: boolean, ring: boolean, first = red) {
  const other = repel ? first : first === red ? blue : red;
  const span = 32 + 26 * gapRatio;
  const ink = ctx.createLinearGradient(-span, 0, span, 0);
  ink.addColorStop(0, first);
  ink.addColorStop(1, other);

  ctx.save();
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 78);
  glow.addColorStop(0, repel ? '#ff426241' : '#5689ff3d');
  glow.addColorStop(1, '#ffffff00');
  ctx.fillStyle = glow;
  ctx.globalAlpha = power ? .25 + power * .75 : 0;
  ctx.fillRect(-80, -80, 160, 160);
  ctx.strokeStyle = ink;
  for (let i = 0; power > 0 && i < 4; i++) {
    ctx.globalAlpha = (.23 + .77 * power) * (1 - i * .18);
    ctx.lineWidth = .85 + power * 1.65;
    for (const v of [-1, 1]) {
      const h = v * (29 + 13 * i);
      ctx.beginPath();
      if (repel) {
        for (const side of [-1, 1]) {
          const x = side * (span - 6);
          ctx.moveTo(x, v * 10);
          ctx.bezierCurveTo(side * (7 + 6 * i), h, side * (42 + 12 * i), h * 1.22, side * (span + 36 + 4 * i), h * .66);
        }
      } else {
        ctx.moveTo(-span, v * 9);
        ctx.bezierCurveTo(-span * .7, h, span * .7, h, span, v * 9);
      }
      ctx.stroke();
    }
  }

  ctx.globalAlpha = 1;
  for (const side of [-1, 1]) {
    const tint = side < 0 ? first : other;
    magnet(ctx, side, span, tint, ring);
    if (!power) continue;
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2.4 + 2.3 * power;
    const tail = side * (repel ? 4 : span - 13);
    const tip = side * (repel ? span - 13 : 4);
    const base = tip - Math.sign(tip - tail) * 6;
    ctx.beginPath();
    ctx.moveTo(tail, 0);
    ctx.lineTo(tip, 0);
    ctx.moveTo(base, -6);
    ctx.lineTo(tip, 0);
    ctx.lineTo(base, 6);
    ctx.stroke();
  }
  ctx.restore();
}
