import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, type Material, Matrix4, Mesh, Object3D, Quaternion, Raycaster, Vector3,
} from 'three';
import { CityGeometry, type MaterialFactory, type ShanghaiPolygon } from './space-shanghai-geometry';
import { parkSeeds, plantMaterial } from './space-shanghai-planting';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { finishMagnoliaGrass, transmitMagnoliaLeaves } from './space-shanghai-magnolia-grass';

// Oriental Sports Center, Yaoti Road side. OSM contributors, huangpu.json.
// Keep the exported grass-triangle centroids, not a surveyed planting plan.
// Match independent lawns so an edit to one cannot retarget the next one.
type Grove = { lawns: [string,number][]; start: number; select?: number[] };
const groves: Grove[] = [
  { lawns:[['way/447994727',11],['way/447994728',3]], start:2634 },
  { lawns:[['way/447994726',7]], start:2627 },
  // Only the six background crowns in the view past the aquatic centre
  // from footway 1317174199. Leave the far side of both lawns untouched.
  { lawns:[['way/447994724',6]], start:2614, select:[2615,2616,2618,2619] },
  { lawns:[['way/447994716',10]], start:2574, select:[2576,2580] },
];
const corners = [[-2632.5,10769.8],[-2629,10759.6],[-2613.6,10764.8],[-2617.1,10775.1]];
const datum = -.75, up = new Vector3(0,1,0), identity = new Matrix4();
const name = 'orientalSportsMagnoliaSouth';

function atGrade(surface: Mesh, x: number, z: number, y: number) {
  const ray = new Raycaster(new Vector3(x,y+.02,z),new Vector3(0,-1,0),0,.04);
  return ray.intersectObject(surface,false).some(hit=>Math.abs(hit.point.y-y)<.004);
}

// Friendship Park compacts this same instance buffer. Locate the complete
// sequence after that pass; raw GLB slot numbers are not runtime indices.
function locate(trees: InstancedMesh, grass: Mesh, polygons: ShanghaiPolygon[], grove: Grove) {
  const {lawns,start,select}=grove;
  const plan: Matrix4[]=[];
  const probe=new Object3D(), m=new Matrix4();
  for (const [id,count] of lawns) {
    const park=polygons.find(p=>p.kind==='green' && p.id===id);
    if (!park) return [];
    const seeds=parkSeeds([park],count+1);
    if (seeds.length!==count) return [];
    for (const seed of seeds) {
      const [x,y,z]=seed.position;
      if (seed.id!==id || !atGrade(grass,x,z,datum)) return [];
      const i=start+plan.length; // original parkSeeds index, before status-based filtering
      probe.position.set(x,y,z);
      probe.scale.set(2.7+i%3,4+i%3,2.8+i%2);
      probe.rotation.y=i*2.4;
      probe.updateMatrix();
      plan.push(probe.matrix.clone());
    }
  }
  for (let first=0;first<=trees.count-plan.length;first++) {
    if (Math.abs(trees.instanceMatrix.array[first*16+12]-plan[0].elements[12])>.001) continue;
    if (plan.every((matrix,j)=>{
      trees.getMatrixAt(first+j,m);
      return m.elements.every((v,k)=>Math.abs(v-matrix.elements[k])<.0006);
    })) return plan.flatMap((_,j)=>!select || select.includes(start+j) ? [{slot:first+j,seed:start+j}] : []);
  }
  return [];
}

