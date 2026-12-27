import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkObservation,validateTargets,type Observation,type Target} from './assistant-acceptance.mts';

const target:Target={required:['Alice','(?<![0-9])2[.]37(?![0-9])','二阶'],forbidden:['三阶'],link:'/person/a',
  read:{path:'/scores',params:{id:'1'}},mode:'fast'};
const sample:Observation={text:'Alice 二阶 2.37',reads:[{url:'/scores?id=1',status:200}],links:['/person/a'],
  panel:false,mode:'fast',firstMs:250,completeMs:300};
test('a valid value does not hide a wrong subject, destination, unit, query, or stale mode',()=>{
  assert.ok(checkObservation(target,sample).correct);
  for(const delta of [{links:[]},{panel:true},{text:'Alice 二阶 12.37'},{text:'Alice 二阶 2.37 三阶'},{text:'Alice'},
    {mode:'auto'},{firstMs:null},...['?other=1','?id=10','?id=1&id=2'].map(q=>({reads:[{url:'/scores'+q,status:200}]}))])
    assert.equal(checkObservation(target,{...sample,...delta}).correct,false);
});
test('a correct slow answer stays in the latency population',()=>{
  assert.deepEqual(checkObservation(target,{...sample,completeMs:5100}),{correct:true,issues:[],withinBudget:false});
});

import {gradeFirstSends} from './assistant-acceptance.mts';
test('keep failures and manual review in the original first-send cohort',()=>{
  const cases=[{...target,q:'a',step:0},{...target,q:'b',step:1,manual:true}];
  const observations=[{...sample,id:'one',n:1,q:'a'},{...sample,n:2,id:'two',q:'b',firstMs:null,error:'timeout',completeMs:16000}];
  const reviews=new Map([[2,true]]);
  assert.throws(()=>gradeFirstSends(cases,observations,new Map()),/missing review/);
  assert.throws(()=>gradeFirstSends(cases,observations.slice(1),reviews),/incomplete/);
  assert.throws(()=>gradeFirstSends(cases,[observations[0],observations[0]],reviews),/duplicate/);
  const report=gradeFirstSends(cases,observations,reviews);
  assert.equal(report.all.correct,1);
  assert.equal(report.followup.firstP95,16000);
  assert.equal(report.initial.completeP95,300);
  assert.equal(report.passed,false);
});

test('an unchanged average cannot hide stale excluded values or the wrong order',()=>{
  const ref:Target={mode:'fast',required:['8[.]00'],attemptsCs:[600,700,800,900,1300]};
  const output='6.00 去掉 7.00 计入 8.00 计入 9.00 计入 13.00 去掉 平均 8.00';
  const inspect=(text:string)=>checkObservation(ref,{...sample,text});
  assert.equal(inspect(output).correct,true);
  assert.ok(inspect(output.replace('13.00','12.00')).issues.includes('sample-order'));
  assert.ok(inspect(output.replace('7.00 计入','7.00 去掉')).issues.includes('sample-selection'));
  assert.equal(inspect('8.00').correct,false);
});

test('generic failures cannot pass an open response check or an optimistic review',()=>{
  const open={q:'练法',step:0,mode:'fast' as const,required:['.+'],manual:true};
  for(const text of ['现有证据未能支持可靠结论，暂时无法确认。','The available evidence does not support a reliable conclusion yet.']){
    const result=gradeFirstSends([open],[{...sample,n:1,q:open.q,text}],new Map([[1,true]]));
    assert.deepEqual(result.rows[0].issues,['no-conclusion']);
    assert.equal(result.all.correct,0);
  }
  assert.ok(checkObservation(open,{...sample,text:'暂时无法确认原因，需要逐帧记录才能区分。'}).correct);
});

