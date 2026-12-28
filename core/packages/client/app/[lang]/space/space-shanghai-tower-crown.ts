import * as THREE from 'three';
import { localFace, panel, ribbon } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import crown from './space-shanghai-tower-crown.json';
import type { TowerKit } from './space-shanghai-tower-kit';
import { inset, section, sectionPoint, up } from './space-shanghai-tower-layout';

function lift([x,y,z]: Vec3, dy: number): Vec3 { return [x,y+dy,z]; }

function edgeHeight(i: number) {
  const s = i<=0 || i>140 ? 0 : i>=136 ? 1 : (i-1+1/3)/135;
  return 603.5+28.5*s+5.47*Math.sin(Math.PI*s)-.86*Math.sin(2*Math.PI*s);
}

// The seam has two different top endpoints on the same spiral. Trim
// the uppermost sheet in each bay instead of bending all horizontal rows.
function crownWall(k: TowerKit) {
  const { levels, openings }=crown;
  for (let j=1; j<levels.length; j++) {
    const low=levels[j-1]+(j===1 ? .112 : 0), high=levels[j];
    const lower=section(low), upper=section(high);
    for (let i=0; i<144; i++) {
      const isLowReturn=i>=140;
      const end=(n: number)=>isLowReturn ? 603.5 : edgeHeight(n);
      const cut=Math.min(end(i),high), next=Math.min(end(i+1),high);
      if (cut<=low && next<=low) continue;
      const point=(n: number,y: number) => up(y===high ? upper[n%144] : sectionPoint(n,y),y);
      const a=up(lower[i],low), b=point(i,Math.max(cut,low));
      const c=point(i+1,Math.max(next,low)), d=up(lower[(i+1)%144],low);
      const window=openings.find(q=>i+1>=q.inclusive[0] && i+1<q.inclusive[1]);
      if (window && low>=565.3 && high<=578.5) continue;
      const slot=window && window.holes.some(q=>q[0]===i+1) &&
        ((low>=582.9 && high<=591.7) || (low>=596.1 && high<=604.9) || (low>=609.3 && high<=618.1));
      // The 121F stair leads up to a single glazed dining bay just before
      // the western turbine bank. Both jambs and both rails remain in place.
      const skybox=low===565.3 && high===569.7 && i>=96 && i<99;
      const v=117+j+.001, t=117+j+.999;
      if (cut>low) {
        if (!slot && !skybox) k.skin.triangle(a,b,c,i,v,i,t,i+1,t);
        if (!skybox || i===96) k.alloy.strut(a,b,.066,4,.208);
      }
      if (next>low && !slot && !skybox) k.skin.triangle(a,c,d,i,v,i+1,t,i+1,v);
      if (low<Math.min(end(i),end(i+1))) k.alloy.strut(a,d,.086,4,.15);
      if (slot) {
        for (let l=1; l<12; l++) {
          const y=low+(high-low)*l/12;
          if (y<Math.min(end(i),end(i+1))) k.blades.strut(point(i,y),point(i+1,y),.076,4,.081);
        }
      }
      if (i===140 || i===0 || i===136) k.accent.strut(a,b,.227,6);
      if (i===139 && high>603.5) k.accent.strut(d,c,.227,6);
      if (i>=136 && Math.abs(high-end(i))<.001) k.accent.strut(b,c,.32,6);
    }
  }
}