// 865188869 has no verified use or floor count. Only close the 34.86 cm
// reveal below the four exported walls. Do not add a floor or widen the lot.
function plinth(root: Object3D, polygons: ShanghaiPolygon[]) {
  const p=polygons.find(p=>p.id==='way/865188869');
  if (p?.kind!=='building' || p.height!==12 || p.minHeight!==0 || p.holes?.length ||
      p.points.length!==5 || p.points.some(([x,z],i)=>x!==corners[i%4][0]||z!==corners[i%4][1])) return;
  const shell=root.children.find(o=>o.userData.spaceId==='root/71');
  const ground=root.children.find(o=>o.userData.spaceId==='root/1');
  if (!(shell instanceof Mesh) || !shell.visible || !shell.matrix.equals(identity) ||
      !(ground instanceof Mesh) || !ground.visible) return;
  const pos=shell.geometry.getAttribute('position'), data=shell.geometry.getAttribute('buildingData');
  if (!data || !pos || pos.count!==data.count) return;
  const present = new Set<number>();
  for (let i=0;i<pos.count;i++) {
    if (data.getX(i)!==5733 || data.getY(i)!==12 || Math.abs(data.getZ(i)+.65)>.001) continue;
    const j=corners.findIndex(([x,z])=>Math.abs(pos.getX(i)-x)<.001 && Math.abs(pos.getZ(i)-z)<.001);
    if (j>=0 && Math.abs(pos.getY(i)+.65)<.001) present.add(j);
  }
  if (present.size!==4 || !corners.every(([x,z])=>atGrade(ground,x,z,-1))) return;
  const points = corners.map(([x,z])=>new Vector3(x,-.638,z).lerp(new Vector3(-2623.05,-.638,10767.325),.006));
  const vertices:number[]=[];
  for (let j=0;j<4;j++) {
    const a=points[j],b=points[(j+1)%4],c=b.clone().setY(-1.018),d=a.clone().setY(-1.018);
    for (const v of [a,b,c,a,c,d]) vertices.push(v.x,v.y,v.z);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();
  return g;
}

function tint(g: BufferGeometry, hex: number, contrast=0) {
  g.deleteAttribute('uv');
  const p=g.getAttribute('position'), c=new Color(hex), rgb:number[]=[];
  for (let i=0;i<p.count;i++) {
    const gain=1+contrast*p.getY(i);
    rgb.push(c.r*gain,c.g*gain,c.b*gain);
  }
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  return g;
}

function plant(batch: CityGeometry, wood: Material,
  leaves: Material, old: Matrix4, seed: number) {
  const base=new Vector3().setFromMatrixPosition(old).setY(datum), scale=new Vector3().setFromMatrixScale(old);
  const j=seed-2634, phase=seed*2.4, height=scale.y+3.76+.24*Math.cos(phase);
  const reach=2.46+.52*(scale.x-2.7)+.22*Math.sin(phase*3);
  const path=j===3 || j===5 || j===7;
  const clear=path?3.12:2.54+.44*Math.sin(phase*.47);
  const fork=base.clone().addScaledVector(up,clear), volume=height-clear;
  if (!path) fork.add(new Vector3(.19*Math.sin(phase),0,.18*Math.cos(phase)));
  // The fourth and sixth roots border 2 m footway 1317174199. The sixth
  // centre is only 94.6 mm from the paving. No stake or exposed root there.
  const radius=j===5?.068:j===3?.106:height*.019;
  function stem(from:Vector3,to:Vector3,r:number,n:number) {
    const axis=to.clone().sub(from);
    const g=new CylinderGeometry(r*.57,r,axis.length(),n,1,true);
    batch.add(tint(g,0x66503e),wood,from.clone().lerp(to,.5).toArray(),new Quaternion().setFromUnitVectors(up,axis.normalize()));
  }
  stem(base.clone().addScaledVector(up,-.04),fork.clone().addScaledVector(up,.08),radius,7);
  const pos:number[]=[],uv:number[]=[],normals:number[]=[];
  // Keep the opaque, uneven lobes at every zoom. Fine leaf sprays share
  // Shanghai's existing branch atlas and can recede without losing the tree.
  for (let i=0;i<5;i++) {
    const angle=phase+i*2.4, top=i===4, width=reach*(top?.51:.409+.068*Math.sin(angle));
    const depth=volume*(top?.24:.215+.033*Math.sin(2*angle));
    const side=new Vector3(Math.cos(angle),0,Math.sin(angle));
    const centre=fork.clone().addScaledVector(up,volume*(top?.714:.29+.071*i+.042*Math.cos(phase)))
      .addScaledVector(side,reach*(top?.16:.56+.067*Math.sin(phase)));
    stem(fork,centre,radius*.48,4);
    const crown=new IcosahedronGeometry(1,0);
    const p=crown.getAttribute('position');
    // Radial normals keep the five component crowns soft at street level.
    crown.setAttribute('normal',p.clone());
    for (let a=0;a<p.count;a++) {
      const v=new Vector3().fromBufferAttribute(p,a);
      v.multiplyScalar(.96+.143*Math.cos(angle+v.x*7+v.y*4+v.z*3));
      p.setXYZ(a,v.x,v.y,v.z);
    }
    tint(crown,[0x3d632e,0x456737,0x567936,0x496330][(j*3+i)&3],.64);
    crown.scale(width,depth,width*.89).rotateY(angle);
    batch.add(crown,wood,centre.toArray());
    for (let k=0;k<16;k++) {
      // Tangent sprays remain visible from oblique views instead of
      // presenting their edges to a pedestrian. Vary the tilt at the top.
      const a=angle+k*2.39996, dy=(k+.55)/8-1, r=Math.sqrt(1-dy*dy);
      const radial=new Vector3(Math.cos(a),0,Math.sin(a));
      const tangent=new Vector3(-radial.z,0,radial.x), sweep=.72*Math.sin(a*4.7);
      const across=tangent.clone().addScaledVector(up,-sweep).normalize();
      const axis=up.clone().addScaledVector(radial,.64+.44*Math.sin(a*5)-dy*.69)
        .addScaledVector(tangent,sweep).normalize();
      const anchor=centre.clone().addScaledVector(radial,width*.987*r).addScaledVector(up,dy*depth);
      if (k===0) {
        // A low inward-facing spray crosses each fork at the edge of the dark core.
        anchor.copy(fork).addScaledVector(up,.293*volume).addScaledVector(side,.38*reach);
        axis.copy(side).addScaledVector(up,.36).normalize();
        across.set(-side.z,.17,side.x).normalize();
      }
      const normal=anchor.clone().sub(fork).addScaledVector(up,-volume*.25).normalize();
      const size=(.767+.18*Math.sin(1.17*a))*Math.min(width+.14,1.53);
      for (const [s,t] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]]) {
        const v=anchor.clone().addScaledVector(axis,size*t).addScaledVector(across,size*.61*s);
        const bottom=base.y+(path?2.90:clear-.22);
        pos.push(v.x,v.y<bottom ? bottom+.18*(v.y-bottom) : v.y,v.z);
        normals.push(normal.x,normal.y,normal.z);
        uv.push(s<0?.002:.445,t<0?.995:.005);
      }
    }
  }
  const cards=new BufferGeometry();
  cards.setAttribute('position',new Float32BufferAttribute(pos,3));
  cards.setAttribute('normal',new Float32BufferAttribute(normals,3));
  cards.setAttribute('uv',new Float32BufferAttribute(uv,2));
  batch.add(cards,leaves);
  // Reuse the old ellipsoid as the shaded core. Its XZ and the instance
  // buffer length stay unchanged even after other sites have been bound.
  return old.clone().scale(new Vector3(reach*.406/scale.x,volume*.281/scale.y,reach*.39/scale.z))
    .setPosition(base.clone().addScaledVector(up,clear+volume*.502));
}

