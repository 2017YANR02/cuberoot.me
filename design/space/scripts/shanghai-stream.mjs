#!/usr/bin/env node
// Build from the verified export, never from a screenshot or the live scene.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {openSync,fstatSync,readSync,closeSync,existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,realpathSync,lstatSync,copyFileSync,constants,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {readGLB,splitCity} from './shanghai-geometry.mjs';
import {compactBase,verifyCompact} from './shanghai-compact.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const assets=resolve(root,'core/packages/client/public/assets/space');
const published=join(assets,'blender-v1');
const staged=process.env.CUBEROOT_SPACE_STAGE==='1';
const source=staged?resolve(root,'.local-data/space/shanghai-stage'):published;
const library=resolve(root,'.local-data/space/shanghai-stream');
const incrementDir=resolve(root,'.local-data/space/shanghai-increment');
const local=join(assets,'shanghai-stream');
const resourceManifest=resolve(root,'design/space/references/shanghai-resource-manifest-20261227.json');
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const filename=f=>f.sha256+'.'+f.format;
const index='index.json';
// Keep runtime dependencies in the stream manifest instead of making each
// district guess which source owns its collision and sound data.  These are
// repository-relative paths for auditability plus the URLs used by the web
// runtime.  The city GLB remains the only visual source for a streamed layer.
const sourcePaths=Object.freeze({
  blend:'design/space/scenes/shanghai.blend',
  export:'core/packages/client/public/assets/space/blender-v1/shanghai.glb',
  sidecar:'core/packages/client/public/assets/space/blender-v1/shanghai.json',
  runtimeGlb:'/assets/space/blender-v1/shanghai.glb',
  runtimeSidecar:'/assets/space/blender-v1/shanghai.json',
});
const collisionDependency=Object.freeze({
  kind:'procedural',
  map:'core/packages/client/public/assets/space/shanghai-v1/huangpu.json',
  runtime:'/assets/space/shanghai-v1/huangpu.json',
  builder:'core/packages/client/app/[lang]/space/space-shanghai-terrain.ts',
  contract:'ShanghaiTerrain-v1',
});
const audioDependency=Object.freeze({
  kind:'shared-city',
  root:'core/packages/client/public/assets/space/sounds',
  runtime:'/assets/space/sounds/',
  pattern:'/assets/space/sounds/{clip}.mp3',
  loader:'core/packages/client/app/[lang]/space/space-sound-mixer.ts',
  clips:['steps','wind','street','leaves','bank','rain','ship','thunder','drive','cycle','rubber','cabin'],
});

function provenance(sourceHash, base, mode='base') {
  const source=mode==='base' ? {kind:'blender',...sourcePaths} : {
    kind:'increment',
    export:'.local-data/space/shanghai-increment/shanghai.glb',
    sidecar:'.local-data/space/shanghai-increment/shanghai.json',
    runtimePrefix:'/assets/space/shanghai-stream/',
  };
  return {
    version:1,
    source:{...source,sha256:sourceHash},
    lod:{
      strategy:'exclusive-base-with-detail-replacement',
      base:{record:filename(base),role:'far',source:'export'},
      detail:{role:'close',generator:'splitCity',input:mode==='base'?'export':'increment export',replaces:'base geometry'},
    },
    collision:{...collisionDependency,ownership:'shared-city',loadedWith:'huangpu.json'},
    audio:{...audioDependency,ownership:'shared-city',loadedOnDemand:true},
  };
}

function tileProvenance(tile, sourceHash, mode='base') {
  return {
    source:{kind:'splitCity',parent:mode==='base'?'blender-v1/shanghai.glb':'shanghai-increment/shanghai.glb',sha256:sourceHash},
    glb:filename(tile),
    lod:{far:'base',close:'detail',replacement:'mesh geometry only'},
    collision:{...collisionDependency,ownership:'shared-city',loadedWith:'huangpu.json'},
    audio:{...audioDependency,ownership:'shared-city',loadedOnDemand:true},
  };
}

