import * as THREE from 'three';
import { localFace, wordmark, type Point } from './space-shanghai-block';
import { both, series, tau, type Chartered, type Elevation } from './space-bund-chartered-kit';

// The six wheel-shaped panels of the wrought gates are visible from inside
// the passage. Their relief survives a grazing view down the reveal.
function medallion(c: Chartered, face: Elevation, y: number) {
  const { m } = c;
  const collar = (profile: Point[], material: THREE.Material) => {
    const geo = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 40);
    face.add(geo.rotateX(Math.PI / 2), material, 0, y, 0);
  };
  collar([[.59,.038],[.584,.056],[.568,.068],[.544,.066],[.533,.061],[.528,.042]],m.iron);
  collar([[.514,.048],[.508,.071],[.492,.074],[.488,.061]],m.bronze);
  collar([[.243,.053],[.236,.087],[.212,.092],[.201,.071]],m.iron);
  const at = (a: number, r: number): Point => [r * Math.cos(a), y + r * Math.sin(a)];
  // A pressed leaf has a central ridge. The folded triangles catch highlights
  // at a different angle on either side, even without a normal map.
  const petals: number[] = [], scrolls: number[] = [];
  function leaf(dst: number[], a: number, ri: number, ro: number, angle: number, depth: number) {
    const mid = (ri + ro) * .5;
    const ring = [at(a,ri),at(a-angle,mid),at(a-angle*.65,ro*.97),at(a,ro),
      at(a+angle*.65,ro*.97),at(a+angle,mid)];
    const h = at(a,mid);
    ring.forEach((p,i) => dst.push(...h,depth+.027,...p,depth,...ring[(i+1)%ring.length],depth));
  }
  for (const i of series(10)) {
    const a = i*tau/10;
    leaf(petals,a,.038,.202,.278,.079);
    const p = at(a,.327);
    for (const s of both) {
      const th = a+s*.166;
      leaf(scrolls,th,.275,.478,.122,.047);
      const end = at(th,.452);
      face.line(p,end,.062,.012,.018,m.bronze);
    }
    leaf(petals,a,.273,.46,.054,.057);
    const origin = at(a+Math.PI/10,.285);
    face.disc(...origin,.063,.041,.039,m.iron,8);
    face.disc(...origin,.085,.021,.016,m.bronze,7);
  }
  for (const [positions,mat] of [[petals,m.bronze],[scrolls,m.iron]] as const) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
    geo.computeVertexNormals();
    face.add(geo,mat,0,0,0);
  }
  face.disc(0,y,.105,.043,.047,m.brass);
  for (const i of series(16)) face.disc(...at(i*tau/16,.55),.07,.016,.022,m.bronze,6);
  for (const a of both) for (const b of both) {
    const base: Point = [a*.576,y+b*.576];
    for (const [du,dv] of [[.19,.04],[.146,.101],[.103,.145],[.04,.189]]) {
      face.line(base,[a*(.576-du),y+b*(.576-dv)],.058,.022,.018,m.bronze);
    }
  }
}

function gates(c: Chartered) {
  const { m, front } = c;
  for (const s of both) {
    // Hinge at z=-.125, held at 84 degrees. Keep a clear route through
    // the two leaves to the first pair of marble columns in the lobby.
    const leaf = c.view(localFace(-1.234*s,.542,Math.PI + s*1.461));
    leaf.box(0,2.017,0,1.336,3.922,.073,m.black);
    leaf.moulding(0,2.017,.046,1.212,3.804,.053,m.iron,.057);
    for (const y of [.747,2.017,3.287]) {
      medallion(c,leaf,y);
      leaf.moulding(0,y,-.053,1.113,1.107,.044,m.iron,.046);
      leaf.disc(0,y,-.088,.436,.078,m.iron,20);
      leaf.disc(0,y,-.137,.35,.031,m.black,20);
    }
    for (const y of [1.377,2.657]) leaf.box(0,y,.058,1.23,.061,.056,m.bronze);
    for (const y of [.41,2.017,3.6]) {
      front.add(new THREE.CylinderGeometry(.051,.051,.239,8),m.bronze,s*1.307,y,.102);
    }
    leaf.box(-s*.607,1.27,.103,.026,.49,.036,m.brass);
    for (const y of [1.067,1.475]) leaf.box(-s*.607,y,.065,.029,.038,.05,m.brass);
  }
}

