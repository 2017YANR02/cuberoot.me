import inscriptions from './space-shanghai-inscriptions.json';
import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import site from './space-shanghai-jingan-site.json';

// The stone couplet and lotus reliefs frame the existing gates. The vermilion
// lanterns are a festive arrangement. Sections and spacing are photo estimates.
// https://www.merit-times.com.tw/NewsPage.aspx?unid=881052
// https://www.chanzl.com/archives/657
// https://www.jingan.gov.cn/rmtzx/003008/003008005/20220105/4375ab84-0706-4438-85a8-5247265d779d.html
function palette(factory: MaterialFactory) {
  const surface = (name: string, rgb: number, metal: number, rough: number, night: number) => {
    const m = factory(rgb, metal, rough, night);
    m.name = 'Jingan ornament ' + name;
    return m;
  };
  return {
    stone: surface('carved granite', 0xb3a797, .02, .8, .08),
    pale: surface('stone relief', 0xe0d3be, .04, .7, .17),
    slate: surface('inscription tablet', 0x403e34, .08, .64, .09),
    bronze: surface('bronze', 0x80532c, .46, .39, .24),
    gold: surface('leaf', 0xe4b353, .51, .33, .72),
    wood: surface('teak', 0x683121, .02, .6, .21),
    ebony: surface('recess', 0x371c15, .03, .67, .12),
    silk: surface('scarlet silk', 0xe03b21, .01, .59, 1.52),
    amber: surface('lamp seam', 0xffb05d, .12, .4, 1.76),
  };
}
type Finishes = ReturnType<typeof palette>;
const signs = [-1, 1] as const;

// Fourteen hand-drawn glyphs on a 16-unit square, laid out top to bottom.
// Each polyline is one engraved stroke. The visitor faces +Z, so -X is right.
const strokes = {
  [inscriptions.jinganCoupletA[0]]: [[.4,13,1.5,9,1.5,1.5,8.5,1.5],[5.6,1.5,4.6,4],[3,9,3,4,8,4,8,9,3,9],[3,6.5,8,6.5],[5.5,9,5.5,15.5,4.3,15],[3.5,10.7,1.9,14],[7,11,8.4,13],[9.4,1,16,1],[12.5,1,11.5,3.5],[9.9,13,9.9,3.5,15.1,3.5,15.1,13,9.9,13],[10,6.6,15,6.6],[10,9.8,15,9.8],[11.4,13.3,8.5,16],[13.6,13.3,16,16]],
  祈: [[2.3,.5,4,2.7],[.3,4,6,4,3.7,7.7,.3,10.9],[3.7,7.7,3.7,16],[4,8.3,6.5,10.5],[15,.5,8.1,2.6,8,9.8,7.4,13,5.8,15.7],[8,6.8,16,6.8],[12.9,6.9,12.9,16]],
  佛: [[4,.3,2.9,3.4,.2,7.5],[2.6,4.5,2.6,16],[5,2.8,14.7,2.8,14.7,6,5.9,6,5.1,9.4,15.6,9.4,15.1,13.4,13.8,13.6],[8.3,0,8.3,10.3,7.2,13.5,4.8,16],[11.9,.1,11.9,16]],
  手: [[14,.6,8,1.9,2.5,2.3],[1.6,5.8,14.6,5.8],[.2,9.6,15.8,9.6],[8.1,2,8.1,15.5,5.8,15.2]],
  [inscriptions.jinganCoupletA[4]]: [[3,.1,.1,4],[1.7,2.3,1.7,8.9,7.5,8.9],[4,.1,5,2],[2,2.5,7.6,2.5],[2,4.6,7.3,4.6],[2,6.8,7.3,6.8],[4.7,2.5,4.7,9],[11.2,.1,8.2,4],[9.7,2.3,9.7,8.9,16,8.9],[12.2,.1,13,2],[10,2.5,16,2.5],[10,4.6,15.6,4.6],[10,6.8,15.6,6.8],[12.8,2.5,12.8,9],[1.9,10.7,13.4,10.7,10.1,13.3,6,14.9,.5,16],[3.4,11,6.7,13.4,10.3,14.8,15.7,16]],
  垂: [[14,.4,8,1.7,2.3,1.9],[1.1,4.4,15,4.4],[.2,7.8,15.8,7.8],[1.4,11.1,14.7,11.1],[3.8,4.5,3.8,11],[12.2,4.5,12.2,11],[8,1.7,8,14.9],[.4,15,15.6,15]],
  下: [[.3,2,15.7,2],[7.5,2,7.5,16],[8.7,6.5,14.1,10.7]],
  摩: [[7.5,.1,8.6,1.7],[15.9,2,1.9,2,1.8,10.5,.4,15.5],[2.6,4.5,8.4,4.5],[5.8,2.8,5.8,8.1],[5.7,4.8,2.5,7.6],[6,5.1,8,6.8],[9.1,4.5,15.8,4.5],[12,2.8,12,8.1],[11.9,4.9,8.6,7.8],[12.2,4.9,15.9,7.6],[14,8.4,9,9,3.5,9.2],[3.5,11,15,11],[2.6,13.1,16,13.1],[9,9,9,16,7.2,15.7]],
  得: [[5,.3,.5,4.8],[5.5,4.4,3,7.8,.3,10],[3.1,7.8,3.1,16],[7.2,6.9,7.2,.9,14.1,.9,14.1,6.9,7.2,6.9],[7.2,3.9,14.1,3.9],[6.1,9,15.5,9],[5.4,11.3,16,11.3],[12.7,9,12.7,16,11.1,15.7],[7.2,12.5,9,14.9]],
  人: [[8,.1,7.5,6,6.2,9.6,4,12.6,.4,15.7],[7.9,3.2,9.1,7.5,11.5,12.1,15.7,15.6]],
  心: [[2.4,6,1.8,9.7,.2,13.4],[4.9,4.4,4.9,13.9,6.1,15.1,11.2,15.1,12.4,11.6],[6,.6,10,4.5],[12.3,5.4,14.8,8.7,16,11.8]],
  一: [[.3,8.1,15.8,7.9]],
  [inscriptions.jinganCoupletB[5]]: [[.1,4.5,6.1,4.5],[3.3,.1,3.3,16],[3.3,5,.1,11.5],[3.5,5.7,5.8,9.1],[8,.2,9.8,2.8],[13.8,.1,12,2.8],[6.6,3,15.7,3],[7.2,5.4,15,5.4],[6.2,7.9,16,7.9],[11.1,3.1,11.1,15.8,9.2,15.5],[7.2,9.4,8.9,10.8],[9.5,12,5.6,15.4],[15.6,9.1,12.3,11.6],[11.1,9,13,12.3,16,15.6]],
  平: [[1.3,1.4,14.6,1.4],[2.3,3.6,4.4,7.2],[13.6,3.5,11.3,7.1],[.2,9.4,15.8,9.4],[8,1.5,8,16]],
};

