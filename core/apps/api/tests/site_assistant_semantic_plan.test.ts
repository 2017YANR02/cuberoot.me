import { describe, expect, it } from 'vitest';
import { decodePlan, semanticPolicy } from '../src/utils/site_assistant_semantic_plan.js';
import { understandTurn } from '../src/utils/site_assistant_contract.js';

describe('shared intent policy', () => {
  const route = { intent:'unknown', level:'fallback', basis:'fallback' } as const;
  it('never delegates evidence access or typed resolution to an open writer', () => {
    const local = understandTurn('解释一下光的折射');
    expect(semanticPolicy(route, local).owner).toEqual('prose');
    expect(semanticPolicy(route, understandTurn('最新官方排名')).owner).toEqual('grounded');
    expect(semanticPolicy({intent:'results',level:'L1',basis:'scope'},local).owner).toEqual('executor');
    expect(semanticPolicy(route, understandTurn('换个话题，清点数量')).reset).toBe(true);
  });
  it.each(['', '{}', '{"op":"lookup","tool":"write"}', '{"op":"edit","base":1,"answer":"x","changes":[]}',
    '{"op":"continue","base":0,"answer":"x"}', '{"op":"start","answer":"x","evidence":[]}', '{"op":"ask","options":[],"answer":"?"}'])(
      'rejects incomplete and privileged proposals %s', raw => expect(decodePlan(raw)).toBeUndefined());
  it('decodes a revision from a single completion', () => {
    const plan = {op:'edit',base:2,changes:[[1,'30','70']],answer:'70'};
    expect(decodePlan(JSON.stringify(plan))).toEqual(plan);
  });
});

import { taskJournal } from '../src/utils/site_assistant_semantic_state.js';
import { assistantAnswerContext, commitTaskJournal, rememberAssistantConversation } from '../src/utils/site_assistant_context.js';
const history = (...rows:string[]) => rows.flatMap(content => [
  {role:'user' as const,content}, {role:'assistant' as const,content:'This draft is not evidence: 999.'}
]);
const policy = semanticPolicy({ intent:'unknown',level:'fallback',basis:'fallback' },understandTurn('说明'));
const start = '箱内有30个，另有5个';
const update = '首个数变成108，另一个变成7';
const state = () => taskJournal(history(start),update,[start,update],policy)!.proposal({
  op:'edit',base:1, changes:[[1,'30','108'],[1,'5','7']], answer:'115'
})!;
describe('versioned user input', () => {
  it('applies simultaneous edits once, supports branching and restores raw operands', () => {
    const {entries,active} = state();
    expect(active).toEqual(['箱内有108个，另有7个',update]);
    const restored = taskJournal(history(start,update),'original',['original'],policy,entries)!;
    expect(restored.input.current[0].text).toBe(active[0]);
    const v3=restored.proposal({op:'restore',base:1,answer:'35'})!;
    expect(v3.requests).toEqual([start,'original']);
    const q=taskJournal(history(start,update,'original'),'sum',['sum'],policy,v3.entries)!;
    expect(q.proposal({op:'continue',base:3,answer:'35'})?.active).toEqual([start,'original','sum']);
    expect(q.proposal({op:'continue',base:2,answer:'115'})).toBeUndefined();
  });
  it('never attaches to a changed, failed or truncated parent', () => {
    const h = history(start,update);
    h[3].content='';
    for(const messages of [h,history(update),history('unrelated',update)]) {
      const task = taskJournal(messages,'next',['next'],policy,state().entries)!;
      expect(task.size).toEqual(0);
    }
  });
  it('checks conflicts, omitted values and repeated occurrences', () => {
    for (const [source, value] of [['1 and 1','2'],['1','3'],['0','2']]) {
      const t = taskJournal(history(source),'2',[source,'2'],policy)!;
      expect(t.proposal({op:'edit',base:1,changes:[[1,'1',value]],answer:value})).toBeUndefined();
    }
  });
  it('keeps provenance out of public responses and never commits refused answers', () => {
    for (const text of ['115','请求失败']) {
      const a=rememberAssistantConversation({answer:text,sources:[]},update,history(start));
      commitTaskJournal(a,state().entries);
      expect(!!assistantAnswerContext(a)?.journal).toBe(text==='115');
      expect(JSON.stringify(a)).not.toContain('digest');
    }
  });
});

import { executeSemanticPlan } from '../src/utils/site_assistant_semantic_execution.js';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';
import { vi } from 'vitest';
const config = {key:'fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
const response = (message:object) => Response.json({id:'response',created:1,model:config.model,
  choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content:JSON.stringify(message)}}],
  usage:{prompt_tokens:100,completion_tokens:20}});
