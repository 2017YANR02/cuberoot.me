import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { type Lot, type Face, type Point, localFace } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { frame, jazzKit, pi, room, sides, type JazzKit } from './space-bund-peace-jazz-kit';
import { gallery } from './space-bund-peace-jazz-gallery';
import { bandstand } from './space-bund-peace-jazz-stage';
import { counter, audience } from './space-bund-peace-jazz-club';

// Fairmont's 2025–26 photographs show the band between two window bays,
// opposite the long bar. Dimensions are fitted to the surviving north wing.
export function peaceJazz(lots: Lot, material: MaterialFactory, font: Font) {
  const k = jazzKit(lots, material, font);
  enclosure(k);
  stageWall(k);
  gallery(k);
  doorway(k);
  fittings(k);
  counter(k);
  audience(k);
  bandstand(k);
  return k.build();
}

const depth = 13.57, roof = 3.94, post = 3.39;

function enclosure(k: JazzKit) {
  const { m, sheet, box, add } = k;
  // Give the direct stage shadows a finer sampling grid without seams or
  // additional floor batches under the tables at the edges of the room.
  const floor = new THREE.PlaneGeometry(19.6,depth,80,51).rotateX(-pi/2);
  const points = floor.attributes.position;
  for (let i=0;i<points.count;i++) {
    const u = i%81-40, v = Math.floor(i/81);
    const x = u*.185 + Math.sign(u)*Math.max(0,Math.abs(u)-20)*.12;
    const z = v<22 ? v*.166 : 22*.166+(v-22)*(depth-22*.166)/29;
    points.setXYZ(i,x,0,z);
  }
  add(room,m.pavers,floor);
  sheet(room, m.plaster, 0, roof, depth / 2, 19.6, depth, .649, pi / 2);
  sheet(room, m.stone, 0, roof / 2, .025, 19.6, roof, .368);
  // The adjoining gallery supplies the substrate behind the south wall.
  // Set the plaster and door head on the room side of that shared plane.
  const lining = .006;
  const panelling = (f: Face, width: number, count: number) => {
    sheet(f, m.plaster, 0, roof / 2, lining, width, roof, .536);
    for (const [y, h, d] of [[.123,.246,.098],[1.064,.112,.079],[2.41,.11,.074],[3.32,.142,.085],[3.61,.225,.135]])
      box(f, m.oak, 0, y, d / 2, width, h, d);
    for (let i = 0; i < count; i++) {
      const x = width * ((i + .5) / count - .5);
      box(f, m.oak, x, 1.82, .047, .107, 3.51, .082);
      box(f, m.walnut, x, .622, .027, width / count - .014, .801, .039);
    }
  };
  panelling(localFace(-9.796, depth / 2, -pi / 2), depth, 12);
  panelling(localFace(9.796, (6.65+depth) / 2, pi / 2), depth-6.65, 6);
  panelling(localFace(-8.2, depth, pi), 3.2, 3);
  panelling(localFace(2.8, depth, pi), 14, 13);
  sheet(localFace(-5.4, depth, pi), m.trim, 0, (3.1 + roof) / 2, lining, 2.4, roof - 3.1);
  // Broad black binding beams carry the transverse runs of smaller joists.
  for (const s of sides) for (const x of [post, 9.58]) {
    box(room, m.oak, s*x, 3.736, depth / 2, .334, .408, depth);
    box(room, m.walnut, s*x, 3.55, depth / 2, .383, .064, depth);
  }
  for (const z of [.23, 6.65, 13.314]) {
    box(room, m.oak, 0, 3.718, z, 19.52, .435, .322);
    box(room, m.oak, 0, 3.532, z, 19.53, .055, .373);
  }
  for (let i = 0; i < 16; i++) {
    const z = .23 + (i + .5) * .819;
    box(room, m.oak, 0, 3.844, z, 19.52, .189, .144);
    box(room, m.walnut, 0, 3.782, z, 19.51, .032, .177);
  }
  for (const sign of sides) for (const z of [0, 6.65, depth]) {
    const inset = z !== 6.65;
    const f = localFace(sign * post, z === 0 ? .035 : z === depth ? depth - .046 : z, z === depth ? pi : 0);
    // Fluted, clustered stone piers with splayed capitals. Only the exposed
    // half is present where the pier is built into the wall.
    const pier = (x: number, d: number, radius: number, top: number, y: number,
      h: number, mat: THREE.Material, partial: boolean) => {
      const a = partial ? -pi / 2 : -pi / 8, b = partial ? pi : 2 * pi;
      add(f, mat, new THREE.CylinderGeometry(top, radius, h, partial ? 6 : 8,
        Math.ceil(h / .38), false, a, b), x, y, d);
    };
    const stack = [[.02,.182,.429,.429],[.186,.259,.409,.384],[.255,.299,.378,.374],
      [.298,.374,.374,.327],[.368,3.155,.319,.319],[3.148,3.206,.344,.349],
      [3.204,3.454,.334,.441],[3.444,3.503,.454,.462],[3.497,3.546,.488,.488]];
    for (const [a, b, r, t] of stack)
      pier(0, 0, r, t, (a+b)/2, b-a, b-a>1 ? m.stone : m.trim, inset);
    for (const d of inset ? [0, pi/2, pi] : [0, pi/2, pi, 3*pi/2]) {
      const x = .258*Math.cos(d), q = .258*Math.sin(d), half = inset && Math.abs(q)<.001;
      pier(x, q, .095, .095, 1.734, 2.94, m.stone, half);
      pier(x, q, .098, .147, 3.318, .287, m.trim, half);
    }
  }
}

