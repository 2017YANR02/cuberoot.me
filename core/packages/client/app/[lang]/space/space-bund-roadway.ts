import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, offsetPoint, ribbon, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { anchor, bundRoadwayWalks, local, move, roadLevel, roadwayPlan, sideStreets, unit, type Crossing, type RoadwayPlan } from './space-bund-roadway-plan';
import { dianchiRim, roadwayDetails } from './space-bund-roadway-details';
import { roadwayFinish } from './space-bund-roadway-finish';

export { bundRoadwayWalks };

type Works = ReturnType<typeof block>;
type Section = ReturnType<RoadwayPlan['section']>;
type Direction = 'ahead' | 'left' | 'aheadLeft' | 'aheadRight';
type Approach = { s: number; turn: Direction };
const level = (p: Point, y: number): Vec3 => [p[0]-anchor[0],y,p[1]-anchor[1]];

// The city mesh uses one rectangle per way segment. A continuous wearing
// course 3 mm above those rectangles closes the wedges and masks the
// intersecting street-light UVs without changing path or wheel elevations.
// Keep it below even the lowest point of the dropped kerbs at -0.636 m.
function asphalt({g,finish}: Works, plan: RoadwayPlan) {
  const bed=roadwayFinish(finish('asphalt',0x414746,.024,.89,.018),'asphalt');
  // Extend under the rounded pavement returns (up to 4.8 m), through
  // the crossing and past the first open joint on Beijing Road. Keep the
  // surface a single ribbon so the ends cannot overlap the main road.
  const mouths=sideStreets.map(({a,b,width,id})=>({
    start:a[1]-5.25, end:b[1]+5.25,
    west:Math.min(a[0],b[0])-width/2-(id===226657313 ? 4 : .75),
  }));
  // The last rounded return meets Yan'an Road at z=2020.242.
  const endZ=2020.65;
  mouths.push({start:2014.9,end:endZ,west:-1129.2});
  const cuts=mouths.flatMap(({start,end})=>[start-.5,start,end,end+.5]).filter(z=>z<=endZ);
  // The park wall and garage exit meet just after the width change on
  // the east side of Beijing Road. Carry the wider apron to that joint.
  const exit=plan.road(178412238);
  const corner=offsetPoint(exit.points,exit.points.length-2,exit.width/2);
  const turn=exit.points.at(-1)![1];
  cuts.push(turn-.55,turn,corner[1],corner[1]+1);
  const stations=[...new Set([...plan.margins,...cuts])].sort((a,b)=>a-b);
  const xyz:number[]=[], uv:number[]=[], faces:number[]=[];
  for (const z of stations) {
    const x=plan.curb(1,z)[0]-.25;
    const mouth=mouths.find(m=>z>=m.start && z<=m.end);
    const s=plan.station(z), q=plan.section(s), n=unit(q.origin,q.at(1));
    const i=xyz.length/3;
    const edge=plan.curb(-1,z)[0];
    const east=z>=turn && z<=corner[1] ? Math.max(edge,corner[0]+.14) : edge;
    for (const across of [east+.25,mouth ? Math.min(x,mouth.west) : x]) {
      const dx=across-q.origin[0];
      xyz.push(...level([across,z],roadLevel));
      // Project the two traffic traces to a common wheel-path spacing.
      // The second coordinate feathers the aggregate into the side road.
      uv.push(dx*n[0]*3.9/q.track,mouth ? across-mouth.west : 12);
    }
    if (i) faces.push(i-2,i-1,i,i,i-1,i+1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  g.add(geo,bed);

  // Back the open joints in both existing garage drives and the first
  // bends beyond each crossing. Keep these below the old road surface.
  function underside(path:Plan,width:number) {
    const edge=(d:number)=>path.map((_,i)=>level(offsetPoint(path,i,d),-.015));
    ribbon(g,edge(-width/2),edge(width/2),bed,(_,v)=>[(v-.5)*width,0]);
  }
  const entry=plan.road(178412241);
  underside(exit.points,exit.width);
  underside(entry.points,entry.width);
  for (const {id,a,b} of sideStreets) {
    const {points,width}=plan.road(id);
    const path=points[0][0]<points.at(-1)![0] ? points.slice().reverse() : points;
    const limit=Math.min(a[0],b[0])-13;
    const i=path.findIndex(p=>p[0]<limit);
    if (i<2) continue;
    const p=path[i-1], q=path[i], t=(limit-p[0])/(q[0]-p[0]);
    underside([...path.slice(0,i),between(p,q,t)],width);
  }

  // At No. 1 the slip road forks off Yan'an East Road. The old quads
  // open up on the outside of each bend. Short mitred joints preserve
  // the island between the two roads and meet the Asia Building kerb.
  function joints(path:Plan,width:number) {
    for (let i=1;i<path.length-1 && path[i][0]>=-1186;i++) {
      const p=path[i], end=(j:number)=>move(p,unit(p,path[j]),.5);
      underside([end(i-1),p,end(i+1)],width+.06);
    }
  }
  const yanan=plan.road(160151207), slip=plan.road(473523870);
  joints([...yanan.points,...plan.road(1327579127).points.slice(1)],yanan.width);
  joints(slip.points,slip.width);
}

function marking({g,finish}: Works) {
  const y=roadLevel+.005;
  const paint=(name:string,colour:number) => roadwayFinish(finish(name,colour,.016,.78,.057),'paint');
  const white=paint('traffic white',0xdeddd4), yellow=paint('traffic yellow',0xe7b539);
  // The same signed transverse UVs as the original Bund decals. The small
  // bleed preserves the line weight in Blender and softens its edges in WebGL.
  const stripe=(points:Plan,width:number,m=white) => {
    const half=width/2, bleed=Math.min(.024,half*.25);
    const side=(d:number) => points.map((_,i)=>level(offsetPoint(points,i,d),y));
    ribbon(g,side(-half-bleed),side(half+bleed),m,(_,v)=>[(v*2-1)*(half+bleed),half]);
  };
  const solid=(points:Plan) => {
    const geo=new THREE.ShapeGeometry(shanghaiShape({points:points.map(local)}));
    geo.rotateX(-Math.PI/2).translate(0,y,0);
    const uv=geo.getAttribute('uv');
    for (let i=0;i<uv.count;i++) uv.setXY(i,0,1);
    g.add(geo,white);
  };
  return {stripe,solid,yellow};
}

// Arrow coordinates are right and forward in the direction of travel.
// Branch and shaft share one outline so neither gets drawn over the other.
function guide(turn: Direction): Plan {
  if (turn==='left') return [
    [-.13,-2.53],[.13,-2.53],[.13,.04],[-.48,1.29],[-.16,1.12],
    [-.89,2.43],[-.97,.67],[-.71,.96],[-.13,-.14],
  ];
  const branch:Plan=turn==='ahead'?[]:[
    [.13,-1.75],[.64,-.78],[.86,-1.04],[.96,.55],[.23,-.48],[.4,-.44],[.144,-.98],
  ];
  const shape:Plan=[[-.13,-2.53],[.13,-2.53],...branch,[.13,.43],[.48,.18],[0,2.53],[-.48,.18],[-.13,.43]];
  return turn==='aheadLeft' ? shape.map(([u,v])=>[-u,v]) : shape;
}

// Both ends of the zebra are set by the footway/curb intersections. The
// diagonal at Guangdong Road is wider in plan than the neighbouring lanes.
function zebra(c: Crossing & { id?: number }, ink: ReturnType<typeof marking>,
  plan?: RoadwayPlan, slot?: (a:Point,b:Point)=>void) {
  const {a,b,width}=c, axis=unit(a,b), along:Point=[-axis[1],axis[0]];
  const span=length(a,b), count=Math.round(span/(slot ? .81 : 1.01)), pitch=span/count;
  // The outer bars follow the local curb on each side. On the skewed
  // crossings a constant normal would paint over one end of the yellow lip.
  const point=(t:number,v:number) => plan
    ? between(plan.curb(1,a[1]+v*along[1]),plan.curb(-1,b[1]+v*along[1]),t)
    : move(between(a,b,t),along,v);
  const bends=plan ? plan.margins.flatMap(z=>[(z-a[1])/along[1],(z-b[1])/along[1]])
    .filter(v=>Math.abs(v)<width/2-.05).sort((x,y)=>x-y)
    .filter((v,i,all)=>!i || v-all[i-1]>.05) : [];
  for (let j=0;j<count;j++) {
    const t=(j+.5)/count;
    if (c.id===11624193 && j===4) {
      const p=between(a,b,t);
      const half=pitch*.461/2, r=dianchiRim+.002;
      for (const end of [1,-1]) {
        const at=(u:number,v:number)=>move(move(p,axis,u),along,end*v);
        const arc=Array.from({length:13},(_,i)=>{
          const u=half*(1-i/6);
          return at(u,Math.sqrt(r*r-u*u));
        });
        ink.solid([at(-half,width/2),at(half,width/2),...arc]);
      }
      continue;
    }
    ink.stripe([-width/2,...bends,width/2].map(v=>point(t,v)),pitch*.461);
    if (!slot || j===0) continue;
    for (const end of [-1,1]) slot(point(j/count,end*(width/2-.59)),point(j/count,end*(width/2-.04)));
  }
}

// One opening per junction. Only the approach side gets a stop bar.
// Where there is no second crossing, use the mapped side street's south
// edge to leave room for vehicles coming out of the junction.
function junctions(plan: RoadwayPlan, ink: ReturnType<typeof marking>) {
  const stop=(id:number, side:number, turn:Direction):Approach => {
    let a:Point, b:Point, d:number;
    if (bundRoadwayWalks.includes(id)) {
      const c=plan.crossing(id);
      a=c.a; b=c.b; d=c.width/2+2.05;
    } else {
      const r=plan.road(id);
      const [west,east]=r.points.slice().sort((p,q)=>p[0]-q[0]);
      const axis=unit(west,east);
      a=move(west,axis,-3.5); b=move(east,axis,3.5); d=r.width/2+3.5;
    }
    const axis=unit(a,b), inward:Point=[-axis[1],axis[0]];
    const centre=move(between(a,b,.5),inward,-side*d);
    ink.stripe([move(centre,axis,-side*.29),move(centre,axis,-side*(length(a,b)/2-.42))],.36);
    return {s:plan.station(centre[1]),turn};
  };
  return [
    {north:stop(178412508,1,'aheadRight'),south:stop(1298040463,-1,'left')},
    {north:stop(178412509,1,'ahead'),south:stop(226657312,-1,'ahead')},
    {north:stop(745201529,1,'aheadRight'),south:stop(745201528,-1,'aheadLeft')},
    {north:stop(745201530,1,'ahead'),south:stop(1298040470,-1,'ahead')},
    {north:stop(745201536,1,'aheadRight'),south:stop(1201643769,-1,'aheadLeft')},
    {north:stop(745201535,1,'ahead'),south:stop(745201534,-1,'ahead')},
    {north:stop(745201531,1,'aheadRight')},
  ];
}

function lanePaint(plan: RoadwayPlan, ink: ReturnType<typeof marking>) {
  const {distances,section,station}=plan;
  const openings=junctions(plan,ink);
  const divider=(sign:number)=>(q:Section)=>sign*q.divider(sign);
  function trace(a:number,b:number,offset:(frame:Section)=>number,width:number,m?:THREE.Material) {
    if (b-a<.11) return;
    const at=(s:number)=>{const q=section(s);return q.at(offset(q));};
    const samples=[a,...distances.filter(s=>s>a+.05 && s<b-.05),b], path:Plan=[at(a)];
    // Subdivide only at off-axis bends. A long straight stroke needs no
    // intermediate vertices even if the two lanes have unequal lengths.
    function append(lo:number,hi:number,p:Point,q:Point) {
      if (hi-lo>.68) {
        const mid=(lo+hi)/2, r=at(mid);
        if (length(r,between(p,q,.5))>.004) {
          append(lo,mid,p,r);
          append(mid,hi,r,q);
          return;
        }
      }
      path.push(q);
    }
    for (let i=1;i<samples.length;i++) append(samples[i-1],samples[i],path.at(-1)!,at(samples[i]));
    ink.stripe(path,width,m);
  }
  function arrows(s:number,sign:number,turn:Direction) {
    const q=section(s);
    const arrow=(d:number,kind:Direction) => {
      const base=q.at(sign*d), tangent=unit(section(s-sign).origin,section(s+sign).origin);
      const right:Point=[-tangent[1],tangent[0]];
      ink.solid(guide(kind).map(([x,z])=>move(move(base,tangent,z),right,x)));
    };
    const extra=q.edge>8.95;
    const inner=q.divider(sign);
    arrow((.24+inner)*.5,turn==='aheadRight'?'ahead':turn);
    arrow((inner+q.track+1.91)*.5,extra || turn!=='aheadRight'?'ahead':turn);
    if (extra) arrow((q.track+1.91+q.edge)*.5,turn==='aheadRight'?turn:'ahead');
  }
  function lane(a:number,b:number,sign:number,stop?:Approach) {
    const f=(d:number)=>sign>0?b-d:a+d;
    const reach=b-a;
    const extra=section((a+b)/2).edge>8.95;
    const shoulder=(q:Section) => sign*(q.track+1.91);
    const line=(near:number,far:number) => {
      const [lo,hi]=sign>0?[f(far),f(near)]:[f(near),f(far)];
      trace(lo,hi,divider(sign),.145);
      if (extra) trace(lo,hi,shoulder,.145);
    };
    // Solid approaches and 3 m strokes share the station along the road.
    const approach=stop ? Math.min(reach,32) : 0;
    if (stop) {
      line(0,approach);
      for (const d of [6.6,27.4]) {
        if (d+4>reach) break;
        const dianchi=sign>0 && Math.abs(f(d)-station(1345))<12;
        arrows(f(d),sign,dianchi?'aheadRight':stop.turn);
      }
    }
    for (let d=approach+5.8;d<reach-.55;d+=9) line(d,Math.min(d+3,reach));
  }
  for (let i=0;i<openings.length;i++) {
    const south=openings[i-1]?.south, north=openings[i].north;
    const a=south?south.s+.83:.15, b=north.s-.83;
    for (const sign of [1,-1]) trace(a,b,()=>sign*.162,.143,ink.yellow);
    lane(a,b,1,north); lane(a,b,-1,south);
  }
  // Between the two pedestrian crossings at the end of Nanjing Road,
  // traffic can only carry on past the closed mouth of the side street.
  const nanjing=openings[1];
  for (const sign of [1,-1]) {
    const a=nanjing.north.s+10.6, b=nanjing.south!.s-10.6;
    trace(a,b,()=>sign*.162,.143,ink.yellow);
    for (let s=a+2;s<b-2;s+=9) trace(s,Math.min(b,s+3),divider(sign),.145);
  }
  arrows(station(1294),-1,'left');
  arrows(station(1323),1,'aheadRight');

  // Kerb-side stopping strips, broken at service accesses and bus entries.
  // Painted tapers beside No. 9 and just south of Dianchi Road are visible
  // in the street photographs. Keep the outer edge free of solid furniture.
  const bays = [
    [1214,1278,1],[1289,1333,1],[1424,1484,1],[1535,1574,1],[1626,1730,1],
    [1779,1789,1],[1803,1820,1],[1836,1871,1],[1915,1983,1],
    [1221,1354,-1],[1428,1485,-1],[1535,1586,-1],[1626,1730,-1],
    [1777,1868,-1],[1917,1987,-1],
  ];
  for (const [from,to,sign] of bays) {
    const lo=station(from), hi=station(to);
    for (let s=lo;s<hi-.8;s+=4) trace(s,Math.min(s+2,hi),q=>sign*(q.track+1.91),.125);
  }
  function hatch(start:number,span:number) {
    const s=station(start);
    const at=(u:number,v:number) => {
      const q=section(s+u);
      return q.at(q.edge-v);
    };
    ink.stripe([at(0,.22),at(2,1.53),at(span-2,1.53),at(span,.22)],.13);
    for (let u=1.5;u<span-2.85;u+=1.78) ink.stripe([at(u,.19),at(u+1.17,1.29)],.26);
  }
  hatch(1351.8,10.2);
  hatch(1768.6,9.45);
}

export function bundRoadway(lots: Lot, material: MaterialFactory, font: Font, roads: ShanghaiRoad[]) {
  const site=block('Bund roadway',anchor,lots,material), plan=roadwayPlan(roads);
  asphalt(site,plan);
  const ink=marking(site);
  const slot=roadwayDetails(site,plan,font);
  for (const id of bundRoadwayWalks) {
    const nanjing=id===178412509 || id===226657312;
    const c=plan.crossing(id);
    zebra(c,ink,plan,nanjing?slot:undefined);
    if (nanjing) for (const side of [-1,1]) {
      const z=side>0 ? c.a[1] : c.b[1];
      const edge=(v:number) => move(plan.curb(side,z+v),[side,0],.073);
      const bends=plan.margins.map(v=>v-z).filter(v=>Math.abs(v)<c.width/2-.05);
      ink.stripe([-c.width/2,...bends,c.width/2].map(edge),.066,ink.yellow);
    }
  }
  for (const c of sideStreets) if (!c.unmarked) zebra(c,ink);
  lanePaint(plan,ink);
  const result=site.group();
  for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
    if (mesh.material.polygonOffset || mesh.name.endsWith('asphalt')) mesh.castShadow=false;
  }
  return result;
}
