import * as THREE from 'three';
import { between, front, length, panel, sides, type Lot, type Plan, type Point } from './space-shanghai-block';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import plan from './space-shanghai-map-plan.json';
import north from './space-shanghai-quays-plan.json';
import south from './space-shanghai-wharf-plan.json';
import type { Vec3 } from './space-state';

// Ateliers Jean Nouvel, MAP: the broken-ice joints in the granite continue
// outside the building, across the planted terraces towards the river.
// https://www.jeannouvel.com/en/projects/shanghai-pudong-art-museum/
// https://www.gooood.cn/museum-of-art-pudong-map-by-ateliers-jean-nouvel.htm
// Reuse the museumYards footprints, glassHalls fin spacing and both existing
// civic rails. Joint positions, planting, fittings and lighting are estimates.
const origin: Vec3 = [-680, -.65, 1464];

function finishes(m: MaterialFactory) {
  return {
    joint: m(0x8f8b81, .05, .79),
    granite: m(0xdad7ce, .07, .64),
    ash: m(0xaaa79c, .07, .73),
    quay: m(0x827f76, .06, .83),
    tide: m(0x575c50, .11, .49),
    bronze: m(0x8a7b67, .66, .35),
    steel: m(0x3c4548, .63, .37),
    shadow: m(0x272c2b, .32, .56),
    strip: m(0xffdfb1, .05, .39, .85),
    leaf: [m(0x2a4d30, .01, .86), m(0x527635, .01, .81), m(0x819b4b, .01, .75)],
    scarlet: m(0xc94732, .01, .74, .053),
    amber: m(0xf5b93b, .01, .73, .047),
  };
}
type Kit = ReturnType<typeof finishes>;

// Folded foliage and narrow stone joints share vertex buffers by finish.
class Detail {
  private batches = new Map<THREE.Material, number[]>();
  triangle(m: THREE.Material, a: Vec3, b: Vec3, c: Vec3) {
    const xyz = this.batches.get(m) ?? [];
    xyz.push(...a, ...b, ...c);
    this.batches.set(m, xyz);
  }
  seam(a: Point, b: Point, y: number, w: number, m: THREE.Material) {
    const l = length(a,b);
    if (l < w) return;
    const dx = (b[1]-a[1])*w/(2*l), dz = (a[0]-b[0])*w/(2*l);
    const p: Vec3 = [a[0]-dx,y,a[1]-dz], q: Vec3 = [b[0]+dx,y,b[1]+dz];
    this.triangle(m,p,[b[0]-dx,y,b[1]-dz],q);
    this.triangle(m,p,q,[a[0]+dx,y,a[1]+dz]);
  }
  finish(g: CityGeometry) {
    for (const [m,xyz] of this.batches) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(xyz.length/3*2),2));
      geo.computeVertexNormals();
      g.add(geo,m);
    }
  }
}

// Perpendicular bisectors clipped to the western forecourt form an irregular
// polygon network. Only the seams sit above the existing flamed paving.
function paving(d: Detail, kit: Kit, random: () => number) {
  const court: Plan = [[-72,-18],[-41,-33.5],[-41,39],[-66,39],[-71,25],[-73,7]];
  const seeds: Plan = [];
  for (let z=-34;z<43;z+=2.65) for (let x=-74;x<-38;x+=2.65) {
    seeds.push([x+1.9*(random()-.5),z+1.9*(random()-.5)]);
  }
  for (const a of seeds) {
    // Process each joint once. Every other nearby site clips the bisector
    // to the half-plane closer to a. The court is convex in plan.
    const nearby = seeds.filter(b => b!==a && length(a,b)<9);
    for (const b of nearby) {
      if (a[0]>b[0] || (a[0]===b[0] && a[1]>=b[1])) continue;
      const [x,z] = between(a,b,.5), dx = a[1]-b[1], dz = b[0]-a[0];
      let lo = -4, hi = 4;
      function clip(u: number, v: number, nx: number, nz: number) {
        const c = nx*(u-x)+nz*(v-z), t = nx*dx+nz*dz;
        if (t > 1e-9) hi = Math.min(hi,c/t);
        else if (t < -1e-9) lo = Math.max(lo,c/t);
        else if (c < 0) hi = -5;
      }
      for (const p of nearby) if (p!==b && lo<hi) {
        const [u,v] = between(a,p,.5);
        clip(u,v,p[0]-a[0],p[1]-a[1]);
      }
      for (let i=0; i<court.length && lo<hi; i++) {
        const [u,v] = court[i], [s,t] = court[(i+1)%court.length];
        clip(u,v,t-v,u-s);
      }
      if (hi>lo) d.seam([x+dx*lo,z+dz*lo],[x+dx*hi,z+dz*hi],.069,.016,kit.joint);
    }
  }
}

