#!/usr/bin/env node
// Build from the verified export, never from a screenshot or the live scene.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {openSync,fstatSync,readSync,closeSync,existsSync,readdirSync,mkdirSync,readFileSync,writeFileSync,renameSync,realpathSync,lstatSync,copyFileSync,constants,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {basename,dirname,resolve,join} from 'node:path';
import {parseArgs} from 'node:util';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {readGLB,splitCity} from './shanghai-geometry.mjs';
import {compactBase,verifyCompact} from './shanghai-compact.mjs';
import {checkKtxHeader,checkLineage,fileDigest,filename,jsonBytes,protectMetadata,retainMetadata,
  sha256 as hash,validateRecords} from './shanghai-stream-assets.mjs';
import {assertUnchanged,candidateReport,checkStreamHeaders,compileManifest,readGltfJson} from './shanghai-stream-manifest.mjs';
import {reviewBatchedBuildings} from './shanghai-candidate-footprints.mjs';
import {cityBudgets} from './shanghai-budgets.mjs';
import {footprintIds,riverfrontRanges,riverfrontSource} from './shanghai-stream-manifest.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const assets=resolve(root,'core/packages/client/public/assets/space');
const published=join(assets,'blender-v1');
const staged=process.env.CUBEROOT_SPACE_STAGE==='1';
const source=staged?resolve(root,'.local-data/space/shanghai-stage'):published;
const library=resolve(root,'.local-data/space/shanghai-stream');
const incrementDir=resolve(root,'.local-data/space/shanghai-increment');
const local=join(assets,'shanghai-stream');
const resourceManifest=resolve(root,'design/space/references/shanghai-resource-manifest-20261227.json');

