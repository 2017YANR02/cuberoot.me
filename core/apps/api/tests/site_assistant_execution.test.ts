import { expect, it, vi } from 'vitest';
import { createTurnReader, readAssistantBatch, withAssistantSourceSlot } from '../src/utils/site_assistant_execution.js';

it('refills an idle slot, retains partial failures and returns results in input order', async () => {
  const slow = Promise.withResolvers<string>();
  const lastStarted = Promise.withResolvers<void>();
  const pending = readAssistantBatch([0, 1, 2], 2, async index => {
    if (index === 0) return slow.promise;
    if (index === 1) throw Error('source failed');
    lastStarted.resolve();
    return 'third';
  });
  await lastStarted.promise;
  slow.resolve('first');
  expect(await pending).toEqual([
    {status: 'fulfilled', value: 'first'},
    {status: 'rejected', reason: Error('source failed')},
    {status: 'fulfilled', value: 'third'},
  ]);
});

it('bounds same-origin reads across requests and skips a cancelled waiter', async () => {
  const release = Promise.withResolvers<void>();
  const signal = new AbortController().signal;
  const slots = Array.from({length: 8}, () => withAssistantSourceSlot('https://one.test', signal, () => release.promise));
  const stop = new AbortController();
  const cancelled = vi.fn(async () => 'unexpected');
  const waiting = withAssistantSourceSlot('https://one.test', stop.signal, cancelled);
  const next = vi.fn(async () => 'done');
  const resumed = withAssistantSourceSlot('https://one.test', signal, next);
  try {
    await expect(withAssistantSourceSlot('https://two.test', signal, async () => 'independent')).resolves.toBe('independent');
    expect(next).not.toHaveBeenCalled();
    stop.abort();
    await expect(waiting).rejects.toMatchObject({name: 'AbortError'});
  } finally {
    release.resolve();
    await Promise.all(slots);
  }
  expect(await resumed).toBe('done');
  expect(cancelled).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledTimes(1);
});

it.each([true,false])('keeps independent source deadlines with preview first = %s',async previewFirst=>{
  const data=Promise.withResolvers<string>();
  const preview=new AbortController();
  const turn=new AbortController();
  const load=vi.fn((_url:string,_signal:AbortSignal)=>data.promise);
  const read=createTurnReader(turn.signal,load);
  const a=read('catalog',previewFirst?preview.signal:turn.signal);
  const b=read('catalog',previewFirst?turn.signal:preview.signal);
  await Promise.resolve();
  preview.abort(new Error('preview timed out'));
  await expect(previewFirst?a:b).rejects.toThrow('preview timed out');
  expect(load.mock.calls[0][1].aborted).toBe(false);
  data.resolve('verified');
  await expect(previewFirst?b:a).resolves.toBe('verified');
  await expect(read('catalog')).resolves.toBe('verified');
  expect(load).toHaveBeenCalledOnce();
});

it('releases abandoned reads, ignores late results and stops all consumers on turn cancellation',async()=>{
  const turn=new AbortController(),preview=new AbortController();
  const stale=Promise.withResolvers<string>();
  const load=vi.fn((_url:string,_signal:AbortSignal)=>Promise.resolve('fresh')).mockReturnValueOnce(stale.promise);
  const read=createTurnReader(turn.signal,load);
  const old=read('page',preview.signal);
  await Promise.resolve();
  preview.abort();
  expect(load.mock.calls[0][1].aborted).toBe(true);
  await expect(old).rejects.toMatchObject({name:'AbortError'});
  expect(await read('page')).toBe('fresh');
  stale.resolve('obsolete');
  const pending=Promise.withResolvers<string>();
  load.mockReturnValueOnce(pending.promise);
  const needed=read('other');
  const optional=read('other',new AbortController().signal);
  await Promise.resolve();
  expect(await read('page')).toBe('fresh');
  turn.abort(new Error('stop turn'));
  await expect(needed).rejects.toThrow('stop turn');
  await expect(optional).rejects.toThrow('stop turn');
  expect(load.mock.calls[2][1].aborted).toBe(true);
  await expect(read('page')).rejects.toThrow('stop turn');
  pending.resolve('late');
  expect(load).toHaveBeenCalledTimes(3);
});

import {independentReadBatch} from '../src/utils/site_assistant_execution.js';
import {toolCallSchema} from '../src/utils/site_assistant_tools.js';
import {assistantToolKey} from '../src/utils/site_assistant_policy.js';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {modelResponse,wireEvidence} from './fixtures/site_assistant_model.js';

it('separates discovery, private or unverified work and resumes once the identity is resolved',()=>{
  const a=toolCallSchema.parse({tool:'glossary',query:'PLL'});
  const b=toolCallSchema.parse({tool:'person',wcaId:'2020TEST01'});
  const c=toolCallSchema.parse({tool:'rankings',event:'333'});
  const calls=[a,b,c,c], ids=new Set<string>(), done=new Set<string>();
  const batch=(start:number)=>[...independentReadBatch(calls,start,ids,done,new Set()).values()];
  expect(batch(0)).toEqual([a]);
  ids.add('2020TEST01');
  expect(batch(1)).toEqual([b,c]);
  done.add(assistantToolKey(c));
  expect(batch(0)).toEqual([a,b]);
  for(const stop of [undefined,toolCallSchema.parse({tool:'find_person',query:'Alex'}),toolCallSchema.parse({tool:'deliberate'})]){
    expect([...independentReadBatch([a,stop,b],0,ids,done,new Set()).values()]).toEqual([a]);
  }
  expect([...independentReadBatch([a,b],0,ids,done,new Set(['person'])).values()]).toEqual([a]);
});

it('overlaps independent public requests despite repeated calls and preserves planner order',async()=>{
  const release=Promise.withResolvers<void>();
  const started:number[]=[];
  const transcripts:string[][]=[];
  const config={key:'test',model:'qwen3.8-flash',baseUrl:'https://model.example/v1'};
  const fetcher:typeof fetch=async(url,init)=>{
    const match=/\/recon\/(\d+)$/.exec(String(url));
    if(match){
      const id=Number(match[1]);
      started.push(id);
      if(id===27)await release.promise;
      else release.resolve();
      return Response.json({id,visibility:'public',person:'Solver '+id,event:'333'});
    }
    if(!String(url).startsWith(config.baseUrl))return Response.json({categories:[]});
    transcripts.push(wireEvidence(JSON.parse(String(init?.body))).map((e:{id:string})=>e.id));
    if(transcripts.length===1)return modelResponse({calls:[27,27,43].map(id=>({tool:'recon',id}))});
    return modelResponse({answer:'Solver 27 and Solver 43.',sourceIds:['recon:27','recon:43']});
  };
  const done=answerSiteQuestion('Compare the solvers in reconstructions 27 and 43','en',config,AbortSignal.timeout(3000),fetcher);
  try{
    await vi.waitFor(()=>expect(started).toEqual([27,43]),{timeout:1500});
  }finally{release.resolve();}
  const result=await done;
  expect(transcripts[1].filter(id=>id.startsWith('recon:'))).toEqual(['recon:27','recon:43']);
  expect(result.sources.map(s=>s.id)).toEqual(['recon:27','recon:43']);
});
