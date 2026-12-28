import type { Material } from 'three';
import { panel, type Face, type Point } from './space-shanghai-block';
import { tau } from './space-shanghai-tower-layout';
import { bay, shifted, type DamperKit } from './space-shanghai-sh-tower-damper-kit';

// Static traces of the 125F wind works. Build them entirely from geometry.
// A shared depth per strand and a deterministic seed keep the same still
// when the district is streamed, visited in Walk or exported through Blender.
function canvas(k: DamperKit, f: Face, w: number, h: number, bg: Material) {
  const { m, g, lines } = k;
  const rect = (u: number, v: number, width: number, height: number, z: number, color: Material) => {
    const a = u - width * .5, b = u + width * .5, x = v - height * .5, y = v + height * .5;
    lines(color).quad(f(a, x, z), f(b, x, z), f(b, y, z), f(a, y, z));
  };
  panel(g, f, [w + .092, h + .09, .134], [0, 0, -.073], m.black);
  rect(0, 0, w, h, 0, bg);
  const dot = (p: Point, r: number, color: Material, z: number) => {
    const [x, y] = p;
    if (Math.abs(x) + r >= w * .5 || Math.abs(y) + r >= h * .5) return;
    lines(color).quad(f(x - r, y, z), f(x, y - r, z), f(x + r, y, z), f(x, y + r, z));
  };
  const trace = (n: number, p: (t: number) => Point, width: (t: number) => number,
    color: (t: number) => Material, z: number) => {
    for (let j = 0; j < n; j++) {
      const t = j / n, end = (j + 1) / n;
      const [a, b] = p(t), [c, d] = p(end);
      const r = width(t), s = width(end), span = Math.hypot(c - a, d - b);
      if (Math.max(Math.abs(a), Math.abs(c)) + Math.max(r, s) >= w / 2 ||
          Math.max(Math.abs(b), Math.abs(d)) + Math.max(r, s) >= h / 2 || span < .0008) continue;
      const nx = (b - d) / span, ny = (c - a) / span;
      lines(color(t)).quad(f(a - nx * r, b - ny * r, z), f(c - nx * s, d - ny * s, z),
        f(c + nx * s, d + ny * s, z), f(a + nx * r, b + ny * r, z));
    }
  };
  let seed = 170525;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return { rect, dot, trace, rand };
}

function wind(k: DamperKit) {
  const { m } = k, f = shifted(bay(67.5, 13.477), 0, 1.54, 0);
  const { trace, dot, rand } = canvas(k, f, 4.908, 2.695, m.navy);
  k.disc(f, 0, .08, .001, .157, m.black, 24);
  for (let i = 0; i < 72; i++) {
    const phase = tau * (Math.floor(i / 6) / 12 + .013 * (i % 6));
    const twist = 1.61 + rand() * .96, r0 = .167 + .054 * rand();
    const p = (t: number): Point => {
      const r = r0 + 2.43 * t ** 1.53;
      const a = phase + twist * (1 - Math.exp(-3.42 * t)) + .104 * Math.sin(7 * t + phase);
      return [r * Math.cos(a), .08 + .93 * r * Math.sin(a)];
    };
    const width = .0038 + .017 * rand(), falloff = .272 + .419 * rand();
    trace(25, p, t => width * (1.32 - t) * (.69 + .28 * Math.sin(13 * t + phase)),
      t => t > falloff || i % 6 < 2 ? m.blue : t < falloff * .55 && i % 3 === 0 ? m.ice : m.aqua,
      .002 + .00014 * i);
    for (let j = 0; j < 26; j++) {
      const t = rand(), [x, y] = p(t);
      const scatter = .113 + .411 * t;
      dot([x + (rand() - .5) * scatter, y + (rand() - .5) * scatter],
        .002 + .01 * rand(), t < .24 ? m.ice : rand() < .5 ? m.aqua : m.blue, .013 + j * .00017);
    }
  }
}

function projection(k: DamperKit) {
  const { m, g } = k;
  // The full-height interactive wall is a chord. Solid returns close
  // the wedge against two adjoining lining bays, outside the aisle.
  const f = shifted(bay(112.5, 12.78), 0, 1.485, 0);
  const w = 9.11;
  panel(g, f, [w + .19, 3.41, .271], [0, .238, -.234], m.black);
  for (const side of [-1, 1]) panel(g, f, [.085, 3.405, .346], [side * (w / 2 + .069), .238, -.167], m.basalt);
  const { trace, dot, rand } = canvas(k, f, w, 2.786, m.russet);
  for (let i = 0; i < 48; i++) {
    const a = tau * i / 48, z = .001 + i * .00015;
    const p = (t: number): Point => {
      const x = w * (t - .5) * .992;
      const u = x + .69;
      const v = .55 * Math.sin(a + 1.64 * t) + .18 * Math.sin(a * 3 + t * 5);
      const wake = .745 * Math.exp(-u * u * .47) * Math.cos(1.76 * u + a * 1.85);
      return [x, .13 * Math.sin(.96 * u - .8) + v + wake];
    };
    const width = .0032 + rand() * .0078;
    trace(41, p, t => width * (1.14 + .6 * Math.cos(6.47 * t + a)),
      t => i % 3 !== 1 ? m.rust : t > .32 && t < .57 && i % 4 === 0 ? m.yellow : m.amber, z);
    for (let j = 0; j < 18; j++) {
      const [x, y] = p(rand());
      dot([x, y + (rand() - .5) * .363], .003 + .014 * rand(),
        i % 5 === 2 ? m.yellow : i % 2 === 0 ? m.amber : m.rust, .013 + .00012 * j);
    }
  }
  for (let i = 0; i < 19; i++) {
    const r = .245 + i * .106;
    const p = (t: number): Point => {
      const a = tau * t;
      return [-.688 + r * .688 * Math.cos(a), .087 + r * Math.sin(a) + .08 * Math.sin(7 * a + r * 2)];
    };
    trace(48, p, () => .0036, t => i % 3 === 1 ? m.rust : t < .33 ? m.yellow : m.amber, .009 + .00016 * i);
  }
}