export function charteredPortal(c: Chartered) {
  const { g, font, m, front: f } = c;
  // Limestone steps are inset between the projecting jambs. Their top also
  // sets the walking surface of the adjoining hall.
  for (let i = 0; i < 3; i++) {
    const top = .02 - (.46/3)*i, d = .45+i*.337;
    f.box(0,(top-.64)/2,d,3.39,top+.64,.338,m.granite);
    f.box(0,top-.032,d+.165,3.41,.055,.068,m.course);
  }
  f.box(0,-.211,-.487,3.38,.45,1.535,m.granite);
  f.box(0,.014,-.532,2.797,.016,1.136,m.black);
  for (const s of both) {
    f.box(s*1.568,2.046,-.538,.337,4.101,1.424,m.course);
    f.box(s*1.335,1.994,.116,.113,4.01,.216,m.iron);
    f.box(s*2.043,2.249,.086,1.286,5.358,1.026,m.granite);
    f.box(s*2.084,-.061,.434,1.31,.737,.568,m.under);
    f.box(s*2.047,.349,.435,1.32,.094,.58,m.course);
    f.box(s*2.323,2.647,.614,.242,4.337,.088,m.course);
    for (const y of [.583,4.574]) {
      f.box(s*2.323,y,.635,.35,.373,.115,m.granite);
      f.disc(s*2.323,y,.707,.097,.07,m.relief);
      f.disc(s*2.323,y,.751,.062,.029,m.under);
    }
    for (const y of [.81,4.36]) f.box(s*2.323,y,.682,.34,.072,.092,m.relief);
  }
  f.box(0,4.568,-.315,3.196,1.071,1.864,m.granite);
  f.moulding(0,2.003,.586,2.842,4.223,.176,m.relief,.095,false);
  f.moulding(0,2.019,.659,3.046,4.422,.109,m.course,.118,false);
  f.moulding(0,2.033,.707,3.299,4.645,.097,m.relief,.04,false);
  f.box(0,4.633,.627,3.992,.349,.142,m.course);
  f.box(0,4.711,.702,3.932,.068,.107,m.relief);
  for (const s of both) f.disc(s*1.78,4.525,.73,.119,.081,m.relief);
  f.box(0,4.923,.522,5.612,.16,.43,m.under);
  f.box(0,5.071,.529,5.82,.139,.616,m.course);
  f.box(0,5.183,.52,5.94,.083,.689,m.relief);
  f.box(0,5.631,.262,4.72,.835,.785,m.granite);
  f.moulding(0,5.611,.616,4.518,.481,.164,m.course,.107);
  for (const s of both) {
    f.prism([[s*2.36,5.217],[s*2.865,5.217],[s*2.701,5.68],[s*2.36,5.945]],.152,.485,m.relief);
    for (let i=0; i<4; i++) {
      const u=s*(.827+i*.362);
      f.box(u,5.64,.68,.31,.119,.047,m.course);
    }
  }
  f.prism([[-.609,6.09],[-.584,5.58],[-.371,5.347],[0,5.186],[.371,5.347],[.584,5.58],[.609,6.09],[0,6.188]],.659,.173,m.relief);
  f.disc(0,5.723,.842,.371,.091,m.course,24);
  f.disc(0,5.723,.899,.293,.052,m.granite,24);
  f.box(0,6.12,.474,4.193,.195,.479,m.course);
  // Blue enamel street plate and much smaller heritage metal tablet.
  f.box(2.005,2.865,.641,.479,.289,.048,m.stoneBlue);
  f.moulding(2.005,2.865,.672,.436,.239,.014,m.relief,.01);
  wordmark(g,f.f,font,'18',[2.005,2.847,.677],.234,.138,m.light,{depth:.009,weight:0,curveSegments:2});
  f.box(2.03,1.308,.626,.491,.408,.048,m.iron);
  for (let i=0; i<6; i++) f.box(2.03,1.442-.045*i,.655,i===0?.21:.356,.012,.008,m.brass);
  f.box(0,3.985,.123,2.71,.147,.192,m.iron);
  for (const s of both) {
    f.add(new THREE.CylinderGeometry(.114,.104,.047,14),m.brass,.81*s,4.018,-.768);
    f.add(new THREE.CylinderGeometry(.088,.079,.018,14),m.light,.81*s,3.994,-.768);
  }
  gates(c);
}
