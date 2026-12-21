import * as THREE from 'three';
import { ShanghaiTraffic } from './space-shanghai-traffic';
import { avenueTree } from './space-shanghai-avenue';
import { between, front, type Plan, type Point } from './space-shanghai-block';
import type { CivicWorks } from './space-shanghai-civic';
import { shrub, slattedSeat } from './space-shanghai-furnishing';
import type { Vec3 } from './space-state';
import { lift, member, spanDeck } from './space-shanghai-walkway';
import arrivals from './space-shanghai-arrivals-plan.json';
import promenade from './space-shanghai-promenade-plan.json';

const paint: Record<string,number> = {
  'pearl-white':0xe3e2df, white:0xeeeeeb, ivory:0xdcd5c7, 'silver-grey':0x929b9e,
  slate:0x515b66, 'deep-blue':0x1d2c49, graphite:0x353941, black:0x171c23,
};

type Vehicle = [number,number,number,...Point,number,number,number,string];

// Use the street traffic body with the lights switched off under the park.
// These parked cars are part of the court, never part of the moving stream.
export function arrivalCourts({g,finish}: CivicWorks) {
  const { template,body }=ShanghaiTraffic.carTemplate((c,m,r,i)=>finish('car '+c.toString(16),c,m,r,i&&Math.min(i,.052)));
  const paints=new Map<string,THREE.Material>();
  for(const [x,y,z,dx,dz,w,h,l,colour] of arrivals.cars as Vehicle[]) {
    if(!paints.has(colour)) paints.set(colour,finish(colour,paint[colour],.55,.29,.07));
    const angle=Math.atan2(dx,dz);
    for(const obj of template.children) {
      const part=obj as THREE.Mesh<THREE.BufferGeometry,THREE.Material>;
      const geometry=part.geometry.clone().scale(w/1.917,h/1.485,l/4.74).rotateY(angle);
      g.add(geometry,part.material===body?paints.get(colour)!:part.material,[x,y,z]);
    }
  }
  for(const obj of template.children)(obj as THREE.Mesh).geometry.dispose();
  body.dispose();
}

function island(site:CivicWorks) {
  const {g,surface}=site;
  const edge=promenade.decks[0][3] as number[];
  const ring:Plan=[];
  const centre:Point=[-5.9,-16.2];
  for(let i=0;i<edge.length;i+=3)ring.push([edge[i],edge[i+2]]);
  // Extend the lawn under the spiral, leaving light wells on both sides
  // of the exposed footings. Curved borders repeat around the lower walk.
  const turf=ring.map(p=>between(centre,p,1.52));
  g.extrude({points:turf},-.48,.618,surface('dark-turf'));
  const band=(i:number,f:number,w:number) => between(centre,ring[i],f+w*Math.sin(i*.185));
  for(const [a,b] of [[.773,.864],[.592,.721]]) {
    const outer=ring.map((_,i)=>band(i,a,.057)), inner=ring.map((_,i)=>band(i,b,.059));
    g.extrude({points:[...outer,...inner.reverse()]},.122,a>.7?.362:.217,surface(a>.7?'low-shrub':'scarlet-begonia'));
    for(let i=0;i<ring.length;i++) for(let j=0;j<3;j++) {
      const p=between(outer[i],outer[Math.min(outer.length-1,i+1)],j/3);
      const q=between(centre,p,1.063+.039*Math.sin(j*6.74+i*1.83));
      const radius=.431+.125*Math.cos(3.22*i+j);
      shrub(site,q,a>.7?.537:.329,radius,a>.7?'boxwood':j===0?'carmine-begonia':'red-geranium');
    }
  }
  for(const [x,z,h,r] of [[-11.5,-13.33,7.262,3.28],[-2.91,-15.4,5.432,2.644],[-5.41,-23.392,7.756,3.441],
    [-12.247,-19.417,4.328,2.161],[-8.617,-7.994,4.443,1.843],[-1.11,-20.637,2.416,1.338]]) {
    avenueTree(g,[x,.134,z,1.944,h,r,r*.93,x,0],surface('bark'),surface('maple-leaves'));
  }
}

