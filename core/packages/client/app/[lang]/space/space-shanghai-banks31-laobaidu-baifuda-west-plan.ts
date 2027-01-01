import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];

// The two rows stand at a different angle to the tower. Each porch
// occupies the space between a pair of projecting kitchen windows.
export const baifudaRows = [
  { key: 'laobaiduBaifuda02', way: 1429734860, origin: [1361.75, 3596.925] as Point,
    heading: Math.atan2(-14.15, 50.7), width: Math.hypot(50.7, 14.15), lane: 7.4 },
  { key: 'laobaiduBaifuda06', way: 1429734861, origin: [1374.7, 3632.825] as Point,
    heading: Math.atan2(-15.25, 55), width: Math.hypot(55, 15.25), lane: 4.3 },
];
export type BaifudaRow = typeof baifudaRows[number];
export const porch = { face: -6.53, front: -8.886, width: 3.214, step: .804 };
export const gardens = { half: 1.201, depth: 2.317, offset: 3.029 };
export const treeStations = [-23.42, -17.08, -10.75, -4.277, 3.141, 11.721, 18.691, 25.06];
export const treeAxis = 13.742;

export function baifudaWestGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  for (const { key, origin: [x, z], heading: a, width } of baifudaRows) {
    if (!keys.has(key)) continue;
    const c = Math.cos(a), s = Math.sin(a);
    const p = (u: number, v: number): Point => [x + u * c - v * s, z + u * s + v * c];
    function rect(name: string, u: number, v: number, w: number, d: number, height: number) {
      const l = u - w / 2, r = u + w / 2, b = v - d / 2, t = v + d / 2;
      ground.push({ id: key + name, kind: 'building', height,
        points: [p(l, b), p(l, t), p(r, t), p(r, b), p(l, b)] });
    }
    for (let j = 0; j < 4; j++) {
      const x = width * (j - 1.5) / 4, a = porch.front - porch.step, b = porch.face;
      rect('Portal' + j, x, (a + b) / 2, porch.width, b - a, 4.113);
      for (const s of [-1, 1]) {
        rect('Bed' + j + (s < 0 ? 'West' : 'East'), x + s * gardens.offset,
          b - gardens.depth / 2, gardens.half * 2, gardens.depth, .735);
      }
    }
    treeStations.forEach((u, i) => rect('Trunk' + i, u, treeAxis, .288, .288, 3.458));
  }
}
