import { westBundQuays, yaohuaWharf } from './space-vessel-quays';
import type { BufferGeometry } from 'three';
import { SHANGHAI_BRIDGES } from './space-shanghai-bridges';
import { bankLots, bankStrips } from './space-shanghai-east-bank-ground';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { xupuBridgeCollisions } from './space-shanghai-xupu-detail';
import { vesselSpecs, type VesselKind } from './vessels/specs';

export type { VesselKind } from './vessels/specs';
type Point = [number, number];
export type VesselPose = { x:number; z:number; yaw:number };
type Controls = { throttle:number; steer:number; brake:boolean };
type Edge = { a:Point; b:Point; solid:boolean };
const clamp = (x:number, lo:number, hi:number) => Math.max(lo,Math.min(hi,x));
const toward = (x:number, target:number, dx:number) => x+clamp(target-x,-dx,dx);
const mainRiver = new Set(['relation/16334990','way/71118583','way/71118319','way/64378279']);

function polygonArea(points:Point[]) {
  if (points.length<3) return 0;
  let area=0, a=points[points.length-1];
  for (const b of points) { area+=a[0]*b[1]-a[1]*b[0]; a=b; }
  return Math.abs(area)/2;
}

function polygonExtent(points:Point[]) {
  let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity;
  for (const [x,z] of points) {
    left=Math.min(left,x); right=Math.max(right,x);
    near=Math.min(near,z); far=Math.max(far,z);
  }
  return {width:right-left,length:far-near,area:polygonArea(points)};
}

// The inner map ends at two tile edges. In the complete scene the original,
// unrefined water mesh also carries the Yangpu and Xupu reaches. Keep only a
// reference until the first launch, independent of camera LOD and wave motion.
const meshes = new WeakMap<ShanghaiTerrain,BufferGeometry>();
const charts = new WeakMap<ShanghaiTerrain,RiverChart>();
// The survey line is used only for an explicit return to the channel.
// Normal sailing, including approaches to the bank, remains unconstrained.
const routes = new WeakMap<ShanghaiTerrain,readonly Point[]>();
export function registerVesselRoute(terrain:ShanghaiTerrain, route:readonly Point[]) {
  routes.set(terrain,route);
}

function projectEdge(x:number,z:number,a:Point,b:Point) {
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const u=dx/length,v=dz/length,t=clamp((x-a[0])*u+(z-a[1])*v,0,length);
  const px=a[0]+t*u,pz=a[1]+t*v;
  return {u,v,px,pz,distance:Math.hypot(px-x,pz-z)};
}

const alongEdge = (yaw:number,u:number,v:number) =>
  Math.sin(yaw)*u+Math.cos(yaw)*v<0 ? Math.atan2(-u,-v) : Math.atan2(u,v);

export function registerVesselWater(terrain:ShanghaiTerrain, geometry:BufferGeometry) {
  meshes.set(terrain,geometry);
  charts.delete(terrain);
}

// A scene can receive its outer mesh after the player has already boarded.
// Both the player and passing traffic should start using it on the next frame.
export function vesselWater(terrain:ShanghaiTerrain) {
  let chart=charts.get(terrain);
  if (!chart) charts.set(terrain,chart=new RiverChart(terrain));
  return chart;
}

