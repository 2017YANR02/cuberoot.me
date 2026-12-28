import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Vec3 } from './space-state';
import { bundEastLamps } from './space-bund-avenues-sites';
import { bundSignalLamps } from './space-bund-avenues-signs-sites';
import { bundBank, bundDeckY, bundEndZ, bundLandingZ, bundParkEdge, bundPlazaY, bundWestX } from './space-bund-promenade-grade';
import type { PromenadeMesh } from './space-bund-promenade-mesh';
import type { PromenadeMaterials } from './space-bund-promenade-materials';

// Z coordinates of the two outer corners at the east edge of each crossing,
// from Nanjing Road to Yan'an Road. The Beijing Road crossing is in the park.
const crossings: Plan = [
  [1368.5136,1375.7085], [1407.2813,1414.4428],
  [1490.0137,1494.4502], [1515.8361,1520.2697], [1596.561,1601.3132],
  [1738.6892,1743.3904], [1873.8854,1877.7741], [1895.0062,1898.9206],
  [1993.4793,1998.7148],
];
const blend = 1.13;
const ramp = (z:number) => crossings.reduce((depth,[a,b]) =>
  Math.max(depth,1-Math.max(a-z,0,z-b)/blend),0);

// Extend only the two short service-kerb end tangents to the podium wall.
function section(plan:Plan) {
  return (z:number) => {
    let i=1;
    while(i<plan.length-1 && plan[i][1]<z) ++i;
    const [x,a]=plan[i-1], [u,b]=plan[i];
    return x+(u-x)*(z-a)/(b-a);
  };
}

function intersection(a:number,b:number,first:(z:number)=>number,second:(z:number)=>number) {
  const positive=first(a)>second(a);
  for (let i=0; i<36; ++i) {
    const z=(a+b)/2;
    if ((first(z)>second(z))===positive) a=z;
    else b=z;
  }
  return (a+b)/2;
}

export type GarageMouth = {
  slot: Point;
  drive: [Point,Point];
  entry: boolean;
};

