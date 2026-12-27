// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { applyScramble, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import type { Solve } from '@cuberoot/shared/timer/types';
import { coachLayouts } from '@cuberoot/timer-ui/reconstruct/cfop-personal-baseline';
import { wholeSolveCoaching, retraceReading } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import { defaultReplayAnswer } from '@cuberoot/shared/site-assistant-replay';
import { formatReplayAssistantDraft } from '@/lib/assistant-replay-draft';
import { gradeTrace, longestReturn, verifiedRetrace } from '@/lib/replay-retrace';
import { withCoachHistory, practiceMark, recordPractice, retracePeriod } from '@/lib/replay-coach-history';
import sample from './fixtures/recon-workbook/EGlQhAz5HH0.json';

const solve:Solve={...sample.recording,event:'333',penalty:'ok',ts:50000,id:'record'};
const {moves,scramble}=sample.recording;
const {range,group}=coachLayouts(solve).find(s=>s.label==='F2')!;
const stage={label:'F2',range:{first:range.firstMoveIndex+1,last:range.endMoveIndex+1,startMs:range.startMs},
  stepMs:range.endMs-range.startMs,executionMs:null,recognitionMs:null,cumulativeMs:range.endMs,turns:null};
const zh=({zh}:{zh:string})=>zh;
const state=(line:string[])=>toFaceletString(applyScramble(3,[scramble,...line].join(' ')));
const setup=moves.slice(0,range.firstMoveIndex).map(m=>m.m);
const turns=moves.slice(range.firstMoveIndex,range.endMoveIndex+1);
const shorten=turns.filter((_,i)=>i+stage.range.first<26 || i+stage.range.first>29);
const trace=(seq:typeof turns)=>seq.map(({m,ts},i)=>({m,ts,faces:state([...setup,...seq.slice(0,i+1).map(x=>x.m)])}));
const plan=verifiedRetrace(sample.recording,stage)!;

describe('recorded F2 retrace',()=>{
  it('matches every face at both endpoints and grades actual encoder positions',()=>{
    expect(plan).toMatchObject({first:26,last:29});
    for(const end of [stage.range.last,moves.length]){
      expect(state(moves.slice(0,end).map(x=>x.m))).toEqual(state(moves.slice(0,end).filter((_,i)=>i<25||i>28).map(x=>x.m)));
    }
    expect(gradeTrace(plan,state(setup),trace(turns))).toBe('return');
    expect(gradeTrace(plan,state(setup),trace(shorten))).toBe('clean');
    expect(gradeTrace(plan,state(setup),trace(shorten.slice(0,-1)))).toBe('wrong');
    expect(gradeTrace(plan,'',trace(shorten))).toBe('uncertain');
    expect(gradeTrace(plan,state(setup),trace(shorten).slice(1))).toBe('uncertain');
    const bad=trace(shorten);
    bad[1].ts=bad[0].ts;
    expect(gradeTrace(plan,state(setup),bad)).toBe('uncertain');
  });

  it('does not teach a changed solve, an ambiguous timestamp, or unverified input',()=>{
    expect(verifiedRetrace({...sample.recording,moves:moves.slice(0,-1)},stage)).toBeUndefined();
    expect(verifiedRetrace({...sample.recording,moves:moves.map((m,i)=>i===26?{...m,ts:moves[25].ts}:m)},stage)).toBeUndefined();
    expect(verifiedRetrace({...sample.recording,moves:moves.map((m,i)=>i===24?{...m,m:'?'}:m)},stage)).toBeUndefined();
    expect(longestReturn([{m:'R',ts:3},{m:"R'",ts:48}])).toBeUndefined();
    expect(longestReturn(['R','U',"U'","R'"].map((m,i)=>({m,ts:i*25})))).toBeUndefined();
  });

  it('starts at the pre-turn state and suppresses a second unresolved return',()=>{
    const seq=['R','U',"U'","R'",'F'];
    const moves=seq.map((m,i)=>({m,ts:i*80}));
    expect(longestReturn(moves)).toEqual({offset:0,count:4});
    const twice=[...seq,...seq.slice(0,4)].map((m,i)=>({m,ts:i*80}));
    expect(verifiedRetrace({scramble:"F'",moves:twice},{range:{first:1,last:9,startMs:0},cumulativeMs:640})).toBeUndefined();
  });

  it('keeps one concise finding consistent across the card and answer',()=>{
    const summary=withCoachHistory('local',{timeMs:solve.timeMs,penalty:'ok',method:'CFOP',stm:null,tps:null,
      stages:[stage],evidence:{wholeSolve:true}},solve,[]);
    const coach=wholeSolveCoaching(summary,zh);
    expect(coach.review?.kind).toBe('retrace');
    expect((coach.heading+coach.advice).length).toBeLessThanOrEqual(80);
    const answer=defaultReplayAnswer(formatReplayAssistantDraft(summary,zh),'zh')!;
    expect(answer.answer.split('\n')[0]).toBe(coach.priority.normalize('NFKC'));
    expect(answer.answer).not.toContain(scramble);
    expect(wholeSolveCoaching({...summary,penalty:'DNF'},zh).review).toBeUndefined();
    expect(wholeSolveCoaching({...summary,evidence:{excluded:['F2']}},zh).review).toBeUndefined();
  });

  it('compares independent solves only and keeps device and self-assessment provenance',()=>{
    const mark={source:'another scramble',at:10000,result:'clean' as const,device:false};
    expect(recordPractice('a',group,mark)).toBe(true);
    expect(practiceMark('b',group)).toBeUndefined();
    expect(recordPractice('a',group,{...mark,result:'uncertain'})).toBe(false);
    expect(practiceMark('a',group)).toEqual(mark);
    const duplicate={...solve,id:'other'};
    const report=withCoachHistory('a',{timeMs:solve.timeMs,method:'CFOP',penalty:'ok',stm:null,tps:null,stages:[stage],
      evidence:{wholeSolve:true}},solve,[duplicate,solve,{...solve,id:'bad',penalty:'DNF'}]);
    expect(report.evidence?.retraceCheck?.after).toEqual({matches:1,returns:1});
    expect(retracePeriod([solve],group)).toEqual({matches:1,returns:1});
    const before={matches:4,returns:2};
    const reading=(matches:number,returns:number)=>retraceReading({label:'F2',before,after:{matches,returns}},zh);
    expect(reading(2,0)).not.toContain('下降');
    expect(reading(4,1)).toContain('比例下降');
    expect(reading(6,3)).toContain('未下降');
  });
});
