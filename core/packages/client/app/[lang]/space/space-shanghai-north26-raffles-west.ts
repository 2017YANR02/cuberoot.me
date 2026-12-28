import {
  between, block, front, length, localFace, offsetPoint, scaled, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import {
  rafflesEastCentre, rafflesEastLot, rafflesEastRing, rafflesFins, rafflesReturns, rafflesSlab, rafflesTiers,
} from './space-shanghai-north26-raffles';
import { box } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// West Tower, 168 Gongping Road. PCPA's north elevation, arrivals, roof
// garden and stainless frame. RFR's horizontal projections are 880 mm.
// https://www.archiposition.com/items/20211021032302
// https://www.sohu.com/a/380266834_120246127
// https://www.amap.com/place/B0GUCH5AEM
const centre: Point = [297.7520752, -114.4817734];
const west = 'relation/19215204', podium = 'relation/19215203';
type Frame = { steel: Members; satin: Members; shadow: Members };

function relation(lots: Lot, id: string, anchor: Point): Plan {
  return lots.get(id)!.points.slice(0, -1).map(([x, z]) => [x - anchor[0], z - anchor[1]]);
}

function westRing(lots: Lot, anchor: Point) {
  const p = relation(lots, west, anchor);
  if (p.length !== 9 || Math.abs(p[1][0] + anchor[0] - 327.3) > .01 ||
      Math.abs(p[0][1] + anchor[1] + 111.9) > .01 || Math.abs(p[2][0] + anchor[0] - 338.4) > .01) {
    throw Error('Review Raffles West curtain wall returns');
  }
  return p;
}

// A single distant batch for both sets of corner lights and folded returns.
// Scale around each original tower pivot, never the centre of the pair.
export const rafflesBands26: ShanghaiSite = {
  key: 'bundRafflesBands26',
  ways: [],
  requires: [rafflesEastLot, west],
  build(lots, material) {
    const anchor = between(centre, rafflesEastCentre, .5);
    const { g, finish, outline, group } = block('Raffles river light housings', anchor, lots, material);
    const pivot = ([x, z]: Point): Point => [x - anchor[0], z - anchor[1]];
    const lamp = new Members(g, finish('Corner lenses', 0xf3d1a4, .09, .36, 1.8256));
    const housing = {
      satin: new Members(g, finish('Folded trim', 0x778792, .45, .4, .028)),
      shadow: new Members(g, finish('Recessed soffit', 0x455462, .3, .49, .023)),
    };
    rafflesReturns(rafflesEastRing(outline(rafflesEastLot), anchor), pivot(rafflesEastCentre), 2, lamp, housing);
    rafflesReturns(westRing(lots, anchor), pivot(centre), 1, lamp, housing);
    for (const m of [housing.satin, housing.shadow, lamp]) m.flush();
    return group();
  },
};

// The exposed end caps in bundRafflesWestShades stop square at w[2] and
// w[7]. Continue just beyond each end cap and through the two inner bends.
function gardenReturns(ring: Plan, low: number, high: number, { steel, satin, shadow }: Frame) {
  const path = ring.slice(1, 9);
  const row = (d: number) => [
    offsetPoint(path.slice(0, 2), 1, d),
    ...path.slice(1, -1).map((_, i) => offsetPoint(path, i + 1, d)),
    offsetPoint(path.slice(-2), 0, d),
  ];
  const section = [row(.048), row(.79), row(.88)];
  for (let j = low; j < high; j++) {
    const y = rafflesSlab(j);
    const vertex = (p: Point, rise: number): Vec3 => [p[0], y + rise, p[1]];
    const edges = section[0].map((p, k) => [
      vertex(p, .121), vertex(section[1][k], .121), vertex(section[2][k], .096),
      vertex(section[2][k], .042), vertex(p, .014),
    ]);
    for (let i = 1; i < edges.length; i++) {
      const a = edges[i - 1], b = edges[i];
      satin.quad(a[0], a[1], b[1], b[0]);
      steel.quad(a[1], a[2], b[2], b[1]);
      steel.quad(a[2], a[3], b[3], b[2]);
      shadow.quad(a[3], a[4], b[4], b[3]);
    }
  }
}

// The west forecourt is open along the entire long elevation. The thin
// stainless cheeks and the divided head follow HK raffles-west lobby.
function forecourt(f: Face, span: number, { steel, satin, shadow }: Frame, glass: Members) {
  const count = Math.round(span / 4.85), w = span / count;
  for (let i = 0; i < count; i++) {
    const x = i * w, l = x + .42, r = x + w - .22, centre = x + w * .54;
    for (const [a, b] of [[l, centre - .058], [centre + .058, r]]) {
      glass.quad(f(a, 1, .124), f(b, 1, .124), f(b, 7.9, .124), f(a, 7.9, .124));
    }
    const profile = [[x + .035, .229], [x + .079, .428], [x + .239, .428], [x + .283, .229]];
    const at = (y: number) => profile.map(([u, d]) => f(u, y, d));
    const base = at(.77), top = at(8.074);
    for (let j = 0; j < 3; j++) (j === 1 ? steel : satin).quad(base[j], base[j + 1], top[j + 1], top[j]);
    shadow.quad(base[3], base[2], base[1], base[0]);
    steel.quad(top[0], top[1], top[2], top[3]);
    // One recessed horizontal joint, aligned to the original 54% split.
    for (const [a, b] of [[l, centre], [centre, r]]) {
      satin.quad(f(a, 4.62, .12), f(a, 4.604, .243), f(b, 4.604, .243), f(b, 4.62, .12));
      steel.quad(f(a, 4.552, .243), f(b, 4.552, .243), f(b, 4.604, .243), f(a, 4.604, .243));
      shadow.quad(f(a, 4.552, .243), f(a, 4.518, .12), f(b, 4.518, .12), f(b, 4.552, .243));
    }
  }
}

// Clevises, cover plates and folded drip trim are scaled to the two
// existing glass canopies and tie rods in raffles-podium-facade. Their
// connection details are estimates. No additions inside the door opening.
function canopy(f: Face, w: number, { steel, satin, shadow }: Frame) {
  const width = Math.min(w - .302, 10.56), half = width / 2;
  const stay = (x: number, d: number) => f(x, 6.744 - (6.744 - 4.337) * d / 3.163, d);
  for (const side of [-1, 1]) {
    const x = side * (half - .433);
    box(satin, x, 6.506, .302, .285, .322, .05, f);
    box(steel, x, 4.387, 3.115, .242, .076, .316, f);
    for (const u of [x - .058, x + .058]) {
      satin.strut(stay(u, .327), stay(u, .521), .051, 4, .12);
      satin.strut(stay(u, 2.949), stay(u, 3.109), .05, 4, .105);
    }
    for (const d of [.461, 2.998]) steel.strut(stay(x - .098, d), stay(x + .098, d), .055, 8);
    steel.strut(stay(x, .505), stay(x, .844), .086, 8);
  }
  const rim = [[4.382, 3.505], [4.376, 3.588], [4.267, 3.588], [4.238, 3.56], [4.247, 3.499]];
  const skin = [steel, satin, steel, shadow];
  for (let j = 0; j < skin.length; j++) {
    const [y, d] = rim[j], [h, e] = rim[j + 1];
    skin[j].quad(f(-half, y, d), f(-half, h, e), f(half, h, e), f(half, y, d));
  }
}

export const rafflesWest26: ShanghaiSite = {
  key: 'bundRafflesWestArrival26',
  ways: [],
  requires: [west, podium],
  build(lots, material) {
    const { g, finish, group } = block('Raffles West garden and arrivals', centre, lots, material);
    const ring = westRing(lots, centre), mall = relation(lots, podium, centre);
    if (mall.length !== 37 || length(ring[0], mall[10]) > .001 || length(ring[8], mall[9]) > .001) {
      throw Error('Review the Raffles West and podium joints');
    }
    const frame = {
      satin: new Members(g, finish('Satin aluminium', 0x72818a, .51, .39, .017)),
      steel: new Members(g, finish('Brushed edge', 0xb6bdbe, .55, .32, .047)),
      shadow: new Members(g, finish('Shadow reveal', 0x46535d, .39, .48, .014)),
    };
    const glass = new Members(g, architecturalGlass(finish('Forecourt glazing', 0xa4cbd3, .26, .16, .006)));
    for (const [lo, hi, scale] of rafflesTiers) {
      const tier = scaled(ring, scale);
      gardenReturns(tier, lo, hi, frame);
      rafflesFins(tier, lo, hi, frame, 2, 7);
    }
    const [a, b] = ring;
    forecourt(localFace(...a, Math.atan2(b[1] - a[1], b[0] - a[0])), length(a, b), frame, glass);
    for (const i of [3, 17]) canopy(front(mall[i + 1], mall[i]), length(mall[i], mall[i + 1]), frame);
    for (const m of [frame.steel, frame.satin, frame.shadow, glass]) m.flush();
    return group();
  },
};