function stageWall(k: JazzKit) {
  const { m, box, sheet, profile, line, light, add } = k;
  for (const center of [-6.59, 0, 6.59]) {
    const span = center === 0 ? 3.31 : 3.04;
    const a = (y: number, h: number, d: number) => {
      const points: Point[] = [[-span, y], [0, y+.195], [span,y], [span,y+h], [0,y+h+.195], [-span,y+h]];
      profile(localFace(center, 0, 0), m.trim, points, .032, d);
    };
    a(3.021,.105,.132);
    a(3.113,.034,.163);
    a(3.146,.044,.102);
    box(room, m.trim, center, .617, .119, span*2, .067, .236);
    box(room, m.oak, center, .305, .066, span*2, .568, .078);
    for (let i = -6; i <= 6; ++i)
      box(room, m.ink, center+i*span*.147, .31, .109, span*.128, .454, .019);
    if (!center) continue;
    for (const dx of [-1.613,0,1.613]) {
      const at = localFace(center+dx, 0, 0);
      const height = dx ? 2.176 : 2.277;
      box(at, m.trim, 0, .636+height/2, .057, 1.538, height+.134, .094);
      sheet(at, m.pane, 0, .686+height/2, .111, 1.419, height, .38);
      for (const s of sides) {
        box(at, m.oak, .697*s, .682+height/2, .133, .046, height+.039, .048);
        box(at, m.bronze, .321*s, .682+height/2, .138, .012, height, .017);
        box(at, m.bronze, 0, .683+(s+1)*height/2, .139, 1.37, .056, .052);
      }
      box(at, m.oak, 0, .682+height/2, .138, .057, height, .061);
      box(at, m.bronze, 0, 1.52, .175, .204, .021, .067);
    }
  }
  for (const s of sides) {
    // Stone hoods over two amber lanterns with wrought-iron scrollwork.
    const f = localFace(1.927*s, .062, 0);
    const hood: Point[] = [];
    for (const r of [.288,.225]) for (let i=0; i<=12; i++) {
      const a = pi*(r>.26 ? i : 12-i)/12;
      hood.push([r*Math.cos(a), 2.446+r*Math.sin(a)]);
    }
    profile(f, m.trim, hood, -.023, .104);
    box(f, m.ink, 0, 2.107, .019, .296, .68, .094);
    box(f, m.shade, 0, 2.106, .083, .241, .614, .061);
    for (const a of sides) {
      box(f, m.bronze, .123*a, 2.103, .116, .017, .635, .018);
      for (const b of sides) {
        line(f, m.ink, [[0,2.1,.124],[.088*a,2.1+.133*b,.124],[.089*a,2.1+.252*b,.124],
          [.031*a,2.1+.261*b,.124],[.044*a,2.1+.207*b,.124],[.071*a,2.1+.227*b,.124]], .007, 9);
      }
    }
    light(f(0,1.969,.231),.159);
    for (const [cx, handed] of [[2.752*s,s],[9.074*s,-s]]) {
      const geo = new THREE.PlaneGeometry(1,1,29,8), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getY(i)+.5;
        const gathering = Math.exp(-((v-.292)**2)*25);
        const fold = Math.sin(37*u+.45*v)+.27*Math.sin(65*u+v);
        p.setXYZ(i, cx+u*(.838-.569*gathering)+handed*.139*gathering,
          .061+3.504*v+.027*fold*(1-v), .343+.074*fold*(1-.6*gathering)+.11*gathering);
      }
      geo.computeVertexNormals();
      add(room, m.curtain, geo);
      box(room, m.gold, cx+.139*handed, 1.081, .493, .295, .043, .034);
    }
    const speaker = localFace(3.18*s, .511, -.32*s);
    box(speaker, m.ink, 0, 3.053, 0, .389, .61, .311, .129);
    box(speaker, m.ink, 0, 3.427, -.046, .102, .21, .077);
    box(speaker, m.oak, 0, 3.033, .154, .327, .527, .012, .129);
    box(speaker, m.silver, 0, 2.796, .129, .044, .019, .014);
  }
}

