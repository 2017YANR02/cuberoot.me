import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { pivot, rounded, type SignKit } from './space-bund-avenues-signs-kit';
import type { SignalSite } from './space-bund-avenues-signs-sites';

// Names differ across the road. Keep each stop with its direction and the
// next stop of each selected service. No scheduled times or predictions.
type Route = [line: number, next: string];
type Stop = SignalSite & {
  en: string;
  tour: string;
  routes: Route[];
} & (
  | { east: true; street: '北京东路' | '汉口路' }
  | { east: false; street: '南京东路' | '广东路' }
);

export const stops = [
  { x: -1257.794, z: 1226, slope: -.163934, east: true, street: '北京东路', en: 'Beijing Rd. (E)',
    routes: [[37, '大名路闵行路'], [868, '长治路闵行路'], [307, '吴淞路海宁路']], tour: '外滩外白渡桥' },
  { x: -1284.269, z: 1284, slope: -.199301, east: false, street: '南京东路', en: 'Nanjing Rd. (E)',
    routes: [[33, '中山东二路新开河路'], [55, '中山东二路新开河路'], [65, '中山东二路新开河路'],
      [307, '中山东一路广东路']], tour: '外滩外白渡桥' },
  { x: -1261.076, z: 1583.5, slope: .097297, east: true, street: '汉口路', en: 'Hankou Rd.',
    routes: [[33, '吴淞路海宁路'], [55, '吴淞路海宁路'], [65, '天潼路四川北路'],
      [123, '吴淞路海宁路']], tour: '外滩海关大楼' },
  { x: -1205.433, z: 1854.6, slope: .577934, east: false, street: '广东路', en: 'Guangdong Rd.',
    routes: [[123, '金陵东路浙江南路'], [135, '西藏南路淮海东路'], [307, '中山东二路新开河路'],
      [317, '中山东二路新开河路']], tour: '外滩金牛广场' },
] satisfies Stop[];

export function flag(k: SignKit, f: Face, site: Stop) {
  const { box, add, plate, ink, disc, print, white, teal, lime, blue, red, alloy, graphite, dark } = k;
  const post = -.37;
  add(f, new THREE.CylinderGeometry(.104, .141, .34, 12), [post, .123, 0], graphite);
  add(f, new THREE.CylinderGeometry(.055, .072, 2.36, 12), [post, 1.44, 0], alloy);
  for (const y of [.32, .834, 1.643, 2.42]) {
    add(f, new THREE.CylinderGeometry(.079, .079, .053, 12), [post, y, 0], graphite);
  }
  for (const y of [.834, 1.643, 2.42]) box(f, [.15, .039, .045], [-.251, y, 0], graphite);
  add(f, new THREE.SphereGeometry(.058, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), [post, 2.62, 0], graphite);
  plate(f, [.726, .39, .079], .038, [.14, 2.42, 0], graphite);
  plate(f, [.718, 1.493, .086], .034, [.14, 1.435, 0], alloy);

  // The route cards face passengers on the walk. On the street side an
  // illustration of the sightseeing service identifies the nearby landmark.
  for (const side of [1, -1]) {
    const p = pivot(f, .14, 0, 0, side > 0 ? 0 : Math.PI);
    ink(p, rounded(.678, .338, .026), [0, 2.42, .041], teal);
    ink(p, rounded(.128, .14, .023), [-.23, 2.418, .044], white);
    ink(p, rounded(.1, .06, .01), [-.23, 2.432, .047], teal);
    for (const x of [-.267, -.193]) {
      disc(p, .008, [x, 2.379, .047], teal, 8);
      ink(p, rounded(.023, .033, .007), [x, 2.337, .044], white);
    }
    print(p, '上海公交', .36, .084, [.082, 2.461, .046], white);
    print(p, 'BUS STOP', .341, .045, [.082, 2.353, .046], white);
    ink(p, rounded(.68, 1.451, .022), [0, 1.435, .046], white);
    if (side > 0) {
      ink(p, rounded(.659, .187, .014), [0, 2.045, .049], teal);
      print(p, '中山东一路' + site.street, .604, .065, [0, 2.078, .052], white);
      print(p, 'Zhongshan Rd. (E-1) / ' + site.en, .597, .036, [0, 1.998, .052], white);
      const step = .997 / site.routes.length;
      site.routes.forEach(([line, next], i) => {
        const card = pivot(p, 0, 1.931 - (.5 + i) * step, .05);
        const night = line >= 300 && line < 400;
        const h = step * .48;
        ink(card, rounded(.646, h, .011, 0), [0, h / 2, 0], night ? blue : lime);
        ink(card, [[-.323,0],[.323,0],[.307,-.008],[-.323,-.008]], [0, 0, 0], red);
        print(card, String(line), .19, .089, [-.202, h / 2, .004], white);
        print(card, '下一站', .153, .045, [.11, h / 2, .004], night ? white : dark);
        ink(card, [[-.252,.006],[-.185,.006],[-.185,.022],[-.156,0],
          [-.185,-.022],[-.185,-.006],[-.252,-.006]], [0, -h / 2, .002], red);
        disc(card, .014, [-.256, -h / 2, .004], red, 10);
        print(card, next, .423, .053, [.084, -h / 2, .004], dark);
      });
      ink(p, rounded(.645, .154, .012), [0, .825, .049], teal);
      print(p, '请自觉遵守乘车秩序', .561, .055, [0, .825, .053], white);
    } else {
      print(p, '都市观光旅游', .52, .067, [0, 1.938, .05], teal);
      print(p, site.tour, .584, .093, [0, 1.088, .05], dark);
      // Double decker icon seen broadside, cut through with two window bands.
      ink(p, rounded(.475, .264, .038), [0, 1.524, .052], teal);
      for (const y of [1.583, 1.482]) for (let i = -2; i <= 2; ++i) {
        ink(p, rounded(.066, .051, .009), [i * .084, y, .055], white);
      }
      for (const x of [-.144, .144]) {
        disc(p, .052, [x, 1.398, .056], teal);
        disc(p, .019, [x, 1.398, .059], white);
      }
      print(p, 'THE BUND', .395, .062, [0, .872, .05], teal);
    }
  }
}