function couplet(g: CityGeometry, m: Finishes, side: number) {
  const x = 3.36 * side;
  g.box([.93, 4.33, .15], [x, 2.47, -38.89], m.stone);
  g.box([.78, 4.12, .08], [x, 2.47, -38.997], m.slate);
  for (const s of signs) {
    g.box([.033, 3.97, .031], [x + .338 * s, 2.47, -39.046], m.bronze);
    g.box([.71, .035, .032], [x, 2.47 + s * 2, -39.046], m.bronze);
  }
  const verse = side < 0 ? inscriptions.jinganCoupletA : inscriptions.jinganCoupletB;
  const pen = new Members(g, m.gold);
  [...verse].forEach((ch, i) => {
    const y = 4.108 - .546 * i;
    for (const line of strokes[ch as keyof typeof strokes]) {
      const at = (j: number): Vec3 => [x + (8 - line[j]) * .027, y + (8 - line[j + 1]) * .026, -39.049];
      for (let j = 2; j < line.length; j += 2) pen.strut(at(j - 2), at(j), .026);
    }
  });
  pen.flush();
}

// Shallow lobed relief, with the base embedded into the existing lintel.
function lotus(g: CityGeometry, m: Finishes, x: number, y: number, z: number, r: number, gilt = false) {
  const petals = new Members(g, gilt ? m.gold : m.pale);
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * i / 4;
    const at = (u: number, v: number, h: number): Vec3 =>
      [x + r * (u * Math.cos(angle) + v * Math.sin(angle)), y + r * (v * Math.cos(angle) - u * Math.sin(angle)), z - h * r];
    const ring = [at(0, .09, -.02), at(-.207, .59, .04), at(0, 1, -.02), at(.207, .59, .04)];
    const tip = at(0, .48, .23);
    for (let j = 0; j < 4; j++) petals.triangle(ring[j], ring[(j + 1) % 4], tip);
  }
  petals.flush();
  g.add(new THREE.CylinderGeometry(r * .2, r * .245, r * .29, 8).rotateX(-Math.PI / 2), gilt ? m.gold : m.bronze, [x, y, z - .12 * r]);
}

