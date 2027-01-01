import type { Plan, Point } from './space-shanghai-block';
import type { BridgeRoadSegment } from './space-shanghai-bridge-roam';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  deckDepth, deckLine, deckSupports, deckWidth, jingmiFloor, landingEnd, landingStart, platform,
} from './space-shanghai-banks31-shiliupu-jingmi-line';

// All three close meshes belong to the same streamed parcel. It is
// present in the terrain registry even when the close meshes are culled.
export const jingmiParcel = 'shiliupuWaimaCourt';

// The north lane, way 870468704, defines the local axes. Mesh heights
// are relative to the Shanghai lot origin, spans and obstacles are not.
export const jingmiAxis: [number, number, number] = [90, 3430.6, Math.atan2(-41.6, 103.5)];
const [originX, originZ, angle] = jingmiAxis;
const turn = (x: number, z: number, a: number, u: number, d: number): Point =>
  [x + u * Math.cos(a) - d * Math.sin(a), z + u * Math.sin(a) + d * Math.cos(a)];
export const jingmiPoint = ([u, d]: Point) => turn(originX, originZ, angle, u, d);
const worldY = (h: number) => h - .65;

// Allow for the service porch beyond the six-point Waterhouse footprint.
export const jingmiApron: Plan = [[3.583, 6.021], [6.479, 3.436], [105.929, 3.436], [108.417, 6.413],
  [110.808, 44.581], [88.401, 43.624], [87.451, 63.043], [67.951, 62.207],
  [66.748, 69.754], [64.193, 69.839], [62.456, 84.021], [62.061, 87.931], [6.197, 80.445],
  [2.14, 76.178], [3.676, 24.212]];
export { jingmiFloor };
export const jingmiPaving = { points: [...jingmiApron, jingmiApron[0]].map(jingmiPoint), y: worldY(jingmiFloor) };

function span(id: string, a: Point, b: Point, y: number, h: number, width: number, depth: number): BridgeRoadSegment {
  return { id: 'jingmi-' + id, a: jingmiPoint(a), b: jingmiPoint(b), from: worldY(y),
    to: worldY(h), width, depth, access: 'walk' };
}
const { p, height } = deckLine;
export const jingmiSpans: BridgeRoadSegment[] = p.slice(1).map((q, i) =>
  span('walk-' + i, p[i], q, height[i], height[i + 1], deckWidth, deckDepth));

// The landing opens to the river. Keep the walkable width off the lift
// core at its north end. Let the camera pass under the free slab edges.
export const lookoutRail = 97.433;
jingmiSpans.push(span('outlook', [94.27, 31.051], [94.27, landingEnd - .464],
  platform, platform, 2 * (lookoutRail - 94.27), .557));

function solid(id: string, ring: Plan, top: number): ShanghaiPolygon {
  return { id: 'jingmi-' + id, kind: 'building', minHeight: worldY(-.424), height: worldY(top),
    points: [...ring, ring[0]].map(jingmiPoint) };
}
export const jingmiPiers = deckSupports.map(({ at: [u, d], radius, top }, i) =>
  solid('pier-' + i, Array.from({ length: 8 }, (_, j) =>
    [u + radius * Math.cos(j * Math.PI / 4), d + radius * Math.sin(j * Math.PI / 4)]), top));

export const westOval: [number, number, number] = [35.827, 68.113, .177];
export function ovalSection(r: number): Plan {
  return Array.from({ length: 42 }, (_, i) => {
    const a = i * Math.PI / 21, s = Math.sin(a), c = Math.cos(a);
    return [(4.663 + r + .467 * s) * c, (7.864 + r) * s];
  });
}

export const gallery = { u: 93.381, d: (landingStart + landingEnd) / 2, width: 7.205,
  depth: landingEnd - landingStart - .174, height: platform - .531 };
export const eastLift = { u: 96.647, d: 27.229, width: 3.547, depth: 4.777, height: 7.747 };
export const westLift = { u: .183, d: 4.063, width: 4.627, depth: 4.116, height: 6.244 };
export const vents = [16.718, 63.447];
export const shelters: Plan[] = [
  [[102.501, 11.435], [80.947, 11.435]],
  [[46.846, 80.114], [46.474, 69.253], [47.818, 64.319], [51.213, 60.914],
    [55.521, 59.716], [60.545, 60.147]],
];

function rect(u: number, d: number, w: number, h: number): Plan {
  const a = w / 2, b = h / 2;
  return [[u - a, d - b], [u + a, d - b], [u + a, d + b], [u - a, d + b]];
}
const west = (ring: Plan) => ring.map(([u, d]) => turn(...westOval, u, d));
const box = ({ u, d, width, depth }: typeof gallery) => rect(u, d, width, depth);

export const jingmiBuildings: ShanghaiPolygon[] = [
  solid('west-hall', west(ovalSection(.097)), 3.875),
  solid('west-door', west(rect(-4.787, -.026, .438, 2.074)), 3.108),
  solid('west-lift', west(box(westLift)), westLift.height + .132),
  solid('east-hall', box(gallery), gallery.height),
  solid('east-door', rect(97.206, 34.842, .436, 2.388), 3.108),
  solid('east-lift', box(eastLift), eastLift.height + .132),
];
for (const [i, d] of vents.entries()) {
  jingmiBuildings.push(solid('vent-' + i, rect(16.263, d, 2.984, 3.242), 3.985),
    solid('service-' + i, rect(15.037, d - 3.723, 3.211, 2.812), 2.714));
}
for (const [i, line] of shelters.entries()) {
  const [u, d] = line[line.length - 1];
  jingmiBuildings.push(solid('entry-' + i, rect(u, d, 2.756, 2.522), 2.894));
}

export const jingmiFeet: ShanghaiPolygon[] = [...jingmiPiers, ...jingmiBuildings];
