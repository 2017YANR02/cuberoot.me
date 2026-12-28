import { expect, it, vi } from 'vitest';
import type { AlgFile } from '@cuberoot/shared/alg';
import { advancedPair } from '@/lib/replay-advanced-pairs';
import { buildSolveReview } from '@/lib/replay-breakdown';
import { caseReading, executionReading } from '@/lib/replay-review-reading';
import { recordedPairCase } from '@/lib/replay-f2l-training';

const a = "L' R U2 L R'";
const b = "L' R U2 R' L";
const c = "F U' F2 U F";
const fp = '2:DFR/5:FR';
const file = {puzzle:'3x3',set:'adv-f2l',cases:[
  {id:22,name:'AF2L 22',setup:"R' U' R2 U R'",algs:[[{alg:"R U' R2 U R"},{alg:"S R2 S'"}]]},
  {id:24,name:'AF2L 24',setup:b,algs:[[{alg:b}]]},
]} as AlgFile;
vi.mock('@/lib/alg-library-cache',()=>({loadLibrarySource:async()=>file}));

function review(alg:string, sources:{name:string;lines:string[];diagram?:string}[]){
  const tokens=alg.split(' ');
  const moves=tokens.map((m,i)=>({m,ts:i*100}));
  const scramble=[...tokens].reverse().map(m=>m.endsWith('2')?m:m.endsWith("'")?m[0]:m+"'").join(' ');
  const timeMs=moves.at(-1)!.ts;
  return buildSolveReview({method:'CFOP',reviewRotation:'',penalty:'ok',timeMs,stm:null,tps:null,
    evidence:{wholeSolve:true},stages:[{label:'F1',slot:'FR',stepMs:timeMs,cumulativeMs:timeMs,
      range:{first:1,last:moves.length,startMs:0},recognitionMs:null,executionMs:null,turns:moves.length}]},
    {origin:{scope:'fixture',solve:{moves,scramble,event:'333',timeMs,ts:1,id:'pair',penalty:'ok'}}},
    new Map([['F1',{sources,candidates:sources.map(s=>s.name),lines:sources.flatMap(s=>s.lines)}]]))!.rows[0];
}

it('uses full trace evidence for a unique execution, never list order',async()=>{
  const hits=advancedPair(file,fp)!;
  const row=review(c,[...hits.sources].reverse());
  expect(row).toMatchObject({pairClass:'execution',executionCase:'AF2L 22',caseName:'AF2L 22',match:'exact'});
  expect(caseReading(row,zh=>zh)).toBe('AF2L 22');
  expect(await recordedPairCase(fp,row.executionCase)).toMatchObject({id:22});
});

it('identifies ordered outer turns but gives no training credit when opposite turns commute',async()=>{
  const row=review(a,advancedPair(file,fp)!.sources);
  expect(row).toMatchObject({pairClass:'position',orderedCase:'AF2L 22'});
  expect(row.caseName).toBeUndefined();
  expect(row.executionCase).toBeUndefined();
  expect(executionReading(row,zh=>zh)).toContain('AF2L 24');
  expect(await recordedPairCase(fp,row.executionCase)).toBeUndefined();
});

it('only merges verified equal diagrams, even when an undo disrupts the trace',()=>{
  const aliases=['A','B'].map(name=>({name,lines:[a],diagram:'FR:same'}));
  const row=review("U U' "+a,aliases);
  expect(row).toMatchObject({pairClass:'diagram',match:'other'});
  expect(row.caseName).toBeUndefined();
  expect(caseReading(row,zh=>zh)).toContain('棱块错槽');
  expect(executionReading(row,(_,en)=>en)).toContain('one case diagram');
  expect(review(a,[aliases[0],{...aliases[1],diagram:undefined}]).pairClass).toBe('position');
});

it('removes sources that cannot preserve the cross on the replayed state',()=>{
  const row=review(a,[{name:'Wrong',lines:['D']},{name:'Valid',lines:[a]}]);
  expect(row.caseName).toBe('Valid');
  expect(row.candidates).toBeUndefined();
});

it('uses labelled holding angles only and rejects invalid targets',()=>{
  const entry={...file.cases[0],algs:[[],[{alg:"L U' L2 U L"}]],oriNames:['Front Right','Back Left']};
  const lookup=(item:typeof entry)=>advancedPair({...file,cases:[item]},fp);
  expect(lookup(entry)?.lines).toContain(c);
  expect(lookup({...entry,oriNames:['Front Right','Unknown']})).toBeUndefined();
  expect(lookup({...entry,algs:[[],[{alg:'D'}]]})).toBeUndefined();
});