function annotateTiles(tiles, sourceHash, mode='base') {
  return tiles.map(tile=>({...tile,provenance:tileProvenance(tile,sourceHash,mode)}));
}

function validateLayer(layer, label='Shanghai layer', seenTiles=new Set(), seenMeshes=new Set()) {
  assert(layer && Array.isArray(layer.tiles),label+' tiles missing');
  for(const tile of layer.tiles) {
    assert(typeof tile.id==='string' && tile.id.length>0,label+' tile id missing');
    assert(!seenTiles.has(tile.id), 'Duplicate Shanghai tile '+tile.id);
    seenTiles.add(tile.id);
    assert(Array.isArray(tile.ids) && tile.ids.length>0,'Empty Shanghai tile '+tile.id);
    for(const id of tile.ids) {
      assert(typeof id==='string' && id.length>0,'Invalid Shanghai mesh id');
      assert(!seenMeshes.has(id),'Duplicate Shanghai mesh '+id);
      seenMeshes.add(id);
    }
    if(tile.provenance) {
      assert(tile.provenance.source?.sha256===layer.source,'Tile source provenance mismatch '+tile.id);
      assert(tile.provenance.glb===filename(tile),'Tile GLB provenance mismatch '+tile.id);
      assert(tile.provenance.lod?.far==='base' && tile.provenance.lod?.close==='detail',
        'Tile LOD provenance mismatch '+tile.id);
      assert(tile.provenance.collision?.kind==='procedural' && tile.provenance.audio?.kind==='shared-city',
        'Tile dependency provenance missing '+tile.id);
    }
  }
}

