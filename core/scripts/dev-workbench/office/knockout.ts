import { lookFor } from './appearance.ts';
import { box, light, line, type Pen } from './drawing.ts';
import { drawWorker } from './people.ts';

export const knockoutDuration = 4.5;
const ink = '#282336';
const white = '#fffcf1';
const shot = { glow: '#ffe996', body: '#ffbf37', shade: '#e16923' };
const ray = { glow: '#caffff', body: '#41eee2', shade: '#7255d6' };
type Palette = typeof shot;
const tau = Math.PI * 2;
const unit = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (t: number) => t * t * (3 - 2 * t);
const ramp = (t: number, a: number, b: number) => smooth(unit((t - a) / (b - a)));

// Coalesce horizontal runs once. The symbols use the same four inks in either palette.
function sprite(rows: string[]) {
  const layers = Array.from('#+o=', (mark) => {
    const runs: [number, number, number][] = [];
    rows.forEach((row, i) => {
      for (let x = 0; x < row.length; ) {
        const left = x++;
        if (row[left] !== mark) continue;
        while (row[x] === mark) x++;
        runs.push([left - row.length / 2, i - rows.length / 2, x - left]);
      }
    });
    return runs;
  });
  return (c: Pen, p: Palette) => {
    const colors = [ink, white, p.body, p.shade];
    layers.forEach((runs, i) => {
      c.fillStyle = colors[i]!;
      for (const [x, y, width] of runs) c.fillRect(x, y, width, 1);
    });
  };
}

// Shared masks for the 2D canvas and the 406 sprites. # ink, + white, o accent, = shade.
export const koRows = [
  '####.####.#####.',
  '#++###++##+++++#',
  '#oo##oo##+o==oo#',
  '#oo#oo###oo##oo#',
  '#oooo####oo##oo#',
  '#oo#oo###oo##oo#',
  '#oo##oo##oo==oo#',
  '#==###==##=====#',
  '####.####.#####.',
];

export const haloRows = ['..########..', '.#++oooooo#.', '#o########o#', '.#oooooooo#.', '..########..'];

// A little wisp carrying a spark, with a curled tail trailing its movement.
export const wispRows = [
  '....######.....',
  '...#++++++#....',
  '..#++++++++#...',
  '.#++++++++++#..',
  '.#++##++##++#..',
  '.#++##++##++#..',
  '.#o++++++++o#..',
  '#++o++oo++o++#.',
  '#++o+oooo+o++#.',
  '.##o++oo++o##..',
  '...#o+++++o#.##',
  '....#oooooo##o#',
  '.....##=oooooo#',
  '.......#######.',
];

const badge = sprite(koRows);
const halo = sprite(haloRows);
const wisp = sprite(wispRows);

function glint(c: Pen, x: number, y: number, radius: number, p: Palette) {
  const s = radius / 3;
  c.fillStyle = p.body;
  c.fillRect(x - radius, y - s, 2 * radius, 2 * s);
  c.fillRect(x - s, y - radius, 2 * s, 2 * radius);
  c.fillStyle = white;
  c.fillRect(x - s, y - s, 2 * s, 2 * s);
}

function flash(c: Pen, t: number, dx: number, dy: number, laser: boolean, p: Palette) {
  const u = unit(t / 0.41);
  const spread = 1 - (1 - u) ** 3;
  c.save();
  c.rotate(Math.atan2(dy, dx));
  c.globalAlpha *= 1 - u * u;
  if (u < 0.55) {
    c.save();
    c.globalAlpha *= 1 - u / 0.55;
    light(c, 0, 0, 50, 48, p.glow + 'ed');
    if (laser) {
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(-58, 0);
        c.lineTo(-27, s * 3);
        c.lineTo(-14, s * 13);
        c.lineTo(9, s * 4);
        c.lineTo(23, s * 9);
        c.lineTo(51, 0);
        c.strokeStyle = p.body;
        c.lineWidth = 2;
        c.stroke();
      }
      line(c, -57, 0, 51, 0, white, 3);
    } else {
      c.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (tau * i) / 24;
        const r = (i % 2 ? 12 : i % 4 ? 25 : 36) * (1 - u);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.fillStyle = white;
      c.fill();
      c.strokeStyle = p.body;
      c.lineWidth = 3;
      c.stroke();
    }
    c.restore();
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const r = 8 + (i % 3 === 0 ? 43 : 31) * spread;
    const x = Math.cos(a) * r + 10 * u;
    const y = Math.sin(a) * r;
    if (i % 3 === 0) glint(c, x, y, 6 * (1 - u), p);
    else {
      const len = (laser ? 14 : 9) * (1 - u);
      line(c, x, y, x - len * Math.cos(a), y - len * Math.sin(a), i % 2 ? p.shade : p.glow, 3.4);
    }
  }
  c.restore();
}

