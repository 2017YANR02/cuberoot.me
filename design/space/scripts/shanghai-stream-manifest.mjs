// Read the official local export without inflating any stream geometry.
// The manifest describes evidence and ownership. It cannot certify a survey.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {closeSync,createReadStream,fstatSync,openSync,readFileSync,readSync,realpathSync,statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {compileFunction} from 'node:vm';
import {createGunzip} from 'node:zlib';
import {bindLineage,fileDigest,filename,fingerprint,jsonBytes,sha256} from './shanghai-stream-assets.mjs';

import {checkCrystalHeights} from './shanghai-crystal-heights.mjs';
import {reviewBatchedBuildings} from './shanghai-candidate-footprints.mjs';

export const riverfrontSource='design/space/scenes/shanghai-riverfront.blend';

// Bind every range to an entire surveyed shell in this exact city version.
// Both stream encodings retain the source order for building-data batches.
export function riverfrontRanges(root,source,polygons,ids) {
  const require=createRequire(resolve(root,'core/packages/client/package.json'));
  const {Footprints}=require('./app/[lang]/space/space-shanghai-footprints.ts');
  const city=join(source,'shanghai.glb');
  const rows=reviewBatchedBuildings(city,readGltfJson(city),polygons,new Set(ids),Footprints,{stacked:true});
  assert.deepEqual(rows.map(r=>r.id).sort(),[...new Set(ids)].sort(),'Missing or ambiguous city shells');
  assert.equal(rows.length,ids.length,'Each building needs one owner');
  return rows.map(({id,meshId,triangleRanges})=>({id,meshId,triangleRanges}));
}

const client='core/packages/client/app/[lang]/space/';
const refs='design/space/references/';
const bankRecords=refs+'riverfront-banks-20261227.json';
const cameraPath=client+'space-shanghai-cameras.json';
const code='design/space/scripts/';
const openingRecords=code+'riverfront_openings.json';
const huangpuMap='core/packages/client/public/assets/space/shanghai-v1/huangpu.json';
const skylineSource='core/packages/client/public/assets/space/shanghai-v1/skyline-261218.json.gz';
const bridgeRegistry=client+'space-shanghai-bridges.ts';
const bridgeGrade=client+'space-bund-waibaidu-grade.ts';
const cityIndex='core/packages/client/public/assets/space/shanghai-stream/index.json';

function checkSourceVolume(path) {
  assert.equal(process.platform,'darwin','The official Shanghai Blender source is on the MacBook Pro');
  const model=execFileSync('/usr/sbin/sysctl',['-n','hw.model'],{encoding:'utf8'}).trim();
  const cpu=execFileSync('/usr/sbin/sysctl',['-n','machdep.cpu.brand_string'],{encoding:'utf8'}).trim();
  assert(model==='Mac17,10' && cpu==='Apple M5 Max','Check the authoring MacBook Pro before reading the Blender source');
  const expected=resolve(homedir(),'Developer/cuberoot.me/design/space/scenes/shanghai.blend');
  assert.equal(realpathSync(path),expected,'Unexpected Blender source');
  assert.equal(path,expected,'Unexpected checkout or linked Blender path');
  const volume='/System/Volumes/Data';
  assert.equal(statSync(path).dev,statSync(volume).dev,'Blender source is outside the internal data volume');
  const info=execFileSync('/usr/sbin/diskutil',['info','-plist',volume],{encoding:'utf8'});
  assert(/<key>Internal<\/key>\s*<true\/>/.test(info),'Expected the internal data volume');
}

function jsonLength(header,size) {
  const length=header.readUInt32LE(12);
  assert(header.toString('ascii',0,4)==='glTF' && header.readUInt32LE(4)===2
    && header.readUInt32LE(8)===size && header.toString('ascii',16,20)==='JSON'
    && length%4===0 && length>0 && length<=Math.min(size-20,128*1024*1024),'Invalid GLB header');
  return length;
}

export function readGltfJson(path) {
  const fd=openSync(path,'r');
  try {
    const read=size=>{
      const buffer=Buffer.allocUnsafe(size);
      for(let offset=0;offset<size;) {
        const count=readSync(fd,buffer,offset,size-offset,null);
        assert(count>0,'Truncated GLB '+path);
        offset+=count;
      }
      return buffer;
    };
    const length=jsonLength(read(20),fstatSync(fd).size);
    return JSON.parse(read(length));
  } finally { closeSync(fd); }
}

// Stop zlib as soon as the JSON chunk is complete. Hashing the whole stored
// object above and verifying identities here serve different purposes.
async function gzipJson(path,record) {
  const file=createReadStream(path);
  const gzip=createGunzip({chunkSize:64*1024});
  file.once('error',e=>gzip.destroy(e)).pipe(gzip);
  let data=Buffer.allocUnsafe(20),offset=0;
  try {
    for await(const chunk of gzip) {
      const count=chunk.copy(data,offset);
      offset+=count;
      if(offset===20 && data.length===20) {
        data=Buffer.allocUnsafe(jsonLength(data,record.decoded));
        offset=chunk.copy(data,0,count);
      }
      if(offset===data.length)return JSON.parse(data);
    }
    throw Error('Truncated gzip GLB header '+path);
  } finally {
    file.destroy();
    gzip.destroy();
  }
}

function geometryIdentity(json) {
  // splitCity changes accessor ranges, not node identity, transforms or claims.
  return sha256(jsonBytes(json.nodes.map(n=>[
    n.extras.spaceId,n.mesh,n.children,n.matrix,n.translation,n.rotation,n.scale,footprintIds(n.extras),
  ])));
}

function triangleCounts(json) {
  const counts=new Map();
  for(const {mesh,extras} of json.nodes) {
    if(mesh===undefined)continue;
    const full=json.meshes[mesh].primitives.reduce((n,p)=>n+json.accessors[p.indices].count/3,0);
    counts.set(extras.spaceId,full);
  }
  return counts;
}

