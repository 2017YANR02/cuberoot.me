import {expect,it,vi} from 'vitest';
import {createAssistantQueueWorker} from '../src/utils/site_assistant_worker.js';
import type {AssistantClaim,assistantQueueStore} from '../src/utils/site_assistant_queue.js';
import type {AssistantProgress} from '@cuberoot/shared/site-assistant';
import {AssistantFailure} from '../src/utils/site_assistant_diagnostics.js';
import * as champions from '../src/utils/site_assistant_champions.js';
const claim=(uid:number):AssistantClaim=>({uid,conversationId:`conversation-${uid}`,lease:`lease-${uid}`,message:{id:`message-${uid}`,conversation_id:`conversation-${uid}`,sequence:String(uid),target_id:null,mode:'queue',state:'running',payload:{question:`question-${uid}`,lang:'en',provider:'bailian',thinking:'auto',timeZone:'UTC',history:[]},country:null,answer:null,progress:[],checkpoints:{},error:null,request_id:null,attempts:1,created_at:new Date(),updated_at:new Date()}});
const gate=()=>{let resolve!:()=>void;const promise=new Promise<void>(r=>{resolve=r;});return {promise,resolve};};
function fixture(claims:AssistantClaim[]) {
  const pending=[...claims];
  const store={claim:vi.fn(async()=>pending.shift()),controlState:vi.fn(async(c:AssistantClaim)=>({paused:false,revision:Number(c.message.sequence)})),inspect:vi.fn(async(c:AssistantClaim)=>({paused:false,revision:Number(c.message.sequence),messages:[c.message]})),history:vi.fn(async()=>[]),acknowledge:vi.fn(),update:vi.fn(),finish:vi.fn(async()=> 'completed'),abandon:vi.fn(),prune:vi.fn()} as unknown as ReturnType<typeof assistantQueueStore>;
  return {store,pending};
}
it('starts every independent conversation while other users are still waiting for models',async()=>{
  const {store,pending}=fixture(Array.from({length:12},(_,i)=>claim(i+1)));
  const release=gate(),authorize=vi.fn(async(uid:number)=>`2099TEST${String(uid).padStart(2,'0')}`);
  const answer=vi.fn(async(question:string)=>{await release.promise;return {answer:question,sources:[]};});
  const worker=createAssistantQueueWorker({store,answer,authorize,config:()=>({key:'fixture',model:'fixture',baseUrl:'https://model.invalid'}),reserve:async()=>({allowed:true,retryAfter:0})});
  try {
    await worker.kick();
    await vi.waitFor(()=>expect(answer).toHaveBeenCalledTimes(12));
    expect(store.finish).not.toHaveBeenCalled();
    pending.push(claim(13));await worker.kick();
    await vi.waitFor(()=>expect(answer).toHaveBeenCalledTimes(13));
    expect(authorize.mock.calls.map(([uid])=>uid)).toEqual(Array.from({length:13},(_,i)=>i+1));
    expect(answer.mock.calls.map(([question])=>question)).toEqual(Array.from({length:13},(_,i)=>`question-${i+1}`));
  } finally {release.resolve();await worker.idle();}
  expect(store.finish).toHaveBeenCalledTimes(13);
});
it('coalesces a burst of wakeups into at most two concurrent claim scans',async()=>{
  const {store}=fixture([]),first=gate(),second=gate();
  vi.mocked(store.claim).mockImplementationOnce(async()=>{await first.promise;return undefined;})
    .mockImplementationOnce(async()=>{await second.promise;return undefined;});
  const worker=createAssistantQueueWorker({store,answer:vi.fn(),authorize:async()=>'2099TEST01',config:()=>null,reserve:async()=>({allowed:true,retryAfter:0})});
  const wakeups=Array.from({length:25},()=>worker.kick());
  expect(store.claim).toHaveBeenCalledTimes(2);
  first.resolve();second.resolve();
  await Promise.all(wakeups);
  expect(store.claim.mock.calls.length).toBeGreaterThan(2);
});
it('does not lose an enqueue notification during an empty claim scan',async()=>{
  const {store,pending}=fixture([]),scan=gate();
  vi.mocked(store.claim).mockImplementationOnce(async()=>{await scan.promise;return undefined;});
  const answer=vi.fn(async()=>({answer:'done',sources:[]}));
  const worker=createAssistantQueueWorker({store,answer,authorize:async()=> '2099TEST01',config:()=>({key:'fixture',model:'fixture',baseUrl:'https://model.invalid'}),reserve:async()=>({allowed:true,retryAfter:0})});
  const initial=worker.kick();pending.push(claim(1));await worker.kick();scan.resolve();await initial;await worker.idle();
  expect(answer).toHaveBeenCalledTimes(1);
});
it('runs a standalone championship query without a model while preserving the normal provider guard',async()=>{
  const direct=claim(1),contextual=claim(2);
  const question='最近 WCA 官方比赛中，三阶速拧近 3 个月夺冠最多的人是谁？';
  direct.message.payload.question=contextual.message.payload.question=question;
  contextual.message.payload.history=[{role:'user',content:'只看中国的比赛'}];
  const {store}=fixture([direct,contextual]);
  const answer=vi.fn(),reserve=vi.fn(async()=>({allowed:true,retryAfter:0}));
  const result={answer:'Counted official results',sources:[]};
  const stats=vi.spyOn(champions,'runRecentChampionQuery').mockResolvedValue(result);
  const worker=createAssistantQueueWorker({store,answer,authorize:async()=>'2099TEST01',reserve,config:()=>null});
  try {
    await worker.kick();await worker.idle();
    expect(answer).not.toHaveBeenCalled();
    expect(stats).toHaveBeenCalledTimes(1);
    expect(reserve).toHaveBeenCalledTimes(1);
    expect(store.finish).toHaveBeenCalledWith(direct,1,result);
    expect(store.finish).toHaveBeenCalledWith(contextual,2,undefined,'provider_unavailable');
  } finally {stats.mockRestore();}
});
it('persists sequential snapshots when parallel steps finish out of order',async()=>{
  const job=claim(1),{store}=fixture([job]),release=gate();
  vi.mocked(store.update).mockImplementationOnce(async()=>{await release.promise;});
  const worker=createAssistantQueueWorker({store,authorize:async()=>'2099TEST01',reserve:async()=>({allowed:true,retryAfter:0}),
    config:()=>({key:'fixture',model:'fixture',baseUrl:'https://model.invalid'}),
    answer:async(_q,_lang,_config,_signal,_fetcher,_history,_id,emit)=>{
      const tool:AssistantProgress={id:1,phase:'tool',tool:'person',state:'running',elapsedMs:1};
      const model:AssistantProgress={id:2,phase:'model',activity:'write',state:'running',elapsedMs:2};
      await Promise.all([tool,model,{...tool,state:'complete' as const}].map(progress=>emit?.({type:'progress',progress})));
      return {answer:'done',sources:[]};
    }});
  try {
    await worker.kick();
    await vi.waitFor(()=>expect(store.update).toHaveBeenCalledTimes(1));
    expect(store.finish).not.toHaveBeenCalled();
  } finally {release.resolve();await worker.idle();}
  const progress=vi.mocked(store.update).mock.calls.map(([,patch])=>patch.progress);
  expect(progress).toMatchObject([[{id:1,state:'running'}],[{id:1,state:'running'},{id:2,state:'running'}],
    [{id:1,state:'complete'},{id:2,state:'running',activity:'write'}]]);
});
it('isolates a failed account check and a failed model from another conversation',async()=>{
  const {store}=fixture([claim(1),claim(2),claim(3)]),release=gate();
  const answer=vi.fn(async(question:string)=>{
    if(question==='question-2')throw new AssistantFailure('model_unavailable');
    await release.promise;return {answer:question,sources:[]};
  });
  const worker=createAssistantQueueWorker({store,answer,authorize:async uid=>{
    if(uid===1)throw new AssistantFailure('wca_link_required');
    return `2099TEST${String(uid).padStart(2,'0')}`;
  },config:()=>({key:'fixture',model:'fixture',baseUrl:'https://model.invalid'}),reserve:async()=>({allowed:true,retryAfter:0})});
  try {
    await worker.kick();
    await vi.waitFor(()=>expect(store.finish).toHaveBeenCalledTimes(2));
    expect(answer.mock.calls.map(([question])=>question)).toEqual(['question-2','question-3']);
    expect(store.finish).toHaveBeenCalledWith(expect.objectContaining({uid:1}),1,undefined,'wca_link_required');
    expect(store.finish).toHaveBeenCalledWith(expect.objectContaining({uid:2}),2,undefined,'model_unavailable');
  } finally {release.resolve();await worker.idle();}
  expect(store.finish).toHaveBeenCalledWith(expect.objectContaining({uid:3}),3,{answer:'question-3',sources:[]});
});

