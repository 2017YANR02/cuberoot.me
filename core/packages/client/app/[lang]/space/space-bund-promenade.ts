import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import {
  bundBank, bundBays, bundCanopyZone, bundChainage, bundCrossBands, bundDeckY, bundEastX,
  bundEndZ, bundLandingZ, bundOpenings, bundParkEdge, bundRailX, bundWestX,
} from './space-bund-promenade-grade';
import { promenadeMaterials, type PromenadeMaterials } from './space-bund-promenade-materials';
import { PromenadeMesh, promenadeOrigin } from './space-bund-promenade-mesh';
import { lowerWalk } from './space-bund-promenade-plaza';
import { garagePortals } from './space-bund-promenade-garage';
import { riverRail } from './space-bund-promenade-rail';

const ordered = (stops: number[]) => [...new Set(stops)].sort((a,b) => a-b);
const waterStops = bundBank.map(p=>p[1]);
const landStops = ordered([...waterStops,...bundParkEdge.map(p=>p[1]),...bundOpenings.flat(),1085,1295.6,2000,bundLandingZ]);
const riverStops = ordered([...waterStops,...bundBays.map(p=>p[1]),1085]);
const inOpening = (z:number) => bundOpenings.some(([a,b])=>z>=a && z<=b);

function upperWalk(g:PromenadeMesh,m:PromenadeMaterials) {
  const bands=bundCrossBands;
  const grid=ordered([...landStops,...riverStops,...bands.flat(),...bundCanopyZone]).filter(z=>z>=1085);
  for (let i=1; i<grid.length; ++i) {
    const a=grid[i-1], b=grid[i], mid=(a+b)/2;
    const dark=bands.some(([p,q])=>mid>p && mid<q);
    const timber=mid>1333.6 && mid<2000 && !inOpening(mid) && !dark
      && (mid<bundCanopyZone[0] || mid>bundCanopyZone[1]);
    const mat=dark ? m.band : m.deck;
    const station=(z:number) => {
      const e=bundEastX(z), w=bundWestX(z), y=bundDeckY(z);
      const p=(x:number):Vec3=>[x,y,z];
      return [p(bundRailX(z)-.55),p(e-1.26),p(e-1.393),p(w+4.10),p(w+.80),p(w)];
    };
    const start=station(a), end=station(b);
    const slab=(l:number,r:number,material:Material) => {
      const st=([x,,z]:Vec3):Point=>[bundChainage(z),material===m.wood ? x-bundWestX(z)-.80 : bundEastX(z)-x];
      g.quad(material,start[l],start[r],end[r],end[l],[st(start[l]),st(start[r]),st(end[r]),st(end[l])]);
    };
    slab(0,1,mat);
    if(timber) {
      slab(2,3,mat);
      slab(3,4,m.wood);
      slab(4,5,mat);
    } else slab(2,5,mat);
  }

  // The grated channel stays on the straight run behind the scallops.
  // Both opposing edges fall 14 mm into the recessed grate. The discharge
  // slots are filtered in the material, not thousands of individual boxes.
  const drains=ordered([...waterStops,1085,1170.7]).filter(z=>z>=1085);
  for (let i=1; i<drains.length; ++i) {
    const a=drains[i-1], b=drains[i];
    const trough=(z:number) => {
      const e=bundEastX(z), y=bundDeckY(z);
      const p=(d:number,h:number):Vec3=>[e-d,y+h,z];
      return [p(1.26,0),p(1.286,-.014),p(1.367,-.014),p(1.393,0)];
    };
    const u=trough(a),v=trough(b);
    const s=bundChainage(a),t=bundChainage(b);
    for(let k=0; k<3; ++k) g.quad(k===1?m.drain:m.dark,u[k],u[k+1],v[k+1],v[k],[[s,0],[s,1],[t,1],[t,0]]);
  }
}

function floodwall(g:PromenadeMesh,m:PromenadeMaterials) {
  const profile=(z:number) => {
    const x=bundRailX(z), y=bundDeckY(z);
    const p=(dx:number,dy:number):Vec3=>[x+dx,y+dy,z];
    return [[x-.16,-1.61,z] as Vec3,p(-.16,-.68),p(.02,-.55),p(.02,-.50),
      p(-.023,-.493),p(-.023,-.437),p(.05,-.431),p(.05,.144),
      p(.024,.195),p(-.517,.195),p(-.55,.17),p(-.55,0)];
  };
  const faces=[m.plate,m.dark,m.stone,m.joint,m.wash,m.dark,m.rim,m.trim,m.toe,m.rim,m.rim];
  for (let i=1; i<riverStops.length; ++i) {
    const a=riverStops[i-1], b=riverStops[i];
    const u=profile(a),v=profile(b);
    const s=bundChainage(a),t=bundChainage(b);
    for (let k=0; k<faces.length; ++k) {
      const h=(p:Vec3)=>k===8 ? p[0]-bundRailX(p[2]) : p[1]-bundDeckY(p[2])+.68;
      g.quad(faces[k],u[k],u[k+1],v[k+1],v[k],[[s,h(u[k])],[s,h(u[k+1])],[t,h(v[k+1])],[t,h(v[k])]]);
    }
  }
  // The next quay is a low masonry edge. Return the visible head of the
  // floodwall and the end of the sloping slab to the existing terrain.
  const end=profile(bundEndZ),y=bundDeckY(bundEndZ);
  const floor=(v:Vec3):Vec3=>[v[0],-1.08,bundEndZ];
  const west:Vec3=[bundWestX(bundEndZ),y,bundEndZ];
  g.quad(m.wall,west,floor(west),floor(end[11]),end[11]);
  for(const z of [riverStops[0],bundEndZ]) {
    const u=profile(z), p:Vec3=[u[11][0],-1.61,z];
    const cap=(a:Vec3,b:Vec3,c:Vec3,d:Vec3) => z===bundEndZ ?
      g.quad(m.stone,a,b,c,d) : g.quad(m.stone,d,c,b,a);
    // The narrow LED channel is recessed in the outer lip.
    const heel:Vec3=[p[0],u[1][1],z], inside:Vec3=[p[0],u[6][1],z];
    cap(p,u[0],u[1],heel);
    cap(heel,u[1],u[4],inside);
    cap(u[1],u[2],u[3],u[4]);
    cap(inside,u[4],u[5],u[6]);
    cap(inside,u[6],u[7],u[10]);
    cap(u[10],u[7],u[8],u[9]);
  }
}