test('a failed turn invalidates its conversation even if the turn score passes',()=>{
  const cases=Array.from({length:20},(_,i)=>({...target,q:'sample'+i,step:i%4}));
  const observed=cases.map(({q},i)=>({...sample,n:i+1,q,text:i===2?'wrong':sample.text}));
  const result=gradeFirstSends(cases,observed,new Map());
  assert.equal(result.all.correct,19);
  assert.deepEqual(result.conversations,{total:5,correct:4,failed:[1]});
  assert.equal(result.passed,false);
  cases[4].step=2;
  assert.throws(()=>gradeFirstSends(cases,observed,new Map()),/broken conversation/);
});

import {compareCohorts} from './assistant-acceptance.mts';
test('paired runs check identity and keep regressions even with a net gain',()=>{
  const cases=['first','second','third'].map((q,step)=>({...target,q,step}));
  const before=cases.map(({q},i)=>({...sample,n:i+1,q,id:'old'+i,text:i?'invalid':sample.text}));
  const after=cases.map(({q},i)=>({...sample,n:i+1,q,id:'new'+i,text:i?sample.text:'invalid'}));
  const compare=(rows:typeof after)=>compareCohorts(cases,before,rows,new Map(),new Map());
  assert.throws(()=>compare(before),/reused/);
  assert.throws(()=>compare([...after].reverse()),/misaligned/);
  assert.deepEqual(compare(after).changes.regressed,[1]);
  assert.deepEqual(compare(after).changes.recovered,[2,3]);
});
test('a podium must preserve row identity, ranking and the person destination',()=>{
  const links=['/zh/wca/persons/A','/zh/wca/persons/B'];
  const ref:Target={mode:'fast',required:['三阶'],places:[['甲','5.10','6.12',links[0]],['乙','5.12','6.25',links[1]]]};
  const text='title\n三阶\t1\t甲\t5.10\t6.12\n三阶\t2\t乙\t5.12\t6.25';
  const check=(s:string,l=links)=>checkObservation(ref,{...sample,text:s,links:l}).correct;
  assert.ok(check(text));
  assert.ok(!check(text,[...links].reverse()));
  assert.ok(!check(text.replace('5.10','5.12')));
});

import {qualifyBatch} from './assistant-acceptance.mts';
test('one delayed completion, a split chat or recycled thread blocks qualification',()=>{
  const questions=Array.from({length:8},(_,i)=>({...target,q:String(i),step:i%4}));
  const replies=questions.map(({q},i)=>({...sample,q,n:i+1,id:q,conversation:String(i>>2)}));
  const grade=()=>qualifyBatch(questions,replies,new Map());
  assert.equal(grade().passed,true);
  replies[3].completeMs=5001;
  assert.equal(grade().clean,1);
  assert.equal(grade().passed,false);
  replies[3].completeMs=5000;
  replies[3].conversation='new';
  assert.equal(grade().passed,false);
  replies[3].conversation='1';
  assert.throws(grade,/reused/);
});

import {qualifyRecovery} from './assistant-acceptance.mts';
test('a slow batch or a missing reasoning trace cannot hide in the aggregate',()=>{
  const make=(k:string)=>{
    const modes=['fast','auto','deep'] as const;
    const cases=Array.from({length:100},(_,i)=>({...target,q:k+i,mode:modes[Math.floor(i/4)%3],step:i%4}));
    const observations=cases.map(({q,mode},i)=>({...sample,n:i+1,mode,q,id:q,conversation:k+Math.floor(i/4)}));
    const calls=observations.filter(o=>o.mode==='deep').map(({n})=>({n,model:'deepseek-flash',status:200,thinking:{type:'enabled'},reasoning:23}));
    return {cases,observations,calls,reviews:new Map<number,boolean>()};
  };
  const a=make('a'),b=make('b'),c=make('c');
  assert.equal(qualifyRecovery([a,b,c]).passed,true);
  assert.throws(()=>qualifyRecovery([a,b,b]),/overlap/);
  c.observations[5].completeMs=5001;
  assert.equal(qualifyRecovery([a,b,c]).passed,false);
  c.observations[5].completeMs=500;
  a.calls[0].reasoning=0;
  assert.deepEqual(qualifyRecovery([a,b,c]).batches[0].unverified,[9]);
});