function doorway(k: JazzKit) {
  const { box, sheet, m, line, light } = k;
  const door = localFace(-5.4, depth, 0);
  box(door, m.trim, 0, -.043, .115, 2.4, .086, .23);
  for (const s of sides) {
    const at = s*1.166;
    box(door, m.oak, at, 1.537, .118, .068, 3.074, .251);
    box(door, m.bronze, at, 1.533, .246, .026, 3.063, .022);
    box(door, m.trim, s*1.288, 1.588, .294, .163, 3.183, .116);
    box(door, m.stone, s*1.287, .123, .301, .189, .248, .137);
    // Keep both leaves open against the room side of the jambs.
    const leaf = frame(door, s*1.105, 0, .012, s*1.735);
    const center = -.549*s;
    box(leaf, m.walnut, center, .459, 0, 1.094, .892, .062);
    box(leaf, m.oak, center, .473, .035, .882, .648, .035);
    box(leaf, m.walnut, center, 2.908, 0, 1.094, .222, .062);
    for (const sign of sides)
      box(leaf, m.oak, center+.484*sign, 1.844, 0, .126, 2.02, .071);
    sheet(leaf, m.glass, center, 1.851, .002, .855, 1.911);
    for (let i = -2; i<=2; i++)
      box(leaf, m.bronze, center+.155*i, 1.851, .027, .016, 1.899, .017);
    for (const y of [1.086,2.53])
      box(leaf, m.bronze, center, y, .029, .887, .025, .023);
    line(leaf,m.gold,[[-.986*s,.922,.038],[-.986*s,.943,.135],[-.986*s,1.328,.135],[-.986*s,1.344,.038]],.015,8);
  }
  box(door, m.oak, 0, 3.061, .11, 2.386, .078, .277);
  box(door, m.trim, 0, 3.179, .293, 2.781, .171, .131);
  box(door, m.stone, 0, 3.291, .3, 2.886, .083, .174);
  light(door(1.726,2.034,.736), .447);
  plaque(k, frame(door, 1.738, 1.677, .26));
}

function plaque(k: JazzKit, f: Face) {
  // The small brass entrance plaque reverses the light and dark fields
  // halfway down. The unusually narrow letters share the same baseline.
  const { m, box, profile, type } = k;
  box(f, m.bronze, 0, 0, -.009, .541, .654, .041);
  box(f, m.gold, 0, .148, .013, .491, .298, .016);
  box(f, m.walnut, 0, -.148, .014, .492, .298, .015);
  for (const s of sides) {
    box(f, m.gold, .252*s, 0, .022, .013, .621, .016);
    box(f, m.gold, 0, .304*s, .022, .508, .013, .016);
  }
  type(f, m.oak, 'THE', -.185,.211,.024,.084,.096);
  profile(f, m.oak, [[-.137,.269],[-.103,.269],[-.103,.061],[-.115,.025],[-.15,0],
    [-.188,0],[-.188,.018],[-.156,.035],[-.137,.064]],.024,.006);
  const a = (x: number, y: number, mat: THREE.Material) => {
    const at = frame(f,x,y,0);
    const pts: Point[] = [[-.047,0]];
    for (let i=0;i<=12;i++) pts.push([-.047*Math.cos(i*pi/12),.219+.049*Math.sin(i*pi/12)]);
    pts.push([.047,0],[.018,0]);
    for (let i=0;i<=12;i++) pts.push([.018*Math.cos(i*pi/12),.219+.018*Math.sin(i*pi/12)]);
    pts.push([-.018,0]);
    profile(at, mat, pts,.024,.006);
    box(at,mat,0,.074,.027,.036,.027,.006);
  };
  a(-.031,0,m.oak);
  for (const x of [.031,.13]) profile(frame(f,x,0,0),m.oak,
    [[0,.269],[.096,.269],[.032,.028],[.096,.028],[.096,0],[0,0],[.065,.242],[0,.242]],.024,.006);
  a(-.025,-.266,m.gold);
  type(f,m.gold,'B',-.143,-.132,.024,.095,.269,.006);
  type(f,m.gold,'R',.102,-.132,.024,.095,.268,.006);
  for (const [i, glyph] of [...'爵士吧'].entries())
    type(f,m.gold,glyph,.197,-.053-i*.087,.025,.067,.067);
  box(f,m.bronze,0,-.453,-.008,.365,.196,.043);
  box(f,m.gold,0,-.453,.017,.347,.176,.013);
  type(f,m.oak,'THE JAZZ BAR',0,-.462,.026,.224,.023);
}

