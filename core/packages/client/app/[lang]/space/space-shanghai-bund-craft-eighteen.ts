import * as THREE from 'three';
import { both, charteredKit, type Chartered } from './space-bund-chartered-kit';
import { block, front, length, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The two balcony surrounds described by Shanghai Municipal Archives of
// Urban Construction (https://www.thepaper.cn/newsDetail_forward_25836221).
// Relief and metalwork proportions estimated from Suicasmo's east elevation
// https://commons.wikimedia.org/wiki/File:Chartered_Bank_Building,_Shanghai_20250501.jpg
// against the existing 1.65 m openings in space-bund-chartered-order.

// A folded leaf with a raised midrib. Its back half bites into the carving
// below it, leaving a bevel visible from the pavement even in grazing light.
function leaf(c: Chartered, a: Point, b: Point, d: number, width: number, rise: number, mat: THREE.Material) {
  const shape = new THREE.OctahedronGeometry(1, 0)
    .scale(length(a, b) / 2, width / 2, rise)
    .rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0]));
  c.front.add(shape, mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d);
}

function palmettes(c: Chartered, u: number) {
  const { front: f, m } = c;
  // The centre crest rises just shy of the sill above. The end pieces
  // are half-palmettes opening back towards the centre of the pediment.
  f.prism([[u-.234,13.58],[u-.171,13.81],[u-.127,13.953],[u-.052,14.014],
    [u,14.03],[u+.052,14.014],[u+.127,13.953],[u+.171,13.81],[u+.234,13.58]],
    .317,.298,m.course);
  leaf(c,[u,13.748],[u,13.996],.617,.069,.037,m.relief);
  for (const s of both) {
    const x = u + s*1.861;
    f.prism([[x,12.973],[x,13.348],[x-s*.094,13.321],[x-s*.176,13.237],
      [x-s*.248,13.046]],.293,.32,m.course);
    for (let j=0; j<3; j++) {
      const dx = s*(.082+.041*j), dy = .204-.067*j;
      leaf(c,[u+s*.024,13.756],[u+dx,13.756+dy],.62,.043,.03,m.relief);
      leaf(c,[x-s*.039,13.108],[x-s*dx,13.108+dy],.619,.05,.032,m.relief);
    }
    for (const [a,y] of [[u+s*.106,13.702],[x-s*.106,13.083]]) {
      f.add(new THREE.TorusGeometry(.039,.013,4,10),m.relief,a,y,.62);
      f.disc(a,y,.623,.016,.039,m.course,8);
    }
    // Two small dark uplighters are visible on the south pediment.
    if (u<0) {
      const px = u+s*1.36;
      f.box(px,13.211,.298,.061,.147,.101,m.iron);
      const tilt = -s*.296;
      f.add(new THREE.BoxGeometry(.316,.117,.132).rotateZ(tilt),m.iron,px,13.296,.327);
      f.add(new THREE.BoxGeometry(.268,.017,.086).rotateZ(tilt),m.light,
        px-.062*Math.sin(tilt),13.296+.062*Math.cos(tilt),.327);
    }
  }
}

function pendants(c: Chartered, u: number) {
  const { front: f, m } = c;
  // Bound horizontal sheaf between the drops, clear of the glazing.
  f.box(u,12.237,.125,2.235,.126,.278,m.course);
  for (const s of both) {
    const x = u+s*1.194;
    for (let j=0; j<5; j++) {
      const a = u+s*(.012+j*.208);
      leaf(c,[a,12.182],[a+s*.236,12.283],.268,.099,.041,m.relief);
    }
    f.disc(x,12.204,.282,.103,.126,m.relief);
    f.box(x,11.642,.266,.138,.948,.091,m.course);
    for (const y of [12.009,11.35,11.239]) f.box(x,y,.306,.172,.046,.092,m.relief);
    for (const side of both) {
      for (const y of [11.37,11.79]) {
        leaf(c,[x+side*.031,y],[x+side*.031,y+.209],.316,.069,.044,m.relief);
      }
      f.line([x+side*.077,11.567],[x-side*.077,11.783],
        .358+side*.009,.026,.047,m.relief);
    }
    f.add(new THREE.CylinderGeometry(.084,.033,.095,8),m.relief,x,11.131,.294);

    // The lower edge of each balcony console has four small dentils.
    f.box(x,6.41,.489,.404,.055,.113,m.course);
    for (let j=0; j<4; j++) {
      const a = x+(j-1.5)*.089;
      f.box(a,6.345,.505,.062,.081,.074,m.relief);
      leaf(c,[a,6.45],[a,6.746],.477,.081,.046,m.course);
    }
  }
}

function ironwork(c: Chartered, u: number) {
  const { front: f, m } = c;
  const y = 8.203;
  // Keep the original rails and spear heads. The pierced oval is fixed
  // to their front, with a three-leaf chain crossing the radial bars.
  f.add(new THREE.TorusGeometry(.327,.018,4,24).scale(1.82,1,1),m.iron,u,y,1.584);
  f.add(new THREE.TorusGeometry(.142,.014,4,16).scale(1.63,1,1),m.iron,u,y,1.582);
  for (const s of both) {
    for (let j=-5; j<=5; j++) {
      const a = j*.219;
      f.line([u+.231*Math.sin(a),y+s*.142*Math.cos(a)],
        [u+.595*Math.sin(a),y+s*.327*Math.cos(a)],1.58,.016,.026,m.iron);
    }
    leaf(c,[u,y],[u,y+s*.331],1.605,.212,.045,m.iron);
    const x = u+s*1.198;
    for (const direction of both) leaf(c,[x,y],[x,y+direction*.331],1.58,.212,.045,m.iron);
    leaf(c,[x-.172,y],[x+.172,y],1.591,.182,.057,m.iron);
    // Fill the two open returns between the existing horizontal rails.
    for (let j=1; j<=6; j++) f.box(u+s*1.473,8.212,1.52-j*.183,.03,.844,.031,m.iron);
  }
  for (const j of [-1,0,1]) {
    const x = u+j*.404;
    leaf(c,[x-.204,y],[x+.204,y],1.613,.151,.05,m.iron);
  }
}

export const bundEighteenCraft: ShanghaiSite = {
  key: 'charteredBalconyCarvings',
  ways: [],
  requires: [1196704498],
  build(lots,material,font) {
    const site = block('Bund 18 balcony carvings',[-1311.8,1445.75],lots,material);
    site.g.group.position.y = 0;
    const edge = site.outline(1196704498);
    const c = charteredKit(site,font);
    c.front = c.view(front(edge[3],edge[2]));
    for (const side of both) {
      const u = side*11.347;
      palmettes(c,u);
      pendants(c,u);
      ironwork(c,u);
    }
    return site.group();
  },
};
