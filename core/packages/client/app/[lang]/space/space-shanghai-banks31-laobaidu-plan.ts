import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { baifudaGround } from './space-shanghai-banks31-laobaidu-baifuda-plan';
import { baifudaWestGround } from './space-shanghai-banks31-laobaidu-baifuda-west-plan';
import { bureauGround } from './space-shanghai-banks31-laobaidu-bureau-plan';
import { bureauYardGround } from './space-shanghai-banks31-laobaidu-bureau-yard-plan';
import { jingchengGround } from './space-shanghai-banks31-laobaidu-jingcheng-plan';
import { lantingGround } from './space-shanghai-banks31-laobaidu-lanting-plan';
import { navaleCourtGround } from './space-shanghai-banks31-laobaidu-navale-court-plan';
import { maoxingGround } from './space-shanghai-banks31-laobaidu-maoxing-plan';
import { navaleGround } from './space-shanghai-banks31-laobaidu-navale-plan';
import { puchengGround } from './space-shanghai-banks31-laobaidu-pucheng-plan';
import { pudianClubGround } from './space-shanghai-banks31-laobaidu-pudian-club-plan';
import { pudianCourtGround } from './space-shanghai-banks31-laobaidu-pudian-court-plan';
import { pudianYellowGround } from './space-shanghai-banks31-laobaidu-pudian-yellow-plan';
import { xinmiaoGround } from './space-shanghai-banks31-laobaidu-xinmiao-plan';
import { pudianGround } from './space-shanghai-banks31-laobaidu-pudian-plan';
import { pumingSchoolGround } from './space-shanghai-banks31-laobaidu-puming-school-plan';
import { punanGround } from './space-shanghai-banks31-laobaidu-punan-plan';
import { qianshenGround } from './space-shanghai-banks31-laobaidu-qianshen-plan';
import { tailongGround } from './space-shanghai-banks31-laobaidu-tailong-plan';
import { yanlordGround } from './space-shanghai-banks31-laobaidu-yanlord-plan';
import { zhangOfficeGround } from './space-shanghai-banks31-laobaidu-zhang-office-plan';
import { zhangRainGround } from './space-shanghai-banks31-laobaidu-zhang-rain-plan';
import { zhangShedsGround } from './space-shanghai-banks31-laobaidu-zhang-sheds-plan';
import { zhendongGround } from './space-shanghai-banks31-laobaidu-zhendong-plan';

// Jiahua's glazed rotunda, 3D-GloBFP 2435:615321. The rectangular
// part of the club is already present as way/369549504.
export const jiahuaRotunda = {
  centre: [1044.2, 4105.45] as [number, number],
  radius: 12.1,
  height: 12.35,
  bearing: Math.atan2(20.1, 22.3),
  key: 'tangqiaoJiahuaClub',
};

// The two ground features in the Puming Road driveway are not in the
// footprint layer. Keep the east-west lanes open on both sides.
export const jiahuaEntry = {
  booth: { x: 1038.4, z: 4127.7, width: 4.91, depth: 3.24, height: 3.83 },
  island: { x: 1054.8, z: 4127.7, radius: 2.69, height: 1.29 },
};

// Guoxin's three-storey street wing, 3D-GloBFP 2435:615237.
export const guoxinArcade = {
  key: 'tangqiaoGuoxinSouth',
  points: [[941, 4384.5], [945.2, 4377.2], [994.6, 4405], [990.4, 4412.4]] as [number, number][],
  height: 12.45,
};

// Entrance of the western Xiangyuan estate. The two gatehouses
// flank a recessed folding gate on the Puming Road alignment.
export const xiangyuanGate = {
  key: 'tangqiaoXiangyuanGate',
  centre: [1072, 4235.5] as [number, number],
  bearing: Math.atan2(-42.4, 8.4),
  post: 5.362,
  offset: 9.728,
  width: 5.144,
  depth: 5.167,
  island: -16.011,
  radius: 3.193,
};

