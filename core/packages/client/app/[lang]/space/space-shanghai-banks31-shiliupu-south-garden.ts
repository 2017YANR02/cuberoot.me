import {
  between, counterclockwise, front, length, scaled, type Face, type Point,
} from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { grade, office, type Office } from './space-shanghai-banks31-shiliupu-kit';
import { eastGate } from './space-shanghai-banks31-shiliupu-south-gate';

const southern = [293563945, 293563946, 293563947];
const northern = [293563951, 293563952, 293563953];
const lobby = 4.783, pitch = 3.079;

// Flats have three projecting stacks on the brighter face. The grey
// metal cap is separate from the translucent returns of each balustrade.
function balcony(k: Office, bronze: Members, f: Face, x: number, w: number, y: number) {
  const l = x - w / 2, r = x + w / 2, depth = 1.522;
  box(f, k.pier, x, y, .771, w + .155, .222, 1.682);
  const glass = k.clear();
  const low = y + .109, hi = y + 1.158;
  sheet(glass, f, low, hi, l, r, depth);
  glass.quad(f(l, low, .118), f(l, hi, .118), f(l, hi, depth), f(l, low, depth));
  glass.quad(f(r, low, depth), f(r, hi, depth), f(r, hi, .118), f(r, low, .118));
  sheet(bronze, f, hi - .074, hi + .023, l - .043, r + .043, depth + .026);
  sheet(bronze, f, y - .061, y + .071, l - .061, r + .061, 1.622);
}

function endWindows(k: Office, f: Face, span: number, n: number) {
  for (let j = 0; j < n; j++) {
    const y = lobby + pitch * j;
    for (const s of [-1, 1]) {
      const u = span * s * .108;
      sheet(k.glass, f, y + .861, y + 2.513, u - .732, u + .732, .021, 0, 0, 2, 1);
      sheet(k.frame, f, y + .861, y + 2.513, u - .031, u + .031, .05);
    }
    if (j % 3 === 0) box(f, k.pier, 0, y, .056, span + .221, .137, .227);
  }
}

// The open rectangular panels project clear of the window wall. Only
// the short crossbars cast shadows across the gaps in this top frame.
function shade(k: Office, bronze: Members, f: Face, span: number, y: number) {
  const count = Math.max(2, Math.round(span / 4.38));
  box(f, bronze, 0, y, 2.805, span + .746, .531, .495);
  box(f, bronze, 0, y, -.139, span + .226, .521, .627);
  for (let j = 0; j <= count; j++) {
    const x = (j / count - .5) * span;
    box(f, bronze, x, y - .013, 1.341, .468, .503, 3.007);
    if (j < count) {
      box(f, k.frame, x + .184, y - 1.426, .133, .242, 2.58, .272);
      bronze.strut(f(x + .184, y - 2.62, .104), f(x + .184, y - .273, 2.49), .141);
    }
  }
}

function elevation(k: Office, bronze: Members, f: Face, span: number, n: number,
  bay: number, south: boolean, entrance: boolean) {
  const { glass, pier, frame, lobby: hall } = k;
  const half = span / 2 - .179, top = lobby + n * pitch;
  const cols = Math.max(3, Math.round(span / 1.658));
  sheet(hall, f, grade, lobby, -half, half, .034, 0, 0, cols, 1);
  sheet(glass, f, lobby, top, -half, half, .028, 0, 0, cols, n);
  const axes = span > 18 ? 6 : 4;
  for (let j = 0; j <= axes; j++) {
    const x = (j / axes - .5) * span;
    cap(f, j % 2 ? frame : pier, x, (top + lobby) / 2, .067, j % 2 ? .098 : .359, top - lobby, .161);
    if (j === 1 || j === axes - 1) {
      const q = Math.min(span * .072, .981);
      sheet(pier, f, lobby, top, x - q, x + q, .053);
    }
    if (j !== axes && (!entrance || Math.abs(x) > 2.7)) box(f, pier, x, lobby / 2, .123, .563, lobby, .537);
  }
  for (let i = 0; i < n; i++) {
    const y = lobby + i * pitch;
    sheet(pier, f, y - .252, y + (south ? .742 : .931), -span / 2, span / 2, .066);
    sheet(bronze, f, y - .284, y - .171, -span / 2, span / 2, .113);
    if (south) {
      const w = Math.min(5.374, span * .418);
      const x = bay * (half - w / 2 - .337);
      balcony(k, bronze, f, x, w, y);
      if ((i * 7 + bay) % 5 === 1)
        sheet(glass, f, y + .132, y + pitch - .104, x - w / 2, x + w / 2, 1.418, 0, 0, 4, 1);
    }
  }
  box(f, pier, 0, lobby - .175, .124, span + .198, .423, .465);
  if (entrance) {
    k.entrance(f, 0, .082, 4.711);
    box(f, bronze, 0, 3.998, 2.423, 6.245, .272, 4.883);
    box(f, k.warm, 0, 3.854, 4.269, 4.131, .064, .116);
    for (const s of [-1, 1]) box(f, pier, s * 2.78, 2.051, 4.191, .309, 3.816, .308);
  }
  if (south) shade(k, bronze, f, span, top + 2.934);
  else {
    // The shorter return shades sit directly above the rear windows.
    const count = Math.max(2, Math.round(span / 4.29));
    box(f, bronze, 0, top + .526, 1.932, span + .422, .323, .362);
    for (let i = 0; i <= count; i++) box(f, bronze, span * (i / count - .5), top + .478, .678, .366, .307, 2.803);
  }
}

