// Permitted heights, not an as-built survey. The 2020 aerial establishes
// tower numbering, including the non-monotonic OSM IDs, not roof heights.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export const permitSource='crystal-plaza-permit';
export const permitNotes={
  project:'Crystal Plaza, Qiantan, lots 22-01 and 24-01',
  method:'Design height from planning permits. Tower numbering cross-checked against the labelled aerial on page 1. Not a field measurement.',
  disclosure:'https://static.sse.com.cn/bond/bridge2/disclosure/announcement/c/202606/6fa0b7_20260622_YWN8.pdf',
  aerial:'https://f.tlcollect.com/fr2/420/31851/CRYSTAL_PLAZA_E-FLYER_20200615.pdf',
  towers:[
    {id:'way/862246964',mapIndex:8269,site:'bankE11',tower:'T1',lot:'22-01',page:88,floors:15,height:80,
      outlineSha256:'0a11026587150ad93764efc7a3cae408fe3f03666799bae41ce9046373c21b6f'},
    {id:'way/862246966',mapIndex:8091,site:'bankE12',tower:'T2',lot:'22-01',page:88,floors:15,height:80,
      outlineSha256:'c2a82e10c3f21f2e4a59d64400fd596210100752c957844427921209ed39c764'},
    {id:'way/862246965',mapIndex:8090,site:'bankE13',tower:'T3',lot:'24-01',page:102,floors:14,height:75.8,
      outlineSha256:'abd6701db1c53b1ba1845b3130101b0b26b895156124e563c554e6979627ec05'},
  ],
};
function checkPlan(map,applied) {
  const counts=new Map();
  for(const p of map.polygons)counts.set(p.id,(counts.get(p.id)??0)+1);
  for(const row of permitNotes.towers) {
    const p=map.polygons[row.mapIndex];
    assert(p?.id===row.id && counts.get(row.id)===1 && p.kind==='building' && p.minHeight===0 &&
      p.height===(applied?row.height:12) && p.heightSource===(applied?permitSource:'fallback') &&
      createHash('sha256').update(JSON.stringify([p.points,p.holes??[]])).digest('hex')===row.outlineSha256,
      'Review Crystal Plaza footprint '+row.id);
  }
  assert.equal(map.polygons.filter(p=>p.heightSource===permitSource).length,applied?permitNotes.towers.length:0);
}
export function applyCrystalHeights(map) {
  checkPlan(map,false);
  assert(!Object.hasOwn(map.counts,permitSource) && map.counts.fallback>=permitNotes.towers.length);
  for(const {mapIndex,height} of permitNotes.towers)
    Object.assign(map.polygons[mapIndex],{height,heightSource:permitSource});
  map.counts[permitSource]=permitNotes.towers.length;
  map.counts.fallback-=permitNotes.towers.length;
  return {[permitSource]:permitNotes};
}

// Require the three authored sites, source, and terrain to move together.
// The existing checkFootprints() enforces one primary owner per outline.
export function checkCrystalHeights(map,sites,metadata) {
  const names=permitNotes.towers.map(t=>'authored/pudong/'+t.site);
  if(!Object.hasOwn(map.counts,permitSource)) {
    assert(!sites.some(s=>names.includes(s.id)) && !map.polygons.some(p=>p.heightSource===permitSource),
      'Missing Crystal Plaza collision heights');
    return [];
  }
  checkPlan(map,true);
  assert.equal(map.counts[permitSource],permitNotes.towers.length);
  assert.deepEqual(metadata.counts,map.counts);
  assert.deepEqual(metadata.heightEstimates?.[permitSource],permitNotes);
  for(const [i,row] of permitNotes.towers.entries()) {
    const site=sites.find(s=>s.id===names[i]);
    assert(site?.site===row.site && !site.sourceRoot && site.directMeshes>0 && site.evidence.bank?.id===row.site,
      'Missing Crystal Plaza tower or source '+row.id);
    assert.deepEqual(site.footprints,[row.id]);
    assert(!site.evidence.oneToOne && !site.evidence.measured);
  }
  return permitNotes.towers;
}