// Unfold the legs from under the seat only for people. Both pet species
// keep the original four feet throughout the tumble.
function legs(c: Pen, lift: number, t: number) {
  for (const s of [-1, 1]) {
    c.save();
    c.translate(5 * s, 9);
    c.rotate(-s * (0.26 + lift * 0.45 + 0.13 * s));
    box(c, -5, -2, 10, 15, '#435068', 3, ink, 1.5);
    line(c, -2, 5, -2, 10, '#657696', 1.5);
    c.translate(0, 10);
    c.rotate(0.28 + lift * Math.sin(t * 17 + s));
    box(c, -4, 0, 8, 13, '#33445a', 2, ink, 1.4);
    box(c, -5, 8, 10, 10, white, 3, ink, 1.6);
    box(c, -4, 8, 8, 6, '#d3793c', 1.5);
    line(c, -2, 11, 2, 11, white, 1.3);
    c.restore();
  }
}

// A stepped scan, clipped without ever clearing the shared desk canvas.
function scan(c: Pen, top: number, bottom: number) {
  c.beginPath();
  for (let i = -11; i < 11; i++) {
    const offset = Math.round(Math.sin(i * 52) * 3);
    c.rect(i * 4, top + offset, 4, bottom - top);
  }
  c.clip();
}

function tumble(c: Pen, seed: number, t: number, dx: number, dy: number, angle: number, p: Palette) {
  const flight = unit(t / 0.46);
  const bounce = unit((t - 0.46) / 0.22);
  const lift = 4 * (flight * (1 - flight) + 0.2 * bounce * (1 - bounce));
  const roll = ramp(t, 0, 0.54);
  const impact = Math.max(0, 1 - Math.abs(t - 0.46) / 0.076);
  const distance = 28 * (1 - (1 - unit(t / 0.7)) ** 2);
  const x = dx * distance;
  const y = dy * distance;
  const side = Math.abs(dx) < 0.1 ? (seed % 2 ? 1 : -1) : Math.sign(dx);
  const fade = ramp(t, 1.56, 2.04);
  c.save();
  c.translate(x, y);
  c.globalAlpha *= 1 - fade;
  c.fillStyle = '#2b203767';
  c.beginPath();
  c.ellipse(2, 5, 22 + 8 * roll - 6 * lift, 16 - 6 * lift, 0, 0, tau);
  c.fill();
  if (t > 0.42 && t < 0.77) {
    const u = (t - 0.42) / 0.35;
    c.save();
    c.globalAlpha *= 1 - u * u;
    for (const s of [-1, 1]) {
      const grit = s * (17 + 20 * (1 - (1 - u) ** 2));
      glint(c, grit, 14 - 20 * u * (1 - u), 5 * (1 - u), p);
      box(c, grit * 0.84, 15 + 5 * u, 4, 3, p.glow);
      box(c, grit, 7 + 3 * u, 2.5, 2.5, p.body);
    }
    c.restore();
  }
  c.save();
  c.translate(0, -14 * lift);
  if (fade) scan(c, -51 + fade * 100, 55);
  c.scale(1 + 0.06 * lift + 0.09 * impact, 1 - 0.13 * roll + 0.08 * lift - 0.26 * impact);
  c.rotate(side * (1.51 * roll + 0.24 * Math.sin(flight * Math.PI) - 0.14 * Math.sin(bounce * Math.PI)));
  if (lookFor(seed).kind === 'human') {
    c.save();
    c.scale(1, ramp(t, 0, 0.24));
    legs(c, lift, t);
    c.restore();
  }
  drawWorker(c, seed, false, 0);
  c.restore();
  if (fade) {
    for (let i = 0; i < 12; i++) {
      const u = (i / 12 + fade) % 1;
      glint(c, Math.sin(i * 41) * (27 - u * 9), -31 + fade * 61 - u * 19, 4 * (1 - u), p);
    }
  }
  if (t > 0.43) {
    const pop = ramp(t, 0.43, 0.62) + 0.17 * Math.sin(Math.PI * unit((t - 0.52) / 0.24));
    c.translate(0, -33 - Math.sin(t * 6) * 1.5);
    c.rotate(-angle - 0.1);
    c.scale(2.25 * pop, 2.25 * pop);
    badge(c, p);
  }
  c.restore();
}

