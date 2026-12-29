import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildShell } from './shell';
import { buildDoors } from './doors';
import { buildInterior } from './interior';
import { buildSeats } from './seats';
import { addScreen } from './screen';
import { streetWheels } from './street-wheels';
import { axles, type CabKit, type Motion, type PartId, type XYZ } from './kit';

type Joint = {
  node:THREE.Object3D; axis:THREE.Vector3; rest:THREE.Quaternion; kind:Motion; scale:number;
};

// Flatten only rigid leaves. Each moving pivot, each wheel corner and every
// removable assembly must remain a separate coordinate system for picking.
function batch(group:THREE.Object3D, pivots:Set<THREE.Object3D>) {
  const batches=new Map<string,THREE.Mesh[]>();
  const inv=group.matrixWorld.clone().invert();
  function visit(o:THREE.Object3D) {
    if (pivots.has(o) || o.userData.wheelCorner) {batch(o,pivots);return;}
    if (o instanceof THREE.InstancedMesh || !o.visible) return;
    if (o instanceof THREE.Mesh && !Array.isArray(o.material) && o.matrixWorld.determinant()>0) {
      const g=o.geometry;
      const key=[o.material.uuid,o.renderOrder,g.index!==null,...Object.keys(g.attributes).sort()].join('/');
      if (!batches.has(key)) batches.set(key,[]);
      batches.get(key)!.push(o);
    }
    o.children.forEach(visit);
  }
  group.children.forEach(visit);
  for (const meshes of batches.values()) {
    if (meshes.length<2) continue;
    const pieces=meshes.map(mesh=>mesh.geometry.clone().applyMatrix4(
      new THREE.Matrix4().multiplyMatrices(inv,mesh.matrixWorld)));
    const merged=mergeGeometries(pieces);
    pieces.forEach(g=>g.dispose());
    if (!merged) continue;
    const first=meshes[0], mesh=new THREE.Mesh(merged,first.material);
    mesh.renderOrder=first.renderOrder;
    for (const source of meshes) source.removeFromParent();
    group.add(mesh);
  }
}

export class Cybercab implements CabKit {
  readonly root=new THREE.Group();
  readonly groups=new Map<PartId,THREE.Group>();
  private readonly joints:Joint[]=[];
  readonly paint=new THREE.MeshStandardMaterial({color:0xd6ad72,metalness:.81,roughness:.24});
  readonly glass=new THREE.MeshStandardMaterial({color:0x243943,roughness:.135,metalness:.42,
    transparent:true,opacity:.58,side:THREE.DoubleSide,depthWrite:false});
  readonly black=new THREE.MeshStandardMaterial({color:0x161a1e,metalness:.31,roughness:.36});
  readonly alloy=new THREE.MeshStandardMaterial({color:0xbcc3ca,metalness:.74,roughness:.32});
  readonly rubber=new THREE.MeshStandardMaterial({color:0x202327,metalness:.025,roughness:.78});
  readonly screen:ReturnType<typeof addScreen>;
  private readonly brakeLight:THREE.MeshStandardMaterial;

  constructor(readonly ride:boolean) {
    this.root.name='Cybercab';
    if (ride) this.glass.opacity=.075;
    this.brakeLight=buildShell(this);
    if (ride) streetWheels(this);
    buildDoors(this);
    buildInterior(this);
    buildSeats(this);
    this.screen=addScreen(this);
  }

  street(exterior:boolean, brake:boolean, metres:number, steer:number) {
    if (!this.ride) return;
    this.part('glass').visible=this.part('tires').visible=this.part('tail').visible=exterior;
    this.glass.opacity=exterior ? .79 : .075;
    this.brakeLight.emissiveIntensity=brake ? 3.2 : .42;
    if (exterior) this.pose(-metres/axles[0].radius,steer,0);
  }

  part(id:PartId) {
    let group=this.groups.get(id);
    if (!group) {
      group=new THREE.Group();
      group.name=id;
      group.userData.partId=id;
      this.root.add(group);
      this.groups.set(id,group);
    }
    return group;
  }

  motion(node:THREE.Object3D,kind:Motion,scale=1,axis?:XYZ) {
    this.joints.push({node,kind,scale,rest:node.quaternion.clone(),
      axis:new THREE.Vector3(...(axis ?? (kind==='steer' ? [0,1,0] as XYZ : [1,0,0] as XYZ))).normalize()});
  }

  finish() {
    this.root.updateMatrixWorld(true);
    const pivots=new Set(this.joints.map(j=>j.node));
    for (const group of this.groups.values()) batch(group,pivots);
    this.root.traverse(o=>{
      if (o instanceof THREE.Mesh) {
        o.castShadow=!this.ride && !o.material.transparent;
        o.receiveShadow=!this.ride;
      }
    });
    return this;
  }

  pose(wheel:number,steer:number,door:number) {
    for (const {node,axis,rest,kind,scale} of this.joints) {
      const angle=kind==='door' ? door*scale : kind==='steer' ? steer :
        kind==='wheel' ? wheel*axles[0].radius/scale : wheel*scale;
      node.quaternion.setFromAxisAngle(axis,angle).premultiply(rest);
    }
  }

  dispose() {
    this.root.removeFromParent();
    const geometries=new Set<THREE.BufferGeometry>();
    const materials=new Set<THREE.Material>([this.paint,this.glass,this.black,this.alloy,this.rubber]);
    const textures=new Set<THREE.Texture>();
    this.root.traverse(o=>{
      if (!(o instanceof THREE.Mesh)) return;
      if (o instanceof THREE.InstancedMesh) o.dispose();
      geometries.add(o.geometry);
      if (Array.isArray(o.material)) o.material.forEach(m=>materials.add(m));
      else materials.add(o.material);
    });
    geometries.forEach(g=>g.dispose());
    for (const m of materials) {
      for (const value of Object.values(m)) if (value instanceof THREE.Texture) textures.add(value);
      m.dispose();
    }
    textures.forEach(t=>t.dispose());
  }
}
