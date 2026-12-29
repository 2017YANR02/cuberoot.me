import { lookFor } from './appearance.ts';
import { box, line, type Pen } from './drawing.ts';
import { drawWorker } from './people.ts';

export const bonkImpact = 0.28;
export const bonkDuration = 1.52;
const ink = '#452e32';
const cream = '#fff6cf';
const unit = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => n * n * (3 - 2 * n);

// A stepped five-point star, drawn in local pixels so it survives a close zoom.
const starOutline = [
  [-2, -10], [2, -10], [2, -7], [4, -7], [4, -4], [11, -4], [11, -1], [9, -1],
  [9, 1], [6, 1], [6, 5], [8, 5], [8, 9], [5, 9], [5, 7], [2, 7], [2, 5],
  [-2, 5], [-2, 7], [-5, 7], [-5, 9], [-8, 9], [-8, 5], [-6, 5], [-6, 1],
  [-9, 1], [-9, -1], [-11, -1], [-11, -4], [-4, -4], [-4, -7], [-2, -7],
] as const;

function star(c: Pen, x: number, y: number, size: number, angle: number, color = '#ffcb31') {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size / 10, size / 10);
  c.beginPath();
  for (const [sx, sy] of starOutline) c.lineTo(sx, sy);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 1.9;
  c.stroke();
  box(c, -6, -2, 6, 2, cream);
  box(c, -2, -5, 2, 3, cream);
  c.restore();
}

// The point of contact is the front lip of the desk, clear of the chair.
function swing(c: Pen, t: number) {
  if (t <= -bonkImpact || t >= 0.42) return;
  const raise = ease(unit((t + bonkImpact) / 0.14));
  const strike = ease(unit((t + 0.15) / 0.15));
  const recoil = ease(unit(t / 0.35));
  const pressure = Math.max(0, 1 - Math.abs(t) / 0.065);
  const angle = 1.04 + raise * 0.78 - strike * 1.54 + recoil * 1.17;
  c.save();
  c.translate(26, 41);
  c.globalAlpha *= raise * (1 - recoil);
  if (t > -0.14 && t < 0.12) {
    c.save();
    c.globalAlpha *= Math.sin(Math.PI * (t + 0.14) / 0.26);
    for (let i = 0; i < 3; i++) {
      const end = 0.2 - i * 0.18;
      if (end <= angle - Math.PI / 2) continue;
      c.beginPath();
      c.arc(0, 0, 60 - i * 7, angle - Math.PI / 2, end);
      c.lineWidth = i === 1 ? 7 : 2;
      c.strokeStyle = i === 1 ? '#ffb144b5' : cream;
      c.stroke();
    }
    c.restore();
  }
  c.rotate(angle);
  c.scale(1 + 0.28 * pressure, 1 - 0.14 * pressure);
  box(c, -3.6, -27, 7.2, 34, '#39747a', 2, ink, 1.8);
  for (let y = -16; y <= 1; y += 5) line(c, -2.5, y, 2.5, y - 2, '#8fdfc4', 1.8);
  box(c, -5, 4, 10, 5, '#ffbc48', 2, ink, 1.6);
  // A two-tone foam sleeve, stitched cuff, and embroidered patch.
  box(c, -6, -28, 12, 10, '#ffca49', 3, ink, 1.4);
  box(c, -8, -62, 16, 40, '#c84a3e', 6, ink, 2);
  box(c, -7, -61, 12, 37, '#ff7850', 5);
  box(c, -7, -55, 14, 3, cream);
  box(c, -7, -33, 14, 3, cream);
  box(c, -5, -51, 2, 10, '#ffc17a');
  box(c, -4, -59, 7, 2, '#ffe6a3');
  star(c, 0, -42, 5, 0);
  c.restore();
}

