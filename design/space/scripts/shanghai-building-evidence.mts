// Offline audit and review list only. No Blender, runtime, or map writes.
// node design/space/scripts/shanghai-building-evidence.mts --sources .local-data/space/mac-20261229/buildings/sources --output .local-data/space/mac-20261229/buildings
// After re-export add --applied design/space/references/<approved>.json
// --baseline .local-data/space/mac-20261229/buildings and a new --output DIR.
// The two licensed archives and the comparison raster stay on disk.
// A candidate is not a field measurement or permission to edit the GLB.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { models, seedOf, verifyShells, type CheckedShell } from './shanghai-building-owners.mts';
import { matchHeights, overlap, round, shape, spatialIndex, type Box } from './shanghai-height-matching.mts';
import { projection, references, type MapPolygon } from './shanghai-height-sources.mts';
import { assertUnchanged } from './shanghai-stream-manifest.mjs';
import { fileDigest, jsonBytes, sha256 } from './shanghai-stream-assets.mjs';

import {checkCrystalHeights,permitSource,permitNotes} from './shanghai-crystal-heights.mjs';

const root=resolve(import.meta.dirname,'../../..'),local=resolve(root,'.local-data/space');
const {values}=parseArgs({options:{
  sources:{type:'string'},output:{type:'string'},applied:{type:'string'},baseline:{type:'string'},
}});
assert(values.output && values.sources,'Specify --sources DIR and --output DIR');
assert.equal(Boolean(values.applied),Boolean(values.baseline),'Use --baseline and --applied together');
const output=resolve(values.output),dir=realpathSync(values.sources);
assert(output.startsWith(local+sep) && output!==dir);
mkdirSync(output,{recursive:true});
assert(realpathSync(output).startsWith(realpathSync(local)+sep));
if(values.baseline)assert.notEqual(realpathSync(output),realpathSync(values.baseline),'Do not overwrite the pre-application evidence');
const watched=new Map<string,string>();
function read(path:string) {
  const file=resolve(root,path);
  const stamp=fileDigest(file,null,watched);
  const bytes=readFileSync(file);
  assert.equal(stamp.sha256,sha256(bytes));
  return {value:JSON.parse(bytes.toString()),...stamp};
}
function save(name:string,data:unknown,indent?:number) {
  const file=join(output,name),bytes=jsonBytes(data,indent);
  if(!existsSync(file) || !readFileSync(file).equals(bytes)) {
    const tmp=join(output,'.'+randomUUID());
    writeFileSync(tmp,bytes,{flag:'wx'});
    renameSync(tmp,file);
  }
  return {name,sha256:sha256(bytes),bytes:bytes.length};
}

const client='core/packages/client/',space=client+'app/[lang]/space/';
const design=read('design/space/references/shanghai-resource-manifest-20261227.json');
const manifest=design.value,{glb}=manifest.authoritativeVisualSource;
const mapFile=read(manifest.collision.map),map=mapFile.value;
const pack=read(client+'public/assets/space/shanghai-stream/index.json').value;
assert.equal(pack.source,glb.sha256);
assert.equal(pack.lineage.revision,manifest.revision);
assert.equal(pack.lineage.manifestSha256,design.sha256);
assert.equal(mapFile.sha256,manifest.collision.sha256);
assert.deepEqual(map.origin,manifest.originWgs84);
const sidecar=read(glb.sidecar);
assert.equal(sidecar.sha256,glb.sidecarSha256);
assert.equal(sidecar.value.sha256,glb.sha256);
assert.equal(sidecar.value.bytes,glb.bytes);
const glbPath=resolve(root,glb.path);
fileDigest(glbPath,glb,watched);
const {wgs84}=projection(map.origin);
const polygons:MapPolygon[]=map.polygons;
const footprints=polygons.flatMap((p,mapIndex)=>p.kind==='building'?[{
  ...shape([p.points,...p.holes??[]]),p,mapIndex,
  outlineSha256:sha256(JSON.stringify([p.points,p.holes??[]])),
}]:[]);
const count=<T,>(rows:T[],key:(x:T)=>string)=>Object.fromEntries(
  Object.entries(Object.groupBy(rows,key)).map(([k,v])=>[k,v!.length]));