export function lowerWalk(g:PromenadeMesh,m:PromenadeMaterials,roads:ShanghaiRoad[]) {
  const byId=new Map(roads.map(r=>[r.id,r]));
  const kerb=(d:number,...ids:number[]) => {
    const path=ids.flatMap((id,i)=>byId.get(id)!.points.slice(i?1:0));
    return path.map((_,i)=>offsetPoint(path,i,d)).reverse();
  };
  const main=kerb(3.5,40301368,1298040465);
  const south=kerb(5.75,1255099061,178487027);
  const garageExit=kerb(-2,178412238);
  const garageEntry=kerb(-2,178412241);
  const parkSide=kerb(2,178412238);
  const southSide=kerb(2,178412241);
  const exit=section(garageExit);

  // The carriageway widens by 2.25 m at Yan'an Road. Splay the edge
  // into the wider pavement without leaving a slit to the old terrain.
  const start:Point=[section(main)(2008),2008];
  const asRoad=([x,z]:Point):Vec3=>[x,-.64,z];
  g.quad(m.drive,asRoad(start),asRoad(main[main.length-1]),asRoad(south[0]),asRoad(start));
  const boundary=[...main.slice(0,-1),start,...south];
  const street=section(boundary);
  const north=intersection(1196.8,1208.8,street,exit);
  const park=intersection(1208.8,1215,exit,bundWestX);
  // The southern door is wider than the marked lane. Splay the last few
  // metres to leave room for the reader and side passage in the photograph.
  const signal=intersection(2020,2035,section(garageEntry),bundWestX)-1.03;
  const tail=intersection(2033,2044,section(southSide),bundWestX)+1.03;
  const flare=(lane:Plan,z:number,onLeft:boolean) => {
    const wing:Point=[bundWestX(z),z];
    const back=between(lane[0],lane[1],4/length(lane[0],lane[1]));
    const a=asRoad(back),b=asRoad(wing),c=asRoad(lane[0]);
    if(onLeft) g.quad(m.drive,a,c,b,a);
    else g.quad(m.drive,a,b,c,a);
    return [wing,back,...lane.slice(1)];
  };
  const northEdge=flare(garageEntry,signal,true), southEdge=flare(southSide,tail,false);
  const entry=section(northEdge), approach=section(southEdge);
  const end=intersection(2045,2062,street,entry);
  const junction=intersection(2050,2064,street,approach);
  const northExit=intersection(1206.3,1210,section(parkSide),bundWestX);
  const inner=(z:number)=>z<=park ? exit(z) : z>=signal ? entry(z) : bundWestX(z);

  const cuts=new Set([north,park,signal,end]);
  for(const path of [boundary,northEdge,garageExit,bundParkEdge,bundBank]) {
    for(const [,z] of path) if(z>north && z<end) cuts.add(z);
  }
  for(const [a,b] of crossings) for(const z of [a-blend,a,b,b+blend]) cuts.add(z);
  const lamps=[...bundEastLamps,...bundSignalLamps.east].filter(p=>p.z>north && p.z<end).sort((a,b)=>a.z-b.z);
  for(let i=1; i<lamps.length; ++i) cuts.add((lamps[i-1].z+lamps[i].z)/2);
  const apron=new Set([tail,junction,2060.4,bundLandingZ,bundEndZ]);
  for(const [,z] of [...southEdge,...south]) if(z>tail && z<bundEndZ) apron.add(z);
  const apronStreet=(z:number)=>z<junction?approach(z):street(z);
  const bottom=([x,,z]:Vec3):Vec3=>[x,-1.024,z];
  const slope=(z:number,edge:(s:number)=>number)=>Math.hypot(1,(edge(z+.025)-edge(z-.025))/.05);

  // Both the triangular drive junctions and the curb ramps use the same
  // section. Add stations at each width change so the curb keeps its full
  // 200 mm face right up to the nose and has no folded paving behind it.
  function strip(grid:Set<number>,outside:(z:number)=>number,inside:(z:number)=>number,southern:boolean) {
    const width=(z:number)=>Math.max(0,inside(z)-outside(z))/slope(z,outside);
    const coarse=[...grid].sort((a,b)=>a-b);
    for(let i=1;i<coarse.length;++i) for(const threshold of [.2,.8,2.65]) {
      const a=coarse[i-1], b=coarse[i];
      if((width(a)-threshold)*(width(b)-threshold)<0)
        grid.add(intersection(a,b,width,()=>threshold));
    }
    const stops=[...grid].sort((a,b)=>a-b);
    const row=(z:number) => {
      const x=outside(z),w=width(z),scale=slope(z,outside);
      const v=ramp(z);
      const h=southern&&z>bundLandingZ ? -.44-.19*(z-bundLandingZ)/(bundEndZ-bundLandingZ) : -.44-.18*v;
      const y=southern ? (z>=bundLandingZ ? bundDeckY(z) : -.44) : bundPlazaY;
      const p=(d:number):Vec3=>{
        const t=Math.min(w,d);
        const rise=Math.min(1,Math.max(0,(t-.2)/.6))*(y-.18*v-h);
        const r=Math.min(1,Math.max(0,(t-.8)/1.85));
        return [x+t*scale,h+rise+.18*v*r,z];
      };
      const curb=p(0);
      return [bottom(curb),curb,p(.2),p(.8),p(2.65),p(w)];
    };
    for(let i=1; i<stops.length; ++i) {
      const a=stops[i-1], b=stops[i], z=(a+b)/2;
      const u=row(a),v=row(b);
      const backed=!southern && z>park && z<signal;
      // Only the final 1.8 m reaches the retaining wall. Across this strip
      // the UV stores distance to the stone face instead of a lamp station.
      if (backed) {
        const foot=([x,y,q]:Vec3):Vec3=>[x-1.8,y,q];
        const l=u[5], r=v[5];
        u[5]=foot(l);
        v[5]=foot(r);
        g.quad(m.apron,l,u[5],v[5],r,[[0,a],[1.8,a],[1.8,b],[0,b]]);
      }
      const lamp=lamps.reduce((p,q)=>Math.abs(p.z-z)<Math.abs(q.z-z)?p:q);
      const length=Math.hypot(1,lamp.slope);
      const st=([x,,z]:Vec3):Point => {
        const dx=x-lamp.x, dz=z-lamp.z;
        return [(dz+lamp.slope*dx)/length,.85+(dx-lamp.slope*dz)/length];
      };
      g.quad(m.dark,u[1],u[0],v[0],v[1]);
      g.quad(m.rim,u[2],u[1],v[1],v[2],[[a,.2],[a,0],[b,0],[b,.2]]);
      for(let k=2; k<5; ++k)
        g.quad(m.plaza,u[k+1],u[k],v[k],v[k+1],[st(u[k+1]),st(u[k]),st(v[k]),st(v[k+1])]);
      if(!southern && (z<park || z>signal)) g.quad(m.dark,bottom(u[5]),u[5],v[5],bottom(v[5]));
      if (b===bundEndZ) g.quad(m.dark,v[1],v[0],bottom(v[5]),v[5]);
    }
  }
  strip(cuts,street,inner,false);
  strip(apron,apronStreet,bundWestX,true);
  const mouths:GarageMouth[]=[
    {slot:[northExit,park],drive:[parkSide[parkSide.length-1],garageExit[garageExit.length-1]],entry:false},
    {slot:[signal,tail],drive:[garageEntry[0],southSide[0]],entry:true},
  ];
  return mouths;
}
