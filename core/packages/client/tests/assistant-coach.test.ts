// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import type {Solve} from '@cuberoot/shared/timer/types';
import {decodeReplayParam} from '@cuberoot/shared/timer/replay-decode';
import {basicEvidence,caseLabel,recommend,type Evidence} from '@/lib/assistant-coach-analysis';
import {recordings} from '@/lib/assistant-coach-recordings';
import {coachReport,comparePractice,type PracticeBaseline} from '@/lib/assistant-coach';
import {finishPlan,history,practiceResult,restorePlan,savePlan,trainingDose} from '@/lib/assistant-coach-plan';
import {retiredAlgTrainerHref} from '@/lib/timer-training-catalog';
import {trainingSearchParams} from '@/lib/timer-training-location';
import type {TrainerSolve} from '@/lib/trainer-store';
import snapshot from './fixtures/recon-ground-truth.json';
import {cfopFormulaTarget} from '@cuberoot/timer-ui/reconstruct/cfop-diagnosis';
import {generateTimerDrillScramble,timerTrainerCases} from '@cuberoot/shared/timer/trainer-scramble';
import {replayFormulaCard,verifiedPracticeFormula} from '@/lib/replay-formula-training';
import type {AlgFile} from '@cuberoot/shared/alg';
import libraries from './fixtures/recon-workbook/libraries.json';

afterEach(()=>localStorage.clear());
const sample=(ts:number,pllCase='Ub',pllMs=1760):Solve=>({ts,id:'s'+ts,penalty:'ok',timeMs:8680,event:'333',
  scramble:'R',stageSegments:{pllCase,pllMs} as Solve['stageSegments']});
const row=(n:number)=>Array.from({length:n},(_,i)=>sample(i+1));

