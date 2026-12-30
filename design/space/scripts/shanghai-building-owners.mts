// Offline only. Match exact triangles with the existing candidate audit.
// Supplementary vertex checks provide model evidence but never authorize edits.
import assert from 'node:assert/strict';
import { closeSync, openSync, readSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { checkFootprints, footprintIds, readGltfJson } from './shanghai-stream-manifest.mjs';
import { reviewBatchedBuildings } from './shanghai-candidate-footprints.mjs';
import { round, type Box } from './shanghai-height-matching.mts';
import type { MapPolygon, Point } from './shanghai-height-sources.mts';

const require=createRequire(resolve(import.meta.dirname,'../../../core/packages/client/package.json'));
const {Box3,Vector3,Matrix4,Quaternion}=require('three');
const {Footprints}=require('./app/[lang]/space/space-shanghai-footprints.ts');
export const seedOf=(id:string)=>[...id].reduce((h,c)=>(h*31+c.charCodeAt(0))%9973,0);
type Triangle={firstTriangle:number,triangleCount:number};
type Exact={meshId:string,id:string,heightSource:string,triangleRanges:Triangle[]};
type Site={id:string,footprints:string[],sourceSha256:string,name:string,evidence:{
  photoReference:boolean|null,estimated:boolean|null,references?:string[],bank?:{source:string}}};
type Envelope=Box & {bottomM:number,topM:number};
type Owner={id:string,owner:string,attachments:{id:string,role:string}[],polygons:unknown[]};
type Manifest={sites:Site[],footprints:Owner[],authoritativeVisualSource:{glb:{sha256:string}}};
type Doc=ReturnType<typeof readGltfJson>;

// These models predate spaceFootprints. Use the same exclusion predicate as
// space-shanghai.ts, the IDs in space-shanghai-{architecture,tomson-garden,
// lujiazui}.ts, and the explicit subtraction in refine_jin_mao_podium.py.
// A matching region protects the whole site; it cannot assign a part height.
function legacySite(p:MapPolygon) {
  const towers:[number,number,number,string,string][]=[
    [-365,1280,78,'root/133','Oriental Pearl'],
    [206,1982,70,'root/132/2','Shanghai Tower'],
    [371,1871,63,'root/132/1','Shanghai World Financial Center'],
    [218,1796,51,'root/132/0','Jin Mao Tower'],
  ];
  for(const [x,z,r,id,name] of towers)if(p.points.every(([u,v])=>Math.hypot(u-x,v-z)<r))
    return {id,name,rule:'space-shanghai.ts/landmarks'};
  const sources:[string,string,string,string[]][]=[
    ['root/147/4','Fairmont Peace Hotel','architecture',['relation/2376366']],
    ['root/147/5','Shanghai Customs House','architecture',[178407318,178407323,178407326,178407328,178407330,178407333].map(n=>'way/'+n)],
    ['root/147/6','HSBC Building Bund','architecture',['relation/2380996']],
    ['root/147/7','Tomson Riviera podium and garden','tomson-garden',[396,397,398,399,400].map(n=>'way/964405'+n)],
    ['authored/alibaba-xuhui-x','Alibaba X Art Tower','lujiazui',['way/863990764']],
    ['authored/alibaba-xuhui-y','Alibaba Xuhui Y campus','lujiazui',['way/792384120']],
    ['authored/alibaba-xuhui-z','Alibaba Z SOM design','lujiazui',[745277169,745277170,745277171,792384114,792384115].map(n=>'way/'+n)],
  ];
  for(const [id,name,source,ids] of sources)if(ids.includes(p.id))return {id,name,rule:'space-shanghai-'+source+'.ts'};
  const i=['relation/12966760','relation/12966761','way/964405391','way/964405392'].indexOf(p.id);
  if(i>=0)return {id:'root/147/'+i,name:'Tomson Riviera '+p.id,rule:'GLB spaceName'};
  if(p.id==='way/167061959')return {id:'root/132/0',name:'Jin Mao Tower',rule:'refine_jin_mao_podium.py'};
}

function siteBounds(doc:Doc,sites:Map<string,Site>) {
  const bounds=new Map<string,Envelope>();
  function visit(index:number,parent:InstanceType<typeof Matrix4>) {
    const node=doc.nodes[index],extras=node.extras,id=extras.spaceId;
    const world=new Matrix4();
    if(node.matrix)world.fromArray(node.matrix);
    else world.compose(new Vector3(...(node.translation??[])),new Quaternion(...(node.rotation??[])),new Vector3(...(node.scale??[1,1,1])));
    world.premultiply(parent);
    const box=new Box3();
    if(node.mesh!==undefined)for(const {attributes} of doc.meshes[node.mesh].primitives) {
      const {min,max}=doc.accessors[attributes.POSITION];
      box.union(new Box3(new Vector3(...min),new Vector3(...max)).applyMatrix4(world));
    }
    for(const child of node.children??[])box.union(visit(child,world));
    if(sites.has(id)) {
      assert.deepEqual(footprintIds(extras),sites.get(id)!.footprints);
      assert(!bounds.has(id) && extras.spaceVisible!==false,'Unavailable site '+id);
      if(!box.isEmpty())bounds.set(id,{x:box.min.x,z:box.min.z,X:box.max.x,Z:box.max.z,
        bottomM:round(box.min.y,3),topM:round(box.max.y,3)});
    }
    return box;
  }
  for(const i of doc.scenes[doc.scene].nodes)visit(i,new Matrix4());
  return bounds;
}

function* batches(path:string,doc:Doc) {
  const fd=openSync(path,'r');
  try {
    const header=Buffer.alloc(20);
    assert.equal(readSync(fd,header,0,20,0),20);
    const offset=28+header.readUInt32LE(12);
    function load(index:number,indices=false) {
      const a=doc.accessors[index],view=doc.bufferViews[a.bufferView],skip=a.byteOffset??0;
      const Type=indices?({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array} as const)[a.componentType as 5121|5123|5125]:Float32Array;
      assert(Type && (indices?a.type==='SCALAR':a.type==='VEC3' && a.componentType===5126));
      assert(!a.sparse && !a.normalized && !view.extensions);
      const stride=indices?Type.BYTES_PER_ELEMENT:12;
      assert((view.byteStride??stride)===stride && view.buffer===0 && stride*a.count+skip<=view.byteLength);
      const buf=Buffer.alloc(stride*a.count);
      assert.equal(readSync(fd,buf,0,buf.length,offset+(view.byteOffset??0)+skip),buf.length);
      return new Type(buf.buffer,buf.byteOffset,(indices?1:3)*a.count);
    }
    const root=doc.scenes[doc.scene].nodes.map((i:number)=>doc.nodes[i]).find((v:{extras:{spaceId:string}})=>v.extras.spaceId==='root');
    const identity=(v:Record<string,unknown>)=>!v.matrix && !v.translation && !v.rotation && !v.scale && !v.skin;
    assert(identity(root));
    for(const n of root.children) {
      const node=doc.nodes[n];
      if(node.mesh===undefined || !identity(node) || node.extras.spaceVisible===false)continue;
      const primitives=doc.meshes[node.mesh].primitives;
      if(primitives.length!==1)continue;
      const attrs=primitives[0].attributes;
      if(attrs._BUILDINGDATA===undefined)continue;
      assert((primitives[0].mode??4)===4 && !primitives[0].targets?.length);
      const data=load(attrs._BUILDINGDATA),pos=load(attrs.POSITION),index=load(primitives[0].indices,true);
      assert(index.length%3===0 && data.length===pos.length);
      yield {meshId:node.extras.spaceId as string,data,pos,index};
    }
  } finally { closeSync(fd); }
}

// Read the Y extent directly from the already identified GLB triangles.
// For holes, repeated relation IDs and different rounding, require both
// triangles of every perimeter wall. Keep these boundary matches read-only.
function measureModels(path:string,doc:Doc,verified:Exact[],polygons:MapPolygon[]) {
  function extent(meshId:string,bottom:number,top:number) {
    assert(Number.isFinite(bottom) && Number.isFinite(top) && top>bottom);
    return {meshId,bottomM:round(bottom,4),topM:round(top,4),glbHeightM:round(top-bottom,4)};
  }
  type Hit=ReturnType<typeof extent>;
  const hits=new Map<MapPolygon,Hit>();
  const exact=new Map<string,Hit>(),byMesh=Object.groupBy(verified,v=>v.meshId);
  const wanted=new Map<number,MapPolygon[]>();
  const key=([x,z]:Point)=>Math.fround(x)+','+Math.fround(z);
  const edge=(a:string,b:string)=>a<b?a+';'+b:b+';'+a;
  const perimeter=new Map<MapPolygon,Set<string>>();
  for(const p of polygons)if(p.height>p.minHeight) {
    const seed=seedOf(p.id);
    if(!wanted.has(seed))wanted.set(seed,[]);
    wanted.get(seed)!.push(p);
    const sides=new Set<string>();
    for(const r of [p.points,...p.holes??[]])
      for(let i=1;i<r.length;i++)sides.add(edge(key(r[i-1]),key(r[i])));
    assert(sides.size);
    perimeter.set(p,sides);
  }
  for(const {meshId,data,pos,index} of batches(path,doc)) {
    for(const shell of byMesh[meshId]??[]) {
      let bottom=Infinity,top=-Infinity;
      for(const {firstTriangle,triangleCount} of shell.triangleRanges)
        for(let i=3*firstTriangle;i<3*(firstTriangle+triangleCount);i++) {
          const y=pos[3*index[i]+1];
          bottom=Math.min(bottom,y);
          top=Math.max(top,y);
        }
      exact.set(shell.id,extent(meshId,bottom,top));
    }
    const found=new Map<MapPolygon,{edges:Set<string>,bottom:number,top:number}>();
    for(let j=0;j<index.length;j+=3) {
      const i=3*index[j];
      const candidates=wanted.get(data[i]);
      if(!candidates)continue;
      const triangle=[i,3*index[j+1],3*index[j+2]];
      if(!triangle.every(k=>data[k]===data[i] && data[k+1]===data[i+1] && data[k+2]===data[i+2]))continue;
      const xy=[...new Set(triangle.map(k=>key([pos[k],pos[k+2]])))];
      if(xy.length!==2)continue;
      for(const p of candidates) {
        const top=p.height-.65,base=p.minHeight-.65;
        if(Math.abs(data[i+1]-(top-base))>.001 || Math.abs(data[i+2]-base)>.001)continue;
        const onTop=triangle.filter(k=>Math.abs(pos[k+1]-top)<.001).length;
        if(!onTop || onTop===3 || triangle.filter(k=>Math.abs(pos[k+1]-base)<.001).length!==3-onTop)continue;
        const side=edge(xy[0],xy[1]);
        if(!perimeter.get(p)!.has(side))continue;
        if(!found.has(p))found.set(p,{edges:new Set(),bottom:Infinity,top:-Infinity});
        const match=found.get(p)!;
        match.edges.add(onTop+side);
        for(const k of triangle) {
          match.bottom=Math.min(match.bottom,pos[k+1]);
          match.top=Math.max(match.top,pos[k+1]);
        }
      }
    }
    for(const [p,{edges,bottom,top}] of found)if(edges.size===2*perimeter.get(p)!.size) {
      assert(!hits.has(p),'Duplicate boundary match '+p.id);
      hits.set(p,extent(meshId,bottom,top));
    }
  }
  assert.equal(exact.size,verified.length);
  return {extras:hits,measured:exact};
}

export function models(path:string,manifest:Manifest,polygons:MapPolygon[]) {
  const doc=readGltfJson(path),buildings=polygons.filter(p=>p.kind==='building');
  const sites=new Map(manifest.sites.map(s=>[s.id,s]));
  for(const s of sites.values())assert.equal(s.sourceSha256,manifest.authoritativeVisualSource.glb.sha256);
  assert.deepEqual(checkFootprints(manifest.sites,polygons),manifest.footprints);
  const claimed=new Map(manifest.footprints.map(o=>[o.id,o]));
  const bounds=siteBounds(doc,sites);
  const verified:Exact[]=reviewBatchedBuildings(path,doc,polygons,new Set(buildings.map(p=>p.id)),Footprints);
  const exact=new Map(verified.map(t=>[t.id,t]));
  assert.equal(verified.length,exact.size);
  const {extras,measured}=measureModels(path,doc,verified,buildings.filter(p=>!exact.has(p.id) && !claimed.has(p.id)));
  const evidence=buildings.map(p=>{
    const direct=claimed.get(p.id),legacy=direct?undefined:legacySite(p),owner=direct?.owner??legacy?.id;
    if(owner) {
      const site=sites.get(owner),box=bounds.get(owner);
      assert(site && box && !exact.has(p.id) && !extras.has(p),'Ambiguous site ownership '+p.id);
      if(legacy)assert.equal(site.name,legacy.name);
      const {photoReference,estimated,bank,references}=site.evidence;
      return {kind:direct?'declared-site':'legacy-site',site:owner,siteName:site.name,
        rule:legacy?.rule??'GLB footprint',attachments:direct?.attachments,
        groupEnvelopeM:[box.bottomM,box.topM],photoMention:photoReference,
        estimated,source:bank?.source,references};
    }
    const mesh=exact.get(p.id);
    if(mesh) {
      assert.equal(mesh.heightSource,p.heightSource);
      const {meshId,bottomM,topM,glbHeightM}=measured.get(p.id)!;
      assert(Math.abs(glbHeightM-p.height)<.001,'Height mismatch '+p.id);
      return {kind:'verified-shell',meshId,bottomM,topM,glbHeightM,triangleRanges:mesh.triangleRanges};
    }
    const extra=extras.get(p);
    if(extra) {
      assert(Math.abs(extra.glbHeightM-(p.height-p.minHeight))<.001,'Wall height mismatch '+p.id);
      return {kind:'verified-boundary',...extra};
    }
    return {kind:p.height<=p.minHeight?'zero-height':'unresolved'};
  });
  return {bounds,evidence};
}

export type CheckedShell={id:string,meshId:string,mapIndex:number,areaM2:number,seed:number,triangleRanges:Triangle[]};

// A re-export may change face order and the last bit of an elevation. Bind
// the check to XZ first. Never pre-filter by the new height: that would hide
// a duplicate old shell if both had been exported at the same position.
export function verifyShells(path:string,polygons:MapPolygon[],selection:CheckedShell[]) {
  const doc=readGltfJson(path),runs=new Set<string>();
  const key=(x:number,z:number)=>Math.fround(x)+','+Math.fround(z);
  const checks=selection.map(s=>{
    const p=polygons[s.mapIndex];
    assert(s.id===p.id && !p.holes?.length && p.minHeight===0 && s.seed===seedOf(s.id));
    const points=p.points.slice(0,-1);
    const vertices=new Map(points.map(([x,z],i)=>[key(x,z),i]));
    assert.equal(vertices.size,points.length,'Degenerate boundary '+p.id);
    const twice=points.reduce((sum,[x,z],k)=>{
      const [u,v]=points[(k+1)%points.length];
      return sum+Math.fround(x)*Math.fround(v)-Math.fround(z)*Math.fround(u);
    },0);
    return {s,p,vertices,twice,wall:new Set<string>(),top:0,bottom:0,minY:Infinity,maxY:-Infinity,
      triangleRanges:[] as Triangle[],triangles:0};
  });
  const bySeed=Object.groupBy(checks,t=>t.s.seed);
  for(const {meshId,data,pos,index} of batches(path,doc)) {
    assert(!runs.has(meshId));
    runs.add(meshId);
    for(let j=0;j<index.length;j+=3) {
      const pending=bySeed[data[3*index[j]]];
      if(!pending)continue;
      const tri=[3*index[j],3*index[j+1],3*index[j+2]];
      const xyz=tri.map(k=>key(pos[k],pos[k+2]));
      for(const c of pending) {
        if(!xyz.every(v=>c.vertices.has(v)))continue;
        const {p,s}=c,base=p.minHeight-.65,top=p.height-.65;
        assert.equal(meshId,s.meshId,'Wrong batch for '+p.id);
        const [i,u,v]=tri;
        const normal=(pos[u+2]-pos[i+2])*(pos[v]-pos[i])-(pos[u]-pos[i])*(pos[v+2]-pos[i+2]);
        for(const k of tri) {
          assert(data[k]===s.seed && Math.abs(data[k+1]-(top-base))<.001 && Math.abs(data[k+2]-base)<.001,
            'Mismatched _BUILDINGDATA '+p.id);
          assert(Math.min(Math.abs(pos[k+1]-base),Math.abs(pos[k+1]-top))<.001,'Unexpected elevation '+p.id);
          c.minY=Math.min(c.minY,pos[k+1]);
          c.maxY=Math.max(c.maxY,pos[k+1]);
        }
        const onTop=tri.filter(k=>Math.abs(pos[k+1]-top)<.001).length;
        if(onTop===3) { assert(normal>0,'Inverted roof '+p.id); c.top+=normal; }
        else if(onTop===0) { assert(normal<0,'Inverted floor '+p.id); c.bottom-=normal; }
        else {
          const edge=[...new Set(xyz.map(v=>c.vertices.get(v)!))];
          assert(edge.length===2 && !normal,'Invalid wall '+p.id);
          let [a,b]=edge;
          if((a+1)%c.vertices.size!==b)[a,b]=[b,a];
          assert((a+1)%c.vertices.size===b,'Wall not on perimeter '+p.id);
          const nx=(pos[u+1]-pos[i+1])*(pos[v+2]-pos[i+2])-(pos[u+2]-pos[i+2])*(pos[v+1]-pos[i+1]);
          const nz=(pos[u]-pos[i])*(pos[v+1]-pos[i+1])-(pos[u+1]-pos[i+1])*(pos[v]-pos[i]);
          const [x,z]=p.points[a],[X,Z]=p.points[b];
          assert(c.twice*(nx*(Z-z)-nz*(X-x))>0,'Inverted wall '+p.id);
          const sig=a+'/'+onTop;
          assert(!c.wall.has(sig),'Duplicate wall '+p.id);
          c.wall.add(sig);
        }
        c.triangles++;
        const prev=c.triangleRanges.at(-1);
        if(prev && prev.firstTriangle+prev.triangleCount===j/3)prev.triangleCount++;
        else c.triangleRanges.push({firstTriangle:j/3,triangleCount:1});
      }
    }
  }
  return checks.map(({s,p,twice,triangles,wall,vertices,top,bottom,maxY,minY,triangleRanges})=>{
    assert.equal(wall.size,2*vertices.size,'Missing boundary '+p.id);
    assert.equal(triangles,s.triangleRanges.reduce((n,r)=>n+r.triangleCount,0),'Changed triangle count '+p.id);
    assert(Math.abs(top-Math.abs(twice))<1e-5 && Math.abs(bottom-top)<1e-5,'Open cap '+p.id);
    assert(Math.abs(maxY-minY-p.height)<.001,'Wrong GLB height '+p.id);
    return {id:p.id,mapIndex:s.mapIndex,meshId:s.meshId,triangles,triangleRanges,
      height:round(maxY-minY,4),topY:round(maxY,4),bottomY:round(minY,4),capAreaM2:round(top/2,4)};
  });
}
