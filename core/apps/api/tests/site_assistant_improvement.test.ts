import {expect,it} from 'vitest';
import {freezeAssistantSuite,gradeAssistantSuite,improvementCandidates} from '../scripts/assistant-improvement.js';
const bank=Array.from({length:100},(_,i)=>({id:i+1,q:'prompt '+i,gold:'verified '+i,chat:Math.floor(i/2),turn:i%2+1,thinking:['auto','fast','deep'][i%3]}));
const digest=freezeAssistantSuite(bank,[]);
const results=bank.map(row=>({...row,phase:'blind',start:1000,first:1200,full:4800,error:'',body:'result',correct:true,modelCalls:1,reasoning:row.thinking==='deep'}));
const prior=[{key:'old',passed:true,retest:true}];
it('rejects prior prompts and changed grading keys',()=>{
  expect(()=>freezeAssistantSuite(bank,['ＰＲＯＭＰＴ １?'])).toThrow();
  expect(()=>gradeAssistantSuite([{...bank[0],gold:'moved'},...bank.slice(1)],digest,results,prior)).toThrow();
});
it('keeps first sends, missing turns and old regressions in the denominator',()=>{
  const rows=results.slice(1);
  const first={...rows[1],error:'timeout',first:null,full:60000,reasoning:false};
  const report=gradeAssistantSuite(bank,digest,[first,...rows],[{...prior[0],retest:null}]);
  expect(report).toMatchObject({eligible:false,wrong:[1,3],slow:[1,3],regressions:['old'],unprovedDeep:[3],all:{correct:98}});
  expect(gradeAssistantSuite(bank,digest,results,prior).eligible).toBe(true);
  expect(gradeAssistantSuite(bank,digest,results,[]).eligible).toBe(false);
});
it('limits feedback to reusable diagnostics, ignores dismissed and repeated feedback, and never imports user prose',()=>{
  const r={id:1,feedback:'bad_link',review_status:'confirmed',review_note:'private note',metrics:{route:{intent:'navigation'}}};
  const out=improvementCandidates([r,r,{...r,id:2,review_status:'dismissed'},{...r,id:3,review_status:'open'}]);
  expect(out).toMatchObject([{intent:'navigation',issue:'destination',cases:2,confirmed:1}]);
  expect(JSON.stringify(out)).not.toContain('private');
});

it('does not promote reruns, mixed versions or later successful retries',()=>{
  const mix=[...results.slice(0,-1),{...results.at(-1)!,phase:'repair'}];
  expect(gradeAssistantSuite(bank,digest,mix,prior)).toMatchObject({eligible:false,independent:false});
  const earlier={...results[0],start:100,correct:false,full:8800};
  expect(gradeAssistantSuite(bank,digest,[...results,earlier],prior)).toMatchObject({eligible:false,wrong:[1],slow:[1]});
});
