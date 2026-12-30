// node --test design/space/scripts/shanghai-stream.test.mjs
// Small in-memory contracts. No access to the official source or stream files.
import assert from 'node:assert/strict';
import test from 'node:test';
import {bindLineage,checkLineage,protectMetadata,retainMetadata,validateRecords} from './shanghai-stream-assets.mjs';
import {checkFootprints,footprintIds} from './shanghai-stream-manifest.mjs';
import {encode,readGLB,splitCity} from './shanghai-geometry.mjs';

const sha=n=>String(n).repeat(64);
const source=sha(1);
const base={sha256:sha(2),format:'glb.gz',bytes:100,decoded:300};
const texture={sha256:sha(3),format:'webp',bytes:70};
const variant={webp:texture.sha256,sha256:sha(4),bytes:60,format:'ktx2',width:256,height:256,colorSpace:'srgb'};
const tile={...base,id:'bund',ids:['building'],sha256:sha(5),full:20,far:10};
const pack={version:1,source,base,textures:[texture],tiles:[tile]};
const profile={readyMs:1,fps:60,frameMs:17,baseBytes:200,textureBytes:90,residentBytes:400,loadingBytes:100,pinBytes:70,triangles:100,heapBytes:500};
const budgets={version:1,source,profiles:{desktop:profile,touch:profile,mobile:profile},
  tiles:[{id:tile.id,triangles:20,far:10,decoded:300,bytes:100,textures:0}]};
const basis={version:1,source,variants:[variant]};

test('independent façades may share Blender indices without changing the full mesh left in the base',()=>{
  const blocks=[];
  const json={accessors:[],bufferViews:[],materials:[{}],meshes:[],
    nodes:[{extras:{spaceId:'authored/pudong/bankE12',spacePudongSite:'bankE12'},children:[1,2,3]}]};
  function field(array,type) {
    const bufferView=blocks.push(Buffer.from(array.buffer))-1;
    json.bufferViews.push({buffer:0});
    return json.accessors.push({bufferView,type,componentType:type==='SCALAR'?5123:5126,
      count:type==='SCALAR'?array.length:array.length/3})-1;
  }
  const indices=field(Uint16Array.from({length:384},(_,i)=>i),'SCALAR');
  // A tree supporting a sparse crown and a mesh outside the site must
  // keep their shared indices even if both facades can be reduced.
  for(const [mesh,name] of ['north','south','Opening | Crystal Plaza T2 Forecourt bark','fixed'].entries()) {
    const points=new Float32Array(384*3);
    // One large face survives. The small fixtures share one distant grid cell.
    points.set([0,0,0,5,0,0,0,5,0]);
    for (let i=3;i<384;i++) points.set([mesh+0.01*(i%3),0.02*(i%2),0],i*3);
    json.nodes.push({mesh,extras:{spaceId:name,spaceName:name}});
    json.meshes.push({primitives:[{indices,material:0,attributes:{
      POSITION:field(points,'VEC3'),NORMAL:field(new Float32Array(points.length),'VEC3')}}]});
  }
  const {base,tiles}=splitCity(readGLB(encode(json,blocks)),readGLB);
  assert.deepEqual(tiles.map(t=>t.ids),[['north','south']]);
  const indexCounts=({json})=>json.meshes.map(m=>json.accessors[m.primitives[0].indices].count);
  assert.deepEqual(indexCounts(base),[3,3,384,384]);
  assert.deepEqual(indexCounts(tiles[0]),[384,384]);
  const original=base.json.bufferViews[base.json.accessors[indices].bufferView];
  assert.deepEqual(base.bin.subarray(original.byteOffset,original.byteOffset+original.byteLength),blocks[indices]);
});

test('same-source rebuilds preserve variants, budgets and unknown nested fields',()=>{
  const previous={...pack,tiles:[{...tile,extra:1}],basis,budgets,other:{future:true}};
  assert.deepEqual(retainMetadata(pack,previous),previous);
  assert.throws(()=>retainMetadata({...pack,tiles:[{...tile,sha256:sha(6)}]},previous),/Changed Shanghai object/);
  assert.throws(()=>protectMetadata(previous,pack),/drop Shanghai/);
  assert.throws(()=>protectMetadata(previous,{...previous,basis:{...basis,variants:[]}}),/drop basis/);
});

