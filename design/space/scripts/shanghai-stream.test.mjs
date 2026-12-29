// node --test design/space/scripts/shanghai-stream.test.mjs
// Small in-memory contracts. No access to the official source or stream files.
import assert from 'node:assert/strict';
import test from 'node:test';
import {bindLineage,checkLineage,protectMetadata,retainMetadata,validateRecords} from './shanghai-stream-assets.mjs';
import {checkFootprints,footprintIds} from './shanghai-stream-manifest.mjs';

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
