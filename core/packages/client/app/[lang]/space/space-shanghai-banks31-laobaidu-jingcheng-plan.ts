import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Rect = [number, number, number, number];
type Piece = { key: string; way: number; height: number; ring: Point[] };
const anchor: Point = [1286, 3972];
const heading = Math.atan2(-14, 45);
const c = Math.cos(heading), s = Math.sin(heading);
// Nos. 1 and 2 share a long slab. The storeys above the commercial block
// at no. 3 have their own, narrower northern footprint.
const south: Piece = {
  key: 'laobaiduJingchengSouth', way: 1429938720, height: 81.134,
  ring: [[-38.292, 19.443], [-38.292, 28.618], [-35.221, 28.618], [-35.221, 37.318],
    [7.538, 37.318], [7.538, 29.553], [10.746, 29.553], [10.746, 19.443]],
};
const north: Piece = {
  key: 'laobaiduJingchengNorth', way: 1429938721, height: 36.716,
  ring: [[-17.911, -22.566], [-17.911, -15.631], [-16.092, -15.631], [-16.092, -7.899],
    [6.876, -7.899], [6.876, -15.631], [8.742, -15.631], [8.742, -22.566]],
};
// Way 8722 includes the ground below both towers. Use their shared
// edges to remove those two solid overlaps from the podium.
const link: Piece = {
  key: 'laobaiduJingchengJi', way: 1429938722, height: 13.176,
  ring: [[8.742, -22.566], [12.861, -22.566], [12.861, 22.318], [10.746, 22.318],
    [10.746, 19.443], [-13.259, 19.443], [-13.259, -7.899], [6.876, -7.899],
    [6.876, -15.631], [8.742, -15.631]],
};
const parts = [south, north, link];
const east = link.ring[1][0], entrance = -5.936;
const parking = [-17.462, -14.788, 1.469, 9.558, 14.909]
  .map((u, i) => ({ u, v: 5.037, d: i === 2 ? 4.885 : 4.541, w: 1.864,
    h: i === 0 || i === 2 ? 1.751 : 1.454, face: i % 3 ? 1 : -1 }));
const booth: Rect = [-39.613, 45.079, -34.225, 48.675];
const bikes = [{ x: -38.617, z: 49.276, a: .084 }, { x: -36.457, z: 49.462, a: -.106 }];
const ramp: Rect = [-23.176, -18.046, -18.482, 6.583];
const beds: Rect[] = [[-31.184, 41.691, -13.629, 50.879], [-11.866, 41.661, 6.652, 52.281],
  [-37.138, -19.349, -31.467, 13.619], [-45.491, -19.349, -37.136, -13.228]];
const trees: Point[] = [[-46.761, 40.823], [-46.262, 32.931], [-45.683, 24.314],
  [-28.923, 46.024], [-23.416, 45.782], [-16.284, 48.117], [-9.426, 45.348],
  [-2.183, 48.714], [4.274, 46.52], [-34.848, 8.487], [-33.964, -.273], [-33.104, -7.817],
  [-34.216, -15.792], [-42.114, -16.191]];
export const jingcheng = { anchor, heading, parts, south, north, link, east, entrance, parking, booth, bikes, ramp, beds, trees };

export function jingchengGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!parts.every(p => keys.has(p.key))) return;
  const indices = parts.map(p => ground.findIndex(q => q.id === 'way/' + p.way));
  if (indices.some(i => i < 0)) return;
  function shape(id: string, plan: Point[], height: number): ShanghaiPolygon {
    const points = plan.map(([u, v]): Point => [anchor[0] + u * c - v * s, anchor[1] + v * c + u * s]);
    return { id, kind: 'building', height, points: [...points, points[0]] };
  }
  function rect(suffix: string, [a, b, u, v]: Rect, h: number) {
    ground.push(shape(link.key + suffix, [[a, b], [u, b], [u, v], [a, v]], h));
  }
  parts.forEach(({ way, ring, height }, i) => {
    ground[indices[i]] = shape('way/' + way, ring, height);
  });
  rect('Guard', booth, 3.784);
  rect('Ramp', ramp, 2.687);
  rect('Doors', [east - .144, -entrance - 1.507, east + 1.469, -entrance + 1.507], 3.582);
  bikes.forEach(({ x, z }, i) => rect('Bike' + i, [x - .842, z - .328, x + .842, z + .328], 1.185));
  parking.forEach(({ u, v, w, d, h }, i) =>
    rect('Car' + i, [east + v - d / 2, -u - w / 2, east + v + d / 2, -u + w / 2], h));
  beds.forEach((r, i) => rect('Beds' + i, r, .667));
  trees.slice(0, 3).forEach(([x, z], i) => rect('Tree' + i, [x - .162, z - .162, x + .162, z + .162], 3.7));
}