const ids=count(footprints,a=>a.p.id);
const outlines=count(footprints,a=>a.outlineSha256);
assert.equal(new Set(footprints.map(a=>a.p.id+'@'+a.outlineSha256)).size,footprints.length);
const bySource=count(footprints,a=>a.p.heightSource);
for(const [k,v] of Object.entries(bySource))assert.equal(manifest.collision.counts[k],v);
if(bySource['3d-globfp-2020'])assert(values.applied,'Run with --applied and --baseline for a calibrated map');
const model=models(glbPath,manifest,polygons);
const remote=await matchHeights(dir,watched,map.bounds,map.origin,footprints);
assert.equal(model.evidence.length,footprints.length);
assert.equal(remote.evidence.length,footprints.length);

// This project recorded a photographic comparison for 24 Bund sites before
// the GLB had photo annotations. Bind it by exact site and street number,
// not by a similarity search on translated building names. The archive is a
// record of a prior comparison, not an independent inspection of those photos.
const photoLog='design/space/references/shanghai-landmarks.md';
const credits=read(client+'app/[lang]/credits/credits_data.json');
const logHash=fileDigest(join(root,photoLog),null,watched);
const logLines=readFileSync(join(root,photoLog),'utf8').split('\n');
const numbers=new Map<string,number>([1,2,3,5,6,7,9,14,15.1,15,16,17,18,19,23,24,26,27,28,29,33]
  .map((number,i)=>['root/147/8/'+i,number]));
numbers.set('root/147/4',20);
numbers.set('root/147/5',13);
numbers.set('root/147/6',12);
const priorPhotos=new Map([...numbers].map(([site,number])=>{
  const line=logLines.findIndex(s=>s.startsWith('| '+number+' | '));
  const prefix=number===15.1?'文汇报：外滩 15-1 号':'Asisbiz: 外滩 '+number+' ';
  const citations=credits.value.filter((t:{name:string,zh:string})=>t.name.startsWith(prefix) && t.zh.includes('实拍'));
  assert(line>=0 && citations.length===1,'Review archived photo citation for Bund '+number);
  return [site,{streetNumber:number,register:photoLog,line:line+1,title:citations[0].name,url:citations[0].url}];
}));

