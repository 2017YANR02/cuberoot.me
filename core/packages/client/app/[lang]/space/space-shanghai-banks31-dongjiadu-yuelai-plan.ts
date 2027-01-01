import { atSurvey, bayObstacle, bayRect, spanFrame, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { lantingKeys } from './space-shanghai-banks31-dongjiadu-lanting-place';
import { bindLanting } from './space-shanghai-banks31-dongjiadu-lanting-world';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const zhongfuWay = 505636155, yuelaiWay = 505636156;
export const zhongfuKey = 'dongjiaduZhongfu', yuelaiKey = 'dongjiaduYuelai';
export const hotelKey = 'dongjiaduZhongfuHotel', annexKey = 'dongjiaduYuelaiShops';
export const courtyardKey = 'dongjiaduYuelaiCourt';
export const origin: Point = [-389, 3434];
export const south: Point = [-399, 3480];
export const first = 4.46, pitch = 3.24, plinth = first + 5 * pitch;
export const officePitch = 3.128, officeRoof = plinth + 12 * officePitch;
export const shopHeight = 4.329, homePitch = 2.916, homeRoof = shopHeight + 15 * homePitch;
export const westRoof = shopHeight + 5 * homePitch, eastRoof = shopHeight + 2 * homePitch;

// Three wings abut the two existing footprints. Derive the shared corners
// of the north annex from the original outline, including the far end
// of the western wall of the office tower.
export function hotel(tower: Plan): Plan {
  const [a, b, c, d] = tower;
  const f = (x: number, a: Point, b: Point): Point => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
  return [
    [-416.6, 3416.6], [-406.9, 3416.5], [-370.1, 3411.1], f(-367.3, d, c),
    c, b, a, tower[11], f(-391.261, tower[11], tower[10]),
    [-411.7, 3447.1], [-413.8, 3454.2], [-428.9, 3450.1], [-420.44, 3422.3],
  ];
}
export const westWing: Plan = [
  [-435, 3468], [-429, 3463.1], [-427.9, 3478.5],
  [-429.6, 3483.7], [-439.329, 3479.33],
];
export const eastWing: Plan = [
  [-372.7, 3480.2], [-357.8, 3480.9], [-356.3, 3498],
  [-372.4, 3493.7],
];
export const court: Plan = [
  [-422.816, 3410.268], [-407.18, 3410.68], [-361.318, 3403.424],
  [-360.5, 3424.218], [-360.075, 3426.875], [-352.373, 3482.087],
  [-347.424, 3511.6], [-367.834, 3513.961], [-389.25, 3510.6],
  [-411.634, 3500.095], [-443.943, 3484.875], [-440.67, 3475.601],
  [-435.243, 3460.927], [-428.582, 3439.834], [-423.739, 3422.213],
];
export const grade = .079;
export const lamps: Plan = [
  [-420.651, 3411.725], [-395.713, 3410.12], [-364.274, 3405.936],
  [-361.773, 3426.282], [-357.068, 3456.881], [-353.78, 3481.439],
  [-354.419, 3510.569], [-382.388, 3510.496], [-400.884, 3502.589],
  [-420.074, 3494.696], [-441.762, 3484.024], [-434.018, 3460.822],
  [-425.972, 3435.024], [-408.89, 3456.741], [-378.883, 3465.293],
];
export const stands: Survey[] = [
  { centre: [-397.745, 3501.169], angle: 0.431, w: 7.185, d: 2.08, h: 1.22 },
  { centre: [-374.31, 3505.821], angle: 0.152, w: 5.775, d: 2.19, h: 1.22 },
  { centre: [-399.34, 3469.183], angle: 0.038, w: 6.417, d: 2.024, h: 1.22 },
];
export const stairs = (plan: Plan) => spanFrame(plan[3], plan[2], 2.472, plinth + 1.124);
export const stairLength = 8.628;
export const gate: Survey = { centre: [-365.096, 3434.13], angle: -1.634, w: 10.826, d: .785, h: 2.684 };
export const gatePosts = [-5.06, -3.187, 3.01, 5.084];
export const gateTracks = [[-.079, 5.424], [4.077, 1.52]];
export const yuelaiKeys = [zhongfuKey, yuelaiKey, hotelKey, annexKey, courtyardKey, ...lantingKeys];

export function bindYuelai(terrain: ShanghaiTerrain, host: ShanghaiPolygon, keys: ReadonlySet<string>) {
  const north = host.id === 'way/' + zhongfuWay;
  if (!north && host.id !== 'way/' + yuelaiWay) return;
  const top = north ? officeRoof + 1.1 : homeRoof + 1;
  const walls: ShanghaiPolygon[] = [];
  const overhead = [bayObstacle('yuelai/' + host.id, host.points, top)];
  if (north) bindLanting(terrain, keys, walls, overhead);
  const add = (name: string, p: Plan, h: number) => walls.push(bayObstacle('yuelai/' + name, p, h));
  if (keys.has(north ? zhongfuKey : yuelaiKey)) {
    const p = ring(host.points);
    for (const i of north ? [4] : [1, 7, 21]) {
      const f = spanFrame(p[(i + 1) % p.length], p[i], 0, 0);
      const canopy = north ? bayRect(f, 0, 1.219, 5.126, 2.529) : bayRect(f, 0, .864, 4.46, 1.856);
      overhead.push(bayObstacle('yuelai/entrance/' + i, canopy, north ? 3.705 : 3.463, 3.091));
      for (const s of [-1, 1]) {
        const post = north ? bayRect(f, s * 2.296, .222, .43, .635) : bayRect(f, s * 1.886, .153, .253, .451);
        add('jamb/' + i + '/' + s, post, 3.227);
      }
    }
  }
  if (north && keys.has(hotelKey)) {
    const base = ring(host.points), p = hotel(base);
    const f = stairs(p);
    add('hotel', p, plinth + 1.12);
    const footprint = bayRect(f, 0, f.d / 2, stairLength, f.d);
    overhead.push(bayObstacle('yuelai/escape', footprint, f.h, first - .217));
    for (const s of [-1, 1]) add('stair/' + s, bayRect(f, s * (stairLength * .5 - .1), f.d - .117, .23, .23), plinth);
    for (const u of gatePosts) add('post/' + u, bayRect(gate, u, 0, .693, gate.d), gate.h);
    for (const [u, w] of gateTracks) add('track/' + u, bayRect(gate, u, 0, w, .249), 1.614);
    for (const s of [-1, 1]) {
      const side = atSurvey(gate, s * 5.34, 0);
      const end = s > 0 ? p[3] : base[6];
      const b = spanFrame(side, end, .291, 1.642);
      add('return/' + s, bayRect(b), b.h);
    }
  }
  if (!north && keys.has(annexKey)) {
    add('west', westWing, westRoof + 1.012);
    add('east', eastWing, eastRoof + 2.418);
  }
  if (north && keys.has(courtyardKey)) {
    terrain.addPaving(court, () => grade - .65);
    for (const [i, f] of stands.entries()) add('cycle/' + i, bayRect(f), f.h);
    for (const [i, centre] of lamps.entries()) {
      const p = bayRect({ centre, angle: 0, w: .182, d: .184, h: 3.787 });
      add('lamp/' + i, p, 3.787);
    }
  }
  if (walls.length || keys.has(north ? zhongfuKey : yuelaiKey))
    terrain.openArcade(host, () => false, walls, overhead);
}
