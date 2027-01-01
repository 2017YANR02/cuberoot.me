import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Rect = [left: number, north: number, right: number, south: number];
const anchor: Point = [986.5, 4592.7], heading = Math.atan2(4.7, 51.7);
const way = 369549528, west = 1005505116, east = 1005505117;
const key = 'laobaiduYanlordBase', square = 'laobaiduYanlordSquare', gate = 'laobaiduYanlordGate';
const requires = [way, west, east];
const podium: Point[] = [[-.109, -.091], [51.802, -.091], [51.802, 63.081],
  [-26.016, 63.081], [-26.016, 19.314], [-.109, 19.314]];
// The two southern towers retain their separate OSM rings. Translate the
// upper-storey outlines from 3D-GloBFP 2435:614945 and 614962 onto the
// common podium, keeping the re-entrant corners along the garden.
const nw: Point[] = [
  [-24.678, 28.478], [-24.678, 42.228], [-23.332, 44.305], [-21.384, 44.982],
  [-20.382, 44.982], [-20.382, 56.659], [-18.669, 57.976], [-15.65, 57.976],
  [-15.65, 60.003], [-4.748, 60.003], [-4.748, 57.976], [-1.536, 57.976],
  [.094, 56.512], [.094, 44.982], [3.547, 44.982], [5.314, 43.711],
  [5.681, 41.949], [5.681, 28.478],
];
const ne: Point[] = [
  [21.876, 19.625], [21.876, 39.915], [25.663, 39.915], [25.663, 57.22],
  [45.666, 57.22], [45.666, 39.913], [49.969, 39.913], [49.969, 19.625],
  [41.653, 19.625], [41.653, 17.747], [31.509, 17.747], [31.509, 19.625],
];
const cars = [
  { u: -40.42, v: 92.45, w: 1.874, d: 4.633, h: 1.502, face: -1 },
  { u: -37.514, v: 92.72, w: 1.803, d: 4.372, h: 1.443, face: -1 },
  { u: -25.61, v: 93.21, w: 1.892, d: 4.553, h: 1.608, face: -1 },
  { u: 5.451, v: 69.297, w: 1.839, d: 4.507, h: 1.448, face: 1 },
  { u: 8.221, v: 69.327, w: 1.866, d: 4.538, h: 1.726, face: 1 },
];
const beds: Point[][] = [
  [[-55.221, 73.49], [-47.177, 79.201], [-19.592, 81.461], [-17.65, 76.724],
    [-20.954, 69.756], [-27.783, 66.645], [-42.123, 66.937]],
  [[-12.697, 80.337], [-4.736, 85.522], [9.471, 88.624], [14.558, 84.71],
    [15.336, 79.429], [3.397, 75.675], [-6.114, 75.377]],
  [[-51.277, 51.651], [-45.289, 56.234], [-36.623, 51.621], [-34.837, 38.093],
    [-39.294, 31.413], [-43.521, 31.41]],
  [[-83.139, 129.841], [-54.553, 128.123], [-54.041, 108.571],
    [-65.32, 92.799], [-73.031, 105.009]],
  [[-33.194, 136.882], [-5.198, 139.18], [-5.01, 134.586], [-25.657, 131.219]],
  [[4.121, 140.127], [15.817, 141.274], [18.624, 137.431], [4.409, 135.111]],
];
const booth: Rect = [55.943, 67.778, 60.847, 72.219];
const wall: Point[] = [[-38.13, 11.571], [-58.208, 62.834], [-84.961, 129.756],
  [-83.39, 134.458], [-35.989, 139.268], [-7.665, 141.89]];
const corner: Point[] = [[5.861, 143.062], [36.498, 145.811], [39.27, 143.106], [56.194, 91.377]];
const avenue: Point[] = [[61.736, 72.784], [65.627, 60.41], [67.132, 34.559], [64.447, .757]];
const eastBed: Rect = [20.633, 86.272, 35.871, 95.135];
export const yanlord = { anchor, heading, key, square, gate, requires, way, west, east, podium, nw, ne,
  cars, beds, booth, wall, corner, avenue, eastBed };

export function yanlordGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(square) && !keys.has(gate)) return;
  if (!requires.every(w => ground.some(p => p.id === 'way/' + w))) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function shape(id: string, plan: Point[], height: number) {
    const points = plan.map(([x, z]): Point => [anchor[0] + x * c - z * s, anchor[1] + x * s + z * c]);
    ground.push({ id, kind: 'building', height, points: [...points, points[0]] });
  }
  function rect(id: string, [a, b, d, e]: Rect, h: number) {
    shape(id, [[a, b], [a, e], [d, e], [d, b]], h);
  }
  if (keys.has(square)) {
    for (const [i, { u, v, w, d, h }] of cars.entries()) {
      rect(square + 'Car' + i, [u - w / 2, v - d / 2, u + w / 2, v + d / 2], h);
    }
    beds.forEach((plan, i) => shape(square + 'Bed' + i, plan, 1.081));
    rect(square + 'BedEast', eastBed, 1.312);
  }
  if (keys.has(gate)) {
    rect(gate + 'House', booth, 3.718);
    [wall, corner, avenue].forEach((points, i) => {
      for (let j = 1; j < points.length; j++) {
        const [x, z] = points[j - 1], [u, v] = points[j];
        const t = .213 / Math.hypot(u - x, v - z), a = (u - x) * t, b = (v - z) * t;
        shape(gate + 'Wall' + i + '_' + j,
          [[x + b, z - a], [x - b, z + a], [u - b, v + a], [u + b, v - a]], 2.462);
      }
    });
  }
}