async function checkLayerHeaders(layer,paths) {
  const load=record=>gzipJson(paths.get(filename(record)),record);
  const describe=json=>({
    identity:geometryIdentity(json),images:(json.images??[]).map(i=>i.uri),counts:triangleCounts(json),
  });
  if(layer.basis?.variants.length) {
    const sharp=createRequire(new URL('../../../core/package.json',import.meta.url))('sharp');
    for(const variant of layer.basis.variants) {
      const image=await sharp(paths.get(variant.webp+'.webp')).metadata();
      assert(image.format==='webp' && image.width===variant.width && image.height===variant.height,
        'Source WebP and KTX2 dimensions differ '+variant.webp);
    }
  }
  const base=describe(await load(layer.base));
  if(layer.meshoptBase)assert.deepEqual(describe(await load(layer.meshoptBase)),base,'Compact base GLB metadata mismatch');
  assert.deepEqual([...new Set(base.images)].sort(),layer.textures.map(filename).sort(),'Base GLB image references mismatch');
  for(const tile of layer.tiles) {
    const json=await load(tile);
    assert(!json.images?.length && !json.textures?.length && !json.materials?.length,'Detail GLB introduces assets '+tile.id);
    assert.deepEqual(json.nodes.map(n=>n.extras.spaceId),tile.ids,'Detail GLB identities mismatch '+tile.id);
    const counts=triangleCounts(json);
    assert.equal(counts.size,tile.ids.length,'Detail GLB contains non-mesh nodes '+tile.id);
    const triangles=map=>tile.ids.reduce((n,id)=>n+map.get(id),0);
    assert.equal(triangles(counts),tile.full,'Detail GLB triangle count mismatch '+tile.id);
    assert.equal(triangles(base.counts),tile.far,'Base GLB triangle count mismatch '+tile.id);
  }
  return {identity:base.identity,images:base.images};
}

export async function checkStreamHeaders(pack,paths) {
  const base=await checkLayerHeaders(pack,paths);
  const increment=pack.increment && await checkLayerHeaders(pack.increment,paths);
  return {base,increment};
}

export function footprintIds(extras) {
  const ids=[extras.spaceFootprints,extras.osmIds].flat().filter(Boolean).flatMap(value=>value.split(',')).map(v=>v.trim());
  for(const id of ids)assert(/^(way|relation)\/\d+$/.test(id),'Invalid Shanghai footprint '+id);
  return [...new Set(ids)].sort();
}

