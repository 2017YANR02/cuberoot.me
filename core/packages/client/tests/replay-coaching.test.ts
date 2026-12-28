import { expect, it } from 'vitest';
import { assistantSelectedReplay, defaultReplayAnswer, selectedReplayAnswer } from '@cuberoot/shared/site-assistant-replay';
import { wholeSolveCoaching, type StageComparison } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import type { ReconstructAssistantSummary as Summary } from '@cuberoot/timer-ui/reconstruct-report';
import { formatReplayAssistantDraft } from '@/lib/assistant-replay-draft';

const zh=({zh}:{zh:string})=>zh;
const en=({en}:{en:string})=>en;
const pair=(label:string,entry:number,execution:number):Summary['stages'][number]=>({
  label,stepMs:entry+execution,recognitionMs:entry,executionMs:execution,turns:7,cumulativeMs:null,
});
const baseline:StageComparison={label:'F3',signal:'recognitionMs',baselineMs:200,thresholdMs:150,
  baselineCount:5,recentCount:3,slowerCount:1,repeated:false};
function solve(comparisons:StageComparison[]=[]):Summary {
  return {method:'CFOP',timeMs:7821,penalty:'ok',stm:null,tps:null,stages:[
    pair('F1',427,298),{...pair('F2',303,1154),range:{first:14,last:25,startMs:1130}},
    {...pair('F3',758,393),range:{first:26,last:34,startMs:2587},
      clips:[{kind:'transition',setup:'R',alg:"R'",first:23,last:34,ms:758,beforeExecution:true}]},
    pair('F4',248,592),
  ],evidence:{wholeSolve:true,comparisons,stageMedians:{F2L:{stepMs:4010,count:19,recognitionMs:1977,executionMs:1762}}}};
}

it('keeps the recommended transition distinct from overall F2L, in both answers and the card',()=>{
  const report=solve();
  const result=wholeSolveCoaching(report,zh);
  expect(result.heading).toContain('第 2 对到第 3 对');
  expect(result.fact).toContain('0.758 秒，占本段 66%');
  expect(result.review?.clip).toMatchObject({first:23,last:34});
  expect(result.f2lReading).toContain('快 0.241 秒，执行合计慢 0.675 秒');
  for(const lang of ['zh','en'] as const) {
    const tr=lang==='zh'?zh:en;
    const answer=defaultReplayAnswer(formatReplayAssistantDraft(report,tr),lang)?.answer;
    expect(answer?.split('\n')[0]).toBe(wholeSolveCoaching(report,tr).priority.normalize('NFKC'));
    expect(answer).toContain(wholeSolveCoaching(report,tr).f2lReading!.normalize('NFKC'));
  }
});

it('ranks recurring above a larger one-off and suppresses below-threshold or excluded signals',()=>{
  const recurring={...baseline,label:'F4',signal:'executionMs' as const,baselineMs:280,repeated:true,slowerCount:3};
  const report=solve([baseline,recurring]);
  expect(wholeSolveCoaching(report,zh).review).toMatchObject({label:'F4',kind:'execution'});
  report.evidence!.excluded=['F4'];
  expect(wholeSolveCoaching(report,zh)).toMatchObject({review:{label:'F3',comparison:baseline}});
  expect(wholeSolveCoaching(report,zh).f2lReading).toBeUndefined();
  const normal=solve([{...baseline,baselineMs:650},{...baseline,label:'F1',baselineMs:400}]);
  expect(wholeSolveCoaching(normal,zh).review).toBeUndefined();
  normal.evidence!.excluded=normal.stages.map(s=>s.label);
  expect(wholeSolveCoaching(normal,zh).heading).toContain('缺少');
});

it('reviews a measured gap before offering a playable route and never ranks by duration alone',()=>{
  const report=solve();
  const stage=report.stages[1];
  report.stages=[{...stage,slot:'BR',refTurns:5,refUserTurns:7,original:'R U',playbackReference:'U',
    clips:[{kind:'pause',first:19,last:20,ms:600,setup:'R',alg:'R U',beforeExecution:false}]}];
  expect(wholeSolveCoaching(report,en).review?.kind).toBe('pause');
  report.stages[0].clips=[];
  expect(wholeSolveCoaching(report,en).review?.kind).toBe('route');
  report.stages[0].playbackReference=undefined;
  expect(wholeSolveCoaching(report,en).review).toBeUndefined();
});

it('uses the ranked signal for review questions while still answering explicit duration questions',()=>{
  const replay=assistantSelectedReplay(formatReplayAssistantDraft(solve(),zh))!;
  const ask=(request:string)=>selectedReplayAnswer({...replay,request},'zh')?.answer;
  expect(ask('这局先回看哪段？')).toContain('先回看 F3');
  expect(ask('哪段用时最长？')).toContain('F2 的阶段用时');
  expect(ask('F2L 起手和执行各差多少？')).toContain('执行合计慢 0.675 秒');
  expect(ask('为什么看 F3？')).toContain('66%');
  expect(ask('为什么看 F2？')).toBeUndefined();
  expect(ask('把这些翻译成英文')).toBeUndefined();
});
