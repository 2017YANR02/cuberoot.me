#!/usr/bin/env node
// Build from the verified export, never from a screenshot or the live scene.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,realpathSync,lstatSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {readGLB,splitCity} from './shanghai-geometry.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const assets=resolve(root,'core/packages/client/public/assets/space');
const source=join(assets,'blender-v1');
const library=resolve(root,'.local-data/space/shanghai-stream');
const local=join(assets,'shanghai-stream');
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const filename=f=>f.sha256+'.'+f.format;
const index='index.json';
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
  const file=readFileSync(join(source,'shanghai.glb'));
  assert(input.asset==='shanghai'&&input.schemaVersion===2&&input.bytes===file.length&&hash(file)===input.sha256);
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
  const {base,tiles}=splitCity(scene,b=>({...save(gzipSync(b,{level:6}),'glb.gz'),decoded:b.length}));
  assert(tiles.length && tiles.some(t=>t.site==='regentInteriors'));
  assert.deepEqual(read(join(source,'shanghai.json')),input,'Export changed while packing');
  const pack={version:1,source:input.sha256,base,tiles,textures:[...textures.values()]};
  atomic(library,index,Buffer.from(JSON.stringify(pack)+'\n'));
  console.log('Source',file.length,'base',base.bytes,'base decoded',base.decoded,'detail groups',tiles.length);
}
function files(pack) {
  assert(pack.version===1&&/^[a-f0-9]{64}$/.test(pack.source));
  const all=[pack.base,...pack.tiles,...pack.textures];
  for(const r of all)assert(/^[a-f0-9]{64}$/.test(r.sha256)&&['glb.gz','webp','jpg','png'].includes(r.format)&&Number.isSafeInteger(r.bytes));
  return new Map(all.map(r=>[filename(r),r]));
}
function checked(dir,r) {
  const data=readFileSync(join(dir,filename(r)));
  assert(data.length===r.bytes&&hash(data)===r.sha256,'Invalid object '+filename(r));
  return data;
}
function verify(dir) {
  const pack=read(join(dir,index));
  const all=files(pack);
  assert.equal(pack.source,read(join(source,'shanghai.json')).sha256,'Source changed, rebuild first');
  const original=readFileSync(join(source,'shanghai.glb'));
  assert.equal(hash(original),pack.source);
  const full=readGLB(original);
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
      for(const img of json.images)assert(all.has(img.uri));
    } else {
      assert.deepEqual(json.nodes.map(o=>o.extras.spaceId),r.ids);
      for(const id of r.ids)assert(seen.delete(id),'Missing or duplicate mesh '+id);
    }
  }
  assert.equal(compared,full.json.meshes.length);
  console.log('Exact meshes',compared);
  console.log('Verified',all.size,'objects',bytes,'bytes. Initial payload including textures and manifest',
    pack.base.bytes+pack.textures.reduce((s,f)=>s+f.bytes,0)+readFileSync(join(dir,index)).length);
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
  if(!dry)atomic(dir,index,manifest);
  console.log(dry?'Pending':'Synced',count,'of',all.size,'objects',bytes,'bytes');
}
const [command,target,...extra]=process.argv.slice(2);
assert(!extra.length);
if(command==='build'&&!target) {
  await build();
  verify(library);
} else if(command==='verify'&&!target) verify(local);
else if(command==='sync'&&!target) sync(local,false);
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
} else throw Error('Usage: node design/space/scripts/shanghai-stream.mjs build | plan | sync | verify | delta <previous-index.json>');
