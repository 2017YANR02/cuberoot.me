import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { nanmenSite } from './space-shanghai-banks31-nanmatou-nanmen';
import { nanmenBank } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The restaurant's long east frontage also aligns the belt of trees opposite
// the Expo Village. Keep the three existing paths 914661636, 730933428 and
// 441857977 between the tree rows and out of the restaurant forecourt.
export const expoWalkSite: ShanghaiSite = {
  key: 'nanmatouExpoWalk', ways: [], requires: nanmenSite.ways,
  build(_lots, material, font) {
    const p = new Plot(material, font, 34, 5831, 'Expo Village riverside walk');
    const plants = park(p), { point, box, angle, slab } = stations(p, nanmenBank);
    p.surface('asphalt', 'concrete', 0x616360, .06, .84);
    const curb = (path: Plan) => p.line('curb', path.map(([u,v]) => point(u,v)), -.554, .212, .162);
    const kerb: Plan = [[-192.1, 3.48], [-131.1,-8.06], [-107.9,-9.92], [-83.8,-11.24],
      [-38.5,-13.06], [-20.1,-12.81],[3.31,-12.64],[54.25,-13.78],[102.17,-14.94],[153.1,-16.16]];
    const walk = kerb.map(([u,v]): Point => [u,v + 4.1]);
    slab('flags', [...kerb, ...walk.slice().reverse()], -.55);
    curb(kerb);
    // The narrow planting strip by the street returns into a deeper stand
    // of camphor and plane trees at the two ends. Leave the driveways open.
    slab('turf', [...walk.slice(0,6),[-4.13,-8.41],[-6.33,17.63],[-22.44,13.82],[-41,8.42],
      [-64.17,8.05],[-100,6.02],[-130,8.12],[-174,12.51],[-191.83,16.21]], -.586);
    slab('turf', [[-176.47,18.66],[-138,14.47],[-98,11.11],[-59.17,12.98],[-24.31,19.61],
      [-15.04,21.56],[-12.25,26.62],[-68.71,17.22],[-155.24,20.54],[-174.55,22.17]], -.579);
    slab('turf', [[79.87,-9.57],[147.04,-11.01],[147.06,4.86],[114.14,4.71],
      [93.84,9.34],[80.02,12.01]], -.578);
    slab('verge', [[52.44,24.04],[82.54,17.86],[113.86,10.05],[141,10.79],
      [137.08,23.86],[91.4,31.47],[58.03,32.62]], -.587);
    for (const [a,b] of [[-182.48,-7.85],[85.16,143.12]]) {
      const n = Math.floor((b - a) / 6.66);
      for (let i = 0; i <= n; i++) {
        const u = a + (b - a) * i / n, low = u < -132 ? 1.38 + (-132 - u) * .157 : -2.13;
        const v = low + 4.51 * p.random();
        const h = 8.61 + p.random() * 3.88;
        avenue(p, plants, point(u,v), -.57, h, h * .39, 4);
        if (u < -32 && u > -153 && i % 2 === 0)
          avenue(p, plants, point(u + 2.34, u < -123 ? -1.34 : -4.16), -.56, h * .816, h * .327, 3);
      }
    }
    for (const [u,v] of [[-165.33,19.46],[-154.55,17.4],[-143.27,16.89],[-128.72,16.73],
      [-110.52,14.36],[-99.19,14.93],[-86.12,15.39],[-72.99,15.81],[-49.74,16.46],
      [-35.75,19.93],[-26.41,21.37],[-18.63,24.42],[-9.87,13.94],[55.32,28.66],
      [62.41,25.34],[68.64,28.13],[76.8,23.42],[84,25.84],[95.5,19.83],[103,22.29],
      [112.07,17.67],[119.3,20.69],[125.2,14.02],[133.61,17.21]]) {
      const h = 9.15 + p.random() * 3.27;
      avenue(p, plants, point(u,v), -.586, h, h * .385);
    }
    // Paving of the recessed doorway, pull-in and the two rows of spaces.
    slab('flags', [[-3.37,16.51],[-1.66,-8.64],[49.73,-9.47],[50.09,16.26]], -.539);
    slab('asphalt', [[48.2,-9.43],[75.45,-10.27],[76.88,12.78],[48.93,16.92]], -.517);
    for (let i = 0; i <= 9; i++) {
      box('shell', 50.69 + 2.64 * i, -5.46, -.509, .122, 5.54, .035);
      box('shell', 50.69 + 2.64 * i, 9.41, -.506, .122, 5.54, .035);
    }
    for (const [a,b] of [[-.26,18.49],[33.69,46.47]]) {
      box('verge', (a + b) / 2, -6.57, -.485, b - a, 3.91, .224);
      curb([[a,-4.61],[a,-8.51],[b,-8.51],[b,-4.61]]);
      const count = Math.round((b - a) / 7.43);
      for (let i = 0; i < count; i++) {
        const [x,z] = point(a + (b - a) * (i + .49) / count, -6.58);
        plants.tree(i ? 'lime' : 'camphor', x, -.394, z, 7.78 + .76 * p.random(), 2.634);
      }
      for (let u = a + .72; u < b - .36; u += .85) {
        const [x,z] = point(u, -5.14 - 2.47 * p.random());
        plants.tuft(u % 3 > 1 ? leaf.privet : leaf.spiraea, x, -.386, z, 1.762, .63 + .471 * p.random(), 4);
      }
    }
    for (const u of [19.26,21.04,22.76,30.84,32.62]) {
      const [x,z] = point(u, -3.19);
      p.pole('ink', x, z, -.639, .313, .181);
      p.pole('shell', x, z, .18, .268, .194);
    }
    for (const [u,v] of [[-166.34,.07],[-138,-5.21],[-97.7,-9.07],[-57.8,-10.34],
      [-21.83,-11.97],[7.92,-11.81],[40.9,-12.39],[82.1,-13.59],[120.43,-14.48]]) {
      const [x,z] = point(u, v);
      p.taper('zinc',[x,-.66,z],[x,6.67,z],.178,.071,5);
      p.box('ink',x,6.63,z,.51,.186,1.04,angle);
      p.box('light',x,6.52,z,.44,.064,.93,angle);
    }
    plants.flush();
    return p.finish();
  },
};
