import * as THREE from 'three';
import interiors from './space-shanghai-interiors.json';
import { westBundExposure } from './space-xuhui-exposure';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { ShanghaiData } from './space-shanghai';
import type { Result } from './space-shanghai-detail.worker';
import { silhouetteFile, decodeSilhouette } from './space-shanghai-silhouettes';
import { ShanghaiStream, type ProceduralPart } from './space-shanghai-stream';

type FaceBatch = {
  name:string; key:string; color:number; metal:number; rough:number; side:THREE.Side;
  order:number; shadow:boolean; receive:boolean; light:number; transform:number[];
  points:number[]; ix:number[]; exact:boolean; bounds:number[];
};
type Coverage = Pick<ReturnType<typeof import('./space-shanghai-lujiazui').lujiazuiSites>[number],
  'key' | 'ids' | 'walks' | 'openings' | 'replanted' | 'greens'>;
type District = Coverage & {
  district?: 'bund' | 'xuhui' | 'pudong';
  name:string; position:number[]; parts:FaceBatch[]; facadeLighting?: unknown;
};

export async function fetchDistricts(signal:AbortSignal):Promise<District[]> {
  const response = await fetch('/assets/space/shanghai-v1/'+silhouetteFile,{signal});
  if (!response.ok) throw Error('District HTTP ' + response.status);
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > 32*1024*1024) throw Error('District size');
  const raw = new Response(bytes);
  const file:{version:number; districts:District[]}=await (new Uint8Array(bytes)[0] === 31
    ? new Response(raw.body!.pipeThrough(new DecompressionStream('gzip'))) : raw).json();
  if (file.version!==3 || !Array.isArray(file.districts) || !file.districts.length) throw Error('Unexpected district format');
  const keys = new Set<string>();
  for (const district of file.districts) {
    if (!district.key || keys.has(district.key) || ![district.ids,district.walks,district.openings,
      district.replanted,district.greens,district.parts].every(Array.isArray)) throw Error('Invalid district ' + district.key);
    keys.add(district.key);
    for (const part of district.parts) decodeSilhouette(part);
  }
  return file.districts;
}

// One job at a time so the next district can always follow the newest camera.
// Only typed arrays cross back. The render thread owns all Three.js objects.
function districtBuilder(map:ShanghaiData, font:Font, signal:AbortSignal) {
  let worker:Worker | undefined;
  let fail:((error:Error)=>void) | undefined;
  signal.addEventListener('abort',() => {
    worker?.terminate();
    fail?.(new Error('Scene disposed'));
  },{once:true});
  return async (key:string, ids:string[], names:string[]) => {
    signal.throwIfAborted();
    if (!worker) {
      worker = new Worker(new URL('./space-shanghai-detail.worker.ts',import.meta.url), {type:'module'});
      worker.postMessage({map,font:font.data});
    }
    const active=worker;
    const details = await new Promise<Result>((resolve,reject) => {
      fail=reject;
      active.onmessage = (event:MessageEvent<Result>) => resolve(event.data);
      active.onerror = error => {
        active.terminate();
        worker=undefined;
        reject(Error(error.message));
      };
      active.postMessage(key);
    }).finally(()=>{ fail=undefined; active.onmessage=null; });
    const parts=details.details;
    if (key!==details.key || !parts || parts.length!==ids.length || parts.some((p,i)=>p.name!==names[i]))
      throw Error(details.error ?? 'Stale Shanghai district ' + key);
    return new Map(parts.map((part,i) => {
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.BufferAttribute(part.position,3));
      geometry.setAttribute('normal',new THREE.BufferAttribute(part.normal,3));
      geometry.setAttribute('uv',new THREE.BufferAttribute(part.uv,2));
      if (part.index) geometry.setIndex(new THREE.BufferAttribute(part.index,1));
      return [ids[i],geometry];
    }));
  };
}

