import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CityGeometry, type MaterialFactory, type ShanghaiPolygon } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { outerBridge, type Crossing } from './space-shanghai-outer-bridges';
import { createYangpuBridgeDetail } from './space-shanghai-yangpu-bridge-detail';
import { enhanceXupuBridge } from './space-shanghai-xupu-detail';
import templeSite from './space-shanghai-jingan-site.json';
import type { Vec3 } from './space-state';

type Point = [number,number];
type Line = { points:Point[]; width:number; height:number };
type Patch = Pick<ShanghaiPolygon,'id'|'points'|'holes'> & { cover:string };
type Building = Patch & { height:number; minHeight:number; use:string };
type Skyline = {
  version:number; origin:Point; water:Patch[]; green:Patch[]; blocks:Patch[]; buildings:Building[];
  roads:(Line & { elevations?:number[]; spanBridge?:string; bridge:boolean; kind:string })[];
  trees:{ xz:Point; height:number; width:number; id:number }[];
  banks:Line[]; rows:Line[]; bands:Line[]; hedges:Line[]; bridges:Crossing[];
  colors:Record<string,{wall?:string;roof?:string;wallMaterial?:string}>;
};

export const HORIZON='shanghai-distance-';
const WATER=HORIZON+'water';
const grade=-.65;
const keys=['water','green','blocks','buildings','roads','trees','banks','rows','bands','hedges','bridges'] as const;
export async function loadSkyline(signal:AbortSignal) {
  const res=await fetch('/assets/space/shanghai-v1/skyline-261218.json.gz',{ signal });
  if(!res.ok)throw new Error('Shanghai skyline HTTP '+res.status);
  const bytes=await res.arrayBuffer();
  if(bytes.byteLength>36*1024*1024)throw new Error('Shanghai skyline size');
  // Static hosts may already decompress a .gz response.
  const raw=new Response(bytes);
  const data:Skyline=await (new Uint8Array(bytes)[0]===31
    ?new Response(raw.body!.pipeThrough(new DecompressionStream('gzip'))):raw).json();
  if(data.version!==1||data.origin?.[0]!==121.4991||data.origin[1]!==31.2534||
    keys.some(k=>!Array.isArray(data[k])||data[k].length>50000)||data.bridges.length!==2)
    throw new Error('Unexpected Shanghai skyline data');
  return data;
}

// Ground patches and surface streets paint in explicit order between the
// existing depth-free base and regular opaque architecture. This also avoids
// z-fighting on kilometre-long sight lines with a centimetre near plane.
const layers:Record<string,number>={ blocks:-.92, park:-.83, street:-.74 };
export function placeHorizon(mesh:THREE.Mesh, key:string) {
  if(!key.startsWith(HORIZON))return;
  mesh.castShadow=mesh.receiveShadow=false;
  const order=layers[key.slice(HORIZON.length)];
  if(order!==undefined){
    mesh.renderOrder=order;
    if(!Array.isArray(mesh.material))mesh.material.depthWrite=false;
  }
}

// Borrow one reflection target from the core Huangpu. Keep the whole outer
// river editable as an independent horizontal mesh in the Blender source.
export function extendRiver(water:THREE.BufferGeometry, extension:THREE.Mesh, inlets:THREE.Shape[] = []) {
  extension.updateWorldMatrix(true,false);
  const extra=extension.geometry.clone().applyMatrix4(extension.matrixWorld);
  extra.translate(0,.5,0).rotateX(Math.PI/2);
  const plain=(g:THREE.BufferGeometry)=>{
    const q=new THREE.BufferGeometry();
    for(const key of ['position','normal','uv'])q.setAttribute(key,g.getAttribute(key));
    q.setIndex(g.getIndex());
    return q.index?q.toNonIndexed():q;
  };
  const shapes=[plain(water),plain(extra)];
  if (inlets.length) shapes.push(plain(new THREE.ShapeGeometry(inlets)));
  const combined=mergeGeometries(shapes);
  if(!combined)throw new Error('Shanghai river geometry');
  extension.removeFromParent();
  extension.geometry.dispose(); extra.dispose(); water.dispose();
  return combined;
}

function point([x,z]:Point,y:number):Vec3 { return [x,y,z]; }
function ring(points:Point[]) { return points.map(([x,z])=>new THREE.Vector2(x,z)); }
function fill(m:Pick<Members, 'triangle'>,p:Pick<Patch, 'points' | 'holes'>,y:number,roofFacets?:Set<string>) {
  const q=ring(p.points), holes=(p.holes??[]).map(ring);
  const points=holes.length?[...p.points,...p.holes!.flat()]:p.points;
  for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(q,holes)){
    const a=points[i], b=points[k], c=points[j];
    // A podium and the annex inside it can share part of a roof. Only
    // discard that coincident facet. The other wings must remain present.
    if(roofFacets){
      const key=y+' '+[a,b,c].sort().join(' ');
      if(roofFacets.has(key))continue;
      roofFacets.add(key);
    }
    if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>.0005)
      m.triangle(point(a,y),point(b,y),point(c,y),0,0,0,0,0,0);
  }
}

