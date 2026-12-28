import { Group, InstancedMesh, Matrix4, Object3D } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plus, rise, sportsVenue, type V, type Venue } from './space-shanghai-oriental-sports-kit';
import { parkSeeds, plantMaterial } from './space-shanghai-planting';

// The WES park across the north basin. Only this lawn has the slender staked
// saplings in Marcus Bredt's view of the natatorium. Keep each exported seed
// in plan and use its original shared-material instance for the crown core.
// https://oss.gooood.cn/uploads/2011/07/010-shanghai-oriental-sports-center-gmp-960x640.jpg
const lawn = 'way/447994715';
const count = 22;
const firstSeed = 2552; // original unfiltered parkSeeds index in huangpu.json
const expected = new WeakMap<Object3D, { full: Matrix4; core: Matrix4 }[]>();

function gardener(k: Venue) {
  const bark = k.surface('trunks and stakes',0x594031,.05,.92,.028);
  const leaf = plantMaterial(k.surface('cutout branches',0xe4ecd1,.01,.94,.025));
  const spray = (a: V,b: V,t: number,roll: number,r: number)=>{
    const edge = (p: V,w: number)=>plus(p,[-Math.sin(t)*w,roll*w,Math.cos(t)*w]);
    k.quad(leaf,edge(a,-r),edge(a,r),edge(b,r),edge(b,-r),
      [[.002,.995],[.445,.995],[.445,.005],[.002,.005]]);
  };
  return (base: V,i: number,low: boolean)=>{
    const scale = 1+.107*Math.sin(i*13.04)+.046*Math.cos(3.71*i);
    const height = (low?1.78:4.32)*scale, width = (low?1.1:.87)*scale;
    const depth = (low?.94:1.42)*scale;
    const trunk = rise(base,height-.22*depth);
    k.stick(bark,base,trunk,low?.101:.088,undefined,false);
    const stake = (low?.94:1.61)*scale;
    const collar = rise(base,stake);
    k.stick(bark,rise(collar,-.045),rise(collar,.047),.13);
    for (let j=0;j<3;j++) {
      const t=2*Math.PI*j/3+i*1.53;
      const delta=(r: number,h: number): V=>[r*Math.cos(t),h,r*Math.sin(t)];
      const p=plus(base,delta((low?.73:.88)*scale,0));
      k.stick(bark,p,plus(collar,delta(.04,.04)),.035,undefined,false);
      k.stick(bark,rise(p,-.012),rise(p,.27),.053);
      k.stick(bark,rise(trunk,-.56*depth),plus(trunk,delta(.61*width,.21*depth)),.043,undefined,false);
    }
    const centre=rise(base,height);
    for (let j=0;j<19;j++) {
      const t=i*1.53+j*2.4, a=Math.sin(4.77*t), b=Math.cos(t*5.21);
      const point=(r: number,h: number)=>plus(centre,[Math.cos(t)*r*width,h*depth,Math.sin(t)*r*width]);
      const start=point(.19,-.73+.23*a), end=point(.85+.26*b,.26+.36*a);
      const halfWidth=(low?.51:.43)*scale;
      spray(start,end,t,.47*b,halfWidth);
      if (j%3===0) spray(point(.12,-.16),point(.43+.27*b,.93+.12*a),t-.18,.31*a,halfWidth);
      else spray(point(.49,-.05+.32*a),point(1+.15*a,-.61+.23*b),t+.27,.4*a,halfWidth*.83);
    }
    return { height, width, depth };
  };
}

export const magnoliaGroveDetails: ShanghaiSite = {
  key: 'orientalSportsMagnoliaGrove', ways: [], requires: [447994710],
  build(lots, material, font, _roads, map) {
    const park=map?.find(p=>p.id===lawn && p.kind==='green');
    // Triangulate only this polygon. The order of its local seeds is
    // independent of which other parks have been authored since export.
    const seeds=park && parkSeeds([park],count+1);
    if (seeds?.length!==count || seeds.some(p=>p.id!==lawn)) return new Group();
    const ox=Math.round(seeds[0].position[0]), oz=Math.round(seeds[0].position[2]);
    const k=sportsVenue('Magnolia basin park',[ox,oz],0,lots,material,font);
    const plant=gardener(k), dummy=new Object3D();
    const matrices=seeds.map(({position:[x,y,z]},j)=>{
      const i=firstSeed+j;
      dummy.position.set(x,y,z);
      dummy.rotation.y=i*2.4;
      dummy.scale.set(2.7+i%3,4+i%3,2.8+i%2);
      dummy.updateMatrix();
      const full=dummy.matrix.clone();
      const low=j%5===1 || j%5===4;
      const {height,width,depth}=plant([x-ox,-.1,z-oz],i,low);
      dummy.position.y=-.75+height;
      dummy.scale.set(width*(low?.61:.38),depth*.61,width*(low?.58:.35));
      dummy.updateMatrix();
      return {full,core:dummy.matrix.clone()};
    });
    const grove=k.complete();
    expected.set(grove,matrices);
    return grove;
  },
};

// makeTrees adds the bootstrap mesh after the detail catalogue, before the
// first camera update. Narrow previews without this lawn keep the old view.
export function bindExpo26Grove(parent: Group, layers: Group, source: 'bootstrap'|'blender') {
  const grove=layers.children.find(o=>o.userData.spaceRiverDetail===magnoliaGroveDetails.key);
  const matches=grove && expected.get(grove);
  if (!matches || !grove) return;
  const root=parent.children.find(o=>o.userData.spaceId==='root') ?? parent;
  function locate() {
    const mesh=root.children.find((o): o is InstancedMesh=>o instanceof InstancedMesh &&
      o.geometry.attributes.position?.count===240 && o.count>=count && (
        source==='bootstrap' ? o.userData.spaceId===undefined :
          o.userData.spaceId==='root/148' && o.userData.spaceInstanceCount===2524 &&
          o.count===2524 && !Array.isArray(o.material) && o.material.userData.spaceMaterialId==='material-23'
      ));
    if (!mesh || !mesh.matrix.equals(new Matrix4())) return;
    const old=new Matrix4();
    // Verify the complete sequence of translations, rotations and scales
    // before touching any instance. Keep the actual GLB floats for restore.
    const agrees=(slot: number,index: number)=>{
      mesh.getMatrixAt(slot,old);
      const a=old.elements,b=matches![index].full.elements;
      for (let i=0;i<16;i++) if (!(Math.abs(a[i]-b[i])<.0006)) return false;
      return true;
    };
    for (let start=0;start<=mesh.count-count;start++) {
      if (!agrees(start,0)) continue;
      const original=[old.clone()];
      for (let i=1;i<count;i++) {
        if (!agrees(start+i,i)) return;
        original.push(old.clone());
      }
      return { mesh,start,original };
    }
  }
  let target: ReturnType<typeof locate>, checked=false, active=false;
  return ()=>{
    if (!checked && grove.visible) { target=locate(); checked=true; }
    if (!target) { grove.visible=false; return; }
    if (active===grove.visible) return;
    active=grove.visible;
    const {mesh,start,original}=target;
    for (let i=0;i<count;i++) mesh.setMatrixAt(start+i,active?matches[i].core:original[i]);
    mesh.instanceMatrix.addUpdateRange(start*16,count*16);
    mesh.instanceMatrix.needsUpdate=true;
  };
}
