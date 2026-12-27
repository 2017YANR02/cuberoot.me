import { expect, it } from 'vitest';
import { prepareReconstruction } from '@cuberoot/shared/timer/reconstruct/recon-text';
import { buildCfopDiagnosis } from '@cuberoot/timer-ui/reconstruct/cfop-diagnosis';
import { buildCfopColumns } from '@cuberoot/timer-ui/reconstruct/report-columns';
import { recordingRotation, reviewAlg } from '@cuberoot/timer-ui/reconstruct/replay-view';
import { reviewClips } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import workbook from './fixtures/recon-workbook/4a6aW4XJ_5E.json';
import { practiceTimes, measuredTransition, measuredTurnSpan, goalResults, type GuidedSample } from '@/lib/replay-guided-practice';

it('rejects missing or ambiguous device times and keeps manual and cube medians separate', () => {
  expect(measuredTurnSpan([0])).toBeUndefined();
  expect(measuredTurnSpan([0,100,100,399])).toBeUndefined();
  expect(measuredTurnSpan([100,90])).toBeUndefined();
  const turns=measuredTurnSpan([10,110,340,410]);
  expect(turns).toEqual({executionMs:400,longestGapMs:230});
  const sample:GuidedSample={i:1,goal:'routes',variant:'recorded',scramble:'R',caseName:'example',caseKey:'f2l|example',ms:900,penalty:'ok'};
  const result=goalResults([{...sample,turnSpan:turns},{...sample,ms:700},{...sample,penalty:'DNF',ms:100,turnSpan:turns},
    {...sample,variant:'reference',ms:550}]);
  expect(result).toMatchObject([{variant:'recorded',correct:2,attempts:3,medianMs:800,deviceCount:1,deviceExecutionMs:400,longestGapMs:230},
    {variant:'reference',correct:1,attempts:1,medianMs:550,deviceCount:0,deviceExecutionMs:null,longestGapMs:null}]);
});

it('reproduces entry timings on the recorded 9.569 s solve in the practice orientation', () => {
  const solve=workbook.recording;
  const {stageSegs,stepMx,slots}=prepareReconstruction(solve,'cfop','en');
  const columns=buildCfopColumns(stageSegs!,stepMx,slots,null,null,null);
  const report=buildCfopDiagnosis(columns,solve.moves,solve.timeMs,stageSegs!.solvedEndIdx??null,stageSegs!);
  const rotation=recordingRotation(solve);
  const checked=[];
  for(const stage of report.stages) {
    const clip=reviewClips(stage,solve.scramble,solve.moves).clips?.find(c=>c.kind==='transition');
    if(!clip) continue;
    const {alg}=reviewAlg(clip.setup,clip.alg,rotation,true);
    const raw=solve.moves.slice(clip.first-1,clip.last);
    const split=measuredTransition(alg,stage.firstMoveIndex+1-clip.first,raw.map(m=>m.m),raw.map(m=>m.ts));
    expect(split?.deviceEntryMs,stage.column.label).toBeCloseTo(stage.column.recognitionMs!,6);
    checked.push(stage.column.label);
  }
  expect(checked).toEqual(['F1','F2','F3','F4']);
});

it('withholds a split for missing, changed, or unordered turns and separates manual measurements', () => {
  const line="R U R'";
  const moves=line.split(' ');
  expect(measuredTransition(line,1,moves,[0,100,100])).toBeUndefined();
  expect(measuredTransition(line,1,moves,[0,100,80])).toBeUndefined();
  expect(measuredTransition(line,1,moves.slice(1),[0,100])).toBeUndefined();
  expect(measuredTransition(line,1,['R','U','R'],[0,100,180])).toBeUndefined();
  expect(measuredTransition(line,3,moves,[0,100,180])).toBeUndefined();
  const sample:GuidedSample={i:1,goal:'transition',variant:'case',scramble:'R',caseName:'W+',caseKey:'f2l|W+',ms:900,penalty:'ok'};
  const [result]=goalResults([{...sample,entryMs:990},{...sample,deviceEntryMs:450},{...sample,penalty:'DNF',deviceEntryMs:100}]);
  expect(result).toMatchObject({entryCount:1,deviceEntryMs:450,entryMs:990,correct:2,attempts:3});
});

it('holds calibration constant and rejects a device clock reset mid-attempt',()=>{
  const sample={epoch:7,deviceTime:100,rate:1,timestamp:0,hostTime:0};
  const clocks=[sample,{...sample,deviceTime:200},{...sample,deviceTime:300,rate:1.02}];
  expect(practiceTimes(clocks)).toEqual([0,102,204]);
  expect(measuredTurnSpan(practiceTimes([...clocks,{...sample,epoch:8,deviceTime:500}]))).toBeUndefined();
});