// Shared OSM mouth edges in skyline-261218 (metres in the scene XZ frame).
// Do not flood into side canals under low bridges, or onto the other side of
// Fuxing Island. These are boundaries only. There is no longitudinal path.
const mouths:Point[][] = [
  [[-4127.1,13311.5],[-4015.2,13366.3]],
  [[2695.3,-9854.1],[2703,-9850.3],[2710.8,-9848.2]],
  [[5147.1,-5828.8],[5148.3,-5813.4],[5145.7,-5799.7],[5145.4,-5796.8],[5144.3,-5786.1],[5143.1,-5769.6]],
  [[3122.9,-224.5],[3111.8,-213.9],[3101.6,-204.1]],
  [[3945,67.4],[3962.6,58.8],[3979.9,50.3]],
  [[6149.7,-2074.9],[6166,-2097.1],[6174.3,-2112.4]],
  [[5137.1,-5524.7],[5175.2,-5524.7],[5213.9,-5524.7]],
  [[5478.1,-2146.1],[5440.5,-2146],[5402.4,-2145.8]],
  [[6542.8,-3099.9],[6562.2,-3139.7]],
  [[6524.1,-3049],[6545.7,-3090.1]],
  [[6647.7,-3965.2],[6644.4,-4006.1],[6644.4,-4042]],
];

function shoreline(terrain:ShanghaiTerrain) {
  const points:Point[]=[], ids=new Map<number,number>(), shore=new Map<number,Point>();
  // Both map sources have decimetre precision. Weld the indexed GLB, flat
  // triangles and map seams at that precision before cancelling shared edges.
  function vertex(x:number,z:number) {
    const u=Math.round(x*10), v=Math.round(z*10), key=u*1e6+v;
    let id=ids.get(key);
    if (id===undefined) { id=points.length; ids.set(key,id); points.push([u/10,v/10]); }
    return id;
  }
  const directed=(a:number,b:number)=>a*1e6+b;
  const pair=(a:number,b:number)=>directed(Math.min(a,b),Math.max(a,b));
  function toggle(a:number,b:number) {
    const key=pair(a,b);
    if (a!==b && !shore.delete(key)) shore.set(key,[a,b]);
  }
  // The OSM ids are stable in the shipped map, but local streaming snapshots
  // may rewrite relation ids. If none of the named Huangpu pieces survived,
  // keep the largest broad water polygons and ignore ponds and narrow canals.
  let water=terrain.polygons.filter(p=>p.kind==='water' && mainRiver.has(p.id));
  if (!water.length) {
    water=terrain.polygons.filter(p=>p.kind==='water')
      .map(p=>({p,extent:polygonExtent(p.points)}))
      .filter(({extent})=>extent.width>180 || extent.length>180)
      .sort((a,b)=>b.extent.area-a.extent.area)
      .slice(0,6)
      .map(({p})=>p);
  }
  for (const p of water) {
    for (const ring of [p.points,...p.holes??[]]) {
      let prev=vertex(...ring[ring.length-1]);
      for (const point of ring) {
        const next=vertex(...point);
        toggle(prev,next);
        prev=next;
      }
    }
  }
  const waterMesh=meshes.get(terrain);
  if (waterMesh) {
    const closed=new Set<number>();
    for (const row of mouths) for (let i=1;i<row.length;i++)
      closed.add(pair(vertex(...row[i-1]),vertex(...row[i])));
    const frontier=[...shore.values()].filter(([a,b])=>
      (points[a][0]===2464.8 && points[b][0]===2464.8) ||
      (points[a][1]===12623.6 && points[b][1]===12623.6));
    // Across each directed edge there is at most one exterior face. Traverse
    // from the two map seams, leaving unrelated creeks and ponds unloaded.
    const opposite=new Map<number,number>();
    const p=waterMesh.getAttribute('position'), index=waterMesh.index;
    for (let i=0;i<(index?.count??p.count);i+=3) {
      const j=index?index.getX(i):i, k=index?index.getX(i+1):i+1, l=index?index.getX(i+2):i+2;
      const x=(p.getX(j)+p.getX(k)+p.getX(l))/3, z=-(p.getY(j)+p.getY(k)+p.getY(l))/3;
      // Bounds of the two clipped OSM pieces only, beyond the central tile.
      const yangpu=(x>2464.8 || z< -734.7) && x>1381 && x<6648 && z<664;
      const xupu=z>12623.6 && x> -4500 && x< -2419;
      if (!yangpu && !xupu) continue;
      const a=vertex(p.getX(j),-p.getY(j)), b=vertex(p.getX(k),-p.getY(k)), c=vertex(p.getX(l),-p.getY(l));
      if (a===b || b===c || c===a) continue;
      opposite.set(directed(a,b),c);
      opposite.set(directed(b,c),a);
      opposite.set(directed(c,a),b);
    }
    for (const [a,b] of frontier.slice()) frontier.push([b,a]);
    while (frontier.length) {
      const [a,b]=frontier.pop()!, c=opposite.get(directed(a,b));
      if (c===undefined || closed.has(pair(a,b))) continue;
      opposite.delete(directed(a,b));
      opposite.delete(directed(b,c));
      opposite.delete(directed(c,a));
      toggle(a,b); toggle(b,c); toggle(c,a);
      frontier.push([c,b],[a,c]);
    }
  }
  return Array.from(shore.values(),([a,b])=>({a:points[a],b:points[b],solid:false}));
}

