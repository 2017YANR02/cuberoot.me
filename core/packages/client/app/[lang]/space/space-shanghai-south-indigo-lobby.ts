import * as THREE from 'three';
import { localFace, type Plan, type Point } from './space-shanghai-block';
import { endFace, lobbyFloor, pi, sides, type IndigoKit } from './space-shanghai-south-indigo-kit';

// A single curved path controls the check-in desk and the rippling timber
// wall behind it. Both sets of ribs follow the tangent around the bend.
function reception(k: IndigoKit) {
  const { g, m, box, slab, soft, drum } = k;
  const arc = pi * 2.15 / 2;
  const total = 2.15 + arc + 9.68;
  function pose(s: number, offset: number) {
    const a = Math.min(0, Math.max(-pi / 2, (s - 2.15 - arc) / 2.15));
    const x = -22.6 + (2.15 + offset) * Math.cos(a) + Math.min(0, s - 2.15);
    const z = -4.7 + (2.15 + offset) * Math.sin(a) + Math.max(0, s - 2.15 - arc);
    return { x, z, a };
  }
  function trace(offset: number, inset: number): Plan {
    return [inset, ...Array.from({ length: 13 }, (_, i) => 2.15 + arc * i / 12), total - inset].map(s => {
      const { x, z } = pose(s, offset);
      return [x, z];
    });
  }
  const band = (front: number, rear: number, inset = 0) => trace(front, inset).concat(trace(rear, inset).reverse());
  slab(m.copper, band(2.36, 2.59), .25, 4.31);
  slab(m.lamp, band(2.116, 2.374, .043), 4.458, .043);
  slab(m.dark, band(.161, .692), .25, .828);
  slab(m.marble, band(-.105, .82), 1.089, .094);
  slab(m.lamp, band(.071, .206, .031), .293, .037);
  const rib = (points: Point[], depth: number) => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
  };
  const faceRib = rib([[.105,.26],[.235,.26],[.125,1.001],[.74,1.082],[.74,1.104],
    [-.1,1.132],[-.143,1.081],[-.149,.97],[-.052,.696]], .066);
  for (let i = 0; i <= 141; i++) {
    const s = i * total / 141;
    const { x, z, a } = pose(s, 0);
    g.add(faceRib.clone().rotateY(-a), m.honey, [x, 0, z]);
  }
  faceRib.dispose();
  for (let i = 0; i <= 157; i++) {
    const s = i * total / 157;
    const { x, z, a } = pose(s, 2.36);
    const profile: Plan = Array.from({ length: 10 }, (_, j) => {
      const h = .255 + .464 * j;
      return [-.306 - .144 * Math.sin(h * 2.52 + .81 * s) - .076 * Math.cos(s * 1.6), h];
    });
    profile.push([.085, 4.431], [.085, .255]);
    g.add(rib(profile, .062).rotateY(-a), m.honey, [x, 0, z]);
  }
  for (const z of [-3.8, -.81, 2.31]) {
    box(m.steel, -20.11, 1.198, z, .208, .036, .35);
    box(m.steel, -20.119, 1.314, z, .059, .25, .167);
    soft(m.chalk, -20.174, 1.474, z, .069, .394, .642, .028);
    box(m.dark, -20.134, 1.476, z, .019, .349, .594);
    box(m.copper, -20.616, 1.189, z + .816, .291, .018, .353);
    drum(m.gold, -20.615, 1.224, z + .817, .062, .056, .08);
    drum(m.steel, -21.44, .279, z, .345, .059, .363);
    drum(m.steel, -21.44, .494, z, .043, .396);
    ovalSeat(z);
  }
  function ovalSeat(z: number) {
    const shape = [.094,.184,.287,.34,.395,.352,.293,.201,.102].map((r,i) =>
      new THREE.Vector2(r,[.611,.633,.709,.818,1.112,1.131,.901,.763,.702][i]));
    const seat = new THREE.LatheGeometry(shape,20);
    const p = seat.getAttribute('position');
    for (let i=0;i<p.count;i++) {
      const x = p.getX(i);
      const lift = Math.max(0, p.getY(i)-.742);
      p.setY(i, p.getY(i) - lift * Math.max(0, .95 * (x + .34) / .69));
    }
    seat.computeVertexNormals();
    g.add(seat,m.jade,[-21.441,0,z]);
    k.oval(m.jade,-21.392,.741,z,.279,.078,.269);
  }
}

