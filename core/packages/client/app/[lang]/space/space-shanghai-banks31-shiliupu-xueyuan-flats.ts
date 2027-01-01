import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { neighbourhood, type Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { dongliu, eastRear, eastRow, flats, parcel, westRear, westRow } from './space-shanghai-banks31-shiliupu-xueyuan-plan';
import { redRoof } from './space-shanghai-banks31-shiliupu-xueyuan-roof';
import { brackets, cooler, meter } from './space-shanghai-banks31-shiliupu-xueyuan-services';
import { light, stair } from './space-shanghai-banks31-shiliupu-xueyuan-window';

function balcony(k: Lane, f: Face, w: number, y: number, h: number, depth: number, seal: boolean) {
  const a = w * .5;
  box(f, k.shutter, 0, y + .061, depth / 2, w + .114, .164, depth + .173);
  box(f, k.brick, 0, y + .481, depth, w, .819, .112);
  box(f, k.lime, 0, y + .895, depth, w + .045, .101, .151);
  for (const s of [-1, 1]) {
    box(f, k.lime, s * a, y + .504, depth / 2, .116, .841, depth + .064);
    if (!seal) continue;
    const side = shift(f, s * a, depth / 2, -s * Math.PI / 2);
    sheet(k.glass, side, y + .864, y + h, -depth / 2, depth / 2, 0);
    cap(f, k.frame, a * s, y + (h + .846) / 2, depth, .083, h - .716, .094);
  }
  if (seal) {
    sheet(k.glass, f, y + .94, y + h, -a, a, depth + .021, 0, 0, 4, 1);
    for (const i of [-1, 0, 1]) {
      const u = w * i * .25;
      sheet(k.frame, f, y + .947, y + h, u - .027, u + .027, depth + .049);
    }
    sheet(k.frame, f, y + h - .491, y + h - .424, -a, a, depth + .053);
    sheet(k.frame, f, y + 1.007, y + 1.091, -a, a, depth + .053);
  } else {
    light(k, f, w * .694, y, false, 3, false);
    for (let i = -5; i <= 5; i++) {
      const u = w * .091 * i;
      sheet(k.iron, f, y + .92, y + 1.161, u - .021, u + .021, depth + .027);
    }
    box(f, k.iron, 0, y + 1.156, depth, w + .043, .054, .077);
    for (const u of [-a, a]) k.frame.strut(f(u, y + 2.161, 0), f(u, y + 2.485, depth), .042);
    k.frame.strut(f(-a, y + 2.485, depth), f(a, y + 2.485, depth), .044);
  }
}

type Block = typeof eastRow;
type Aspect = 'south' | 'north' | 'end' | 'landing' | 'blind';

function elevate(k: Lane, plot: Block, f: Face, w: number, side: Aspect, eave: number, i: number) {
  const { levels } = plot;
  const pitch = (eave - .103) / levels;
  const seed = plot.way % 79 + i * 17;
  const n = Math.max(1, Math.round(w / (side === 'end' ? 4.683 : 3.607)));
  const step = w / n;
  box(f, k.brick, 0, .315, .022, w, .927, .117);
  box(f, k.shutter, 0, .791, .047, w + .038, .086, .151);
  for (let j = 1; j <= levels; j++)
    box(f, j === levels ? k.lime : k.shutter, 0, j * pitch + .049, .025, w + .021, .131, .147);
  if (side === 'blind') return;
  if (side === 'landing') {
    stair(k, f, 2.289, pitch, levels, eave);
    return;
  }
  for (let j = 0; j < n; j++) {
    const g = shift(f, step * (j + .5 - n / 2), 0);
    if (side === 'north' && plot !== westRear && (j === Math.floor(n / 4) || (n > 8 && j === n - 3))) {
      stair(k, g, 2.196, pitch, levels, eave);
      meter(k, shift(g, 1.314, 0), 2.817);
      continue;
    }
    const living = side === 'south' && (j + (i ? 1 : 0)) % 3 === 1;
    const utility = side === 'north' && j % 2 === 0;
    const depth = plot === dongliu ? .482 : plot === eastRear ? .827 : 1.029;
    const sw = Math.min(2.787, .826 * step);
    for (let l = 0; l < levels; l++) {
      const y = .103 + l * pitch, m = seed + j * 33 + l * 7;
      if (living && l > 0) balcony(k, g, sw, y, pitch, depth, m % 5 !== 1);
      else {
        const width = side === 'end' ? 1.174 : utility ? 1.288 : 1.84;
        light(k, g, width, y, utility, m, !l || (l === 1 && m % 3 === 1));
        if (l > 0 && (m % 5 === 1 || m % 7 === 2))
          cooler(k, shift(g, -.264, 0), y + .143, l < 3);
        if (l < 3 && m % 5 === 1) brackets(k, g, width + .19, y + 2.593);
      }
    }
    if (living) {
      box(g, k.shutter, 0, eave + .051, depth * .493, sw + .208, .143, depth + .252);
      box(g, k.roof, 0, eave + .13, depth * .493, sw + .247, .051, depth + .266);
    }
    if (j % 3 === 0) {
      if (side === 'end') meter(k, shift(g, -step * .308, 0), 2.732);
      const u = step * .423;
      k.roof.chain([g(u, .156, .293), g(u, .429, .194), g(u, eave - .233, .194),
        g(u, eave, .064)], .106, 6);
      for (let l = 0; l < levels; l++) cap(g, k.iron, u, l * pitch + 1.572, .143, .143, .063, .197);
    }
  }
}

function wrap(k: Lane, plot: Block, p: Plan, eave: number) {
  const split = plot === eastRow || plot === eastRear;
  const notched = plot === westRear;
  const sides: Aspect[] = notched
    ? ['end', 'north', 'blind', 'landing', 'blind', 'north', 'blind', 'landing', 'blind', 'north', 'end', 'south']
    : split ? ['south', 'blind', 'south', 'end', 'north', 'blind', 'north', 'end']
      : ['south', 'end', 'north', 'end'];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    elevate(k, plot, notched ? front(a, b) : front(b, a), length(a, b), sides[i], eave, i);
  }
}

export const xueyuanHomes: ShanghaiSite[] = flats.map(plot => ({
  key: plot.key, ways: [plot.way],
  build(lots, material, font) {
    const { key, pin, way, height, levels } = plot;
    const k = neighbourhood(key, [0, 0, 0], pin, lots, material, font);
    const p: Plan = parcel(plot, lots.get('way/' + way)!.points).map(([x, z]) => [x - pin[0], z - pin[1]]);
    const eave = height - (levels === 6 ? 1.717 : levels === 7 ? 1.939 : 2.114);
    const skin = plot === eastRear || plot === westRow ? k.shutter : k.lime;
    k.foundation(p, eave, skin);
    redRoof(k, p, height, eave);
    wrap(k, plot, p, eave);
    return k.complete();
  },
}));
