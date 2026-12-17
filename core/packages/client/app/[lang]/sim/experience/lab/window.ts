import { degrees, rad, type Trial } from './protocol';
import { blue, red } from './scope';

/** Top-down notation diagram. Shading is the simulated capture window
 * at each legal detent. It does not assert a pole layout or field in mT. */
export function drawWindow(ctx: CanvasRenderingContext2D, t: Trial, ms: number,
                           w: number, h: number, sw: number, sh: number) {
  const stacked = sh < h;
  const x = stacked ? w / 2 : (w + sw) / 2;
  const y = stacked ? (h + sh) / 2 : h / 2;
  const scale = (stacked ? Math.min(w, h - sh) : Math.min(w - sw, h)) / 194;
  const { step, rangeDegrees, capture } = t.response;
  const angle = t.at(ms);
  const nearest = Math.round(angle / step) * step;
  const error = angle - nearest;
  const span = Math.min(rangeDegrees * rad, step / 2);
  const count = Math.round(2 * Math.PI / step);
  const attached = span > 0 && Math.abs(error) <= span && capture(angle) != null;
  const ink = '#23435b';
  const tau = 2 * Math.PI;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#fafcff';
  ctx.strokeStyle = '#bbcede';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, 89, 0, tau); ctx.fill(); ctx.stroke();
  ctx.rotate(-Math.PI / 2);
  ctx.lineWidth = 23;
  ctx.strokeStyle = '#e3ebf2';
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, tau); ctx.stroke();
  for (let i = 0; i < count; i++) {
    const p = step * i;
    if (span > 0) {
      ctx.lineWidth = 23;
      ctx.strokeStyle = attached && Math.cos(p - nearest) > .999 ? '#69b3ff' : '#aed7ff';
      ctx.beginPath(); ctx.arc(0, 0, 62, p - span, p + span); ctx.stroke();
    }
    ctx.save();
    ctx.rotate(p);
    ctx.fillStyle = ink;
    ctx.fillRect(49, -1, 29, 2);
    ctx.restore();
  }
  ctx.rotate(angle);
  // Point towards the seat only within the physical capture range,
  // never during the UI's extra release assistance.
  if (attached && Math.abs(error) > 2 * rad) {
    const dir = -Math.sign(error);
    ctx.lineWidth = 3;
    ctx.strokeStyle = blue;
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, -error, dir < 0);
    ctx.stroke();
    ctx.save();
    ctx.rotate(-error);
    ctx.fillStyle = blue;
    ctx.beginPath();
    ctx.moveTo(82, dir * 4); ctx.lineTo(77, -dir * 5); ctx.lineTo(87, -dir * 5); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = red;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(78, 0); ctx.lineTo(47, -6); ctx.lineTo(47, 6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.rotate(Math.PI / 2 - angle);
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(degrees(error), 0, -2);
  ctx.fillStyle = attached ? '#0655a3' : '#536778';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('±' + degrees(span), 0, 19);
  ctx.restore();
}