function supportSteel(k: TowerKit) {
  const { posts, vertical, horizontal }=crown;
  for (const [i,p] of posts.entries()) {
    const outer=p.outer as Vec3[], inner=p.inner as Vec3[], ties=p.tie as Vec3[];
    k.steel.chain(outer,.24,6);
    k.steel.chain(inner,.24,6);
    k.steel.chain(p.shoulder as Vec3[],.356,6);
    for (let j=0; j<outer.length; j++) {
      k.steel.strut(inner[j],ties[j],.145,6);
      if (!j || inner[j][1]<561.24) continue;
      k.stays.strut(j%2 ? inner[j-1] : outer[j-1], j%2 ? outer[j] : inner[j],.122);
    }
    const next=posts[i+1];
    if (!next) continue;
    // Stacked light screens sit behind the sloping crown, leaving
    // the three banks of wind turbines open to the air.
    for (let j=1; j<inner.length; j++) {
      if (inner[j-1][1]<578.5 || j>=next.inner.length) continue;
      const a=new THREE.Vector3(...inner[j-1]);
      const b=new THREE.Vector3(...inner[j]);
      const c=new THREE.Vector3(...next.inner[j-1]);
      const d=new THREE.Vector3(...next.inner[j]);
      const n=Math.max(1,Math.round((b.y-a.y)/.499));
      for (let m=0;m<n;m++) {
        const t=m/n;
        const p=a.clone().lerp(b,t).toArray(), q=c.clone().lerp(d,t).toArray();
        k.blades.strut(p,q,.087,4,.257);
      }
    }
    const crossed=vertical.some(([n])=>n===i+1);
    const braced=horizontal.some(([n])=>n===i+1);
    for (let j=0; j<outer.length; j++) {
      const h=Math.min(j,next.inner.length-1);
      const nextInner=next.inner[h] as Vec3, nextOuter=next.outer[h] as Vec3;
      k.steel.strut(outer[j],nextOuter,.235,6);
      k.steel.strut(inner[j],nextInner,.235,6);
      if (braced && outer[j][1]>561.25) {
        k.stays.strut(outer[j],nextInner,.122);
        k.stays.strut(inner[j],nextOuter,.122);
      }
      if (crossed && j && outer[j][1]>561.25) {
        k.stays.strut(inner[j-1],nextInner,.122);
        k.stays.strut(next.inner[h-1] as Vec3,inner[j],.122);
      }
    }
  }
  for (const tier of crown.ties) {
    const rings=[tier.inner,tier.middle,tier.outer] as Vec3[][];
    for (const ring of rings) k.truss.chain(ring,.27,6,true);
    for (let i=0; i<24; i++) {
      for (let r=0; r<2; r++) {
        const n=(i+1)%24;
        k.steel.strut(rings[r][i],rings[r+1][i],.24,6);
        k.truss.strut(rings[r][i%2?i:n],rings[r+1][i%2?n:i],.187,6);
      }
    }
  }
  const line=crown.levels.map(y=>up(inset(section(y),.459)[140],y));
  k.truss.chain(line,.35,6);
}

// One 2.53 m horizontal rotor. Three split drums are clocked at sixty
// degrees. The visible shaft is independent of the six curved scoops.
function rotor(k: TowerKit, left: Vec3, right: Vec3) {
  const dx=right[0]-left[0], dz=right[2]-left[2];
  const face=localFace(left[0],left[2],Math.atan2(dz,dx));
  const y=left[1], span=Math.hypot(dx,dz)/3;
  k.truss.strut(left,right,.064,6);
  for (let m=0; m<3; m++) {
    for (let side=0; side<2; side++) {
      const angle=Math.PI*(m/3+side), u=m*span+.017, v=(m+1)*span-.017;
      const point=(s: number,i: number)=>face(s,y+.114*(Math.sin(angle)+Math.sin(angle+i*Math.PI/4)),.114*(Math.cos(angle)+Math.cos(angle+i*Math.PI/4)));
      for (let i=0; i<4; i++) {
        k.stays.quad(point(u,i),point(v,i),point(v,i+1),point(u,i+1));
      }
    }
  }
}