function validateManifest(pack) {
  const seenTiles=new Set(), seenMeshes=new Set();
  validateLayer(pack,'Shanghai base layer',seenTiles,seenMeshes);
  if(pack.increment)validateLayer(pack.increment,'Shanghai increment layer',seenTiles,seenMeshes);
  if(pack.provenance) {
    assert(pack.provenance.version===1,'Unsupported Shanghai manifest provenance');
    assert(pack.provenance.source?.sha256===pack.source,'Shanghai source provenance mismatch');
    assert(pack.provenance.lod?.base?.record===filename(pack.base),'Shanghai base LOD provenance mismatch');
    assert(pack.provenance.collision?.kind==='procedural' && pack.provenance.audio?.kind==='shared-city',
      'Shanghai manifest dependencies missing');
  }
}
// Node's readFileSync rejects a regular file above 2 GiB - 1 byte, while
// GLB v2 uses a uint32 length. Keep one contiguous source for zero-copy
// bufferView slices and limit each file read and hash update to 16 MiB.
function readCitySource(expectedHash, path=join(source,'shanghai.glb'), checksumOnly=false) {
  const fd=openSync(path,'r');
  try {
    const {size}=fstatSync(fd);
    assert(size>=28 && size<=0xfffffffc && size%4===0,'Invalid Shanghai GLB length');
    const file=Buffer.allocUnsafe(checksumOnly?16*1024*1024:size);
    const digest=createHash('sha256');
    for(let offset=0;offset<size;) {
      const chunk=checksumOnly?file.subarray(0,size-offset):file.subarray(offset,offset+16*1024*1024);
      const count=readSync(fd,chunk,0,chunk.length,null);
      assert(count>0,'Truncated Shanghai GLB');
      digest.update(chunk.subarray(0,count));
      offset+=count;
    }
    assert.equal(digest.digest('hex'),expectedHash,'Shanghai GLB checksum mismatch');
    return file;
  } finally {
    closeSync(fd);
  }
}
function folder(dir) {
  mkdirSync(dir,{recursive:true});
  assert.equal(realpathSync(dir),dir,'Unexpected symlink');
}
function atomic(dir,name,data) {
  const file=join(dir,name);
  if(existsSync(file)) {
    assert(lstatSync(file).isFile());
    if(readFileSync(file).equals(data))return false;
  }
  const tmp=join(dir,'.'+randomUUID());
  writeFileSync(tmp,data,{flag:'wx'});
  renameSync(tmp,file);
  return true;
}
function save(data,format) {
  const record={sha256:hash(data),bytes:data.length,format};
  atomic(library,filename(record),data);
  return record;
}
async function build() {
  const sharp=createRequire(resolve(root,'core/package.json'))('sharp');
  folder(library);
  const input=read(join(source,'shanghai.json'));
  assert(input.asset==='shanghai'&&input.schemaVersion===2);
  const file=readCitySource(input.sha256);
  assert.equal(input.bytes,file.length);
  const scene=readGLB(file);
  assert.equal(scene.json.scenes[scene.json.scene].extras.space_contract,2);
  const textures=new Map();
  for(const img of scene.json.images) {
    const match=/^textures\/([a-f0-9]{24})\.(png|jpg|webp)$/.exec(img.uri);
    assert(match&&input.textures.includes(img.uri));
    const original=readFileSync(join(source,img.uri));
    assert(hash(original).startsWith(match[1]));
    const compressed=await sharp(original).webp({lossless:true,effort:4}).toBuffer();
    const record=compressed.length<original.length?save(compressed,'webp'):save(original,match[2]);
    img.uri=filename(record);
    textures.set(img.uri,record);
  }
  const {base,tiles:rawTiles}=splitCity(scene,b=>({...save(gzipSync(b,{level:6}),'glb.gz'),decoded:b.length}));
  const tiles=annotateTiles(rawTiles,input.sha256);
  assert(tiles.length && tiles.some(t=>t.site==='regentInteriors'));
  assert.deepEqual(read(join(source,'shanghai.json')),input,'Export changed while packing');
  const pack={version:1,source:input.sha256,base,tiles,textures:[...textures.values()]};
  pack.provenance=provenance(input.sha256,base);
  validateManifest(pack);
  atomic(library,index,Buffer.from(JSON.stringify(pack)+'\n'));
  console.log('Source',file.length,'base',base.bytes,'base decoded',base.decoded,'detail groups',tiles.length);
}
function files(pack) {
  assert(pack.version===1&&/^[a-f0-9]{64}$/.test(pack.source));
  validateManifest(pack);
  const all=[pack.base,...pack.tiles,...pack.textures];
  if(pack.increment)all.push(pack.increment.base,...pack.increment.tiles);
  if(pack.meshoptBase) {
    assert(pack.meshoptBase.format==='glb.gz' && Number.isSafeInteger(pack.meshoptBase.decoded) &&
      pack.meshoptBase.decoded>0 && pack.meshoptBase.decoded<=pack.base.decoded &&
      pack.meshoptBase.bytes>0 && pack.meshoptBase.bytes<pack.base.bytes);
    all.push(pack.meshoptBase);
  }
  for(const r of all)assert(/^[a-f0-9]{64}$/.test(r.sha256)&&['glb.gz','webp','jpg','png'].includes(r.format)&&Number.isSafeInteger(r.bytes));
  return new Map(all.map(r=>[filename(r),r]));
}
function checked(dir,r) {
  const data=readFileSync(join(dir,filename(r)));
  assert(data.length===r.bytes&&hash(data)===r.sha256,'Invalid object '+filename(r));
  return data;
}
function inflated(dir,record) {
  const raw=gunzipSync(checked(dir,record),{maxOutputLength:record.decoded});
  assert.equal(raw.length,record.decoded);
  return raw;
}
async function browserDecoder() {
  const client=createRequire(resolve(root,'core/packages/client/package.json'));
  const {MeshoptDecoder}=await import(pathToFileURL(client.resolve('three/addons/libs/meshopt_decoder.module.js')));
  await MeshoptDecoder.ready;
  return MeshoptDecoder;
}
// Optional pass over the existing checked base only. Unchanged clients,
// unsupported browsers, tiles and full-city verification retain the old path.
async function compact() {
  folder(library);
  const manifest=readFileSync(join(library,index));
  const pack=JSON.parse(manifest);
  files(pack);
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  const require=createRequire(resolve(root,'core/package.json'));
  const {MeshoptEncoder}=await import(pathToFileURL(require.resolve('meshoptimizer/encoder')));
  await MeshoptEncoder.ready;
  const raw=inflated(library,pack.base);
  const packed=compactBase(raw,MeshoptEncoder);
  if(!packed || packed.length>raw.length) return;
  const data=gzipSync(packed,{level:6});
  if(data.length>=pack.base.bytes) return;
  const decoder=await browserDecoder();
  verifyCompact(raw,packed,decoder);
  pack.meshoptBase={...save(data,'glb.gz'),decoded:packed.length};
  assert(readFileSync(join(library,index)).equals(manifest),'Stream changed while packing');
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Export changed while packing');
  atomic(library,index,Buffer.from(JSON.stringify(pack)+'\n'));
  console.log('Shanghai base',pack.base.bytes,'meshopt',pack.meshoptBase.bytes,'bytes');
}
async function verifyBase(dir,pack=read(join(dir,index))) {
  files(pack);
  assert(pack.meshoptBase,'Missing meshopt base');
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  const decoder=await browserDecoder();
  verifyCompact(inflated(dir,pack.base),inflated(dir,pack.meshoptBase),decoder);
  console.log('Exact Shanghai base',pack.meshoptBase.sha256);
}
function verifyGeometry(dir,pack,full) {
  const all=files(pack);
  const originalNodes=new Map(full.json.nodes.map(n=>[n.extras.spaceId,n]));
  const replaced=new Set(pack.tiles.flatMap(t=>t.ids));
  const seen=new Set();
  // Compare every original mesh with its lossless representation, either
  // in the base or in its detail file. Hashing the packages alone cannot
  // detect an exporter that accidentally saved a simplified near mesh.
  let compared=0;
  const view=({json,bin},id)=>{
    const v=json.bufferViews[json.accessors[id].bufferView],start=v.byteOffset??0;
    return bin.subarray(start,start+v.byteLength);
  };
  let bytes=0;
  for(const r of all.values()) {
    if(r===pack.meshoptBase){ bytes+=r.bytes; continue; }
    const data=checked(dir,r);
    bytes+=data.length;
    if(r.format!=='glb.gz') continue;
    const raw=gunzipSync(data);
    assert.equal(raw.length,r.decoded);
    const glb=readGLB(raw);
    const {json}=glb;
    for(const n of json.nodes){
      if(n.mesh===undefined || (r===pack.base && replaced.has(n.extras.spaceId))) continue;
      const src=originalNodes.get(n.extras.spaceId);
      const meshes=full.json.meshes[src.mesh].primitives;
      const result=json.meshes[n.mesh].primitives;
      assert.equal(result.length,meshes.length);
      for(const [i,p] of meshes.entries()) {
        const target=result[i];
        const attrs={...target.attributes,indices:target.indices};
        for(const [name,id] of Object.entries({...p.attributes,indices:p.indices})){
          if(id===undefined)continue;
          assert(view(full,id).equals(view(glb,attrs[name])),n.extras.spaceId+' '+name);
        }
      }
      compared++;
    }
    if(r===pack.base) {
      for(const o of json.nodes)seen.add(o.extras.spaceId);
      for(const img of json.images??[])assert(all.has(img.uri));
    } else {
      assert.deepEqual(json.nodes.map(o=>o.extras.spaceId),r.ids);
      for(const id of r.ids)assert(seen.delete(id),'Missing or duplicate mesh '+id);
    }
  }
  assert.equal(compared,full.json.meshes.length);
  console.log('Exact meshes',compared);
  return bytes;
}
function readIncrement(pack,expected) {
  const meta=read(join(incrementDir,'shanghai.json'));
  assert.equal(meta.schemaVersion,2);
  assert.equal(meta.asset,'shanghai');
  assert.equal(meta.base,pack.source,'Increment targets another city export');
  if(expected)assert.equal(meta.sha256,expected);
  const data=readFileSync(join(incrementDir,'shanghai.glb'));
  assert.equal(data.length,meta.bytes);
  assert.equal(hash(data),meta.sha256);
  const glb=readGLB(data);
  const {nodes,scenes,scene,images}=glb.json;
  assert.equal(nodes.length,meta.objects);
  assert(!images?.length && scenes[scene].extras.space_contract===2);
  assert.equal(scenes[scene].nodes.length,1);
  const origin=nodes[scenes[scene].nodes[0]];
  assert.equal(origin.extras.spaceId,'root');
  const old=new Set(pack.tiles.map(t=>t.id));
  const keys=origin.children.map(i=>{
    const {spacePudongSite:key,spaceId,spaceFootprints}=nodes[i].extras;
    assert(key&&!spaceFootprints&&spaceId==='authored/pudong/'+key&&!old.has(spaceId));
    assert(nodes[i].children.length&&nodes[i].children.every(j=>nodes[j].mesh!==undefined));
    return key;
  });
  assert.deepEqual(keys.sort(),meta.sites.sort());
  return {glb,meta};
}
async function verify(dir) {
  const {increment,...pack}=read(join(dir,index));
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Source changed, rebuild first');
  if(pack.meshoptBase)await verifyBase(dir,pack);
  let bytes=verifyGeometry(dir,pack,readGLB(readCitySource(pack.source)));
  if(increment)bytes+=verifyGeometry(dir,increment,readIncrement(pack,increment.source).glb);
  console.log('Verified',files({...pack,increment}).size,'objects',bytes,'bytes. Initial payload including textures and manifest',
    (pack.meshoptBase??pack.base).bytes+(increment?.base.bytes??0)+pack.textures.reduce((s,f)=>s+f.bytes,0)+readFileSync(join(dir,index)).length);
}