// The same triangulation identifies walls and roof panels in the baked
// skyline when a neighbourhood subsequently gets a detailed model.
export function skylineShell(p: Pick<Building, 'id' | 'points' | 'holes' | 'minHeight' | 'height'>,
  walls: Pick<Members, 'quad'>, roof: Pick<Members, 'triangle'>, roofFacets?: Set<string>) {
  const seed=Number(p.id.split('/')[1])%9973;
  const top=grade+p.height,bottom=grade+p.minHeight;
  fill(roof,p,top,roofFacets);
  const sides=(loop:Point[],hole:boolean)=>{
    const flip=THREE.ShapeUtils.isClockWise(ring(loop))!==hole;
    for(let i=0;i<loop.length;i++){
      const start=loop[i],end=loop[(i+1)%loop.length];
      if(start[0]===end[0]&&start[1]===end[1])continue;
      const a=flip?end:start, b=flip?start:end;
      // Constant UV per face stores stable window seed and crown height.
      walls.quad(point(a,bottom),point(a,top),point(b,top),point(b,bottom),seed,p.height,seed,p.height);
    }
  };
  sides(p.points,false);
  for(const hole of p.holes??[])sides(hole,true);
}

// Use a joined offset section, including on the short approach ramps. Limit
// the miter at switchbacks and keep both ends of a clipped way at the seam.
export function skylineStrip(m:Pick<Members, 'quad'>,line:Line,h:number,levels?:number[],crown=0) {
  const {points:p,width}=line;
  let a:Vec3|undefined,b:Vec3|undefined,c:Vec3|undefined;
  let nx=0,nz=0;
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i],next=p[i+1];
    let dx=nx,dz=nz;
    if(next){
      const d=Math.hypot(next[0]-x,next[1]-z);
      if(d<.001)continue;
      dx=(next[1]-z)/d; dz=(x-next[0])/d;
    }
    if(!a){nx=dx;nz=dz;}
    const k=width*.5/Math.max(.69,1+dx*nx+dz*nz);
    const u=(dx+nx)*k,v=(dz+nz)*k,y=levels?.[i]??h;
    nx=dx; nz=dz;
    const left:Vec3=[x-u,y,z-v],right:Vec3=[x+u,y,z+v],mid:Vec3=[x,y+crown,z];
    if(a&&b&&c){
      if(crown){
        m.quad(a,left,mid,c); m.quad(c,mid,right,b);
      }else m.quad(a,left,right,b);
    }
    a=left; b=right; c=mid;
  }
}

const urban:Record<string,number>={
  industrial:0x9c9d97, railway:0x918e86, commercial:0x959990, residential:0xa39e90, construction:0xaa9b89,
};
const greens:Record<string,number>={
  park:0x60714f, forest:0x40543f, garden:0x687951, scrub:0x546843, golf:0x758660, wetland:0x647960, pitch:0x667d5e,
};
const masonry=[0xc9bfae,0xb9aea7,0xaaa9a1,0xb5b9b7,0xc2beb0];
const glass=[0x829ca8,0xa6b2b6,0x96a6ac];
const roofs=[0x8c9293,0x949fa3,0x8c827c,0xaa8d81,0xa1877d,0x9da8ad];
function nearest(tone:string|undefined,palette:number[],fallback:number){
  if(!tone)return fallback;
  const raw=Number.parseInt(tone.replace('#',''),16);
  let best=Infinity;
  for(const rgb of palette){
    let d=0;
    for(const k of [0,8,16])d+=(((rgb>>k)&255)-((raw>>k)&255))**2;
    if(d<best){best=d;fallback=rgb;}
  }
  return fallback;
}

