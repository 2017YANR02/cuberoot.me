import * as THREE from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

type Fabric = (u: number, v: number) => Vec3;

// Use a single surface function for each fabric and its stitch lines. They
// then follow the same folds around the sides and corners after GLB export.
function cloth(k: Studio, finish: THREE.Material, nx: number, ny: number, fabric: Fabric) {
  const sheet = new THREE.PlaneGeometry(1, 1, nx, ny);
  const coords = sheet.getAttribute('position');
  for (let i = 0; i < coords.count; ++i)
    coords.setXYZ(i, ...fabric(.5 + coords.getX(i), .5 - coords.getY(i)));
  sheet.computeVertexNormals();
  k.add(finish, sheet);
}

function pillow(k: Studio, s: number, front: boolean) {
  const { m } = k;
  const centre = new THREE.Vector3(s * (front ? .482 : .527), front ? .885 : .958, front ? .511 : .333);
  const angle = new THREE.Euler(front ? -.414 : -.177, s * (front ? .033 : -.022), s * (front ? .035 : -.024), 'ZYX');
  const w = front ? .444 : .494, h = front ? .202 : .266;
  const seed = s * (front ? 1.4 : 2.8);
  function point(u: number, v: number, side: number): Vec3 {
    // Dense samples at the sewn rim. The corners extend past the filling,
    // which pinches into a few short folds next to each seam.
    const a = Math.sin(u * pi / 2), b = Math.sin(v * pi / 2);
    const d = Math.max(0, (1 - a*a) * (1 - b*b));
    const pinch = Math.min(1, Math.pow(d, .323) * 1.35);
    const gather = .017 * Math.sin(15*a + 3*b + seed) * Math.pow(b, 6)
      + .012 * Math.sin(12*b - 5*a + seed) * Math.pow(a, 6);
    const filling = .126 * Math.pow(d, .395) * (1 + .037 * Math.sin(5*a + b + seed));
    const p = new THREE.Vector3(
      w * a * (1 + .032*b*b - .025*Math.pow(b, 12)),
      h * b * (1 + .048*a*a - .041*Math.pow(a, 12)) + .008*Math.sin(4*a+seed)*b*b,
      side * (filling + pinch*gather) + .019 * Math.sin(5*a + 2*b + seed) * (1 - pinch),
    );
    return p.applyEuler(angle).add(centre).toArray();
  }
  for (const side of both) cloth(k, front ? m.duvet : m.silk, 20, 12,
    (u, v) => point((2*u-1)*side, 1-2*v, side));
  const edge: Vec3[] = [];
  for (const s of both) {
    for (let i=0; i<12; ++i) edge.push(point(s*(i/6-1), -s, 0));
    for (let i=0; i<6; ++i) edge.push(point(s, s*(i/3-1), 0));
  }
  k.tube(m.linen, edge, .0037, 54, true);
}

export function bedLinen(k: Studio, thread: THREE.Material) {
  const { m, strip } = k;
  for (const s of both) {
    pillow(k, s, false);
    pillow(k, s, true);
  }
  // The weight of the side drops pulls the foot corners diagonally.
  function duvet(u: number, v: number): Vec3 {
    const x = 2.923 * (u - .5), z = .493 + 2.158 * v;
    const side = Math.max(0, Math.abs(x) - .958), end = Math.max(0, z - 2.169);
    // Project corners radially around the mattress, preserving a longer
    // diagonal fall. Clamping each edge separately folds the mesh over itself.
    const d = Math.hypot(side,end), r = Math.max(.0001, d);
    const gather = 2 * (side/r) * (end/r);
    const fan = Math.sin(15 * (side/r) + 4 * d);
    const drop = Math.sqrt(d*d + .009) - .09487;
    const corner = .115 * Math.tanh(d / .115) + d * gather * (.118 + .058 * fan);
    const fold = Math.sin(9 * x + 3 * z) * Math.sin(8 * z - 3 * x);
    const crease = Math.cos(27 * x + 7 * z) + .51 * Math.sin(35 * z - 9 * x);
    const pleat = .025 * Math.exp(-Math.pow((z-1.347+.16*x)/.079,2))
      - .016 * Math.exp(-Math.pow((z-1.434+.177*x)/.052,2))
      + .019 * Math.exp(-Math.pow((z-1.886-.271*x+.033*fold)/.077,2));
    return [
      x + Math.sign(x) * (side * (corner/r - 1 + .036 * Math.cos(z * 19))),
      .746 - .877 * drop + .018 * fold + pleat + .003 * crease + .014 * Math.cos(x * 6 + z * 2)
        + .029 * Math.exp(-Math.pow((z - .756) / .127, 2)) + .026 * drop * fold,
      z + end * (corner/r - 1 + .039 * Math.sin(x * 24)),
    ];
  }
  cloth(k, m.duvet, 56, 44, duvet);
  for (const side of [0,1]) strip(m.duvet,44,(t,outside) => {
    const [x,y,z] = duvet(side,side?1-t:t);
    return outside ? [x,y,z] : [x*.946,y-.012,z];
  });
  strip(m.duvet,56,(t,outside) => {
    const [x,y,z] = duvet(t,1);
    return outside ? [x,y,z] : [x,y-.012,z-.056];
  });

  // Sateen turned back below the pillows. Its folded lip rolls under
  // towards the mattress. Inset piping continues down either side.
  function cuff(u: number, v: number, lift = 0): Vec3 {
    const w = .01 + .98 * u;
    const bow = .006*Math.sin(12*u) - .011*Math.cos(7*u) + .012*u;
    const a = pi * Math.max(0, v-.75) * 4;
    const [x,y,z] = duvet(w, .018 + .31*Math.min(v,.75) + bow + .013*Math.sin(a));
    const across = Math.sign(x) * Math.min(1, Math.max(0, (Math.abs(w-.5)-.317)*13));
    const loft = .023 + .021*Math.cos(a) + .003*Math.sin(21*u) + lift;
    return [x + across*loft, y + (.98-.77*across*across)*loft, z];
  }
  cloth(k, m.silk, 56, 12, cuff);
  for (const v of [.58,.636]) strip(v === .58 ? m.linen : thread,56,
    (t,high) => cuff(t, v + (high ? -.006 : .006), .004));
  for (const side of [0,1]) strip(m.linen,12,(t,outer) => {
    const v = side ? 1-t : t;
    return outer ? cuff(side,v) : cuff(side,v,-.045);
  });
  k.tube(m.linen, samples(40,t => cuff(t,.884,.002)), .0034, 56);
}

