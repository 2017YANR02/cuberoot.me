import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { pair, seq, type BankKit } from './space-bund-indochine-kit';

// Small volutes are modelled as a raised roll winding into a stone eye.
// Handedness is independent of the facade bearing.
export function curl(k: BankKit, f: Face, x: number, y: number, z: number,
  radius: number, side: number, turn: number, mat: THREE.Material, count = 13) {
  const path = seq(count + 1).map((i): Vec3 => {
    const t = i / count, a = turn + 2.64 * Math.PI * t, r = radius * (1 - .91 * t);
    return [x + side * r * Math.cos(a), y + r * Math.sin(a), z + .024 * t];
  });
  k.thread(f, path, radius * .157, mat, count, radius < .2 ? 4 : 5);
}

// The central fields of the two street escutcheons have worn down to a
// mottled pale stone; the suspended foliage projects beyond the bed joints.
export function cartouche(k: BankKit, f: Face, x: number, y: number, z: number, scale: number, pendant = false) {
  const { m, relief, annulus, oval, thread } = k;
  const p = (a: number, b: number) => [x + scale * a, y + scale * b] as [number, number];
  const lobe = (a: number, b: number, w: number, h: number, tilt: number) => {
    if (pendant && scale>.8 && b<-.8) {
      oval(f,...p(a,b),z+.089,w*scale,h*scale,.076*scale,m.carving,6,tilt);
      return;
    }
    k.place(f, new THREE.IcosahedronGeometry(1).scale(w*scale,h*scale,.077*scale).rotateZ(tilt),
      [...p(a,b), z+.078], m.carving);
  };
  relief(f, [p(-.48,.57), p(-.51,.29), p(-.47,-.23), p(-.32,-.47), p(0,-.67),
    p(.32,-.47), p(.47,-.23), p(.51,.29), p(.48,.57), p(.22,.55), p(0,.71), p(-.22,.55)],
  z - .06, .129, m.carving);
  annulus(f, x, y, z + .108, .355 * scale, .039 * scale, m.edge, 1.23, pendant ? (scale>.8?21:14) : 9);
  if (pendant) oval(f, x, y, z + .076, .296 * scale, .371 * scale, .064 * scale, m.cream,scale>.8?16:12);
  for (const s of pair) {
    curl(k, f, ...p(s * .19, .51), z + .134, .173 * scale, s, -.31, m.edge, pendant ? 12 : 8);
    lobe(s * .466, .413, .086, .214, -.66 * s);
    lobe(s * .428, -.227, .082, .232, -.51 * s);
    if (!pendant) continue;
    thread(f, [[...p(.42*s,.49), z+.097], [...p(.553*s,.065), z+.119],
      [...p(.397*s,-.346), z+.12], [...p(.103*s,-.55), z+.148],
      [...p(.219*s,-.804), z+.133], [...p(.337*s,-.655), z+.111]], .024*scale, m.edge, 14);
    if (scale>.8) {
      for (const i of seq(11)) {
        const t = i*.128-.439;
        k.place(f,new THREE.OctahedronGeometry(1).scale(.043,.038,.036).rotateZ(-s*t),
          [...p(s*.448*Math.cos(t),-.599*Math.sin(t)),z+.095],m.edge);
      }
      curl(k,f,...p(s*.19,-.654),z+.156,.139,-s,.26,m.carving,13);
      thread(f,[[...p(s*.528,.421),z+.124],[...p(s*.425,.381),z+.168],
        [...p(s*.322,.526),z+.159],[...p(s*.409,.652),z+.117]],.027,m.edge,7);
      thread(f,[[...p(0,-.731),z+.121],[...p(s*.069,-.841),z+.182],
        [...p(-s*.113,-.962),z+.186],[...p(-s*.018,-1.096),z+.187],
        [...p(s*.119,-1.168),z+.152],[...p(0,-1.284),z+.123]],.025,m.edge,11);
    }
    for (const i of seq(3)) lobe(s * (.189 - .047 * i), -.876 - .173 * i, .055, .166 - .019 * i, -s * .84);
  }
  if (pendant) lobe(0, -1.33, .071, .122, 0);
  lobe(0, .614, .116, .151, 0);
}

// The arch keys are scroll consoles. Their section is visible in the
// oblique views down the two lanes as well as above the main doorway.
export function consoleKey(k: BankKit, f: Face, x: number, y: number, z: number, scale: number, full: boolean) {
  const { m, course, box, place } = k;
  const w = .52 * scale, h = 1.14 * scale;
  course(f, x, y, z, w, [
    [0, -.064], [0, .126], [.074*h,.219], [.172 * h, .219], [.261 * h, .168], [.421 * h, .132],
    [.66 * h, .224], [.78 * h, .376], [.92*h,.391], [h, .319], [h, -.064],
  ], m.carving);
  if (!full) return;
  for (const [dy, dz, r] of [[.14, .15, .092], [.84, .246, .17]]) {
    place(f, new THREE.CylinderGeometry(r * scale, r * scale, w + .092, 10).rotateZ(Math.PI / 2),
      [x, y + dy * h, z + dz], m.edge);
    for (const s of pair) place(f, new THREE.CylinderGeometry(r*scale*1.12,r*scale*1.12,.057,9)
      .rotateZ(Math.PI/2),[x+s*(w*.5-.034), y+dy*h, z+dz], m.carving);
    for (const s of pair) place(f, new THREE.CylinderGeometry(r*scale*1.068,r*scale*1.068,.042,10,1,true)
      .rotateZ(Math.PI/2),[x+s*w*.176,y+dy*h,z+dz],m.carving);
  }
  for (const s of pair)
    box(f, x + s * .144 * scale, y + h * .47, z + .151, .034, h * .47, .066, m.edge);
}

// Bellied balusters with broad feet and narrow necks, standing between
// continuous rails. The bases disappear into the lower and upper stones.
export function balustrade(k: BankKit, f: Face, x: number, y: number, z: number,
  span: number, h: number, count: number, roof = false) {
  const { box, m, lathe } = k;
  const pitch = span / count;
  box(f, x, y + .064, z, span + .05, .135, .237, m.carving);
  box(f, x, y + h - .108, z, span + .084, .112, .246, m.carving);
  box(f, x, y + h - .033, z, span + .121, .062, .31, m.edge);
  for (const j of seq(count)) {
    const u = x + (j + .5 - count / 2) * pitch;
    lathe(f, u, y, z, [[pitch*.377,.13*h], [pitch*.225,.285*h],
      [pitch*.355,.465*h], [pitch*.19,.696*h],
      [pitch*.356,.796*h], [pitch*.336,.872*h]], m.carving, roof ? 4 : 6);
  }
}