// Only the additional selections go through splitCity. The last published
// base and its immutable tiles stay live until every new object is checked.
function installIncrement() {
  assert(!staged,'Use the current local export as the base');
  const previous=readFileSync(join(library,index));
  const visible=readFileSync(join(local,index));
  const pack=JSON.parse(previous);
  const active=JSON.parse(visible);
  assert.deepEqual({...active,increment:null},{...pack,increment:null},'Local stream needs sync first');
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  const {glb,meta}=readIncrement(pack);
  const {base,tiles:rawTiles}=splitCity(glb,b=>({...save(gzipSync(b,{level:6}),'glb.gz'),decoded:b.length}));
  const tiles=annotateTiles(rawTiles,meta.sha256,'increment');
  const increment={version:1,source:meta.sha256,base,tiles,textures:[]};
  increment.provenance=provenance(meta.sha256,base,'increment');
  validateManifest(increment);
  for(const [name,file] of files(increment))atomic(local,name,checked(library,file));
  const bytes=verifyGeometry(local,increment,readIncrement(pack,meta.sha256).glb);
  assert(readFileSync(join(library,index)).equals(previous),'Library changed while packing');
  assert(readFileSync(join(local,index)).equals(visible),'Local stream changed while packing');
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Base changed while packing');
  const manifest=Buffer.from(JSON.stringify({...pack,increment})+'\n');
  atomic(library,index,manifest);
  atomic(local,index,manifest);
  console.log('Added sites',meta.sites,'initial bytes',base.bytes,'detail groups',tiles.length,'total bytes',bytes);
}
// Do not invalidate the previous live tile index during a long export. All
// immutable objects go first, the complete file and its two tiny indices last.
function installStage(pack) {
  folder(published);
  folder(join(published,'textures'));
  const sidecar=readFileSync(join(source,'shanghai.json'));
  const input=JSON.parse(sidecar);
  assert.equal(input.sha256,pack.source,'Staged source changed');
  for(const relative of input.textures) {
    const match=/^textures\/([a-f0-9]{24})\.(png|jpg|webp)$/.exec(relative);
    assert(match);
    const image=readFileSync(join(source,relative));
    assert(hash(image).startsWith(match[1]));
    atomic(published,relative,image);
  }
  const next=join(published,'.shanghai-'+randomUUID());
  try {
    copyFileSync(join(source,'shanghai.glb'),next,constants.COPYFILE_EXCL|constants.COPYFILE_FICLONE);
    assert.equal(lstatSync(next).size,input.bytes);
    readCitySource(pack.source,next,true);
    assert(readFileSync(join(source,'shanghai.json')).equals(sidecar));
    renameSync(next,join(published,'shanghai.glb'));
    atomic(published,'shanghai.json',sidecar);
  } finally { rmSync(next,{force:true}); }
}

