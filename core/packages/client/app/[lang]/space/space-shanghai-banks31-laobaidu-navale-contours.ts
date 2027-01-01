import { entranceWall, westWall } from './space-shanghai-banks31-laobaidu-navale-plan';
import { length, type Plan, type Point } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';

// Controls for the middle of the aluminium ribbon at each level. The
// two rows of sawtooth windows turn through 45 degrees independently
// of its smooth perimeter.
// First, tenth and thirteenth floor plans and the two elevations:
// https://www.gooood.cn/k-wah-riverside-e18-residence-by-atelier-ping-jiang-eid-arch-tianhua-architecture-design-ltd-aedas.htm
export const top = (n: number) => n ? 3.636 + (n - 1) * 3.036 : .152;
export type Wing = 'court' | 'north' | 'south';
export type Outline = { ring: Plan; west: number; terrace: [number, number] };

export function path(start: Point) {
  const ring: Plan = [start];
  function bend(a: Point, b: Point, c: Point, count: number) {
    const [x, y] = ring[ring.length - 1];
    for (let j = 1; j <= count; j++) {
      const u = j / count, v = 1 - u, l = v ** 3, m = 3 * v * v * u, r = 3 * v * u * u, t = u ** 3;
      ring.push([x * l + a[0] * m + b[0] * r + c[0] * t, y * l + a[1] * m + b[1] * r + c[1] * t]);
    }
  }
  const line = (x: number, t: number) => ring.push([x, t]);
  return { ring, line, bend };
}

function northEnd(k: number): Outline {
  const j = Math.max(0, k - 10);
  const l = -.617 + [0, 2.183, 3.832, 6.982][j], toe = 37.147 + [0, .619, 1.703, 6.547][j];
  const { ring, bend } = path([l + 4.814, toe + .263]);
  bend([l + 6.126, toe - .44], [l + 7.256, toe - .413], [l + 8.737, toe + .418], 3);
  const x = 19.74 - j * .339;
  bend([x - 2.247, toe + (j === 3 ? 1.367 : 4.177)], [x + (j === 3 ? .412 : 1.375), 44.386 + j * 1.443],
    [x - .116, 49.54 + j * .417], 5);
  bend([x - .765, 52.076], [17.427, 55.469], [16.75, 56.957], 3);
  bend([16.147, 58.32], [14.925, 58.944], [13.48, 58.332], 3);
  const high = 52.326 + (l + 1.621) * .436;
  bend([10.131, 56.933], [l + 4.612, high + 1.357], [l + 2.386, high], 4);
  bend([l + .522, high - .993], [l - .354, high - 3.744], [l + .055, high - 5.617], 4);
  bend([l + .551, high - 7.812], [l - 1.416, toe + 3.212], [l + 1.973, toe + 1.429], 4);
  return { ring, west: -1, terrace: [ring.length - 12, ring.length - 1] };
}

