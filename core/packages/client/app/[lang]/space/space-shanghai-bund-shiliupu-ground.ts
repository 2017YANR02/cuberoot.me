import { between, length, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Members } from './space-shanghai-tower-members';
import { isShanghaiWalkway } from './space-shanghai-streets';
import { pavedEdge } from './space-shanghai-bund-shiliupu-edge';
import { lamps, northBeds } from './space-shanghai-bund-shiliupu-gardens';
import type { Shiliupu } from './space-shanghai-bund-shiliupu-kit';
import { gardenPlots, local, pavement, quay, shore } from './space-shanghai-bund-shiliupu-plan';

type Patch = { ring:Plan, zone:'deck'|'omit'|'slope'|'lawn'|'hedge', top?:number };
type Edge = { lo:number, hi:number, x:(z:number)=>number, patch:Patch };
const start=shore[0][1],end=shore[shore.length-1][1];

// Existing paths are independent 2 m strips at Y=-.64. Keep the actual
// square ends and openings in the paving, even at forks and short bends.
// The incline outside their edges meets the path without a kerb step.
function parcels(lots:Lot,roads:ShanghaiRoad[]) {
  const ids=new Set([1255099061,177925123,40301235,178493929,761403173,761403174,
    761660741,909084827,914661627,1007200354,1007200355,515758775,515758770,515758787]);
  const selected=roads.filter(r=>r.id && ids.has(r.id));
  const street=selected.filter(r=>r.name==='中山东二路').flatMap(r=>r.points)
    .sort((a,b)=>b[1]-a[1]).filter((p,i,all)=>!i || length(p,all[i-1])>.01);
  // End the carriageway side of the slab at the very same Z as the rail.
  const west=(z:number):Point=>{
    const i=street.findIndex(p=>p[1]<z);
    const a=street[i-1],b=street[i];
    return between(a,b,(z-a[1])/(b[1]-a[1]));
  };
  const rim=[...pavedEdge,west(end),...street.filter(p=>p[1]>start&&p[1]<end),west(start)];
  const plots:Patch[]=[{ring:rim,zone:'deck'}];
  const ramps:((p:Point)=>number)[]=[];
  for(const road of selected) {
    for(let i=1;i<road.points.length;i++) {
      const a=road.points[i-1], b=road.points[i],span=length(a,b);
      if(span<.01 || Math.max(a[1],b[1])<start-6 || Math.min(a[1],b[1])>end+6) continue;
      const c=(b[0]-a[0])/span, s=(b[1]-a[1])/span,r=road.width/2;
      const rect=(d:number):Plan=>{
        const point=(u:number,v:number):Point=>[a[0]+u*c-v*s,a[1]+u*s+v*c];
        return [point(-d,-r-d),point(span+d,-r-d),point(span+d,r+d),point(-d,r+d)];
      };
      plots.push({ring:rect(0),zone:'omit'});
      if(isShanghaiWalkway(road) && Math.max(a[1],b[1])>2297) {
        plots.push({ring:rect(1.78),zone:'slope'});
        ramps.push(([x,z])=>{
          const u=(x-a[0])*c+(z-a[1])*s, v=(z-a[1])*c-(x-a[0])*s;
          return Math.max(0,-u,u-span,Math.abs(v)-r)/1.78;
        });
      }
    }
  }
  for(const id of [515758765,515758786])
    plots.push({ring:lots.get('way/'+id)!.points.slice(0,-1),zone:'omit'});
  for(const {id,ring} of gardenPlots) {
    const hedge=id==='515758753'||id==='515758755';
    plots.push({ring,zone:hedge?'hedge':'lawn',top:hedge?quay+.84:quay+.14});
  }
  for(const ring of northBeds) plots.push({ring,zone:'lawn'});
  const grade=(p:Point)=>{
    const nominal=pavement(p[1]);
    if(p[1]<2298)return nominal;
    let scale=1;
    for(const ramp of ramps) scale=Math.min(scale,ramp(p));
    return .01+(nominal-.01)*scale;
  };
  return {plots,grade};
}

// Cut a set of ribbons at vertex heights AND pairwise crossings. Within
// each slab the edge ordering is fixed. No filled polygons under a road,
// planting bed or terminal, and the river can turn north at its return.
function grid(plots:Patch[]) {
  const edges:Edge[]=[];
  const cuts=new Set([start,2130,2298,2320,end]);
  for(const patch of plots) patch.ring.forEach(([x,z],i)=>{
    const [u,v]=patch.ring[(i+1)%patch.ring.length];
    if(z>start && z<end) cuts.add(z);
    const lo=Math.max(start,Math.min(z,v)),hi=Math.min(end,Math.max(z,v));
    if(hi-lo<1e-6) return;
    edges.push({lo,hi,patch,x:t=>x+(u-x)*(t-z)/(v-z)});
  });
  edges.sort((a,b)=>a.lo-b.lo);
  for(let i=0;i<edges.length;i++) {
    const a=edges[i];
    for(let j=i+1;j<edges.length && edges[j].lo<a.hi;j++) {
      const b=edges[j],z=b.lo,v=Math.min(a.hi,b.hi);
      const l=a.x(z)-b.x(z),r=a.x(v)-b.x(v);
      if(l*r<0) cuts.add(z+(v-z)*l/(l-r));
    }
  }
  return {edges,zs:[...cuts].sort((a,b)=>a-b).filter((z,i,x)=>!i||z-x[i-1]>.00008)};
}

