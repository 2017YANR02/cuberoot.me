import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Obstacle = readonly [u: number, v: number, width: number, depth: number, height: number];

const origin: Point = [1418, 3587];
const heading = Math.atan2(-2.5, 17.2);
const across = Math.hypot(2.726, 33.355);
const angle = Math.atan2(-33.355, 2.726);
const gateX = 23.719;
const lane = -14.596;
const gateRoom = [19.842, -22.384, 9.726, 5.697, 3.553] as const;
const gate = [[gateX, lane + 4.196], [gateX, lane - 4.196]] as Point[];
const door = [-1.471, -7.365, 5.167, 1.986, 4.209] as const;
const careFront: Point = [18.687, 24.0375];
const plantBoxes = [[-6.872, 13.814], [-4.168, 13.814], [-1.466, 13.814],
  [6.973, 8.278], [14.797, 8.278]] as Point[];

// The south side of the gate follows the rounded stone wall in the 2021
// entrance view. Reuse its outline for planting and for the walk boundary.
function corner(): Point[] {
  const p: Point[] = [[19.073, -9.801], [23.891, -9.801]];
  for (let i = 1; i <= 10; i++) {
    const t = i * Math.PI / 20;
    p.push([23.891 + 10.226 * Math.sin(t), .386 - 10.187 * Math.cos(t)]);
  }
  p.push([34.117, 5.282], [19.073, 5.282]);
  return p;
}
export const baifuda = {
  origin, heading, tower: 1429734879, key: 'laobaiduBaifuda',
  gateRoom, gate, door, lane, garden: corner(),
  care: { way: 1429734880, key: 'laobaiduWeifangCare', front: careFront, angle, across,
    plantBoxes, tree: [12.327, 10.921] as Point },
};

export function baifudaGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  const { key, garden, care } = baifuda;
  if (!keys.has(key) && !keys.has(care.key)) return;
  const point = ([u, v]: Point, a: number, [x, z]: Point): Point => [
    x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a),
  ];
  const add = (id: string, shape: Point[], height: number) => {
    const points = shape.map(p => point(p, heading, origin));
    ground.push({ id, kind: 'building', height, points: [...points, points[0]] });
  };
  const rect = (id: string, [u, v, w, d, height]: Obstacle, onFront = false) => {
    const a = u - w / 2, b = u + w / 2, l = v - d / 2, r = v + d / 2;
    const p: Point[] = [[a, l], [b, l], [b, r], [a, r]];
    add(id, onFront ? p.map(q => point(q, angle, careFront)) : p, height);
  };
  if (keys.has(key)) {
    add(key + 'Garden', garden, .664);
    rect(key + 'Booth', gateRoom);
    rect(key + 'Doors', door);
    gate.forEach(([x, y], i) => rect(key + 'Post' + i, [x, y, .842, .842, 2.87]));
    rect(key + 'Barrier', [gateX + .616, lane - 3.175, .607, .631, 4.978]);
    rect(key + 'Board', [gateX - .162, -7.341, .512, 5.486, 1.856]);
  }
  if (keys.has(care.key)) {
    const prefix = care.key;
    rect(prefix + 'Terrace', [0, .594, across - .319, 1.202, 1.228], true);
    rect(prefix + 'Tree', [care.tree[0], care.tree[1], .367, .367, 3.214], true);
    plantBoxes.forEach(([x, z], i) => rect(prefix + 'Box' + i, [x, z, 2.239, 1.331, .727], true));
  }
}