export function outline(wing: Wing, floor: number): Outline {
  if (wing === 'north') return northEnd(floor);
  const { ring, line, bend } = path([1.316, -.617]);
  let start = 0, end = 0;
  const cap = floor > 13;
  if (cap) {
    const x = [23.383, 20.326, 17.823][floor - 14];
    line(x - 3.573, -.617);
    bend([x - 1.326, -.617], [x, .677], [x, 2.593], 4);
    bend([x, 6.839], [x - 2.747, 10.732], [x - 7.165, 10.785], 5);
  } else {
    if (floor === 13) {
      line(24.405, -.617);
      bend([27.23, -.617], [27.079, .823], [29.936, .823], 4);
      bend([32.116, .823], [32.812, -.617], [34.812, -.617], 4);
    }
    line(40.044, -.617);
    bend([41.632, -.617], [42.219, .511], [42.009, 2.317], 3);
    if (floor === 13) {
      // A terrace faces the court below the last apartment on the
      // southeast corner. The creek side keeps its full width.
      bend([41.858, 4.809], [39.021, 6.254], [36.372, 6.82], 5);
      bend([31.634, 7.833], [27.817, 6.601], [25.812, 9.745], 4);
      bend([23.216, 13.816], [20.517, 14.524], [16.882, 14.212], 4);
    } else {
      bend([41.582, 6.156], [40.301, 10.529], [37.551, 12.389], 5);
      bend([34.762, 14.244], [31.244, 13.953], [27.723, 13.757], 4);
      bend([24.142, 13.561], [20.517, 14.524], [16.882, 14.212], 4);
    }
    bend([14.946, 14.041], [13.029, 14.184], [11.721, 15.473], 3);
  }
  if (wing === 'court') {
    bend([9.186, 17.934], [10.468, 21.419], [9.024, 24.154], 5);
    bend([7.381, 27.241], [8.712, 28.913], [6.828, 32.025], 4);
    bend([5.183, 34.744], [6.431, 35.611], [8.416, 36.631], 3);
    bend([15.57, 40.327], [21.126, 43.444], [19.712, 49.491], 7);
    bend([19.03, 52.366], [17.54, 55.268], [16.824, 56.973], 3);
    bend([16.203, 58.473], [14.719, 58.967], [13.48, 58.393], 3);
    if (floor === 8) {
      line(1.114, 52.747);
      start = ring.length - 1;
      bend([-2.618, 51.043], [-1.671, 45.218], [-6.679, 45.826], 5);
      bend([-8.437, 46.024], [-10.363, 46.772], [-11.816, 46.412], 3);
      end = ring.length - 1;
    } else {
      if (floor === 7) line(.354, 52.384);
      line(-11.602, 46.914);
    }
    bend([-13.787, floor === 8 ? 45.928 : 46.029], [-13.944, 44.771], [-13.379, 42.891], 3);
  } else {
    const t = 40.584 - (floor - 9) * 3.938;
    const x = -.651 - .29783 * (t - 3.72);
    const shoulder = .29783 * (40.584 - t) + 5.318;
    if (floor < 13) {
      const y = t - 8.457;
      bend([9.563, 17.502], [shoulder + 2.016, y - 3.431], [shoulder, y], floor < 12 ? 6 : 3);
    }
    start = ring.length - 1;
    const [u, h] = ring[start];
    bend([u - 1.866, h + .079 + (t - h) * .287], [x + 7.364, t - 1.017], [x + 3.466, t - .062], 6);
    bend([x + 1.201, t + .531], [x - .729, t - .914], [x, t - 3.72], 4);
    end = ring.length - 1;
  }
  const west = ring.length - 1;
  line(-1.173, 1.748);
  bend([-.814, .551], [-.205, -.617], ring[0], 3);
  ring.pop();
  if (floor === 1) {
    // The entrance is two storeys tall. Draw the first floor plate
    // behind its glass instead of running the balcony across the lobby.
    ring.splice(20, 11, ...inset(entranceWall, .257).slice(10, 19));
    return { ring, west: west - 2, terrace: [start, end] };
  }
  return { ring, west, terrace: [start, end] };
}

export function inset(ring: Plan, width: number) {
  const closed = [ring[ring.length - 1], ...ring, ring[0]];
  return ring.map((_, i) => offsetPoint(closed, i + 1, width));
}

export function shell(plan: Outline, floor: number): Plan {
  if (floor === 1) return entranceWall;
  const { west } = plan;
  const bounds = inset(plan.ring, .928);
  // The glazing steps back above the colonnade. The balcony slab
  // continues past the recessed bays with its original radius.
  if (floor <= 8 || west < 0 && floor <= 12) {
    const i = floor <= 8 ? 33 : 4;
    const offsets = floor <= 8 ? [1.467, 1.814, 1.68, .471] : [1.815, 1.623, .475];
    offsets.forEach((d, j) => {
      bounds[i + j][0] -= d * .616;
      bounds[i + j][1] += d * .797;
    });
  }
  if (west >= 0) {
    const fold = westWall(bounds[west][1] + .354).reverse();
    if (length(fold[0], bounds[west]) < .729) fold.shift();
    bounds.splice(west + 1, 0, ...fold);
  }
  return bounds;
}
