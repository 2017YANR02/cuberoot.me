import type { Plan, Point } from './space-shanghai-block';
import type { BridgeRoadSegment } from './space-shanghai-bridge-roam';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { Span } from './space-shanghai-banks31-shiliupu-lane-kit';

// The long street wall of 408450698 is the baseline. U goes south to
// Wutong Road. Positive D goes west, down the Fuyou lanes.
export const laneAxis: [number, number, number] = [-834.1, 2639.6, Math.atan2(77.1, 19.2)];
const [x, z, a] = laneAxis, c = Math.cos(a), s = Math.sin(a);
export const lanePoint = ([u, d]: Point): Point => [x + c * u - s * d, z + s * u + c * d];
export const arcadeKey = 'shiliupuDanfengArcade', arcadeWay = 408450698;
export const westKey = 'shiliupuDanfengWest', cornerKey = 'shiliupuDanfengCorner';
export const eastKey = 'shiliupuDanfengEast';

// Roads 702173494 and 702173495 run through the old single solid block.
// Keep the same opening in the visual model and in the ground index.
export const street = 1.537, inner = 6.883, bridgeBottom = 4.769;
export const arcadeEaves = [6.646, 6.762, 6.514], westEaves = [6.593, 6.751, 6.272];
export const northEaves = [6.642, 6.789, 6.227], southEaves = [6.667, 6.358, 6.549, 6.296];
export const eastEaves = [[6.546, 6.172], [6.752, 6.403], [6.361, 6.798]];
export const arcade: Span[] = [
  [.287, 39.041, street, inner], [44.373, 64.853, street, inner], [70.322, 77.633, street, inner],
];
export const openings: Span[] = arcade.slice(1).map(([end], i) => [arcade[i][1], end, street, inner]);

// The occupied rooms over the road have no walking surface. These are
// clearance strips only. Each short strip follows the same chord as
// the masonry intrados, across the local U direction. Heights here
// follow bridgeUnderside, so from - depth is the first solid surface.
export const spring = 3.028, altitude = 1.385, vaultSides = 24, vaultInset = .084;
export const beamDrop = .173;
export const danfengLaneCeilings: BridgeRoadSegment[] = [];
for (const [u0, u1, d0, d1] of openings) {
  const centre = (u0 + u1) / 2, radius = (u1 - u0) / 2 - vaultInset;
  function ceiling(u: number, v: number, d: number, width: number, y: number, z: number) {
    const depth = 2.46;
    danfengLaneCeilings.push({
      id: 'danfeng-overhead-' + danfengLaneCeilings.length, a: lanePoint([u, d]), b: lanePoint([v, d]),
      from: y - .65 + depth, to: z - .65 + depth, width, depth, access: 'ceiling',
    });
  }
  const beam = bridgeBottom - beamDrop;
  ceiling(u0, u1, (d0 + d1) / 2, d1 - d0, beam, beam);
  for (const s of [-1, 1]) {
    const end = s > 0 ? u1 : u0;
    ceiling(end, end - s * .523, (d0 + d1) / 2, d1 - d0, bridgeBottom - .594, beam);
    // Cover the 0.601 m archivolt, with a short margin so a vehicle
    // sampled at 0.7 m intervals cannot skip the leading edge.
    const d = s < 0 ? d0 - .104 : d1 + .104;
    for (let i = 0; i < vaultSides; i++) {
      const a = Math.PI * i / vaultSides, b = Math.PI * (i + 1) / vaultSides;
      ceiling(centre + radius * Math.cos(a), centre + radius * Math.cos(b), d, .787,
        spring + altitude * Math.sin(a), spring + altitude * Math.sin(b));
    }
  }
}

// Recess just inside each mapped lane. The scanned roof polygons on
// both sides of several 4 m ways overlap the carriageway at the eaves.
export const westLots = [702173489, 702173499, 702173479];
export const west: Span[] = [
  [43.984, 52.265, 13.259, 52.019], [57.612, 63.722, 12.412, 54.758], [69.91, 75.774, 12.672, 36.94],
];
export const cornerLots = [702173485, 702173478];
export const north: Span[] = [
  [-3.305, 26.066, 12.486, 20.634], [-5.624, 26.038, 20.634, 29.76], [-7.102, 26.012, 29.76, 38.212],
];
export const south: Span[] = [
  [83.116, 126.782, 1.531, 8.883], [83.149, 97.829, 8.883, 24.444],
  [97.829, 111.671, 8.883, 24.533], [111.671, 126.759, 8.883, 24.811],
];
export const eastLots = [702173892, 702173894, 702173893];
export const east: [Span, Span][] = [
  [[40.697, 55.044, -16.523, -6.798], [40.786, 47.112, -25.366, -16.523]],
  [[105.378, 117.323, -14.115, -6.927], [105.447, 114.732, -32.11, -14.115]],
  [[121.102, 127.733, -17.322, -6.495], [119.021, 128.29, -31.979, -17.322]],
];

function feet(way: number, spans: Span[], eaves: number[]): ShanghaiPolygon[] {
  return spans.map(([u0, u1, d0, d1], i) => {
    const ring: Plan = [[u0, d0], [u1, d0], [u1, d1], [u0, d1], [u0, d0]];
    return { id: 'danfeng-lane-' + way + '-' + i, kind: 'building', points: ring.map(lanePoint),
      height: eaves[i] - .65, minHeight: -1.074 };
  });
}

export function bindDanfengLaneGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  function bind(key: string, way: number, spans: Span[], eaves: number[]) {
    if (!keys.has(key)) return;
    const i = ground.findIndex(p => p.kind === 'building' && p.id === 'way/' + way);
    if (i >= 0) ground.splice(i, 1, ...feet(way, spans, eaves));
  }
  bind(arcadeKey, arcadeWay, arcade, arcadeEaves);
  westLots.forEach((way, i) => bind(westKey, way, [west[i]], [westEaves[i]]));
  bind(cornerKey, cornerLots[0], north, northEaves);
  bind(cornerKey, cornerLots[1], south, southEaves);
  eastLots.forEach((way, i) => bind(eastKey, way, east[i], eastEaves[i]));
}