it('persists the verified formula card before the rest of the answer finishes',async()=>{
  const job=claim(1),{store}=fixture([job]),release=gate();
  const preview={answer:'T',sources:[],artifacts:[{kind:'algorithms' as const,version:1 as const,puzzle:'3x3' as const,set:'pll',title:'PLL',display:'both' as const,offset:0,total:1,
    cards:[{caseId:17,name:'T',puzzle:'3x3' as const,set:'pll',href:'/alg/3x3/pll#T',alg:"R U R'",sticker:{kind:'raw' as const,tag:'',attrs:{}},alternative:0,alternativeCount:1}]}]};
  const worker=createAssistantQueueWorker({store,authorize:async()=>'2099TEST01',reserve:async()=>({allowed:true,retryAfter:0}),
    config:()=>({key:'fixture',model:'fixture',baseUrl:'https://model.invalid'}),
    answer:async(_q,_lang,_config,_signal,_fetcher,_history,_id,emit)=>{
      await emit?.({type:'answer',...preview});
      await release.promise;
      return {...preview,answer:'Complete'};
    }});
  try {
    await worker.kick();
    await vi.waitFor(()=>expect(store.update).toHaveBeenCalledWith(job,{answer:preview}));
    expect(store.finish).not.toHaveBeenCalled();
  } finally {release.resolve();await worker.idle();}
  expect(store.finish).toHaveBeenCalledWith(job,1,{...preview,answer:'Complete'});
});

