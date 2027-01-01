import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];

// West gate of lane 580. Only its posts and the open leaves touch grade.
// Keep the centreline of service 1429697295 open under the metal nameplate.
export const puchengGate = {
  key: 'laobaiduPucheng01',
  anchor: [1040.6, 2941.4] as Point,
  heading: Math.atan2(-23.3, 53.6),
  gate: [-33.871, -9.467] as Point,
  posts: 3.638,
  post: .921,
  leafInset: .443,
  booth: [-33.208, -15.868, 3.613, 4.502] as const,
};

export const puchengRows = [
  { first: 1, way: 1429697283, origin: puchengGate.anchor, key: puchengGate.key,
    render: 0xe1c6b7, across: -34.643, stations: [1.644, 10.127, 21.068] },
  { first: 4, way: 1429697284, origin: [1052.1, 2970.4] as Point, key: 'laobaiduPucheng04',
    render: 0xd9b49f, across: -33.912, stations: [3.689, 10.419, 21.466] },
  { first: 7, way: 1429697285, origin: [1064.25, 2998.15] as Point, key: 'laobaiduPucheng07',
    render: 0xd6bd94, across: -34.063, stations: [3.235, 9.223] },
];

export function puchengGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  const { key, heading, gate: [u, v], posts, post, booth, leafInset } = puchengGate;
  if (!puchengRows.some(row => keys.has(row.key))) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  const rect = (role: string, a: number, b: number, w: number, d: number, height: number,
    [x, z] = puchengGate.anchor) => {
    const pt = (a: number, b: number): Point => [x + a * c - b * s, z + a * s + b * c];
    const l = a - w / 2, r = a + w / 2, n = b - d / 2, t = b + d / 2;
    ground.push({ id: role, kind: 'building', height,
      points: [pt(l, n), pt(r, n), pt(r, t), pt(l, t), pt(l, n)] });
  };
  if (keys.has(key)) {
    for (const sign of [-1, 1]) {
      const axis = key + (sign < 0 ? 'North' : 'South');
      rect(axis + 'Post', u, v + sign * posts, post, post, 5.951);
      rect(axis + 'Leaf', u + 1.609, v + sign * (posts - leafInset), 2.572, .176, 2.093);
    }
    rect(key + 'Porter', booth[0], booth[1], booth[2], booth[3], 3.644);
  }
  for (const { key: id, origin, across, stations } of puchengRows) {
    if (!keys.has(id)) continue;
    stations.forEach((pos, i) => rect(id + 'Trunk' + i, across, pos, .272, .272, 3.267, origin));
  }
}
