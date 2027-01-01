import { LatheGeometry, SphereGeometry, Vector2 } from 'three';
import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { sheet } from './space-shanghai-residential';
import { stoneArch } from './space-shanghai-banks31-shiliupu-pujiang-stone';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function gatehouse(k: Street) {
  const limestone = k.add(exteriorFinish(k.finish('Gate limestone', 0xdfd4c3, .054, .666, .056), 'ashlar'));
  const brass = k.add(k.finish('Burnished brass', 0xc19a55, .509, .311, .264));
  return { ...k, limestone, brass };
}

type House = ReturnType<typeof gatehouse>;

// Low rectangular guard room surmounted by a round lantern and a
// pierced gilded crown. The opening to the right is the vehicle lane.
function lantern(k: House, f: Face) {
  const { limestone, dark, brass } = k;
  k.pavingBlock(f, limestone, 0, 4.868, 0, 3.856, 3.793);
  box(f, limestone, 0, 4.921, 0, 4.136, .368, 4.022);
  box(f, k.roof, 0, 5.086, 0, 4.257, .131, 4.148);
  const facade = shift(f, 0, 1.901);
  const h = 3.062;
  sheet(k.lobby, facade, .27, h, -.833, .833, .143, 0, 0, 2, 1);
  stoneArch(k, facade, 0, h, .833);
  for (const s of [-1, 1]) {
    const u = 1.321 * s;
    box(facade, limestone, u, 2.384, .104, .267, 4.827, .351);
    box(facade, limestone, u, .632, .117, .394, .977, .429);
    box(facade, limestone, u, 3.068, .183, .468, .168, .448);
    const side = shift(f, s * 1.932, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    sheet(k.lobby, side, 1.161, h, -1.241, 1.241, .029, 0, 0, 3, 1);
    box(side, dark, 0, 1.134, .053, 2.527, .125, .274);
  }
  for (let j = -1; j < 2; j++) box(facade, dark, j * .721, 1.823, .173, .081, 2.607, .109);
  for (let j = 0; j < 10; j++) {
    const a = j * Math.PI / 5;
    const x = 1.465 * Math.cos(a), d = 1.465 * Math.sin(a);
    limestone.strut(f(x, 5.118, d), f(x, 5.942, d), .217, 6);
  }
  limestone.strut(f(0, 5.784), f(0, 6.031), 3.773, 24);
  const disc = (i: number, y: number) => f(1.884 * Math.cos(i * Math.PI / 12),
    y, 1.884 * Math.sin(i * Math.PI / 12));
  for (let i = 0; i < 24; i++) {
    limestone.triangle(f(0, 5.784), disc(i, 5.784), disc(i + 1, 5.784));
    limestone.triangle(f(0, 6.031), disc(i + 1, 6.031), disc(i, 6.031));
  }
  dark.strut(f(0, 5.861), f(0, 5.937), 3.794, 24);
  k.g.add(new SphereGeometry(1.369, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .934, 1),
    brass.material, f(0, 5.908));
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6;
    const point = (turn: number, r: number, y: number) => f(r * Math.cos(a + turn), y, r * Math.sin(a + turn));
    dark.chain([point(-.212, 1.584, 5.964), point(-.131, 1.833, 6.39),
      point(0, 2.027, 6.591), point(.131, 1.833, 6.39), point(.212, 1.584, 5.964)], .082);
    brass.strut(point(0, 1.539, 5.971), point(0, 2.035, 6.596), .089);
  }
}

