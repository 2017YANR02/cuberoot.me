import { InstancedMesh, Matrix4, type Object3D } from 'three';
import type { Plan } from './space-shanghai-block';

// Centroids from parkSeeds(huangpu.polygons). The base GLB and the
// lightweight scene have different instance orders and seed limits.
const riparian:Plan=[
  [-4650.067,12108.067],[-4613.967,12305.867],[-4574,12349.667],[-4586.3,12204.8],
  [-4601.933,12111.033],[-4616.2,12067.667],[-4637.834,12107.134],[-4599.533,12299.9],
  [-4580.267,12262.034],[-4610.733,12101.233],[-4611.767,12201.567],[-4597.867,12188.567],
];
export const riparianKey='huabinLongtengRiparian';
// The north bank of the inlet belongs to the next green, way/868402193.
const marina:Plan=[
  [-4576.8,11513.833],[-4636.633,11725.2],[-4674.133,11933.767],[-4666.233,12002],
  [-4606.167,11915.4],[-4548.1,11613.567],[-4516.633,11498.666],[-4525.2,11475.8],
  [-4565.7,11512.634],[-4649.967,11814.066],[-4652.533,11982.466],[-4601.467,11863.7],
  [-4539.4,11574.366],[-4552.3,11514.833],[-4637.3,11847.033],[-4602.4,11832.134],
  [-4567.7,11597.6],[-4605.233,11758.9],
];
export const marinaKey='huabinLongtengMarinaGrove';
// Two centroid crowns of way/50330793 sit over the courts and the
// coloured paving in front of the Longhua waterfront arcade.
const longhua:Plan=[[-4337.433,11209.566],[-4287.067,11135.966]];
export const longhuaKey='huabinLonghuaPromenade';

// Hide only verified park proxies after loading their surveyed replacement.
// Keep mesh.count, instance order and the source geometry intact. Other
// riverside gardens address their own slots later, when they come into view.
export function retireLongtengCanopies(root:Object3D,sites:ReadonlySet<string>) {
  const active:Plan=[];
  if(sites.has(riparianKey))active.push(...riparian);
  if(sites.has(marinaKey))active.push(...marina);
  if(sites.has(longhuaKey))active.push(...longhua);
  if(!active.length)return 0;
  const xs=active.map(p=>p[0]),zs=active.map(p=>p[1]);
  const west=Math.min(...xs)-.003,east=Math.max(...xs)+.003,north=Math.min(...zs)-.003,south=Math.max(...zs)+.003;
  const old=new Matrix4(),buried=new Matrix4().makeScale(.001,.001,.001);
  let retired=0;
  root.traverse(node=>{
    if(!(node instanceof InstancedMesh)||node.geometry.attributes.position?.count!==240)return;
    if(!node.userData.spaceParkTrees&&(node.userData.spaceId!=='root/148'||
      Array.isArray(node.material)||node.material.userData.spaceMaterialId!=='material-23'))return;
    let dirty=false;
    for(let i=0;i<node.count;i++) {
      node.getMatrixAt(i,old);
      const a=old.elements,x=a[12],z=a[14];
      if(Math.abs(a[13]-3)>.003||x<west||x>east||z<north||z>south||
        !active.some(([u,v])=>Math.abs(x-u)<.003&&Math.abs(z-v)<.003))continue;
      const sx=Math.hypot(a[0],a[2]),sy=a[5],sz=Math.hypot(a[8],a[10]);
      if(Math.abs(sx+1.3-sy)>.003||![4,5,6].some(h=>Math.abs(h-sy)<.003)||
        Math.min(Math.abs(sz-2.8),Math.abs(sz-3.8))>.003)continue;
      node.setMatrixAt(i,buried.setPosition(x,-3,z));
      dirty=true;
      retired++;
    }
    if(dirty)node.instanceMatrix.needsUpdate=true;
  });
  return retired;
}