function lamp(g: CityGeometry, m: Finishes, x: number, z: number, top: number, r: number) {
  const y = top - 2.17 * r;
  const profile = [[.54, -1.06], [.9, -.73], [1, -.27], [1, .27], [.9, .73], [.54, 1.06]];
  g.beam([x, top, z], [x, y + r, z], .057, m.bronze);
  g.add(new THREE.LatheGeometry(profile.map(([w, h]) => new THREE.Vector2(w * r, h * r)), 12), m.silk, [x, y, z]);
  for (const s of signs) {
    g.add(new THREE.CylinderGeometry(.68 * r, .68 * r, .145 * r, 12), m.gold, [x, y + s * 1.08 * r, z]);
    g.add(new THREE.CylinderGeometry(.96 * r, .96 * r, .072 * r, 12), m.amber, [x, y + s * .714 * r, z]);
  }
  const ribs = new Members(g, m.bronze);
  for (let i = 0; i < 12; i++) {
    const angle = Math.PI / 6 * i;
    ribs.chain(profile.map(([w, h]): Vec3 => [x + r * w * Math.sin(angle), y + r * h, z + r * w * Math.cos(angle)]), .017);
  }
  ribs.flush();
  g.add(new THREE.CylinderGeometry(.11 * r, .23 * r, .8 * r, 8), m.silk, [x, y - 1.52 * r, z]);
  g.add(new THREE.CylinderGeometry(.19 * r, .19 * r, .17 * r, 8), m.gold, [x, y - 1.25 * r, z]);
}

function gate(g: CityGeometry, m: Finishes) {
  // Original tablet face z = -39.25. Keep its relief and three existing
  // characters visible between two end rosettes and a raised carved border.
  for (const s of signs) {
    g.box([6.16, .105, .14], [0, 5.52 + s * .475, -39.204], m.bronze);
    g.box([6.23, .035, .052], [0, 5.52 + s * .466, -39.286], m.gold);
    g.box([.15, .85, .15], [s * 3.012, 5.52, -39.19], m.bronze);
    g.box([.05, .89, .06], [s * 3.005, 5.52, -39.279], m.gold);
    lotus(g, m, s * 2.46, 5.52, -39.251, .31, true);
    couplet(g, m, s);
    // The two stone piers are distinct from the open leaves. Keep all
    // carving outside the central 4.64 m structural reveal.
    for (const dx of [2.46, 5.36, 8.84]) {
      const x = s * dx;
      g.box([.235, 4.54, .047], [x, 2.3, -39.068], m.stone);
      for (const side of signs) g.box([.026, 4.53, .055], [x + side * .119, 2.3, -39.08], m.pale);
      for (const h of [.49, 1.22, 1.95, 2.68, 3.41, 4.14]) lotus(g, m, x, h, -39.091, .1);
    }
    for (const [y, h, d] of [[.16, .32, .17], [.38, .12, .22], [4.62, .13, .21], [4.84, .25, .14]]) {
      g.box([2.6, h, d], [s * 3.9, y, -38.81 - d / 2], m.stone);
    }
    for (let i = 0; i < 7; i++) {
      const y = .49 + i * .576;
      g.box([1.36, .018, .022], [s * 4.53, y, -38.822], m.slate);
      g.box([.022, .558, .024], [s * (i % 2 ? 4.18 : 4.86), y + .288, -38.822], m.slate);
    }
    // Corbel, beam end and a red silk lantern at each side of the plaque.
    const x = s * 4.55;
    g.box([11.86, .47, .47], [s * 9.08, 5.76, -39.04], m.wood);
    for (const y of [5.58, 5.94]) g.box([11.91, .042, .065], [s * 9.08, y, -39.29], m.gold);
    for (const u of [4.55, 7.1, 9.36, 11.7, 14.45]) {
      g.box([.57, .24, 1.08], [u * s, 5.52, -39.24], m.ebony);
      g.box([1.04, .13, .65], [u * s, 5.69, -39.37], m.bronze);
      g.box([.38, .27, 1.48], [u * s, 5.87, -39.43], m.wood);
      lotus(g, m, u * s, 5.87, -40.17, .11, true);
    }
    lamp(g, m, x, -39.98, 5.75, .44);
  }
  // Trim the projecting balcony lip above the masonry.
  g.box([31.57, .106, .088], [0, 6.15, -39.612], m.bronze);
  g.box([31.61, .059, .076], [0, 6.26, -39.623], m.pale);
  for (const [x, w] of [[-7.1, 3.88], [0, 5.32], [7.1, 3.88]]) {
    g.box([w - .08, .237, .05], [x, 4.75, -39.126], m.stone);
    for (const h of [4.63, 4.87]) g.box([w - .06, .04, .052], [x, h, -39.152], m.pale);
    for (let i = -4; i <= 4; i++) lotus(g, m, x + i * w / 9, 4.75, -39.151, .096);
  }
}

