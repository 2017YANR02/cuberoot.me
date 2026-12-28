import test from 'node:test';
import assert from 'node:assert/strict';
import { inventory, checkRegistry } from './assistant-data-audit.mts';

const data=inventory();
test('every registered remote reader agrees with the page and its declared access class',()=>{
  assert.deepEqual(checkRegistry(data),[]);
  assert.ok(data.views.length && data.fields && data.assets.length);
  assert.deepEqual([...data.registered,...data.mentioned,...data.review].sort(),Object.keys(data.catalog).sort());
});
test('a private endpoint cannot silently become public',()=>{
  const changed=structuredClone(data);
  changed.catalog['/v1/auth/profile'].access='public';
  assert.ok(checkRegistry(changed).some(error=>error.includes('/v1/auth/profile')));
});
test('losing a public endpoint fails the data contract',()=>{
  const changed={...data,handlers:data.handlers.filter(h=>!h.endsWith(':/wca/person-misc'))};
  assert.ok(checkRegistry(changed).some(error=>error.includes('/wca/person-misc')));
});
test('missing nested private routes fail the same check',()=>{
  const changed={...data,handlers:data.handlers.filter(h=>!h.endsWith(':/me/shipping-addresses'))};
  assert.ok(checkRegistry(changed).some(error=>error.includes('/me/shipping-addresses')));
});

import {classify, report, verifyFields} from './assistant-data-contracts.mts';
test('each GET has one explicit review, including guarded actions, nested mounts and services',()=>{
  const rows=report(data);
  assert.deepEqual(rows.filter(r=>!r.origin).map(r=>r.path),[]);
  assert.deepEqual(rows.filter(r=>r.review==='existing').map(r=>r.path),data.mentioned);
  assert.equal(rows.find(r=>r.path==='/v1/notifications/unsubscribe')?.review,'protocol');
  assert.equal(rows.find(r=>r.path==='/v1/teaching/organizations/:orgSlug/groups/:groupId/invite')?.review,'secret');
  assert.ok(rows.find(r=>r.path==='/v1/fmc/solve')?.origin?.file.endsWith('.rs'));
});
test('a new route and a changed role both require a fresh review',()=>{
  const copy=structuredClone(data);
  copy.catalog['/v1/new-business']={domain:'new',access:'login',label:'test'};
  assert.throws(()=>classify(copy),/Unreviewed GET/);
  delete copy.catalog['/v1/new-business'];
  copy.catalog['/v1/workspace/payroll'].access='public';
  assert.throws(()=>classify(copy),/changed access/);
});

test('a missing profile field fails verification even when the handler still exists',()=>{
  const row=report(data).find(r=>r.path==='/v1/auth/profile')!;
  assert.ok(verifyFields([row]).includes('/v1/auth/profile missing profile.cityName'));
});

import {assistantResources,reservedResourcePaths} from '../packages/shared/src/assistant_resources.ts';
import {resourceFields} from '../packages/client/lib/assistant-resource-fields.ts';
test('every remaining GET has a unique, role-bound policy and guarded routes cannot use the JSON reader',()=>{
  const decisions=classify(data);
  const special=new Set(['asset','secret','computation','proof','sharing','protocol']);
  assert.deepEqual([...reservedResourcePaths].sort(),[...data.registered,...data.mentioned].sort());
  assert.deepEqual([...reservedResourcePaths,...assistantResources.map(r=>r.path)].sort(),Object.keys(data.catalog).sort());
  for(const r of assistantResources){
    assert.equal(r.access,data.catalog[r.path].access,r.path);
    assert.equal(r.zh,data.catalog[r.path].label,r.path);
    assert.equal(r.mode!=='read',special.has(decisions.get(r.path)!),r.path);
    assert.equal(Object.hasOwn(resourceFields,r.path),r.mode==='read',r.path);
    assert.ok(r.en&&r.page&&r.zh);
    assert.ok(!r.filters.some(k=>/secret|^auth$|authorization|token|password|cookie|^admin$|^path$|^refresh$/i.test(k)));
  }
});

test('review both new and disappearing fields without widening the local projection',()=>{
  const rows=report(data,true);
  assert.deepEqual(verifyFields(rows),[]);
  const row=rows.find(r=>r.path==='/v1/wca/pr-streaks')!;
  const origin=row.origin!;
  assert.ok(origin.fields.includes('rows[].streak'));
  origin.fields=origin.fields.filter(field=>field!=='rows[].streak');
  origin.fields.push('rows[].sampleNewField');
  const errors=verifyFields([row]);
  assert.ok(errors.some(e=>e.includes('runtime-only rows[].streak')));
  assert.ok(errors.some(e=>e.includes('source-only rows[].sampleNewField')));
});