function vehicleGate(k: House, f: Face) {
  const { limestone, roof, dark, brass, frame } = k;
  lantern(k, shift(f, -5.717, 0));
  const left = -4.854, right = 4.662;
  const edge = (i: number, y: number, d: number) => {
    const q = i / 18;
    return f(left + (right - left) * q, y, d - 3.178 * q * (1 - q));
  };
  const lo = 5.263, hi = 6.204, inner = -1.348, outer = .836;
  for (let j = 0; j < 18; j++) {
    const p = (y: number, d: number) => edge(j, y, d);
    const q = (y: number, d: number) => edge(j + 1, y, d);
    limestone.quad(p(lo, outer), q(lo, outer), q(hi, outer), p(hi, outer));
    limestone.quad(q(lo, inner), p(lo, inner), p(hi, inner), q(hi, inner));
    roof.quad(p(lo, inner), q(lo, inner), q(lo, outer), p(lo, outer));
    roof.quad(p(hi, outer), q(hi, outer), q(hi, inner), p(hi, inner));
    for (const y of [lo, hi]) frame.strut(p(y, outer), q(y, outer), .1);
  }
  box(f, limestone, 5.267, 5.756, -.211, 1.782, 1.131, 2.489);
  k.pavingBlock(f, limestone, 5.224, 1.209, -.217, 1.74, 2.429);
  for (const x of [4.808, 5.639]) for (const d of [-.816, .383]) {
    limestone.strut(f(x, 1.183, d), f(x, 5.327, d), .434, 10);
    for (const [y, r] of [[1.212, .592], [1.349, .484], [4.89, .546], [5.025, .642], [5.145, .712]])
      limestone.strut(f(x, y, d), f(x, y + .143, d), r, 8);
  }
  const signal = k.add(k.finish('Red traffic enamel', 0xa43935, .263, .463, .087));
  limestone.strut(f(-.069, 2.877, 2.127), f(.46, 2.877, 2.127), .153);
  for (const s of [-1, 1]) {
    const x = .197 + 2.05 * s;
    const gate = shift(f, x, 2.127);
    for (let j = 0; j < 8; j++) {
      const u = (j - 3.5) * .46;
      (j % 2 === 0 ? signal : limestone).strut(gate(u - .231, 2.877), gate(u + .231, 2.877), .137);
    }
    const stop = shift(gate, 1.905 * s, 0);
    k.pavingBlock(stop, dark, 0, .317, 0, .348, .415);
    for (let j = 0; j < 6; j++)
      (j % 2 === 0 ? signal : limestone).strut(stop(0, foot + j * .451), stop(0, foot + (j + 1) * .451 + .028), .152);
    limestone.strut(stop(0, 2.867), gate(1.827 * s, 2.879), .137);
    k.pavingBlock(f, dark, x + s * 1.892, 1.142, -1.169, .294, .383);
    box(f, brass, x + s * 1.892, .843, -.962, .233, .362, .056);
    box(f, dark, x + s * 1.872, 1.028, -1.124, .171, .219, .338);
    box(f, dark, x + s * 1.771, 1.492, -1.124, .194, .863, .227);
    box(f, brass, x + s * 1.771, 1.881, -.973, .342, .224, .189);
    box(f, k.warm, x + s * 1.771, 1.879, -.871, .218, .146, .062);
  }
}

function westGate(k: House, f: Face) {
  const { limestone, dark, brass } = k;
  const profile = [[.457, .076], [.381, .247], [.221, .332], [.157, .653],
    [.312, .856], [.644, .993], [.924, 1.417], [.921, 1.482], [.816, 1.496], [.358, 1.058]];
  k.g.add(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 16), limestone.material,
    f(-1.676, foot - .086, 2.581));
  for (const s of [-1, 1]) {
    const x = 3.116 * s;
    k.pavingBlock(f, limestone, x, 4.052, 0, 1.151, 1.357);
    box(f, limestone, x, 4.061, 0, 1.411, .203, 1.598);
    box(f, k.roof, x, 4.212, 0, 1.506, .109, 1.778);
    const g = shift(f, 2.678 * s, .438, .194 * s);
    const u = -1.289 * s;
    for (const y of [.282, .66, 3.449, 3.769]) box(g, dark, u, y, 0, 2.673, .092, .133);
    for (let j = -6; j <= 6; j++) box(g, dark, u + j * .213, 2.046, 0, .038, 3.51, .086);
    for (let j = -5; j <= 5; j++) {
      const v = u + j * .213;
      brass.chain([g(v - .211, 2.493, .075), g(v, 2.731, .075), g(v + .211, 2.493, .075)], .031);
    }
    const x0 = x + 3.684 * s;
    k.pavingBlock(f, limestone, x0, 1.946, -.116, 6.374, .833);
    box(f, k.roof, x0, 1.951, -.116, 6.51, .128, .984);
    box(f, dark, x0, 1.457, .351, 3.548, .814, .159);
    k.sign(f, brass, s > 0 ? '浦江公馆' : '中华路168弄', x0, 1.437, .446, 3.171, .494);
  }
}

export const pujiangEntries = street('shiliupuPujiangEast', 'shiliupuPujiangEntries',
  [447024804, 447024806], [-386.275, 3225.429], kit => {
    const k = gatehouse(kit);
    vehicleGate(k, shift(k.f, 64.872, -6.861, -.348));
    westGate(k, shift(k.f, -26.791, -25.729, 1.221));
  }, [-420, 3254, 0]);