// GOA E18, Lane 1199 Puming Road. The cadastral layout has five
// buildings on the water and two in the south row. The map omits the
// western end tower and splits the south-east block into two halves.
export const wharfWest = {
  key: 'tangqiaoWharfWest',
  points: [[1125.6, 4108.8], [1151.6, 4108.7], [1151.6, 4127.3], [1125.6, 4127.4]] as [number, number][],
  gate: { x: 1118.5, z: 4179.5, clear: 13.4, wing: 9.7, depth: 11.3 },
};
export const wharfSouthEast = {
  key: 'tangqiaoWharfSouthEast',
  infill: [[1285.4, 4312.8], [1297, 4311.8], [1296.1, 4328.4], [1284.5, 4329.3]] as [number, number][],
};
// The clubhouse has two wings around the open eastern light court,
// plus a vehicle portico on the reflecting pool side.
export const wharfClub = {
  key: 'tangqiaoWharfClub',
  x: 1296, z: 4182.4, span: 30.1, depth: 13.28, wing: 9.06, extension: 13.42,
  portico: 15.8, canopy: 10.4,
  pools: [[0, 0, 14.32, 13.344, .372], [-41.5, 0, 59.293, 9.146, .288]],
};
export const wharfGarden = {
  key: 'tangqiaoWharfGarden', x: 1265.4, z: 4276.6,
  // Each basin and its coping must rise at least .4 m for ShanghaiTerrain.
  channel: [0, -57.531, 3.47, 34.337, .288] as const,
  coping: .123,
  basin: 3.948, balustrade: 8.34, angle: .883,
};

function wharfGround(keys: ReadonlySet<string>): ShanghaiPolygon[] {
  const result: ShanghaiPolygon[] = [];
  const rect = (id: string, x: number, z: number, w: number, d: number, h: number) =>
    result.push(obstacle(id, h, [[x, z], [x + w, z], [x + w, z + d], [x, z + d]]));
  if (keys.has(wharfSouthEast.key)) result.push(obstacle(wharfSouthEast.key + 'Infill', 60.5, wharfSouthEast.infill));
  if (keys.has(wharfWest.key)) {
    const { key, points, gate: { x, z, depth, clear, wing } } = wharfWest;
    result.push(obstacle(key + 'Tower', 58.2, points));
    rect(key + 'NorthLodge', x - depth / 2, z - clear / 2 - wing, depth, wing, 6.34);
    rect(key + 'SouthLodge', x - depth / 2, z + clear / 2, depth, wing, 6.34);
  }
  if (keys.has(wharfClub.key)) {
    const { key, x, z, span, depth, wing, extension, portico, canopy } = wharfClub;
    rect(key + 'Hall', x, z - span / 2, depth, span, 7.76);
    rect(key + 'North', x + depth, z - span / 2, extension, wing, 7.21);
    rect(key + 'South', x + depth, z + span / 2 - wing, extension, wing, 7.21);
    wharfClub.pools.forEach(([u, v, width, d, h], index) =>
      rect(key + 'Pool' + index, wharfGarden.x + u - width / 2, z + v - d / 2, width, d, h + wharfGarden.coping));
    for (const s of [-1, 1]) {
      const side = key + (s < 0 ? 'North' : 'South');
      rect(side + 'Pier', x - canopy, z + s * (portico / 2 - .92) - .92, 1.88, 1.84, 7.52);
      for (const offset of [2.29, 5.13])
        rect(side + 'Post' + Math.round(offset), x - canopy + .48, z + s * offset - .37, .74, .74, 6.26);
    }
  }
  if (keys.has(wharfGarden.key)) {
    const { key, x, z, basin, balustrade, angle, channel: [u, v, w, d, h] } = wharfGarden;
    result.push(obstacle(key + 'Fountain', 4.47, circle(x, z, basin, 0, 32)));
    rect(key + 'Channel', x + u - w / 2, z + v - d / 2, w, d, h + wharfGarden.coping);
    for (let j = 0; j < 4; j++) {
      const arc = (r: number) => Array.from({ length: 9 }, (_, i): [number, number] => {
        const a = Math.PI * (.25 + .5 * j) + angle * (i / 8 - .5);
        return [x + r * Math.cos(a), z + r * Math.sin(a)];
      });
      result.push(obstacle(key + 'Rail' + j, 1.46, [...arc(balustrade + .237), ...arc(balustrade - .237).reverse()]));
    }
  }
  return result;
}