export function skyGarden(site:CivicWorks) {
  const {g,surface}=site;
  island(site);
  median(site);
  let row=0;
  for (const [name,y,,points] of promenade.slabs as [string,number,number,number[]][]) {
    if(name!=='low-shrub')continue;
    const k=row++;
    const front:Point=[points[0],points[1]],end:Point=[points[2],points[3]];
    const far:Point=[[17.649,21.151,24.217,28.761][k],[.55,16.914,25.184,31.911][k]];
    const start=between(front,end,.5);
    const n= k===0?2:4;
    for(let i=0;i<n;i++) {
      const [x,z]=between(start,far,(i+.77)/n);
      const h=3.156+.974*Math.cos(i*5.499+k);
      const r=1.416+.428*Math.sin(i*4.432+k*1.664);
      avenueTree(g,[x,y,z,1.491,h,r,r*.849,i*2.8,1],surface('bark'),surface(k%2?'maple-leaves':'privet-leaves'));
    }
    const point=(i:number):Point=>[points[i],points[i+1]];
    for(let j=0;j<points.length;j+=2) {
      const a=point(j), b=point((j+2)%points.length);
      const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.68);
      for(let i=0;i<count;i++) {
        const p=between(between(a,b,(i+.5)/count),between(start,far,.47),.058);
        shrub(site,p,y+.116,.431+.079*Math.cos(i*7.9),j===0?'golden-boxwood':'boxwood');
      }
      if(j>0)member(g,surface('warm-led'),[a[0],y-.131,a[1]],[b[0],y-.131,b[1]],.048,.051);
    }
  }
}

// The outer viaducts separate above the ferry square. Follow their actual
// inner edges, with two short cross-ties preserving daylight to the plaza.
function median(site:CivicWorks) {
  const {g,surface}=site;
  const main=promenade.decks.filter(d=>d[0]==='white-steel-girder'&&(d[2] as number[]).length===324);
  const [cycle]=promenade.decks.filter(d=>d[0]==='graphite-asphalt'&&(d[2] as number[]).length===324);
  const [run]=promenade.decks.filter(d=>d[0]==='oxide-red'&&(d[2] as number[]).length===324);
  const point=(row:number[],i:number):Vec3=>[row[3*i],row[3*i+1],row[3*i+2]];
  const lateral=(a:Vec3,b:Vec3,q:number):Vec3=>new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),q).toArray();
  const edges=(i:number)=>[point(cycle[3] as number[],i),point(run[2] as number[],i)];
  const kerb=surface('silver-aluminium'),green=surface('boxwood'),luminaire=surface('warm-led');
  const sections=[
    [10,15,.5,.263],[18,26,.5,.318],[42,50,.5,.293],
    [51,79,.214,.151],[51,79,.868,.083],[80,87,.54,.314],[90,97,.455,.286],
  ];
  for(const [lo,hi,c,w] of sections) {
    const band=(k:number,h:number)=>Array.from({length:hi-lo+1},(_,j)=>{
      const [a,b]=edges(lo+j);
      const depth=w*(.32+.68*Math.sin(Math.PI*j/(hi-lo))**.52);
      return lift(lateral(a,b,c+k*depth),h);
    });
    spanDeck(g,kerb,band(-1,.251),band(1,.251),.313);
    spanDeck(g,green,band(-.891,.314),band(.891,.314),.098);
    const a=band(-.781,.317),b=band(.781,.317);
    for(let j=1;j<a.length;j++) {
      const len=Math.hypot(a[j-1][0]-a[j][0],a[j-1][2]-a[j][2]);
      if(len<.055)continue;
      for(let k=0;k<len/.359;k++){
        const l=lateral(a[j-1],a[j],k*.359/len),r=lateral(b[j-1],b[j],k*.359/len);
        const [x,y,z]=lateral(l,r,.51+.252*Math.sin(j*8.41+k*8.8));
        shrub(site,[x,z],y+.095,.292+.119*Math.sin(5.38*j+k*4.32),k%4===0?'golden-boxwood':'boxwood');
        for(let m=0;m<3;m++) {
          const angle=m*2.011+k*1.287,dx=Math.cos(angle),dz=Math.sin(angle);
          const p:Vec3=[x+dx*.127,y,z+dz*.133];
          const q:Vec3=[x+dx*.233,y+.389+.217*Math.sin(j*4.318+m),z+dz*.213];
          member(g,green,p,q,.021);
          member(g,surface('cream-stone'),q,lift(q,.104),.036);
        }
      }
    }
  }
  for(const [lo,hi] of [[59,62],[70,72]]) {
    const edge=(row:number[])=>Array.from({length:hi-lo+1},(_,j)=>lift(point(row,lo+j),.078));
    const a=edge(main[0][3] as number[]),b=edge(main[1][2] as number[]);
    spanDeck(g,surface('warm-terrazzo'),a,b,.417);
    for(const i of [0,hi-lo]) {
      const p=a[i],q=b[i];
      const face=front([p[0],p[2]],[q[0],q[2]]);
      slattedSeat(site,face,2.836,p[1],i===0?.419:-.429);
    }
    member(g,luminaire,lift(a[0],-.216),lift(b[0],-.216),.067);
  }
  for(const [i,j] of [[15,18],[39,41],[87,90]]) {
    const m=(k:number)=>lateral(edges(k)[0],edges(k)[1],.51);
    const a=m(i),b=m(j),f=front([a[0],a[2]],[b[0],b[2]]);
    slattedSeat(site,f,Math.min(3.613,Math.hypot(a[0]-b[0],a[2]-b[2])*.814),(a[1]+b[1])/2,.052);
  }
}