// Guard public and interior cameras, approaches, legacy site replacements,
// detailed neighbours and footprint-specific runtime additions. A camera
// segment must not pass through the added volume even if its eye is outside.
type View={camera:number[],target:number[]};
const cameraFile=read(space+'space-shanghai-cameras.json');
const cameras=Object.entries(cameraFile.value as Record<string,View>).map(([id,{camera,target}])=>{
  assert(camera.length===3 && target.length===3 && [...camera,...target].every(Number.isFinite));
  return {id,camera,target,x:Math.min(camera[0],target[0]),X:Math.max(camera[0],target[0]),
    z:Math.min(camera[2],target[2]),Z:Math.max(camera[2],target[2])};
});
function blockedByCamera(a:Box,view:View,height:number) {
  let start=0,end=1;
  const low=[a.x-4,-2,a.z-4],high=[a.X+4,Math.max(12,height)+4,a.Z+4];
  for(let i=0;i<3;i++) {
    const v=view.camera[i],d=view.target[i]-v;
    if(!d) { if(v<low[i] || v>high[i])return false; continue; }
    const p=(low[i]-v)/d,q=(high[i]-v)/d;
    start=Math.max(start,Math.min(p,q)); end=Math.min(end,Math.max(p,q));
    if(start>end)return false;
  }
  return true;
}
const nearby=spatialIndex(footprints);
const ownerByShape=new Map(footprints.map((a,i)=>[a,model.evidence[i]]));
const sites=spatialIndex([...model.bounds].flatMap(([id,b])=>id==='root' || b.X-b.x>500 || b.Z-b.z>500?[]:[{id,...b}]));
const runtime=new Map<string,string>();
for(const file of readdirSync(resolve(root,space)).sort()) {
  if(!/^space-.*\.(?:ts|json)$/.test(file))continue;
  const code=readFileSync(resolve(root,space,file),'utf8');
  for(const [id] of code.matchAll(/\b\d{6,12}\b/g))if(!runtime.has(id))runtime.set(id,file);
}
const general=new Set(['yes','apartments','residential','commercial','office','industrial','warehouse','retail','dormitory','house']);
const buildings=footprints.map((a,i)=>{
  const {p,mapIndex,outlineSha256}=a;
  const owner=model.evidence[i],{footprint,raster,matchIssues}=remote.evidence[i];
  const centerWgs84=wgs84(a.cx,a.cz).map(v=>round(v,8));
  const reasons:string[]=[];
  const applied=p.heightSource==='3d-globfp-2020';
  const protectedHeight=p.heightSource!=='fallback' && !applied;
  if(owner.kind!=='verified-shell' && !(applied && owner.kind==='verified-boundary'))reasons.push(owner.kind);
  if(!footprint?.confidence)reasons.push('no-unambiguous-match');
  if(p.minHeight!==0)reasons.push('elevated');
  if(!reasons.length && footprint) {
    if(!protectedHeight)assert.equal(p.height,applied?footprint.height:12);
    if(ids[p.id]!==1 || outlines[outlineSha256]!==1 || p.holes?.length)reasons.push('multipart');
    if(p.name || !general.has(p.use??''))reasons.push('named-or-special');
    const script=runtime.get(p.id.split('/')[1]);
    if(script)reasons.push('runtime:'+script);
    if(a.area<50 || footprint.height<6 || footprint.height>80 ||
       (p.use==='house' && footprint.height>20))reasons.push('size-review');
    if(footprint.height===12)reasons.push('already-equal');
    for(const b of nearby(a,4)) {
      if(a===b)continue;
      if(ownerByShape.get(b)!.kind.endsWith('-site')) {
        reasons.push('near-site:'+b.p.id);break;
      }
      if(overlap(a,b)>.1) { reasons.push('overlap:'+b.p.id);break; }
    }
    const detail=sites(a,4).values().next().value;
    if(detail)reasons.push('near-detail:'+detail.id);
    const view=cameras.find(v=>v.x<a.X+4 && v.X>a.x-4 && v.z<a.Z+4 && v.Z>a.z-4 && blockedByCamera(a,v,footprint.height));
    if(view)reasons.push('camera:'+view.id);
  }
  // Run all geometric filters on controls as well. Otherwise landmark towers
  // excluded from the actual changes could exaggerate the apparent gain.
  if(protectedHeight)reasons.unshift('preserve-'+p.heightSource);
  return {
    id:p.id,mapIndex,outlineSha256,name:p.name,use:p.use,centerWgs84,areaM2:round(a.area,4),
    height:p.height,minHeight:p.minHeight,heightSource:p.heightSource,
    evidenceClass:p.heightSource==='height'?'explicit-height':p.heightSource==='levels'?'derived-levels':
      p.heightSource==='fallback'?'visual-estimate-fallback':applied?'remote-estimate':p.heightSource,
    permit:p.heightSource===permitSource?permitNotes.towers.find(t=>t.mapIndex===mapIndex):undefined,
    model:owner,photoReference:owner.photoMention??null,archivedPhotoReview:owner.site?priorPhotos.get(owner.site):undefined,
    photoVerified:false,glbMeasured:owner.glbHeightM!==undefined,blenderMeasured:false,
    fieldMeasured:false,oneToOne:false,footprint,raster,reasons,matchIssues,
  };
});
const candidates=buildings.flatMap(row=>{
  if(row.reasons.length || row.heightSource!=='fallback')return [];
  const {id,mapIndex,outlineSha256,areaM2,minHeight,centerWgs84,model,footprint}=row;
  assert(footprint?.confidence && model.kind==='verified-shell' && row.heightSource==='fallback');
  const {meshId,triangleRanges}=model;
  assert(meshId && triangleRanges?.length);
  return [{id,mapIndex,outlineSha256,meshId,seed:seedOf(id),triangleRanges,areaM2,minHeight,
    oldHeight:row.height,heightSource:'3d-globfp-2020',...footprint,centerWgs84}];
});
assert.equal(new Set(candidates.map(c=>c.id)).size,candidates.length);
assert.equal(new Set(candidates.map(c=>c.grid+'/'+c.record)).size,candidates.length);
const explicit12=buildings.filter(r=>r.heightSource==='height' && r.height===12).map(r=>r.id);
assert(!candidates.some(c=>explicit12.includes(c.id)));
const standalone=buildings.filter(r=>r.minHeight===0 && r.height>0 && ids[r.id]===1 && r.footprint?.confidence);
function comparison(source:string,filtered=false) {
  const rows=standalone.filter(r=>r.heightSource===source && (!filtered || r.reasons.length===1));
  function metrics(estimate:(r:typeof rows[number])=>number) {
    if(!rows.length)return null;
    const d=rows.map(r=>Math.abs(r.height-estimate(r))).sort((a,b)=>a-b);
    return {maeM:round(d.reduce((s,v)=>s+v,0)/d.length,2),
      medianAbsoluteErrorM:round((d[Math.floor((d.length-1)/2)]+d[Math.floor(d.length/2)])/2,2),
      within5M:d.filter(v=>v<=5).length};
  }
  const delta=rows.map(r=>Math.abs(r.height-r.footprint!.height)-Math.abs(r.height-12));
  return {count:rows.length,fixed12:metrics(()=>12),globfp:metrics(r=>r.footprint!.height),
    improved:delta.filter(v=>v<0).length,worsened:delta.filter(v=>v>0).length,
    worsenedByOver10M:delta.filter(v=>v>10).length};
}
const fallback=buildings.filter(v=>v.heightSource==='fallback');
const sources={osm:{attribution:map.source,license:map.license,acquired:map.acquired,
  url:'https://www.openstreetmap.org/copyright',origin:map.origin,bounds:map.bounds},...references,...(bySource[permitSource]?{[permitSource]:permitNotes}:{})};
