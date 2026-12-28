import { describe, expect, it } from 'vitest';
import type { AlgFile } from '@cuberoot/shared/alg';
import { applyScramble } from '@cuberoot/shared/timer/reconstruct/state';
import { f2lSlotFingerprint, isSlotSolved } from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import { isCross } from '@cuberoot/shared/timer/reconstruct/cfop-detect';
import { outer } from '@/lib/replay-outer-turns';
import { advancedPair, displacedPair } from '@/lib/replay-advanced-pairs';
import { buildSolveReview, reviewClock, type ReviewStage } from '@/lib/replay-breakdown';
import { buildCfopDiagnosis } from '@cuberoot/timer-ui/reconstruct/cfop-diagnosis';

it('reads grip changes between turns without accepting unrelated annotations',()=>{
  expect(outer("↑R' U' (R' F R F') U R")).toEqual("R' U' R' F R F' U R".split(' '));
  expect(outer("U2↑L U (L F' L' F) U' L'")).toEqual("U2 L U L F' L' F U' L'".split(' '));
  expect(outer("F mystery F'")).toBeUndefined();
});

describe('non-standard pair identification',()=>{
  const record=(id:number,setup:string,alg:string)=>({id,name:'AF2L '+id,setup,algs:[[{alg}]]});
  const file={puzzle:'3x3',set:'adv-f2l',cases:[
    record(3,"L F' L' F U' R U R'","R U' R' U F' L F L'"),
    record(10,"R' U R2' U' R' U","U' R U R2 U' R"),
    record(16,"F' R' U R F U","U' F' R' U' R F"),
    record(116,"F' R' U R F U","U' F' R' U' R F"),
    record(999,"L F' L' F U' R U R'",'D'),
  ]} as AlgFile;
  it('indexes the displaced pair, not the library front slot, in every top-layer angle',()=>{
    const setup=file.cases[0].setup;
    const fp=(s:string)=>f2lSlotFingerprint(applyScramble(3,s),'FR')!;
    expect(advancedPair(file,fp(setup))).toBeUndefined();
    for(const u of ['','U','U2',"U'"]){
      const real=setup+" y' "+u;
      const hit=advancedPair(file,fp(real))!;
      expect(hit).toMatchObject({id:3,mirrored:false,names:['AF2L 3']});
      expect(hit.lines.some(l=>['','U','U2',"U'"].some(a=>{
        const end=applyScramble(3,[real,a,l].join(' '));
        return isCross(end)&&isSlotSolved(end,'FR');
      }))).toBe(true);
    }
  });
  it('marks mirror equivalents, retains aliases, and refuses to invent an uncovered case',()=>{
    expect(advancedPair(file,'1:RDF/6:RF')).toMatchObject({mirrored:true,names:['AF2L 10']});
    const shared=advancedPair(file,'2:FRD/5:RF')!;
    expect(shared.id).toBeUndefined();
    expect(shared.names).toEqual(['AF2L 16','AF2L 116']);
    expect(displacedPair('4:RFD/4:RF')).toEqual({corner:'DFL',down:'L',edge:'FR',front:'R'});
    expect(advancedPair(file,'4:RFD/4:RF')).toBeUndefined();
    expect(displacedPair('4:DDD/4:RF')).toBeUndefined();
  });
});

it('retains the merged last-layer column and its AUF when the finish clock disagrees',()=>{
  const prefix={key:'cross',label:'Cross',stepMs:480,cumulativeMs:480,recognitionMs:0,executionMs:480,
    turns:9,endIdx:8,skipped:false,refTurns:null,refUserTurns:null};
  const moves=Array.from({length:13},(_,i)=>({m:'U',ts:i*60}));
  const diag=buildCfopDiagnosis([prefix,
    {...prefix,key:'oll',label:'OLL',stepMs:120,cumulativeMs:600,endIdx:10},
    {...prefix,key:'pll',label:'PLL',stepMs:120,cumulativeMs:720,endIdx:12}],
    moves,715,12,{},true,undefined,{disposition:'executed',caseName:'test',original:"R R' U U",setup:'U2',reference:'U2'});
  expect(diag.untimedRanges.ZBLL).toMatchObject({firstMoveIndex:9,endMoveIndex:12,column:{key:'zbll',stepMs:240}});
  expect(diag.limited[0].issues).toEqual(['after-timer']);
  expect(diag.stages.map(s=>s.column.label)).toEqual(['Cross']);
});

