import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The origin is the intersection of Waima Road and Huiguan Wharf Street.
// Positive u follows 1298040473 towards Laiyi Wharf Street. Positive v
// goes out to the river. Leave gaps for each side road and island 1007200351.
export const waimaKey = 'dongjiaduWaimaFront';
export const waimaOrigin: Point = [322.5, 4417.4];
export const waimaAngle = Math.atan2(-74.2, 32.9);
export const lundaWay = 1286966217;
export const lundaBays = 7, pedestalX = 4.631, pedestalZ = 3.481;
export const grade = .024;
export const aprons: Plan[] = [
  [[-69.82, -14.266], [-63.34, -18.42], [-39.435, -16.695], [-37.044, -46.76],
    [-30.68, -46.817], [-30.26, -36.083], [-11.581, -36.571], [-12.369, -70.546],
    [-5.103, -70.54], [-3.896, -10.72], [-5.63, -6.94], [-9.31, -6.88],
    [-10.912, -4.323], [-12.77, -3.786], [-69.82, -5.935]],
  [[5.21, -63.724], [84.379, -63.724], [86.273, -52.33], [86.333, -6.813],
    [83.329, -3.423], [11.76, -3.423], [8.495, -6.847], [6.196, -6.86],
    [4.06, -10.429]],
  [[91.824, -61.273], [120.181, -61.269], [120.159, -6.18],
    [117.218, -3.893], [94.063, -3.356], [91.776, -5.746]],
];

// The corner planting returns along both facades. Keep the short ends
// clear of the revolving doors and of the service street behind the piers.
export const lundaBeds: Plan[] = [
  [[55.595, -12.196], [71.759, -13.615], [82.632, -25.386],
    [84.274, -25.386], [84.274, -16.417], [81.632, -10.805], [76.281, -8.662],
    [55.595, -8.559]],
  [[35.826, -10.626], [41.551, -11.095], [41.607, -8.311], [35.719, -8.132]],
];

function world([u, v]: Point): Point {
  const c = Math.cos(waimaAngle), s = Math.sin(waimaAngle);
  return [waimaOrigin[0] + c * u - s * v, waimaOrigin[1] + s * u + c * v];
}

export function bindWaima(terrain: ShanghaiTerrain, host: ShanghaiPolygon, paving: boolean) {
  const beds: ShanghaiPolygon[] = (paving ? lundaBeds : []).map((path, i) => ({
    id: host.id + '/raised-bed-' + i, points: path.map(world),
    kind: 'building', minHeight: -.91, height: .478,
  }));
  const [[x, z], [a, b]] = host.points.slice(2, 4);
  const width = Math.hypot(x - a, z - b), c = (x - a) / width, s = (z - b) / width;
  for (const side of [-1, 1]) {
    const point = (du: number, dv: number): Point => {
      const u = pedestalX * side + du - width / lundaBays, v = pedestalZ + dv;
      return [(a + x) / 2 + c * u - s * v, (b + z) / 2 + s * u + c * v];
    };
    beds.push({
      id: host.id + '/pedestal/' + side,
      points: [point(-.699, -1.166), point(.699, -1.166), point(.699, 1.166), point(-.699, 1.166)],
      kind: 'building', minHeight: -.89, height: 1.843,
    });
  }
  if (terrain.openArcade(host, () => false, beds, [{ ...host, height: 80.17 }]) && paving)
    for (const path of aprons) terrain.addPaving(path.map(world), () => grade - .65);
}
