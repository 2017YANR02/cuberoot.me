import { localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { cottageRoof } from './space-shanghai-banks31-shiliupu-gucheng-cottage';
import { serviceDoor } from './space-shanghai-banks31-shiliupu-gucheng-service-door';
import { office, type Office } from './space-shanghai-banks31-shiliupu-kit';

export const serviceKey = 'shiliupuRenmin333', serviceWay = 694630319;
export const serviceAxis: [number, number, number] = [-1033.2, 2489.9, Math.atan2(.4, -9.2)];

function flank(k: Office, f: Face, deep: Members) {
  // High sills towards the trees. The louvres continue into the
  // maintenance half, beyond the wall break on the west elevation.
  for (let i = 0; i < 9; i++) {
    const g = shift(f, (i - 4) * 2.465, .039);
    box(g, deep, 0, 2.538, .045, 1.428, .872, .126);
    sheet(i > 5 ? k.plant : k.glass, g, 2.177, 2.887, -.632, .63, .118);
    for (const u of [-.213, .213]) cap(g, k.frame, u, 2.53, .142, .048, .754, .062);
    if (i > 5) for (let j = 0; j < 6; j++) cap(g, deep, 0, 2.221 + j * .123, .166, 1.286, .041, .054);
    box(g, deep, 0, 3.048, .155, 1.716, .173, .313);
    box(g, k.roof, 0, 2.092, .092, 1.574, .073, .252);
  }
  for (const x of [-11.321, 6.176, 11.424]) {
    deep.strut(f(x, -.148, .121), f(x, 3.562, .121), .109, 6);
    deep.strut(f(x, 3.281, .121), f(x, 3.693, .531), .109, 6);
    for (const y of [.249, 1.537, 3.071]) box(f, k.frame, x, y, .124, .167, .066, .183);
  }
  box(f, k.roof, 0, .043, .032, 23.669, .32, .087);
}

function fountain(k: Office, f: Face, deep: Members, green: Members) {
  const { frame, dark } = k;
  for (const s of [-1, 1]) {
    const g = shift(f, .316 * s, 0);
    k.pavingBlock(g, frame, 0, 1.726, .289, .588, .559);
    box(g, dark, 0, .856, .582, .487, .687, .026);
    box(g, frame, 0, .568, .674, .553, .082, .247);
    box(g, deep, 0, .621, .694, .439, .043, .158);
    box(g, green, 0, 1.432, .596, .403, .251, .018);
    for (const u of [-.106, .106]) {
      frame.strut(g(u, 1.084, .555), g(u, 1.084, .691), .063, 6);
      frame.strut(g(u, 1.112, .692), g(u, .985, .692), .056, 6);
      box(g, green, u, 1.247, .589, .083, .07, .034);
    }
    box(g, deep, 0, 1.744, .29, .642, .099, .611);
  }
}

export const parkService: ShanghaiSite = {
  key: serviceKey, ways: [serviceWay],
  build(lots, material, font) {
    const anchor: Point = [-1032.65, 2501.75];
    const k = office('Renmin Road 333 park washroom', anchor, lots, material, font, 0xcdc5b2, 0x699599);
    const [x, z, angle] = serviceAxis;
    const f = localFace(x - anchor[0], z - anchor[1], angle);
    const brick = k.add(exteriorFinish(k.finish('Grey brick', 0xc4bcab, .012, .896, .083), 'brick'));
    const deep = k.add(k.finish('Dark tile trim', 0x3f4243, .097, .733, .077));
    const green = k.add(k.finish('Address enamel', 0x28604d, .172, .513, .203));
    const p = k.outline(serviceWay);
    // The long east and west walls follow the slight change in width
    // at the midpoints. Cut only the shallow glazed entry recess.
    const toPoint = (u: number, d: number) => planPoint(f, u, d);
    p.splice(5, 0, toPoint(-.931, 0), toPoint(-.931, -.542), toPoint(.931, -.542), toPoint(.931, 0));
    k.foundation(p, 3.617, brick);
    box(f, brick, 0, 3.046, -.282, 1.876, 1.148, .549);
    const centre = shift(f, -.006, -11.861);
    cottageRoof(k, centre, deep, 9.301, 23.729, 3.884, 1.021, .439);
    serviceDoor(k, f, green, deep);
    fountain(k, shift(f, -2.677, .021), deep, green);
    for (const s of [-1, 1]) flank(k, shift(centre, s * 4.647, 0, -s * Math.PI / 2), deep);
    const rear = shift(centre, 0, -11.892, Math.PI);
    box(rear, deep, 0, 1.227, .027, 1.687, 2.539, .119);
    for (const s of [-1, 1]) {
      box(rear, k.plant, s * .397, 1.212, .104, .753, 2.363, .068);
      box(rear, deep, s * 2.739, 2.566, .074, 1.381, .692, .104);
      for (let j = -2; j <= 2; j++) cap(rear, k.roof, s * 2.739, 2.566 + j * .124, .141, 1.224, .047, .064);
    }
    return k.complete();
  },
};