const row=(z:number)=>Math.floor(z/96);

class RiverChart {
  private readonly edges:Edge[];
  private readonly rows=new Map<number,Edge[]>();

  constructor(terrain:ShanghaiTerrain) {
    this.edges=shoreline(terrain);
    // Wind solids consistently so overlapping gangways and pontoons stay
    // solid. Shoreline crossings use even/odd parity, including any islands.
    const solid=(ring:Point[])=>{
      let area=0, a=ring[ring.length-1];
      for (const b of ring) { area+=a[0]*b[1]-a[1]*b[0]; a=b; }
      for (const b of ring) {
        if (a[0]!==b[0] || a[1]!==b[1])
          this.edges.push(area>0 ? {a,b,solid:true} : {a:b,b:a,solid:true});
        a=b;
      }
    };
    solid(yaohuaWharf);
    for (const apron of westBundQuays) solid(apron);
    for (const [,outline] of bankLots) {
      const ring:Point[]=[];
      for (let i=0;i<outline.length;i+=2) ring.push([outline[i],outline[i+1]]);
      solid(ring);
    }
    for (const strip of bankStrips) {
      const left:Point[]=[], right:Point[]=[];
      for (let i=0;i<strip.length;i+=6) {
        left.push([strip[i],strip[i+2]]);
        right.push([strip[i+3],strip[i+5]]);
      }
      solid(left.concat(right.reverse()));
    }
    // Over-water OSM building footprints in huangpu.json.
    const piers=new Set(['way/865188873','way/865188874','way/1425234121','way/850733206','way/965030475']);
    for (const p of terrain.polygons) if (piers.has(p.id)) solid(p.points);
    const box=(x:number,z:number,yaw:number,u:number,v:number,width:number,length:number)=>{
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const at=(i:number,j:number):Point=>[x+c*(u+i)+s*(v+j),z-s*(u+i)+c*(v+j)];
      const w=width/2,h=length/2;
      solid([at(-w,-h),at(w,-h),at(w,h),at(-w,h)]);
    };
    // The low platforms in space-xuhui-theatre-pier.outerBerths project
    // beyond the surveyed wharf face. Keep the gaps between them open.
    const [,sea,outer]=westBundQuays[2];
    const dx=outer[0]-sea[0],dz=outer[1]-sea[1];
    for (const [station,width,depth] of [[.21,3.72,3.62],[.52,4.18,4.08],[.83,3.72,3.62]]) {
      box(sea[0],sea[1],Math.atan2(dx,dz),depth/2,Math.hypot(dx,dz)*station,depth,width);
    }
    // The permanent Shanghai Star at the Pearl pier, Qinhuangdao's two
    // vessels, Qichang and Fuxing East Road pontoons, and marina lock gates.
    box(-647.5,1197.7,Math.atan2(.686,.7276),12.1,-51.336,vesselSpecs.star.length,vesselSpecs.star.beam);
    box(1227.6,198.66,-.028,0,54.66,26.3,10.6);
    box(1351.1,256,-.03,0,0,41,11);
    box(1515.05,756.8,0,2.26,-32.6,24.5,9.4);
    box(70,3155,-.92,0,0,59,8);
    solid([[515.2,194.8],[532,193.6],[537.7,241.9],[519.1,243.3]]);
    solid([[878.8,223.4],[913.2,222.7],[918.2,238.1],[877.4,236.5]]);
    // Collision outlines in world metres, without importing the render plans.
    // marina slabs 0, 28 and 38 include the gangways and ten timber fingers.
    solid([[-222,2264],[-207.7,2247.3],[-135.5,2309.8],[-150,2326.7]]);
    solid([[-137,2337],[-121.2,2314.9],[-56.5,2373.5],[-76.8,2391.4]]);
    solid([[-56.1,2383.6],[-49.7,2376.8],[-8.9,2415.7],[-15.3,2422.4]]);
    // Yangjiadu 17 and the projecting ends of quays 9/11/13, 16 and 19.
    solid([[461.6,3048.1],[469.1,3043.8],[496.5,3091.7],[488.9,3096]]);
    solid([[437.4,740.6],[447.6,727.3],[466.4,726.7],[482.7,741.2],[482.7,743.1],[437.4,742.4]]);
    solid([[-288.6,964.3],[-257.2,948.5],[-253.3,956.1],[-253.2,980.6],[-274.7,990.8]]);
    solid([[184.1,785.7],[185.9,792.7],[207.5,787],[205.7,780]]);
    // Shiliupu terminal. Use the three berth axes from shiliupu-port-kit,
    // allowing for the moored launches along the outboard face of each float.
    for (const [x,z,c,first,last,depth] of [
      [-740,2360,.75,40,250,49.1],[-740,2360,.75,315,630,51.6],[-251.9,2789.1,.644,57,387,60.7],
    ]) box(x,z,-Math.acos(c),(first+last)/2,-depth/2,last-first,depth);
    // Column foundations only. The high decks clear both vessels. The low
    // Waibaidu bridge lies beyond the Suzhou Creek mouth in the bank outline.
    const {nanpu,lupu}=SHANGHAI_BRIDGES;
    for (const side of [-1,1]) {
      for (const station of [-.5,.5]) {
        box(nanpu.x,nanpu.z,nanpu.angle,side*18,station*nanpu.span,12,20);
        box(lupu.x,lupu.z,lupu.angle,side*27.28,station*lupu.span,12,18);
      }
      box(4025.795,-415.762,.8241138011,0,side*301,32.4,19.7);
    }
    for (const p of xupuBridgeCollisions) if (p.kind==='tower' || p.kind==='pier')
      box(-3295.407,13802.063,1.9784906793,p.center[0],p.center[2],p.kind==='tower'?73.8:32,p.size[2]);

    for (const e of this.edges) {
      const lo=row(Math.min(e.a[1],e.b[1])),hi=row(Math.max(e.a[1],e.b[1]));
      for (let r=lo;r<=hi;r++) {
        let list=this.rows.get(r);
        if (!list) this.rows.set(r,list=[]);
        list.push(e);
      }
    }
  }