function field(data:Skyline,material:MaterialFactory){
  const g=new CityGeometry(), batches=new Map<string,Members>();
  g.group.name='Shanghai skyline and river extensions';
  function batch(role:string,color:number,emission=0){
    const key=role+' '+color.toString(16);
    let m=batches.get(key);
    if(!m){
      const finish=material(color,.04,.87,emission);
      finish.userData.spaceShaderKey=HORIZON+role;
      finish.name='Distant '+key;
      m=new Members(g,finish);
      batches.set(key,m);
    }
    return m;
  }
  for(const p of data.blocks)fill(batch('blocks',urban[p.cover]??0xa19e91),p,-.91);
  for(const p of data.green)fill(batch('park',greens[p.cover]??0x657552),p,-.75);
  for(const p of data.water)fill(batch('water',0x51655a),p,-.5);
  const shore=batch('bank',0x999483);
  for(const line of data.banks)skylineStrip(shore,{...line,width:3.4},-.21);
  for(const road of data.roads)if(!road.spanBridge){
    const top=road.bridge?batch('viaduct',0x737676,.052):batch('street',road.kind==='motorway'?0x68696a:0x5b6061,.041);
    skylineStrip(top,road,-.64,road.elevations);
  }
  const roofFacets=new Set<string>();
  // The temple occupies these existing OSM blocks. Keep the neighbouring
  // commercial buildings and the row of shops facing West Nanjing Road.
  const templeBuildings = new Set(templeSite.replaces);
  for(const p of data.buildings){
    if(p.height<=p.minHeight || templeBuildings.has(p.id))continue;
    // Use the OSM identifier even on clipped pieces. Do not deduplicate
    // multiple fragments of the same source building at a tile boundary.
    const seed=Number(p.id.split('/')[1])%9973, tag=data.colors[p.id];
    const office=p.height>=65||p.use==='office'||tag?.wallMaterial==='glass';
    const swatches=office?glass:masonry;
    const color=nearest(tag?.wall,swatches,swatches[seed%swatches.length]);
    const roof=nearest(tag?.roof,roofs,office?0x9da8ad:roofs[seed%4]);
    const walls=batch(office?'glass':'wall',color);
    skylineShell(p, walls, batch('roof', roof), roofFacets);
  }
  const leaves=[batch('canopy',0x435f44),batch('canopy',0x516a42),batch('canopy',0x38503c)];
  for(const t of data.trees){
    const m=leaves[t.id%3], [x,z]=t.xz, r=t.width/2, y=grade+t.height*.58;
    const tip:Vec3=[x,y+t.height*.42,z], foot:Vec3=[x,grade,z];
    const perimeter:Vec3[]=[[x-r,y,z],[x,y,z+r],[x+r,y,z],[x,y,z-r]];
    for(let i=0;i<4;i++){
      const a=perimeter[i],b=perimeter[(i+1)%4];
      m.triangle(a,b,tip); m.triangle(a,foot,b);
    }
  }
  let i=0;
  for(const list of [data.rows,data.hedges,data.bands])for(const line of list)
    skylineStrip(leaves[i++%3],line,grade+.23*line.height,undefined,line.height*.77);
  for(const [key,m] of batches){
    if(!/^(street|viaduct|bank|canopy) /.test(key)){m.flush();continue;}
    // At sharp hairpins one edge of an offset section can collapse to
    // a point after Float32 conversion. Drop only that triangle.
    m.flush(geometry=>{
      const n=geometry.getAttribute('normal') as THREE.BufferAttribute;
      const p=geometry.getAttribute('position') as THREE.BufferAttribute;
      const uv=geometry.getAttribute('uv') as THREE.BufferAttribute;
      let count=0;
      for(let j=0;j<n.count;j+=3){
        if(!n.getX(j)&&!n.getY(j)&&!n.getZ(j))continue;
        if(count!==j)for(let i=0;i<3;i++){
          p.copyAt(count+i,p,j+i); n.copyAt(count+i,n,j+i); uv.copyAt(count+i,uv,j+i);
        }
        count+=3;
      }
      if(count!==n.count)for(const [name,attr] of Object.entries({position:p,normal:n,uv}))
        geometry.setAttribute(name,new THREE.BufferAttribute(attr.array.slice(0,count*attr.itemSize),attr.itemSize));
    });
  }
  const root=g.finish();
  for(const obj of root.children){
    const mesh=obj as THREE.Mesh<THREE.BufferGeometry,THREE.Material>;
    mesh.name=mesh.material.name;
    placeHorizon(mesh,mesh.material.userData.spaceShaderKey);
  }
  return root;
}

export function skylinePart(key:string,data:Skyline,material:MaterialFactory) {
  if(key==='skyline')return field(data,material);
  const b=data.bridges.find(b=>b.id===key);
  if(!b)throw new Error('Unknown Shanghai crossing '+key);
  const base=outerBridge(b,material);
  if (b.id==='xupu') return enhanceXupuBridge(base,material);
  if (b.id==='yangpu') {
    const combined=new THREE.Group();
    combined.name='Yangpu Bridge silhouette and close detail';
    combined.add(base,createYangpuBridgeDetail(material));
    return combined;
  }
  return base;
}

export function riverExtension(mesh:THREE.Mesh) {
  return !Array.isArray(mesh.material)&&mesh.material.userData.spaceShaderKey===WATER;
}
