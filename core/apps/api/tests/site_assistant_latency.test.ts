import { scheduledIntentReader } from '../src/utils/site_assistant_intent_read.js';
import { AssistantSteered, readAssistantBatch } from '../src/utils/site_assistant_execution.js';
import { describe, expect, it, vi } from 'vitest';
import { createAdminAssistantRoutes } from '../src/routes/admin_assistant.js';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';
import { correctedAo5 } from '../src/utils/site_assistant_calculation.js';
import { simpleGlossarySubject } from '../src/utils/site_assistant_glossary_aliases.js';
import { assistantBudget } from '../src/utils/site_assistant_latency.js';
import { preferOfficialRank } from '../src/utils/site_assistant_people.js';
import { performanceAnswer } from '../src/utils/site_assistant_performance.js';

describe('assistant delivery target', () => {
  it('includes queue wait and preserves cancellation without shortening the parent signal', () => {
    const parent = new AbortController();
    const late = assistantBudget(performance.now()-4800);
    expect(late.optional(parent.signal, 2000).aborted).toBe(true);
    expect(late.retryFits(100, 600)).toBe(false);
    expect(parent.signal.aborted).toBe(false);
    const fresh = assistantBudget();
    const child = fresh.optional(parent.signal, 2000);
    expect(child.aborted).toBe(false);
    expect(fresh.retryFits(500, 1000)).toBe(true);
    parent.abort();
    expect(child.aborted).toBe(true);
  });

  it.each(['fast','auto','deep'] as const)('uses a verified definition without a model in %s mode', async mode => {
    const entries = [{id:1, headEn:'AUF (Adjust U Face)', headZh:'用U调整顶层',bodyZh:'用 U、U2 或 U\' 调整顶层。', source:'seed'}];
    const fetcher = vi.fn(async () => Response.json({sections:[{entries}]}));
    const config = {key:'fixture', baseUrl:'https://model.invalid/v1', model:'qwen3.8-flash'};
    const result = await answerSiteQuestion('请问 AUF 是啥意思？','zh',config,AbortSignal.timeout(5000),
      fetcher,[],undefined,undefined,'UTC',[],mode);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/wiki/terms'), expect.anything());
    expect(result.answer).toContain(entries[0].bodyZh);
    expect(result.sources).toMatchObject([{id:'wiki:1',read:true}]);
  });

  it('leaves comparison, extra work, and references to the regular planner', () => {
    expect(simpleGlossarySubject('What is AUF?')).toBe('AUF');
    for (const q of ['解释一下 AUF 和 ADF','AUF 是什么？再给个例子','what does AUF or ADF mean?', '这又是什么意思？']) {
      expect(simpleGlossarySubject(q)).toBeUndefined();
    }
  });

  it('recalculates a correction from the attempts even when exclusions were requested as a question', () => {
    const content='五把是 8.91、9.11、10.23、9.81、11.15，求 Ao5，去掉哪两把？';
    expect(correctedAo5(content,[],'zh')).toContain('Ao5 = 9.72 秒');
    const answer = correctedAo5('把 9.11 改为 DNF，平均是多少？',[{role:'user',content}],'zh');
    expect(answer).toContain('Ao5 = 10.40 秒');
    expect(answer).toContain('去掉 8.91 和 DNF');
  });

  it('starts both lookups but does not block the first clarification on a second result', async () => {
    const ids = ['2019WANY36','2023GENG02'];
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    const lookup = vi.fn(async (id:string) => {
      if (id===ids[1]) await pending;
      return [];
    });
    try {
      const reply=await performanceAnswer('对比今年'+ids.join('和')+'的三阶平均',[],'2026-12-15',lookup,async()=>[]);
      expect(lookup.mock.calls.map(([id])=>id)).toEqual(ids);
      expect(reply?.answer).toContain(ids[0]);
    } finally { release(); }
  });

  it('prefers the official rank, overlapping only slow or failed reads with the mirror', async () => {
    vi.useFakeTimers();
    try {
      const signal = new AbortController().signal;
      const mirror = vi.fn(async () => 12);
      expect(await preferOfficialRank(async()=>1,mirror,signal)).toBe(1);
      expect(mirror).not.toHaveBeenCalled();
      let finish!: (rank:number) => void;
      const result=preferOfficialRank(()=>new Promise(resolve=>{finish=resolve;}),mirror,signal);
      await vi.advanceTimersByTimeAsync(601);
      expect(mirror).toHaveBeenCalledTimes(1);
      finish(5);
      expect(await result).toBe(5);
      expect(await preferOfficialRank(async()=>{throw Error('timeout');},mirror,signal)).toBe(12);
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });

  it('separates browser samples from server completion and validates the date range', async () => {
    const runQuery=vi.fn().mockResolvedValue([]);
    const app=createAdminAssistantRoutes({runQuery,authorize:async()=>{}});
    expect((await app.request('/admin/assistant/latency?v=2&days=999')).status).toBe(400);
    expect(runQuery).not.toHaveBeenCalled();
    const response=await app.request('/admin/assistant/latency?v=2&days=7');
    expect(await response.json()).toEqual({targetMs:5000,days:7,groups:[]});
    expect(runQuery).toHaveBeenCalledWith(expect.stringContaining('GROUP BY mode,follow_up'),[7,5000,5000]);
  });
});

describe('turn scheduling', () => {
  it('coalesces equal interpretations within a turn only and reserves time after queue wait', async () => {
    const classify = vi.fn(async () => ({event:'333'}));
    const signal = new AbortController().signal;
    const read = scheduledIntentReader(assistantBudget(), signal, true, classify);
    await Promise.all([read('what', {a:1}),read('what', {a:1})]);
    await read('what', {a:1});
    expect(classify).toHaveBeenCalledTimes(1);
    await read('what', {a:2});
    await scheduledIntentReader(assistantBudget(),signal,true,classify)('what',{a:1});
    expect(classify).toHaveBeenCalledTimes(3);
    const queued = assistantBudget(performance.now()-2000);
    expect(queued.intentMs(false)).toBeGreaterThan(0);
    expect(await scheduledIntentReader(queued,signal,true,classify)('late',{})).toBeUndefined();
    expect(classify).toHaveBeenCalledTimes(3);
  });

  it('bounds a stalled classifier, never resets its allowance, and respects steering', async () => {
    const parent = new AbortController();
    const budget = assistantBudget();
    const timeout = new AbortController();
    const classify = vi.fn(() => new Promise<never>(()=>{}));
    vi.spyOn(budget,'optional').mockReturnValue(timeout.signal);
    const read = scheduledIntentReader(budget,parent.signal,false,classify);
    const result = read('first',{});
    await Promise.resolve();
    timeout.abort();
    expect(await result).toBeUndefined();
    expect(parent.signal.aborted).toBe(false);
    const clock=vi.spyOn(performance,'now').mockReturnValue(performance.now()+1700);
    try {
      expect(budget.remaining()).toBeGreaterThan(2400);
      expect(await read('different',{})).toBeUndefined();
      expect(classify).toHaveBeenCalledTimes(1);
    } finally { clock.mockRestore(); }
    const steer=scheduledIntentReader(assistantBudget(),parent.signal,false,async()=>{throw new AssistantSteered();});
    await expect(steer('change',{})).rejects.toBeInstanceOf(AssistantSteered);
    parent.abort();
    await expect(read('first',{})).rejects.toMatchObject({name:'AbortError'});
  });

  it('keeps four independent calls in one wave and merges failures by input order', async () => {
    const complete: (()=>void)[]=[];
    const result=readAssistantBatch([1,2,3,4],4,async id=>{
      await new Promise<void>(resolve=>complete.push(resolve));
      if(id===3)throw Error('unavailable');
      return id;
    });
    expect(complete).toHaveLength(4);
    complete.reverse().forEach(finish=>finish());
    expect(await result).toMatchObject([{value:1},{value:2},{status:'rejected'},{value:4}]);
  });
});

it('keeps primary Qwen reasoning when the turn is already over target and skips optional editing', async()=>{
  const bodies: Record<string,unknown>[]=[];
  const transport: typeof fetch = async (_url,init)=>{
    bodies.push(JSON.parse(String(init?.body)));
    return Response.json({id:'test',object:'chat.completion',created:1,model:'qwen3.8-flash',
      choices:[{index:0,message:{role:'assistant',content:'Welcome to our reading club.'},finish_reason:'stop'}],
      usage:{prompt_tokens:50,completion_tokens:10,total_tokens:60}});
  };
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const answer=await answerSiteQuestion('请把最新稿译成英文','zh',config,new AbortController().signal,transport,
    [{role:'user',content:'拟一则读书会通知'},{role:'assistant',content:'欢迎参加读书会。'}],undefined,undefined,'UTC',[],'deep',
    {startedAtMs:performance.now()-5100});
  expect(answer.answer).toContain('reading club');
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toMatchObject({enable_thinking:true,thinking_budget:192,max_completion_tokens:8192});
});

import {preferPrimarySource} from '../src/utils/site_assistant_latency.js';
import {publicReadCache} from '../src/utils/site_assistant_public_queries.js';

it('rechecks a live public entry without letting a superseded read repopulate it',async()=>{
  const read=publicReadCache<string>(60_000);
  let release!:(s:string)=>void;
  const old=read(()=>new Promise<string>(r=>release=r));
  const next=vi.fn(async()=>'new');
  expect(await Promise.all([read(next,true),read(next,true),read(next)])).toEqual(['new','new','new']);
  release('obsolete');
  expect(await old).toBe('obsolete');
  expect(await read(next)).toBe('new');
  expect(next).toHaveBeenCalledTimes(1);
  await expect(read(async()=>{throw Error('offline');},true)).rejects.toThrow('offline');
  expect(await read(async()=>'recovered')).toBe('recovered');
});

it('overlaps slow official reads but never takes a fast mirror over valid evidence',async()=>{
  vi.useFakeTimers();
  try{
    const mirror=vi.fn(async()=>'mirror');
    const after=(fail:boolean)=>new Promise<string>((resolve,reject)=>setTimeout(()=>fail?reject('timeout'):resolve('official'),4000));
    for(const fail of [false,true]){
      const result=preferPrimarySource(()=>after(fail),mirror,r=>r==='timeout',500);
      await vi.advanceTimersByTimeAsync(499);
      expect(mirror).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(3501);
      expect(await result).toBe(fail?'mirror':'official');
      expect(mirror).toHaveBeenCalledTimes(1);
      mirror.mockClear();
    }
    await expect(preferPrimarySource(async()=>{throw Error('invalid');},mirror,()=>false,500)).rejects.toThrow('invalid');
    expect(mirror).not.toHaveBeenCalled();
  }finally{vi.useRealTimers();}
});

it('only spends surplus time on vector retrieval and accounts for the slowest observed generation',()=>{
  const start=performance.now();
  const budget=assistantBudget(start);
  expect(budget.knowledgeMs()).toBe(650);
  budget.observeModel(4380);
  expect(budget.knowledgeMs()).toBeLessThanOrEqual(270);
  budget.observeModel(200);
  expect(budget.knowledgeMs()).toBeLessThanOrEqual(270);
  expect(assistantBudget(start-2800).knowledgeMs()).toBe(0);
});

import {silentRetryGate} from '../src/utils/site_assistant_latency.js';
it('retains in-flight reads during provider congestion and permits one later probe',()=>{
  let now=0;
  const gate=silentRetryGate(()=>now);
  expect(gate.tryRestart()).toBe(true);
  expect(gate.tryRestart()).toBe(false);
  now=5000;
  gate.slow(4200);
  now+=29999;
  expect(gate.tryRestart()).toBe(false);
  gate.slow(20);
  now++;
  expect(gate.tryRestart()).toBe(true);
});