function shiliupu(k: IndigoKit) {
  const { g, m, box, rod, soft, oval } = k;
  // Red rickshaw and yellow roadster in front of a relief of the tiled
  // eaves of the old city. Thin spokes have square sections at this scale.
  const x = -31.78, z = -2.076;
  const red = m.vermilion, yellow = m.gold;
  box(m.dark, -30.77, 2.442, -3.818, 5.262, 4.382, .256);
  box(m.jade, -30.764, 2.943, -3.677, 5.13, 3.292, .052);
  for (const s of sides) for (let i = 0; i < 4; i++) {
    const u = -30.77 + s * (2.18 - i * .534);
    const height = 3.61 - .557 * i;
    const v = -3.588 - i * .014;
    box(i % 2 ? m.honey : m.copper, u, 1.021 + height / 2 + i * .008, v, .626, height, .054);
    for (let j = 0; j < 3; j++) {
      const h = 1.008 + height * (1 - j * .263);
      box(m.dark, u, h - .206, v + .04, .545, .38, .042);
      for (const du of [-.206, -.067, .067, .206]) box(m.honey, u + du, h - .206, v + .072, .026, .353, .024);
      rod(m.dark, [u - s*.506,h+.107,v+.047], [u - s*.197,h,v+.063], .072);
      box(m.dark, u + s * .076, h, v + .062, .568, .099, .087);
    }
  }
  function wheel(mat: THREE.Material, u: number, v: number, r: number, depth: number) {
    const h = lobbyFloor + r + depth;
    g.add(new THREE.TorusGeometry(r, depth, 5, 30), mat, [u,h,v]);
    g.add(new THREE.CylinderGeometry(.043,.043,.105,8).rotateX(pi / 2), mat, [u,h,v]);
    for (let i = 0; i < 20; i++) {
      const a = i * pi / 10;
      rod(mat, [u,h,v + .023 * (i%2 ? 1 : -1)], [u + r*Math.cos(a),h + r*Math.sin(a),v], .009);
    }
  }
  for (const s of sides) {
    const v = z + s * .541;
    wheel(red, x, v, .542, .032);
    rod(red, [x-.21,.838,v], [x+2.66,.289,z+s*.354], .047, true);
    rod(red, [x+.759,.651,z+s*.401], [x+.754,.255,z+s*.4], .026);
    rod(red, [x+.276,1.164,z+s*.412], [x-.111,2.008,z+s*.419], .029, true);
    rod(red, [x-.29,1.099,z+s*.406], [x-.534,1.97,z+s*.42], .036);
    g.add(new THREE.TorusGeometry(.623,.033,4,14,pi*.68).rotateZ(.161*pi), red, [x,.824,v]);
  }
  rod(red, [x,.824,z-.574], [x,.824,z+.574], .083);
  rod(red, [x+2.66,.288,z-.361], [x+2.66,.288,z+.361], .042);
  box(red, x+.497, .641, z, .735, .074, .813);
  box(red, x+.143, .825, z, .31, .385, .792);
  soft(red, x, 1.046, z, .621, .164, .822, .061);
  soft(red, x-.302, 1.369, z, .142, .73, .818, .058);
  soft(m.plum, x-.305, 1.996, z, .546, .105, .931, .043);
  box(red, x-.043, 1.986, z, .069, .068, .941);
  for (let j = 0; j < 6; j++) box(m.plum, x-.345-.035*j, 1.333+.101*j, z, .15, .144, .87 + j*.006);

  const v = -3.192, front = -30.921, back = -29.762;
  wheel(yellow, front, v, .305, .026);
  wheel(yellow, back, v, .305, .026);
  const frame = (a: Point, b: Point, size = .031) => rod(yellow,[...a,v],[...b,v],size,true);
  frame([front,.582],[-30.78,1.257]); frame([-30.78,1.257],[-30.63,1.376]);
  rod(yellow, [-30.63,1.376,v-.223],[-30.63,1.376,v+.223], .028, true);
  frame([-30.827,.989],[-30.198,.486]); frame([-30.198,.486],[-30.071,1.154]);
  frame([-30.071,1.02],[back,.582]); frame([back,.582],[-30.198,.486]);
  frame([-30.01,.973],[-29.493,.973],.021); frame([-29.493,.973],[back,.582],.019);
  oval(yellow, -30.066, 1.153, v, .145, .05, .101);
  g.add(new THREE.TorusGeometry(.095,.013,4,14), yellow, [-30.197,.487,v]);
  rod(yellow, [-30.175,.479,v], [-30.019,.25,v+.152], .021);
}

