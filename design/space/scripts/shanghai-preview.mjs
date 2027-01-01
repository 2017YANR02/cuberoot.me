// Rebuild the lightweight, versioned silhouettes shipped beside skyline.
// Only procedural geometry enters this asset. Full meshes run in a Web Worker.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createWriteStream, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { createGzip, gunzipSync } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { compileFunction } from 'node:vm';

const client=fileURLToPath(new URL('../../../core/packages/client/',import.meta.url));
const require=createRequire(resolve(client,'package.json'));
const {outputFiles}=require('esbuild').buildSync({
  stdin:{resolveDir:client,contents:`
    export { silhouetteFile, encodeSilhouette, decodeSilhouette } from './app/[lang]/space/space-shanghai-silhouettes';
    export { FontLoader } from 'three/addons/loaders/FontLoader.js';
    export { lujiazuiSites } from './app/[lang]/space/space-shanghai-lujiazui';
    export { riverfrontParcels } from './app/[lang]/space/space-shanghai-banks31';
    export { siteMaterial } from './app/[lang]/space/space-shanghai-site-material';
  `},
  platform:'node',bundle:true,format:'cjs',minifyWhitespace:true,write:false,
});
// Match lujiazui_parts.mjs: avoid a second, base64-encoded copy of all sites.
const bundle={exports:{}};
compileFunction(outputFiles[0].text,['module','exports','require'],
  {filename:'shanghai-preview.cjs'})(bundle,bundle.exports,require);
outputFiles.length=0;
const {FontLoader,lujiazuiSites,siteMaterial,silhouetteFile,encodeSilhouette,decodeSilhouette}=bundle.exports;
const path=name=>resolve(client,'public/assets/space/shanghai-v1',name);
const staging=process.env.CUBEROOT_SPACE_STAGE_MAP==='1'
  ? fileURLToPath(new URL('../../../.local-data/space/shanghai-stage/shanghai-v1/',import.meta.url)) : null;
