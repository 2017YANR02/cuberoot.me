import {expect,it} from 'vitest';
import {certifyAssistantRelease,sealCases} from '../scripts/assistant-certification.js';
const cohorts=['a','b','c'].map(prefix=>{
 const bank=Array.from({length:100},(_,i)=>({chat:i>>2,id:i+1,turn:i%4+1,topic:prefix+(i>>2),q:prefix+' '+i,gold:'reviewed',thinking:(['fast','auto','deep'] as const)[(i>>2)%3]}));
 const rows=bank.map(r=>({...r,phase:'blind',body:'ok',requestId:r.q,review:'correct',local:true,actualMode:r.thinking,modelCalls:1,reasoning:r.thinking==='deep'?8:0,first:310,full:1500,error:''}));
 return {bank,rows,digest:sealCases(bank,[]),build:'frozen'};
});
const check=(co:typeof cohorts)=>certifyAssistantRelease(co,[],[{key:'original',passed:true,retest:true}]);
it('requires three disjoint cohorts, reasoning, unchanged builds and verified delivery',()=>{
 expect(check(cohorts).accepted).toBe(true);
 const tmp=structuredClone(cohorts);
 tmp[1].rows[8].reasoning=0;
 expect(check(tmp).accepted).toBe(false);
 tmp[1].build='patched';
 expect(()=>check(tmp)).toThrow('Mixed builds');
 expect(()=>check([cohorts[0],...cohorts.slice(0,2)])).toThrow();
});
it('detects a mode regression even when pooled turn accuracy passes',()=>{
 const tmp=structuredClone(cohorts);
 tmp[0].rows[0].review='incorrect';
 expect(check(tmp).reports[0]).toMatchObject({correct:99,complete:24,accepted:false});
});

import {regressionSignals} from '../scripts/assistant-certification.js';
it('groups independent failures without turning a flaky pass into a recovery',()=>{
 const row={domain:'translation',stage:'state',previous:true,results:[false,true],key:'a',question:'not retained'};
 const result=regressionSignals([row,{...row,key:'b',results:[false]},{...row,key:'c',previous:false,results:[true]}]);
 expect(result).toEqual({lost:['a','b'],gained:['c'],unstable:['a'],recurring:[{group:'translation/state',ids:['a','b']}]});
 expect(()=>regressionSignals([row,row])).toThrow();
});

it('rejects structurally identical conversations even after relabelling and replacing the quantities',()=>{
 const tmp=structuredClone(cohorts);
 for(const [i,c] of tmp.entries()){
   for(const q of c.bank.slice(0,4)){
     q.q='第'+q.turn+'步，保留既定材料与关系，更改数值为'+(i*30+q.turn)+'，复核是否符合要求';
     c.rows[q.id-1].q=q.q;
   }
   c.digest=sealCases(c.bank,[]);
 }
 expect(()=>check(tmp)).toThrow('Repeated dialogue template');
 expect(()=>certifyAssistantRelease(tmp,['第6步，保留既定材料与关系，更改数值为121，复核是否符合要求'],[])).toThrow('Development template');
});
it('reports latency by call count without mixing accuracy and elapsed time',()=>{
 const tmp=structuredClone(cohorts);
 const [first,second]=tmp[0].rows;
 first.full=5001;
 second.full=7200;
 second.modelCalls=3;
 const result=check(tmp);
 expect(result.accepted).toBe(false);
 expect(result.reports[0].delivery).toMatchObject({withinTarget:98,singleCallSlow:1,multipleCallSlow:1,modelCalls:102});
 expect(result.reports[0].correct).toBe(100);
});