function windBanks(k: TowerKit) {
  for (const bank of crown.openings) {
    const a=bank.inclusive[0]-1, b=bank.inclusive[1]-1;
    const cut=(y:number,d:number)=>inset(section(y),d).slice(a,b+1).map(p=>up(p,y));
    for (const y of [565.3,569.7,574.1,578.5]) {
      const edge=cut(y,.15), back=cut(y,1.8);
      ribbon(k.g,edge,back,k.deck);
      k.steel.chain(edge,.16,4,false,.257);
      if (y<578.5) {
        for (const rise of [.59,1.13]) k.alloy.chain(edge.map(p=>lift(p,rise)),.054);
        for (const [i,p] of edge.entries()) if (!(i%2)) k.stays.strut(p,lift(p,1.13),.053);
      }
    }
    // Safety mesh is set behind the accessible edge of the maintenance deck.
    for (let j=0; j<39; j++) k.blades.chain(cut(565.33+.34*j,1.96),.017);
    const low=cut(565.3,1.96), high=cut(578.5,1.96);
    for (let i=1; i<low.length; i++) {
      const along=(q: Vec3[],t: number)=>new THREE.Vector3(...q[i-1]).lerp(new THREE.Vector3(...q[i]),t).toArray();
      for (let n=0; n<3; n++) k.blades.strut(along(low,n/3),along(high,n/3),.017);
    }
    for (const frame of bank.posts as Vec3[][][]) {
      for (const i of [0,1]) k.steel.chain(frame.map(q=>q[i]),.134);
      for (const q of frame) k.steel.strut(q[0],q[1],.165);
    }
    for (const [left,right] of bank.axes as Vec3[][]) rotor(k,left,right);
  }
}

function maintenance(k: TowerKit) {
  const { g, steel, stays, alloy }=k;
  const tracks=crown.tracks as Vec3[][], girders=crown.girders as Vec3[][];
  const rim=crown.rim as Vec3[], walk=crown.walk as Vec3[];
  const apron=rim.map(p=>lift(p,-.70));
  k.accent.chain(rim,.376,4,false,.39);
  ribbon(g,apron,walk,k.truss.material);
  ribbon(g,rim,apron,k.alloy.material);
  ribbon(g,walk,walk.map(p=>lift(p,-.21)),k.steel.material);
  for (const q of girders) steel.chain(q,.286,4,false,.407);
  for (const raw of tracks) {
    const path=raw.map(p=>lift(p,.341));
    stays.chain(path,.13,4,false,.14);
    k.blades.chain(path.map(p=>lift(p,-.098)),.47,4,false,.099);
    for (let i=1; i<path.length; i++) {
      const a=new THREE.Vector3(...path[i-1]), b=new THREE.Vector3(...path[i]);
      for (const t of [0,.5]) {
        const q=a.clone().lerp(b,t).toArray();
        steel.strut(lift(q,-.29),lift(q,-.093),.274);
      }
    }
  }
  for (let i=0; i<walk.length; i++) {
    steel.strut(girders[0][i],girders[1][i],.173,4,.291);
    alloy.strut(walk[i],lift(walk[i],.824),.046,6);
    if (i) for (const y of [.417,.824]) alloy.strut(lift(walk[i-1],y),lift(walk[i],y),.048,6);
  }
  // Mast, slewing platform and nested jib stowed beside the low lip.
  const f=localFace(6.769,-24.115,Math.atan2(6.725,8.451));
  panel(g,f,[3,1.1,1.73],[0,604.23,0],k.alloy.material);
  for (const u of [-.99,.99]) {
    panel(g,f,[.43,.26,2.05],[u,603.54,0],k.truss.material);
    for (const d of [-.86,.86]) steel.strut(f(u-.31,603.53,d),f(u+.31,603.62,d),.32);
  }
  g.add(new THREE.CylinderGeometry(.47,.54,1.21,24),k.blades.material,f(0,605.18));
  for (let i=0; i<3; i++) panel(g,f,[4.32,.57-.097*i,.51-.071*i],[1.586+3.54*i,605.97,0],k.alloy.material);
  panel(g,f,[1.24,.99,1.33],[-1.18,605.82,0],k.truss.material);
  for (const d of [-1,1]) {
    stays.strut(f(10.8,605.87,.13*d),f(10.8,604.37,.65*d),.031);
    stays.strut(f(10.8,604.37,.65*d),f(10.8,603.22,.65*d),.043);
  }
  panel(g,f,[.91,.193,2.01],[10.8,603.23,0],k.steel.material);
  for (const u of [10.4,11.2]) for (const y of [603.78,604.31]) alloy.strut(f(u,y,-.95),f(u,y,.95),.048);
}

export function towerCrown(k: TowerKit) {
  crownWall(k);
  supportSteel(k);
  windBanks(k);
  maintenance(k);
}