export function attachMagnoliaSouth(parent: Group, layers: Group, polygons: ShanghaiPolygon[], material: MaterialFactory, roads: ShanghaiRoad[] = []) {
  const root=parent.children.find(o=>o.userData.spaceId==='root');
  if (!root || !root.matrix.equals(identity) || layers.children.some(o=>o.userData.spaceRiverDetail===name)) return;
  const trees=root.children.find(o=>o.userData.spaceId==='root/148');
  const grass=root.children.find(o=>o.userData.spaceId==='root/69');
  const support=plinth(root,polygons);
  const grove = trees instanceof InstancedMesh && trees.visible && trees.matrix.equals(identity) &&
    trees.geometry.attributes.position?.count===240 && grass instanceof Mesh && grass.visible &&
    !Array.isArray(trees.material) && trees.material.userData.spaceMaterialId==='material-23' &&
    grass.matrix.equals(identity) ? groves.flatMap(g=>locate(trees,grass,polygons,g)) : [];
  if (!support && !grove.length) return;
  // The local leaf atlas receives a weak night wash, below the Expo gate
  // foliage. No new lights, textures or additional material batches.
  const batch=new CityGeometry(), solids=material(0xffffff,.008,.92,.002);
  solids.vertexColors=true;
  solids.name='Magnolia south | solid planting and recessed footing';
  if (support) batch.add(tint(support,0x746f65),solids);
  const cores:Matrix4[]=[];
  let leaves: Material | undefined;
  if (grove.length && trees instanceof InstancedMesh) {
    leaves=plantMaterial(material(0xd4e0b9,0,.92,.008));
    transmitMagnoliaLeaves(leaves);
    leaves.name='Magnolia south | outer leaves';
    const m=new Matrix4();
    for (const {slot,seed} of grove) {
      trees.getMatrixAt(slot,m);
      cores.push(plant(batch,solids,leaves,m,seed));
    }
  }
  const node=batch.finish();
  node.userData.spaceRiverDetail=name;
  node.name='Oriental Sports Center | Magnolia south';
  for (const child of node.children) if (child instanceof Mesh && child.material===leaves) child.castShadow=false;
  layers.add(node);
  if (grove.length && trees instanceof InstancedMesh) {
    cores.forEach((core,i)=>trees.setMatrixAt(grove[i].slot,core));
    trees.instanceMatrix.needsUpdate=true;
    if (grass instanceof Mesh && roads.length) {
      const ids=new Set(groves.flatMap(g=>g.lawns.map(([id])=>id)));
      const parks=polygons.filter(p=>p.kind==='green' && ids.has(p.id));
      finishMagnoliaGrass(grass,parks,roads,cores,material);
    }
  }
}
