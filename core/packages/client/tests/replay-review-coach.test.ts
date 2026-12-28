import { describe, expect, it, vi } from 'vitest';
import type { AlgFile } from '@cuberoot/shared/alg';
import type { Solve } from '@cuberoot/shared/timer/types';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { outer } from '@/lib/replay-outer-turns';
import { respectPractice, selectRoute } from '@/lib/replay-route-choice';
import { executionProof } from '@/lib/replay-execution';
import type { ReviewLine, ReviewStage, SolveReview } from '@/lib/replay-breakdown';
import { readReviewSets } from '@/lib/replay-review-cases';
import { reviewWindows } from '@/lib/replay-trends';
import sample from './fixtures/recon-workbook/EGlQhAz5HH0.json';

const load=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/alg-library-cache',()=>({loadLibrarySource:load}));

describe('review route selection',()=>{
  const original:ReviewLine={kind:'original',alg:"F F' R U R' U' R U R'",htm:7,sameEnd:true};
  const safe:ReviewLine={kind:'recommended',alg:"R U R' U R U",htm:6,sameEnd:true};
  const short:ReviewLine={kind:'slot',alg:"U R U2 R' U",htm:5,sameEnd:false};
  it('prefers the continuation-safe route over a shorter local solution in either order',()=>{
    expect(selectRoute([original,safe,short])).toBe(safe);
    expect(selectRoute([original,short,safe])).toBe(safe);
    expect(selectRoute([original,short])).toBe(short);
    expect(selectRoute([original,{...short,losesPair:true}])).toBe(original);
    expect(selectRoute([original,{...safe,htm:8}])).toBe(original);
  });
  it('only demotes a slower or less accurate route after balanced trials from the same setup',()=>{
    const data={rows:[{label:'PLL',rank:2502,training:'routes',setup:'z2 U',lines:[original,safe]}]} as SolveReview;
    const pair=JSON.stringify(['U',original.alg,safe.alg]);
    const trials=(key:string)=>[{label:'PLL',transfer:[{role:'recorded',goals:[
      {goal:'routes',variant:'recorded',attempts:5,correct:5,medianMs:820,pair:key},
      {goal:'routes',variant:'reference',attempts:5,correct:4,medianMs:730,pair:key},
    ]}]}] as ReviewStage[];
    respectPractice(data,trials('different'));
    expect(data.rows[0].rank).toBe(2502);
    respectPractice(data,trials(pair));
    expect(data.rows[0]).toMatchObject({keepOriginal:true,rank:0,training:'maintain'});
  });
  it('shows a verified edit even when HTM has already collapsed its extra turns',()=>{
    const edit:ReviewLine={kind:'shorter',alg:"R U R' U' R U R'",htm:7,sameEnd:true};
    expect(selectRoute([original,short,edit])).toBe(edit);
  });
});

it('expands touching opposite turns and repeats without accepting garbage',()=>{
  expect(outer("R UD' (R'U)2")).toEqual(["R","U","D'","R'","U","R'","U"]);
  expect(outer("R U (F")).toBeUndefined();
  expect(outer("((R U)99)999999")).toBeUndefined();
  expect(outer("R xyz! U")).toBeUndefined();
});

const file=(set:string,alg:string)=>({puzzle:'3x3',set,cases:[{id:1,name:'A',algs:[[{alg}]]}]}) as AlgFile;
const testTrace=(moves:string,alg:string,view?:string)=>{
  const source=file('f2l',alg);
  if(view)source.cases[0].oriNames=[view];
  return executionProof([source],applyScramble(3,''),applyScramble(3,moves),moves.split(' '),'F2');
};
it('checks all moves including a mirrored case, corrections and the actual endpoint',()=>{
  expect(testTrace("F' U' F","R U R'")).toMatchObject({mirror:true});
  expect(testTrace("U F F' R U R'","R U R'")).toBeDefined();
  expect(testTrace("R U R'","R U R'",'unlabelled')).toBeUndefined();
  expect(testTrace("R U R' "+Array(6).fill("R U R' U'").join(' '),"R U R'")).toBeUndefined();
  expect(executionProof([file('f2l',"R U R'")],applyScramble(3,''),applyScramble(3,'U'),['R','U',"R'"],'F1')).toBeUndefined();
});

it('does not let a missing optional library discard a valid primary read or poison a retry',async()=>{
  const input=[{label:'F1',fingerprint:'2:DFR/5:FR'}] as ReviewStage[];
  load.mockImplementation(async (_:string,set:string)=>{if(set==='adv-f2l')throw Error('HTTP 403');return {};});
  const before=await readReviewSets(input);
  expect(before.sources).toEqual(expect.arrayContaining([{set:'adv-f2l',status:'403'},{set:'f2l',status:'invalid'}]));
  load.mockImplementation(async (_:string,set:string)=>({...file(set,"R U R'"),cases:[{id:1,name:'A',algs:[[{alg:"R U R'"}]],setup:"R U' R'"}]}));
  const after=await readReviewSets([...input,...input],true);
  expect(after.sources.every(s=>s.status==='ready')).toBe(true);
  expect(load).toHaveBeenCalledTimes(4);
  expect(before.sources.find(s=>s.set==='adv-f2l')?.status).toBe('403');
});

it('deduplicates scrambles, rejects future, repeated and simulated solves across windows',()=>{
  const solve:Solve={...sample.recording,event:'333',penalty:'ok',id:'s',ts:40000};
  const current={...solve,ts:90000,id:'current',scramble:'U'};
  const attempts=[solve,{...solve,id:'twice'}, {...solve,id:'newer',ts:100000,scramble:'R'},
    {...solve,id:'same',scramble:' U '},{...solve,id:'sim',scramble:'D',simulated:true}];
  const windows=reviewWindows(attempts,current,[],()=>undefined);
  expect(windows.map(w=>[w.size,w.total])).toEqual([[12,1],[30,1],[100,1]]);
  expect(windows[0].weak).toHaveLength(0);
});