// A cotton bath sheet bridging the elliptical lip of the tub. Each end
// follows the wall of the basin down under gravity, with independent folds.
export function bathSheet(k: Studio) {
  const profile = new THREE.CatmullRomCurve3([
    [.643,.286],[.702,.407],[.766,.588],[.789,.621],[.842,.629],[.881,.621],
    [.904,.578],[.894,.428],[.876,.311],
  ].map(([x,y]) => new THREE.Vector3(x,y,0)));
  const rows = samples(24,t => profile.getPointAt(t));
  function drape(u: number, v: number, inset=0): Vec3 {
    const p=rows[Math.round(u*24)];
    const z=.322*(v-.5)+.007*Math.sin(6*u);
    const x=p.x*Math.sqrt(1-(z/.422)**2);
    const wave=.011*Math.sin(23*v+u)+.005*Math.sin(36*v-4*u);
    return [
      x + (wave+inset)*(2*u-1),
      p.y + wave*(.3+.68*Math.abs(2*u-1)) + .017*z + inset*Math.sin(pi*u),
      z,
    ];
  }
  cloth(k,k.m.duvet,24,16,drape);
  cloth(k,k.m.duvet,24,16,(u,v) => drape(1-u,v,-.008));
  for (const end of [0,1]) {
    k.strip(k.m.silk,16,(t,high) => drape(end,end?1-t:t,high?0:-.008));
    k.strip(k.m.silk,24,(t,high) => drape(end?t:1-t,end,high?0:-.008));
    for (const line of [1,2]) {
      const u=end?1-line/24:line/24;
      k.tube(k.m.linen,samples(16,t => drape(u,t,.001)),.003,22);
    }
  }
}

// Below the sash a robe hangs in one continuous, loose pleated skirt. The
// front edges overlap slightly and lift under the raised pocket opening.
export function robeSkirt(k: Studio, seed: number) {
  function seam(u: number, v: number, lift = 0): Vec3 {
    const a=(u-.5)*6.57+pi-.086*v;
    const ripple=.011*Math.sin(11*a+seed+v)+.007*Math.sin(16*a+2*seed-.73*v);
    const fold=ripple*(.49+.51*v);
    return [
      (.184+.031*v+fold+lift)*Math.sin(a),
      1.55-v*(.779+.012*Math.sin(4*a+seed)+.008*Math.cos(15*a)),
      (.077+.023*v+fold+lift)*Math.cos(a)-.016*v,
    ];
  }
  cloth(k,k.m.duvet,48,7,seam);
  for (const u of [0,1]) k.tube(k.m.silk,samples(8,t=>seam(u,t,.002)),.005,10);
  k.tube(k.m.linen,samples(48,t=>seam(t,.967,.002)),.003,55);
  for (const start of [.044,.862]) {
    cloth(k,k.m.silk,6,4,(u,v) => seam(start+.093*u,.245+.156*v+.031*Math.sin(pi*u),.007));
    k.tube(k.m.linen,samples(6,t=>seam(start+.093*t,.245+.031*Math.sin(pi*t),.008)),.004,7);
  }
}

// Folded across the right arm of the small two-seat sofa, just clear of
// the floor. Keep the free edge within the sofa's circulation allowance.
export function sofaThrow(k: Studio) {
  const path = new THREE.CatmullRomCurve3([
    [.323,.451],[.464,.466],[.673,.457],[.719,.491],[.737,.615],
    [.788,.672],[.866,.676],[.922,.639],[.939,.53],[.942,.228],
  ].map(([x,y]) => new THREE.Vector3(x,y,0)));
  const row = samples(32,t=>path.getPointAt(t));
  function fold(u:number,v:number,lift=0):Vec3 {
    const p=row[Math.round(u*32)];
    const phase=19*v+2*u;
    const wave=.008*Math.sin(phase)+.004*Math.cos(36*v-5*u)+lift;
    const hang=Math.max(0,Math.min(1,(u-.675)*7));
    return [p.x+hang*wave,p.y+wave*(1-.55*hang),.202+.377*(v-.5)+.017*Math.sin(u*8)];
  }
  cloth(k,k.m.olive,32,20,fold);
  for (const end of [0,1]) {
    k.strip(k.m.linen,32,(t,high) => fold(t, end*.95+(high?.033:.012),.002));
    k.strip(k.m.grey,32,(t,high) => fold(end?t:1-t, end, high?0:-.011));
  }
  for (const index of [28,30]) k.tube(k.m.linen,samples(20,v=>fold(index/32,v,.002)),.004,25);
  for (let i=0;i<18;i++) {
    const [x,y,z]=fold(1,(i+.5)/18);
    k.rod(k.m.olive,[x,y,z],[x+.003,y-.034-.009*Math.cos(i),z+.004*Math.sin(i)],.007,.008,false);
  }
}