import {checkEvidence,compareAccess,parityInventory} from './assistant-parity.mts';
test('runtime parity needs page values, matching scope and identity, complete fields and negative permissions',()=>{
  const needs=parityInventory(data);
  assert.equal(needs.filter(r=>r.kind==='endpoint').length,Object.keys(data.catalog).length);
  assert.ok(needs.some(r=>r.kind==='local'));
  assert.equal(compareAccess(needs,[],[]).passed,false);
  const ref={kind:'endpoint' as const,source:'test'};
  const scope=[{...ref,fields:['current','today'],access:'login'}];
  const page={role:'login' as const,principal:'test1',scope:'tz/day',revision:'v1',status:200,
    cells:[{field:'current',row:'1',value:0},{field:'today',row:'1',value:false}]};
  const guest={...page,principal:'guest',role:'public' as const,status:401,cells:[]};
  const denied={...ref,page:guest,answer:guest};
  const ok={...ref,page,answer:structuredClone(page)};
  assert.ok(compareAccess(scope,[],[ok,denied]).passed);
  const proof=[{...ref,access:'proof',fields:[]}];
  assert.equal(compareAccess(proof,[],[ok]).passed,false);
  assert.ok(compareAccess(proof,[{...ref,access:'login',reason:'dedicated owner page',fields:['today','current']}],[ok,denied]).passed);
  const unrelated={...guest,scope:'UTC/day'};
  assert.equal(compareAccess(scope,[],[ok,{...ref,page:unrelated,answer:unrelated}]).passed,false);
  assert.throws(()=>checkEvidence(scope,{fingerprint:'old',reviews:[],pairs:[ok,denied]}),/stale/);
  assert.equal(compareAccess(scope,[],[ok]).passed,false);
  for(const change of [{principal:'test2'},{scope:'UTC'},{revision:'old'},{cells:[]},{cells:[...page.cells].reverse()}])
    assert.equal(compareAccess(scope,[],[ok,denied,{...ref,page,answer:{...page,...change}}]).passed,false);
  assert.throws(()=>compareAccess(scope,[{...ref,reason:'skip',fields:[],access:'login',excluded:'internal'}],[]));
});

import {verified} from './assistant-data-coverage.mts';
test('a catalog registration cannot stand in for field or isolation evidence',()=>{
  const sample={path:'/v1/example',role:'owner',access:'login',allowed:true,privateLeak:false,status:200,fingerprint:'x'};
  assert.equal(verified(sample),false);
  assert.equal(verified({...sample,pageDigest:'1'.repeat(64),answerDigest:'1'.repeat(64)}),true);
  assert.equal(verified({...sample,allowed:false,status:403}),true);
  assert.equal(verified({...sample,allowed:false,status:403,privateLeak:true}),false);
});

import {coverageGap} from './assistant-data-coverage.mts';
test('missing reads and missing lower-role denials are not a pass',()=>{
  const owner={path:'/v1/test',role:'login',access:'login',allowed:true,privateLeak:false,status:200,fingerprint:'x',pageDigest:'a'.repeat(64),answerDigest:'a'.repeat(64)};
  assert.equal(coverageGap('public',[]),'unverified');
  assert.equal(coverageGap('login',[owner]),'guest-access');
  const denied={...owner,role:'public',status:403,allowed:false,pageDigest:undefined,answerDigest:undefined};
  assert.equal(coverageGap('login',[owner,denied]),undefined);
  assert.equal(coverageGap('login',[owner,{...owner,role:'public'},denied]),'role-mismatch');
});
test('profile section parity cannot be assembled across different subjects',()=>{
  const need=parityInventory(data).find(n=>n.kind==='section'&&n.source.endsWith('#closest'))!;
  const pairs=need.fields.map((field,i)=>{
    const page={role:'public' as const,principal:'guest',scope:'person'+i,revision:'1',status:200,cells:[{field,row:'1',value:'data'}]};
    return {kind:need.kind,source:need.source,page,answer:structuredClone(page)};
  });
  assert.equal(compareAccess([need],[],pairs).passed,false);
  for(const pair of pairs)pair.page.scope=pair.answer.scope='same';
  assert.equal(compareAccess([need],[],pairs).passed,true);
  // A correct scope cannot hide a partial subject or inconsistent observation.
  for(const change of [{scope:'another'},{cells:[{...pairs[0].page.cells[0],value:'different'}]},
    {status:403,cells:[]}]){
    const page={...pairs[0].page,...change};
    const extra={...pairs[0],page,answer:structuredClone(page)};
    assert.equal(compareAccess([need],[],[...pairs,extra]).passed,false);
  }
});

import {pageCatalog} from './assistant-page-catalog.mts';
test('page evidence expires on nested tab, reader or filter changes, even through cycles',()=>{
  const page='packages/client/app/person/page.tsx',child='packages/client/components/Panel.tsx';
  const files=[page,child];
  let code="import '../app/person/page'; const [x] = useQueryState('year'); <table><th>Rank</th></table>";
  const scan=()=>pageCatalog({...data,views:[page],localReaders:[child],consumers:{'/v1/test':[child]}},
    files,file=>file===page?"const Panel=lazy(()=>import('@/components/Panel'))":code);
  const before=scan();
  assert.deepEqual(before.pages[0].local,[child]);
  assert.deepEqual(before.pages[0].references,['/v1/test']);
  assert.deepEqual(before.panels[child].labels,['Rank']);
  assert.deepEqual(before.panels[child].selectors,['year']);
  code=code.replace('year','month');
  assert.notEqual(scan().pages[0].revision,before.pages[0].revision);
});