function fittings(k: JazzKit) {
  const { m, add, box, light, turn, cyl, line, ball, beam } = k;
  for (const x of [-6.4, 6.4, 0]) {
    const f = localFace(x, x ? 3.34 : 2.917, 0);
    cyl(f,m.bronze,0,3.619,0,.017,.635,8);
    cyl(f,m.bronze,0,3.921,0,.093,.029,8);
    // Open octagonal corona, brass lips, four stays and eight candle arms.
    turn(f,m.gold,0,2.87,0,[[.319,.052],[.383,.054],[.391,.067],[.391,.082]],8);
    turn(f,m.bronze,0,2.87,0,[[.377,.07],[.379,.189],[.324,.189],[.324,.062]],8);
    turn(f,m.gold,0,2.87,0,[[.385,.162],[.388,.188],[.362,.198],[.317,.191]],8);
    turn(f,m.bronze,0,2.87,0,[[.014,.026],[.071,.092],[.061,.151],[.026,.201],
      [.025,.389],[.057,.412],[.052,.461],[.016,.487]],8);
    for (let i=0;i<8;i++) {
      const arm=frame(f,0,0,0,pi*i/4);
      if (i%2===0) {
        beam(arm,m.bronze,[.041,2.979,0],[.349,2.987,0],.023);
        if (x) beam(arm,m.bronze,[.363,3.052,0],[.044,3.312,0],.019);
        else for (let j=0;j<6;j++) {
          const t=(j+.5)/6;
          const link=new THREE.TorusGeometry(1,.259,4,8).scale(.041,.019,.024)
            .rotateX(j%2 ? pi/2 : 0).rotateZ(-.684);
          add(arm,m.bronze,link,.363-.319*t,3.052+.26*t,0);
        }
      }
      line(arm,m.bronze,[[.278,3.027,0],[.427,2.97,0],[.483,3.015,0],[.463,3.091,0]],.016,6);
      cyl(arm,m.gold,.463,3.088,0,.024,.038,7,.055);
      ball(arm,m.candle,.463,3.162,0,.026,.066,.026,6);
      if (i%2===0) light(arm(.447,3.201,0),.159);
    }
  }
  for (const s of sides) {
    const f = localFace(s*6.63, 9.874, 0);
    cyl(f, m.bronze, 0,3.612,0,.023,.489);
    turn(f, m.bronze,0,3.259,0,[[.018,0],[.163,.073],[.161,.138],[.05,.197]],12);
    for (let i=0;i<5;i++) {
      const arm=frame(f,0,0,0,.138+2*pi*i/5);
      box(arm, m.oak, .539,3.357,0,.791,.034,.148,.133);
    }
    cyl(f,m.gold,0,3.124,0,.004,.314,5);
  }
  for (const x of [-7.816,-4.994,-1.414,1.414,4.994,7.816]) {
    box(room,m.trim,x,3.919,2.693,.757,.028,.207);
    box(room,m.ink,x,3.906,2.693,.688,.013,.16);
    for (let i=-2;i<=2;i++) box(room,m.walnut,x,3.896,2.693+i*.028,.69,.013,.008);
  }
  for (const z of [1.267,3.728,6.193,7.854,11.096,12.704])
    for (const x of [-8.19,-4.817,-1.984,1.984,4.817,8.19]) {
      add(room,m.bronze,new THREE.RingGeometry(.051,.071,9).rotateX(pi/2),x,3.93,z);
      add(room,m.spot,new THREE.CircleGeometry(.051,9).rotateX(pi/2),x,3.93,z);
      light([x,3.856,z],.105);
    }
  for (const x of [-2.04,-1.02,0,1.02,2.04]) {
    const f=localFace(x,3.074,.149*x);
    box(f,m.ink,0,3.739,0,.066,.213,.054);
    add(f,m.ink,new THREE.CylinderGeometry(.124,.076,.221,12).rotateX(-2.191),0,3.585,0);
    cyl(f,m.spot,0,3.517,-.096,.099,.013,12,.099,-2.191);
  }
}
