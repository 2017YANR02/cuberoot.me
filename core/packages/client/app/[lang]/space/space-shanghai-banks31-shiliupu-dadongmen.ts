import { front, length, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { elevation } from './space-shanghai-banks31-shiliupu-dadongmen-flats';
import { beam, first, housing, plots, roof, walls, type Housing } from './space-shanghai-banks31-shiliupu-dadongmen-kit';

function entrance(k: Housing, g: Face, w: number, shallow: boolean) {
  const { frame, dark, enamel, lintel, plant, warm } = k;
  const half = Math.min(1.491, w * .469), depth = shallow ? 1.634 : 2.358;
  k.pavingBlock(g, lintel, 0, .334, .416 * depth, w, depth + .133);
  k.pavingBlock(g, k.pier, 0, .241, .989 * depth, w + .121, .409);
  sheet(k.lobby, g, .363, 2.811, -half, half, .096, 0, 0, 4, 1);
  box(g, dark, 0, 2.801, .105, 2 * half + .13, .157, .215);
  for (const t of [-1, 1]) {
    const x = half * t;
    box(g, lintel, x, 1.582, .135, .29, 2.897, .322);
    box(g, plant, x, .534, .176, .337, .66, .384);
    box(g, frame, .364 * x, 1.508, .187, .078, 2.393, .142);
    frame.strut(g(.083 * t, .98, .278), g(.083 * t, 1.45, .278), .051);
    dark.strut(g(x, 2.252, .288), g(x, 2.931, depth - .314), .063);
  }
  box(g, enamel, 0, 3.046, depth * .456, w + .287, .229, depth + .194);
  box(g, k.louvres, 0, 3.108, depth * .461, w + .365, .192, depth + .241);
  box(g, warm, 0, 2.889, depth * .489, 1.17, .091, .158);
}

function ground(k: Housing, f: Face, w: number, i: number) {
  const { frame, dark, pier, lobby, lintel } = k;
  const west = k.site.plan === 'west';
  const n = Math.max(1, Math.round(w / 3.624)), step = w / n;
  const shops = k.site.plan === 'south' && (i === 0 || i === 2 || i === 3);
  box(f, lintel, 0, .37, .034, w - .032, .753, .201);
  box(f, pier, 0, first - .162, .061, w + .028, .219, .257);
  for (let j = 0; j < n; j++) {
    const door = west ? i === 0 && (j === 2 || j === 5) : i === 3 && j === 1;
    const x = step * (j + .5 - n / 2), g = shift(f, x, 0), h = step * (shops ? .444 : .279);
    if (door) {
      entrance(k, g, step, west);
      continue;
    }
    const low = shops ? .377 : 1.053, high = shops ? 2.847 : 2.638;
    sheet(lobby, g, low, high, -h, h, .165, 0, 0, 4, 1);
    box(g, dark, 0, high + .062, .077, 2 * h + .267, .136, .231);
    sheet(frame, g, high - .434, high - .364, -h, h, .207);
    for (const t of [-1, 0, 1]) box(g, frame, t * h, (high + low) / 2, .163, .074, high - low, .168);
    if (!shops) {
      for (let t = -4; t <= 4; t++) {
        const u = t * .215 * h;
        sheet(dark, g, low, high - .369, u - .022, u + .022, .224);
      }
      box(g, frame, 0, low + .073, .167, h * 2 + .097, .068, .182);
    } else {
      const m = j % 2 ? k.louvres : k.lintel;
      box(g, m, 0, 3.116, .156, step, .502, .408);
      box(g, pier, -step * .479, 1.671, .186, .212, 3.23, .419);
      box(g, dark, 0, 2.753, .477, step - .163, .138, 1.082);
      box(g, k.warm, 0, 2.692, .686, step * .65, .073, .129);
    }
  }
}

function parapet(k: Housing, f: Face, w: number) {
  box(f, k.lintel, 0, roof + .15, -.076, w + .073, .348, .245);
  box(f, k.enamel, 0, roof + .325, -.06, w + .157, .115, .342);
}

function rooftop(k: Housing) {
  const { site, p, frame, pier, dark } = k;
  const west = site.plan === 'west', north = site.plan === 'north';
  const f = front(p[1], p[0]);
  k.slab(p, roof - .008, .093, k.roof);
  for (const x of west ? [-6.71, 5.241] : [north ? 2.711 : 1.987]) {
    const g = shift(f, x, west ? -5.966 : -8.157);
    box(g, pier, 0, roof + .956, 0, 3.193, 1.844, 3.71);
    box(g, k.roof, 0, roof + 1.924, 0, 3.537, .159, 4.01);
    box(g, dark, -.314, roof + .873, 1.876, .881, 1.572, .083);
    box(g, k.plant, -.319, roof + .833, 1.928, .769, 1.454, .06);
    for (const s of [-1, 1]) {
      const u = 1.261 * s;
      frame.strut(g(u, roof + 1.816, .72), g(u, roof + 2.379, .72), .036, 6);
      frame.strut(g(u, roof + 2.362, .72), g(u, roof + 2.362, -.793), .038, 6);
    }
  }
  if (west) return;
  for (let i = 0; i < 3; i++) {
    const x = (north ? 10.279 : 9.352) + i * 1.581;
    box(f, frame, x, roof + .372, -12.373, 1.245, .59, 2.281);
    box(f, k.dark, x, roof + .699, -12.373, 1.082, .103, 1.898);
    for (const t of [-1, 0, 1]) box(f, frame, x, roof + .766, -12.373 + .49 * t, 1.236, .063, .076);
  }
}

export const shiliupuDadongmenSites: ShanghaiSite[] = plots.map(site => ({
  key: site.key, ways: [site.way],
  build(lots, material, font) {
    const k = housing(site, lots, material, font);
    walls(k);
    const { p, base } = k;
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length, low = front(base[j], base[i]), high = front(p[j], p[i]);
      const a = length(base[i], base[j]), b = length(p[i], p[j]);
      ground(k, low, a, i);
      elevation(k, low, a, high, b, i);
      parapet(k, high, b);
      box(high, k.pier, 0, beam + .049, .031, b + .031, .092, .173);
    }
    rooftop(k);
    return k.complete();
  },
}));