function gateGround(): ShanghaiPolygon[] {
  const { centre: [x, z], bearing, offset, width, depth, post, island, radius, key } = xiangyuanGate;
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const point = (u: number, v: number): [number, number] => [x + c * u - s * v, z + s * u + c * v];
  const rect = (u: number, a: number, b: number) =>
    [point(u - a, -b), point(u + a, -b), point(u + a, b), point(u - a, b)];
  const result = [obstacle(key + 'Rock', 3.84, circle(...point(0, island), radius, bearing, 16))];
  for (const side of [-1, 1]) {
    const id = key + (side > 0 ? 'North' : 'South');
    result.push(obstacle(id, 8.746, rect(side * offset, width / 2, depth / 2)));
    result.push(obstacle(id + 'Post', 2.728, rect(side * post, .639, .559)));
  }
  return result;
}

function circle(x: number, z: number, radius: number, bearing: number, count = 24): [number, number][] {
  return Array.from({ length: count }, (_, i): [number, number] => {
    const angle = bearing + i * Math.PI * 2 / count;
    return [x + radius * Math.sin(angle), z - radius * Math.cos(angle)];
  });
}

function obstacle(id: string, height: number, points: [number, number][]): ShanghaiPolygon {
  return { id, kind: 'building', height, points: [...points, points[0]] };
}

function clubGround(): ShanghaiPolygon[] {
  const { centre, radius, bearing, height, key } = jiahuaRotunda;
  const { booth, island } = jiahuaEntry;
  const a = booth.x - booth.width / 2, b = a + booth.width;
  const c = booth.z - booth.depth / 2, d = c + booth.depth;
  return [
    obstacle(key + 'Rotunda', height, circle(...centre, radius, bearing)),
    obstacle(key + 'Booth', booth.height, [[a, c], [b, c], [b, d], [a, d]]),
    obstacle(key + 'Island', island.height, circle(island.x, island.z, island.radius, 0, 16)),
  ];
}

function laobaiduCollision(keys: ReadonlySet<string>): ShanghaiPolygon[] {
  const obstacles = keys.has(jiahuaRotunda.key) ? clubGround() : [];
  const { key, height, points } = guoxinArcade;
  if (keys.has(key)) obstacles.push(obstacle(key + 'Arcade', height, points));
  if (keys.has(xiangyuanGate.key)) obstacles.push(...gateGround());
  obstacles.push(...wharfGround(keys));
  return obstacles;
}

// Pucheng Road. The OSM envelope also covers the public passage between
// the shops. The separate office tower south of the service road is intact.
type Pt = [number, number];
export const shimao52 = {
  key: 'laobaiduShimao52', way: 1429697262, office: 1429697263,
  anchor: [1093, 3076] as Pt, bearing: Math.atan2(-13.4, 31.5),
  west: -16.98, east: 17.08, north: -50.12, south: 49.51,
  passage: [-28.41, -17.96] as Pt, radius: 3.53,
  escalator: { x: -14.61, z: -26.187, width: 3.262, end: -2.31 },
  lobby: { x: -7.034, z: 41.504, rx: 10.24, rz: 10.54, rear: 31.442, side: 3.551 },
};

