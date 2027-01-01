import { front, planPoint, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheet } from './space-shanghai-residential';
import type { Office } from './space-shanghai-banks31-shiliupu-kit';

const landing = 16.063, half = 21.454, shaft = 23.736, inset = 1.396;

// The south elevation looks over Jingmi Garden. Keep all four surveyed
// corners, then let the service slots run up to the open top gallery.
export function longWingShell(k: Office, p: Plan) {
  const f = front(p[2], p[1]);
  const outline = (gallery: boolean): Plan => {
    const ring: Plan = [p[0], p[1], planPoint(f, -shaft), planPoint(f, -shaft, -inset)];
    if (!gallery) ring.push(planPoint(f, -half, -inset), planPoint(f, -half),
      planPoint(f, half), planPoint(f, half, -inset));
    return [...ring, planPoint(f, shaft, -inset), planPoint(f, shaft), p[2], p[3]];
  };
  const wall = k.add(exteriorFinish(k.finish('Glazed tile', 0xc5dce2, .069, .578, .077), 'cladding'));
  k.slab(outline(false), .516, landing - .516, wall);
  k.slab(outline(true), landing - .031, 18.839 - landing, wall);
  k.slab(p, 18.803, .161, k.roof);
  box(f, k.frame, 0, landing - .057, -.631, 2 * shaft + .016, .147, 1.655);
  for (const side of [-1, 1]) for (let j = 0; j < 5; j++) {
    const x = (shaft + half) * side / 2, y = .927 + 3.2 * j;
    sheet(k.glass, f, y, y + 1.841, x - .689, x + .689, .052 - inset);
    sheet(k.frame, f, y + 1.17, y + 1.251, x - .691, x + .691, .083 - inset);
  }
}

function frames(k: Office, g: Face, bay: number, h: number) {
  const { frame, glass } = k;
  const tall = bay >= 3 && bay <= 5;
  const half = tall ? h * .413 : h * .363;
  // The three central steel frames each span two floors.
  if (tall) {
    const lo = 10.226, hi = 15.349;
    sheet(glass, g, lo, hi, -half, half, .062, 0, 0, 5, 3);
    for (let i = -3; i <= 3; i++) {
      const u = half * i / 3;
      sheet(frame, g, lo, hi, u - .047, u + .047, .121);
    }
    for (let i = 0; i <= 5; i++) {
      const y = lo + i * (hi - lo) / 5;
      box(g, frame, 0, y, .104, half * 2 + .172, .082, .135);
    }
    if (bay > 3) {
      box(g, frame, .872, lo - .373, .289, 1.009, .651, .584);
      sheet(k.plant, g, lo - .604, lo - .117, .436, 1.302, .607);
    }
  }
  for (let i = 0; i < (tall ? 3 : 5); i++) {
    const y = i * 3.2 + .981;
    const grouped = bay === 8 || (i >= 3 && (bay === 1 || bay === (i === 3 ? 0 : 2)));
    const n = bay === 0 ? 2 : 3, step = half * 2 / n;
    if (grouped) sheet(glass, g, y, y + 1.824, -half, half, .053, 0, 0, n, 1);
    for (let j = 0; j < n; j++) {
      const x = (j + .5 - n / 2) * step;
      if (grouped) sheet(frame, g, y, y + 1.824, x - step * .5, x - step * .5 + .066, .082);
      else sheet(glass, g, y, y + 1.824, x - .397 * step, x + .397 * step, .054);
    }
    sheet(grouped ? frame : k.pier, g, y + 1.246, y + (grouped ? 1.311 : 1.409), -half, half, .094);
    sheet(frame, g, y - .061, y + .018, -half - .084, half + .084, .121);
  }
}

export function gardenFront(k: Office, f: Face, w: number) {
  const { frame, dark, roof } = k;
  const pitch = (2 * half - .882) / 9;
  for (let j = 0; j < 9; j++) {
    const g = shift(f, (j - 4) * pitch, 0);
    frames(k, g, j, pitch);
    if (j === 1 || j === 6) frame.strut(g(2.119, .079, .142), g(2.119, landing, .142), .144, 7);
  }
  for (const x of [-18.838, -12.016, -7.101, 7.139, 11.823, 18.992])
    box(f, k.pier, x, 8.159, .064, .254, 15.717, .194);
  box(f, roof, 0, 3.213, 1.061, 2 * half + .223, .229, 2.375);
  box(f, dark, 0, 3.234, 2.211, 2 * half + .25, .187, .207);
  for (let i = -4; i <= 4; i++)
    dark.strut(f(i * pitch, 2.38, .076), f(i * pitch, 3.107, 1.837), .106);
  const terracotta = k.add(k.finish('Recessed gallery', 0x754c3c, .052, .789, .072));
  const step = shaft / 6;
  for (let i = -6; i <= 6; i++) {
    frame.strut(f(i * step, landing, -.073), f(i * step, 18.846, -.073), .263, 8);
    if (i === 6) break;
    const u = i * step;
    sheet(terracotta, f, landing, 18.82, u, u + step, .032 - inset);
    sheet(k.lobby, f, 16.139, 18.396, u + .675, u + step - .349, .082 - inset);
    sheet(frame, f, 16.126, 18.428, u + 2.057, u + 2.155, .104 - inset);
    for (let j = 1; j < 14; j++) {
      const a = u + step * j / 14;
      dark.strut(f(a, 16.032, .08), f(a, 17.043, .08), .038, 3);
    }
  }
  dark.strut(f(-shaft, 16.206, .083), f(shaft, 16.206, .083), .056);
  dark.strut(f(-shaft, 17.016, .087), f(shaft, 17.016, .087), .068);
  frame.strut(f(-w / 2, 18.934, .097), f(w / 2, 18.934, .097), .471, 10);
  for (const s of [-1, 1]) {
    const u = s * w / 2;
    const p = (i: number) => f(u, 18.934 + .236 * Math.cos(.2 * Math.PI * i),
      .097 + s * .236 * Math.sin(.2 * Math.PI * i));
    for (let i = 0; i < 10; i++) frame.triangle(f(u, 18.934, .097), p(i), p(i + 1));
  }
}

// The older western stair head and the lighter eastern canopy have
// different footprints and profiles when seen from the garden.
export function longWingRoof(k: Office, p: Plan) {
  const { pier, dark, roof, frame } = k;
  const f = front(p[2], p[1]);
  const g = shift(f, -20.808, -6.149);
  box(g, pier, 0, 19.848, 0, 9.384, 2.041, 11.474);
  box(g, roof, 0, 20.934, 0, 9.587, .169, 11.689);
  for (const [x, w] of [[-2.372, .924], [1.103, 2.139]])
    sheet(k.lobby, g, 19.413, 20.294, x - w / 2, x + w / 2, 5.776);
  const east = shift(f, 17.827, -6.134);
  for (const x of [-5.675, .047, 5.734]) {
    for (const d of [-4.616, 4.761]) frame.strut(east(x, 18.868, d), east(x, 20.22, d), .197);
    box(east, frame, x, 20.189, 0, .146, .159, 10.492);
  }
  box(east, dark, 0, 20.324, 0, 12.214, .173, 10.583);
  box(east, roof, 0, 20.415, 0, 12.317, .086, 10.652);
}
