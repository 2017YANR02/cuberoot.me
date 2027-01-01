import type { Plan, Point } from './space-shanghai-block';

// Southwest end of the former 694630313 shell. Positive u follows its
// long edge to the pond. Positive d faces the PICC building and Fuyou Rd.
export const danfengAxis: [number, number, number] = [-856.7, 2562.8, Math.atan2(-15.5, 19.5)];
const [x, z, angle] = danfengAxis;
const c = Math.cos(angle), s = Math.sin(angle);
export const danfengPoint = ([u, d]: Point): Point => [x + u * c - d * s, z + u * s + d * c];
export const danfengWay = 694630313;
export const danfengKey = 'shiliupuDanfeng';
export const forecourt = .417, approach = .149;
export const galleryLevel = 7.537, lookout = 8.233;
export const balconyTop = 4.173;

function run(a: Point, b: Point, from: number, to: number, width: number, count = 0) {
  return { a, b, from, to, width, count };
}
export type Flight = ReturnType<typeof run>;

// The long west wing carries the stone walk above the glass café.
export const westWalk = run([0, 2.576], [16.435, 2.576], galleryLevel, galleryLevel, 3.674);
export const westStep = run(westWalk.b, [17.66, 2.576], galleryLevel, lookout, 3.674, 4);

// The lower turn in the east stair sits below the upper landing. Preserve
// both heights so a walker under the terrace stays on the first return.
export const eastSteps = [
  run([23.482, 11.792], [23.482, 7.727], forecourt, 2.791, 1.969, 14),
  run([21.071, 7.727], [21.071, 11.792], 2.791, 5.164, 1.839, 14),
  run([19.157, 11.792], [19.157, 7.727], 5.164, galleryLevel, 1.837, 14),
  run([20.474, 5.551], [20.474, 4.346], galleryLevel, lookout, 1.838, 4),
];
export const entryWalk = run([19.317, 18.344], [24.186, 13.277], approach, forecourt, 2.426);
export const eastLip = run([17.936, 19.781], entryWalk.a, .012, approach, entryWalk.width);

// [minimum u, maximum u, minimum d, maximum d, elevation] in plot metres.
export type Surface = [number, number, number, number, number];
export const eastFlats: Surface[] = [
  [20.151, 24.466, 5.621, 7.727, 2.791],
  [18.238, 21.99, 11.792, 13.683, 5.164],
  [18.238, 22.089, 5.551, 7.727, galleryLevel],
];
export const highDeck: Surface = [17.66, 25.042, -6.437, 4.346, lookout];
export const cafeRoof: Surface = [22.089, 31.782, 4.346, 10.175, galleryLevel];
export const arrival: Surface = [22.397, 28.36, 11.792, 14.571, forecourt];

export function rect(u: number, d: number, w: number, depth: number): Plan {
  return [[u - w / 2, d - depth / 2], [u + w / 2, d - depth / 2],
    [u + w / 2, d + depth / 2], [u - w / 2, d + depth / 2]];
}

export const piers: [number, number][] = [
  [18.625, -5.479], [24.048, -5.479], [24.048, .351],
  [28.468, 4.707], [28.468, 9.793], [30.769, 13.097],
  [.789, .594], [.789, 6.952], [9.223, .594], [9.223, 6.952],
];
export const turnsWall: Surface = [22.019, 22.415, 7.618, 14.034, 9.02];
export const cheek: Surface = [30.468, 30.89, 10.251, 14.199, 2.392];
export const stairSupport: Surface = [18.114, 18.49, 7.593, 13.678, 4.69];
export const returnBase: Surface = [18.133, 19.251, 11.822, 13.632, 4.879];
export const lookoutWall: Surface = [23.808, 24.246, -1.747, 3.491, 10.738];
export const hall: Surface = [17.982, 24.681, -1.858, 5.458, balconyTop];
export const room: Surface = [24.681, 26.97, 1.478, 4.496, balconyTop];
export const roundel: Surface = [14.192, 18.263, .381, 6.938, balconyTop - .398];
export const crownWalk: Surface = [25.042, 31.116, 3.067, 4.346, galleryLevel];