function lounge(k: IndigoKit) {
  const { g, m, box, drum, soft, oval, rod } = k;
  box(m.green, -29.647, 2.565, -10.816, 8.823, 3.97, .186);
  for (let i = 0; i < 340; i++) {
    const x = -33.815 + (i % 34) * .247 + .076 * Math.sin(i * 4.71);
    const y = .841 + Math.floor(i / 34) * .378 + .133 * Math.cos(i * 1.39);
    const leaf = new THREE.OctahedronGeometry(1).scale(.163,.366,.156)
      .rotateZ(Math.cos(i * 1.37) * 1.42).rotateX(-.35);
    g.add(leaf, i % 5 < 2 ? m.fern : m.green, [x,y,-10.707 + .066 * Math.sin(i)]);
  }
  box(m.dark,-29.696,.554,-10.612,8.961,.602,.615);
  box(m.lamp,-29.68,.859,-10.384,8.837,.024,.136);
  for (const x of [-32.4,-29.874,-27.352]) {
    soft(m.chalk, x, .667,-8.61,.965,.146,.891,.071);
    soft(m.linen, x, .736,-8.539,.804,.112,.75,.052);
    soft(m.chalk, x, 1.006,-9.007,.968,.77,.115,.049,0,-.21);
    for (const s of sides) {
      rod(m.chalk,[x+s*.451,.68,-8.84],[x+s*.439,.261,-8.394],.125);
      rod(m.chalk,[x+s*.429,.268,-8.39],[x+s*.421,.29,-8.978],.111);
    }
  }
  for (const x of [-31.242,-28.572]) drum(m.gold,x,.492,-8.083,.282,.48,.251);
  for (const x of [-31.92,-28.55]) {
    drum(m.dark,x,.523,-6.99,.494,.528,.157);
    drum(m.steel,x,.798,-6.99,.531,.037);
    oval(m.jade,x,.924,-6.99,.116,.139,.115);
  }

  // Reclaimed ferry hull: individual lapped sheets, seam bars and domed
  // rivet heads face into the passage leading to the lifts.
  const face = localFace(-26.553, 10.36, pi);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
    const u = (i - 4) * 1.438, y = .874 + j * 1.024;
    const metal = [m.copper, m.steel, m.buff, m.copper, m.honey][(i * 7 + j * 4) % 5];
    k.rect(metal, face, u, y, .093, 1.429, 1.015, .097);
    k.rect(m.dark, face, u - .711, y, .132, .065, 1.022, .067);
    for (let h = -2; h <= 2; h++) {
      const rivet = new THREE.CylinderGeometry(.022,.025,.018,5).rotateX(pi/2);
      g.add(rivet, m.gold, face(u-.711, y+h*.191, .169));
    }
  }
}

export function indigoLobby(k: IndigoKit) {
  const { m, box, pane, rect, drum, sign } = k;
  k.g.add(new THREE.BoxGeometry(23.874,.19,23.085,26,1,25), m.marble, [-25.715,.155,-.596]);
  box(m.chalk, -25.728, 4.696, -.591, 23.596,.266, 23.664);
  box(m.oak, -25.716, 2.363, 10.558, 23.43,4.33,.413);
  box(m.oak, -25.716, 2.367, -11.084, 23.43,4.33,.31);
  box(m.oak, -37.066, 2.392, -8.046, .572,4.441,6.921);
  const door = endFace(-1, 37.355);
  for (const [u, span] of [[-2.658,4.649],[3.617,1.673]]) {
    pane(m.clear, door, u, 1.935, .062, span, 3.461);
    for (const side of sides) rect(m.dark,door,u+side*span/2,1.925,.058,.122,3.487,.236);
    rect(m.steel,door,u,.301,.051,span,.116,.231);
  }
  for (const u of [-.481,2.967]) {
    rect(m.gold,door,u,1.82,.181,.043,1.097,.074);
    rect(m.steel,door,u,1.424,.116,.033,.051,.153);
    rect(m.steel,door,u,2.217,.116,.033,.051,.153);
  }
  rect(m.dark,door,-.251,4.071,.055,9.481,1.027,.313);
  rect(m.lamp,door,-.135,3.542,.064,9.089,.039,.208);
  sign(door,'hotel INDIGO',[1.213,4.047,.218],4.367,.411);
  box(m.copper,-14.299,2.389,8.198,.939,4.462,4.366);
  for (const z of [7.108,9.288]) {
    box(m.dark,-14.804,1.648,z,.119,2.799,1.614);
    for (const s of sides) box(m.steel,-14.875,1.617,z+s*.365,.058,2.66,.715);
    box(m.lamp,-14.801,3.297,z,.095,.177,.443);
  }
  for (const x of [-35.181,-31.7,-28.18,-24.662,-21.376,-17.93]) {
    for (const z of [-9.713,-5.173,3.09,9.278]) {
      drum(m.dark,x,4.522,z,.12,.097);
      drum(m.lamp,x,4.464,z,.094,.031);
    }
    box(m.dark,x,4.513,.451,1.929,.109,1.122);
    box(m.light,x,4.446,.451,1.862,.071,1.044);
  }
  reception(k);
  shiliupu(k);
  lounge(k);
}
