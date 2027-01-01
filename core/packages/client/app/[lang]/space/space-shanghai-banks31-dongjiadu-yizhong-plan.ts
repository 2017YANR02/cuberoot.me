import { atSurvey, bayRect, spanFrame, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import type { Plan, Point } from './space-shanghai-block';

// Both six-storey blocks are present in the base map. The three-storey
// links and the outdoor theatre above the auditorium are missing.
// https://img.mp.sohu.com/upload/20170608/ee79ecb71afa447590dcae5ca42f1fb1_th.png
export const primaryKey = 'dongjiaduHuangpuPrimary';
export const linksKey = 'dongjiaduHuangpuCourt';
export const groundsKey = 'dongjiaduHuangpuField';
export const northWay = 1286966211;
export const southWay = 1286966210;
export const centre: Point = [-111.6, 3477.594];
export const grade = .038;
export const lintel = 4.119;
export const levels = [grade, 4.702, 8.448, 12.194, 15.94, 19.686, 23.432];
export const crest = levels[6] + .781;
export const endTop = crest + 2.448;
export const southCuts = [.011, .219, .441, .658, .873, .988];

export function interpolate([x, z]: Point, [u, v]: Point, t: number): Point {
  return [x + (u - x) * t, z + (v - z) * t];
}

// The OSM wings both start in the northwest. Parameterise each as a
// trapezoid so stair landings, screens and roof courts all share seams.
export function at(ring: Plan, u: number, v: number): Point {
  return interpolate(interpolate(ring[0], ring[3], v), interpolate(ring[1], ring[2], v), u);
}

export function area(ring: Plan, u: number, v: number, a: number, b: number) {
  return [at(ring, u, v), at(ring, a, v), at(ring, a, b), at(ring, u, b)];
}

export function onAxis({ centre: [x, z], angle }: Survey, [u, v]: Point) {
  return (v - z) * Math.cos(angle) - (u - x) * Math.sin(angle);
}

// Outside stairs have a shallow top landing and seven risers.
export function outsideStair(axis: Survey, width: number, count: number, run: number, landing: number) {
  const treads = Array.from({ length: count }, (_, j) => {
    const front = landing + run * (count - j - 1), back = front + run;
    const start = j === count - 1 ? 0 : front;
    const plan = bayRect(axis, 0, (start + back) / 2, width, back - start);
    return { start, end: back, plan, height: grade + (j + 1) * .148 };
  });
  return { axis, width, treads };
}
export type OutdoorStair = ReturnType<typeof outsideStair>;

export function southPlan(p: Plan) {
  const rear = area(p, 0, 0, 1, .483);
  const covered = area(p, 0, .483, 1, 1);
  const frame = spanFrame(p[3], p[2], 1, lintel);
  const entrance = spanFrame(rear[3], rear[2], 1, lintel);
  const stairs = outsideStair(entrance, 19.682, 7, .324, 1.416);
  const piers = southCuts.map((u, i) => {
    if (i === southCuts.length - 1)
      return bayRect(frame, frame.w * (.438 + .124 * .231), -.171, frame.w * .124 * .528, 2.726);
    const w = i === 0 ? .751 : .637;
    return bayRect(frame, frame.w * (u - .5), -.483, w, .874);
  });
  return { rear, covered, frame, entrance, stairs, piers };
}

export const linkRoof = levels[3] + .483;
export const lowCourt = levels[1] + .164;
export const portico = 3.654;
export const seating = { back: .028, front: .354, start: .146, finish: .842, rows: 7 };
export function seat(inside: Plan, row: number) {
  const { back, front, start, finish, rows } = seating;
  const dx = (front - back) / rows;
  const u = back + row * dx;
  const height = lowCourt + (levels[2] - lowCourt) * (1 - row / rows);
  return { height, points: area(inside, u, start, u + dx, finish) };
}
export function courtyard(north: Plan, south: Plan) {
  const footprint = [north[3], north[2], south[1], south[0]];
  const east = spanFrame(footprint[2], footprint[1], 1, lintel);
  const west = spanFrame(footprint[0], footprint[3], 1, lintel);
  const cut = (p: Point, q: Point, frame: Survey, depth: number) =>
    interpolate(p, q, -depth / onAxis(frame, q));
  const [a, b, c, d] = footprint;
  const room = [cut(a, b, west, portico), cut(b, a, east, 4.573),
    cut(c, d, east, 4.573), cut(d, c, west, portico)];
  const westPath = [a, room[0], room[3], d];
  const main = [room[1], b, c, room[2]];
  const posts = Array.from({ length: 3 }, (_, i) =>
    bayRect(west, (i - 1) * west.w / 4, -.347, .557, .643));
  const portal = spanFrame(room[2], room[1], 1, lintel);
  const steps = outsideStair(portal, 15.373, 7, .342, 1.479);
  const axis = spanFrame(atSurvey(west, -west.w / 2, -1.982), atSurvey(west, west.w / 2, -1.982), 1, lintel);
  const inside = area(footprint, .226, 0, .776, 1);
  return { footprint, room, westPath, main, portal, west, east, posts, steps, axis, inside };
}
export type Assembly = ReturnType<typeof courtyard>;
