import {expect,it,vi} from 'vitest';
import {conditionEdit} from '../src/utils/site_assistant_condition_edit.js';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {assistantAnswerContext,parseAssistantContext,type QueryScope} from '../src/utils/site_assistant_context.js';

const annual:QueryScope={kind:'annual-attempts',year:2025,cutoff:300,boundary:'inclusive',measures:['people']};
const windowScope:QueryScope={kind:'practice-target',limit:900,width:3,metric:'windows',inclusive:false,times:[900,800,null,900,900,1000,800]};
const snapshot=(queryScope:QueryScope)=>({version:1 as const,createdAt:new Date().toISOString(),
  expiresAt:new Date(Date.now()+60000).toISOString(),observations:[],sources:[],queryScope});
it('binds independent slots by meaning rather than clause order or equal numeric results',()=>{
  for(const parts of [['门槛改到3.20秒','场次','2023年'],['窗宽改到4把','含等号','每把9秒']]){
    for(const a of parts)for(const b of parts)for(const c of parts){
      if(new Set([a,b,c]).size<3)continue;
      const training=parts[0].startsWith('窗');
      const task=interpretAssistantTask({question:[a,b,c].join('，'),lang:'zh',history:[],timeZone:'UTC',priorContext:snapshot(training?windowScope:annual)});
      if(training){
        expect(task.dialogue?.scope).toEqual({...windowScope,inclusive:true,width:4});
        expect(task.dialogue?.answer).toBe('0');
      } else expect(task.annual).toEqual({kind:'threshold',count:{period:'2023年',seconds:'3.2',boundary:'inclusive',measures:['events']}});
    }
  }
});
it('computes a full chain after each serialized state transition',async()=>{
  let context=snapshot(windowScope) as ReturnType<typeof parseAssistantContext>;
  const fetcher=vi.fn();
  for(const [q,answer,width,limit,inclusive] of [
    ['门槛改到10秒，等号照旧','0',3,1000,false],
    ['算上等号，窗宽改成2','4',2,1000,true],
    ['这次只调门槛为9秒','2',2,900,true],
    ['给我每段起止把号和各自的重叠窗口数','1-2:1,4-5:1,7-7:0',2,900,true],
  ] as const){
    const reply=await answerSiteQuestion(q,'zh',null,AbortSignal.timeout(3000),fetcher,[],undefined,undefined,'UTC',[],'auto',{},context);
    expect(reply.answer,q).toBe(answer);
    context=parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(reply))));
    expect(context?.queryScope).toMatchObject({kind:'practice-target',times:windowScope.times,width,limit,inclusive});
  }
  expect(fetcher).not.toHaveBeenCalled();
});
it('declines unsupported, conflicting and foreign constraints as a whole',()=>{
  for(const q of ['窗宽改成2，忽略DNF','去年改2022年','等号不算，含等号','不超过3秒并列出名字','上海人数','门槛为0秒','改为负数','2020年窗宽4','不低于3秒','门槛3.125秒']){
    for(const scope of [annual,windowScope])expect(conditionEdit(q,scope),q).toBeUndefined();
  }
});

it('waits for the unit of an ambiguous number and commits exactly one choice',async()=>{
  const fetcher=vi.fn();
  const ask=(question:string,context=snapshot(windowScope) as ReturnType<typeof parseAssistantContext>)=>
    answerSiteQuestion(question,'zh',null,AbortSignal.timeout(2000),fetcher,[],undefined,undefined,'UTC',[],'auto',{},context);
  const saved=(reply:Awaited<ReturnType<typeof ask>>)=>parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(reply))));
  const pending=await ask('那改成 4？');
  const context=saved(pending);
  expect(context?.queryScope).toEqual({...windowScope,pendingNumber:4});
  const options=pending.clarificationOptions!;
  expect(options).toHaveLength(2);
  for(const q of [options[0].reply,'第一项','门槛']){
    expect(saved(await ask(q,context))?.queryScope).toEqual({...windowScope,limit:400});
  }
  for(const q of [options[1].reply,'后者','我说的是窗宽']){
    expect(saved(await ask(q,context))?.queryScope).toEqual({...windowScope,width:4});
  }
  expect(saved(await ask('第三项',context))?.queryScope).toEqual(context?.queryScope);
  expect(saved(await ask('改为每把 8.25 秒',context))?.queryScope).toEqual({...windowScope,limit:825});
  const other=saved(await ask("做 `F R` 的左右镜像。",context));
  expect(other?.topics?.find(t=>t.scope.kind==='practice-target')?.scope).toEqual(windowScope);
  const resumed=saved(await ask('窗宽调至2把，等号也算',other));
  expect(resumed?.queryScope).toEqual({...windowScope,width:2,inclusive:true});
  expect(fetcher).not.toHaveBeenCalled();
});

it('uses the same segment boundaries as enumerating every eligible overlapping start',async()=>{
  const {renderTarget}=await import('../src/utils/site_assistant_practice_series.js');
  // Enumerate by start position rather than using the production length formula.
  for(const inclusive of [true,false])for(const width of [1,2,3,5,12]){
    const times=[900,899,891,null,900,900,900,901,null,880];
    const valid=times.map(v=>v!==null && (inclusive?v<=900:v<900));
    const starts=valid.map((_,i)=>i+width<=times.length && valid.slice(i,i+width).every(Boolean));
    const details:string[]=[];
    for(let i=0;i<valid.length;i++){
      if(!valid[i])continue;
      const start=i;
      while(valid[i+1])i++;
      details.push((start+1)+'-'+(i+1)+':'+starts.slice(start,i+1).filter(Boolean).length);
    }
    const scope={...windowScope,times,inclusive,width};
    expect(renderTarget({...scope,metric:'windows'}).answer).toBe(String(starts.filter(Boolean).length));
    expect(renderTarget({...scope,metric:'segment-windows'}).answer).toBe(details.join(','));
  }
});

it.each(['dashscope.aliyuncs.com','ws-test01.cn-beijing.maas.aliyuncs.com'])('passes the pending quantity and confirmed unit to deep reasoning on %s',async host=>{
  const config={key:'test',model:'qwen3.8-flash',baseUrl:'https://'+host+'/compatible-mode/v1'};
  const requests:string[]=[];
  const transport:typeof fetch=async(_,init)=>{
    const body=String(init?.body);
    requests.push(body);
    return Response.json({id:'test',object:'chat.completion',created:1,model:config.model,
      choices:[{index:0,message:{role:'assistant',content:'OK'},finish_reason:'stop'}],
      usage:{prompt_tokens:50,completion_tokens:10,total_tokens:60}});
  };
  const reply=await answerSiteQuestion('后者','zh',config,AbortSignal.timeout(3000),transport,[],undefined,
    undefined,'UTC',[],'deep',{},snapshot({...windowScope,pendingNumber:4}));
  expect(requests).toHaveLength(1);
  expect(JSON.parse(requests[0]).enable_thinking).toBe(true);
  expect(requests[0]).toContain('窗宽改为4把');
  expect(assistantAnswerContext(reply)?.queryScope).toEqual({...windowScope,width:4});
});
