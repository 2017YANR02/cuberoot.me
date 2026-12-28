import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { pivot, rounded, type SignKit } from './space-bund-avenues-signs-kit';

// Combined cycle restriction at Jiujiang Road. The two approaches by No. 3
// also carry the white lorry restriction with its plate-specific time panel.
export function restrictions(k: SignKit) {
  const { box, add, plate, ink, disc, print, alloy, graphite, red, white, rubber } = k;

  function cycles(f: Face) {
    add(f, new THREE.CylinderGeometry(.396, .396, .03, 30).rotateX(Math.PI / 2), [0, 0, -.019], alloy);
    disc(f, .39, [0, 0, 0], red, 30);
    disc(f, .329, [0, 0, .003], white, 30);
    for (const y of [-.19, .19]) box(f, [.074, .055, .113], [0, y, -.082], graphite);
    const bike = pivot(f, -.102, -.136, .006);
    const rider = pivot(f, .104, .092, .006);
    for (const x of [-.097, .097]) {
      add(bike, new THREE.RingGeometry(.043, .053, 13), [x, 0, 0], rubber);
      add(rider, new THREE.RingGeometry(.023, .048, 13), [x, 0, 0], rubber);
      disc(rider, .011, [x, 0, .002], rubber, 8);
    }
    const tube = (x: number, y: number, u: number, v: number) => {
      const r = .0056 / Math.hypot(u - x, v - y), a = (v - y) * r, b = (x - u) * r;
      ink(bike, [[x-a,y-b],[x+a,y+b],[u+a,v+b],[u-a,v-b]], [0, 0, .002], rubber);
    };
    tube(-.097, 0, -.032, .066);
    tube(-.097, 0, .001, 0);
    tube(-.041, .09, .001, 0);
    tube(-.063, .09, -.02, .09);
    tube(-.032, .066, .077, .066);
    tube(.001, 0, .077, .066);
    tube(.065, .102, .097, 0);
    tube(.066, .102, .036, .102);
    disc(rider, .026, [-.002, .154, 0], rubber, 12);
    ink(rider, [[-.126,.059],[-.06,.059],[-.042,.114],[-.005,.123],[.027,.092],
      [.072,.092],[.102,.004],[.09,.001],[.063,.053],[.037,.024],[.023,.006],
      [-.039,.006],[-.066,.039],[-.097,.015],[-.11,.027],[-.084,.049],[-.126,.049]],
      [0, 0, .003], rubber);
    ink(f, [[-.304,.197],[-.265,.248],[.304,-.197],[.265,-.248]], [0, 0, .012], red);
  }

  // Blue panel on the riverside approach to Guangdong Road. The right
  // arrow points onto the promenade and the three pictograms are inset.
  function facilities(f: Face) {
    plate(f, [1.581, .465, .031], .032, [0, 0, -.02], alloy);
    ink(f, rounded(1.56, .445, .026), [0, 0, 0], white);
    ink(f, rounded(1.53, .415, .021), [0, 0, .003], k.blue);
    box(f, [1.804, .065, .119], [.282, .144, -.089], graphite);
    ink(f, [[-.727,-.024],[-.621,-.024],[-.686,-.097],[-.614,-.097],[-.518,0],
      [-.614,.097],[-.686,.097],[-.621,.024],[-.727,.024]], [0, 0, .006], white);
    print(f, '公共厕所', .426, .098, [-.258, .07, .006], white);
    print(f, 'PUBLIC TOILET', .447, .061, [-.258, -.046, .006], white);
    for (const [x, w] of [[.086,.143],[.246,.143],[.519,.365]]) {
      ink(f, rounded(w, .287, .011), [x, 0, .006], white);
    }
    for (const x of [.086, .246, .45]) {
      disc(f, .019, [x, .083, .009], rubber, 9);
      ink(f, [[-.029,.052],[.029,.052],[.044,-.026],[.027,-.026],[.022,-.107],
        [.006,-.107],[0,-.041],[-.006,-.107],[-.022,-.107],[-.027,-.026],[-.044,-.026]],
        [x, 0, .009], rubber);
    }
    ink(f, [[0,0],[.047,-.092],[-.047,-.092]], [.246, .047, .01], rubber);
    disc(f, .019, [.556, .031, .009], rubber, 9);
    add(f, new THREE.RingGeometry(.034, .047, 12), [.556, -.062, .009], rubber);
    ink(f, [[.531,.003],[.562,.003],[.572,-.031],[.61,-.031],[.63,-.089],
      [.611,-.089],[.59,-.05],[.549,-.05]], [0, 0, .01], rubber);
  }

  function freight(f: Face) {
    plate(f, [.872, 1.433, .029], .033, [0, 0, -.019], alloy);
    ink(f, rounded(.855, 1.416, .029), [0, 0, 0], white);
    for (const y of [-.444, .444]) box(f, [.074, .055, .113], [0, y, -.082], graphite);
    const p = pivot(f, 0, .285, .003);
    disc(p, .367, [0, 0, 0], red, 28);
    disc(p, .307, [0, 0, .003], white, 28);
    ink(p, [[-.232,-.06],[-.232,.011],[-.186,.098],[-.111,.098],[-.111,-.009],
      [.217,-.009],[.217,-.06]], [0, 0, .006], rubber);
    ink(p, [[-.092,.006],[.216,.006],[.216,.098],[-.092,.098]], [0, 0, .006], rubber);
    for (const x of [-.153, .14]) disc(p, .043, [x, -.072, .006], rubber, 10);
    ink(p, [[-.259,.207],[-.207,.259],[.259,-.207],[.207,-.259]], [0, 0, .01], red);
    ink(f, rounded(.812, .552, .02), [0, -.397, .003], rubber);
    ink(f, rounded(.787, .527, .017), [0, -.397, .006], white);
    print(f, '大型号牌', .656, .118, [0, -.239, .009], rubber);
    print(f, '小型号牌', .656, .118, [0, -.396, .009], rubber);
    print(f, '7:00-23:00', .672, .119, [0, -.56, .009], rubber);
  }

  return (pole: Face, position: 'Jiujiang' | 'No3' | 'Riverside') => {
    const f = pivot(pole, 0, 0, 0, Math.PI / 2);
    const lorryAbove = position === 'No3';
    cycles(pivot(f, 0, position === 'Riverside' ? 5.091 : 3.621, .171));
    if (position !== 'Jiujiang') freight(pivot(f, 0, lorryAbove ? 4.81 : 3.899, .171));
    if (position === 'Riverside') facilities(pivot(f, -1.175, 5.61, .171));
  };
}
