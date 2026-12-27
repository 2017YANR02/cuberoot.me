import test from 'node:test';
import assert from 'node:assert/strict';
import {observedChecks,type EndpointObservation} from './assistant-data-observations.mts';
import {coverageGap} from './assistant-data-coverage.mts';

const entry={path:'/v1/notifications/unread',access:'login',mode:'read',fingerprint:'current'} as Parameters<typeof observedChecks>[0];
const need={source:entry.path,access:entry.access,kind:'endpoint' as const,fields:['count']};
function sample(owner:boolean):EndpointObservation{
  const page={role:owner?'login' as const:'public' as const,principal:owner?'owner':'guest',scope:'mine',revision:'1',
    status:owner?200:401,cells:owner?[{field:'count',row:'root',value:0}]:[]};
  return {kind:'endpoint',source:entry.path,page,answer:structuredClone(page),fingerprint:'current',privateLeak:false};
}
test('a verified zero and matching guest denial produce only redacted receipts',()=>{
  const receipts=observedChecks(entry,need,[sample(true),sample(false)]);
  assert.equal(coverageGap('login',receipts),undefined);
  assert.doesNotMatch(JSON.stringify(receipts),/owner|mine|count|root/);
});
test('missing fields, private data, wrong scope, duplicate references and stale checkpoints cannot earn receipts',()=>{
  for(const change of [
    (p:EndpointObservation)=>{p.answer.cells[0].value=1;},
    (p:EndpointObservation)=>{p.answer.cells=[];p.page.cells=[];},
    (p:EndpointObservation)=>{p.answer=p.page;},
    (p:EndpointObservation)=>{p.fingerprint='old';},
    (p:EndpointObservation)=>{p.privateLeak=true;},
    (p:EndpointObservation)=>{p.answer.scope=p.page.scope='other';},
  ]){
    const owner=sample(true);
    change(owner);
    assert.throws(()=>observedChecks(entry,need,[owner,sample(false)]));
  }
  assert.throws(()=>observedChecks(entry,need,[sample(true)]));
  assert.throws(()=>observedChecks({...entry,mode:'file'},need,[sample(true),sample(false)]));
});
