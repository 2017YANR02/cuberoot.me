import { describe, expect, it } from 'vitest';
import { applyScramble, facesEqual } from '@cuberoot/shared/timer/reconstruct/state';
import { countHtm } from '@cuberoot/shared/timer/reconstruct/htm';
import type { Solve } from '@cuberoot/shared/timer/types';
import { buildCfopColumns } from '@cuberoot/timer-ui/reconstruct/report-columns';
import { buildCfopDiagnosis } from '@cuberoot/timer-ui/reconstruct/cfop-diagnosis';
import { prepareReconstruction } from '@cuberoot/shared/timer/reconstruct/recon-text';
import type { ReconstructAssistantSummary as Summary } from '@cuberoot/timer-ui/reconstruct-report';
import { assistantSelectedReplay, defaultReplayAnswer } from '@cuberoot/shared/site-assistant-replay';
import { formatReplayAssistantDraft } from '@/lib/assistant-replay-draft';
import { buildSolveReview, reviewClock, type ReviewStage } from '@/lib/replay-breakdown';
import { routeAssessment, goalResults, type GuidedSample } from '@/lib/replay-guided-practice';
import { verifiedRetrace } from '@/lib/replay-retrace';
import sample from './fixtures/recon-workbook/EGlQhAz5HH0.json';

const attempts=(alg:string)=>alg.split(' ').map((m,i)=>({m,ts:i*85}));
const solve:Solve={...sample.recording,event:'333',penalty:'ok',id:'fixture',ts:50000};
const {stageSegs,stepMx,slots}=prepareReconstruction(solve,'cfop','en');
const cols=buildCfopColumns(stageSegs!,stepMx,slots,null,null,null);
const diag=buildCfopDiagnosis(cols,solve.moves!,solve.timeMs,stageSegs!.solvedEndIdx??null,stageSegs!);
const stages:ReviewStage[]=diag.stages.map(s=>{
  const {column:c}=s;
  const stage={...c,slot:c.key.startsWith('slot-')?c.key.slice(5):undefined,
    range:{first:s.firstMoveIndex+1,last:s.endMoveIndex+1,startMs:s.startMs}};
  return {...stage,retrace:verifiedRetrace(sample.recording,stage)};
});
const summary:Summary={method:'CFOP',penalty:'ok',timeMs:solve.timeMs,stm:null,tps:null,
  evidence:{wholeSolve:true,freePairs:diag.freePairs,excluded:diag.limited.map(l=>l.label)},stages};
const context={origin:{solve,scope:'fixture'}};

describe('CFOP review measurements',()=>{
  it('attributes the incoming gap to the next pair exactly once and keeps ordinary turning time',()=>{
    const ms=[0,60,120,180,240,300,360,420,780,840,900,1300];
    const moves=ms.map(ts=>({m:'U',ts}));
    const stage=(label:string,first:number,last:number,startMs:number,end:number)=>({
      label,range:{first,last,startMs},stepMs:end-startMs,cumulativeMs:end,turns:1,recognitionMs:null,executionMs:null});
    const both=[stage('Cross',1,8,0,420),stage('F1',9,12,420,1300)];
    const c=reviewClock(moves,both,[]);
    expect(c.threshold).toBe(250);
    expect(c.splits.get('Cross')!.pause).toBe(0);
    expect(c.splits.get('F1')).toEqual({entry:300,inside:340,pause:640,motion:240,firstGap:360,longest:400,at:12});
    expect(reviewClock(moves,both,['F1']).splits.size).toBe(0);
    const tied=moves.map((m,i)=>i===9?moves[8]:m);
    expect(reviewClock(tied,both,[]).splits.has('F1')).toBe(false);
  });

  it('preserves the move range for a single-turn cross without inventing elapsed time',()=>{
    const moves=attempts('D U');
    const result=buildCfopDiagnosis([
      {...cols[0],key:'cross',label:'Cross',endIdx:0,turns:1,cumulativeMs:0,stepMs:0},
      {...cols[1],key:'pll',label:'PLL',endIdx:1,turns:1,cumulativeMs:85,stepMs:85},
    ],moves,85,1);
    expect(result.untimedRanges.Cross).toMatchObject({firstMoveIndex:0,endMoveIndex:0});
    expect(result.limited[0].issues).toEqual(['first-turn']);
    expect(result.stages[0].firstMoveIndex).toBe(1);
  });

  it('retains the original stage counts, endpoint and range through the Agent handoff',()=>{
    const review=buildSolveReview(summary,context,new Map())!;
    expect(review.turns).toBe(countHtm(solve.moves!));
    const pair=review.rows.find(r=>r.label==='F2')!;
    expect(pair.training).toBe('retrace');
    const [original,shorter]=pair.lines;
    expect(shorter.kind).toBe('shorter');
    const end=(alg:string)=>applyScramble(3,pair.setup+' '+alg);
    expect(facesEqual(end(original.alg),end(shorter.alg))).toBe(true);
    for(const lang of ['zh','en'] as const){
      const draft=formatReplayAssistantDraft(summary,c=>c[lang],undefined,review);
      expect(assistantSelectedReplay(draft)?.stages.find(r=>r.label==='F2')?.detail?.ref).toBe(String(shorter.htm));
      const answer=defaultReplayAnswer(draft,lang)!.answer;
      expect(answer).toContain(shorter.alg);
      expect(answer).not.toContain(solve.scramble);
    }
    expect(buildSolveReview({...summary,penalty:'DNF'},context,new Map())).toBeUndefined();
    expect(buildSolveReview({...summary,method:'ZZ'},context,new Map())).toBeUndefined();
  });

  it('allows moves without timing and refuses a corrupted comparison even if the length looks right',()=>{
    const first=stages[0];
    const review=buildSolveReview({...summary,stages:stages.slice(1),evidence:{wholeSolve:true,excluded:[first.label]}},
      {...context,untimed:[{...first,stepMs:null,cumulativeMs:null,refTurns:1,playbackReference:'D'}]},new Map())!;
    expect(review.rows[0]).toMatchObject({ms:null,training:'maintain',label:'Cross'});
    expect(review.rows[0].split).toBeUndefined();
    expect(review.rows[0].lines).toHaveLength(1);
    expect(review.partial).toBe(true);
  });
});

