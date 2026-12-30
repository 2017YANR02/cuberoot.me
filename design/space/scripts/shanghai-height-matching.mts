// Compare in the project's local metre plane, never by nearest centroid.
// Include all map outlines in both directions, even protected ones, so a
// nearby generic shell cannot inherit a landmark or a neighbouring roof.
import assert from 'node:assert/strict';
import { footprintHeights, heightRaster, type Point } from './shanghai-height-sources.mts';

// JSON does not preserve signed zero. Keep in-memory and persisted audits equal.
export const round=(n:number,digits=1)=>Number(n.toFixed(digits))+0;
export type Box={x:number,z:number,X:number,Z:number};
type Shape=ReturnType<typeof shape>;
export const intersects=(a:Box,b:Box,pad=0)=>a.x<b.X+pad && a.X>b.x-pad && a.z<b.Z+pad && a.Z>b.z-pad;
export function shape(rings:Point[][]) {
  let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity,area=0;
  for(const [index,ring] of rings.entries()) {
    assert.deepEqual(ring.at(-1),ring[0]);
    let twice=0;
    for(let i=1;i<ring.length;i++) {
      const [u,v]=ring[i],[a,b]=ring[i-1];
      x=Math.min(x,u); z=Math.min(z,v); X=Math.max(X,u); Z=Math.max(Z,v);
      twice+=a*v-b*u;
    }
    area+=(index===0?1:-1)*Math.abs(twice)/2;
  }
  return {rings,x,z,X,Z,area,cx:(x+X)/2,cz:(z+Z)/2};
}

export function spatialIndex<T extends Box>(items:T[]) {
  const cells=new Map<number,T[]>();
  function each(s:Box,fn:(k:number)=>void) {
    for(let x=Math.floor(s.x/80);x<=s.X/80;x++)
      for(let z=Math.floor(s.z/80);z<=s.Z/80;z++)fn(10000*x+z);
  }
  for(const item of items)each(item,k=>{
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k)!.push(item);
  });
  return (s:Box,pad=0)=>{
    const hits=new Set<T>();
    each({x:s.x-pad,z:s.z-pad,X:s.X+pad,Z:s.Z+pad},k=>{
      for(const item of cells.get(k)??[])if(intersects(s,item,pad))hits.add(item);
    });
    return hits;
  };
}

function cuts(rings:Point[][],z:number) {
  const xs:number[]=[];
  for(const r of rings)for(let i=1;i<r.length;i++) {
    const a=r[i-1],b=r[i];
    if((a[1]>z)!==(b[1]>z))xs.push(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));
  }
  assert.equal(xs.length%2,0);
  return xs.sort((a,b)=>a-b);
}

// Between vertex and edge-crossing ordinates, the common width of two
// simple polygon sections is linear. Integrate once at each strip midpoint.
// This also handles concavity and holes without counting empty courtyards.
export function overlap(a:Shape,b:Shape) {
  if(!intersects(a,b))return 0;
  const lo=Math.max(a.z,b.z),hi=Math.min(a.Z,b.Z),breaks=new Set([lo,hi]);
  for(const ring of [...a.rings,...b.rings])for(const [,z] of ring)if(z>lo&&z<hi)breaks.add(z);
  for(const r of a.rings)for(let i=1;i<r.length;i++) {
    const [x,z]=r[i-1],dx=r[i][0]-x,dz=r[i][1]-z;
    if(!dz)continue;
    for(const s of b.rings)for(let j=1;j<s.length;j++) {
      const [u,v]=s[j-1],du=s[j][0]-u,dv=s[j][1]-v;
      const det=dx*dv-du*dz;
      if(!dv || !det)continue;
      const t=((u-x)*dv-(v-z)*du)/det,w=((u-x)*dz-(v-z)*dx)/det;
      if(t>0 && t<1 && w>0 && w<1)breaks.add(z+t*dz);
    }
  }
  const zs=[...breaks].sort((a,b)=>a-b);
  let sum=0;
  for(let k=1;k<zs.length;k++) {
    const delta=zs[k]-zs[k-1];
    if(delta<1e-8)continue;
    const z=(zs[k]+zs[k-1])/2,xs=cuts(a.rings,z),ys=cuts(b.rings,z);
    let i=0,j=0;
    while(i<xs.length && j<ys.length) {
      sum+=delta*Math.max(0,Math.min(xs[i+1],ys[j+1])-Math.max(xs[i],ys[j]));
      if(xs[i+1]<ys[j+1])i+=2;
      else j+=2;
    }
  }
  return Math.max(0,Math.min(sum,a.area,b.area));
}