function portal(c: Pen, t: number, p: Palette) {
  const progress = unit((t - 2) / 1.8);
  const strength = ramp(t, 1.8, 2.1) * (1 - ramp(t, 4.2, knockoutDuration));
  c.save();
  c.globalAlpha *= strength;
  c.translate(0, 12);
  light(c, 0, 0, 36, 17, p.body + 'b0');
  c.scale(1, 0.38);
  for (let i = 0; i < 14; i++) {
    const a = tau * (i / 14 - 0.25);
    const b = a + tau / 14 - 0.08;
    c.beginPath();
    c.arc(0, 0, 24, a, b);
    c.lineWidth = 6;
    c.strokeStyle = ink;
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = i < progress * 14 ? p.body : '#787387';
    c.stroke();
  }
  c.restore();
}

function spirit(c: Pen, t: number, p: Palette) {
  const enter = ramp(t, 1.77, 2.14);
  const exit = ramp(t, 3.8, 4.08);
  const size = 2.08 * enter * (1 - exit);
  c.save();
  c.translate(Math.sin(t * 4) * 2, 10 - 21 * enter + 3 * Math.sin(t * 6) - exit * 33);
  c.globalAlpha *= enter * (1 - exit);
  c.scale(size, size);
  wisp(c, p);
  c.translate(-0.45, -10.25 + 0.38 * Math.cos(t * 6));
  c.scale(0.91, 0.84);
  halo(c, p);
  c.restore();
}

function materialize(c: Pen, seed: number, t: number, angle: number, p: Palette) {
  const power = ramp(t, 3.8, 3.99) * (1 - ramp(t, 4.21, knockoutDuration));
  const progress = ramp(t, 3.88, 4.32);
  const edge = 40 - 84 * progress;
  c.save();
  c.globalAlpha *= power;
  const wash = c.createLinearGradient(0, -65, 0, 16);
  wash.addColorStop(0, p.body + '00');
  wash.addColorStop(1, p.body + 'a6');
  box(c, -23, -65, 46, 81, wash);
  for (let i = -2; i <= 2; i++) {
    const x = i * 11;
    const y = -64 + 18 * Math.sin(t * 22 + i) ** 2;
    line(c, x, y, x, 12, i % 2 ? p.glow + '70' : p.body + '92', 2.4);
  }
  c.restore();
  if (progress > 0) {
    c.save();
    if (progress < 1) scan(c, edge, 52);
    c.rotate(angle);
    const pop = Math.sin(Math.PI * unit((t - 4.23) / 0.27));
    c.scale(1 + 0.065 * pop, 1 + 0.065 * pop);
    drawWorker(c, seed, false, 0);
    c.restore();
  }
  if (progress > 0 && progress < 1) {
    c.save();
    c.globalAlpha *= Math.sin(progress * Math.PI);
    line(c, -27, edge, 27, edge, p.shade, 5);
    line(c, -26, edge, 26, edge, white, 2.2);
    for (let i = 0; i < 9; i++) {
      const u = (i * 0.37 + 2 * progress) % 1;
      glint(c, i * 6 - 24, edge - u * 15, 3.5 * (1 - u), p);
    }
    c.restore();
  }
}

/** Draws exactly one local, transient replacement for the seated worker. */
export function drawKnockout(c: Pen, seed: number, time: number, dx: number, dy: number, laser: boolean) {
  if (time < 0 || time >= knockoutDuration) return drawWorker(c, seed, false, 0);
  const p = laser ? ray : shot;
  // The 406 plan rotates seats towards their own screens. Keep arcade symbols upright.
  const matrix = c.getTransform();
  const angle = Math.atan2(matrix.b, matrix.a);
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (time < 2.04) tumble(c, seed, time, dx, dy, angle, p);
  if (time < 0.41) flash(c, time, dx, dy, laser, p);
  if (time > 1.77) {
    c.rotate(-angle);
    portal(c, time, p);
    if (time > 3.8) materialize(c, seed, time, angle, p);
    if (time < 4.08) spirit(c, time, p);
    if (time < 3.95) {
      c.globalAlpha *= ramp(time, 1.84, 2.09) * (1 - ramp(time, 3.72, 3.95));
      for (let i = 0; i < 6; i++) {
        const f = (time * 0.84 + i * 0.37) % 1;
        glint(c, (i % 2 ? -1 : 1) * (18 + 9 * f), 8 - f * 44, 4 * Math.sin(Math.PI * f), p);
      }
    }
  }
  c.restore();
}
