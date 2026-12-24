// Rebuild the lightweight, versioned silhouettes shipped beside skyline.
// Only procedural geometry enters this asset. Full meshes run in a Web Worker.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const client=fileURLToPath(new URL('../../../core/packages/client/',import.meta.url));
const require=createRequire(resolve(client,'package.json'));
const {outputFiles}=require('esbuild').buildSync({
  stdin:{resolveDir:client,contents:`
    export { FontLoader } from 'three/addons/loaders/FontLoader.js';
    export { lujiazuiSites } from './app/[lang]/space/space-shanghai-lujiazui';
    export { siteMaterial } from './app/[lang]/space/space-shanghai-site-material';
  `},
  platform:'node',bundle:true,format:'esm',write:false,
});
const {FontLoader,lujiazuiSites,siteMaterial}=await import('data:text/javascript;base64,'+
  Buffer.from(outputFiles[0].contents).toString('base64'));
const path=name=>resolve(client,'public/assets/space/shanghai-v1',name);
const read=name=>JSON.parse(readFileSync(path(name),'utf8'));
const font=new FontLoader().parse(read('sign-font.json'));
const {polygons,roads}=read('huangpu.json');
const preview=[];
let triangles=0,detail=0;
for(const site of lujiazuiSites(polygons,roads)){
  const group=site.create(siteMaterial,font);
  const parts=[];
  for(const mesh of group.children){
    assert(mesh.isMesh && !mesh.children.length && !Array.isArray(mesh.material));
    const m=mesh.material, g=mesh.geometry;
    const key=m.userData.spaceShaderKey??m.customProgramCacheKey();
    const exact=/pudong-glass-mirror|vanity|spa-v1/.test(key);
    const step=exact?0:site.district==='bund'?3:6;
    const pos=g.attributes.position.array, idx=g.index?.array;
    const size=idx?.length??pos.length/3;
    const cells=new Map(),points=[],ix=[],faces=new Set();
    const vertex=i=>{
      const k=3*(idx?idx[i]:i);
      const a=pos[k],b=pos[k+1],c=pos[k+2];
      const id=step?Math.round(a/step)+65536*(Math.round(b/step)+65536*Math.round(c/step)):k;
      if(!cells.has(id)) {
        cells.set(id,points.length/3);
        if(step) points.push(Math.round(a*10),Math.round(b*10),Math.round(c*10));
        else points.push(a,b,c);
      }
      return cells.get(id);
    };
    for(let i=0;i<size;i+=3){
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
      if(a===b||b===c||a===c)continue;
      const id=a+65536*(b+65536*c);
      if(faces.has(id))continue;
      faces.add(id);
      ix.push(a,b,c);
    }
    g.computeBoundingBox();
    const bounds=[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()];
    mesh.updateMatrix();
    detail+=size/3; triangles+=ix.length/3;
    parts.push({name:mesh.name,color:m.color.getHex(),metal:m.metalness,rough:m.roughness,
      key,light:m.userData.spaceIllumination,side:m.side,shadow:mesh.castShadow,receive:mesh.receiveShadow,
      transform:mesh.matrix.toArray(),order:mesh.renderOrder,bounds,exact,
      points:ix.length?points:[],ix});
  }
  preview.push({key:site.key,name:group.name,position:group.position.toArray(),parts});
}
const data=gzipSync(JSON.stringify(preview),{level:9});
console.log({sites:preview.length,triangles,detail,bytes:data.length});
writeFileSync(path('districts-261224.json.gz'),data);
