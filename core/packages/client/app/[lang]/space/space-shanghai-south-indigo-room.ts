import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { halfLength, halfWidth, pi, sides, suiteFloor, type IndigoKit } from './space-shanghai-south-indigo-kit';

// Northwest corner. Measurements below start at the intersection of the
// two exterior walls. The five end lights and four river lights are punched
// directly into the tower facade, with no scene card behind either one.
export function indigoRoom(k: IndigoKit) {
  const { g, m } = k;
  const x0 = -halfLength, z0 = -halfWidth, y0 = suiteFloor;
  const at = (x: number, y: number, z: number): [number, number, number] => [x0 + x, y0 + y, z0 + z];
  const plan = (p: Plan): Plan => p.map(([x,z]) => [x0+x, z0+z]);
  type Mat = THREE.Material;
  const box = (a: Mat, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) =>
    k.box(a, ...at(x,y,z), w, h, d, angle);
  const soft = (a: Mat, x: number, y: number, z: number, w: number, h: number, d: number, r: number, angle = 0) =>
    k.soft(a, ...at(x,y,z), w, h, d, r, angle);
  const lamp = (x: number, y: number, z: number) => {
    k.drum(m.dark,...at(x,y,z),.089,.039,.092);
    k.drum(m.lamp,...at(x,y-.023,z),.068,.018);
  };
  const interior = plan([[.254,.255],[6.131,.255],[6.131,7.96],[9.5,7.96],[9.5,10.47],[.254,10.47]]);
  k.slab(m.oak, interior, y0 - .223, .223);
  k.slab(m.chalk, interior, y0 + 3.054, .233);
  box(m.brick,6.013,1.583,4.175,.244,3.244,7.909);
  box(m.brick,4.89,1.559,10.362,9.245,3.235,.244);
  box(m.chalk,9.39,1.533,9.208,.246,3.179,2.419);
  box(m.chalk,.842,1.565,8.079,1.164,3.265,.194);
  box(m.chalk,6.167,1.568,8.073,6.683,3.269,.219);
  box(m.oak,2.125,2.66,8.082,1.507,.907,.235);
  for (const x of [1.431,2.832]) box(m.oak,x,1.159,8.097,.088,2.341,.256);
  box(m.oak,1.503,1.127,7.46,.089,2.252,1.257);
  box(m.gold,1.567,1.006,6.932,.114,.042,.199);
  box(m.dark,9.221,1.25,9.182,.168,2.53,1.687);
  for (const s of sides) box(m.steel,9.121,1.215,9.186+s*.385,.049,2.467,.753);
  for (const x of [1.142,4.309,7.16]) lamp(x,3.037,9.107);
  for (const z of [1.163,4.086,6.611]) {
    lamp(3.09,3.036,z);
    lamp(5.363,3.033,z);
  }
  box(m.honey,.688,1.528,.686,.766,3.076,.768);
  for (const s of sides) {
    box(m.gold,1.071,1.523,.707+s*.317,.018,3.065,.022);
    box(m.gold,.707+s*.316,1.526,1.073,.021,3.067,.017);
  }
  // Two gathered fabric panels, well clear of the window rail and sill.
  for (const [x,z] of [[.67,6.723],[5.36,.65]]) {
    const folds: Plan = Array.from({ length: 19 }, (_,i) => {
      const u = (i - 9) * .042, d = .061 * Math.sin(i * 1.53);
      return x < 1 ? [x+d,z+u] : [x+u,z+d];
    });
    const rear = folds.slice().reverse().map(([u,v]): [number,number] => x < 1 ? [u-.022,v] : [u,v-.022]);
    k.slab(m.trim,plan([...folds,...rear]),y0+.072,2.99);
  }

  // Woven, round peony rug. The flat flowers sit just above the pile.
  k.drum(m.plum,...at(3.671,.012,2.799),1.642,.026,1.644,40);
  function motif(mat: Mat, x: number, y: number, z: number, a: number, b: number, angle: number) {
    const geo = new THREE.CircleGeometry(1,9).scale(a,b,1).rotateX(-pi/2).rotateY(-angle);
    g.add(geo,mat,at(x,y,z));
  }
  for (let i = 0; i < 9; i++) {
    const a = .674 + .33 * i, u = 3.671 + 1.303*Math.cos(a), v = 2.799 + 1.303*Math.sin(a);
    for (let j = 0; j < 8; j++) {
      const b = a + j*pi/4;
      motif(i%2 ? m.vermilion : m.gold,u+.189*Math.cos(b),.027+.00016*j,v+.189*Math.sin(b),.117,.065,b);
      motif(m.fern,u+.299*Math.cos(b-.232),.026,v+.299*Math.sin(b-.232),.058,.036,b);
    }
    motif(i%2 ? m.honey : m.jade,u,.029,v,.121,.121,0);
  }

  box(m.honey,5.813,1.541,2.748,.162,3.065,4.788);
  for (let i = 1; i < 6; i++) box(m.copper,5.727,1.53,.354+i*.797,.021,3.06,.013);
  soft(m.oak,5.633,.87,2.572,.146,1.645,2.433,.062);
  box(m.dark,4.511,.033,2.572,1.975,.076,1.826);
  soft(m.trim,4.514,.187,2.572,2.178,.322,2.04,.106);
  soft(m.linen,4.442,.406,2.572,2.205,.241,2.092,.116);
  soft(m.linen,4.171,.538,2.572,1.742,.188,2.202,.089);
  soft(m.chalk,4.866,.633,2.572,.278,.097,2.165,.043);
  for (const s of sides) {
    const z = 2.572 + s * .501;
    soft(m.chalk,5.352,.791,z,.264,.591,.921,.121,s*.09);
    soft(m.linen,5.149,.711,z,.339,.348,.805,.132,-s*.08);
    soft(m.plum,4.974,.785,z,.138,.429,.456,.062,s*.082);
    for (let i = 0; i < 5; i++) k.oval(i%2 ? m.silk : m.fern,
      ...at(4.902,.775+.088*Math.sin(i*1.67),z+.109*Math.cos(i*1.41)), .026,.044,.043);
    const lampZ = 2.572+s*1.514;
    k.drum(m.dark,...at(5.315,.231,lampZ),.132,.464,.224);
    k.drum(m.oak,...at(5.315,.487,lampZ),.311,.057,.31,20);
    k.drum(m.dark,...at(5.366,.758,lampZ),.013,.52);
    k.drum(m.silk,...at(5.366,1.096,lampZ),.146,.339,.2,14);
    for (const h of [0,.34]) k.drum(m.dark,...at(5.366,.926+h,lampZ),h ? .153 : .206,.023);
    for (let i = 0; i < 8; i++) {
      const c = Math.cos(i*pi/4), t = Math.sin(i*pi/4);
      k.rod(m.copper,at(5.366+.204*c,.939,lampZ+.204*t),at(5.366+.149*c,1.262,lampZ+.149*t),.009);
    }
  }
  // A hanging turquoise lantern, lacquer television cabinet and clasp.
  k.rod(m.dark,at(1.24,3.061,1.32),at(1.24,2.255,1.32),.018);
  k.drum(m.jade,...at(1.24,2.066,1.32),.195,.368,.139,9);
  for (const h of [1.879,2.249]) k.drum(m.dark,...at(1.24,h,1.32),h<2 ? .147 : .201,.025);
  box(m.dark,.89,.035,2.104,.495,.071,1.247);
  box(m.chalk,.89,.314,2.104,.567,.546,1.321);
  box(m.linen,.898,.603,2.104,.608,.051,1.371);
  k.drum(m.dark,...at(.894,.648,2.104),.165,.057);
  box(m.dark,.876,.993,2.104,.083,.649,1.047);
  box(m.steel,.897,.671,2.102,.112,.039,1.058);
  g.add(new THREE.CylinderGeometry(.111,.111,.028,18).rotateZ(pi/2),m.gold,at(1.182,.342,2.104));
  box(m.dark,1.204,.345,2.104,.016,.037,.052);

  // Wicker crescent seat with a flared back and horizontal cane bands.
  const back = (r: number, y: number) => Array.from({length:19}, (_,i) => {
    const a = (i-9)*.154;
    return at(1.542-r*.727*Math.cos(a),y,4.489+r*.936*Math.sin(a));
  });
  const lower = back(.85,-.001), upper = back(1,.813);
  for (let i = 0; i < upper.length; i++) k.rod(m.honey,lower[i],upper[i],.04);
  for (let i = 0; i < 8; i++) {
    const curve = back(.866+i*.0191,.087+i*.102);
    for (let j = 1; j < curve.length; j++) k.rod(i===7 ? m.gold : m.honey,curve[j-1],curve[j],.044);
  }
  for (const s of sides) box(m.oak,1.386,.087,4.488+s*.535,.648,.176,.087);
  soft(m.oak,1.378,.271,4.488,.749,.292,1.462,.121);
  soft(m.linen,1.393,.423,4.477,.783,.151,1.559,.068);
  soft(m.trim,1.063,.631,4.497,.196,.396,.505,.078,.126);
  const table: Plan = [];
  for (let i = 0; i < 6; i++) {
    const a = i*pi/3, s = Math.sin(a), c = Math.cos(a);
    table.push([2.387+.467*c,4.679+.426*s]);
    k.rod(m.gold,at(2.387+.45*c,-.001,4.679+.409*s),at(2.387+.32*c,.399,4.679+.294*s),.019);
  }
  k.slab(m.gold,plan(table),y0+.395,.039);
  box(m.jade,2.379,.455,4.688,.382,.043,.269);
  k.oval(m.chalk,...at(2.354,.551,4.672),.077,.076,.084);
  k.drum(m.gold,...at(2.354,.629,4.672),.041,.027);
  k.rod(m.chalk,at(2.38,.539,4.695),at(2.468,.608,4.715),.038,true);
  for (const s of sides) k.drum(m.linen,...at(2.379+s*.126,.512,4.631),.039,.071,.024);
  box(m.oak,5.405,.751,6.312,.826,.099,2.136);
  for (const s of sides) box(m.dark,5.384,.371,6.31+s*.931,.657,.743,.109);
  soft(m.jade,4.65,.465,6.308,.521,.123,.542,.044);
  soft(m.jade,4.431,.791,6.308,.097,.53,.53,.043);
  for (const s of sides) for (const t of sides) box(m.jade,4.65+s*.204,.219,6.307+t*.191,.037,.438,.037);
  box(m.steel,5.327,.811,6.66,.323,.023,.402);
  box(m.dark,5.478,.918,6.66,.022,.218,.39);
  k.rod(m.dark,at(5.621,.789,5.493),at(5.242,1.638,5.953),.022,true);
  k.drum(m.dark,...at(5.242,1.566,5.953),.049,.196,.113);
  k.drum(m.lamp,...at(5.242,1.461,5.953),.087,.017);
}
