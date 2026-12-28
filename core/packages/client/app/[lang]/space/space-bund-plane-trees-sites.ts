import { offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';

// Stations are Z values on the *east* kerb of Zhongshan Road. The trees
// seen in front of Nos. 23 and 24 from across the river are on the plaza
// side of the traffic. Leave the entire historic building frontage open.
type Species = 'plane' | 'camphor' | 'ginkgo';
type Crown = [height: number, radius: number, species?: Species, staked?: boolean];
type Grate = [station: number, setback: number, ...crown: Crown];
type Planting = [along: number, towardsRiver: number, ...crown: Crown];
type Border = {
  station: number;
  setback: number;
  length: number;
  width: number;
  trees: Planting[];
  hedge?: 'river' | 'street';
};
type Stretch = { name: string; grates: Grate[]; borders: Border[] };

const north: Stretch = {
  name: 'Beijing East Road',
  grates: [
    [1227.5, 4.78, 8.67, 2.33], [1236.4, 4.53, 9.86, 2.67], [1245.8, 4.67, 9.22, 2.52],
    [1261.7, 4.49, 9.44, 2.33], [1270.5, 4.78, 10.58, 2.69], [1279.5, 4.64, 10.7, 2.71],
    [1294.9, 4.42, 8.57, 2.28], [1303.6, 4.56, 9.64, 2.57], [1311.8, 4.51, 8.11, 2.18],
    // Two young trees framing the doorway of the Bank of China. Projected
    // on its original 28.1 m frontage their offsets are -5.60 and +5.60 m.
    [1324.16, 4.35, 8.83, 2.17, 'plane', true], [1335.22, 4.35, 9.32, 2.31, 'plane', true],
    [1346.5, 4.69, 10.46, 2.56], [1355.4, 4.77, 9.45, 2.49], [1363.2, 4.62, 7.94, 2.12],
  ],
  borders: [
    { station: 1272, setback: 11.06, length: 19.4, width: 3.27, hedge: 'river',
      trees: [[-5.29, -.12, 8.76, 2.65, 'camphor'], [4.85, -.21, 9.75, 2.43]] },
    { station: 1300.2, setback: 11.43, length: 16.45, width: 3.11,
      trees: [[-4.35, .06, 8.06, 2.19], [4.74, -.17, 8.73, 2.45, 'camphor']] },
  ],
};

// Clear the broad, heavily used approaches to Chen Yi Square. The pairs
// to the south share long, low granite kerbs with grass between the trunks.
const middle: Stretch = {
  name: 'Jiujiang Road',
  grates: [
    [1476.8, 4.78, 10.3, 2.83], [1484.2, 4.64, 8.72, 2.25],
    [1568.1, 5.25, 8.67, 2.49], [1576.4, 5.44, 9.51, 2.37],
    [1586.1, 5.46, 10.69, 2.91],
  ],
  borders: [
    { station: 1437.2, setback: 6.06, length: 16.1, width: 3.29,
      trees: [[-4.06, -.15, 9.32, 2.64, 'camphor'], [4.01, .16, 8.27, 2.59, 'camphor']] },
    { station: 1462.2, setback: 6.16, length: 15.67, width: 3.18,
      trees: [[-4.17, .03, 9.08, 2.53], [3.98, -.11, 10.47, 2.78]] },
    { station: 1457.9, setback: 20.19, length: 21.37, width: 4.78, hedge: 'river',
      trees: [[-6.99, -.16, 9.33, 2.55], [.55, -.15, 10.56, 2.73], [7.28, .26, 9.78, 2.41]] },
    { station: 1506.8, setback: 17.12, length: 12.38, width: 3.86,
      trees: [[-3.38, -.22, 9.59, 2.63], [3.44, .12, 8.77, 2.28]] },
    { station: 1539.3, setback: 7.26, length: 19.78, width: 4.13,
      trees: [[-6.52, -.27, 8.88, 2.41], [.05, .29, 9.83, 2.69], [6.71, -.03, 8.54, 2.33]] },
    { station: 1542.6, setback: 17.75, length: 24.25, width: 4.46, hedge: 'street',
      trees: [[-7.89, .11, 10.27, 2.86], [.52, .26, 9.86, 2.61], [8.88, .13, 9.36, 2.56]] },
    { station: 1584.8, setback: 16.54, length: 17.32, width: 5.58,
      trees: [[-4.74, -.51, 9.69, 2.72, 'camphor'], [4.05, .68, 10.39, 2.86]] },
    // Maintain a clear route behind the canopies to the finance terrace
    // and a transverse break by the Hankou Road crossing.
    { station: 1616.8, setback: 8.67, length: 25.2, width: 9.13,
      trees: [[-8.82, -2.59, 8.73, 2.3], [-1.13, -2.74, 10.64, 2.65], [7.31, -2.5, 9.3, 2.63],
        [-6.42, 2.51, 9.52, 2.72], [2.4, 2.56, 9.07, 2.37], [9.12, 2.49, 8.68, 2.36]] },
    { station: 1651.1, setback: 8.64, length: 29.85, width: 9.34, hedge: 'river',
      trees: [[-11.6, -2.61, 10.21, 2.59], [-3.31, -2.68, 9.73, 2.38], [4.18, -2.67, 9.84, 2.82],
        [11.67, -2.68, 8.91, 2.51], [-9.07, 2.26, 9.49, 2.71], [-1.85, 2.29, 8.74, 2.24],
        [6.47, 2.32, 10.51, 2.78]] },
  ],
};

// The open foreground of the bull and the information screen has no
// avenue. The path (way/745201533) bends towards the road south of the
// Guangdong Road crossing. Place the next trees on its river side.
const south: Stretch = {
  name: 'Guangdong Road',
  grates: [
    [1844.5, 4.42, 8.66, 2.28], [1853.1, 4.25, 9.28, 2.61], [1862.5, 4.31, 9.78, 2.52],
    [1882.9, 4.38, 8.57, 2.25], [1890.2, 4.18, 10.28, 2.83],
    [1906.8, 8.27, 9.13, 2.21], [1915.3, 7.96, 10.15, 2.49], [1923.3, 7.74, 9.04, 2.39],
    [1933.9, 7.56, 9.56, 2.73], [1942.3, 7.62, 10.44, 2.48], [1951.4, 7.97, 9.85, 2.28],
    [1964.4, 8.26, 10.89, 2.65], [1972.6, 8.43, 9.33, 2.26],
    [2005.4, 3.44, 7.62, 1.94, 'plane', true], [2013.3, 3.33, 6.89, 1.86, 'plane', true],
  ],
  borders: [
    { station: 1862.2, setback: 15.74, length: 29.1, width: 7.65, hedge: 'river',
      trees: [[-10.86, -1.67, 10.51, 2.62], [-2.54, -1.61, 9.53, 2.53], [5.14, -1.86, 10.63, 2.71],
        [11.18, -1.44, 8.23, 2.15], [-6.52, 1.71, 8.29, 2.48, 'camphor'], [2.11, 1.69, 9.86, 2.6]] },
    { station: 1887.4, setback: 15.28, length: 13.38, width: 7.12,
      trees: [[-3.48, .57, 10.05, 2.54], [3.07, -.89, 9.97, 2.66]] },
    { station: 1912.4, setback: 14.61, length: 19.18, width: 6.29,
      trees: [[-6.51, -.37, 8.52, 2.33], [.38, 1.02, 9.14, 2.62], [6.75, -.76, 9.81, 2.39]] },
    { station: 1942.6, setback: 13.94, length: 32.73, width: 7.77, hedge: 'street',
      trees: [[-12.77, -1.64, 10.48, 2.54], [-4.85, -1.77, 9.77, 2.61], [3.89, -1.54, 9.85, 2.54],
        [12.56, -1.33, 10.4, 2.72], [-8.71, 1.91, 8.29, 2.16], [.53, 2.11, 8.52, 2.35],
        [8.71, 1.98, 8.67, 2.24, 'plane', true]] },
    { station: 1970.42, setback: 13.24, length: 14.46, width: 7.11,
      trees: [[-4.38, -.56, 9.37, 2.54], [3.51, .86, 8.1, 2.32, 'plane', true]] },
  ],
};

// Short parallel lines of young ginkgos beside Yan'an East Road. The
// opening lines up with way/745201531. Keep the grove behind its landing.
for (const setback of [12.8, 18.23, 23.72]) {
  const index = south.borders.length;
  for (const station of [1988.2, 2007.41]) {
    south.borders.push({
      station, setback, length: 12.52, width: 2.27,
      trees: [[-3.04, 0, 7.06 + .57 * Math.sin(index + station), 1.71, 'ginkgo'],
        [3.13, 0, 7.38 + .55 * Math.cos(index + station), 1.86, 'ginkgo']],
    });
  }
}

export function treeSites(roads: ShanghaiRoad[]) {
  const center: Plan = [];
  for (const id of [40301368, 1298040465]) {
    const road = roads.find(r => r.id === id);
    if (!road) throw Error('Missing Zhongshan Road carriageway ' + id);
    center.push(...road.points.slice(center.length ? 1 : 0));
  }
  const curb = center.map((_, i) => offsetPoint(center, i, 3.5)).reverse();
  function frame(station: number, setback: number) {
    const i = curb.findIndex(([, z]) => z >= station);
    const [x, z] = curb[i - 1], [x1, z1] = curb[i];
    const slope = (x1 - x) / (z1 - z), angle = Math.atan2(1, slope);
    const a = Math.cos(angle), b = Math.sin(angle);
    const cx = x + (station - z) * slope + setback * b, cz = station - setback * a;
    const point = (u: number, v: number): Point => [cx + u * a + v * b, cz + u * b - v * a];
    return { x: cx, z: cz, angle, point };
  }
  return [north, middle, south].map(({ name, grates, borders }) => ({
    name,
    grates: grates.map(([z, d, h, r, species = 'plane', staked = false]) =>
      ({ ...frame(z, d), h, r, species, staked })),
    borders: borders.map(({ station, setback, length, width, trees, hedge }) => {
      const f = frame(station, setback);
      return { ...f, length, width, hedge, trees: trees.map(([u, v, h, r, species = 'plane', staked = false]) => {
        const [x, z] = f.point(u, v);
        return { x, z, h, r, species, staked };
      }) };
    }),
  }));
}

export type TreeSite = ReturnType<typeof treeSites>[number];
export type Specimen = TreeSite['borders'][number]['trees'][number];
