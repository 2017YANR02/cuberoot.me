// Records shared by the packer, metadata audit and deployment plan.
// Paths are derived only after validation. A variant never replaces its source.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {openSync,closeSync,fstatSync,readSync,statSync} from 'node:fs';

export const sha256=data=>createHash('sha256').update(data).digest('hex');
export const jsonBytes=(object,space)=>Buffer.from(JSON.stringify(object,null,space)+'\n');
export const filename=record=>record.sha256+'.'+record.format;
const digest=value=>typeof value==='string' && /^[a-f0-9]{64}$/.test(value);
const positive=value=>Number.isSafeInteger(value)&&value>0;

export function basisRecords(pack) {
  if(pack.basis===undefined)return [];
  const {version,source,variants}=pack.basis;
  assert(version===1 && source===pack.source && Array.isArray(variants),'Invalid Shanghai basis source or version');
  const available=new Set(pack.textures.filter(t=>t.format==='webp').map(t=>t.sha256));
  for(const variant of variants) {
    assert(available.delete(variant.webp),'Unknown or repeated basis WebP '+variant.webp);
    assert(variant.format==='ktx2' && digest(variant.sha256) && positive(variant.bytes)
      && positive(variant.width) && positive(variant.height) && ['srgb','linear'].includes(variant.colorSpace),
      'Invalid Shanghai KTX2 record '+variant.webp);
  }
  return variants;
}

export function checkKtxHeader(bytes,record) {
  // KTX 2.0 fixed header, pixelWidth, pixelHeight and the DFD transfer function.
  const magic=Buffer.from('ab4b5458203230bb0d0a1a0a','hex');
  const valid=bytes.length>=80 && bytes.subarray(0,12).equals(magic)
    && bytes.readUInt32LE(20)===record.width && bytes.readUInt32LE(24)===record.height;
  assert(valid,'Invalid KTX2 header or dimensions '+filename(record));
  const dfdOffset=bytes.readUInt32LE(48);
  assert(dfdOffset>=80 && bytes.readUInt32LE(52)>=16 && dfdOffset+14<bytes.length
    && bytes[dfdOffset+14]===(record.colorSpace==='srgb'?2:1),'KTX2 color space mismatch '+filename(record));
}

function checkBudgets(pack) {
  if(pack.budgets===undefined)return;
  const {version,source,profiles,tiles}=pack.budgets;
  assert(version===1 && source===pack.source && Array.isArray(tiles),'Invalid Shanghai budgets source or version');
  for(const key of ['desktop','touch','mobile']) {
    for(const field of ['readyMs','fps','frameMs','baseBytes','textureBytes','residentBytes','loadingBytes','pinBytes','triangles','heapBytes']) {
      const value=profiles?.[key]?.[field];
      assert(Number.isFinite(value) && value>0,'Invalid Shanghai budget '+key+'.'+field);
    }
  }
  const pending=new Map([...pack.tiles,...(pack.increment?.tiles??[])].map(tile=>[tile.id,tile]));
  for(const limits of tiles) {
    const tile=pending.get(limits.id);
    assert(tile,'Unknown or duplicate Shanghai budget '+limits.id);
    pending.delete(limits.id);
    for(const [field,used] of Object.entries({triangles:tile.full,far:tile.far,decoded:tile.decoded,bytes:tile.bytes,textures:0})) {
      assert(Number.isSafeInteger(limits[field]) && limits[field]>=used,'Invalid Shanghai budget '+limits.id+'.'+field);
    }
  }
  assert.equal(pending.size,0,'Missing Shanghai budget '+pending.keys().next().value);
}

export function validateRecords(pack) {
  checkBudgets(pack);
  const files=new Map();
  function add(record,formats) {
    assert(digest(record.sha256) && formats.includes(record.format) && positive(record.bytes),
      'Invalid immutable Shanghai object '+record.sha256);
    if(record.format==='glb.gz')assert(positive(record.decoded),'Missing decoded GLB length');
    const name=filename(record);
    const existing=files.get(name);
    if(existing) {
      // Identical encoded images may be shared. A geometry object has one owner.
      assert(record.format!=='glb.gz' && record.bytes===existing.bytes &&
        record.width===existing.width && record.height===existing.height && record.colorSpace===existing.colorSpace,
        'Conflicting Shanghai object '+name);
    } else files.set(name,record);
  }
  for(const layer of [pack,pack.increment].filter(Boolean)) {
    assert(layer.version===1 && digest(layer.source) && Array.isArray(layer.textures),'Invalid Shanghai layer header');
    add(layer.base,['glb.gz']);
    for(const tile of layer.tiles)add(tile,['glb.gz']);
    for(const image of layer.textures)add(image,['webp','png','jpg']);
    if(layer.meshoptBase) {
      add(layer.meshoptBase,['glb.gz']);
      assert(layer.meshoptBase.decoded<=layer.base.decoded && layer.meshoptBase.bytes<layer.base.bytes,
        'Invalid meshopt variant size');
    }
    for(const variant of basisRecords(layer))add(variant,['ktx2']);
  }
  return files;
}

