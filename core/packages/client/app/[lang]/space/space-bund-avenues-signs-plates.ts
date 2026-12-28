import * as THREE from 'three';
import type { Face, Plan } from './space-shanghai-block';
import { pivot, rounded, type SignKit } from './space-bund-avenues-signs-kit';

// Printed street names on physical objects. Shanghai's fourth generation
// uses blue over white in both orientations. A red mark means the road ends.
const streets = {
  Beijing: ['北京东路', 'Beijing Rd. (E)'],
  Dianchi: ['滇池路', 'Dianchi Rd.'],
  Nanjing: ['南京东路', 'Nanjing Rd. (E)'],
  Jiujiang: ['九江路', 'Jiujiang Rd.'],
  Hankou: ['汉口路', 'Hankou Rd.'],
  Fuzhou: ['福州路', 'Fuzhou Rd.'],
  Guangdong: ['广东路', 'Guangdong Rd.'],
  Yanan: ['延安东路', "Yan'an Rd. (E)"],
  Zhongshan: ['中山东一路', 'Zhongshan Rd. (E-1)'],
};
type Street = keyof typeof streets;
type Limits = [string, string];

export function plates(k: SignKit) {
  const { add, box, plate, ink, disc, print, graphite, alloy, white, blue, red, rubber } = k;
  function name(f: Face, street: Street, limits?: Limits) {
    const [zh, en] = streets[street];
    const main = street === 'Zhongshan';
    const marks = main ? ['南S', '北N'] : ['东E', '西W'];
    plate(f, [1.5, .45, .043], .033, [0, 0, 0], alloy);
    for (const side of [1, -1]) {
      const sideFace = pivot(f, 0, 0, side * .023, side > 0 ? 0 : Math.PI);
      ink(sideFace, rounded(1.49, .44, .028), [0, 0, 0], white);
      ink(sideFace, rounded(1.49, .291, .028, 0), [0, .0745, .002], blue);
      print(sideFace, zh, Math.min(1, zh.length * .207), .157, [0, .076, .005], white);
      print(sideFace, en, .98, .082, [0, -.148, .003], rubber);
      marks.forEach(([han, letter], i) => {
        const x = (i ? 1 : -1) * .629 * side;
        const number = limits?.[i];
        const y = number ? .137 : .078;
        if (!i && (!main || !limits)) {
          disc(sideFace, .045, [x, y, .004], white);
          disc(sideFace, .038, [x, y, .006], red);
        } else print(sideFace, han, .095, .091, [x, y, .005], white);
        if (number) print(sideFace, number, .15, .075, [x, .012, .005], white);
        print(sideFace, letter, .11, .095, [x, -.147, .003], rubber);
      });
    }
  }

  // A blade projects over the pavement. A free-standing sign instead has
  // the cast conical socket and narrow metal post visible at Yan'an Road.
  function blade(pole: Face, street: Street, limits?: Limits, northward = false) {
    const main = street === 'Zhongshan';
    const h = main ? 2.67 : 2.815;
    const f = pivot(pole, 0, h, 0, main ? Math.PI : Math.PI / 2);
    const side = main && !northward ? -1 : 1;
    for (const y of [-.163, .163]) {
      add(f, new THREE.CylinderGeometry(.112, .112, .043, 12), [0, y, 0], graphite);
      box(f, [.11, .043, .046], [side * .138, y, 0], graphite);
    }
    box(f, [.023, .443, .056], [side * .174, 0, 0], alloy);
    name(pivot(f, side * .934, 0, 0), street, limits);
  }

  function free(f: Face, street: Street) {
    add(f, new THREE.CylinderGeometry(.048, .064, 2.286, 12), [0, 1.108, 0], alloy);
    add(f, new THREE.CylinderGeometry(.09, .052, .209, 12), [0, 2.328, 0], alloy);
    add(f, new THREE.CylinderGeometry(.133, .102, .047, 12), [0, 2.448, 0], graphite);
    box(f, [.515, .025, .066], [0, 2.476, 0], alloy);
    name(pivot(f, 0, 2.71, 0), street);
  }

  // For one-sided traffic panels the local origin is the face of the
  // reflective sheet. The rails, edge metal and clips are visible behind it.
  function panel(f: Face, w: number, h: number, margin = .019, poleClips = true) {
    plate(f, [w, h, .034], .047, [0, 0, -.022], alloy);
    ink(f, rounded(w - .014, h - .014, .04), [0, 0, -.003], white);
    ink(f, rounded(w - margin * 2, h - margin * 2, .028), [0, 0, 0], blue);
    for (const y of [-h * .333, h * .333]) {
      box(f, [w - .068, .052, .03], [0, y, -.05], alloy);
      if (poleClips) box(f, [.102, .074, .112], [0, y, -.115], graphite);
    }
  }

  function northGuide(pole: Face) {
    // 2024 photograph looking west across the north zebra at Peace Hotel.
    const f = pivot(pole, 0, 4.418, -.241, Math.PI);
    panel(f, .987, 1.537, .026);
    add(f, new THREE.RingGeometry(.149, .16, 22), [0, .468, .004], white);
    disc(f, .019, [-.036, .554, .005], white);
    disc(f, .014, [.054, .491, .005], white);
    // The adult's right hand and child's left hand meet in one silhouette.
    ink(f, [[-.056,.527],[-.016,.527],[.019,.464],[.04,.47],[.067,.47],[.09,.429],
      [.081,.422],[.065,.442],[.068,.378],[.055,.378],[.053,.416],[.048,.378],
      [.035,.378],[.038,.453],[.012,.445],[-.013,.488],[-.016,.373],[-.033,.373],
      [-.036,.445],[-.041,.373],[-.057,.373],[-.058,.488],[-.083,.446],[-.096,.454]],
      [0, 0, .005], white);
    print(f, '南京路', .79, .16, [0, .177, .005], white);
    print(f, '步行街', .79, .16, [0, -.04, .005], white);
    print(f, 'Nanjing Rd. Pedestrian St.', .84, .058, [0, -.226, .005], white);
    ink(f, [[-.05,-.68],[.05,-.68],[.05,-.458],[.152,-.546],[.152,-.438],
      [0,-.297],[-.152,-.438],[-.152,-.546],[-.05,-.458]], [0, 0, .005], white);
    box(f, [.357, .051, .121], [0, -.749, -.047], graphite);
    blade(pole, 'Nanjing');
  }

  function car(f: Face, s: number, reverse = false) {
    const body = reverse ? blue : white, details = reverse ? white : blue;
    const outline: Plan = [[-.204,-.037],[-.204,.062],[-.165,.104],[-.135,.183],[.135,.183],
      [.165,.104],[.204,.062],[.204,-.037],[.177,-.062],[.177,-.125],[.118,-.125],
      [.118,-.061],[-.118,-.061],[-.118,-.125],[-.177,-.125],[-.177,-.062]];
    const glass: Plan = [[-.13,.092],[.13,.092],[.107,.15],[-.107,.15]];
    ink(f, outline.map(([x,y]) => [s*x,s*y]), [0, 0, 0], body);
    ink(f, glass.map(([x,y]) => [s*x,s*y]), [0, 0, .003], details);
    for (const x of [-.137, .137]) disc(f, .024*s, [x*s, .039*s, .003], details, 10);
    ink(f, rounded(.18*s, .021*s, .006*s), [0, .006*s, .003], details);
  }

  function oneWay(pole: Face) {
    const f = pivot(pole, 0, 3.15, -.228, Math.PI);
    panel(f, .558, 1.192);
    ink(f, [[-.111,-.489],[.111,-.489],[.111,.204],[.213,.115],[.213,.275],
      [0,.475],[-.213,.275],[-.213,.115],[-.111,.204]], [0, 0, .004], white);
    car(pivot(f, 0, .199, .008), .37, true);
    [...'单行道'].forEach((c, i) => print(f, c, .14, .132, [0, .033 - i * .179, .008], blue));
  }

  function straight(pole: Face) {
    // Photographed on the two-projector column outside No. 24.
    const f = pivot(pole, 0, 3.346, 0, Math.PI / 2);
    const p = pivot(f, 0, 0, .186);
    plate(p, [.868, 1.182, .036], .029, [0, 0, -.025], alloy);
    ink(p, rounded(.853, 1.167, .022), [0, 0, 0], white);
    disc(p, .392, [0, .155, .004], blue, 28);
    ink(p, [[-.035,.237],[.035,.237],[.035,.374],[.093,.326],[.093,.414],
      [0,.509],[-.093,.414],[-.093,.326],[-.035,.374]], [0, 0, .008], white);
    car(pivot(p, 0, 0, .008), 1);
    ink(p, rounded(.8, .251, .013), [0, -.414, .003], rubber);
    ink(p, rounded(.774, .225, .009), [0, -.414, .006], white);
    print(p, '南京东路口', .709, .14, [0, -.414, .01], rubber);
    for (const y of [-.39, .39]) box(f, [.115, .066, .112], [0, y, .104], graphite);
  }

  // These boards give the street's geographic direction and endpoints.
  // West is on the left of the Fuzhou approach and on the right of the others.
  function guide(pole: Face, street: 'Jiujiang' | 'Hankou' | 'Fuzhou') {
    const turn = street === 'Fuzhou' ? -1 : 1;
    const [zh, en] = streets[street];
    const f = pivot(pole, 0, 0, 0, Math.PI / 2);
    const height = street === 'Hankou' ? 5.094 : 5.315;
    const high = pivot(f, -2.238, height, .138);
    box(f, [3.32, .118, .123], [-1.683, height, 0], graphite);
    add(f, new THREE.CylinderGeometry(.124, .124, .362, 12), [0, height, 0], graphite);
    panel(high, 2.397, 1.056, .019, false);
    for (const x of [-.89, .89]) box(high, [.077, .82, .045], [x, 0, -.086], graphite);
    const arrow = (x: number, y: number, tip: number): Plan =>
      [[-x*turn,-y],[(x-.14)*turn,-y],[tip*turn,0],[(x-.14)*turn,y],[-x*turn,y]];
    ink(high, arrow(.798, .41, .822), [0, 0, .004], white);
    ink(high, arrow(.772, .383, .767), [0, 0, .008], blue);
    print(high, zh, .989, .276, [-.048*turn, .132, .012], white);
    print(high, en, .994, .144, [-.048*turn, -.199, .012], white);
    for (const sign of [-1, 1]) {
      print(high, sign < 0 ? '东' : '西', .149, .161, [sign*turn, .091, .005], white);
      print(high, sign < 0 ? 'E' : 'W', .137, .113, [sign*turn, -.106, .005], white);
    }
    if (street !== 'Jiujiang') return;
    print(high, '33', .151, .098, [1, .334, .005], white);
    print(high, '38', .151, .098, [1, -.337, .005], white);
    // Keep the timed instruction and the small three-street diagram separate.
    const q = pivot(f, 0, 2.537, .242);
    panel(q, .763, 1.298);
    add(q, new THREE.RingGeometry(.246, .266, 30), [0, .266, .006], white);
    ink(q, [[-.049,.237],[-.049,.393],[-.025,.411],[.074,.411],[.05,.449],
      [.094,.449],[.158,.389],[.094,.33],[.05,.33],[.073,.371],[0,.371],[0,.237]],
      [0, 0, .006], white);
    ink(q, rounded(.312, .102, .017), [0, .148, .006], white);
    for (const x of [-.094, .094]) disc(q, .024, [x, .095, .008], white, 10);
    for (const x of [-.111,-.038,.035,.108])
      ink(q, rounded(.052, .035, .006), [x, .164, .009], blue);
    ink(q, rounded(.718, .012, .004), [0, -.159, .004], white);
    print(q, '19:00-22:30', .609, .124, [0, -.3, .005], white);
    print(q, '除公交线路车外', .657, .089, [0, -.498, .005], white);

    const map = pivot(f, 0, 3.827, .185);
    plate(map, [.684, 1.215, .026], .018, [0, 0, -.022], alloy);
    ink(map, rounded(.664, 1.19, .013), [0, 0, 0], white);
    for (const side of [-1, 1]) for (const [y, h] of [[.497,.178],[.046,.506],[-.442,.211]]) {
      ink(map, rounded(.214, h, .005), [side * .135 + .069, y, .003], blue);
    }
    ink(map, [[-.305,.126],[-.305,.402],[.092,.402],[.092,-.142],[.026,-.142],
      [.026,.318],[-.243,.318],[-.243,.126]], [0, 0, .006], rubber);
    print(map, '九江路', .203, .052, [-.104, .362, .01], white);
    print(map, '南京东路', .226, .047, [-.078, -.27, .005], rubber);
    [...'江西中路'].forEach((c, i) => print(map, c, .051, .06, [.058, .226 - i * .098, .01], white));
    [...'中山东一路'].forEach((c, i) => {
      const y = -.007 - .095 * i;
      if (c === '一') ink(map, rounded(.056, .005, .002), [-.271, y, .006], rubber);
      else print(map, c, .059, .059, [-.271, y, .006], rubber);
    });
    const star: Plan = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? .015 : .033, a = i * Math.PI / 5;
      return [r * Math.sin(a), r * Math.cos(a)];
    });
    ink(map, star, [-.271, .072, .008], red);
    ink(map, [[0,0],[.094,0],[.047,-.074]], [.012, -.132, .009], red);
    for (const y of [-.383, .383]) box(map, [.062, .045, .105], [0, y, -.073], graphite);
  }
  return { free, blade, northGuide, oneWay, guide, straight };
}