const read=name=>JSON.parse(readFileSync(path(name),'utf8'));
const font=new FontLoader().parse(read('sign-font.json'));
const {polygons,roads}=staging?JSON.parse(readFileSync(resolve(staging,'huangpu.json'),'utf8')):read('huangpu.json');
const sites=lujiazuiSites(polygons,roads);
// Reuse untouched, already encoded districts. A refresh replaces entire
// sites so the worker and the silhouette agree on material names and order.
const riverSites=new Set(bundle.exports.riverfrontParcels.map(site=>site.key));
const [mode,output,...requested]=process.argv.slice(2).flatMap(value=>value==='--riverfront'?[...riverSites]:[value]);
const rebuild=new Set(requested);
let existing=[];
if (mode!==undefined) {
  assert((mode==='--append' || mode==='--refresh') && /^districts-[\d-]+\.json\.gz$/.test(output) &&
    output!==silhouetteFile && requested.length,'Usage: --append|--refresh <new-file> <site...>');
  assert.equal(rebuild.size,requested.length,'Repeated district');
  const previous=JSON.parse(gunzipSync(readFileSync(path(silhouetteFile))));
  assert.equal(previous.version,3);
  existing=previous.districts.filter(s=>mode!=='--refresh' || !rebuild.has(s.key));
  // The catalogue also includes unpublished additions. Keep those out of
  // an incremental preview and retain every previously published district.
  const selected=[...existing.map(s=>s.key),...requested];
  assert.equal(new Set(selected).size,selected.length,'Duplicate site in incremental preview');
  const available=new Set(sites.map(s=>s.key));
  for(const key of selected)assert(available.has(key),'Missing district '+key);
}
const preview=[];
let triangles=0,detail=0;
for(const site of sites){
  if(mode && !rebuild.has(site.key))continue;
  let group;
  try {
    group=site.create(siteMaterial,font);
  } catch (cause) {
    throw new Error('Cannot generate Shanghai district '+site.key,{cause});
  }
  const parts=[];
  assert(group.children.length, 'No geometry for '+site.key);
  assert(!preview.some(p=>p.key===site.key), 'Duplicate district '+site.key);
  const names=new Set();
  for(const mesh of group.children){
    assert(mesh.name && !names.has(mesh.name), 'Missing or duplicate material batch in '+site.key+': '+mesh.name);
    names.add(mesh.name);
    assert(mesh.isMesh && !mesh.children.length && !Array.isArray(mesh.material));
    const m=mesh.material, g=mesh.geometry;
    const key=m.userData.spaceShaderKey??m.customProgramCacheKey();
    // Decimetre rounding can bury a 98.5 mm curb or flatten a trunk.
    // Keep the small entrance meshes intact and thin only whole leaf cards.
    const forecourt=mesh.name.includes(' Forecourt ');
    const crowns=forecourt && key==='pudong-branches-v1' && mesh.name.endsWith(' crowns');
    const exact=forecourt || /pudong-glass-mirror|vanity|spa-v1/.test(key);
    const tank=site.key.startsWith('westBund');
    const tiny=tank&&(/xuhui-(flower|shrub|reed)-v1/.test(key) || site.key.startsWith('westBundMeadow'));
    // Six-metre clustering collapses both sides of the recessed atriums
    // into the surrounding floor plates. Keep the original large faces
    // at decimetre precision and omit the tiny mullion triangles instead.
    // Preserve the continuous curved skins and signage on the western
    // towers. Cluster tree cards as before to avoid a halo of flat shards.
    const office=/^westBund(Twin|AIPlaza|Lumina|Media)/.test(site.key)&&key!=='xuhui-tree-v1';
    const riverBlock=/^bank[A-Z]+\d+$/.test(site.key)||riverSites.has(site.key);
    const campus=/^xuhui[XYZ]$/.test(site.key)||office;
    const skin=office&&/ (porcelain|curtain|sky-lobby|lobby|crown-light|shadow-pane)$/.test(mesh.name);
    // A painted circle is only a few cm above the tarmac. Round its
    // height upwards to keep the marking readable on the coarser surface.
    const marking=site.key==='westBundAirfield' && / (taxiway|threshold)$/.test(mesh.name);
    const step=exact?0:campus?.1:marking?.15:site.key==='westBundAirRotor'?.48
      :site.key==='westBundAirTower'?.93:tank?2.45:riverBlock?.1:site.district==='bund'?3:6;
    const pos=g.attributes.position.array, idx=g.index?.array;
    const size=idx?.length??pos.length/3;
    assert(size>0 && size%3===0,'Invalid triangle count for '+site.key+' '+mesh.name);
    const cells=new Map(),points=[],ix=[],faces=new Set();
    const vertex=i=>{
      const k=3*(idx?idx[i]:i);
      const a=pos[k],b=pos[k+1],c=pos[k+2];
      const id=step?Math.round(a/step)+65536*(Math.round(b/step)+65536*Math.round(c/step)):k;
      if(!cells.has(id)) {
        cells.set(id,points.length/3);
        if(step) points.push(Math.round(a*10),marking?Math.ceil(b*10):Math.round(b*10),Math.round(c*10));
        else points.push(a,b,c);
      }
      return cells.get(id);
    };
    for(let i=0;!tiny && i<size;i+=3){
      if(crowns && size%6===0 && i%24>=6) continue;
      if(!forecourt && ((campus&&!skin)||riverBlock)) {
        const a=(idx?idx[i]:i)*3,b=(idx?idx[i+1]:i+1)*3,c=(idx?idx[i+2]:i+2)*3;
        const u=pos[b]-pos[a],v=pos[b+1]-pos[a+1],w=pos[b+2]-pos[a+2];
        const x=pos[c]-pos[a],y=pos[c+1]-pos[a+1],z=pos[c+2]-pos[a+2];
        const area2=(v*z-w*y)**2+(w*x-u*z)**2+(u*y-v*x)**2;
        // Preserve real floor heights and bright window apertures. Broad
        // panels are still visible far across the river, narrow trim is not.
        const limit=riverBlock && m.userData.spaceIllumination ? .55 : 2.12;
        if(area2<limit**2)continue;
      }
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
      if(a===b||b===c||a===c)continue;
      const id=a+65536*(b+65536*c);
      if(faces.has(id))continue;
      faces.add(id);
      ix.push(a,b,c);
    }
    // Clustering can collapse all triangles touching a vertex. Compact
    // only the unused points, keeping the face order and full-detail bounds.
    if (ix.length) {
      const live=new Uint32Array(points.length/3);
      for (const i of ix) live[i]=1;
      let next=0;
      for (let i=0;i<live.length;i++) if (live[i]) {
        live[i]=next;
        for (let j=0;j<3;j++) points[next*3+j]=points[i*3+j];
        next++;
      }
      points.length=next*3;
      for (let i=0;i<ix.length;i++) ix[i]=live[ix[i]];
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
  // The startup scene only needs the coverage, geometry silhouettes and rigs.
  // Keep the heavy modelling modules in the detail worker.
  const {key,ids,walks,openings,replanted,greens} = site;
  preview.push({key,district:site.district,ids,walks,openings,replanted,greens,facadeLighting:group.userData.facadeLighting,
    name:group.name,position:group.position.toArray(),parts});
}
for (const district of preview) for (const p of district.parts) {
  const original={points:p.points.slice(),ix:p.ix.slice()};
  encodeSilhouette(p);
  const copy={points:p.points.slice(),ix:p.ix.slice(),exact:p.exact};
  decodeSilhouette(copy);
  for(const field of ['points','ix']) {
    assert(original[field].every((v,i)=>copy[field][i]===v),district.key+' '+p.name+' '+field);
  }
}
const byKey=new Map([...existing,...preview].map(d=>[d.key,d]));
assert.equal(byKey.size,mode?existing.length+rebuild.size:sites.length);
const districts=sites.filter(s=>byKey.has(s.key)).map(site=>byKey.get(site.key));
assert.equal(districts.length,byKey.size,'District catalogue contains repeated keys');
// Emit exactly the same JSON one district at a time. A single stringify
// held the entire city as both UTF-16 and UTF-8 next to the decoded geometry.
function* serializeDistricts() {
  yield '{"version":3,"districts":[';
  for (let i=0;i<districts.length;i++) {
    if (i) yield ',';
    yield JSON.stringify(districts[i]);
  }
  yield ']}';
}
// Readers can refresh the city while a preview is being rebuilt.
const target=staging?resolve(staging,output??silhouetteFile):path(output??silhouetteFile);
const stage=target+'.'+process.pid+'.tmp';
try {
  await pipeline(serializeDistricts(),createGzip({level:9}),createWriteStream(stage,{flags:'wx'}));
  const bytes=statSync(stage).size;
  renameSync(stage,target);
  console.log({sites:preview.length,triangles,detail,bytes});
} finally {
  rmSync(stage,{force:true});
}