// Rebuilding identical geometry must preserve future metadata at every level,
// including per-tile fields, and never reuse a variant with different geometry.
export function retainMetadata(pack,previous) {
  if(!previous)return pack;
  if(previous.source!==pack.source) {
    const retired=Object.keys(previous).filter(k=>!(k in pack));
    if(retired.length)console.warn('New Shanghai export. Retiring previous source fields',retired);
    return pack;
  }
  function preserve(before,after) {
    if(Array.isArray(after)) {
      assert.equal(before?.length,after.length,'Changed Shanghai records for same source. Review existing variants before replacing the stream.');
      return after.map((item,i)=>preserve(before[i],item));
    }
    if(after && typeof after==='object') {
      const result={...before};
      for(const [key,value] of Object.entries(after)) {
        if(value!==undefined)result[key]=before?.[key]===undefined?value:preserve(before[key],value);
      }
      return result;
    }
    assert.equal(before,after,'Changed Shanghai object for same source. Review existing variants before replacing the stream.');
    return after;
  }
  return preserve(previous,pack);
}

export function protectMetadata(current,next) {
  if(current.source!==next.source)return;
  for(const key of Object.keys(current)) {
    assert(Object.hasOwn(next,key),'Refusing to drop Shanghai '+key+' during sync. Refresh the stream library first.');
  }
  const retained=new Set(next.basis?.variants.map(record=>record.webp));
  for(const record of current.basis?.variants??[])assert(retained.has(record.webp),'Refusing to drop basis WebP '+record.webp);
}

// Compare an immutable snapshot even if the owner atomically replaces its path.
export function fingerprint(info) {
  return [info.dev,info.ino,info.size,info.mtimeMs,info.ctimeMs].join('/');
}
const scratch=Buffer.allocUnsafe(2*1024*1024);
export function fileDigest(path,expected,watched) {
  const fd=openSync(path,'r');
  try {
    const start=fstatSync(fd);
    assert(start.isFile() && start.size>0 && (!expected || start.size===expected.bytes),'Invalid size '+path);
    const hash=createHash('sha256');
    for(let offset=0;offset<start.size;) {
      const count=readSync(fd,scratch,0,Math.min(start.size-offset,scratch.length),null);
      assert(count>0,'Truncated file '+path);
      hash.update(scratch.subarray(0,count));
      if(!offset && expected?.format==='ktx2')checkKtxHeader(scratch.subarray(0,count),expected);
      offset+=count;
    }
    const stamp=fingerprint(start);
    assert.equal(fingerprint(statSync(path)),stamp,'Changed while hashing '+path);
    watched?.set(path,stamp);
    const sha256=hash.digest('hex');
    if(expected)assert.equal(sha256,expected.sha256,'SHA-256 mismatch '+path);
    return {sha256,bytes:start.size};
  } finally { closeSync(fd); }
}

// No self-referential digest. Bind the canonical index without its link to the
// design document. The receipt independently records the exact final index.
export function payloadHash({lineage,...payload}) {
  return sha256(jsonBytes(payload));
}
export function bindLineage(pack,document,bindSurvey=!!document.collision) {
  const {glb,blender}=document.authoritativeVisualSource;
  assert.equal(glb.sha256,pack.source,'Manifest source mismatch');
  const payload=payloadHash(pack);
  const body={...document,streaming:{...document.streaming,indexPayloadSha256:payload}};
  const revision=sha256(jsonBytes(body));
  const manifest=jsonBytes({...body,revision},2);
  const lineage={version:1,revision,manifestSha256:sha256(manifest),sourceSha256:pack.source,
    blendSha256:blender.sha256,blendBinding:blender.binding};
  // Extend v1 without changing its payload, geometry, or the resource revision.
  if(bindSurvey) {
    const {sha256,bytes}=document.collision;
    assert(digest(sha256) && positive(bytes),'Invalid Shanghai collision map');
    Object.assign(lineage,{collisionSha256:sha256,collisionBytes:bytes});
  }
  const index=jsonBytes({...pack,lineage});
  return {manifest,index,lineage};
}

export function checkLineage(pack,bytes) {
  if(pack.lineage===undefined)return;
  const {revision,...document}=JSON.parse(bytes);
  assert.equal(document.streaming.indexPayloadSha256,payloadHash(pack),'Shanghai stream payload changed. Run refresh-manifest.');
  // Archived v1 indexes lack both fields. A partial or modified binding must fail.
  const bound=Object.hasOwn(pack.lineage,'collisionSha256') || Object.hasOwn(pack.lineage,'collisionBytes');
  const result=bindLineage(pack,document,bound);
  assert.equal(result.lineage.revision,revision,'Stale resource manifest revision');
  assert.deepEqual(pack.lineage,result.lineage,'Stale Shanghai lineage. Run refresh-manifest.');
  assert.equal(pack.lineage.manifestSha256,sha256(bytes),'Resource manifest byte mismatch');
  return document;
}