export function shimaoPlates() {
  const { west, east, north, south, passage: [a, b], lobby: c, radius: r, escalator: e } = shimao52;
  const corner = Array.from({ length: 9 }, (_, j): Pt => {
    const t = Math.PI * j / 16;
    return [west + r * (1 - Math.sin(t)), a - r * (1 - Math.cos(t))];
  });
  const returnAngle = Math.asin((south - c.z) / c.rz);
  const bow = Array.from({ length: 17 }, (_, j): Pt => {
    const t = returnAngle + (Math.PI - returnAngle) * j / 16;
    return [c.x + c.rx * Math.cos(t), c.z + c.rz * Math.sin(t)];
  });
  const up: Pt[] = [[west, north], [east, north], [east, a], ...corner];
  const down: Pt[] = [[west, b], [east, b], [east, south], ...bow, [west, c.rear]];
  const x0 = e.x - .273, w = e.width / 2;
  const escalator: Pt[] = [[x0, e.z - w], [e.end, e.z - w], [e.end, e.z + w], [x0, e.z + w]];
  return { up, down, escalator, corner, bow };
}

// The mapped passenger path passes through the station and crosses the
// riverside footpath at the origin. Only the two side rooms are closed.
export const tangqiaoDock = {
  key: 'tangqiaoPier', way: 989307254,
  anchor: [782.9, 4298.8] as Pt, bearing: Math.atan2(21, 36.7),
  west: 4.65, east: 27.77, north: -5.19, south: 15.63,
  passage: 2.87, ramp: [-25.84, -2.69, 2.51] as const,
  gate: [20.32, 1.76, 16.389] as const,
};

// Four-storey brick building immediately south of the station.
// Its two gable ends can be identified in river and bus-stop photos.
export const tangqiaoPierHouse = {
  key: 'tangqiaoPierHouse',
  west: 2.24, east: 28.26, north: 19.17, south: 31.87,
  bay: { start: 26.18, width: 4.97, depth: .64 },
  porch: { depth: 2.07, width: 3.316 },
};

function pierGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  const { key, way, anchor: [x, z], bearing, west, east, north, south, passage, ramp, gate } = tangqiaoDock;
  const house = tangqiaoPierHouse;
  if (!keys.has(key) && !keys.has(house.key)) return;
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const pt = (u: number, v: number): Pt => [x + c * u - s * v, z + s * u + c * v];
  if (keys.has(house.key)) {
    const { west: a, east: b, north: l, south: r, bay, porch } = house;
    ground.push(obstacle(house.key, 16.4, [pt(a, l), pt(b, l), pt(b, r), pt(a, r)]),
      obstacle(house.key + 'Bay', 12.7, [pt(a, bay.start), pt(a, bay.start + bay.width),
        pt(a - bay.depth, bay.start + bay.width), pt(a - bay.depth, bay.start)]),
      obstacle(house.key + 'Porch', 3.9, [pt(b, l), pt(b + porch.depth, l),
        pt(b + porch.depth, l + porch.width), pt(b, l + porch.width)]));
  }
  if (!keys.has(key)) return;
  const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
  if (i < 0) return;
  const part = (role: string, height: number, a: number, b: number, l: number, r: number) =>
    obstacle(key + role, height, [pt(a, l), pt(b, l), pt(b, r), pt(a, r)]);
  ground.splice(i, 1, part('Office', 14, west, east, passage, south),
    part('Tickets', 14, west, east, north, -passage));
  const [a, b, d] = ramp, [u, v, post] = gate;
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'North' : 'South';
    ground.push(part(name + 'Rail', 1.28, a, b, side * d - .124, side * d + .124),
      part(name + 'Gate', 1.04, post - .04, u + .76, side * v - .18, side * v + .18),
      part(name + 'Light', 2.76, a - 1.09, a - .72, side * 3.634 - 1.138, side * 3.634 + 1.138));
  }
}