export function attachDistricts(districts:District[], root:THREE.Group, map:ShanghaiData, font:Font,
  restore:(m:THREE.MeshStandardMaterial)=>void, night:{value:number}, signal:AbortSignal, redraw:()=>void, narrow:boolean) {
  const build=districtBuilder(map,font,signal);
  const nodes=new Map<string,THREE.Mesh>();
  // One draw per distant district in both the main and river passes. Keep
  // the full shader set on the original group for close views.
  const distant=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,side:THREE.DoubleSide});
  distant.onBeforeCompile=shader=>{
    shader.uniforms.cityNight=night;
    shader.vertexShader='attribute float districtLight; varying float fixture;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nfixture=districtLight;');
    shader.fragmentShader='uniform float cityNight; varying float fixture;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*cityNight*fixture;');
  };
  const parts:ProceduralPart[]=districts.map(({key,name,position,parts,facadeLighting,district})=>{
    const group=new THREE.Group();
    group.name=name;
    group.userData[district==='pudong'?'spacePudongSite':'spaceBundSite']=key;
    if (facadeLighting) group.userData.facadeLighting=facadeLighting;
    group.position.fromArray(position);
    root.add(group);
    const ids=parts.map((part,i)=>{
      const id=key+'/'+i;
      const material=new THREE.MeshStandardMaterial({color:part.color,metalness:part.metal,roughness:part.rough,side:part.side});
      material.name=part.name;
      material.userData.spaceShaderKey=part.key;
      material.userData.spaceIllumination=part.light;
      restore(material);
      const g=new THREE.BufferGeometry();
      const points=new Float32Array(part.points);
      if (!part.exact) for(let i=0;i<points.length;i++) points[i]*=.1;
      g.setAttribute('position',new THREE.BufferAttribute(points,3));
      g.setIndex(part.ix);
      // Split corners for crisp edges on the low-poly facades.
      const far=g.toNonIndexed();
      far.computeVertexNormals();
      far.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(part.ix.length*2),2));
      far.boundingBox=new THREE.Box3(new THREE.Vector3().fromArray(part.bounds),new THREE.Vector3().fromArray(part.bounds,3));
      far.boundingSphere=far.boundingBox.getBoundingSphere(new THREE.Sphere());
      const mesh=new THREE.Mesh(far,material);
      mesh.name=part.name;
      mesh.castShadow=part.shadow;
      mesh.receiveShadow=part.receive;
      mesh.renderOrder=part.order;
      mesh.applyMatrix4(new THREE.Matrix4().fromArray(part.transform));
      nodes.set(id,mesh);
      group.add(mesh);
      return id;
    });
    let display:((close:boolean)=>void)|undefined;
    // The floodgate is animated independently of the quay.
    if (key!=='creekMouth') {
      const shared:{far:THREE.BufferGeometry; start:number; end:number}[]=[];
      const identity=new THREE.Matrix4();
      let offset=0;
      const batches=ids.flatMap((id,i)=>{
        const mesh=nodes.get(id)!;
        if (!mesh.geometry.attributes.position.count) return [];
        const matrix=new THREE.Matrix4().fromArray(parts[i].transform);
        const far=mesh.geometry;
        const count=far.attributes.position.count;
        const g=new THREE.BufferGeometry();
        // The distant shader has no UV input. Keep mirror planes and
        // transformed meshes independent in their original local frames.
        if (!parts[i].exact && matrix.equals(identity)) {
          g.setAttribute('position',far.attributes.position);
          g.setAttribute('normal',far.attributes.normal);
          shared.push({far,start:offset,end:offset+count*3});
        } else {
          g.setAttribute('position',far.attributes.position.clone());
          g.setAttribute('normal',far.attributes.normal.clone());
          g.applyMatrix4(matrix);
        }
        offset+=count*3;
        const colors=new Float32Array(count*3);
        const color=parts[i].key==='xuhui-tree-v1'?new THREE.Color(0x628546):(mesh.material as THREE.MeshStandardMaterial).color;
        for(let j=0;j<count;j++)color.toArray(colors,j*3);
        g.setAttribute('color',new THREE.BufferAttribute(colors,3));
        g.setAttribute('districtLight',new THREE.BufferAttribute(new Float32Array(count).fill(westBundExposure(parts[i].name,parts[i].light??0)),1));
        return [g];
      });
      if (batches.length) {
        const geometry=mergeGeometries(batches);
        // mergeGeometries concatenates non-indexed batches in input order.
        // Hidden static meshes only need read-only views into that result.
        for (const {far,start,end} of shared) for (const name of ['position','normal']) {
          const view=geometry.attributes[name].array.subarray(start,end);
          far.setAttribute(name,new THREE.BufferAttribute(view,3));
        }
        const silhouette=new THREE.Mesh(geometry,distant);
        silhouette.position.copy(group.position);
        silhouette.castShadow=silhouette.receiveShadow=true;
        root.add(silhouette);
        display=close=>{ group.visible=close; silhouette.visible=!close; };
        display(false);
      }
    }
    const names=parts.map(p=>p.name);
    return {id:key,ids,site:key,display,indoor:Object.hasOwn(interiors, key),
      build:()=>build(key,ids,names)};
  });
  root.updateWorldMatrix(true,true);
  return new ShanghaiStream(parts,nodes,signal,redraw,narrow,night);
}
