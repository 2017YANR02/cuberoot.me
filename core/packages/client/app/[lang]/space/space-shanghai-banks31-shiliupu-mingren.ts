import { between, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { office } from './space-shanghai-banks31-shiliupu-kit';
import {
  gardenFace, sideWindows, storey, streetFace, transfer, type Mingren,
} from './space-shanghai-banks31-shiliupu-mingren-facades';

function passage(k: Mingren, plan: Plan, f: Face) {
  const { pier, dark, porcelain, frame, lobby, warm } = k;
  const [a, b, c, d] = plan;
  const w = length(a, b);
  const slice = (start: number, end: number): Plan => [
    between(a, b, start), between(a, b, end), between(d, c, end), between(d, c, start),
  ];
  // A pair of real openings runs through the transfer floor. Each lintel
  // has two chamfered returns and a separate row of recessed downlights.
  const offset = 3.486, half = 2.776, head = 4.915;
  const gap = (offset + half) / w, inner = (offset - half) / w;
  k.foundation(plan, .197, k.roof);
  for (const part of [slice(0, .5 - gap), slice(.5 - inner, .5 + inner), slice(.5 + gap, 1)])
    k.slab(part, .169, head - .169, pier);
  k.slab(plan, head, k.parapet - head, pier);
  for (const s of [-1, 1]) {
    const x = s * offset;
    for (const t of [-1, 1]) {
      const outer = x + half * t;
      const corner = outer - t * .41;
      const a = f(outer, head - .41, .052), b = f(corner, head, .052);
      const c = f(corner, head, -15.047), d = f(outer, head - .41, -15.047);
      const front = f(outer, head, .052), back = f(outer, head, -15.047);
      if (t < 0) {
        porcelain.triangle(a, b, front);
        porcelain.triangle(back, c, d);
        porcelain.quad(a, d, c, b);
      } else {
        porcelain.triangle(front, b, a);
        porcelain.triangle(d, c, back);
        porcelain.quad(a, b, c, d);
      }
    }
    for (let j = 0; j < 5; j++) {
      const d = -1.286 - j * 3.089;
      box(f, dark, x, head - .042, d, 4.786, .129, .279);
      box(f, warm, x, head - .104, d, 2.927, .036, .183);
    }
    for (const [u, w] of [[10.853, 6.832], [20.416, 5.638], [27.714, 5.219]]) {
      sheet(lobby, f, .791, 4.72, u * s - w / 2, u * s + w / 2, .063, 0, 0, 4, 1);
      box(f, pier, u * s, 4.963, .356, w + .471, .371, .823);
      for (const v of [-1, 0, 1]) cap(f, frame, u * s + v * w / 4, 2.719, .088, .108, 3.985, .155);
    }
    box(f, porcelain, 16.298 * s, 3.164, .587, 2.027, 6.089, 1.264);
    box(f, pier, s * 18.704, .451, .183, w / 2 - 6.131, .573, .423);
  }
}

function entrances(k: Mingren, f: Face) {
  const { porcelain, dark, warm, frame } = k;
  for (const s of [-1, 1]) {
    const u = 15.427 * s;
    box(f, porcelain, u, 3.196, .551, 6.193, 6.099, 1.334);
    k.entrance(f, u, 1.216, 5.354);
    box(f, dark, u, 4.035, 2.54, 6.684, .326, 3.193);
    box(f, frame, u, 4.17, 2.643, 6.703, .126, 3.176);
    box(f, warm, u, 3.876, 3.784, 5.688, .068, .112);
    for (const dx of [-2.704, 2.704])
      frame.strut(f(u + dx, 5.652, 1.152), f(u + dx, 4.199, 3.797), .088, 6);
    for (const x of [8.944, 22.766, 27.328]) {
      sheet(k.lobby, f, .867, 4.369, x * s - 1.849, x * s + 1.849, .048, 0, 0, 3, 1);
      box(f, k.pier, x * s, .796, .072, 3.944, .168, .279);
    }
  }
}

function headhouses(k: Mingren, f: Face) {
  const { pier, frame, plant, roof, dark, porcelain, parapet: y } = k;
  for (const s of [-1, 1]) {
    const x = 15.427 * s;
    box(f, pier, x, y + 1.936, -3.271, 8.564, 4.006, 9.106);
    box(f, roof, x - .384 * s, y + 4.016, -3.219, 7.783, .583, 7.549);
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 1.43;
      sheet(plant, f, y + .523, y + 2.902, u - .581, u + .581, 1.337);
      box(f, frame, u, y + .491, 1.414, 1.26, .089, .253);
    }
    // Rectangular open crown, wider than the service box underneath.
    for (const t of [-1, 1]) {
      box(f, porcelain, x + t * 6.153, y + 3.528, -3.581, .351, .437, 12.546);
      box(f, porcelain, x, y + 3.525, -3.581 + t * 6.112, 12.69, .409, .317);
      for (const d of [-.743, -8.621])
        box(f, frame, x + t * 5.398, y + 1.663, d, .266, 3.727, .287);
    }
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 2.699;
      box(f, frame, u, y + 3.542, -3.574, .188, .209, 12.169);
      if (Math.abs(i) === 2)
        frame.strut(f(u, y + .479, -.758), f(u, y + 3.491, 2.251), .141);
    }
    box(f, dark, x, y + 4.34, -3.415, 5.621, .133, 4.463);
    for (let j = -2; j <= 2; j++) box(f, frame, x, y + 4.422, -3.415 + j * .824, 5.878, .121, .119);
    k.cooling(f, s * 4.813, -7.441, y + .107, 2, 3.693);
    box(f, pier, s * 26.372, y + .839, -7.42, 6.813, 1.738, 7.816);
    box(f, roof, s * 26.372, y + 1.742, -7.42, 7.31, .298, 8.236);
  }
}

function slabTower(key: string, way: number, anchor: Point, floors: 31 | 32): ShanghaiSite {
  return {
    key, ways: [way],
    build(lots, material, font) {
      const base = office(key, anchor, lots, material, font, 0xd2cdc0, 0x5b6d71);
      const porcelain = base.add(base.finish('Pale stair piers', 0xd3dce0, .061, .617, .069));
      const flat = base.add(curtain(base.finish('Window bays', 0x62767a, .235, .257, .001), 'apartment'));
      const count = floors - 2;
      const k: Mingren = { ...base, flat, porcelain, count, parapet: transfer + count * storey };
      const plan = k.outline(way);
      const [a, b, c, d] = plan;
      const south = front(b, a), north = front(d, c);
      passage(k, plan, south);
      entrances(k, north);
      gardenFace(k, south, way % 10);
      streetFace(k, north, length(c, d));
      sideWindows(k, front(c, b), length(b, c));
      sideWindows(k, front(a, d), length(d, a));
      k.slab(plan, k.parapet - .085, .237, k.roof);
      headhouses(k, north);
      return k.complete();
    },
  };
}

export const mingrenTowers = [
  slabTower('shiliupuMingrenNorth', 1333613415, [-509.35, 2970.65], 31),
  slabTower('shiliupuMingrenCenter', 1333613416, [-481.05, 3023.85], 32),
  slabTower('shiliupuMingrenSouth', 1333613417, [-446.35, 3083.5], 32),
];