describe('execution recognition',()=>{
  const pll="U U R U R' F' R U R' U' R' F R R U' R' U U";
  const known="(R U R' F') (R U R' U') (R' F R2 U' R') U'";
  const short="L (R U2' R' U') R U2' (L' U R') U'";
  function classify(line:string,lines:string[],label='PLL'){
    const moves=attempts(line);
    const scramble=moves.map(m=>m.m.endsWith("'")?m.m[0]:m.m.endsWith('2')?m.m:m.m+"'").reverse().join(' ');
    const timeMs=moves.at(-1)!.ts;
    return buildSolveReview({...summary,timeMs,reviewRotation:'',evidence:{wholeSolve:true},stages:[{label,
      range:{first:1,last:moves.length,startMs:0},stepMs:timeMs,cumulativeMs:timeMs,turns:countHtm(moves),executionMs:timeMs,recognitionMs:0}]},
      {origin:{scope:'one',solve:{...solve,timeMs,moves,scramble}}},new Map([[label,{name:label,lines}]]))!.rows[0];
  }
  it('recognises Jb including AUF, compares both full lines and rejects a different endpoint',()=>{
    const row=classify(pll,[known,short,"R U B","invalid"]);
    expect(row.match).toBe('exact');
    expect(row.lines.map(l=>l.htm)).toEqual([15,12]);
    expect(row.lines[1].sameEnd).toBe(true);
    expect(classify("F F' "+pll,[known]).match).toBe('other');
    expect(classify(pll,[short]).match).toBe('other');
    expect(classify(pll,["R U B"]).match).toBe('unknown');
  });
  it('identifies a commuting variant without claiming an identical move sequence',()=>{
    const result=classify("U R U R' U' R' L F R F' L'",["U (R U R' U') L (R' F R F') L'"],'OLL');
    expect(result.match).toBe('variant');
  });
});

it('requires paired attempts, checks accuracy before speed and separates changed reference routes',()=>{
  const runs=Array.from({length:10},(_,i)=>({correct:true,ms:i%2?750:1100}));
  expect(routeAssessment(runs.slice(0,8))).toBeUndefined();
  expect(routeAssessment(runs)?.choice).toBe('reference');
  runs[1].correct=false;
  expect(routeAssessment(runs)?.choice).toBe('recorded');
  runs[3].correct=runs[5].correct=false;
  expect(routeAssessment(runs)?.choice).toBe('insufficient');
  const samples=['a','b','b'].map((pair,i)=>({pair,goal:'routes',variant:'reference',ms:1000,penalty:'ok',practiceSample:{startedAt:i}})) as GuidedSample[];
  expect(goalResults(samples)[0].attempts).toBe(2);
});
