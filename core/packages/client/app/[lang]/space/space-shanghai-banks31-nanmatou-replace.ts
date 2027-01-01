import * as THREE from 'three';
import { createShanghaiRoads, shanghaiRoadElevations, type ShanghaiRoad } from './space-shanghai-bridges';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { connectNanpuRoads, nanpuColumns, nanpuLanes, nanpuNorth, nanpuRamp, type NanpuRamp } from './space-shanghai-banks31-nanmatou-grade';

// Nothing is removed on a box test. Compare all three original Float32
// positions of every triangle. Blender may rotate a triangle's first
// corner or reorder the triangle list. Preserve multiplicity and fail
// the entire substitution on an unexpected duplicate or missing face.
function match(target:THREE.BufferGeometry,source:THREE.BufferGeometry) {
  const expected=new Map<string,number>();
  const vertices=(geometry:THREE.BufferGeometry)=>{
    const p=geometry.getAttribute('position'), index=geometry.index;
    if(!p || p.itemSize!==3 || geometry.groups.length || geometry.drawRange.start || geometry.drawRange.count!==Infinity) return;
    const count=index?.count??p.count;
    if(!count || count%3) return;
    const at=(i:number)=>index ? index.getX(i) : i;
    const point=(i:number)=>p.getX(i)+','+p.getY(i)+','+p.getZ(i);
    const face=(i:number)=>[point(at(i)),point(at(i+1)),point(at(i+2))].sort().join('|');
    return {at,face,count,p};
  };
  const src=vertices(source), dst=vertices(target);
  if(!src || !dst || src.count>=dst.count) return;
  source.computeBoundingBox();
  const {min,max}=source.boundingBox!;
  for(let i=0;i<src.count;i+=3) {
    const key=src.face(i);
    expected.set(key,(expected.get(key)??0)+1);
  }
  const offsets:number[]=[];
  for(let i=0;i<dst.count;i+=3) {
    const a=dst.at(i),x=dst.p.getX(a),z=dst.p.getZ(a);
    if(x<min.x || x>max.x || z<min.z || z>max.z)continue;
    const key=dst.face(i),left=expected.get(key);
    if(left===undefined)continue;
    if(!left)return;
    expected.set(key,left-1);
    offsets.push(i);
  }
  if(offsets.length*3!==src.count) return;
  const output=new (dst.p.count>65535 ? Uint32Array : Uint16Array)(dst.count-src.count);
  let cursor=0,cut=0;
  for(let i=0;i<dst.count;i+=3) {
    if(offsets[cut]===i) { cut++; continue; }
    output[cursor++]=dst.at(i);
    output[cursor++]=dst.at(i+1);
    output[cursor++]=dst.at(i+2);
  }
  return ()=>target.setIndex(new THREE.BufferAttribute(output,1));
}

function masks(ramps:NanpuRamp[],batches:Map<string,THREE.BufferGeometry>) {
  // Four ground seeds reproduce the original north and south joins without
  // rebuilding the whole Shanghai graph. Keep pier spacing from the start
  // of the way, including the stretches not emitted by this call.
  const roads=ramps.map(r=>r.road);
  const seeds:ShanghaiRoad[]=roads.map(r=>({bridge:false,width:2,kind:'path',
    points:[r.points[0],r.points[r.points.length-1]]}));
  const materials:THREE.Material[]=[];
  const material=()=>{ const m=new THREE.MeshBasicMaterial(); materials.push(m); return m; };
  const source=[...roads,...seeds];
  const old=createShanghaiRoads(source,material,new Set(nanpuLanes.map(l=>l.way)),true,undefined,0,
    (road,i)=>nanpuLanes.some(l=>l.way===road.id && nanpuNorth(l,i)));
  const expected=['root/2/0','root/2/1','root/2/3'];
  const changes:(()=>void)[]=[];
  try {
    if(old.children.length!==expected.length)return;
    for(const [i,key] of expected.entries()) {
      const mesh=old.children[i], target=batches.get(key);
      if(!(mesh instanceof THREE.Mesh) || !target)return;
      const apply=match(target,mesh.geometry);
      if(!apply)return;
      changes.push(apply);
    }
  } finally {
    for(const m of old.children) if(m instanceof THREE.Mesh)m.geometry.dispose();
    for(const m of materials)m.dispose();
  }
  return {changes,levels:shanghaiRoadElevations(source)};
}

export function replaceNanpuNorth(scene:THREE.Object3D,roads:ShanghaiRoad[],keys:Set<string>) {
  const empty:ShanghaiPolygon[]=[];
  if(!nanpuLanes.some(l=>keys.has(l.raised))) return {roads,columns:empty};
  const batches=new Map<string,THREE.BufferGeometry>();
  const groups=new Map<string,THREE.Object3D>();
  scene.traverse(o=>{
    const id=o.userData.spaceId,key=o.userData.spacePudongSite;
    if(o instanceof THREE.Mesh && (id==='root/2/0'||id==='root/2/1'||id==='root/2/3')) batches.set(id,o.geometry);
    if(key && nanpuLanes.some(l=>key===l.old || key===l.raised || key===l.trunk))groups.set(key,o);
  });
  // Keep the parent bound to the stream and its LOD meshes. Visibility
  // belongs to the group, so changing a child geometry cannot unhide it.
  function hide(raised:boolean) {
    for(const lane of nanpuLanes) {
      const key=raised?lane.raised:lane.old,group=groups.get(key);
      if(group) group.visible=group.userData.spaceVisible=false;
      keys.delete(key);
    }
  }
  function fallback() {
    hide(true);
    return {roads,columns:empty};
  }
  const ramps:NanpuRamp[]=[];
  for(const lane of nanpuLanes) {
    for(const key of [lane.raised,lane.old,lane.trunk]) {
      const group=groups.get(key);
      if(!keys.has(key)||!group?.children.some(o=>o instanceof THREE.Mesh && o.geometry.getAttribute('position')?.count>=3))return fallback();
    }
    const ramp=nanpuRamp(roads,lane);
    if(!ramp)return fallback();
    ramps.push(ramp);
  }
  const matched=masks(ramps,batches);
  if(!matched)return fallback();
  const updated=connectNanpuRoads(roads,matched.levels,ramps);
  if(!updated)return fallback();
  const columns=ramps.flatMap(nanpuColumns);
  for(const apply of matched.changes)apply();
  hide(false);
  return {roads:updated,columns};
}