function touchPanel(k: DamperKit, angle: number, nature: boolean) {
  const { m, g, text } = k, f = bay(angle, 13.5);
  const screen = shifted(f, .714, 1.463, 0);
  panel(g, f, [4.8, 2.374, .115], [0, 1.51, -.107], m.black);
  const { rect, trace } = canvas(k, screen, 1.91, 1.072, m.navy);
  rect(0, .464, 1.895, .101, .001, m.blue);
  rect(-.72, -.025, .377, .71, .002, m.blue);
  rect(-.72, -.17, .368, .21, .003, m.aqua);
  rect(.727, -.461, .327, .058, .004, m.blue);
  rect(.412, -.461, .241, .058, .004, m.aqua);
  for (const i of [-1, 0, 1]) {
    k.disc(screen, -.826, .189 + .048 * i, .006, .013, m.ice, 6);
    rect(-.673, .189 + .048 * i, .18, .009, .006, m.aqua);
  }
  if (nature) {
    // The bilingual caption is visible to the left of the original screen.
    // Construct just the two printed ideographs absent from the sign font.
    let layer = -.045;
    const stroke = (a: number, b: number, c: number, d: number) => {
      const v = .0081 / Math.hypot(c - a, d - b), u = (b - d) * v, h = (c - a) * v;
      layer += .0003;
      k.lines(m.white).quad(f(a - u, b - h, layer), f(c - u, d - h, layer),
        f(c + u, d + h, layer), f(a + u, b + h, layer));
    };
    for (const y of [1.899, 2.022]) stroke(-1.948, y, -1.69, y);
    for (const u of [-1.878, -1.759]) stroke(u, 2.094, u, 1.898);
    stroke(-1.864, 1.869, -1.939, 1.807);
    stroke(-1.766, 1.869, -1.7, 1.807);
    stroke(-1.51, 2.094, -1.51, 1.818);
    stroke(-1.599, 2.071, -1.643, 1.974);
    for (const [y, span] of [[2.018, .104], [1.923, .101], [1.818, .133]])
      stroke(-1.51 - span, y, -1.51 + span, y);
    text(f, 'RISING WITH NATURE', [-1.305, 1.494, -.044], 1.314, .122, m.white);
    text(f, '120', [-1.762, 1.125, -.044], .379, .158, m.aqua);
    k.disc(f, -1.505, 1.177, -.044, .029, m.aqua);
    k.disc(f, -1.505, 1.177, -.041, .017, m.black);
    for (let i = 0; i < 14; i++) {
      const phase = .45 * i;
      trace(22, t => [-.445 + t * 1.249, .042 + .078 * Math.sin(t * 6 + phase) + (i - 7) * (.035 + .048 * t)],
        () => .003, () => i % 4 === 1 ? m.aqua : m.blue, .003 + .00025 * i);
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 7;
      trace(10, u => [.166 + (.11 - .06 * u) * Math.cos(t * tau + 2.094 * u), -.313 + .636 * u],
        () => .004, () => i % 2 ? m.white : m.aqua, .008 + i * .00025);
    }
  } else {
    text(f, 'TUNED MASS', [-1.298, 1.866, -.044], 1.354, .164, m.white);
    text(f, 'DAMPER', [-1.532, 1.603, -.044], .887, .164, m.white);
    text(f, '1000 T', [-1.567, 1.093, -.044], .818, .177, m.amber);
    for (let i = 0; i < 8; i++) {
      const a = tau * i / 8;
      trace(1, t => [.127 + (.217 + .117 * t) * Math.cos(a), (.217 + .117 * t) * Math.sin(a)],
        () => .014, () => m.amber, .004);
      k.disc(screen, .127 + .34 * Math.cos(a), .34 * Math.sin(a), .006, .026, m.aqua, 8);
    }
    for (const r of [.066, .215, .279, .358])
      trace(40, u => [.127 + r * Math.cos(tau * u), r * Math.sin(tau * u)], () => .005, () => m.white, .008);
  }
  for (const d of [-1, 1]) {
    trace(2, t => [d * (.906 + .025 * Math.sin(Math.PI * t)), .049 - .098 * t],
      () => .006, () => m.white, .01);
  }
}

export function windGallery(k: DamperKit) {
  wind(k);
  projection(k);
  touchPanel(k, 157.5, true);
  touchPanel(k, 225, false);
}