describe('semantic execution',()=>{
  const task = taskJournal(history(start),update,[start,update],policy)!;
  it('computes only from the revised inputs',()=>{
    const calc = (answer:string) => executeSemanticPlan(task,JSON.stringify({
      op:'edit',base:1, changes:[[1,'30','108'],[1,'5','7']],answer
    }),()=>[]);
    expect(calc('{{108+7}}')?.answer).toBe('115');
    expect(calc('{{108+999}}')).toBeUndefined();
    expect(calc('{{30+5}}')).toBeUndefined();
  });
  it('routes missing evidence and required choices separately',()=>{
    expect(executeSemanticPlan(task,'{"op":"lookup"}',()=>[])).toBeUndefined();
    expect(executeSemanticPlan(task,JSON.stringify({op:'ask',answer:'选哪项？',options:['单位','数量']}),()=>[])?.kind).toBe('ask');
  });
  it.each(['fast','auto','deep'] as const)('binds a free-form correction in %s via one model pass',async mode=>{
    const q='箱内原来有30个物件，名字是蓝星。';
    const prev=taskJournal([],q,[q],policy)!.proposal({op:'start',answer:'蓝星'})!;
    const a=commitTaskJournal(rememberAssistantConversation({answer:'蓝星',sources:[]},q,[]),prev.entries);
    const next='不叫蓝星了，叫雾港。报一下名字。';
    const fetcher=vi.fn<typeof fetch>(async()=>response({op:'edit',base:1,changes:[[1,'蓝星','雾港']],answer:'雾港'}));
    const output=await answerSiteQuestion(next,'zh',config,AbortSignal.timeout(5000),fetcher,history(q),undefined,
      undefined,'UTC',[],mode,{},assistantAnswerContext(a));
    expect(output.answer).toBe('雾港');
    expect(fetcher).toHaveBeenCalledTimes(1);
    const wire=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(wire.messages[0].content).toContain('Interpret the current request');
    if(mode==='deep')expect(wire.thinking.type).toBe('enabled');
    expect(assistantAnswerContext(output)?.journal).toHaveLength(2);
  });
});

import { semanticBinding, verifyTaskClaims } from '../src/utils/site_assistant_semantic_execution.js';
import { resolveConditions } from '../src/utils/site_assistant_condition_frame.js';
describe('task verification',()=>{
  it('rejects a numeric substring even when the arithmetic coincides',()=>{
    const question='set to 12.5';
    const task=taskJournal(history(start),question,[start,question],policy)!;
    for(const [a,b] of [['3','12.5'],['30','12'],['30','2.5']]){
      expect(task.proposal({op:'edit',base:1,changes:[[1,a,b]],answer:'17.5'})).toBeUndefined();
    }
  });
  it('never commits rejected, revised or externally cited prose',()=>{
    const task=taskJournal([],start,[start],policy)!;
    const binding=semanticBinding(task,answer=>answer==='no'?['rejected']:[]);
    expect(binding.accept('{"op":"start","answer":"no"}')).toBe(false);
    expect(binding.accept('{"op":"start","answer":"ok","sourceIds":["external"]}')).toBe(false);
    expect(binding.committed('ok')).toBeUndefined();
    expect(binding.accept('{"op":"start","answer":"ok"}')).toBeTruthy();
    expect(binding.committed('changed')).toBeUndefined();
    expect(binding.committed('ok')).toHaveLength(1);
  });
  it('uses the same active quantity in the reader and the recovery path',()=>{
    const rows=['温度为21度','温度改为36度','现在温度是多少？'];
    const conditions=resolveConditions(rows);
    for(const fields of [conditions,undefined]){
      const verify=(s:string)=>verifyTaskClaims(rows,s,{checkClaims:true,grounded:false,conditions:fields});
      expect(verify('温度为21度。').length).toBeGreaterThan(0);
      expect(verify('温度为36度。')).toEqual([]);
    }
  });
});

import { turnInference } from '../src/utils/site_assistant_turn_inference.js';
import { decisionText } from '../src/utils/site_assistant_turn_inference.js';