function sync(dir,dry) {
  const manifest=readFileSync(join(library,index));
  const pack=JSON.parse(manifest);
  const all=files(pack);
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  if(!dry)folder(dir);
  let bytes=0,count=0;
  for(const [name,f] of all) {
    const buffer=checked(library,f);
    const target=join(dir,name);
    if(existsSync(target)&&hash(readFileSync(target))===f.sha256)continue;
    if(!dry)atomic(dir,name,buffer);
    bytes+=buffer.length;
    count++;
    console.log(name,buffer.length);
  }
  // Never expose a mixed version. Old immutable objects serve open tabs.
  assert(readFileSync(join(library,index)).equals(manifest));
  if(!dry) {
    if(staged)installStage(pack);
    atomic(dir,index,manifest);
  }
  console.log(dry?'Pending':'Synced',count,'of',all.size,'objects',bytes,'bytes');
}

// Write the auditable, single-source inventory without rebuilding the 4 GiB
// Blender export. The runtime index is immutable content-addressed data, so
// this command only reads it and records its current provenance state.
function writeResourceManifest() {
  const input=read(join(source,'shanghai.json'));
  const streamIndex=join(local,index);
  const libraryIndex=join(library,index);
  const indexPath=staged?libraryIndex:(existsSync(streamIndex)?streamIndex:libraryIndex);
  assert(existsSync(indexPath),'Shanghai stream index missing');
  const pack=read(indexPath);
  assert(pack.version===1&&pack.source===input.sha256,'Shanghai stream source mismatch');
  files(pack);
  validateManifest(pack);
  const ids=pack.tiles.flatMap(tile=>tile.ids);
  const authored=pack.tiles.filter(tile=>tile.id.startsWith('authored/')).length;
  const indoor=pack.tiles.filter(tile=>tile.indoor).length;
  const sourceIndexProvenance=pack.provenance?'inline':'derived';
  const collisionPath=resolve(root,collisionDependency.map);
  assert(existsSync(collisionPath),'Shanghai collision dependency missing');
  const collisionMeta=read(collisionPath);
  const audioClips=audioDependency.clips.map(clip=>{
    const path=resolve(root,audioDependency.root,clip+'.mp3');
    assert(existsSync(path),'Shanghai audio dependency missing '+clip);
    const data=readFileSync(path);
    return {id:clip,path:audioDependency.root+'/'+clip+'.mp3',runtime:audioDependency.runtime+clip+'.mp3',status:'published',bytes:data.length,sha256:hash(data)};
  });
  const collision={
    kind:collisionDependency.kind,
    status:'published',
    source:collisionDependency.map,
    runtime:collisionDependency.runtime,
    builder:collisionDependency.builder,
    contract:collisionDependency.contract,
    ownership:collisionDependency.kind==='procedural'?'shared-city':'unknown',
    sourceAttribution:collisionMeta.source,
    license:collisionMeta.license,
    acquired:collisionMeta.acquired,
    counts:collisionMeta.counts,
  };
  const audio={
    kind:audioDependency.kind,
    status:'published',
    source:audioDependency.root,
    runtime:audioDependency.runtime,
    pattern:audioDependency.pattern,
    loader:audioDependency.loader,
    clips:audioClips,
  };
  const manifest={
    version:'2026-12-27',
    kind:'shanghai-city-resource-manifest',
    schemaVersion:1,
    sceneId:'shanghai',
    coordinateSystem:'Shanghai web Y-up metres',
    sourceAssessment:{
      status:'mixed',
      visualEvidence:'Blender is the sole visual source. Building dimensions and facade fidelity retain their per-asset measured, photo-compared or estimated evidence.',
      oneToOne:false,
      note:'This manifest proves lineage and runtime ownership. It does not upgrade an estimated asset to 1:1 accuracy.',
    },
    authoritativeVisualSource:{
      status:'single',
      blender:{
        status:'authoritative',
        path:sourcePaths.blend,
        evidence:'shanghai.json.source',
      },
      glb:{
        status:'sidecar-verified',
        path:sourcePaths.export,
        runtime:sourcePaths.runtimeGlb,
        sidecar:sourcePaths.sidecar,
        runtimeSidecar:sourcePaths.runtimeSidecar,
        sha256:input.sha256,
        bytes:input.bytes,
        objects:input.objects,
        blender:input.blender,
      },
      duplicatePolicy:'Do not load base, overlay and fallback visual copies for one footprint. The Blender export is the only visual source.',
    },
    streaming:{
      status:'published',
      index:indexPath.startsWith(root)?indexPath.slice(root.length).replace(/^\//,''):indexPath,
      runtime:'/assets/space/shanghai-stream/index.json',
      sourceSha256:pack.source,
      indexProvenance:sourceIndexProvenance,
      indexProvenanceNote:sourceIndexProvenance==='inline'
        ?'The index records tile provenance inline.'
        :'The index predates inline provenance fields. This manifest derives the same source and LOD contract from the index and shanghai-stream.mjs. Re-run build and sync after the next Blender export to inline tile provenance.',
      base:{...pack.base,status:'published',role:'far',source:'blender export'},
      meshoptBase:pack.meshoptBase?{...pack.meshoptBase,status:'published',role:'far compact fallback',source:'same Blender export'}:null,
      detail:{
        role:'close',
        generator:'splitCity',
        replacement:'mesh geometry only',
        tileCount:pack.tiles.length,
        authoredTileCount:authored,
        indoorTileCount:indoor,
        meshIdCount:ids.length,
      },
      tiles:pack.tiles.map(tile=>({
        id:tile.id,
        site:tile.site??null,
        indoor:Boolean(tile.indoor),
        status:'published',
        ids:tile.ids,
        file:filename(tile),
        sha256:tile.sha256,
        bytes:tile.bytes,
        decoded:tile.decoded,
        source:{kind:'splitCity',parent:'blender-v1/shanghai.glb',sha256:pack.source,status:'derived-from-authoritative-export'},
        lod:{far:'base',close:'detail',replacement:'mesh geometry only'},
      })),
    },
    collision,
    audio,
    validation:{
      duplicateFootprintCheck:'shanghai-stream.mjs validateManifest',
      geometryCheck:'node design/space/scripts/shanghai-stream.mjs verify',
      sourceCheck:'pack.source equals shanghai.json.sha256',
      status:'recorded-from-current-local-index',
    },
  };
  const dir=resolve(root,'design/space/references');
  folder(dir);
  atomic(dir,resourceManifest.split('/').pop(),Buffer.from(JSON.stringify(manifest,null,2)+'\n'));
  console.log('Wrote',resourceManifest,'tiles',pack.tiles.length,'source',pack.source,'index provenance',sourceIndexProvenance);
}
const [command,target,...extra]=process.argv.slice(2);
assert(!extra.length);
if(command==='build'&&!target) {
  await build();
  await verify(library);
} else if(command==='compact'&&!target) await compact();
else if(command==='verify-base'&&!target) await verifyBase(local);
else if(command==='verify'&&!target) await verify(local);
else if(command==='increment'&&!target) installIncrement();
else if(command==='sync'&&!target) sync(local,false);
else if(command==='manifest'&&!target) writeResourceManifest();
else if(command==='plan'&&!target) sync(local,true);
else if(command==='delta'&&target) {
  // Compare to the manifest of an already published release. No network.
  const old=files(read(resolve(target)));
  const manifest=read(join(library,index));
  assert.equal(manifest.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  const send=[];
  for(const [name,record] of files(manifest)) {
    if(old.has(name)) continue;
    checked(library,record);
    send.push(name);
  }
  console.log(JSON.stringify({source:manifest.source,send,publishLast:index},null,2));
} else throw Error('Usage: node design/space/scripts/shanghai-stream.mjs build | compact | increment | plan | sync | manifest | verify-base | verify | delta <previous-index.json>');