test('95 percent is inclusive and failures cannot hide behind another mode or single turns',()=>{
  const cases=Array.from({length:100},(_,i)=>({...target,q:String(i),step:0}));
  const observed=cases.map(({q},i)=>({...sample,n:i+1,q,text:i<5?'wrong':sample.text}));
  const grade=()=>gradeFirstSends(cases,observed,new Map());
  assert.ok(grade().passed);
  observed[5].text='wrong';
  assert.ok(!grade().passed);
  observed[5].text=sample.text;
  cases[0].mode=observed[0].mode='deep';
  assert.ok(!grade().passed);
  cases[0].mode=observed[0].mode='fast';
  cases[1].step=1;
  assert.deepEqual(grade().dialogues,{total:1,correct:0});
  assert.ok(!grade().passed);
});

import {qualifyRelease} from './assistant-acceptance.mts';
test('full release requires independent sends, intact dialogues, domains, completion and verified reasoning',()=>{
  const modes=['fast','auto','deep'] as const;
  const trials=[0,1,2].map(b=>{
    const cases=Array.from({length:1000},(_,i)=>({
      ...target,q:b+'-'+i,domain:'test',step:i<400?0:i%4,
      mode:modes[(b+(i<400?i:Math.floor(i/4)))%3]
    }));
    const observations=cases.map(({q,mode,step},i)=>({...sample,mode,q,n:i+1,complete:true,id:q,conversation:b+'c'+(i-step)}));
    const calls=observations.filter(o=>o.mode==='deep').map(({n})=>({n,status:200,model:'test',thinking:{type:'enabled'},reasoning:1}));
    return {cases,observations,calls,reviews:new Map<number,boolean>()};
  });
  assert.equal(qualifyRelease(trials,['test']).passed,true);
  assert.equal(qualifyRelease(trials,['test','absent']).passed,false);
  assert.throws(()=>qualifyRelease(trials,['test'],['0-0。']),/repeated/);
  const batch=trials[1];
  batch.observations[0].complete=false;
  assert.equal(qualifyRelease(trials,['test']).passed,false);
  batch.observations[0].complete=true;
  batch.calls.pop();
  assert.equal(qualifyRelease(trials,['test']).passed,false);
  batch.observations[401].conversation='split';
  assert.throws(()=>qualifyRelease(trials,['test']),/broken/);
});

test('empty results, failed reads and permission denials require different evidence',()=>{
  const success:Target={read:{path:'/scores',params:{id:'1'}},mode:'fast',required:['无']};
  const denial:Target={...success,read:{...success.read!,status:403}};
  const failed={...sample,text:'我无法读取这些数据'};
  assert.ok(!checkObservation(success,failed).correct);
  const refused={...sample,text:'无权读取',reads:[{url:'/scores?id=1',status:403}]};
  assert.ok(checkObservation(denial,refused).correct);
  assert.ok(!checkObservation(success,refused).correct);
  assert.ok(!checkObservation(denial,{...refused,text:'无记录'}).correct);
  assert.ok(!checkObservation(denial,{...refused,reads:[...refused.reads,...sample.reads]}).correct);
  assert.ok(!checkObservation(denial,{...refused,reads:[{url:'/scores?id=2',status:403}]}).correct);
});

test('preflight fails before the batch for invalid Unicode patterns in either list',()=>{
  for(const field of ['required','forbidden']){
    assert.throws(()=>validateTargets([target,{...target,[field]:[String.raw`a\-b`]}]),/question 2/);
  }
  validateTargets([target]);
});

test('requires a measured value with the requested unit, independently of the subject',()=>{
  const q:Target={mode:'fast',required:[],quantity:{value:5,unit:'分钟'}};
  for(const text of ['周五少10分钟','周五少15分钟','周五少5秒','周五少0.5分钟','周五少了-5分钟','无法确定。只知道一次为5分钟。'])
    assert.equal(checkObservation(q,{...sample,text}).correct,false,text);
  assert.ok(checkObservation(q,{...sample,text:'周五少 5.00 分钟。'}).correct);
});