  // Full oriented footprint, including bow and stern swing. Test each edge
  // against both hull axes and its own normal, including short quay corners
  // and entire piers that could fall between point samples.
  fits(x:number,z:number,yaw:number,w:number,h:number) {
    return this.clear(x,z,yaw,w,h,false);
  }

  dry(x:number,z:number,yaw:number,w:number,h:number) {
    return this.clear(x,z,yaw,w,h,true);
  }

  private clear(x:number,z:number,yaw:number,w:number,h:number,land:boolean) {
    if (![x,z,yaw,w,h].every(Number.isFinite) || !(w>0) || !(h>0)) return false;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const reachX=Math.abs(c)*w+Math.abs(s)*h,reachZ=Math.abs(s)*w+Math.abs(c)*h;
    const mid=row(z), last=row(z+reachZ);
    let wet=false, winding=0;
    for (let r=row(z-reachZ);r<=last;r++) {
      const list=this.rows.get(r);
      if (!list) continue;
      for (const {a,b,solid} of list) {
        // Only the river outline is shared. Pier footprints prohibit sailing
        // but the terrain decides whether a passenger can use their deck.
        if (land && solid) continue;
        const ax=a[0]-x,az=a[1]-z,bx=b[0]-x,bz=b[1]-z;
        if (r===mid && (az>0)!==(bz>0) && ax>az*(bx-ax)/(bz-az)) {
          if (solid) winding+=bz>az?1:-1;
          else wet=!wet;
        }
        if (Math.min(ax,bx)>reachX || Math.max(ax,bx)< -reachX ||
            Math.min(az,bz)>reachZ || Math.max(az,bz)< -reachZ) continue;
        const u=ax*c-az*s,v=ax*s+az*c,p=bx*c-bz*s,q=bx*s+bz*c;
        if (Math.min(u,p)>w || Math.max(u,p)< -w || Math.min(v,q)>h || Math.max(v,q)< -h) continue;
        if (Math.abs(u*q-v*p)<=w*Math.abs(v-q)+h*Math.abs(u-p)) return false;
      }
    }
    return land ? !wet : wet && winding===0;
  }