function slabTower(k: Office, bronze: Members, way: number, floors: number, outward: boolean, garden: boolean) {
  const lot = k.outline(way);
  const clockwise = counterclockwise(lot) === lot;
  const at = (i: number) => {
    const a = lot[i], b = lot[(i + 1) % lot.length];
    return clockwise ? front(a, b) : front(b, a);
  };
  const n = floors - 1, top = lobby + pitch * n;
  const centre = between(between(lot[2], lot[3], .5), between(lot[6], lot[7], .5), .5);
  k.foundation(lot, top + .073, k.pier);
  k.slab(scaled(lot, 1.012, centre), top - .052, .345, k.roof);
  // OSM has both winding orders. Use the original corner indices to
  // distinguish the two side walls, the flats and the garden entrance.
  for (let i = 0; i < 8; i++) {
    const span = length(lot[i], lot[(i + 1) % lot.length]), f = at(i);
    if (i === 0 || i === 4) {
      endWindows(k, f, span, n);
      box(f, k.pier, 0, top + .452, -.134, span + .032, .811, .362);
    } else {
      const side = i < 4;
      const bay = ((i % 4) - 2) * (clockwise ? -1 : 1);
      elevation(k, bronze, f, span, n, bay, side === outward, i % 4 === 2 && side === garden);
    }
  }
  const depth = length(between(lot[2], lot[3], .5), between(lot[6], lot[7], .5));
  const roof = at(outward ? 2 : 6);
  const width = Math.min(length(lot[2], lot[3]), length(lot[6], lot[7]));
  box(roof, k.pier, 0, top + 1.616, -depth * .358, width * .731, 2.721, depth * .419);
  box(roof, k.roof, 0, top + 2.974, -depth * .358, width * .731 + .516, .263, depth * .419 + .516);
  for (const s of [-1, 1]) {
    const x = s * (width / 2 + 2.298);
    box(roof, k.plant, x, top + 1.092, -depth * .49, 4.138, 1.605, 5.232);
    box(roof, k.dark, x, top + 1.897, -depth * .49, 3.592, .125, 4.59);
    for (let j = -1; j <= 1; j++) box(roof, k.frame, x, top + 1.963, -depth * .49 + j, 3.849, .094, .095);
  }
}

function gardenGroup(key: string, anchor: Point, ways: number[], south: boolean): ShanghaiSite {
  return {
    key, ways,
    build(lots, material, font) {
      const k = office(south ? 'Golden Bund Garden south' : 'Golden Bund Garden north', anchor,
        lots, material, font, 0xc9b9a4, 0x4a6069);
      const bronze = k.add(k.finish('Bronze pergola and rails', 0x645545, .42, .449, .087));
      for (const way of ways) {
        const flipped = way === 293563947;
        slabTower(k, bronze, way, south ? 27 : 28, !flipped, south ? flipped : true);
      }
      if (south) eastGate(k, bronze, anchor);
      return k.complete();
    },
  };
}

export const gardenEast = gardenGroup('shiliupuGardenEast', [-185.3, 3245.65], southern, true);
export const gardenWest = gardenGroup('shiliupuGardenWest', [-255.2, 3158.65], northern, false);