export function stoneApron({m}:Shiliupu,lots:Lot,roads:ShanghaiRoad[]) {
  const {plots,grade}=parcels(lots,roads);
  const {edges,zs}=grid(plots);
  const height=(plot:Patch,p:Point)=>plot.top??(plot.zone==='lawn'?pavement(p[1])+.14:grade(p));
  type Bay={from:number,to:number,left:Edge,right:Edge,plot:Patch};
  type Curb={from:number,to:number,edge:Edge,plot:Patch,orient:boolean};
  const bays:Bay[]=[],curbs:Curb[]=[];
  const lastBay=new Map<Edge,Bay>(), lastCurb=new Map<Edge,Curb>();
  const canJoin=(z:number)=>z!==2130 && z!==2298 && z!==2320;
  const collect=(from:number,to:number,edges:Edge[])=>{
    const mid=(from+to)*.5;
    const active=new Set<Patch>();
    let left:Edge|undefined;
    const visible=()=>{
      if(!active.has(plots[0])) return;
      let zone=plots[0];
      for(const p of active) {
        if(p.zone==='omit') return;
        if(p.zone==='lawn'||p.zone==='hedge') zone=p;
      }
      return zone;
    };
    for(let i=0;i<edges.length;i++) {
      const right=edges[i],plot=visible();
      // Coalesce cells cut only by an unrelated feature on the far side
      // of the street. Retain the seams at the actual changes of grade.
      if(plot&&left&&right.x(mid)-left.x(mid)>.0001) {
        const last=lastBay.get(left);
        if(last && last.right===right && last.plot===plot && last.to===from &&
          canJoin(from) && (to-last.from<8 || plot!==plots[0])) last.to=to;
        else {
          const bay={from,to,left,right,plot};
          bays.push(bay);
          lastBay.set(left,bay);
        }
      }
      let omit=false;
      // Joined OSM outlines can describe both sides of the same kerb.
      do {
        const patch=edges[i].patch;
        if(patch.zone==='omit') omit=true;
        if(active.has(patch)) active.delete(patch); else active.add(patch);
        if(i+1===edges.length || edges[i+1].x(mid)-right.x(mid)>.00001) break;
        i++;
      } while(i<edges.length);
      const next=visible();
      if(plot!==next) {
        const bed=[plot,next].find(p=>p && (p.zone==='hedge'||p.zone==='lawn'));
        if(bed||omit) {
          const top=bed??plots[0], orient=plot===top;
          const last=lastCurb.get(right);
          if(last && last.to===from && last.plot===top && last.orient===orient && canJoin(from)) last.to=to;
          else {
            const curb={from,to,edge:right,plot:top,orient};
            curbs.push(curb);
            lastCurb.set(right,curb);
          }
        }
      }
      left=right;
    }
  };
  let first=0;
  for(let i=1;i<zs.length;i++) {
    const mid=(zs[i-1]+zs[i])*.5;
    while(first<edges.length && edges[first].hi<=mid) ++first;
    const active:Edge[]=[];
    for(let j=first;j<edges.length&&edges[j].lo<mid;j++) if(edges[j].hi>mid) active.push(edges[j]);
    collect(zs[i-1],zs[i],active.sort((a,b)=>a.x(mid)-b.x(mid)));
  }
  for(const {from,to,plot,left,right} of bays) {
    const a:Point=[right.x(from),from], b:Point=[left.x(from),from];
    const d:Point=[right.x(to),to], c:Point=[left.x(to),to];
    const A=local(a,height(plot,a)),B=local(b,height(plot,b));
    const C=local(c,height(plot,c)),D=local(d,height(plot,d));
    const turf=plot.zone!=='deck';
    const material=turf?(plot.zone==='hedge'?m.hedge:m.sward):m.flags;
    const middle=between(a,c,.5);
    const light=turf?undefined:lamps.reduce((p,q)=>length(middle,p)<length(middle,q)?p:q);
    const st=([x,z]:Point):Point=>light?
      [.701*(x-light[0])+.713*(z-light[1]),.85+.713*(x-light[0])-.701*(z-light[1])]:
      [x+650,z-2440];
    if(a[0]-b[0]>.00009) material.triangle(A,B,C,...st(a),...st(b),...st(c));
    if(d[0]-c[0]>.00009) material.triangle(A,C,D,...st(a),...st(c),...st(d));
  }
  for(const {edge,plot,from,to,orient} of curbs) {
    const a:Point=[edge.x(from),from],b:Point=[edge.x(to),to];
    const A=orient?a:b, B=orient?b:a;
    const wall=(material:Members,bottom:number,cap:number)=>{
      const h=(p:Point,offset:number)=>local(p,offset===-1?-.19:height(plot,p)+offset);
      material.quad(h(A,bottom),h(A,cap),h(B,cap),h(B,bottom),0,bottom,length(a,b),cap);
    };
    if(plot.zone==='hedge') {wall(m.border,-1,-.68);wall(m.hedge,-.68,0);}
    else wall(m.stone,-1,0);
  }
}