  // A legal alongside pose can still point into the next pontoon. Look
  // roughly six seconds down the berth at cruise speed, including the bow.
  // Only turn a newly berthed vessel when the other course is actually clear.
  private departure(pose:VesselPose,w:number,h:number) {
    const {x,z,yaw}=pose;
    const dx=Math.sin(yaw)*18,dz=Math.cos(yaw)*18;
    if (this.fits(x-dx,z-dz,yaw,w,h+18)) return pose;
    if (this.fits(x+dx,z+dz,yaw,w,h+18)) return {x,z,yaw:Math.atan2(-dx,-dz)};
  }

  private banks({x,z}:VesselPose) {
    // A tile cut and the clipped mouths are chart bounds, not landings.
    return this.edges.filter(({a,b,solid})=>!solid &&
      !(a[0]===2464.8 && b[0]===2464.8) && !(a[1]===12623.6 && b[1]===12623.6) &&
      !mouths.some(line=>line.some(([u,v])=>u===a[0] && v===a[1]) &&
        line.some(([u,v])=>u===b[0] && v===b[1])))
      .map(({a,b})=>projectEdge(x,z,a,b)).sort((a,b)=>a.distance-b.distance);
  }

  // Project from the ship onto the river-facing edge. A pontoon or gangway
  // can stand off the mapped bank, so search outwards until the full hull
  // clears it. A beam-wide swept strip rejects approaches across a headland.
  *berths(origin:VesselPose,w:number,h:number) {
    for (const {px,pz,u,v,distance} of this.banks(origin)) {
      if (distance>740) break;
      const side=Math.sign((origin.x-px)*v-(origin.z-pz)*u);
      if (!side) continue;
      const nx=v*side,nz=-u*side,yaw=alongEdge(origin.yaw,u,v);
      let pose:VesselPose|undefined;
      for (const extra of [.25,3,8,16,28,44,60]) {
        const x=px+nx*(w+extra),z=pz+nz*(w+extra);
        if (!this.fits(x,z,yaw,w,h)) continue;
        const dx=origin.x-x,dz=origin.z-z,run=Math.hypot(dx,dz);
        if (run>1 && !this.fits(x+dx/2,z+dz/2,Math.atan2(dx,dz),w,run/2)) continue;
        // A concave bank can trap both ends. Prefer the next open offset,
        // keeping the closest fit for narrow water where a turn is needed.
        const candidate={x,z,yaw};
        const clear=this.departure(candidate,w,h);
        if (clear) { pose=clear; break; }
        pose??=candidate;
      }
      if (pose) yield {pose,px,pz,nx,nz};
    }
  }