describe('one model owner',()=>{
  it('coalesces the same inference while isolating evidence order, task revisions and reasoning',async()=>{
    const session=turnInference();
    const signal=AbortSignal.timeout(5000);
    const wire=vi.fn<typeof fetch>(async()=>response({op:'start',answer:'ok'}));
    const bind=()=>semanticBinding(taskJournal([],start,[start],policy)!,()=>[]);
    const settings={semantic:bind(),system:'test',isolated:true,finalOnly:true,allowTools:false,
      acceptsDecisionText:decisionText,scenarioProse:true,maxTokens:2000,effort:'low' as const,thinking:true,
      context:{constraints:{x:2,y:1},rows:[1,2]}};
    const run=(options:typeof settings)=>session.model(config,wire,signal,'').complete(options);
    const result=await Promise.all([run(settings),run({...settings,context:{rows:[1,2],constraints:{y:1,x:2}}})]);
    expect(result.map(r=>r.answer)).toEqual(['ok','ok']);
    expect(wire).toHaveBeenCalledTimes(1);
    await run({...settings,semantic:bind()});
    await run({...settings,thinking:false});
    await run({...settings,context:{...settings.context,rows:[2,1]}});
    expect(wire).toHaveBeenCalledTimes(4);
    expect(settings.semantic.committed('ok')).toHaveLength(1);
  });
  it('keeps the binding and reasoning on a necessary correction',async()=>{
    const wire=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(response({op:'continue',base:22,answer:'bad'}))
      .mockResolvedValueOnce(response({op:'start',answer:'雾港',answerKind:'general',sourceIds:[]}));
    const out=await answerSiteQuestion('它的名字叫雾港。报一下名字。','zh',config,AbortSignal.timeout(5000),wire,
      [],undefined,undefined,'UTC',[],'deep');
    expect(out.answer).toBe('雾港');
    expect(wire).toHaveBeenCalledTimes(2);
    for(const call of wire.mock.calls){
      const body=JSON.parse(String(call[1]?.body));
      expect(body.thinking.type).toBe('enabled');
      expect(body.messages.some((m:{content:string})=>m.content.includes('Interpret the current request'))).toBe(true);
      if(body.messages[0].content.startsWith('Return JSON'))expect(body.messages[0].content).toContain('"changes"');
    }
  });
});

describe('state invariants across vocabularies and edit sequences',()=>{
  it('does not execute retired operands quoted in corrections or previous instructions',()=>{
    for(const key of ['line-A','甲区','KΩ','🧭']){
      for(const n of [43,56,72]){
        const source=key+' '+n+' / other 9';
        const change=key+' '+n+' → '+(n+4);
        const t=taskJournal(history(source),change,[source,change],policy)!;
        const action={op:'edit',base:1,changes:[[1,String(n),String(n+4)]]};
        const calc=(x:number)=>executeSemanticPlan(t,JSON.stringify({...action,answer:'{{'+x+'+9}}'}),()=>[]);
        expect(calc(n)).toBeUndefined();
        const updated=calc(n+4);
        expect(updated?.answer).toBe(String(n+13));
        if(updated?.kind!=='answer')throw Error('expected a verified revision');
        const q='original, '+key+' = '+(n+8);
        const next=taskJournal(history(source,change),q,[q],{...policy,anchor:'original'},updated.frame.entries)!;
        const fork=next.proposal({op:'edit',base:1,changes:[[1,String(n),String(n+8)]],answer:'ok'});
        expect(fork?.active).toEqual([key+' '+(n+8)+' / other 9',q]);
        expect(next.proposal({op:'edit',base:2,changes:[[1,String(n+4),String(n+8)]],answer:'ok'})).toBeUndefined();
      }
    }
  });
  it('keeps options only for the matching question and enforces the public wire limit',()=>{
    const t=taskJournal([],start,[start],policy)!;
    const binding=semanticBinding(t,()=>[]);
    const ask={op:'ask',needsClarification:true,answer:'用哪个数？',clarificationChoices:['左侧','右侧']};
    expect(binding.accept(JSON.stringify(ask))).toBeTruthy();
    expect(binding.choices(ask.answer)).toEqual(ask.clarificationChoices);
    expect(binding.choices('another')).toBeUndefined();
    expect(binding.committed(ask.answer)).toBeUndefined();
    expect(binding.accept(JSON.stringify({...ask,options:['a','b']}))).toBe(false);
    expect(binding.choices(ask.answer)).toBeUndefined();
    expect(binding.accept(JSON.stringify({...ask,clarificationChoices:['a','X'.repeat(101)]}))).toBe(false);
  });
  it('preserves structured choices through the application answer boundary',async()=>{
    const wire=vi.fn<typeof fetch>(async()=>response({op:'ask',answer:'要查哪一件？',options:['查看左边那件','查看右边那件']}));
    const out=await answerSiteQuestion('我想知道它的名字。','zh',config,AbortSignal.timeout(5000),wire,
      [],undefined,undefined,'UTC',[],'deep');
    expect(out.clarificationOptions?.map(c=>c.label)).toEqual(['查看左边那件','查看右边那件']);
    expect(assistantAnswerContext(out)?.journal).toBeUndefined();
  });
});

it('holds a verified branch through delivery and discards it on replacement',()=>{
  const q='restore the original';
  const t=taskJournal(history(start,update),q,[q],policy,state().entries)!;
  const verify=vi.fn(()=>[]);
  const binding=semanticBinding(t,verify);
  expect(binding.accept(JSON.stringify({op:'restore',base:1,answer:'{{30+5}}'}))).toBeTruthy();
  expect(verify).toHaveBeenCalledWith('35',[start,q]);
  const log=binding.requests('35')!;
  log.pop();
  expect(binding.requests('35')).toEqual([start,q]);
  expect(binding.requests('115')).toBeUndefined();
  expect(binding.accept('{"op":"restore","base":24,"answer":"35"}')).toBe(false);
  expect(binding.requests('35')).toBeUndefined();
  expect(binding.committed('35')).toBeUndefined();
});