test('the digest chain is repeatable, detects metadata drift and binds the exact design document',()=>{
  const document={authoritativeVisualSource:{glb:{sha256:source},blender:{sha256:sha(7),binding:'observed'}},
    streaming:{},audio:{sha256:sha(8)}};
  const first=bindLineage(pack,document),linked=JSON.parse(first.index);
  assert.deepEqual(bindLineage(linked,document),first);
  checkLineage(linked,first.manifest);
  assert.throws(()=>checkLineage({...linked,budgets},first.manifest),/payload changed/);
  assert.throws(()=>checkLineage(linked,Buffer.concat([first.manifest,Buffer.from(' ')])),/byte mismatch/);
  assert.notEqual(bindLineage(pack,{...document,audio:{sha256:sha(9)}}).lineage.revision,first.lineage.revision);
});

test('binds collision bytes and SHA-256 to v1 without invalidating archived manifests',()=>{
  const collision={bytes:123,sha256:sha(9)};
  const document={authoritativeVisualSource:{glb:{sha256:source},blender:{sha256:sha(7),binding:'observed'}},
    streaming:{},collision};
  const {index,manifest,lineage}=bindLineage(pack,document);
  assert.equal(lineage.version,1);
  assert.equal(lineage.collisionBytes,collision.bytes);
  assert.equal(lineage.collisionSha256,collision.sha256);
  assert.deepEqual(checkLineage(JSON.parse(index),manifest).collision,collision);
  const archived=bindLineage(pack,document,false);
  assert.equal(Object.hasOwn(archived.lineage,'collisionBytes'),false);
  assert.equal(Object.hasOwn(archived.lineage,'collisionSha256'),false);
  assert.deepEqual(archived.manifest,manifest);
  assert.deepEqual(checkLineage(JSON.parse(archived.index),manifest).collision,collision);
  for(const change of [{collisionBytes:124},{collisionSha256:sha(8)},{collisionBytes:undefined},{collisionSha256:undefined}]) {
    const corrupted=JSON.parse(JSON.stringify({...pack,lineage:{...lineage,...change}}));
    assert.throws(()=>checkLineage(corrupted,manifest),/Stale Shanghai lineage/);
  }
  for(const bad of [{bytes:123},{sha256:sha(9)},{...collision,bytes:0},{...collision,sha256:'bad'}]) {
    assert.throws(()=>bindLineage(pack,{...document,collision:bad}),/Invalid Shanghai collision map/);
  }
});

test('the variant is an optional transport with one actual WebP and a compatible profile budget',()=>{
  const complete={...pack,budgets,basis};
  assert.equal(validateRecords(pack).size,3);
  assert.equal(validateRecords(complete).size,4);
  for(const variants of [[variant,variant],[{...variant,webp:sha(8)}]]) {
    assert.throws(()=>validateRecords({...complete,basis:{...basis,variants}}),/WebP/);
  }
  assert.throws(()=>validateRecords({...complete,basis:{...basis,source:sha(9)}}),/basis source/);
  assert.throws(()=>validateRecords({...complete,budgets:{...budgets,tiles:[]}}),/Missing Shanghai budget/);
  const tooSmall={...budgets,tiles:[{...budgets.tiles[0],triangles:19}]};
  assert.throws(()=>validateRecords({...complete,budgets:tooSmall}),/triangles/);
  assert.throws(()=>validateRecords({...pack,increment:{...pack,source:sha(9)}}),/Conflicting Shanghai object/);
});

test('only a declared detail or the documented interior may share a mapped outline',()=>{
  const footprints=footprintIds({spaceFootprints:'way/12,way/12',osmIds:['way/12']});
  const owner={id:'authored/pudong/shipyard1862',site:'shipyard1862',footprints};
  const shop={id:'authored/pudong/largeEight',footprints};
  const map=[{id:'way/12',kind:'building'}];
  const records=checkFootprints([owner,shop],map);
  assert.deepEqual(records[0].attachments,[{id:shop.id,role:'interior'}]);
  const detail={id:'detail',footprints,detail:'study',sourceRoot:owner.site};
  assert.equal(checkFootprints([owner,detail],map)[0].attachments[0].role,'detail');
  assert.throws(()=>checkFootprints([owner,{id:'extra',footprints}],map),/duplicate building owner/);
  assert.throws(()=>checkFootprints([owner,{...detail,sourceRoot:'other'}],map),/Unresolved detail/);
  assert.throws(()=>checkFootprints([owner],[]),/absent/);
});
