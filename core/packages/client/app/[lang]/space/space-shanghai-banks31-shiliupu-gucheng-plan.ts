import type { Plan, Point } from './space-shanghai-block';
import type { BridgeRoadSegment } from './space-shanghai-bridge-roam';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { arcDepth, arcPiers, arcPlan, arcRise, arcWidth } from './space-shanghai-banks31-shiliupu-gucheng-arc';
import { bindGuchengGate } from './space-shanghai-banks31-shiliupu-gucheng-bridge-plan';
import {
  arrival, balconyTop, cafeRoof, cheek, danfengKey, danfengPoint, danfengWay, eastFlats, eastLip, eastSteps,
  entryWalk, hall, highDeck, lookoutWall, piers, rect, returnBase, room, roundel, stairSupport,
  turnsWall, westStep, westWalk, type Flight, type Surface,
} from './space-shanghai-banks31-shiliupu-gucheng-levels';

export { danfengKey };
export const danfengSpans: BridgeRoadSegment[] = [];

function travel(a: Point, b: Point, from: number, to: number, width: number, depth: number, steps = false) {
  const link: BridgeRoadSegment = {
    id: 'danfeng-' + danfengSpans.length, a: danfengPoint(a), b: danfengPoint(b),
    from: from - .65, to: to - .65, width, depth, access: steps ? 'steps' : 'walk',
  };
  if (steps) link.stairWay = danfengWay;
  danfengSpans.push(link);
}

function flight({ a, b, from, to, width, count }: Flight) {
  travel(a, b, from, to, width, count ? .438 : .304, !!count);
}

function landing([a, b, lo, hi, y]: Surface, across = false, depth = .356) {
  const u = (a + b) / 2, d = (lo + hi) / 2;
  if (across) travel([u, lo], [u, hi], y, y, b - a, depth);
  else travel([a, d], [b, d], y, y, hi - lo, depth);
}

flight(eastLip);
flight(entryWalk);
landing(arrival);
eastSteps.forEach(flight);
eastFlats.forEach(flat => landing(flat));
for (let i = 1; i < arcPlan.length; i++) {
  travel(arcPlan[i - 1], arcPlan[i], arcRise[i - 1], arcRise[i], arcWidth, arcDepth);
}
travel(westWalk.a, westWalk.b, westWalk.from, westWalk.to, westWalk.width, westWalk.from - balconyTop + .656);
flight(westStep);
// Leave a safe margin against the crenels that cut across the red roof.
const [west, east, front, back, level] = highDeck;
landing([west + .146, east - .146, front + .51, lookoutWall[2] - .372, level], true, .653);
landing([west + .146, lookoutWall[0], lookoutWall[2] - .428, back - .143, level], true, .653);
landing(cafeRoof, false, .739);

function solid(id: string, ring: Plan, high: number): ShanghaiPolygon {
  return { id: 'danfeng-' + id, kind: 'building', minHeight: -1.074, height: high - .65,
    points: [...ring, ring[0]].map(danfengPoint) };
}
function block(id: string, [u1, u2, d1, d2, y]: Surface) {
  return solid(id, rect((u1 + u2) / 2, (d1 + d2) / 2, u2 - u1, d2 - d1), y);
}

export const danfengFeet: ShanghaiPolygon[] = [
  block('tea', hall), block('porch', room), block('stairs', turnsWall), block('cheek', cheek),
  block('landing', returnBase), block('stringer', stairSupport), block('roundel', roundel),
  ...arcPiers.map(({ p: [u, d], top, r }, i) => solid('support-' + i, Array.from({ length: 8 }, (_, j) =>
    [u + r * Math.cos(j * Math.PI / 4), d + r * Math.sin(j * Math.PI / 4)]), top)),
  ...piers.map(([u, d], i) => solid('pier-' + i, rect(u, d, .614, .614), i < 3 ? level : cafeRoof[4])),
];

// Replace the solid old club only when the authored stair, pontoon,
// gallery and ground walls are present in the same revision.
export function bindDanfengGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  bindGuchengGate(ground, keys);
  if (!keys.has(danfengKey)) return;
  const i = ground.findIndex(p => p.id === 'way/' + danfengWay && p.kind === 'building');
  if (i >= 0) ground.splice(i, 1, ...danfengFeet);
}
