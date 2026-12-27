import type {Solve} from '@cuberoot/shared/timer/types';
import {computeStageSegments} from '@cuberoot/shared/timer/reconstruct/stage-segments';
import {computeStepMetrics,isAufToken} from '@cuberoot/shared/timer/reconstruct/step-metrics';
import {computeF2lSlots} from '@cuberoot/shared/timer/reconstruct/f2l-slots';
import {normalizeSolve} from '@cuberoot/shared/timer/reconstruct/orient';
import {walkMethod} from '@cuberoot/shared/timer/reconstruct/method-walk';
import {buildCfopColumns} from '@cuberoot/timer-ui/reconstruct/report-columns';
import {buildCfopDiagnosis} from '@cuberoot/timer-ui/reconstruct/cfop-diagnosis';
import {basicEvidence,type Evidence,type Observation} from './assistant-coach-analysis';
import type {Preferences} from './assistant-workspace';

function read(s:Solve,method:Preferences['method']):Observation[]{
  const moves=s.moves;
  if(method==='LBL'||!['333','333oh'].includes(s.event)||s.reconOk===false||!moves?.length||!s.scramble||moves.length>1000||s.penalty==='DNF'||s.penalty==='DNS'||
    moves.some(({ts},i)=>!Number.isFinite(ts)||ts<0||(i>0&&ts<moves[i-1].ts)))return [];
  if(method==='Roux'){
    if(moves.some(({ts},i)=>ts>s.timeMs||(i>0&&ts===moves[i-1].ts)))return [];
    const walk=walkMethod('roux',s.scramble,moves,s.timeMs);
    if(!walk||walk.method.id!=='roux'||walk.putDownMs===null)return [];
    return walk.stages.flatMap(item=>item.stepMs&&!item.skipped?[{
      stage:item.key as Observation['stage'],ms:item.stepMs,entry:item.recognitionMs??undefined,
      execution:item.executionMs??undefined,turns:item.turns??undefined,
    }]:[]);
  }
  const seg=computeStageSegments(s.scramble,moves,s.timeMs);
  if(!seg||seg.solvedMs==null)return [];

  const metrics=computeStepMetrics(s.scramble,moves,s.timeMs,seg);
  const slots=computeF2lSlots(s.scramble,moves,s.timeMs,seg);
  const diagnosis=buildCfopDiagnosis(buildCfopColumns(seg,metrics,slots,null,null,null),moves,s.timeMs,seg.solvedEndIdx??null,seg);
  if(diagnosis.issue)return [];
  const valid=new Set(diagnosis.stages.map(row=>row.column.key));
  const rows=basicEvidence({...s,stageSegments:seg},method).filter(row=>valid.has(row.stage)||
    (row.stage==='f2l'&&slots?.slots.every(pair=>pair.free||valid.has('slot-'+pair.slot))));
  const normalized=normalizeSolve(s.scramble,moves).moves;
  for(const row of rows){
    const metric=metrics?.steps.find(step=>step.step===row.stage);
    if(!metric||metric.skipped||metric.executionMs==null)continue;
    if(row.label&&!diagnosis.stages.find(x=>x.column.key===row.stage)?.formula)row.label=undefined;
    if(row.stage!=='cross')row.entry=metric.recognitionMs??undefined;
    row.execution=metric.executionMs;
    const end=row.stage==='pll'?seg.solvedEndIdx:row.stage==='oll'?seg.ollEndIdx:row.stage==='f2l'?seg.f2lEndIdx:seg.crossEndIdx;
    if(end==null||!normalized[end])continue;
    const first=normalized[end].ts-metric.executionMs;
    let gap=0;
    for(let i=end;i>0&&normalized[i-1].ts>=first;i--)gap=Math.max(gap,normalized[i].ts-normalized[i-1].ts);
    row.gap=gap;
    if(row.stage==='pll'){
      let i=end;
      while(i>0&&normalized[i-1].ts>=first&&isAufToken(normalized[i].m))i--;
      row.auf=normalized[end].ts-normalized[i].ts;
    }
  }
  for(const pair of slots?.slots??[]){
    if(!pair.free&&pair.stepMs&&valid.has('slot-'+pair.slot))rows.push({stage:'f2l',pair:pair.order,slot:pair.slot,ms:pair.stepMs,
      fingerprint:pair.caseFingerprint,entry:pair.recognitionMs??undefined,execution:pair.executionMs??undefined,
      turns:pair.turns??undefined});
  }
  return rows;
}

// Yield between small groups. No reconstruction code is loaded for ordinary timer histories.
export async function recordings(solves:Solve[],method:Preferences['method'],signal:AbortSignal){
  const out:Evidence=new Map();
  let chunk=performance.now();
  for(const s of solves){
    if(signal.aborted)break;
    if(!s.moves?.length)continue;
    try{out.set(s.id,read(s,method));}catch{out.set(s.id,[]);}
    if(performance.now()-chunk>12){
      await new Promise(resolve=>setTimeout(resolve,0));
      chunk=performance.now();
    }
  }
  return out;
}