test('preflight detects a shifted key even when both expressions compile',()=>{
  const mean={...target,required:['8'],referenceText:'8 秒',quantity:{value:8,unit:'秒' as const}};
  const next={...target,required:['15'],referenceText:'15 分钟'};
  validateTargets([mean,next]);
  assert.throws(()=>validateTargets([{...mean,required:next.required},next]),/reference for question 1/);
  assert.throws(()=>validateTargets([{...mean,referenceText:'8 分钟'}]),/reference for question 1/);
  assert.throws(()=>validateTargets([{...next,forbidden:['15']}]),/reference for question 1/);
});

test('quantity grading accepts thousands grouping but keeps malformed lists and literal constraints separate',()=>{
 const seconds:Target={mode:'fast',required:[],quantity:{value:12345,unit:'秒'}};
 const testText=(text:string,t=seconds)=>checkObservation(t,{...sample,text}).issues;
 assert.deepEqual(testText('12,345 秒'),[]);
 assert.ok(testText('12,34,5 秒').includes('quantity'));
 assert.ok(testText('12,345 秒',{...seconds,exact:'12345 秒'}).includes('format'));
});

test('an echoed request without an answer fails even a permissive open rubric',()=>{
  for(const text of ['暂时无法核实以下请求：如何练习','I could not verify the following requests: drill']){
    assert.ok(checkObservation({mode:'fast',required:['.']},{...sample,text}).issues.includes('unanswered-request'));
  }
});

import {integerAnswerPattern} from './assistant-acceptance.mts';
test('an integer answer accepts only intact groups, keeping exact and list checks separate',()=>{
  const rule=new RegExp(integerAnswerPattern(91125),'u');
  for(const text of ['91,125 块','(45^3=91,125)','91125.00'])assert.ok(rule.test(text));
  for(const text of ['9,1125','-91,125','91,125.01','2,091,125','91,125,000','91, 125','191125'])assert.ok(!rule.test(text));
  assert.ok(!new RegExp(integerAnswerPattern(125)).test('91,125'));
  assert.throws(()=>integerAnswerPattern(1.5));
});

import {profileMix,qualifyProfiles,regressions} from './assistant-profile-acceptance.mts';
test('profile acceptance checks the exact mix, thread continuity and per-question model evidence',()=>{
  let n=0;
  const trials=[0,1,2].map(index=>{
    const cases=Object.entries(profileMix).flatMap(([domain,sizes])=>Array.from({length:sizes[index]},(_,i)=>{
      const step=domain==='多轮'?i%4:0;
      return {domain,step,q:'question '+ ++n,required:['valid'],mode:(['auto','fast','deep'] as const)[index]};
    }));
    const observations=cases.map(({q,mode,step},i)=>({n:i+1,id:q,conversation:cases[i-step].q,q,mode,text:'valid',
      firstMs:100,completeMs:300,complete:true,reads:[],links:[],panel:false}));
    const calls=observations.filter(o=>o.mode==='deep').map(({n,id})=>({n,id,status:200,model:'test',thinking:{type:'enabled'},usage:22,reasoning:10}));
    return {cases,observations,calls,reviews:new Map<number,boolean>()};
  });
  assert.equal(qualifyProfiles(trials,[]).passed,true);
  assert.throws(()=>qualifyProfiles(trials,['question 1']),/duplicate/);
  trials[2].calls.pop();
  assert.equal(qualifyProfiles(trials,[]).passed,false);
  trials[2].calls[0].id='unrelated';
  assert.throws(()=>qualifyProfiles(trials,[]),/attributed/);
  const prior={correct:999,total:1000,maxMs:3900,completeP95:1500};
  assert.deepEqual(regressions({...prior,correct:998,maxMs:4000},prior),{accuracy:true,max:true,p95:false});
});