  channel({x,z,yaw}:VesselPose,route:readonly Point[],w:number,h:number) {
    const candidates:ReturnType<typeof projectEdge>[]=[];
    for (let i=1;i<route.length;i++) {
      const a=route[i-1],b=route[i];
      if (a[0]===b[0] && a[1]===b[1]) continue;
      const point=projectEdge(x,z,a,b);
      // The extended Yangpu and Xupu reaches have no sightseeing route.
      // Keep the vessel on its local water instead of jumping kilometres.
      if (point.distance<=740) candidates.push(point);
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    for (const run of [90,35,0]) for (const {u,v,px,pz} of candidates) {
      const heading=alongEdge(yaw,u,v);
      if (this.fits(px,pz,heading,w,h+run)) return {x:px,z:pz,yaw:heading};
    }
  }

  launch(origin:VesselPose,w:number,h:number) {
    const {x,z}=origin;
    const yaw=Number.isFinite(origin.yaw) ? origin.yaw : 0;
    if (![x,z].every(Number.isFinite) || !(w>0) || !(h>0)) throw new Error('Invalid vessel launch pose');
    if (this.fits(x,z,yaw,w,h)) return {x,z,yaw};
    // Project the player onto nearby banks and working quay faces. Try both
    // sides and successively wider clearances, keeping a run-up at each end.
    const candidates=this.edges.map(({a,b})=>projectEdge(x,z,a,b)).sort((a,b)=>a.distance-b.distance);
    let best:VesselPose|undefined, score=Infinity;
    const reach=w+Math.max(96,h);
    for (const {u,v,px,pz,distance} of candidates) {
      if (distance>score+reach) break;
      const heading=alongEdge(yaw,u,v);
      for (const offset of [0, w+.25, w+5, w+15, w+30, w+56, reach]) {
        for (const side of [-1,1]) {
          const a=offset ? px+side*offset*v : x, b=offset ? pz-side*offset*u : z;
          // A berth can face either way along the same edge. On a short
          // pontoon, also try the broadside orientation before falling back
          // to the next edge. This avoids spawning a hull across a quay when
          // the camera arrives at the end of a turning basin.
          // The swept rectangle is identical on opposite courses. Keep the
          // closer course, including for the perpendicular fallback.
          const headings=[heading,alongEdge(yaw,v,-u)];
          for (const candidate of headings) {
            const alignment=Math.abs(Math.cos(candidate-yaw));
            const cost=Math.hypot(a-x,b-z)+w*.45*(1-alignment);
            if (cost<score && this.fits(a,b,candidate,w,h)) {
              score=cost;
              best={x:a,z:b,yaw:candidate};
            }
          }
          if (!offset) break;
        }
      }
    }
    if (!best) return;
    // A coarse offset can be tens of metres too far out beside a concave
    // bank. Close that gap without giving up the chosen bow clearance.
    let lo=0,hi=1;
    const dx=best.x-x,dz=best.z-z;
    for (let i=0;i<14 && (hi-lo)*score>.25;i++) {
      const t=(lo+hi)/2;
      if (this.fits(x+dx*t,z+dz*t,best.yaw,w,h)) hi=t; else lo=t;
    }
    best.x=x+dx*hi;
    best.z=z+dz*hi;
    return this.departure(best,w,h) ?? best;
  }
}

// Game response parameters in metres, seconds and radians. A loaded bulk
// carrier answers the engine and helm more slowly and needs a wider turn.
const handling = {
  star:    { astern:2.65, thrust:.84, brake:1.43, helm:1.05, turn:.091, lag:.86 },
  antonis: { astern:2.36, thrust:.33, brake:.68,  helm:2.15, turn:.026, lag:2.2 },
};

export class VesselNavigation {
  x=0;
  z=0;
  yaw=0;
  speed=0;
  targetSpeed=0;
  rudder=0;
  blocked=false;
  private turnRate=0;
  private scale=1;
  private readonly halfBeam:number;
  private readonly halfLength:number;

