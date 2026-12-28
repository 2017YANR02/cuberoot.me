import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { corners, type block, type Plan, type Point } from './space-shanghai-block';
import { nanjingFinish, nanjingFrame, nanjingStation as at } from './space-bund-nanjing-finish';
import { magnoliaCastings } from './space-bund-nanjing-covers';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
type Unit = [x: number, z: number, w: number, d: number];

// The old OSM pedestrian line is only 5 m wide. The 2020 extension is a
// level, facade-to-facade walk. Follow the rebuilt octagons at either end
// of way/177998982 and share the diagonal and return with the Bund footway.
function boundary(): Plan {
  return [
    [-15.6, 0], at(...nanjingFrame.north), at(...nanjingFrame.south), at(-1317, 1403.19207),
    at(-1318.8118, 1403.6006), at(-1320.2, 1405.4), at(-1388.5247, 1420.8056),
    at(-1390.9753, 1418.9389), at(-1393.8336, 1419.5833), at(-1395.3665, 1422.2867),
    at(-1402.2756, 1423.742),
  ];
}

function cut(plan: Plan, axis: 0 | 1, value: number, sign: number) {
  const result: Plan = [];
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i], q = plan[(i + 1) % plan.length];
    const a = sign * (p[axis] - value), b = sign * (q[axis] - value);
    if (a >= 0) result.push(p);
    if (a * b < 0) {
      const t = a / (a - b);
      result.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return result;
}