it('keeps sparse cases tentative and resolves Ub, Jb and numeric OLL labels by library identity',()=>{
  const solves=[...row(3),...row(3).map((_,i)=>sample(i+4,'PLL Jb',1580))];
  const {picks}=recommend(solves,12,'CFOP');
  expect(picks.map(p=>[p.label,p.count,p.mean,p.focus,p.reference])).toEqual([
    ['PLL Ub',3,1760,'total',undefined],['PLL Jb',3,1580,'total',undefined]]);
  expect(caseLabel('pll','U+')).toBe('PLL Ub');
  expect(caseLabel('oll','24')).toBe('OLL 24');
  expect(caseLabel('pll','PLL skip')).toBeUndefined();
  expect(caseLabel('pll','OLL 22')).toBeUndefined();
  expect(caseLabel('oll','99')).toBeUndefined();
  expect(caseLabel('pll','Unknown')).toBeUndefined();
  for(const [i,label] of ['Ub','Jb'].entries()){
    const data=libraries.pll as AlgFile;
    const target=cfopFormulaTarget('pll',caseLabel('pll',label))!;
    const card=replayFormulaCard(data,target,{})!;
    expect(card.caseId).toBe([4322,4315][i]);
    const href=retiredAlgTrainerHref('/alg/3x3/pll/run?cases='+card.caseId+'&mode=train&coach=token&reps=10');
    expect(trainingSearchParams(href.split('?')[1]).get('coach')).toBe('token');
    expect(trainingSearchParams(href.split('?')[1]).get('cases')).toBe(String(card.caseId));
  }
});
it('does not guess from two occurrences, failures, wrong methods, invalid marks or totals',()=>{
  expect(recommend([sample(1),sample(2),{...sample(3),penalty:'DNF'}],5,'none').picks).toEqual([]);
  for(const s of [{...sample(1),stageSegments:undefined},{...sample(2),event:'444' as const},sample(3,'Ub',-1),{...sample(4),reconOk:false}]){
    expect(basicEvidence(s,'CFOP')).toEqual([]);
  }
  expect(recommend(row(10),5,'Roux').picks).toEqual([]);
  expect(recommend(row(10),5,'LBL').picks).toEqual([]);
  expect(basicEvidence({...sample(1),stageSegments:undefined,stages:{cross:1500,oll:7100,pll:8680}},'CFOP'))
    .toEqual([{stage:'cross',ms:1500},{stage:'pll',ms:1580}]);
});
it('prioritizes loss against the same case, not the longest step, and distinguishes entry from execution',()=>{
  const rows=row(24);
  for(const focus of ['entry','execution','gap','auf','turns'] as const){
    const evidence:Evidence=new Map(rows.map(s=>[s.id,[{stage:'f2l',ms:4800},
      {stage:'pll',label:'PLL Ub',ms:s.ts>12?1700:1200,[focus]:s.ts>12?600:100}]]));
    expect(recommend(rows,12,'CFOP',evidence).picks[0]).toMatchObject({key:'PLL Ub',reference:1200,focus,median:1700});
  }
});
it('uses verified movement boundaries and excludes free pairs and shared timestamps',async()=>{
  const replay=decodeReplayParam(snapshot.fixtures.find(r=>r.id==='2464')!.replay)!;
  const s={...sample(1),stageSegments:undefined,scramble:replay.scramble,moves:replay.moves,timeMs:replay.totalMs};
  const read=async(s:Solve)=>(await recordings([s],'CFOP',new AbortController().signal)).get(s.id)!;
  const valid=await read(s);
  expect(valid.filter(d=>d.pair)).toHaveLength(3);
  expect(valid.some(d=>d.stage==='cross'&&d.execution!=null)).toBe(true);
  // Fixture 2464 ends with ZBLL-Pi46 and U'. Neither part is a separate OLL or PLL.
  expect(valid.filter(d=>d.stage==='oll'||d.stage==='pll')).toEqual([]);
  expect(await read({...s,reconOk:false})).toHaveLength(0);
  const cutoff=s.moves[2].ts;
  expect((await read({...s,timeMs:cutoff})).some(d=>d.stage==='cross')).toBe(false);
  const duplicate=await read({...s,moves:s.moves.map((m,i)=>i===20?{...m,ts:s.moves[19].ts}:m)});
  expect(duplicate.filter(d=>d.pair).length).toBeLessThan(3);
});
it('expires history, scopes plans by account, restores a Set and separates practice from retesting',()=>{
  const rows=row(12);
  const plan:PracticeBaseline={session:'one',event:'333',count:12,start:12,before:coachReport(rows,'333',9,12)!.stats,
    ids:new Set(rows.map(s=>s.id)),workout:{owner:'alice',temporary:false,id:crypto.randomUUID(),minutes:15,method:'CFOP',
      goal:9,items:recommend(rows,12,'CFOP').picks,skipped:[],done:[]}};
  expect(savePlan('alice',plan)).toBe(true);
  expect(restorePlan('bob')).toBeUndefined();
  const saved=restorePlan('alice')!;
  expect(saved.ids).toEqual(plan.ids);
  const fresh=row(30).map(s=>({...s,timeMs:8300}));
  expect(comparePractice(saved,'one','333',fresh,9)?.after.total).toBe(0);
  saved.workout!.retestAt=18;
  expect(comparePractice(saved,'one','333',fresh,9)).toMatchObject({after:{total:12},delta:-380});
  expect(comparePractice(saved,'one','333',fresh.slice(0,-1),9)?.delta).toBeNull();
  expect(comparePractice(saved,'two','333',fresh,9)).toBeUndefined();
  expect(savePlan('alice',{...saved,workout:{...saved.workout!,temporary:true}})).toBe(false);
  expect(savePlan('alice')).toBe(true);
  expect(restorePlan('alice')).toBeUndefined();
  finishPlan('alice',{id:'a',session:'one',event:'333',at:Date.now()-8*86400000,delta:-380,misses:0,tasks:[]});
  expect(history('alice',7)).toHaveLength(0);
  expect(history('alice',30)).toHaveLength(1);
  expect(history('bob',30)).toHaveLength(0);
  expect(trainingDose(5,0,15000)).toBeLessThan(trainingDose(30,0,15000));
});
it('uses ten disjoint successful timed attempts, keeping clocks, owner, case and plan isolated',()=>{
  const rows:TrainerSolve[]=Array.from({length:11},(_,i)=>({caseKey:'Ub',caseName:'Ub',i,penalty:i===10?'DNF':'ok',scramble:'U',ms:i<5?2000:1500,
    practiceSample:{id:'p'+i,startedAt:100+i,coach:'plan',owner:'alice',clock:'manual',conditions:'same'}}));
  expect(practiceResult([...rows,rows[0]],'alice','plan','Ub',10)).toMatchObject({count:11,correct:10,delta:-500});
  expect(practiceResult(rows,'alice','plan','Jb',10).count).toBe(0);
  expect(practiceResult(rows,'alice','other','Ub',10).count).toBe(0);
  expect(practiceResult(rows,'bob','plan','Ub',10).count).toBe(0);
  expect(practiceResult(rows,'alice','plan','Ub',10,{pauses:[{from:103,to:105}],retestAt:109}).count).toBe(7);
  expect(practiceResult(rows,'alice','plan','Ub',10,{pauses:[{from:102}]}).count).toBe(2);
  rows[0].practiceSample!.clock='other';
  expect(practiceResult(rows,'alice','plan','Ub',10).delta).toBeUndefined();
});

it('matches local scrambles back to the intended library case, including different starting angles',async()=>{
  for(const set of ['pll','oll'] as const){
    const library=libraries[set] as AlgFile;
    for(const {id} of timerTrainerCases(set)){
      const target=cfopFormulaTarget(set,caseLabel(set,id))!;
      const expected=replayFormulaCard(library,target,{});
      expect(expected,id).toBeDefined();
      for(const random of [0,.26,.51,.76]){
        const setup=generateTimerDrillScramble({type:set,id},()=>random)!;
        const observed=await verifiedPracticeFormula(set,setup.scramble,library);
        expect(observed&&replayFormulaCard(library,observed,{})?.caseId,id).toBe(expected?.caseId);
      }
    }
  }
},15000);

it('excludes skipped cases, unrelated methods and other puzzle recordings',async()=>{
  expect(basicEvidence(sample(1,'PLL skip'),'CFOP')).toEqual([]);
  const replay=decodeReplayParam(snapshot.fixtures.find(r=>r.id==='2464')!.replay)!;
  const s={...sample(1),scramble:replay.scramble,moves:replay.moves,timeMs:replay.totalMs};
  expect((await recordings([{...s,event:'444'}],'CFOP',new AbortController().signal)).get(s.id)).toEqual([]);
  expect((await recordings([s],'LBL',new AbortController().signal)).get(s.id)).toEqual([]);
});