it.each([
  ['deepseek','US',null,false],
  ['deepseek','CN','HK',false],
  ['deepseek','US','HK',true],
  ['openai','US',null,false],
  ['openai','US','CN',false],
  ['openai','US','HK',true],
  ['bailian','US','CN',true],
] as const)('checks every merged message before executing %s from %s with steering from %s',async(provider,origin,steering,allowed)=>{
  const job=claim(42),update=claim(43);
  job.message.payload.provider=provider;
  job.message.country=origin;
  update.message.country=steering;
  const {store}=fixture([job]);
  vi.mocked(store.controlState).mockResolvedValue({paused:false,revision:43});
  vi.mocked(store.inspect).mockResolvedValue({paused:false,revision:43,messages:[job.message,update.message]});
  const answer=vi.fn().mockResolvedValue({answer:'done',sources:[]});
  const reserve=vi.fn(async()=>({allowed:true,retryAfter:0}));
  const worker=createAssistantQueueWorker({store,answer,reserve,authorize:async()=>'2099TEST01',
    config:()=>({key:'fixture',model:'fixture',baseUrl:'https://fixture.invalid'})});
  await worker.kick();await worker.idle();
  if(allowed) {
    expect(answer.mock.calls[0][2].visitorCountry).toBe(steering==='HK'?'US':undefined);
  } else {
    expect(store.finish).toHaveBeenCalledWith(job,43,undefined,'provider_region_unavailable');
    expect(answer).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
  }
});

it('rechecks a temporarily unavailable claim once without waiting for a second enqueue',async()=>{
  vi.useFakeTimers();
  try{
    const {store,pending}=fixture([]);
    const answer=vi.fn(async()=>({answer:'done',sources:[]}));
    const worker=createAssistantQueueWorker({store,answer,authorize:async()=>'2099TEST01',
      config:()=>({key:'fixture',model:'fixture',baseUrl:'https://model.invalid'}),reserve:async()=>({allowed:true,retryAfter:0})});
    await worker.kick();
    pending.push(claim(1));
    await vi.advanceTimersByTimeAsync(150);
    await worker.idle();
    expect(answer).toHaveBeenCalledTimes(1);
    const scans=store.claim.mock.calls.length;
    await vi.advanceTimersByTimeAsync(3000);
    expect(store.claim).toHaveBeenCalledTimes(scans);
  }finally{vi.useRealTimers();}
});

it('coalesces empty wakeups and cancels a pending recovery scan on shutdown',async()=>{
  vi.useFakeTimers();
  try{
    const {store}=fixture([]);
    const worker=createAssistantQueueWorker({store,answer:vi.fn(),authorize:async()=>'2099TEST01',
      config:()=>null,reserve:async()=>({allowed:true,retryAfter:0})});
    for(let i=0;i<5;i++)await worker.kick();
    await vi.advanceTimersByTimeAsync(150);
    expect(store.claim).toHaveBeenCalledTimes(6);
    const stop=worker.start();
    await worker.kick();
    await stop();
    const scans=store.claim.mock.calls.length;
    await vi.advanceTimersByTimeAsync(3000);
    expect(store.claim).toHaveBeenCalledTimes(scans);
  }finally{vi.useRealTimers();}
});