function impact(c: Pen, t: number) {
  const f = t / 0.41;
  if (f < 0 || f >= 1) return;
  c.save();
  c.translate(44, -12);
  const spread = 1 - (1 - f) ** 3;
  if (f < 0.5) {
    c.save();
    const r = (1 - f * 2) * 26;
    c.beginPath();
    for (let i = 0; i < 22; i++) {
      const reach = i % 2 ? r * 0.44 : r * (1 + 0.25 * Math.sin(7 * i));
      c.lineTo(reach * Math.cos(i * Math.PI / 11), reach * Math.sin(i * Math.PI / 11));
    }
    c.closePath();
    c.fillStyle = '#fff8cc';
    c.fill();
    c.strokeStyle = '#ed8537';
    c.lineWidth = 2.2;
    c.stroke();
    c.restore();
  }
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const radius = 6 + spread * (i % 2 ? 32 : 25);
    const x = radius * Math.cos(a);
    const y = radius * Math.sin(a) + 15 * f * f;
    if (i % 3 === 0) star(c, x, y, 9 * (1 - f) * unit(6 * f), a + 4 * f);
    else line(c, x, y, x + Math.cos(a) * 8 * (1 - f), y + Math.sin(a) * 8 * (1 - f),
      i % 2 ? '#ff9d38' : cream, 4 * (1 - f));
  }
  c.restore();
}

function kick(c: Pen, s: number, t: number, lift: number) {
  c.save();
  c.translate(s * 7, 9);
  c.rotate(-s * (0.64 + 0.54 * Math.sin(13 * t + s)));
  c.scale(1, lift);
  box(c, -4, 0, 9, 19, '#394854', 3, ink, 1.6);
  c.translate(0, 17);
  c.rotate(0.53 * Math.cos(16 * t + s * 1.4));
  box(c, -5, -2, 10, 14, cream, 4, ink, 1.5);
  box(c, -4, 0, 8, 7, '#d96c45', 2);
  line(c, -2, 2, 2, 2, cream, 1.4);
  c.restore();
}

/** A temporary visual layer only. Everything, including the landing, is time-based. */
export function drawBonk(c: Pen, seed: number, seconds: number, side: number) {
  const dir = side < 0 ? -1 : 1;
  const t = seconds - bonkImpact;
  // Each arc starts and ends on the seat. The second hop absorbs the landing.
  const flight = unit((t - 0.045) / 0.66);
  const hop = unit((t - 0.75) / 0.23);
  const lift = 4 * (flight * (1 - flight) + 0.19 * hop * (1 - hop));
  const squash = Math.max(0, 1 - Math.abs(t - 0.03) / 0.06) +
    0.85 * Math.max(0, 1 - Math.abs(t - 0.727) / 0.065);
  const settle = unit((t - 0.705) / (bonkDuration - bonkImpact - 0.705));
  const swingBack = 0.34 * Math.sin(settle * 11) * (1 - settle) ** 2;
  const x = -dir * (31 * Math.sin(flight * Math.PI) - 4 * Math.sin(hop * Math.PI));
  const y = -38 * lift + 2 * squash;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  if (lift > 0) {
    c.save();
    c.globalAlpha *= lift;
    c.beginPath();
    c.ellipse(x * 0.65 + 3, 6, 22 - 5 * lift, 16 - 5 * lift, 0, 0, Math.PI * 2);
    c.fillStyle = '#3c2b255c';
    c.fill();
    c.restore();
  }
  c.save();
  c.translate(x, y);
  c.rotate(-dir * (1.2 * lift * Math.sin(5.5 * flight) + swingBack));
  c.scale(1 + 0.18 * lift + 0.2 * squash, 1 + 0.16 * lift - 0.26 * squash);
  if (lift > 0 && lookFor(seed).kind === 'human') {
    kick(c, -1, t, lift);
    kick(c, 1, t, lift);
  }
  drawWorker(c, seed, false, 0);
  c.restore();
  c.scale(dir, 1);
  swing(c, t);
  impact(c, t);
  if (t > 0.18 && t < 1.2) {
    const strength = unit((t - 0.18) * 6) * unit((1.2 - t) * 4);
    for (let i = 0; i < 3; i++) {
      const a = t * 8 + i * 2 * Math.PI / 3;
      star(c, dir * x + 32 * Math.sin(a), y - 23 + 10 * Math.cos(a),
        (7 + 2 * Math.cos(a)) * strength, a * 1.7, i === 1 ? '#9af1db' : '#ffcb31');
    }
  }
  c.restore();
}