export function nanjingPaving(kit: ReturnType<typeof block>, font: Font) {
  const { g, finish } = kit;
  const stone = (name: string, rgb: number, rough = .82) =>
    nanjingFinish(finish(name, rgb, .023, rough, .053), 'stone');
  const pale = stone('water washed Kamei', 0xc8bca6);
  const honey = stone('honey flecks', 0xc3b69e);
  const cream = stone('cream flags', 0xcbc1ad);
  const buff = stone('bush hammered flags', 0xbeb29f, .88);
  const honed = nanjingFinish(finish('honed cross courses',0xc1b39e,.023,.53,.065),'honed');
  const grey = stone('guide margins', 0x9c9b96, .66);
  const strips = stone('raised stone ribs', 0xc6bda9, .72);
  const joint = nanjingFinish(finish('raked joints', 0x786f62, .01, .96, .057),'joint');
  const slot = finish('slot drains', 0x332f29, .18, .82, .045);
  const inox = nanjingFinish(finish('hatch trim', 0x8e8c83, .53, .42, .081),'metal');
  const edge = boundary();
  const batches = new Map<Mat, {xyz:number[]; uv:number[]}>();
  // Blend only the last 3.6 m west of the hotel door into the existing
  // lower-resolution path. The hotel entrances and east seam stay at -.44.
  const point = (x: number, z: number, h = 0): Vec3 => [x, h + Math.min(0, x + 12) * .055, z];
  const tri = (m: Mat, a: Vec3, b: Vec3, c: Vec3, unit?: Unit) => {
    let batch = batches.get(m);
    if (!batch) batches.set(m, batch = {xyz:[],uv:[]});
    const n = (b[2]-a[2])*(c[0]-a[0]) - (b[0]-a[0])*(c[2]-a[2]);
    if (!n) return;
    for (const p of n>0 ? [a,b,c] : [a,c,b]) {
      batch.xyz.push(...p);
      if (unit) batch.uv.push((p[0]-unit[0])/unit[2],(p[2]-unit[1])/unit[3]);
      else batch.uv.push(.5,.5);
    }
  };
  const quad = (m: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3, unit?: Unit) => {
    tri(m, a, b, c, unit);
    tri(m, c, d, a, unit);
  };
  const interior = (x: number, z: number, w: number, d: number) => x+w<=65.98 && z+d<=21.48;
  function cell(x: number, z: number, w: number, d: number): Plan {
    if (interior(x,z,w,d)) return [[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
    const clipped = cut(cut(cut(cut(edge, 0, x, 1), 0, x+w, -1), 1, z, 1), 1, z+d, -1);
    return corners(clipped);
  }
  // A shared V joint avoids both an overlapping mortar plane and a box
  // underneath every flag. Cut perimeter flags against the survey in plan.
  function flag(x: number, z: number, w: number, d: number, m: Mat, raked = false) {
    const q = cell(x, z, w, d);
    if (q.length < 3) return;
    const unit: Unit | undefined = raked ? undefined : [x,z,w,d];
    const u = raked ? q.reduce((s,p) => s + p[0], 0) / q.length : 0;
    const v = raked ? q.reduce((s,p) => s + p[1], 0) / q.length : 0;
    // Pull diagonally cut vertices along the line to the centre. Scaling
    // x and z independently could push a corner over the footway seam.
    const regular = interior(x,z,w,d);
    const sx = .005/(regular ? w : Math.max(w,d)), sz = regular ? .005/d : sx;
    const top = q.map(([a,b]) => raked ? point(a+(u-a)*sx, b+(v-b)*sz) : point(a,b));
    if (regular) quad(m,top[0],top[1],top[2],top[3],unit);
    else for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(...p)), [])) {
      tri(m,top[a],top[b],top[c],unit);
    }
    if (!raked) return;
    const bottom = q.map(([a,b]) => point(a,b,-.003));
    for (let i=0; i<q.length; i++) {
      const j = (i+1)%q.length;
      quad(joint, bottom[i], bottom[j], top[j], top[i]);
    }
  }
  function hatch(x: number, z: number) {
    flag(x,z,1.2,.016,inox);
    flag(x,z+.584,1.2,.016,inox);
    for (let i=0; i<3; i++) flag(x+.592*i,z+.016,.016,.568,inox);
    for (let i=0; i<2; i++) {
      const u=x+.016+i*.592;
      flag(u,z+.016,.576,.568,i===0 ? buff : honey);
      for (const a of [u,u+.576]) for (const b of [z+.016,z+.584]) {
        const c = a===u ? 1 : -1, d = b<z+.3 ? 1 : -1;
        tri(inox,point(a,b,.0015),point(a+c*.069,b,.0015),point(a,b+d*.069,.0015));
        g.add(new THREE.CircleGeometry(.007,8).rotateX(-Math.PI/2),slot,point(a+c*.018,b+d*.018,.003));
      }
    }
  }
  function slotDrain(x: number, z: number, side: number) {
    const outer = side > 0 ? z : z + .6;
    const bands = [0, .009, .024, .036];
    const depths = [0, -.011, -.017, 0];
    for (let i=0; i<3; i++) {
      const channel = cell(x, Math.min(outer+side*bands[i],outer+side*bands[i+1]), .6, bands[i+1]-bands[i]);
      const pts = channel.map(([a,b]) => point(a, b, THREE.MathUtils.lerp(depths[i], depths[i+1],
        ((b-outer)*side-bands[i])/(bands[i+1]-bands[i]))));
      for (let j=2; j<pts.length; j++) tri(i===0 ? grey : slot,pts[0],pts[j-1],pts[j]);
    }
    flag(x,z+(side>0 ? .036 : 0),.6,side>0 ? .114 : .15,grey,true);
    flag(x,z+.15,.6,.30,pale,true);
    flag(x,z+.45,.6,side>0 ? .15 : .114,grey,true);
  }
  function guide(x: number, z: number, stop: boolean) {
    if (stop) {
      for (let i=0; i<8; i++) for (let j=0; j<5; j++) {
        const h = new THREE.CylinderGeometry(.011,.016,.005,6,1,true);
        const cap = new THREE.CircleGeometry(.011,6,-Math.PI/2).rotateX(-Math.PI/2);
        // No flag joints across the tops of individual warning studs.
        for (const geo of [h,cap]) {
          const uv = geo.getAttribute('uv');
          for (let k=0; k<uv.count; k++) uv.setXY(k,.5,.5);
        }
        g.add(h, strips, point(x+.055+i*.07, z+.181+j*.059, .002));
        g.add(cap, strips, point(x+.055+i*.07, z+.181+j*.059, .0045));
      }
      return;
    }
    for (const dz of [.205,.3,.395]) {
      const a = z + dz;
      const q = [point(x+.02,a-.022), point(x+.58,a-.022), point(x+.58,a+.022), point(x+.02,a+.022)];
      const r = [point(x+.028,a-.015,.004), point(x+.572,a-.015,.004),
        point(x+.572,a+.015,.004), point(x+.028,a+.015,.004)];
      quad(strips,r[0],r[1],r[2],r[3]);
      for (let i=0; i<4; i++) quad(i%2 ? joint : grey, q[i],q[(i+1)%4],r[(i+1)%4],r[i]);
    }
  }
  // Maintenance tender SHXM-01-20231226-1007 pp. 24–25. The 595, 445,
  // 295 and 145 mm Kamei granite units take a 5 mm joint. Course rhythm
  // and hatch stations are photo estimates, not a utility survey.
  const modules = [[.6,.6],[.45,.30,.45],[.3,.45,.45],[.6,.3,.3]];
  const covers = [[6,13],[41,25]];
  const access = [[-3,15],[9,21],[16,4],[22,26],[23,14],[35,35],[37,19],[46,10],[52,24]];
  const scatter = [pale,pale,cream,buff,cream,honey,honey,pale];
  for (let row=0; row<42; row++) {
    const z = row*.6;
    for (let col=-13; col<=61; col++) {
      let x = col*1.2;
      if (row===9 || row===30) {
        const end = row===9 ? 117 : 110;
        for (let j=0; j<2; j++, x+=.6) {
          slotDrain(x,z,row===9 ? 1 : -1);
          if (col*2+j<=end) guide(x,z,col*2+j===end);
        }
        continue;
      }
      if (covers.some(([i,j]) => col===i && (row===j || row===j+1))) continue;
      if (access.some(([i,j]) => col===i && row===j)) {
        hatch(x,z);
        continue;
      }
      const band = row===18 || row===21;
      const pattern = (col+13+row*3)%8;
      const widths = modules[band || pattern < 5 ? 0 : pattern-4];
      const colour = (u: number) => row%8===1 && pattern<=2 ? honed :
        scatter[Math.floor(93*Math.sin(u*2.841+z*7.63)+96)%8];
      for (const w of widths) {
        const tile = colour(x);
        if (band) {
          const depth = row===18 ? .45 : .15;
          flag(x,z,w,depth,row===18 ? tile : grey,true);
          flag(x,z+depth,w,.6-depth,row===18 ? grey : tile,true);
        } else flag(x,z,w,.6,tile);
        x += w;
      }
    }
  }
  magnoliaCastings(kit, font, covers.map(([i,j]): Point => [i*1.2+.6, j*.6+.6]), pale, joint);
  for (const [m, {xyz,uv}] of batches) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    g.add(geo,m);
  }
}