  private get boardingWidth(){ return this.halfBeam+Math.max(2.5,vesselSpecs[this.kind].beam*.12); }
  private get boardingLength(){ return this.halfLength+Math.max(5,vesselSpecs[this.kind].length*.035); }
  berths() { return this.chart.berths(this,this.boardingWidth,this.boardingLength); }

  distanceToHull(point:{x:number;z:number}) {
    const {beam,length}=vesselSpecs[this.kind];
    const dx=point.x-this.x,dz=point.z-this.z,c=Math.cos(this.yaw),s=Math.sin(this.yaw);
    return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-beam/2),Math.max(0,Math.abs(dx*s+dz*c)-length/2));
  }

  constructor(private readonly terrain:ShanghaiTerrain, readonly kind:VesselKind, origin:VesselPose) {
    const {length,beam}=vesselSpecs[kind];
    // Draft is vertical. It must not inflate the horizontal collision box,
    // otherwise the bulk carrier becomes nearly twice its real beam and can
    // no longer turn through the surveyed Huangpu channel. Keep a modest
    // fender margin that scales with hull size instead.
    const margin=clamp(beam*.105,1.35,3.4);
    this.halfBeam=beam/2+margin;
    this.halfLength=length/2+margin;
    this.place(origin,false);
  }

  private get chart() { return vesselWater(this.terrain); }

  get maxSpeed() { return vesselSpecs[this.kind].ahead*this.scale; }
  get minSpeed() { return -handling[this.kind].astern*this.scale; }

  setSpeedScale(scale:number) {
    if (!Number.isFinite(scale) || scale===this.scale) return;
    const order=this.targetSpeed/this.scale;
    this.scale=clamp(scale,.25,2);
    this.setSpeed(order*this.scale);
  }

  setSpeed(metresPerSecond:number) {
    if (Number.isFinite(metresPerSecond))
      this.targetSpeed=clamp(metresPerSecond,this.minSpeed,this.maxSpeed);
  }

  resume(pose:VesselPose) {
    // A reload beside a pier may have less run-up than boarding requires.
    // The full hull still has to fit, even with the engine stopped.
    if (!this.chart.fits(pose.x,pose.z,pose.yaw,this.halfBeam,this.halfLength)) return;
    this.x=pose.x; this.z=pose.z; this.yaw=pose.yaw;
    this.speed=this.targetSpeed=this.rudder=this.turnRate=0;
    this.blocked=false;
  }

  private place(origin:VesselPose,recovery:boolean) {
    const {length,beam}=vesselSpecs[this.kind];
    // Leave a short run-up around the hull at normal boarding and a wider
    // search on explicit recovery. The previous ahead*8 margin made a 225 m
    // carrier reserve almost 180 m of half-length and reject valid berths.
    const w=recovery ? this.halfBeam+Math.max(5,beam*.28) : this.boardingWidth;
    const h=recovery ? this.halfLength+Math.max(12,length*.12) : this.boardingLength;
    const route=recovery && routes.get(this.terrain);
    const channel=route && this.chart.channel(origin,route,w,h);
    // Recovery can ask for more room than a narrow water tile contains.
    // If the current hull is already clear, stop safely in place instead.
    const pose=channel || this.chart.launch(origin,w,h) ||
      (recovery && this.chart.launch(origin,this.halfBeam,this.halfLength));
    if (!pose) throw new Error('No navigable Huangpu water for this hull');
    this.x=pose.x; this.z=pose.z; this.yaw=pose.yaw;
    this.speed=this.targetSpeed=this.rudder=this.turnRate=0;
    this.blocked=false;
  }

  recover() { this.place(this,true); }

  // Positive throttle increases the engine order, positive helm is starboard.
  // Releasing the throttle holds its setting. The brake orders an active stop.
  step(dt:number,controls:Controls,timeScale=1) {
    const elapsed=clamp(Number.isFinite(dt)?dt:0,0,1)*clamp(Number.isFinite(timeScale)?timeScale:1,0,8);
    if (!(elapsed>0)) return;
    // Keep low frame rates on the same helm and brake intervals as 60 Hz.
    // At 200% speed even the carrier's outer corner moves <.35 m per step.
    const steps=Math.ceil(elapsed*60);
    for (let i=0;i<steps;i++) this.advance(elapsed/steps,controls);
  }

  private advance(dt:number,{throttle,steer,brake}:Controls) {
    const spec=handling[this.kind], ahead=vesselSpecs[this.kind].ahead;
    throttle=Number.isFinite(throttle) ? clamp(throttle,-1,1) : 0;
    steer=Number.isFinite(steer) ? clamp(steer,-1,1) : 0;
    if (brake) this.targetSpeed=0;
    else if (throttle) {
      // A counter-order must begin slowing the vessel immediately, even
      // while the engine is still building toward its previous setting.
      const command=throttle*(this.targetSpeed-this.speed)<0 ? this.speed : this.targetSpeed;
      this.setSpeed(command+clamp(throttle,-1,1)*this.maxSpeed*dt*.46);
    }
    const reversing=this.targetSpeed*this.speed<0;
    // Space and the on-screen stop issue one zero order, not a held key.
    // Keep braking until rest, or until the pilot orders movement again.
    const power=this.targetSpeed===0 || reversing ? spec.brake : spec.thrust;
    const slowing=Math.abs(this.speed)>Math.abs(this.targetSpeed) || reversing;
    const gain=slowing ? Math.max(1,this.scale,Math.abs(this.speed)/ahead) : this.scale;
    const previousSpeed=this.speed;
    const nextSpeed=toward(this.speed,this.targetSpeed,power*gain*dt);
    // Never cross through zero in one integration step. A large counter-order
    // should first settle the hull, then build sternway on the next frame.
    this.speed=previousSpeed!==0 && nextSpeed!==0 && previousSpeed*nextSpeed<0 ? 0 : nextSpeed;
    // Extra steering sensitivity winds the helm over faster without exceeding
    // the mechanical 35 degree stop used by the animated rudder.
    this.rudder=toward(this.rudder,clamp(steer,-1,1),Math.max(1,Math.abs(steer))*dt/spec.helm);
    // Even 1% astern at the lowest scale is a real order. Let toward()
    // reach zero exactly, then stop the stern swinging while the helm centres.
    if (!this.speed) { this.turnRate=0; return; }
    const flow=this.speed/ahead;
    const turn=-this.rudder*flow*spec.turn;
    this.turnRate+=(turn-this.turnRate)*(1-Math.exp(-dt/spec.lag));
    if (Math.abs(this.turnRate)<1e-6 && !turn) this.turnRate=0;
    const angle=this.turnRate*dt, yaw=this.yaw+angle, mid=this.yaw+angle/2;
    const x=this.x-Math.sin(mid)*this.speed*dt, z=this.z-Math.cos(mid)*this.speed*dt;
    const {chart,halfBeam:w,halfLength:h}=this;
    if (chart.fits(x,z,yaw,w,h)) {
      this.x=x; this.z=z; this.yaw=yaw;
      this.blocked=false;
      return;
    }
    // A blocked stern swing need not stop longitudinal movement away from a
    // quay. Never project the vessel onto a track or translate it through land.
    this.blocked=true;
    this.turnRate=0;
    const straightX=this.x-Math.sin(this.yaw)*this.speed*dt;
    const straightZ=this.z-Math.cos(this.yaw)*this.speed*dt;
    if (angle && chart.fits(straightX,straightZ,this.yaw,w,h)) {
      this.x=straightX; this.z=straightZ;
    } else {
      this.speed=this.targetSpeed=0;
    }
  }
}