// Double lotus column bases, stepped bronze collars and interlocked timber
// brackets. All new bands sit on the original round posts and beam centres.
function forehall(g: CityGeometry, m: Finishes) {
  const z = -1.37;
  for (const s of signs) {
    for (const dx of [3.24, 9.3, 12.52, 15.75]) {
      const x = s * dx;
      for (const [y, w, h] of [[4.61, .554, .105], [4.84, .479, .087], [5.02, .426, .103], [11.96, .407, .079], [12.17, .435, .15]]) {
        g.add(new THREE.CylinderGeometry(w * .99, w, h, 12), y < 5 ? m.pale : m.bronze, [x, y, z]);
      }
      for (const y of [5.12, 12.04]) g.add(new THREE.CylinderGeometry(y < 6 ? .41 : .395, y < 6 ? .41 : .395, .035, 12), m.gold, [x, y, z]);
      for (const [h, w, d] of [[12.35, .84, .96], [12.55, 1.29, .59], [12.75, 1.76, .84]]) {
        g.box([w, .175, d], [x, h, z - .36], h === 12.55 ? m.gold : m.wood);
      }
      for (const sign of signs) {
        g.beam([x + sign * .27, 11.98, z - .24], [x + sign * 1.3, 12.61, z - .26], .135, m.wood, .22);
      }
      lotus(g, m, x, 12.35, z - .84, .17, true);
    }
    // Both inner and outer bays retain an unobstructed sightline to the
    // altar. The chain ends at the underside of the projecting crosspiece.
    for (const dx of [4.81, 10.92]) {
      const x = s * dx;
      g.box([.26, .25, 2.17], [x, 12.83, -1.39], m.wood);
      g.box([.28, .065, .46], [x, 12.7, -2.29], m.gold);
      lamp(g, m, x, -2.31, 12.7, .48);
    }
    for (const height of [10.51, 10.74]) g.box([12.48, .08, .16], [s * 9.36, height, -.39], m.bronze);
    for (const x of [4.31, 6.12, 8.06, 10.34, 12.17, 14.11]) {
      g.box([1.66, 1.21, .17], [s * x, 11.57, -.395], m.ebony);
      g.box([1.51, 1.05, .08], [s * x, 11.57, -.508], m.wood);
      for (const t of signs) g.box([1.47, .033, .04], [s * x, 11.57 + t * .44, -.561], m.bronze);
      lotus(g, m, s * x, 11.57, -.548, .341, true);
    }
  }
  g.box([32.28, .33, .33], [0, 12.98, -1.39], m.ebony);
  for (const y of [12.85, 13.1]) g.box([32.35, .065, .087], [0, y, -1.586], m.bronze);
}

export const jinganOrnament: ShanghaiSite = {
  key: 'jinganOrnament',
  ways: [],
  build: (_lots, material) => {
    const g = new CityGeometry(), m = palette(material);
    g.group.name = "Jing'an Temple gate reliefs and hall lanterns";
    g.group.position.set(site.anchor[0], -.44, site.anchor[1]);
    gate(g, m);
    forehall(g, m);
    const group = g.finish();
    const [[x0,z0], [x1,z1]] = site.frontage;
    const rotation = new THREE.Matrix4().makeRotationY(Math.atan2(z1 - z0, x0 - x1));
    for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.applyMatrix4(rotation);
    return group;
  },
};
