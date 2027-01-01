import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { floor, podium, type Pujiang } from './space-shanghai-banks31-shiliupu-pujiang-kit';

export function stoneArch(k: Pick<Pujiang, 'limestone' | 'dark' | 'lobby'>, f: Face, x: number, y: number, r: number) {
  const { limestone, dark, lobby } = k;
  const edge = (j: number, w: number, d: number) => {
    const a = j * Math.PI / 8;
    return f(x + w * Math.cos(a), y + w * Math.sin(a), d);
  };
  for (let i = 0; i < 8; i++) {
    const a = edge(i, r, .143), b = edge(i + 1, r, .143);
    const u = (j: number) => 1.5 + 1.459 * Math.cos(j * Math.PI / 8);
    const v = (j: number) => .058 + .868 * Math.sin(j * Math.PI / 8);
    lobby.triangle(f(x, y, .143), a, b, 1.5, .058, u(i), v(i), u(i + 1), v(i + 1));
    dark.quad(a, edge(i, r + .04, .346), edge(i + 1, r + .04, .346), b);
    limestone.quad(edge(i, r, .354), edge(i, r + .187, .354),
      edge(i + 1, r + .187, .354), edge(i + 1, r, .354));
    if (i > 0 && i % 2 === 0) dark.strut(f(x, y, .206), edge(i, r, .208), .048);
  }
  sheet(dark, f, y - .057, y + .061, x - r, x + r, .281);
  sheet(dark, f, y, y + r, x - .057, x + .057, .206);
  limestone.quad(f(x - .114, y + r - .112, .379), f(x + .114, y + r - .112, .379),
    f(x + .217, y + r + .243, .391), f(x - .217, y + r + .243, .391));
}

function pier(k: Pujiang, f: Face, u: number) {
  const { limestone, warm, dark } = k;
  box(f, limestone, u, 4.196, .147, .659, 8.463, .384);
  box(f, limestone, u, .482, .211, .901, .784, .501);
  box(f, limestone, u, 6.379, .277, .93, .192, .507);
  box(f, limestone, u, 7.884, .307, .891, .214, .547);
  for (const s of [-1, 1]) {
    const x = u + s * .243;
    box(f, limestone, x, 6.951, .382, .108, .836, .182);
    const a = (i: number, r: number) => f(x + r * Math.cos(i * Math.PI / 4),
      7.51 + r * Math.sin(i * Math.PI / 4), .495);
    for (let j = 0; j < 8; j++) k.roof.quad(a(j, .067), a(j, .18), a(j + 1, .18), a(j + 1, .067));
  }
  box(f, limestone, u, 6.915, .403, .179, 1.05, .274);
  box(f, dark, u, 3.214, .451, .261, .922, .292);
  box(f, warm, u, 3.214, .499, .173, .721, .289);
}

function retail(k: Pujiang, f: Face, w: number) {
  const { dark, frame, lobby, glass } = k;
  const count = Math.max(2, Math.round(w / 4.231));
  const pitch = (w - 1.38) / count;
  const r = Math.min(1.625, .368 * pitch);
  for (let j = 0; j <= count; j++) {
    const u = (j - count / 2) * pitch;
    pier(k, f, u);
    if (j === count) break;
    const x = u + pitch * .5;
    const left = u + .331, right = u + pitch - .331;
    sheet(glass, f, .273, 3.569, left, right, .125, 0, 0, 3, 1);
    k.pavingBlock(f, k.limestone, x, .252, .284, right - left + .058, .606);
    sheet(dark, f, 3.526, 4.404, left, right, .262);
    for (let i = 1; i < 16; i++) {
      const p = left + i * (right - left) / 16;
      sheet(k.roof, f, 3.594, 4.338, p - .035, p + .035, .307);
    }
    sheet(lobby, f, 4.589, 6.324, x - r, x + r, .143, 0, 0, 2, 1);
    stoneArch(k, f, x, 6.324, r);
    sheet(dark, f, 4.56, 6.329, x - .054, x + .054, .217);
    for (const s of [-1, 1]) {
      box(f, dark, x + s * .704, 1.844, .213, .072, 3.349, .096);
      const handle = (d: number, y: number) => f(x + s * .134, y, d);
      frame.chain([handle(.114, 1.051), handle(.276, 1.051), handle(.276, 1.821), handle(.114, 1.821)], .038);
    }
  }
}

export function base(k: Pujiang, f: Face, w: number, side: number) {
  const { dark, limestone, lobby, roof } = k;
  const shops = k.shops.includes(side);
  const narrow = side === 0 && k.way === 447024816 || side === 2 && k.way === 447024810;
  if (shops) retail(k, f, w);
  else if (!narrow) {
    const n = 2 * Math.floor(w / 8.485) + 1;
    for (let j = 0; j < n; j++) {
      const l = (j / n - .5) * w + .536, r = ((j + 1) / n - .5) * w - .536;
      const access = j === Math.floor(n / 2) && side === 1;
      sheet(lobby, f, access ? .234 : .736, 3.734, l, r, .083, 0, 0, 3, 1);
      sheet(k.glass, f, 4.906, 7.596, l, r, .105, 0, 0, 3, 1);
      sheet(dark, f, 6.637, 6.725, l, r, .171);
      if (access) {
        k.entrance(f, 0, .067, r - l);
        k.canopy(f, 0, .065, r - l + 1.621, 3.893, 2.634, 4);
      }
    }
  }
  const w2 = w + (narrow ? .045 : .201);
  box(f, roof, 0, 4.379, .093, w2, .169, .231);
  box(f, limestone, 0, podium - .64, .163, w2, .173, narrow ? .22 : .622);
  box(f, limestone, 0, podium - .108, .133, w2, .291, narrow ? .184 : 1.214);
  box(f, limestone, 0, k.parapet + .411, -.157, w + .106, .991, .441);
  box(f, roof, 0, k.parapet + .932, -.147, w + .149, .131, .588);
}

export function colonnade(k: Pujiang, f: Face, w: number) {
  const { limestone, dark, parapet } = k;
  const y = parapet - floor;
  const span = w * .717;
  const d = 1.343;
  sheet(dark, f, y, parapet + .129, -span / 2, span / 2, d);
  box(f, limestone, 0, y + .021, .693, span + .411, .408, 1.412);
  for (let j = -6; j <= 6; j++) {
    const x = span * j / 12;
    box(f, limestone, x, y + floor / 2, d, .535, floor, .388);
  }
  box(f, limestone, 0, parapet + .583, .254, span + .755, 1.238, 2.622);
  box(f, limestone, 0, parapet + .156, .288, 3.062, 5.441, 2.963);
  box(f, limestone, 0, parapet + 2.916, .341, 3.475, .261, 3.184);
  const edge = (j: number, r: number) =>
    f(r * Math.cos(j * Math.PI / 12), parapet + 1.619 + r * Math.sin(j * Math.PI / 12), 1.823);
  for (let j = 0; j < 24; j++) k.roof.quad(edge(j, .604), edge(j, .783), edge(j + 1, .783), edge(j + 1, .604));
}