it('detects OLL from another holding angle and leaves the observed sequence intact',()=>{
  const tokens="B' U' B' R B R' U B".split(' ');
  const moves=tokens.map((m,i)=>({m,ts:i*60}));
  const scramble=tokens.slice().reverse().map(m=>m.endsWith("'")?m[0]:m+"'").join(' ');
  const row=buildSolveReview({method:'CFOP',reviewRotation:'',penalty:'ok',timeMs:420,stm:null,tps:null,
    evidence:{wholeSolve:true},stages:[{label:'OLL',stepMs:420,cumulativeMs:420,range:{first:1,last:8,startMs:0},
    recognitionMs:null,executionMs:null,turns:8}]},{origin:{scope:'fixture',solve:{
      moves,scramble,event:'333',timeMs:420,ts:1,id:'angle',penalty:'ok'}}},
    new Map([['OLL',{name:'OLL 46',lines:["↑R' U' (R' F R F') U R"]}]]))!.rows[0];
  expect(row.match).toBe('variant');
  expect(row.lines[0].alg).toBe(tokens.join(' '));
});

describe('recovery of timing evidence',()=>{
  const events=(times:number[])=>times.map(ts=>({m:'R',ts}));
  const regular=Array.from({length:9},(_,i)=>60*i);
  const first:ReviewStage={label:'Cross',stepMs:480,cumulativeMs:480,range:{first:1,last:9,startMs:0},
    recognitionMs:null,executionMs:null,turns:1};
  function clock(rest:number[],over=false){
    const end=rest.at(-1)!;
    return reviewClock(events([...regular,...rest]),[first,{...first,label:'PLL',range:{first:10,last:9+rest.length,startMs:480},
      stepMs:over?null:end-480,cumulativeMs:over?null:end,clockIssues:over?['after-timer','shared-timestamp']:['shared-timestamp']}],['PLL']);
  }
  it('keeps only nanosecond-scale rebase noise inside the official finish',()=>{
    const column={...first,key:'cross',endIdx:8,skipped:false,refTurns:null,refUserTurns:null};
    const diagnosis=(offset:number)=>buildCfopDiagnosis([column],events(regular),480-offset,8);
    expect(diagnosis(1e-9).limited).toEqual([]);
    expect(diagnosis(0.001).limited[0].issues).toEqual(['after-timer']);
  });
  it('groups short batches without changing normal cadence or inventing missing timestamps',()=>{
    const r=clock([840,910,910,960]);
    expect(r.median).toBe(60);
    expect(r.splits.get('PLL')).toMatchObject({grouped:true,entry:300,pause:300,motion:180});
    expect(clock([480,600,660]).splits.has('PLL')).toBe(false);
    expect(clock([530,515,610]).splits.has('PLL')).toBe(false);
  });
  it('keeps device-only spans distinct from timer measurements',()=>{
    expect(clock([840,910,960],true).splits.get('PLL')).toMatchObject({recordedMs:480,pause:300,motion:180});
    expect(clock([840,910,960]).splits.get('PLL')?.recordedMs).toBeUndefined();
  });
  it('bounds all partitions of a long batched gap instead of imputing an exact pause',()=>{
    for(const gap of [250,390,499,500,750]){
      const r=clock([480+gap,480+gap,540+gap],true);
      expect(r.splits.has('PLL')).toBe(false);
      const b=r.bounds.get('PLL')!;
      expect(b.recorded).toBe(true);
      const excess=(n:number)=>n>=250?n-60:0;
      for(let first=0;first<=gap;first++){
        const actual=excess(first)+excess(gap-first);
        if(actual<b.min||actual>b.max)throw Error('Gap partition outside estimate');
      }
    }
  });
});
