import * as THREE from 'three';
import { deckLighting, lightSpill } from './illumination';
import type { VesselKind } from './specs';

type Piece = THREE.Mesh<THREE.BufferGeometry,THREE.Material>;
type Bucket = {material:THREE.Material; meshes:Piece[]; order:number};

// Bake vertex colours and transforms into a single allocation per finish.
// No cloned geometry per railing post, no per-pane material groups. Joints
// stay in their original local frame, including those nested inside a hatch.
function bake(frame:THREE.Object3D,{material,meshes,order}:Bucket,detail:boolean,kind:VesselKind) {
  let vertexCount=0,indexCount=0;
  for(const {geometry:g} of meshes) {
    vertexCount+=g.attributes.position.count;
    indexCount+=g.index?.count ?? g.attributes.position.count;
  }
  const pos=new THREE.BufferAttribute(new Float32Array(3*vertexCount),3);
  const normal=new THREE.BufferAttribute(new Float32Array(3*vertexCount),3);
  const color=material.vertexColors ? new THREE.BufferAttribute(new Float32Array(3*vertexCount),3) : null;
  const spill=material instanceof THREE.MeshStandardMaterial && material.vertexColors
    ? new THREE.BufferAttribute(new Uint8Array(3*vertexCount),3,true) : null;
  const uv='map' in material && material.map ? new THREE.BufferAttribute(new Float32Array(2*vertexCount),2) : null;
  const indices=vertexCount<65535 ? new Uint16Array(indexCount) : new Uint32Array(indexCount);
  const inverse=frame.matrixWorld.clone().invert();
  const transform=new THREE.Matrix4(),norm=new THREE.Matrix3(),point=new THREE.Vector3();
  let base=0,cursor=0;
  for(const piece of meshes) {
    const {geometry:g,material:src}=piece;
    if(!g.attributes.normal) g.computeVertexNormals();
    transform.multiplyMatrices(inverse,piece.matrixWorld);
    norm.getNormalMatrix(transform);
    const tint=src instanceof THREE.MeshStandardMaterial && src!==material ? src.color : null;
    const power=src.userData.lamp ?? 1;
    const count=g.attributes.position.count;
    for(let i=0;i<count;i++) {
      const v=base+i;
      point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(transform);
      pos.setXYZ(v,point.x,point.y,point.z);
      if(spill) deckLighting(kind,point.applyMatrix4(frame.matrixWorld),spill,v);
      point.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(norm);
      normal.setXYZ(v,point.x,point.y,point.z);
      if(color) {
        if(g.attributes.color) point.fromBufferAttribute(g.attributes.color,i);
        else point.setScalar(1);
        color.setXYZ(v,point.x*(tint?.r ?? 1)*power,point.y*(tint?.g ?? 1)*power,point.z*(tint?.b ?? 1)*power);
      }
      if(uv && g.attributes.uv) uv.setXY(v,g.attributes.uv.getX(i),g.attributes.uv.getY(i));
    }
    const start=cursor;
    if(g.index) for(let i=0;i<g.index.count;i++) indices[cursor++]=base+g.index.getX(i);
    else for(let i=0;i<count;i++) indices[cursor++]=base+i;
    if(transform.determinant()<0) for(let i=start;i<cursor;i+=3)
      [indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
    base+=count;
    piece.removeFromParent();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',pos);
  geo.setAttribute('normal',normal);
  if(spill) geo.setAttribute('spill',spill);
  if(uv) geo.setAttribute('uv',uv);
  if(color) geo.setAttribute('color',color);
  geo.setIndex(new THREE.BufferAttribute(indices,1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mesh=new THREE.Mesh(geo,material);
  mesh.castShadow=detail && !material.transparent;
  mesh.receiveShadow=detail;
  mesh.renderOrder=order;
  frame.add(mesh);
}

export function batch(root:THREE.Group,frames:Set<THREE.Object3D>,detail:boolean,kind:VesselKind,night:THREE.Uniform<number>) {
  const batches=new Map<THREE.Object3D,Map<string,Bucket>>();
  const finishes=new Map<string,THREE.MeshStandardMaterial>();
  const lights=new THREE.MeshBasicMaterial({vertexColors:true});
  // Coated steel, satin steel and polished fittings share PBR responses.
  // Preserve glass, decals and other custom materials exactly.
  const finish=(material:THREE.Material)=>{
    if(material.userData.lamp!==undefined) return lights;
    if(!(material instanceof THREE.MeshStandardMaterial) || !material.userData.coating || material.map || material.transparent)
      return material;
    const metalness=detail && material.metalness>=.42 ? .63 : .11;
    const roughness=!detail ? .48 : material.roughness<.36 ? .27 : material.roughness>.65 ? .77 : .48;
    const key=[metalness,roughness,material.side].join('/');
    let m=finishes.get(key);
    if(!m) {
      m=new THREE.MeshStandardMaterial({roughness,metalness,side:material.side,vertexColors:true});
      lightSpill(m,night);
      finishes.set(key,m);
    }
    return m;
  };
  function visit(node:THREE.Object3D,frame:THREE.Object3D) {
    if(frames.has(node)) frame=node;
    if(node instanceof THREE.Mesh && !Array.isArray(node.material) && node.geometry.attributes.position?.count) {
      const material=finish(node.material);
      const key=material.uuid+'/'+node.renderOrder;
      if(!batches.has(frame)) batches.set(frame,new Map());
      const buckets=batches.get(frame)!;
      if(!buckets.has(key)) buckets.set(key,{material,order:node.renderOrder,meshes:[]});
      buckets.get(key)!.meshes.push(node);
    }
    for(const child of node.children) visit(child,frame);
  }
  root.updateMatrixWorld(true);
  visit(root,root);
  for(const [frame,buckets] of batches) for(const bucket of buckets.values()) bake(frame,bucket,detail,kind);
  return lights;
}