function rasterEvidence(a:Shape,raster:Awaited<ReturnType<typeof heightRaster>>) {
  const r=shape(a.rings.map(path=>path.map(raster.cell)));
  let cells=0;
  const values:number[]=[];
  for(let j=Math.floor(r.z);j<=r.Z;j++) {
    const bounds=cuts(r.rings,j+.5);
    for(let k=0;k<bounds.length;k+=2)for(let i=Math.ceil(bounds[k]-.5);i+.5<bounds[k+1];i++) {
      cells++;
      const h=raster.height(i,j);
      if(h>0 && h<700)values.push(h);
    }
  }
  values.sort((a,b)=>a-b);
  const valid=values.length,median=valid?(values[Math.floor(valid/2)]+values[Math.floor((valid-1)/2)])/2:null;
  return {cells,valid,median:median===null?null:round(median),usableContext:valid>=2 && valid>=.6*cells};
}

// Same polygon regardless of winding or first vertex. Coordinates are already
// rounded to centimetres, much finer than the underlying observation grid.
function key(ring:Point[]) {
  const p=ring.slice(0,-1).map(v=>v.join(','));
  let k=0;
  for(let i=1;i<p.length;i++)if(p[i]<p[k])k=i;
  const path=[...p.slice(k),...p.slice(0,k)];
  return path[1]<path.at(-1)!?path.join(';'):[path[0],...path.slice(1).reverse()].join(';');
}

type Target=Shape & {height:number,grid:number,record:number,best:number,second:number};
export async function matchHeights(dir:string,watched:Map<string,string>,bounds:number[],origin:Point,buildings:Shape[]) {
  const raster=await heightRaster(dir,watched,origin);
  const seen=new Map<string,Target>();
  let clipped=0,duplicates=0,tiny=0;
  for await(const {grid,record,height,ring} of footprintHeights(dir,watched,bounds,origin)) {
    clipped++;
    const box=shape([ring]);
    if(box.area<10) { tiny++; continue; }
    const sig=key(ring),existing=seen.get(sig);
    if(existing) {
      assert.equal(existing.height,height,'Repeated external footprint has conflicting heights');
      duplicates++;
      continue;
    }
    seen.set(sig,{...box,grid,record,height,best:0,second:0});
  }
  const stats={clipped,tiny,duplicates,distinct:seen.size};
  const find=spatialIndex([...seen.values()]);
  seen.clear();
  const matches=buildings.map(a=>{
    const options=[];
    for(const b of find(a)) {
      const ar=overlap(a,b);
      if(ar<=0)continue;
      const iou=ar/(a.area+b.area-ar);
      if(iou>b.best) { b.second=b.best; b.best=iou; }
      else if(iou>b.second)b.second=iou;
      options.push({b,iou,cover:ar/a.area,part:ar/b.area});
    }
    options.sort((a,b)=>b.iou-a.iou);
    return {a,raster:rasterEvidence(a,raster),options};
  });
  const evidence=matches.map(({a,raster,options})=>{
    const [first,second]=options;
    if(!first)return {raster,footprint:null,matchIssues:['no-positive-overlap']};
    const {b,iou,cover,part}=first;
    const margin=Math.min(iou-(second?.iou??0),iou===b.best?iou-b.second:iou-b.best);
    const offset=Math.hypot(a.cx-b.cx,a.cz-b.cz);
    // Record eligibility before rounding: a displayed 0.45 can be just
    // below the minimum IoU. A negative margin means the roof is closer
    // to another map outline, rather than simply an inconclusive tie.
    const matchIssues:string[]=[];
    if(iou<.45)matchIssues.push('low-iou');
    if(cover<.55)matchIssues.push('low-osm-coverage');
    if(part<.55)matchIssues.push('low-source-coverage');
    if(margin<.15)matchIssues.push(margin<0?'other-stronger-outline':'close-runner-up');
    if(offset>8)matchIssues.push('center-offset');
    const confidence=matchIssues.length?null:
      iou>=.6 && margin>=.25 && Math.min(cover,part)>=.7 && offset<=6?'high':'medium';
    return {raster,matchIssues,footprint:{
      grid:b.grid,record:b.record,height:round(b.height),confidence,
      iou:round(iou,5),osmCoverage:round(cover,5),sourceCoverage:round(part,5),
      margin:round(margin,5),centerOffsetM:round(offset,2),
    }};
  });
  return {stats,receipt:raster.receipt,evidence};
}