// The garden abuts the inside of the stone parapet. Keep the western face
// exactly on bundWestX, including at the planted walls and stair landings.
function landwardWall(g:PromenadeMesh,m:PromenadeMaterials,garageSlots:Point[]) {
  const ledge=(z:number,solid:boolean) => {
    const w=bundWestX(z), y=bundDeckY(z), h=solid?.86:.153;
    const p=(v:number,r:number):Vec3=>[w+v,y+r,z];
    return [p(.18,0),p(.18,h-.062),p(.18,h),p(0,h),p(0,h-.062),p(0,0)];
  };
  const cover=(z:number,solid:boolean,end:boolean,adjacent:number) => {
    if (adjacent && !solid) return;
    const p=ledge(z,solid), q=adjacent?ledge(z,false):p;
    const a=q[adjacent?2:0], b=q[adjacent?3:5];
    if(end)g.quad(m.stone,a,p[2],p[3],b);
    else g.quad(m.stone,b,p[3],p[2],a);
  };
  const cuts=ordered([...landStops,...garageSlots.flat()]).filter(z=>z>=1085);
  const wallType=(z:number)=>z<=1085 || z>=bundLandingZ || inOpening(z) ? 0
    : z<1191.9 || z>2000 || (z>1295.6 && z<1327.4) ? 1 : 2;
  const guards:number[][]=[];
  for (let i=1; i<cuts.length; ++i) {
    const a=cuts[i-1],b=cuts[i],mid=(a+b)/2;
    const edge=(z:number,h:number):Vec3=>[bundWestX(z),h,z];
    // The tunnel entrance and adjoining tourist office supply this facade.
    if ((mid<1295.6 || mid>1327.1) && !garageSlots.some(([l,r])=>mid>l && mid<r)) {
      g.quad(m.wall,edge(a,bundDeckY(a)),edge(a,-1.08),edge(b,-1.08),edge(b,bundDeckY(b)));
    }
    const type=wallType(mid);
    if (!type) continue;
    const solid=type===2;
    const u=ledge(a,solid),v=ledge(b,solid);
    const s=bundChainage(a),t=bundChainage(b);
    for (let k=0; k<5; ++k) {
      const h=(p:Vec3)=>k===2 ? p[0]-bundWestX(p[2]) : p[1]-bundDeckY(p[2]);
      g.quad(k===0||k===4?m.stone:m.rim,u[k],u[k+1],v[k+1],v[k],
        [[s,h(u[k])],[s,h(u[k+1])],[t,h(v[k+1])],[t,h(v[k])]]);
    }
    const prev=wallType(a-.04),next=wallType(b+.04);
    if (prev!==type) cover(a,solid,false,prev);
    if (next!==type) cover(b,solid,true,next);
    if (solid) continue;
    const run=guards[guards.length-1];
    if (run && run[run.length-1]===a) run.push(b);
    else guards.push([a,b]);
  }

  // Continuous returns through the grade changes. A terminal post stands
  // just inside each opening, clear of the newel on the connecting stair.
  const at=(z:number,h:number):Vec3=>[bundWestX(z)+.09,bundDeckY(z)+h,z];
  for (const run of guards) {
    const heights=run[0]===1295.6 ? [.275,.409,.543,.677,.811,.945,1.073] : [.324,.505,.686,.867,1.073];
    for (const h of heights)
      g.tube(h>1?m.rail:m.strut,run.map(z=>at(z,h)),h>1?.048:.017,h>1?8:4,true,true);
    for(let i=1; i<run.length; ++i) {
      const a=run[i-1],b=run[i];
      const dx=bundWestX(b)-bundWestX(a),length=Math.hypot(b-a,dx);
      const count=Math.ceil(length/1.86);
      const stations=Array.from({length:count},(_,j)=>a+(j+.5)*(b-a)/count);
      if(i===1) stations.unshift(a+.064);
      if(i===run.length-1) stations.push(b-.064);
      for(const z of stations) {
        const [x,y]=at(z,0);
        const corners=[[-.035,-.032],[.035,-.032],[.035,.032],[-.035,.032]];
        const leg=(k:number,h:number):Vec3=>{
          const [w,t]=corners[k];
          return [x+w+t*dx/length,y+h,z+t*(b-a)/length];
        };
        for(let k=0;k<4;++k) {
          const j=(k+1)%4;
          g.quad(m.strut,leg(k,.146),leg(k,1.094),leg(j,1.094),leg(j,.146));
        }
      }
    }
  }
}

export function bundPromenade(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[]) {
  const site=block('Bund promenade',promenadeOrigin,lots,material);
  site.g.group.position.y=0;
  const mesh=new PromenadeMesh();
  const palette=promenadeMaterials(site.finish);
  upperWalk(mesh,palette);
  floodwall(mesh,palette);
  riverRail(mesh,palette);
  const garages=lowerWalk(mesh,palette,roads);
  landwardWall(mesh,palette,garages.map(v=>v.slot));
  garagePortals(site.g,mesh,palette,font,garages);
  mesh.flush(site.g);
  return site.group();
}