const read=p=>JSON.parse(readFileSync(p,'utf8'));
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
// Opt in only for an export that also updates the survey. Older staged maps
// can remain on disk without affecting a later Blender-only export.
const survey=new Map();
if (process.env.CUBEROOT_SPACE_STAGE_MAP==='1') {
  assert(staged,'Staging a Shanghai map requires a staged Blender export');
  for(const name of ['huangpu.json','SOURCE.json']) {
    const path=join(source,'shanghai-v1',name);
    assert.equal(realpathSync(path),path);
    survey.set(collisionDependency.map.replace(/huangpu\.json$/,name),path);
  }
}
const audioDependency=Object.freeze({
  kind:'shared-city',
  root:'core/packages/client/public/assets/space/sounds',
  runtime:'/assets/space/sounds/',
  pattern:'/assets/space/sounds/{clip}.mp3',
  loader:'core/packages/client/app/[lang]/space/space-sound-mixer.ts',
  clips:['steps','wind','street','leaves','bank','rain','ship','thunder','drive','cycle','rubber','cabin','moto-idle','moto-road','moto-high'],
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

// Clip additions can ship independently of the GLB. Update the inline copies
// before comparing same-source builds or signing a refreshed index.
function refreshAudioClips(pack) {
  for(const layer of [pack,pack.increment].filter(Boolean)) {
    for(const item of [layer,...layer.tiles]) {
      const audio=item.provenance?.audio;
      if(!audio)continue;
      assert(Array.isArray(audio.clips) && audio.clips.every(id=>audioDependency.clips.includes(id)),
        'Review removed Shanghai audio clips before refreshing provenance');
      audio.clips=audioDependency.clips;
    }
  }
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
  for(const layer of [pack,pack.increment].filter(layer=>layer?.provenance)) {
    assert(layer.provenance.version===1,'Unsupported Shanghai manifest provenance');
    assert(layer.provenance.source?.sha256===layer.source,'Shanghai source provenance mismatch');
    assert(layer.provenance.lod?.base?.record===filename(layer.base),'Shanghai base LOD provenance mismatch');
    assert(layer.provenance.collision?.kind==='procedural' && layer.provenance.audio?.kind==='shared-city',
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
  const previous=existing(join(library,index));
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
  const prior=previous && JSON.parse(previous);
  if(prior?.source===pack.source)refreshAudioClips(prior);
  const next=retainMetadata(pack,prior);
  const manifest=await prepareIndex(next,prior?.lineage,previous);
  assert.deepEqual(existing(join(library,index)),previous,'Stream changed while building');
  atomic(library,index,manifest);
  console.log('Source',file.length,'base',base.bytes,'base decoded',base.decoded,'detail groups',tiles.length);
}
function files(pack) {
  validateManifest(pack);
  return validateRecords(pack);
}
function existing(path) {
  return existsSync(path)?readFileSync(path):null;
}
function verifyLink(pack) {
  if(!pack.lineage)return;
  const doc=checkLineage(pack,readFileSync(resourceManifest));
  // A matching link only certifies this snapshot. Flag local changes made
  // since its creation without blocking a still-in-progress authoring pass.
  const {atlas,audio,collision,authoritativeVisualSource:visual,sourceAssessment}=doc;
  const inputs=[...atlas.inputs,...audio.inputs,...audio.clips,...collision.inputs,
    {path:collision.map,sha256:collision.sha256},...visual.generator,...sourceAssessment.inputs];
  const changed=inputs.filter(({path,sha256})=>{
    const file=survey.get(path)??resolve(root,path);
    return !existsSync(file)||fileDigest(file).sha256!==sha256;
  });
  if(changed.length)console.warn('Shanghai metadata inputs changed. Run refresh-manifest before publishing.',
    changed.map(item=>item.path));
}
function checked(dir,r) {
  const data=readFileSync(join(dir,filename(r)));
  assert(data.length===r.bytes&&hash(data)===r.sha256,'Invalid object '+filename(r));
  if(r.format==='ktx2')checkKtxHeader(data,r);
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
// The optional layer has its own model and its own integrity record. No
// quantisation or reordering is allowed, including for legacy fallbacks.
async function compactLayer(layer) {
  const require=createRequire(resolve(root,'core/package.json'));
  const {MeshoptEncoder}=await import(pathToFileURL(require.resolve('meshoptimizer/encoder')));
  await MeshoptEncoder.ready;
  const raw=inflated(library,layer.base);
  const packed=compactBase(raw,MeshoptEncoder);
  if(!packed || packed.length>raw.length) return;
  const data=gzipSync(packed,{level:6});
  if(data.length>=layer.base.bytes) return;
  const decoder=await browserDecoder();
  verifyCompact(raw,packed,decoder);
  layer.meshoptBase={...save(data,'glb.gz'),decoded:packed.length};
}

// Optional pass over the existing checked base only. Unchanged clients,
// unsupported browsers, tiles and full-city verification retain the old path.
async function compact() {
  folder(library);
  const manifest=readFileSync(join(library,index));
  const pack=JSON.parse(manifest);
  files(pack);
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  await compactLayer(pack);
  if (!pack.meshoptBase) return;
  assert(readFileSync(join(library,index)).equals(manifest),'Stream changed while packing');
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Export changed while packing');
  atomic(library,index,await prepareIndex(pack,pack.lineage,manifest));
  console.log('Shanghai base',pack.base.bytes,'meshopt',pack.meshoptBase.bytes,'bytes');
}
async function verifyBase(dir,pack=read(join(dir,index))) {
  files(pack);
  assert(pack.meshoptBase || pack.increment?.meshoptBase,'Missing meshopt base');
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  const decoder=await browserDecoder();
  for (const layer of [pack,pack.increment]) if (layer?.meshoptBase) {
    verifyCompact(inflated(dir,layer.base),inflated(dir,layer.meshoptBase),decoder);
    console.log('Exact Shanghai base',layer.meshoptBase.sha256);
  }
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
  const section=meta.source===riverfrontSource;
  if(section)assert.equal(origin.extras.spaceSurveyBase,pack.source);
  const old=new Set(pack.tiles.map(t=>t.id));
  const keys=origin.children.map(i=>{
    const {spacePudongSite,spaceBundSite,spaceId,spaceFootprints}=nodes[i].extras;
    const key=spacePudongSite??spaceBundSite;
    const districts=section && spaceBundSite?['bund','xuhui']:['pudong'];
    assert(key && !old.has(spaceId) && districts.some(d=>spaceId==='authored/'+d+'/'+key));
    assert(section || (!spaceFootprints && spacePudongSite));
    assert(nodes[i].children.length&&nodes[i].children.every(j=>nodes[j].mesh!==undefined));
    return key;
  });
  assert.deepEqual(keys.sort(),meta.sites.sort());
  const ids=origin.children.flatMap(i=>footprintIds(nodes[i].extras));
  return {glb,meta,ids};
}
async function verify(dir) {
  const fullPack=read(join(dir,index));
  files(fullPack);
  verifyLink(fullPack);
  const {increment,budgets,lineage,...pack}=fullPack;
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Source changed, rebuild first');
  if(pack.meshoptBase || increment?.meshoptBase)await verifyBase(dir,fullPack);
  let bytes=verifyGeometry(dir,pack,readGLB(readCitySource(pack.source)));
  if(increment)bytes+=verifyGeometry(dir,increment,readIncrement(pack,increment.source).glb);
  console.log('Verified',files(fullPack).size,'objects',bytes,'bytes. Initial payload including textures and manifest',
    (pack.meshoptBase??pack.base).bytes+((increment?.meshoptBase??increment?.base)?.bytes??0)+pack.textures.reduce((s,f)=>s+f.bytes,0)+readFileSync(join(dir,index)).length);
}

// Only the additional selections go through splitCity. The last published
// base and its immutable tiles stay live until every new object is checked.
async function installIncrement() {
  assert(!staged,'Use the current local export as the base');
  const previous=readFileSync(join(library,index));
  const visible=readFileSync(join(local,index));
  const pack=JSON.parse(previous);
  const active=JSON.parse(visible);
  assert.deepEqual({...active,increment:null,lineage:null},{...pack,increment:null,lineage:null},'Local stream needs sync first');
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  const {glb,meta,ids}=readIncrement(pack);
  const {base,tiles:rawTiles}=splitCity(glb,b=>({...save(gzipSync(b,{level:6}),'glb.gz'),decoded:b.length}));
  const tiles=annotateTiles(rawTiles,meta.sha256,'increment');
  const increment={version:1,source:meta.sha256,base,tiles,textures:[]};
  if(meta.source===riverfrontSource) {
    const map=read(join(root,collisionDependency.map));
    increment.replacements=riverfrontRanges(root,source,map.polygons,ids);
  }
  increment.provenance=provenance(meta.sha256,base,'increment');
  await compactLayer(increment);
  const next={...pack,increment};
  if(pack.budgets)next.budgets=cityBudgets(next,pack);
  files(next);
  for(const [name,file] of files(increment))atomic(local,name,checked(library,file));
  const bytes=verifyGeometry(local,increment,readIncrement(pack,meta.sha256).glb);
  assert(readFileSync(join(library,index)).equals(previous),'Library changed while packing');
  assert(readFileSync(join(local,index)).equals(visible),'Local stream changed while packing');
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Base changed while packing');
  const manifest=await prepareIndex(next,pack.lineage,previous,visible);
  atomic(library,index,manifest);
  atomic(local,index,manifest);
  console.log('Added sites',meta.sites,'initial bytes',(increment.meshoptBase??base).bytes,'detail groups',tiles.length,'total bytes',bytes);
}
// Do not invalidate the previous live tile index during a long export. All
// immutable objects go first, the complete file and its two tiny indices last.
function installStage(pack) {
  folder(published);
  folder(join(published,'textures'));
  const sidecar=readFileSync(join(source,'shanghai.json'));
  const input=JSON.parse(sidecar);
  assert.equal(input.sha256,pack.source,'Staged source changed');
  const manifest=pack.lineage && checkLineage(pack,readFileSync(resourceManifest));
  const surveyFiles=[];
  if(survey.size)assert(manifest,'Refresh the staged map manifest before installation');
  if(manifest) {
    const expected=new Map(manifest.sourceAssessment.inputs.map(row=>[row.path,row.sha256]));
    expected.set(manifest.collision.map,manifest.collision.sha256);
    for(const [relative,path] of survey) {
      const data=readFileSync(path);
      assert.equal(hash(data),expected.get(relative),'Staged survey changed '+relative);
      surveyFiles.push({relative,data});
    }
    if(!survey.size)assert.equal(fileDigest(resolve(root,manifest.collision.map)).sha256,manifest.collision.sha256,
      'Use the matching staged Shanghai map');
  }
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
    for(const {relative,data} of surveyFiles)atomic(dirname(resolve(root,relative)),basename(relative),data);
    renameSync(next,join(published,'shanghai.glb'));
    atomic(published,'shanghai.json',sidecar);
  } finally { rmSync(next,{force:true}); }
}

function sync(dir,dry) {
  const manifest=readFileSync(join(library,index));
  const pack=JSON.parse(manifest);
  const all=files(pack);
  verifyLink(pack);
  const previous=existing(join(dir,index));
  if(previous)protectMetadata(JSON.parse(previous),pack);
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
  assert.deepEqual(existing(join(dir,index)),previous,'Public stream changed during sync');
  if(!dry) {
    if(staged)installStage(pack);
    atomic(dir,index,manifest);
  }
  console.log(dry?'Pending':'Synced',count,'of',all.size,'objects',bytes,'bytes',
    previous?.equals(manifest)?'index unchanged':'index changed',hash(manifest));
}

// Inspect bounded GLB JSON and hash immutable files in small blocks. This does
// not invoke splitCity, compactBase, Blender, or a city-sized geometry decode.
async function inspect(pack,dirs,basisDir) {
  refreshAudioClips(pack);
  const watched=new Map(),imports=new Map(),paths=new Map();
  const records=files(pack);
  for(const [name,record] of records) {
    const candidates=record.format==='ktx2' && basisDir?[basisDir,...dirs]:dirs;
    const from=candidates.find(dir=>existsSync(join(dir,name)));
    assert(from,'Missing Shanghai stream object '+name);
    paths.set(name,join(from,name));
    fileDigest(join(from,name),record,watched);
    if(from!==library)imports.set(name,{from,record});
  }
  const headers=await checkStreamHeaders(pack,paths);
  const result=compileManifest({root,source,incrementDir,pack,sourcePaths,collisionDependency,audioDependency,watched,headers,survey});
  checkLineage(JSON.parse(result.index),result.manifest);
  assertUnchanged(watched);
  return {...result,watched,imports,objects:records.size};
}

function writeResourceManifest(result) {
  folder(dirname(resourceManifest));
  atomic(dirname(resourceManifest),basename(resourceManifest),result.manifest);
}

// Legacy builds stay compatible. Once a pack opts into lineage, subsequent
// compact / increment / build operations refresh it before replacing the index.
async function prepareIndex(pack,linked,prior,visible) {
  files(pack);
  if(!linked)return jsonBytes(pack);
  const result=await inspect(pack,[library]);
  assert.deepEqual(existing(join(library,index)),prior,'Stream changed during metadata audit');
  if(visible)assert(readFileSync(join(local,index)).equals(visible),'Local stream changed during metadata audit');
  writeResourceManifest(result);
  return result.index;
}

function candidates(paths,result) {
  const files=new Set();
  for(const arg of paths) {
    const path=resolve(arg);
    assert.equal(realpathSync(path),path,'Unexpected candidate symlink');
    if(lstatSync(path).isDirectory()) {
      for(const entry of readdirSync(path,{withFileTypes:true})) {
        if(entry.isFile() && entry.name.endsWith('.glb'))files.add(join(path,entry.name));
      }
    } else {
      assert(path.endsWith('.glb') && lstatSync(path).isFile(),'Expected a candidate GLB or directory');
      files.add(path);
    }
  }
  const candidates=[...files].sort().map(path=>({file:basename(path),...candidateReport(path,result)}));
  const pending=new Set(candidates.flatMap(row=>row.unclaimedFootprints));
  if(pending.size) {
    const city=join(source,'shanghai.glb');
    const require=createRequire(resolve(root,'core/packages/client/package.json'));
    const {Footprints}=require('./app/[lang]/space/space-shanghai-footprints.ts');
    const shells=reviewBatchedBuildings(city,readGltfJson(city),result.referenceMap.polygons,pending,Footprints);
    for(const row of candidates)if(row.unclaimedFootprints.length)
      row.defaultBuildingOverlaps=shells.filter(shell=>row.unclaimedFootprints.includes(shell.id));
  }
  return {
    sourceSha256:result.lineage.sourceSha256,revision:result.lineage.revision,
    policy:'Inspection only. Default building overlaps describe existing shells. Neither ownership nor preview geometry is inferred.',
    candidates,
  };
}

async function metadata(command,args) {
  const audit=command==='audit-manifest',refresh=command==='refresh-manifest';
  const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
    index:{type:'string'},basis:{type:'string'},budgets:{type:'string'},candidates:{type:'string',multiple:true},
  }});
  assert.equal(positionals.length,audit?1:0,'Only audit-manifest accepts an output directory');
  assert(!values.candidates || audit,'Candidate review is audit-only');
  assert(!values.index || !refresh,'refresh-manifest updates the stream library only');
  assert(audit || refresh || (!values.basis && !values.budgets),'Use audit-manifest or refresh-manifest to add variants');
  const libraryIndex=join(library,index);
  const useLibrary=refresh||audit||staged||!existsSync(join(local,index));
  const input=values.index?resolve(values.index):useLibrary?libraryIndex:join(local,index);
  const prior=readFileSync(input),pack=JSON.parse(prior);
  const output=audit?resolve(positionals[0]):null;
  if(audit) {
    assert(![library,local,source,published,dirname(resourceManifest)].includes(output) &&
      ![index,'manifest.json','receipt.json','candidates.json'].some(name=>join(output,name)===input),
      'Choose a separate audit output directory');
    folder(output);
  }
  const overrides={};
  for(const key of ['basis','budgets']) {
    if(!values[key])continue;
    const data=readFileSync(resolve(values[key]));
    pack[key]=JSON.parse(data);
    overrides[key]=hash(data);
  }
  if(refresh) {
    folder(library);
    protectMetadata(JSON.parse(prior),pack);
  }
  const dirs=refresh?[library]:[dirname(input),library,local];
  const result=await inspect(pack,dirs,values.basis && dirname(resolve(values.basis)));
  const report=values.candidates && candidates(values.candidates,result);
  const receipt={
    inputIndexSha256:hash(prior),overrides,indexSha256:hash(result.index),indexBytes:result.index.length,
    indexChanged:!prior.equals(result.index),
    ...result.lineage,objects:result.objects,tiles:pack.tiles.length+(pack.increment?.tiles.length??0),
    groups:result.sites.length,footprints:result.footprints.length,shared:result.footprints.filter(row=>row.attachments.length).length,
    basis:pack.basis?.variants.length??0,hasBudgets:Boolean(pack.budgets),
  };
  assertUnchanged(result.watched);
  assert(readFileSync(input).equals(prior),'Shanghai index changed while inspecting');
  if(audit) {
    atomic(output,'manifest.json',result.manifest);
    atomic(output,index,result.index);
    if(report)atomic(output,'candidates.json',jsonBytes(report,2));
    atomic(output,'receipt.json',jsonBytes(receipt,2));
  } else if(refresh) {
    // Only explicitly provided KTX2 objects can be imported. The original
    // textures and geometry must already exist in the library.
    for(const [name,{from,record}] of result.imports) {
      assert.equal(record.format,'ktx2');
      atomic(library,name,checked(from,record));
    }
    assertUnchanged(result.watched);
    assert(readFileSync(input).equals(prior),'Shanghai library changed before refresh');
    writeResourceManifest(result);
    atomic(library,index,result.index);
  } else {
    if(pack.lineage)checkLineage(pack,result.manifest);
    writeResourceManifest(result);
  }
  console.log(command,audit?output:resourceManifest,JSON.stringify(receipt));
}

const [command,...args]=process.argv.slice(2);
if(['manifest','audit-manifest','refresh-manifest'].includes(command))await metadata(command,args);
else if(command==='build'&&!args.length) {
  await build();
  await verify(library);
} else if(command==='compact'&&!args.length) await compact();
else if(command==='verify-base'&&!args.length) await verifyBase(local);
else if(command==='verify'&&!args.length) await verify(local);
else if(command==='increment'&&!args.length) await installIncrement();
else if(command==='sync'&&!args.length) sync(local,false);
else if(command==='plan'&&!args.length) sync(local,true);
else if(command==='delta'&&args.length===1) {
  // Compare to the manifest of an already published release. No network.
  const old=files(read(resolve(args[0])));
  const manifest=read(join(library,index));
  verifyLink(manifest);
  assert.equal(manifest.source,read(join(source,'shanghai.json')).sha256,'Stale export');
  const send=[];
  for(const [name,record] of files(manifest)) {
    if(old.has(name)) continue;
    checked(library,record);
    send.push(name);
  }
  console.log(JSON.stringify({source:manifest.source,send,publishLast:index},null,2));
} else throw Error('Usage: node design/space/scripts/shanghai-stream.mjs build | compact | increment | plan | sync | verify-base | verify | delta <previous-index.json> | manifest [--index <file>] | audit-manifest <output-directory> [--index <file>] [--basis <file>] [--budgets <file>] [--candidates <GLB-or-directory>] | refresh-manifest [--basis <file>] [--budgets <file>]');