function beds(d: Detail, kit: Kit, random: () => number) {
  for (const [i,bed] of (plan.garden as Plan[]).entries()) {
    const green = i<3 || i>=13, red = i===3 || (i>=6 && i<=8);
    const centre = bed.reduce<Point>((p,[x,z])=>[p[0]+x/bed.length,p[1]+z/bed.length],[0,0]);
    // Sample the actual polygons. The two end beds have re-entrant corners.
    const xs = bed.map(p=>p[0]), zs = bed.map(p=>p[1]);
    const pitch = i>=13 ? 1.04 : .655;
    for (let u=Math.min(...xs);u<Math.max(...xs);u+=pitch) {
      for (let v=Math.min(...zs);v<Math.max(...zs);v+=pitch) {
        const x=u+random()*pitch, z=v+random()*pitch;
        let inside=false;
        for (let j=0;j<bed.length;j++) {
          const [ax,az] = bed[j], [bx,bz] = bed[(j+1)%bed.length];
          if ((az>z)!==(bz>z) && x < ax+(z-az)*(bx-ax)/(bz-az)) inside=!inside;
        }
        if (!inside) continue;
        const root: Vec3 = [x,.293,z], phase = random()*Math.PI*2;
        const scale = (.7+random()*.6)*(green ? 1.27 : 1);
        for (let k=0;k<3;k++) {
          const a = phase+k*2.1, c=Math.cos(a)*scale, s=Math.sin(a)*scale;
          const y=.35+scale*(.1+random()*.14);
          const tip: Vec3=[x+c*.26,y,z+s*.26];
          const left: Vec3=[x+c*.128-s*.078,y-.04,z+s*.128+c*.078];
          const right: Vec3=[x+c*.128+s*.078,y-.04,z+s*.128-c*.078];
          const m=kit.leaf[Math.floor(random()*3)];
          d.triangle(m,root,left,right);
          d.triangle(m,right,left,tip);
          d.triangle(m,root,right,tip);
          d.triangle(m,root,tip,left);
        }
        if (green) continue;
        // Match the two nested planting rings already present in museumYards.
        let radius=0;
        for (let j=0;j<bed.length;j++) {
          const [ax,az]=bed[j], [bx,bz]=bed[(j+1)%bed.length];
          const nx=bz-az, nz=ax-bx, h=nx*(ax-centre[0])+nz*(az-centre[1]);
          if (Math.abs(h)>1e-6) radius=Math.max(radius,(nx*(x-centre[0])+nz*(z-centre[1]))/h);
        }
        if (!red && radius>.583) continue;
        const gold=red ? radius<.749 && radius>.558 : radius<.269;
        const bloom: Vec3=[x,.419+.105*scale,z];
        for (let j=0;j<5;j++) {
          const a=phase+j*2*Math.PI/5;
          const petal = (b:number):Vec3=>[x+.113*scale*Math.cos(b),bloom[1]+.054,z+.113*scale*Math.sin(b)];
          d.triangle(gold ? kit.amber : kit.scarlet,bloom,petal(a+1.19),petal(a));
        }
        const stem: Vec3[]=[[x-.013,.31,z],[x+.013,.31,z],[x,.31,z+.017]];
        for (let j=0;j<3;j++) d.triangle(kit.leaf[0],stem[j],bloom,stem[(j+1)%3]);
      }
    }
    sides(bed,(a,b,_,span)=>{
      d.seam(a,b,.242,.028,kit.granite);
      const count = Math.ceil(span/1.48);
      for (let j=1;j<count;j++) {
        const p=between(a,b,j/count);
        d.seam(p,between(p,centre,.025),.244,.013,kit.joint);
      }
    });
  }
}

function gallery(g: CityGeometry, k: Kit) {
  const [a,b]=plan.outline as Plan, f=front(b,a);
  const width=length(a,b), pitch=.5189;
  // The existing fins terminate at +.131. Seat them on separate shoes so
  // the gaps between blades stay open. Keep the slot drain on the dry side.
  panel(g,f,[width,.029,.917],[0,.076,.097],k.ash);
  panel(g,f,[width,.018,.066],[0,.064,.663],k.shadow);
  panel(g,f,[width,.019,.012],[0,.066,.666],k.steel);
  for (let i=0;i<110;i++) {
    const u=(i-54.5)*pitch;
    panel(g,f,[.163,.046,.831],[u,.111,.096],k.bronze);
    if (i%2===1) {
      panel(g,f,[.239,.019,.126],[u-.5*pitch,.095,.317],k.steel);
      panel(g,f,[.198,.008,.061],[u-.5*pitch,.107,.317],k.strip);
    }
  }
  // Three flights with two intervening landings. Recess the lamp under
  // the front edge and keep its entire housing outside the glass guard.
  for (let n=0;n<3;n++) for (let i=1;i<14;i+=3) {
    const x=-45.7+5.688*n+.302*i, y=6.7*(14*n+i+1)/42;
    for (const side of [-1,1]) {
      g.box([.027,.085,.29],[x-.009,y-.083,-31.47+side*1.865],k.bronze);
      g.box([.01,.026,.233],[x-.025,y-.091,-31.47+side*1.865],k.strip);
    }
  }
}