// A shop in a former shipyard and two façade studies deliberately share
// outlines. Require the recorded owner and the actual footprint to agree.
const shop='authored/pudong/largeEight';
const shipyard='authored/pudong/shipyard1862';
export function checkFootprints(sites,polygons) {
  const claims=new Map(),owners=new Map();
  for(const site of sites) {
    for(const id of site.footprints) {
      if(!claims.has(id))claims.set(id,[]);
      claims.get(id).push(site);
    }
  }
  for(const [id,participants] of claims) {
    const primary=participants.filter(s=>s.id!==shop&&!s.sourceRoot);
    assert.equal(primary.length,1,'Missing or duplicate building owner for '+id+' '+participants.map(s=>s.id));
    const owner=primary[0],attachments=[];
    for(const site of participants) {
      if(site===owner)continue;
      if(site.id===shop)assert.equal(owner.id,shipyard,'Unexpected Large Eight footprint');
      else {
        assert.equal(site.sourceRoot,owner.site,'Unresolved detail owner '+site.id);
        assert(site.detail && site.id!==owner.id,'Shared footprint without a detail declaration '+id);
      }
      attachments.push({id:site.id,role:site.id===shop?'interior':'detail'});
    }
    owners.set(id,{id,owner:owner.id,attachments,polygons:[]});
  }
  for(const p of polygons) {
    const record=owners.get(p.id);
    if(record)record.polygons.push({kind:p.kind,height:p.height,heightSource:p.heightSource,minHeight:p.minHeight});
  }
  for(const row of owners.values())assert(row.polygons.length,'Footprint absent from huangpu.json '+row.id);
  return [...owners.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}

function atlas(require,origin,cameras) {
  // Evaluate the same static region data and tie-break rule as the client.
  const {outputFiles}=require('esbuild').buildSync({
    entryPoints:[require.resolve('./app/[lang]/space/atlas/regions.ts')],
    platform:'node',bundle:true,format:'cjs',write:false,
  });
  const module={exports:{}};
  compileFunction(outputFiles[0].text,['module','exports','require'])(module,module.exports,require);
  const {atlasScenes,atlasRegionAt}=module.exports;
  const scale=6378137*Math.PI/180,east=scale*Math.cos(origin[1]*Math.PI/180);
  const geographic=([x,,z])=>[origin[0]+x/east,origin[1]-z/scale];
  const regions=atlasScenes.map(({id,sceneId,focus,bounds,anchor})=>{
    const camera=cameras[sceneId];
    assert(camera && ['camera','target'].includes(anchor),'Invalid atlas scene '+id);
    const expected=geographic(camera[anchor]);
    assert(focus.every((v,i)=>Math.abs(v-expected[i])<1e-7),'Atlas focus mismatch '+id);
    return {id,sceneId,anchor,focus,bounds};
  });
  const sceneIds=new Set(regions.map(a=>a.id));
  assert.equal(regions.length,sceneIds.size,'Duplicate Shanghai atlas region');
  return {regions,locate(center) {
    if(!center)return {region:null,focus:null};
    const coords=geographic(center);
    const region=atlasRegionAt(...coords);
    return {region:sceneIds.has(region)?region:null,focus:coords.map(v=>Number(v.toFixed(8)))};
  }};
}

const documents=[
  [/^regentInteriors$/,'bund-regent-interiors'],[/^regent$/,'bund-regent'],[/^waitanyuan$/,'bund-waitanyuan'],
  [/^astor/,'bund-astor'],[/^broadway/,'bund-broadway'],[/^(consulate|britishConsulate)/,'bund-consulate'],
  [/^heroes$/,'bund-heroes'],[/^panorama$/,'bund-panorama'],[/^receptionHall$/,'bund-reception'],
  [/^redHall$/,'bund-red-hall'],[/^bundRiverside/,'bund-riverside'],[/^unionChurch$/,'bund-union'],
  [/^hsbc/,'hsbc-drum'],[/^customs/,'customs-junctions'],[/^peace/,'peace-crown'],
  [/^jin[Mm]ao$/,'jin-mao'],[/^swfc/,'swfc-top'],
];

// Original landmark roots can predate named sites. Keep these explicit
// authoring markers separate from site aliases and from later interior work.
const revisionDocuments=[
  ['spaceJinMaoCrownRevision','jin-mao'],['spacePeaceCrownRevision','peace-crown'],
  ['spaceHsbcDrumRevision','hsbc-drum'],['spaceCustomsJunctionRevision','customs-junctions'],
  ['spaceSwfcTopRevision','swfc-top'],['spaceRiversideDetail','bund-riverside'],
];

// Coordinate references for the reviewed sites. A current authoring module
// locates the site, but does not certify the age or accuracy of a mesh.
const siteCoordinates=new Map([
  ...['bankE11','bankE12','bankE13'].map(site=>['authored/pudong/'+site,[code+'shanghai-crystal-heights.mjs']]),
  ['root/146/0',[bridgeRegistry]],['root/146/1',[bridgeRegistry]],
  ['root/146/2',[bridgeRegistry,bridgeGrade,refs+'bund-riverside.md']],
  ['authored/bund/waibaiduDetails',[bridgeRegistry,bridgeGrade,client+'space-bund-waibaidu.ts']],
  ...['skyline','xupu','yangpu'].map(site=>['authored/pudong/'+site,
    [skylineSource,refs+'shanghai-landmarks.md',client+'space-shanghai-horizon.ts',
      ...(site==='skyline'?[]:[client+'space-shanghai-outer-bridges.ts'])]]),
  ...['jinganTemple','jinganTracery','jinganOrnament'].map(site=>['authored/bund/'+site,[client+'space-shanghai-jingan-site.json']]),
  ...['AB03','AB05','AB07','V01','V06','C01','C05','N06','N10','N02','C08','M04','D08','V07','D09']
    .map(key=>['authored/bund/bank'+key,[client+'space-shanghai-bank-'+key.toLowerCase()+'.ts']]),
  ...['bundMarinaCentre','bundOceanHotel'].map(key=>['authored/bund/'+key,[client+'space-shanghai-riverfront.ts']]),
  ...Object.entries({
    bankF04:'bank-f04',northQuays:'lujiazui',riverWing:'lujiazui',pudongPubin:'riverfront-additions',
    qiantanShangriLa:'riverfront-additions',kempinskiArrivalFountain:'east-bank-kempinski',
    kempinskiFinish:'pudong-finish-kempinski',shangrilaEdge:'pudong-edge-shangrila',
    riverWingRoofReturns:'pudong-shangrila-detail',mandarinEntry:'riverfront',mandarinFinish:'pudong-finish-mandarin',
    mandarinEdge:'pudong-edge-mandarin',mandarinExteriorDetail:'mandarin-exterior-detail',
  }).map(([key,file])=>['authored/pudong/'+key,[client+'space-shanghai-'+file+'.ts']]),
]);

function evidence(extras,site,children,context) {
  const {reference,openings}=context,bank=context.banks.get(site);
  const id=extras.spaceId;
  const notes=Object.fromEntries(Object.entries(extras).filter(([k])=>/Estimated?$|Estimate$|Evidence$|^reconstruction$|^spaceSource$|Reference$|^spaceOpeningSource$/.test(k)));
  if(extras.spaceFacadeDetail?.estimated)notes.facade=extras.spaceFacadeDetail.estimated;
  const sources=new Set();
  if(extras.spaceSource==='references/hongkou-river.md')sources.add('hongkou-river');
  if(id===shop || id===shipyard)sources.add('shipyard-1862');
  if(extras.spaceBundHeritageRevision)sources.add('bund-heritage-20261226');
  if(/^(shanghai-landmarks|jin-mao-blender)-/.test(extras.spaceAuthoringRevision))sources.add('shanghai-landmarks');
  if(id.startsWith('authored/alibaba-')||extras.spaceAlibabaRevision)sources.add('alibaba-xuhui');
  for(const [field,doc] of revisionDocuments)if(extras[field]?.startsWith(doc+'-')) {
    sources.add(doc);
    notes[field]=extras[field];
  }
  for(const [pattern,doc] of documents)if(site && pattern.test(site))sources.add(doc);
  const references=[...sources].map(name=>reference(refs+name+'.md').path);
  for(const path of siteCoordinates.get(id)??[])if(!references.includes(path))references.push(reference(path).path);
  // refine_riverfront_openings.py keeps the original surface on each patch.
  // A second or third cut can reuse a surface, so preserve each mesh link.
  const patches=children.filter(n=>n.mesh!==undefined && n.extras.spaceOpeningSource)
    .map(({extras:e})=>({mesh:e.spaceId,source:e.spaceOpeningSource}));
  if(patches.length)notes.spaceOpeningSources=patches;
  if(extras.spaceRiverfrontOpenings && site) {
    notes.spaceRiverfrontOpenings=extras.spaceRiverfrontOpenings;
    const passes=Array.from({length:extras.spaceOpeningPass??1},(_,i)=>i?site+'@'+(i+1):site);
    const reviews=passes.filter(key=>Object.hasOwn(openings,key));
    if(reviews.length) {
      references.push(openingRecords);
      notes.spaceOpeningReviews=reviews;
    }
  }
  const text=[bank?.estimated,...Object.values(notes)].filter(value=>typeof value==='string').join(' ');
  const imageMention=/照片|实拍|影像|航拍|航片|卫片|街景|旧照|现场照|photograph|imagery|\bphotos?\b/i.test(text);
  // Older roots store a sentence instead of a structured list of estimates.
  const proseEstimate=typeof notes.reconstruction==='string' &&
    /\b(?:estimated from|illustrative estimates)\b/i.test(notes.reconstruction);
  const estimated=Boolean(bank?.estimated || proseEstimate || notes.reconstruction?.estimated?.length ||
    Object.entries(notes).some(([k,v])=>/Estimat|facade/.test(k) && v));
  return {
    // A height tag or a cited floor count does not establish an as-built survey.
    measured:null,photoReference:imageMention?true:null,estimated:estimated?true:null,oneToOne:false,
    ...(references.length?{references}:{}),
    ...(bank?{bank:{id:bank.id,source:bank.source,estimated:bank.estimated,district:bank.district,group:bank.group}}:{}),
    ...(Object.keys(notes).length?{notes}:{}),
  };
}

function layerSites(json,layer,context) {
  const {Box3,Vector3,Matrix4,Quaternion}=context.three;
  const {nodes,scenes,scene,meshes,accessors}=json;
  assert.equal(scenes[scene].extras?.space_contract,2,'Unexpected Shanghai scene contract');
  const tiles=new Map(layer.tiles.map(t=>[t.id,t]));
  const sites=[];
  const visited=new Set();
  function visit(index,parent) {
    const node=nodes[index],extras=node.extras,id=extras?.spaceId;
    assert(id && !visited.has(index),'Duplicate or missing Shanghai node '+id);
    visited.add(index);
    if(id!=='root'||!context.increment) {
      assert(!context.identities.has(id),'Reused Shanghai node '+id);
      context.identities.add(id);
    }
    const world=new Matrix4();
    if(node.matrix)world.fromArray(node.matrix);
    else world.compose(new Vector3(...(node.translation??[])),new Quaternion(...(node.rotation??[])),new Vector3(...(node.scale??[1,1,1])));
    world.premultiply(parent);
    const bounds=new Box3();
    if(node.mesh!==undefined) {
      context.meshIds.add(id);
      for(const {attributes} of meshes[node.mesh].primitives) {
        const {min,max}=accessors[attributes.POSITION];
        assert(min && max,'Missing GLB position bounds '+id);
        bounds.union(new Box3(new Vector3(...min),new Vector3(...max)).applyMatrix4(world));
      }
    }
    const children=node.children??[];
    const direct=children.filter(i=>nodes[i].mesh!==undefined).map(i=>nodes[i].extras.spaceId);
    for(const child of children)bounds.union(visit(child,world));
    const tile=tiles.get(id),footprints=footprintIds(extras);
    const site=extras.spaceBundSite??extras.spacePudongSite??extras.spaceXuhuiSite??null;
    if(tile) {
      assert.equal(tile.site??null,extras.spaceBundSite??extras.spacePudongSite??null,'Mismatched tile site '+id);
      for(const meshId of tile.ids)assert(direct.includes(meshId),'Unowned detail mesh '+meshId+' in '+id);
      tiles.delete(id);
    }
    if(direct.length || tile || footprints.length || site) {
      const sourceNotes=evidence(extras,site,children.map(i=>nodes[i]),context);
      // The atlas focus is a bounds centre. Preserve the actual source pivot
      // separately for local placement checks, including parent transforms.
      const origin=world.elements.slice(12,15);
      context.origins.set(id,origin);
      if(siteCoordinates.has(id))(sourceNotes.notes??={}).spaceWorldOrigin=origin;
      sites.push({
        id,site,name:extras.spaceName??node.name??null,layer:context.increment?'increment':'base',
        tile:tile?.id??null,sourceSha256:layer.source,
        ...context.atlas.locate(bounds.isEmpty()?null:bounds.getCenter(new Vector3()).toArray()),
        directMeshes:direct.length,meshIdsSha256:sha256(jsonBytes(direct)),
        footprints,...(extras.spaceSourceRoot?{sourceRoot:extras.spaceSourceRoot,detail:extras.spaceXuhuiDetail}:{}),
        evidence:sourceNotes,
      });
    }
    return bounds;
  }
  for(const index of scenes[scene].nodes)visit(index,new Matrix4());
  assert.equal(visited.size,nodes.length,'Unreachable Shanghai GLB nodes');
  assert.equal(tiles.size,0,'Missing GLB group for '+tiles.keys().next().value);
  return sites;
}

function describeLayer(layer,sites,parent) {
  const groups=new Map(sites.map(s=>[s.id,s]));
  const tiles=layer.tiles.map(tile=>({
    id:tile.id,site:tile.site??null,region:groups.get(tile.id).region,indoor:Boolean(tile.indoor),
    ids:tile.ids,file:filename(tile),sha256:tile.sha256,bytes:tile.bytes,decoded:tile.decoded,
    source:{kind:'splitCity',parent,sha256:layer.source},lod:{far:'base',close:'detail',replacement:'mesh geometry only'},
    dependencies:['collision','audio'],
  }));
  return {
    sourceSha256:layer.source,indexProvenance:layer.provenance?'inline':'derived',
    base:{...layer.base,role:'far'},meshoptBase:layer.meshoptBase?{...layer.meshoptBase,role:'alternative far transport'}:null,
    detail:{role:'close',generator:'splitCity',replacement:'mesh geometry only',tileCount:tiles.length,
      authoredTileCount:tiles.filter(t=>t.id.startsWith('authored/')).length,
      indoorTileCount:tiles.filter(t=>t.indoor).length,meshIdCount:tiles.reduce((n,t)=>n+t.ids.length,0)},
    textures:layer.textures,basis:layer.basis,budgets:layer.budgets,tiles,
  };
}

function dependencies(reference,read,collision,audio) {
  const terrain=reference(collision.map),map=read(collision.map);
  const scripts=paths=>paths.map(p=>reference(client+p));
  const samples=read(audio.loader,false);
  const sampleDeclaration=samples.match(/type Sample\s*=([\s\S]*?);/);
  assert(sampleDeclaration,'Review the sample inventory for the updated mixer');
  const names=[...sampleDeclaration[1].matchAll(/'([a-z0-9-]+)'/g)].map(m=>m[1]);
  assert(audio.clips.every(name=>names.includes(name)),'Shanghai mixer sample mismatch');
  const clips=names.map(id=>({
    id,...reference(audio.root+'/'+id+'.mp3'),runtime:audio.runtime+id+'.mp3',
    scope:audio.clips.includes(id)?'shared-city':'optional-mode',
  }));
  return {
    map,
    collision:{
      ...collision,source:collision.map,sha256:terrain.sha256,bytes:terrain.bytes,ownership:'shared-city',
      sourceAttribution:map.source,license:map.license,acquired:map.acquired,counts:map.counts,
      geometry:'Terrain and road data plus nearby authored surfaces for walking.',
      inputs:scripts(['space-shanghai-terrain.ts','space-shanghai-jingan-ground.ts','space-xuhui-shore-ground.ts',
        'space-shanghai-walk-mesh.ts','space-bund-walk.ts',
        'space-shanghai-crystal-ground.ts','space-shanghai-crystal-ground.json',
        'space-shanghai-bridges.ts','space-street-play.ts','space-shanghai-interiors.json',
        'space-shanghai-bridge-roam.ts','space-shanghai-dongchang-lanes.ts',
        'space-shanghai-promenade-plan.json','space-swim-quay.ts']),
    },
    audio:{
      ...audio,source:audio.root,ownership:'shared-city',loadedOnDemand:true,clips,
      inputs:scripts(['space-sound-mixer.ts','space-travel-audio.ts','space-travel-acoustics.ts',
        'space-motorcycle-audio.ts','space-vessel-audio.ts','cybercab/sound.ts','road-fleet/sound.ts']),
    },
  };
}

export function assertUnchanged(watched) {
  for(const [path,stamp] of watched)assert.equal(fingerprint(statSync(path)),stamp,'Changed during Shanghai audit '+path);
}

export function compileManifest({root,source,incrementDir,pack,sourcePaths,collisionDependency,audioDependency,watched,headers,survey}) {
  const path=resolve(root,sourcePaths.blend);
  checkSourceVolume(path);
  const blend=fileDigest(path,null,watched);
  const references=new Map();
  // A staged map must be hashed and read from the same physical file. The
  // receipt always names the final runtime location, even before installation.
  const absolutePath=relative=>survey?.get(relative) ?? resolve(root,relative);
  function reference(relative) {
    if(!references.has(relative)) {
      const absolute=absolutePath(relative);
      references.set(relative,{path:relative,...fileDigest(absolute,null,watched)});
    }
    return references.get(relative);
  }
  function read(relative,json=true) {
    const contents=readFileSync(absolutePath(reference(relative).path),'utf8');
    return json?JSON.parse(contents):contents;
  }
  const {collision,audio,map}=dependencies(reference,read,collisionDependency,audioDependency);
  const require=createRequire(resolve(root,'core/packages/client/package.json'));
  const bankRows=read(bankRecords);
  const banks=new Map(bankRows.map(row=>[row.id,row]));
  assert.equal(bankRows.length,banks.size,'Repeated bank evidence ID');
  const atlasInputs=[client+'atlas/regions.ts',client+'atlas/map-regions.ts',cameraPath].map(reference);
  const context={atlas:atlas(require,map.origin,read(cameraPath)),banks,reference,openings:read(openingRecords),origins:new Map(),
    identities:new Set(),meshIds:new Set(),three:require('three'),increment:false};

  function exportMetadata(dir,layer) {
    const file=join(dir,'shanghai.json');
    const sidecar=fileDigest(file,null,watched);
    const meta=JSON.parse(readFileSync(file));
    const section=context.increment && meta.source===riverfrontSource;
    assert(meta.asset==='shanghai' && meta.schemaVersion===2 && (section || meta.source===sourcePaths.blend),'Unexpected Shanghai source');
    if(section) {
      const component=resolve(root,riverfrontSource);
      assert.equal(realpathSync(component),component);
      assert.equal(statSync(component).dev,statSync(path).dev);
      assert.equal(meta.baseBlendSha256,blend.sha256,'Section targets another Blender source');
      assert.equal(reference(riverfrontSource).sha256,meta.blendSha256,'Section was edited after export');
    }
    assert.equal(meta.sha256,layer.source,'Shanghai stream source mismatch');
    const blendHash=meta.blendSha256;
    if(blendHash===undefined && meta.sourceSha256)assert.equal(meta.sourceSha256,blend.sha256,'Legacy source mismatch');
    if(blendHash!==undefined)assert(typeof blendHash==='string' && /^[a-f0-9]{64}$/.test(blendHash),'Invalid Blender hash');
    const recorded=!context.increment && !pack.increment && !meta.base && !meta.sites
      && meta.blendBinding==='recorded' && meta.blendSha256===blend.sha256;
    if(context.increment)assert.equal(meta.base,pack.source,'Increment targets another export');
    const glbPath=join(dir,'shanghai.glb');
    const verified=fileDigest(glbPath,meta,watched);
    const json=readGltfJson(glbPath);
    const header=context.increment?headers.increment:headers.base;
    assert.equal(geometryIdentity(json),header.identity,'GLB and streamed base have different nodes or footprints');
    const uris=(json.images??[]).map(image=>image.uri);
    assert.equal(uris.length,header.images.length,'Changed GLB texture slots');
    assert.deepEqual([...new Set(uris)].sort(),[...(meta.textures??[])].sort(),'Sidecar texture references differ from GLB');
    const images=uris.map((uri,i)=>{
      const match=/^textures\/([a-f0-9]{24})\.(png|jpg|webp)$/.exec(uri);
      assert(match,'Invalid Shanghai export texture '+uri);
      const texture=fileDigest(join(dir,uri),null,watched);
      assert(texture.sha256.startsWith(match[1]),'Invalid Shanghai texture '+uri);
      return {uri,...texture,streamFile:header.images[i]};
    });
    const sites=layerSites(json,layer,context);
    if(context.increment) {
      assert(!images.length && json.nodes.length===meta.objects,'Invalid increment');
      assert.deepEqual(sites.map(s=>s.site).sort(),[...meta.sites].sort(),'Unexpected increment group');
      if(section) {
        assert(sites.every(s=>s.site && ['pudong','bund','xuhui'].some(d=>s.id==='authored/'+d+'/'+s.site)));
        assert.equal(json.nodes[json.scenes[json.scene].nodes[0]].extras.spaceSurveyBase,pack.source);
        assert.deepEqual(layer.replacements,riverfrontRanges(root,source,map.polygons,sites.flatMap(s=>s.footprints)));
      } else {
        assert(!layer.replacements && sites.every(s=>s.site && s.id==='authored/pudong/'+s.site && !s.footprints.length),'Invalid additive increment');
      }
    }
    return {sites,glb:{
      status:'sidecar-verified',...verified,objects:meta.objects,nodes:json.nodes.length,meshes:json.meshes.length,
      blender:meta.blender,blendBinding:recorded?'recorded':'observed',blendSha256:blendHash,
      ...(section?{component:reference(riverfrontSource),baseBlendSha256:meta.baseBlendSha256}:{}),
      sidecarSha256:sidecar.sha256,sidecarBytes:sidecar.bytes,images,
      ...(context.increment?{base:meta.base,path:'.local-data/space/shanghai-increment/shanghai.glb',
        sidecar:'.local-data/space/shanghai-increment/shanghai.json'}:{
        path:sourcePaths.export,sidecar:sourcePaths.sidecar,runtime:sourcePaths.runtimeGlb,runtimeSidecar:sourcePaths.runtimeSidecar,
      }),
    }};
  }
  const main=exportMetadata(source,pack);
  const binding=main.glb.blendBinding;
  context.increment=true;
  const addition=pack.increment?exportMetadata(incrementDir,pack.increment):null;
  // A saved increment can supersede the base's master hash, never certify the combined city.
  const latest=addition?.glb.baseBlendSha256??addition?.glb.blendSha256??main.glb.blendSha256;
  if(latest!==undefined)assert.equal(latest,blend.sha256,'Exported Blender source differs from current file');
  if(pack.lineage?.sourceSha256===pack.source && binding==='observed' && !addition?.glb.blendSha256) {
    assert.equal(pack.lineage.blendSha256,blend.sha256,
      'Blender has changed since the last observation. Do not rebind an old export to a different source.');
  }
  const sites=main.sites.concat(addition?.sites??[]);
  const footprints=checkFootprints(sites,map.polygons);
  const linked=new Set(sites.map(s=>s.evidence.bank?.id).filter(Boolean));
  const sourcePathsUsed=new Set([bankRecords,...sites.flatMap(site=>site.evidence.references??[])]);
  sourcePathsUsed.add(reference(code+'shanghai-stream-manifest.mjs').path);
  const calibrated=map.counts?.['3d-globfp-2020'];
  if(calibrated) {
    const estimates=refs+'shanghai-height-estimates-20261229.json';
    const attribution=collision.map.replace(/huangpu\.json$/,'SOURCE.json');
    const review=read(estimates), sources=read(attribution);
    checkCrystalHeights(map,sites,sources);
    assert.equal(review.applied.length,calibrated);
    assert.deepEqual(sources.counts,map.counts);
    assert.deepEqual(sources.heightEstimates?.['3d-globfp-2020'],{...review.sources['3d-globfp-2020'],buildings:calibrated});
    for (const row of review.applied) {
      const p=map.polygons[row.mapIndex];
      assert(p?.id===row.id && p.heightSource==='3d-globfp-2020' && p.height===row.height &&
        sha256(Buffer.from(JSON.stringify([p.points,p.holes??[]])))===row.outlineSha256,'Mismatched estimated height '+row.id);
    }
    for(const path of [estimates,attribution,code+'refine_shanghai_heights.py','core/scripts/shanghai-height-estimates.mjs']) {
      sourcePathsUsed.add(reference(path).path);
    }
  }
  const inputs=[...references.values()].filter(entry=>sourcePathsUsed.has(entry.path));
  const generator=['shanghai-geometry.mjs','shanghai-compact.mjs','batch.mts','pack_gltf.py','export_scene.py',
    ...(addition?.glb.component?['build_riverfront_layer.py','shanghai-candidate-footprints.mjs','lujiazui_parts.mjs','refine_lujiazui.py']:
      addition?['export_city_increment.py']:[])].map(name=>reference(code+name));
  const document={
    version:calibrated?'2026-12-29':'2026-12-28',kind:'shanghai-city-resource-manifest',schemaVersion:2,sceneId:'shanghai',
    coordinateSystem:'Shanghai web Y-up metres',originWgs84:map.origin,
    sourceAssessment:{
      status:'mixed',oneToOne:false,
      lookup:'Join each detail tile to sites by id. Base-only groups have tile=null. Use sites[].evidence and match footprints by outline id.',
      note:'Null means unverified. Photo references indicate imagery mentioned in authoring notes. The image files have not been verified. References may document placement or edits only. OSM heights, floor counts and estimates do not certify surveyed geometry.',
      inputs,bankEvidence:{records:banks.size,matched:linked.size,unmatched:[...banks.keys()].filter(k=>!linked.has(k))},
    },
    authoritativeVisualSource:{
      status:'single',blender:{status:'authoritative',path:sourcePaths.blend,...blend,binding,
        evidence:binding==='recorded'?'Clean full export with matching pre-load stamp and SHA-256':'The current file hash is an observation only. It does not certify the entire exported scene.'},
      glb:main.glb,increment:addition?.glb,generator,
      duplicatePolicy:'One building owner per mapped outline. Explicit interior and detail nodes can share the owner. Independent candidates are excluded.',
    },
    streaming:{
      status:'local-verified',index:cityIndex,runtime:'/assets/space/shanghai-stream/index.json',
      ...describeLayer(pack,main.sites,'blender-v1/shanghai.glb'),
      increment:addition?describeLayer(pack.increment,addition.sites,'shanghai-increment/shanghai.glb'):undefined,
    },
    atlas:{
      inputs:atlasInputs,assignment:'World-space GLB bounding-box centre, projected to WGS84 and resolved by atlasRegionAt. Null lies outside named scene coverage or has no geometric bounds.',
      scenes:context.atlas.regions,
    },
    sites,footprints,collision,audio,
    validation:{
      status:'metadata-and-file-digests',
      streamCheck:'Compressed GLB headers, node identity, transforms, image references, footprint IDs and detail triangle counts.',
      sourceCheck:'GLB bytes, SHA-256 and sidecar. Blender export binding level recorded separately.',
      duplicateFootprintCheck:'One owner and explicitly linked attachments per claimed huangpu.json outline. Unclaimed geometry is not checked for spatial overlaps.',
      geometryCheck:'Full vertex equality requires node design/space/scripts/shanghai-stream.mjs verify',
      indexHash:'SHA-256 of JSON.stringify(index without lineage) followed by LF. The exact final index hash is in the audit receipt.',
    },
  };
  return {...bindLineage(pack,document),identities:context.identities,meshIds:context.meshIds,footprints,sites,
    origins:context.origins,referenceMap:map};
}

// These legacy exports carry no stable group IDs. Bind only the reviewed
// bytes to their source notes. They never count as identity or ownership hits.
const legacyReferences=new Map([
  ['05df7071cbc97fc7d6d6db3d336fe4a52fde0ea1ea86876d36174b05af74e432',{
    groups:['authored/pudong/skyline'],sources:[skylineSource,client+'space-shanghai-putuo-suzhou-far.ts'],
    // PUTUO_SUZHOU_FAR_BOUNDS selects intersecting blocks. Outer edges can extend past the range.
    minXZ:[-13650,850],maxXZ:[-7200,4250],
  }],
  ['78fd5c499f01d66f7ab51f5360ec84dc5dfcca5e3bd5b4242d77ab174dc64f9f',{
    groups:['root/146/2','authored/bund/waibaiduDetails'],sources:[bridgeRegistry,bridgeGrade],
    anchorXZ:[-1271.75,900.15],deckY:6.2,
  }],
  ['a9006d136d4042bb27eb2c9ddaad759d01b96c238c11d86a71c62d524eff42cb',{
    groups:['mandarinEntry','mandarinFinish','mandarinEdge','mandarinExteriorDetail'].map(key=>'authored/pudong/'+key),
  }],
  ['3d1f54899847add3eb6c7be0645f6b494d447093c07cce993548b9d6adc37fe9',{
    groups:['riverWing','pudongPubin','qiantanShangriLa','kempinskiArrivalFountain','kempinskiFinish',
      'shangrilaEdge','riverWingRoofReturns'].map(key=>'authored/pudong/'+key),
  }],
]);
const candidateGroups=new Map([
  ['shanghai/lupu-bridge-detail',['root/146/1']],
  ['authored/yangpu-bridge-detail',['authored/pudong/yangpu']],
  ['increment/riverfront-accessibility/sh1862',['authored/pudong/northQuays','authored/pudong/shipyard1862']],
  ...['C01','C05','N06','N10'].map(key=>['candidate/hongkou-lowrise/bank'+key,['authored/bund/bank'+key]]),
  ...['AB03','AB05','AB07'].map(key=>['shanghai/bank'+key.toLowerCase()+'-independent-detail',['authored/bund/bank'+key]]),
  ...Object.entries({nanpu:'root/146/0',lupu:'root/146/1',waibaidu:'root/146/2',yangpu:'authored/pudong/yangpu'})
    .map(([name,id])=>['authored/huangpu-bridge-lighting/'+name,[id]]),
]);

function candidateReference(sha,counts,result,claims,roadIds) {
  const map=result.referenceMap;
  if(counts.has('authored/huangpu/road-module-20261227'))return {
    sources:[huangpuMap,code+'build_huangpu_road_module.py'],roadIds:[1074542778,950267223,1074542776],
    anchorXZ:map?.roads.find(r=>r.id===1074542776)?.points[0],
  };
  if(counts.has('increment/qiantan-artyzen-exterior')) {
    const id='authored/pudong/bankF04',origin=result.origins?.get(id);
    return {groups:[id],sources:[huangpuMap,...siteCoordinates.get(id)],footprint:'way/1332566567',
      anchorXZ:origin && [origin[0],origin[2]]};
  }
  if(map && (roadIds.size || claims.size)) {
    const roads=roadIds.size?map.roads.filter(r=>roadIds.has(r.id)):[];
    const parcels=claims.size?map.polygons.filter(p=>claims.has(p.id)):[];
    const minXZ=[Infinity,Infinity],maxXZ=[-Infinity,-Infinity];
    for(const {points} of [...roads,...parcels])for(const point of points)for(const i of [0,1]) {
      minXZ[i]=Math.min(minXZ[i],point[i]);
      maxXZ[i]=Math.max(maxXZ[i],point[i]);
    }
    if(minXZ.every(Number.isFinite))return {sources:[huangpuMap],minXZ,maxXZ,
      roadIds:roads.map(r=>r.id),unclaimedPolygons:parcels.map(({id,heightSource})=>({id,heightSource}))};
  }
  return legacyReferences.get(sha);
}

// Inspect the default scene without loading vertex buffers. Transforming local
// boxes can overestimate a rotated mesh. The height range is a review hint
// for this city, with clearance above the 632 m tower and below the river.
function candidatePlacement(json,reference) {
  const {Box3,Matrix4,Quaternion,Vector3}=createRequire(new URL('../../../core/packages/client/package.json',import.meta.url))('three');
  const {nodes=[],meshes=[],accessors=[]}=json;
  const bounds=new Box3(),seen=new Set(),outliers=[],heightReviewRange=[-100,700];
  const roots=json.scenes?.[json.scene??0]?.nodes??[];
  const stack=roots.map(index=>[index,new Matrix4()]);
  const point=value=>Array.isArray(value) && value.length===3 && value.every(Number.isFinite);
  let incomplete=false;
  while(stack.length) {
    const [index,parent]=stack.pop(),node=nodes[index];
    if(!node || seen.has(index)) { incomplete=true;continue; }
    seen.add(index);
    const world=new Matrix4();
    if(node.matrix)world.fromArray(node.matrix);
    else world.compose(new Vector3(...(node.translation??[])),new Quaternion(...(node.rotation??[])),new Vector3(...(node.scale??[1,1,1])));
    world.premultiply(parent);
    if(!world.elements.every(Number.isFinite)) { incomplete=true;continue; }
    for(const child of node.children??[])stack.push([child,world]);
    if(node.mesh===undefined)continue;
    const box=new Box3();
    for(const primitive of meshes[node.mesh]?.primitives??[]) {
      const {min,max}=accessors[primitive.attributes?.POSITION]??{};
      if(!point(min)||!point(max)||min.some((v,i)=>v>max[i])) { incomplete=true;continue; }
      box.union(new Box3(new Vector3(...min),new Vector3(...max)).applyMatrix4(world));
      if(primitive.targets?.length)incomplete=true;
    }
    if(node.skin!==undefined || node.extensions?.EXT_mesh_gpu_instancing || box.isEmpty())incomplete=true;
    if(box.min.y<heightReviewRange[0] || box.max.y>heightReviewRange[1])outliers.push(node.extras?.spaceId??node.name??index);
    bounds.union(box);
  }
  const partial=incomplete || seen.size!==nodes.length || bounds.isEmpty() || Boolean(json.animations?.length);
  const min=reference?.minXZ??reference?.anchorXZ,max=reference?.maxXZ??reference?.anchorXZ;
  const intersectsReferenceXZ=min && max && !bounds.isEmpty()
    ?bounds.min.x<=max[0] && bounds.max.x>=min[0] && bounds.min.z<=max[1] && bounds.max.z>=min[1]:null;
  return {
    assumedFrame:'Shanghai Y-up metres',staticWorldBounds:bounds.isEmpty()?null:{min:bounds.min.toArray(),max:bounds.max.toArray()},
    reference,intersectsReferenceXZ,
    partial,heightReviewRange,heightOutlierCount:outliers.length,heightOutlierExamples:outliers.slice(0,5),
    review:outliers.length?'check-height-and-axis':intersectsReferenceXZ===false?'check-horizontal-placement':
      partial?'incomplete-static-bounds':'unverified',
    note:'Static accessor bounds cannot prove units, axis or elevation. Verify placement manually before use.',
  };
}

// Audit, never register, a separately supplied candidate. Matching names alone
// cannot distinguish superseded geometry from an accepted authoring revision.
export function candidateReport(path,result) {
  const digest=fileDigest(path);
  const json=readGltfJson(path),nodes=json.nodes??[];
  const counts=new Map(),meshes=new Set(),claims=new Set(),sites=new Set();
  const sourceIds=new Set(),sourceMeshes=new Set(),baseAssets=new Set();
  const anchors=new Set(),roadIds=new Set(),declaredSources=new Set();
  const valid=id=>typeof id==='string' && id.trim().length>0;
  let meshNodeCount=0,nodesWithoutId=0,meshesWithoutId=0;
  for(const node of nodes) {
    const extras=node.extras??{},id=extras.spaceId;
    const mesh=node.mesh!==undefined;
    if(mesh)meshNodeCount++;
    if(valid(id))counts.set(id,(counts.get(id)??0)+1);
    else nodesWithoutId++;
    if(mesh) {
      if(valid(id) && id!=='root')meshes.add(id);
      else meshesWithoutId++;
    }
    // A renamed copy can still point to the exact original mesh. A base
    // asset or a shared site is weaker evidence of a dependency only.
    if(valid(extras.spaceSourceId)) {
      sourceIds.add(extras.spaceSourceId);
      if(mesh)sourceMeshes.add(extras.spaceSourceId);
    }
    if(valid(extras.spaceBaseAsset))baseAssets.add(extras.spaceBaseAsset);
    if(valid(extras.spaceSource))declaredSources.add(extras.spaceSource);
    if(extras.spaceModule==='along-river-rooftop-crowns' && valid(extras.anchorKey))anchors.add(extras.anchorKey);
    if(extras.spaceOverlay==='hongkou-night-lighting' && valid(id)) {
      const key=/^preview\/hongkou-night-lighting\/([^/]+)\//.exec(id)?.[1];
      if(key)anchors.add(key);
    }
    if(Number.isSafeInteger(extras.trafficRoadOsm))roadIds.add(extras.trafficRoadOsm);
    for(const site of [extras.spaceBundSite,extras.spacePudongSite,extras.spaceXuhuiSite,extras.spaceSourceRoot])
      if(valid(site))sites.add(site);
    for(const footprint of footprintIds(extras))claims.add(footprint);
  }
  const duplicateIds=[...counts].filter(([,count])=>count>1).map(([id,count])=>({id,count}));
  counts.delete('root');
  const overlaps=result.footprints.filter(row=>claims.has(row.id));
  for(const {id} of overlaps)claims.delete(id);
  const overlappingSites=(result.sites??[]).filter(row=>sites.has(row.site))
    .map(({site,id,footprints})=>({site,id,footprints}));
  const reference=candidateReference(digest.sha256,counts,result,claims,roadIds);
  const groupIds=new Set([...(reference?.groups??[]),...overlaps.map(row=>row.owner),...baseAssets]);
  for(const key of anchors)groupIds.add('authored/hongkou/'+key);
  for(const [id,groups] of candidateGroups)if(counts.has(id))for(const group of groups)groupIds.add(group);
  const referenceSites=(result.sites??[]).filter(row=>groupIds.has(row.id) || sites.has(row.site) || anchors.has(row.site)
    || counts.has(row.id) || sourceIds.has(row.id)).map(({id,focus,evidence})=>({
      id,origin:result.origins?.get(id)??evidence?.notes?.spaceWorldOrigin??null,focusWgs84:focus,
      references:evidence?.references??[],bankSource:evidence?.bank?.source,
    }));
  const missing=[...counts.keys()].filter(id=>!result.identities.has(id));
  const meshMatches=[...meshes].filter(id=>result.meshIds.has(id)).length;
  const matches=counts.size-missing.length;
  const missingSourceIds=[...sourceIds].filter(id=>!result.identities.has(id));
  const matchedSourceIds=sourceIds.size-missingSourceIds.length;
  let status='no-stable-identities';
  if(duplicateIds.length)status='duplicate-identities-review';
  else if(counts.size && !missing.length && meshMatches===meshNodeCount)status='ids-present-review-geometry';
  else if(matches)status='partial-identity-overlap';
  else if(matchedSourceIds)status='source-identity-overlap';
  else if(overlaps.length)status='footprint-overlap-review-owner';
  else if(overlappingSites.length)status='site-overlap-review-owner';
  else if(counts.size)status='identities-absent';
  // Preserve meshCount as the number of distinct mesh IDs for older reports.
  return {...digest,status,placement:candidatePlacement(json,reference),referenceSites,declaredSources:[...declaredSources],
    nodeCount:nodes.length,meshNodeCount,nodesWithoutId,meshesWithoutId,duplicateIds,
    idCount:counts.size,matchedIds:matches,missingIds:missing,meshCount:meshes.size,matchedMeshIds:meshMatches,
    sourceIds:[...sourceIds],matchedSourceIds,missingSourceIds,sourceMeshIdCount:sourceMeshes.size,
    matchedSourceMeshIds:[...sourceMeshes].filter(id=>result.meshIds.has(id)).length,
    baseAssets:[...baseAssets].map(id=>({id,present:result.identities.has(id)})),overlappingSites,
    overlappingFootprints:overlaps.map(({id,owner})=>({id,owner})),unclaimedFootprints:[...claims].sort()};
}