const header={version:1,mapSha256:mapFile.sha256,glbSha256:glb.sha256,
  manifestRevision:manifest.revision,manifestSha256:design.sha256,cameraSha256:cameraFile.sha256,sources};

function auditApplication(baseline:string,approved:string) {
  const before=read(join(baseline,'summary.json')).value;
  const original=read(join(baseline,'buildings.json'));
  const eligible=read(join(baseline,'candidates.json'));
  const decision=read(approved);
  const applied=decision.value.applied??decision.value.candidates;
  assert(Array.isArray(applied) && applied.length,'Missing applied rows');
  for(const [name,file] of [['candidates.json',eligible],['buildings.json',original]] as const) {
    const digest=before.files.find((f:{name:string})=>f.name===name);
    assert(digest && digest.sha256===file.sha256 && digest.bytes===file.bytes,'Mismatched baseline receipt '+name);
    for(const k of ['mapSha256','glbSha256','manifestRevision','manifestSha256'])assert.equal(file.value[k],before[k]);
  }
  if(decision.value.sourceMapSha256)assert.equal(decision.value.sourceMapSha256,before.mapSha256);
  if(decision.value.sourceGlbSha256)assert.equal(decision.value.sourceGlbSha256,before.glbSha256);
  if(decision.value.sourceRevision)assert.equal(decision.value.sourceRevision,before.manifestRevision);
  if(decision.value.candidateSha256)assert.equal(decision.value.candidateSha256,eligible.sha256);
  if(decision.value.sources)assert.deepEqual(decision.value.sources,eligible.value.sources);
  assert.notEqual(header.mapSha256,before.mapSha256,'Old map still active');
  assert.notEqual(header.glbSha256,before.glbSha256,'Old GLB still active');
  // The old export had no recorded Blender binding. Require it on the new
  // export, without opening the source project or claiming to measure it.
  const blender=manifest.authoritativeVisualSource.blender;
  assert.equal(blender.status,'authoritative');
  assert.equal(sidecar.value.source,blender.path);
  assert.equal(sidecar.value.blendBinding,'recorded');
  assert.match(blender.sha256,/^[0-9a-f]{64}$/);
  assert.equal(sidecar.value.blendSha256,blender.sha256);
  assert.equal(glb.blendSha256,blender.sha256);
  assert.notEqual(blender.sha256,decision.value.sourceBlendSha256,'Old Blender binding still active');
  assert.equal(buildings.length,original.value.buildings.length);
  const allowed=new Map<number,typeof candidates[number]>(eligible.value.candidates.map((c:CheckedShell)=>[c.mapIndex,c]));
  const selected=new Map<number,typeof candidates[number]>();
  for(const row of applied) {
    const c=allowed.get(row.mapIndex);
    assert(c && !selected.has(c.mapIndex),'Duplicate or ineligible application '+row.id);
    for(const k of ['id','mapIndex','outlineSha256','height','meshId','grid','record','iou','confidence'] as const)
      assert.equal(row[k],c[k],'Approved row changed '+k+' for '+row.id);
    if(row.triangles!==undefined)assert.equal(row.triangles,c.triangleRanges.reduce((s,r)=>s+r.triangleCount,0));
    selected.set(c.mapIndex,c);
  }
  const source=read(client+'public/assets/space/shanghai-v1/SOURCE.json');
  const permits=checkCrystalHeights(map,manifest.sites,source.value);
  const manual=new Map(permits.map(t=>[t.mapIndex,t] as const));
  let found=0;
  for(const [i,current] of buildings.entries()) {
    const old=original.value.buildings[i];
    for(const k of ['mapIndex','outlineSha256','id','use','name','minHeight','areaM2'] as const)
      assert.equal(current[k],old[k],'Changed outline or metadata '+k+' for '+current.id);
    const c=selected.get(current.mapIndex);
    const tower=manual.get(current.mapIndex);
    if(tower) {
      assert(!c && old.heightSource==='fallback' && old.height===12 && old.model.kind==='verified-shell');
      assert.equal(current.model.kind,'declared-site');
      assert.equal(current.model.site,'authored/pudong/'+tower.site);
      assert.equal(current.height,tower.height);
      assert.equal(current.heightSource,permitSource);
      assert.equal(current.outlineSha256,tower.outlineSha256);
      const bounds=current.model.groupEnvelopeM;
      assert(bounds && Math.abs(bounds[1]-(tower.height-.65))<.05,'Check crown '+tower.id);
      continue;
    }
    if(!c) {
      assert.equal(current.height,old.height,'Unapproved height change '+current.id);
      assert.equal(current.heightSource,old.heightSource,'Unapproved source change '+current.id);
      assert.equal(current.model.site,old.model.site,'Site ownership change '+current.id);
      assert.equal(current.model.meshId,old.model.meshId,'Batch ownership change '+current.id);
      continue;
    }
    assert.equal(old.heightSource,'fallback');
    assert.equal(old.height,12);
    assert.equal(old.model.kind,'verified-shell');
    assert.equal(current.heightSource,'3d-globfp-2020','Missing source '+c.id);
    assert.equal(current.height,c.height,'Missing new height '+c.id);
    assert.equal(current.model.meshId,c.meshId,'Wrong shell '+c.id);
    assert.deepEqual(current.reasons,[],'Protected application '+c.id);
    assert(current.footprint);
    for(const k of ['height','grid','record','iou','confidence','margin','sourceCoverage','osmCoverage'] as const)
      assert.equal(current.footprint[k],c[k],'External source mismatch '+k+' for '+c.id);
    found++;
  }
  assert.equal(found,applied.length);
  assert.equal(found,bySource['3d-globfp-2020']);
  assert.equal(bySource.fallback+found+manual.size,before.coverage.bySource.fallback);
  // Reverse only the approved field changes in memory. Requiring the exact
  // original digest also covers roads, river, and non-building geometry.
  const counts={...map.counts,fallback:bySource.fallback+found+manual.size};
  delete counts[permitSource];
  delete counts['3d-globfp-2020'];
  const restored={...map,counts,polygons:polygons.map((p,i)=>
    selected.has(i)||manual.has(i)?{...p,heightSource:'fallback',height:12}:p)};
  const restoredMapSha256=sha256(jsonBytes(restored));
  assert.equal(restoredMapSha256,before.mapSha256,'Map changed outside the approved heights');
  assert.deepEqual(source.value.counts,map.counts);
  assert.deepEqual(source.value.heightEstimates?.['3d-globfp-2020'],{...references['3d-globfp-2020'],buildings:found});
  const proof=verifyShells(glbPath,polygons,[...selected.values()]);
  const modelByIndex=new Map(buildings.map(b=>[b.mapIndex,b.model]));
  for(const shell of proof) {
    const model=modelByIndex.get(shell.mapIndex)!;
    assert.equal(model.glbHeightM,shell.height,'Disagreement between shell and wall heights '+shell.id);
    assert.equal(model.topM,shell.topY);
    assert.equal(model.bottomM,shell.bottomY);
  }
  return {
    summary:{verified:found,permitted:manual.size,unchanged:buildings.length-found-manual.size,appliedSha256:decision.sha256,
      recordedBlendSha256:blender.sha256,
      sourceMapSha256:before.mapSha256,sourceGlbSha256:before.glbSha256,baselineCandidatesSha256:eligible.sha256,
      restoredMapSha256,sourceMetadataSha256:source.sha256,
      meshes:new Set(proof.map(s=>s.meshId)).size,triangles:proof.reduce((n,s)=>n+s.triangles,0),
      initialMatches:count(proof,s=>modelByIndex.get(s.mapIndex)!.kind),
      byConfidence:count([...selected.values()],s=>s.confidence!)},
    proof,
  };
}
const application=values.baseline && values.applied?auditApplication(values.baseline,values.applied):null;
if(!application)verifyShells(glbPath,polygons,candidates);
assertUnchanged(watched);
const files=[
  save('buildings.json',{...header,buildings}),
  save('candidates.json',{...header,candidates}),
  save('unresolved.json',{...header,buildings:fallback.filter(v=>v.reasons.length).map(r=>({
    id:r.id,mapIndex:r.mapIndex,outlineSha256:r.outlineSha256,reasons:r.reasons,matchIssues:r.matchIssues,
  }))}),
  ...application?[save('verified-application.json',{...header,...application.summary,shells:application.proof})]:[],
];
const summary={
  ...header,files,application:application?.summary,coverage:{
    mapOutlines:buildings.length,uniqueIds:Object.keys(ids).length,repeatedIds:Object.values(ids).filter(n=>n>1).length,
    distinctRings:Object.keys(outlines).length,bySource,explicit12,
    models:count(buildings,r=>r.model.kind),fallbackModels:count(fallback,r=>r.model.kind),
    glbMeasurements:buildings.filter(v=>v.glbMeasured).length,
    groupEnvelopes:buildings.filter(v=>v.model.groupEnvelopeM).length,
    photoMentions:buildings.filter(v=>v.photoReference).length,verifiedPhotos:0,fieldMeasurements:0,
    priorPhotoReviews:{outlines:buildings.filter(v=>v.archivedPhotoReview).length,
      sites:new Set(buildings.filter(v=>v.archivedPhotoReview).map(v=>v.model.site)).size,
      creditsSha256:credits.sha256,registerSha256:logHash.sha256},
    cameras:cameras.length,archiveRecords:remote.stats,
    matchedFallback:count(fallback,r=>r.footprint?.confidence??'none'),
    fallbackMatchIssues:count(fallback.flatMap(v=>v.matchIssues),issue=>issue),
    usableRasterContext:fallback.filter(v=>v.raster.usableContext).length,
    candidates:candidates.length,byConfidence:count(candidates,c=>c.confidence!),
    retained:count(fallback.filter(v=>v.reasons.length),v=>v.reasons[0].split(':')[0]),
    precautions:count(fallback.flatMap(v=>v.reasons),reason=>reason.split(':')[0]),
  },
  comparison:{height:comparison('height'),levels:comparison('levels'),
    sameEligibility:{height:comparison('height',true),levels:comparison('levels',true)}},
  notes:[
    'Each row keys one map polygon. Identical horizontal rings can be separate stacked parts. Use mapIndex and outlineSha256 together with mapSha256.',
    'GLB site Y bounds include the entire group and may include decoration, basement or adjoining structures. They are not the height of an individual building.',
    'Verified shells match actual GLB triangles. Verified boundaries match all outer and inner walls within 1 mm. Neither is a site survey.',
    'Photo mentions are design annotations, not verified photo matches. Missing direct measurements and photos remain explicitly unverified.',
    'Confidence describes plan alignment, not height accuracy. Require mutual best area overlap with both runner-up margins >=0.15, IoU >=0.45, both coverages >=0.55 and centre offset <=8 m. High uses 0.25, 0.60, 0.70 and 6 m respectively.',
    'Grid and record identify the original one-based shapefile row. Uncertain overlaps and CNBH cells are context only. Both external products are model estimates for 2020.',
    'Reference comparisons use positive unique ground-level OSM heights or levels, not ground truth. These sets are not representative or guaranteed independent of external training data.',
    'The candidate list is for source review only. Keep explicit or level-derived heights, landmarks, named sites, authored geometry, covered entrances and ambiguous model matches intact.',
  ],
  cnbhByteRanges:remote.receipt,
};
save('summary.json',summary,2);
console.log(JSON.stringify({directory:relative(root,output),...summary.coverage,application:summary.application,
  comparison:summary.comparison,files},null,2));