// northQuays and fuduPark share a guard post on the bend. Recover post
// pitch over each complete guard, just as railing() does, including lengths
// beyond the museum. Never build a second rail or move the surface datum.
function guard(g: CityGeometry, k: Kit, anchor: number[], rail: (string|number|number[])[],
  start: number, end: number) {
  const [,height,pitch,points]=rail as [string,number,number,number[]];
  const path: Plan=[], chain=[0];
  for (let i=0;i<points.length;i+=3) {
    const p: Point=[points[i]+anchor[0]-origin[0],points[i+2]+anchor[1]-origin[2]];
    if (i) chain.push(chain[path.length-1]+length(path[path.length-1],p));
    path.push(p);
  }
  const total=chain[path.length-1], step=total/Math.ceil(total/pitch);
  for (let i=start;i<end;i++) {
    const a=path[i], b=path[i+1], f=front(b,a), span=length(a,b), h=points[3*i+1];
    const blocks=Math.round(span/1.21), w=span/blocks;
    // Two courses in the splash zone below the original lip. Expose a
    // strip of the old stone between courses, retain the actual high line.
    for (let j=0;j<blocks;j++) {
      const u=(j+.5)*w-span/2;
      panel(g,f,[w-.018,.425,.106],[u,.835,.048],j%3===1?k.quay:k.ash);
      panel(g,f,[w-.018,.463,.094],[u,.237,.044],k.tide);
      panel(g,f,[w-.012,.046,.314],[u,1.193,0],k.ash);
    }
    for (let j=Math.ceil(chain[i]/step);j*step<chain[i+1]-1e-6;j++) {
      const u=j*step-chain[i]-span/2;
      panel(g,f,[.178,.022,.179],[u,h+.022,0],k.steel);
      for (const sign of [-1,1]) panel(g,f,[.025,.019,.025],[u+sign*.062,h+.04,-.057],k.bronze);
      panel(g,f,[.081,.069,.08],[u,h+height-.098,0],k.bronze);
      if (j*step+step>chain[i+1]) continue;
      panel(g,f,[step-.115,.032,.052],[u+step/2,h+height-.08,0],k.steel);
      panel(g,f,[step-.156,.014,.031],[u+step/2,h+height-.095,-.016],k.strip);
    }
  }
}

function promenade(d: Detail,k: Kit) {
  const left: Plan=[[-109.31,-22.39],[-113.2,8.99],[-112.5,60.42]];
  const right: Plan=[[-112.69,-22.81],[-116.6,8.81],[-115.9,60.78]];
  for (let i=1;i<left.length;i++) {
    const steps=Math.round(length(left[i-1],left[i])/1.36);
    for (let row=0;row<4;row++) {
      const a=between(left[i-1],right[i-1],row/4), b=between(left[i],right[i],row/4);
      const c=between(left[i-1],right[i-1],(row+1)/4), e=between(left[i],right[i],(row+1)/4);
      d.seam(a,b,1.207,row===0?.045:.014,k.joint);
      for (let j=0;j<steps;j++) {
        const t=(j+(row%2)*.5)/steps;
        d.seam(between(a,b,t),between(c,e,t),1.207,.013,k.joint);
      }
    }
    d.seam(right[i-1],right[i],1.207,.043,k.joint);
  }
}

export function mapQuayside(_lots: Lot, material: MaterialFactory): THREE.Group {
  const g=new CityGeometry(), d=new Detail(), k=finishes(material);
  let state=20210708;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  paving(d,k,random);
  beds(d,k,random);
  gallery(g,k);
  guard(g,k,north.anchor,north.rails[96],9,11);
  guard(g,k,south.anchor,south.rails[17],0,1);
  promenade(d,k);
  d.finish(g);
  const group=g.finish();
  group.name='MAP riverside garden and promenade';
  for (const mesh of group.children as THREE.Mesh[]) {
    mesh.geometry.translate(...origin);
    mesh.geometry.computeBoundingSphere();
  }
  return group;
}