// North lobby of N1. Keep the station platform and both bends in
// service roads 1155731228 and 1155731225 clear of the old envelope.
export const tangqiaoBus = {
  key: 'tangqiaoHub', host: 'tangqiaoN1', way: 979459682,
  anchor: [827.1, 4367.9] as Pt, bearing: Math.atan2(30, 60),
  width: Math.hypot(60, 30), depth: Math.hypot(14.6, 29.2),
  inset: 2.16, scale: .957,
  rails: [[3.138, 7.041, -.272], [11.752, 15.129, -.407], [19.653, 26.127, -.132],
    [30.283, 34.924, .412]] as const,
  posts: [5.391, 11.391, 14.267, 20.515, 23.391, 29.391] as const,
  entrance: 17.391,
  information: 35.313,
  stops: [[11.913, -.361], [25.913, -.076]] as const,
  seats: [[6.375, 10.621], [24.068, 28.416]] as const,
};

export const tangqiaoStationWall = tangqiaoBus.inset * tangqiaoBus.scale +
  tangqiaoBus.depth * (1 - tangqiaoBus.scale) / 2;

function busGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  const { key, host, anchor: [x, z], bearing, width, depth, way, rails, posts, seats, stops } = tangqiaoBus;
  if (!keys.has(key) || !keys.has(host)) return;
  const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
  if (i < 0) return;
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const pt = (u: number, v: number): Pt => [x + c * u - s * v, z + s * u + c * v];
  const rect = (u: number, v: number, w: number, d: number) =>
    [pt(u, v), pt(u + w, v), pt(u + w, v + d), pt(u, v + d)];
  const limit = tangqiaoStationWall - .104;
  ground[i] = { ...ground[i], height: 40, points: [...rect(0, limit, width, depth - limit), pt(0, limit)] };
  ground.push(obstacle(key + 'Doors', 2.953, rect(tangqiaoBus.entrance - 3.04, limit - .346, 6.08, .346)),
    obstacle(key + 'Board', 2.74, rect(tangqiaoBus.information - 2.351, limit - .298, 4.702, .298)));
  rails.forEach(([a, b, d], i) =>
    ground.push(obstacle(key + 'Rail' + i, 1.134, rect(a - .043, d - .052, b - a + .086, .104))));
  posts.forEach((u, i) =>
    ground.push(obstacle(key + 'Post' + i, 3.3, rect(u - .215, 2.046, .43, .43))));
  stops.forEach(([u, v], i) =>
    ground.push(obstacle(key + 'Stop' + i, 3.6, rect(u - .284, v - .086, .568, .172))));
  seats.forEach(([a, b], i) =>
    ground.push(obstacle(key + 'Seat' + i, .853, rect(a, 2.021, b - a, .628))));
}

function shimaoGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  const { key, anchor: [x, z], way, bearing } = shimao52;
  if (!keys.has(key)) return;
  const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
  if (i < 0) return;
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const place = (plan: Pt[]) => plan.map(([u, v]): Pt => [x + c * u - s * v, z + s * u + c * v]);
  const { up, down, escalator } = shimaoPlates();
  ground.splice(i, 1, obstacle(key + 'North', 16.13, place(up)),
    obstacle(key + 'South', 17.99, place(down)), obstacle(key + 'Escalator', 5.66, place(escalator)));
}

export function applyLaobaiduCollision(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  ground.push(...laobaiduCollision(keys));
  baifudaGround(ground, keys);
  baifudaWestGround(ground, keys);
  bureauGround(ground, keys);
  bureauYardGround(ground, keys);
  jingchengGround(ground, keys);
  shimaoGround(ground, keys);
  pierGround(ground, keys);
  busGround(ground, keys);
  lantingGround(ground, keys);
  navaleGround(ground, keys);
  navaleCourtGround(ground, keys);
  puchengGround(ground, keys);
  pudianClubGround(ground, keys);
  pudianCourtGround(ground, keys);
  pudianGround(ground, keys);
  pudianYellowGround(ground, keys);
  pumingSchoolGround(ground, keys);
  punanGround(ground, keys);
  qianshenGround(ground, keys);
  tailongGround(ground, keys);
  xinmiaoGround(ground, keys);
  zhangOfficeGround(ground, keys);
  zhangRainGround(ground, keys);
  zhangShedsGround(ground, keys);
  yanlordGround(ground, keys);
  maoxingGround(ground, keys);
  zhendongGround(ground, keys);
}
