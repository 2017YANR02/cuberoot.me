import { IcosahedronGeometry } from 'three';
import { between, block, offsetPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The pale court, dark cross bands and narrow planted islands east of
// way/656626158 follow Esri World Imagery 19/214188/439101 and 19/214189/439101.
// The tower obscures its own doorstep. Infer the rises and arcade depth
// from hongkou_facade.base_storeys and leave the through lane open.
const way = 656626158;
export const amberEdge: ShanghaiSite = {
  key: 'hongkouAmberEdge',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, group, finish, outline } = block('Amber east court', [0, 0], lots, material);
    const pale = finish('Sandstone', 0xc8bcaa, .074, .69);
    const ash = finish('Grey granite', 0x918c84, .087, .67);
    const slate = finish('Joint strips', 0x555a58, .11, .65);
    const bronze = finish('Bronze edges', 0x9e7951, .54, .33);
    const timber = finish('Timber and bark', 0x795038, .07, .68);
    const hedge = finish('Clipped planting', 0x3f6937, .029, .83);
    const foliage = finish('Upper leaves', 0x618949, .038, .77);
    const shade = finish('Shaded crowns', 0x265337, .024, .82);

    // Grade is -.352 relative to the tower. The court does not claim
    // any road footprint. The easternmost strip remains at walking grade.
    const apron: Plan = [
      [718.8,125.2],[730.4,116.4],[751.4,116.7],[751.88,169.81],
      [740.14,169.94],[739.39,148.7],[735.92,142.43],[728.2,139.88],
      [723.5,133.19],[718.7,133.04],
    ];
    g.extrude({ points: apron }, -.426, .39, pale);
    g.box([13.67, .126, 53.04], [758.61, -.369, 143.25], ash);
    g.box([.56, .32, 52.97], [751.652, -.191, 143.23], slate);
    // Intermediate tread between the 270 mm raised apron and the drive.
    g.box([.47, .249, 52.873], [752.131, -.2955, 143.24], pale);
    g.box([.05, .032, 52.83], [752.28, -.178, 143.237], slate);
    for (let i = 0; i < 13; i++) {
      const z = 118.62 + i * 4.1;
      g.box([13.54, .045, .208], [758.62, -.32, z], slate);
      const left = z < 125 ? 731 : z < 131 ? 723 : z < 137 ? 728 : z < 141 ? 736 : 741.46;
      g.box([751.5 - left, .045, .113], [(751.5 + left) / 2, -.051, z + .07], ash);
    }
    for (const x of [752.44, 755.93, 761.67, 764.87]) {
      g.box([.084, .042, 52.79], [x, -.304, 143.22], pale);
    }
    // A narrow drainage channel beside the pale paving modules.
    g.box([.323, .041, 52.56], [753.02, -.307, 143.21], slate);
    for (let i = 0; i < 232; i++) {
      g.box([.276, .021, .084], [753.02, -.282, 117.17 + i * .225], ash);
    }
    for (const x of [744.31, 745.82, 747.33, 748.84, 750.35]) {
      g.box([.033, .029, 52.645], [x, -.041, 143.24], ash);
    }

    // Trace the actual turns through the east lobby, using a narrow
    // overlap inside the original glazing to seat its exposed lower edge.
    const run = outline(way).slice(4, 11);
    run[6] = between(run[6], run[5], .028);
    const strip = (inside: number, outside: number, inset: number) => {
      const line = (d: number) => run.map((_, i) => offsetPoint(run, i, -d));
      const result = [...line(inside), ...line(outside).reverse()];
      for (const k of [6, 7]) result[k][1] -= inset;
      for (const k of [0, result.length - 1]) result[k][1] += inset;
      return result;
    };
    g.extrude({ points: strip(-.71, 2.18, .01) }, -.45, .538, ash);
    g.extrude({ points: strip(-.32, 1.74, .045) }, .073, .138, pale);
    g.extrude({ points: strip(1.561, 1.702, .072) }, .202, .018, slate);

    // Small returned entrance hood resting on the central two lobby bays.
    g.box([3.967, .239, 8.62], [743.254, 4.86, 155.07], slate);
    g.box([3.994, .122, 8.69], [743.267, 5.023, 155.07], bronze);
    for (let j = 0; j < 15; j++) {
      g.box([3.429, .083, .094], [743.39, 4.712, 151.19 + .55 * j], bronze);
    }
    for (const z of [151.324, 158.817]) {
      g.box([.558, .569, .558], [744.787, .22, z], ash);
      g.box([.33, 4.37, .33], [744.787, 2.614, z], bronze);
      for (const x of [744.683, 744.895]) {
        g.box([.032, 4.21, .065], [x, 2.611, z + .164], slate);
      }
    }

    // The split between planting beds keeps the forecourt clear in front
    // of the canopy. Step the coping inwards at the clipped corners.
    const shrub = (x: number, y: number, z: number, r: number, h: number, m: typeof hedge) =>
      g.add(new IcosahedronGeometry(1, 1).scale(r, h, r * .914), m, [x, y, z]);
    function island(x: number, z: number, w: number, d: number, trees: number) {
      const border = (t: number): Plan => {
        const a = w / 2 - t, b = d / 2 - t, c = .62;
        return [[x-a+c,z-b],[x+a-c,z-b],[x+a,z-b+c],[x+a,z+b-c],
          [x+a-c,z+b],[x-a+c,z+b],[x-a,z+b-c],[x-a,z-b+c]];
      };
      g.extrude({ points: border(.06) }, -.106, .444, ash);
      g.extrude({ points: border(0), holes: [border(.32)] }, .313, .116, pale);
      g.extrude({ points: border(.262) }, .328, .229, hedge);
      const n = Math.ceil(d / 1.21);
      for (let i = 0; i < n; i++) {
        const v = z + (i + .5 - n / 2) * (d - .68) / n;
        for (const side of [-1, 1]) {
          shrub(x + side * w * .212, .61, v, .79, .32 + (i % 3) * .067, i % 3 ? hedge : foliage);
        }
      }
      for (let i = 0; i < trees; i++) {
        const v = z + d * ((i + .5) / trees - .5), h = 3.34 + i * .44;
        g.beam([x,.39,v], [x,h,v], .208, timber, .208, true);
        for (let j = 0; j < 5; j++) {
          const a = j * 2.4 + i, u = x + Math.cos(a), q = v + Math.sin(a);
          const y = h + j * .282;
          g.beam([x,h - 1.57 + .24 * j,v], [u,y,q], .094, timber, .094, true);
          shrub(u, y, q, 1.34, 1.115, j < 3 ? shade : foliage);
        }
        shrub(x, h + 1.48, v, 1.54, 1.24, hedge);
      }
    }
    island(748.51, 143.68, 4.48, 11.52, 2);
    island(748.94, 164.77, 3.84, 8.13, 0);
    island(742.26, 127.43, 4.13, 12.55, 3);
    // Segmented seat returns on the two low granite planter walls.
    for (const [x, z] of [[745.987, 146.41], [746.735, 164.18]]) {
      for (const u of [-1.21, 0, 1.21]) {
        g.box([.177, .389, .162], [x, .151, z + u], slate);
        g.box([.67, .076, .17], [x + .055, .332, z + u], bronze);
      }
      for (let j = 0; j < 5; j++) {
        g.box([.093, .069, 3.082], [x + (j - 2) * .108, .398, z], timber);
      }
    }
    return group();
  },
};
