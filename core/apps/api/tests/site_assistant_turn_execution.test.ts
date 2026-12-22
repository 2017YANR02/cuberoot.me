import {expect,it} from 'vitest';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {renderExecution,expressionInput} from '../src/utils/site_assistant_execution_plan.js';
import {draftWriter} from '../src/utils/site_assistant_capabilities.js';
import {evidenceViolations} from '../src/utils/site_assistant_continuity.js';
import {localExplanation} from '../src/utils/site_assistant_response_plan.js';

const decide=(q:string)=>decideTurn(deriveContract(q,[]),q);
it('treats formatting as presentation, never as authority to add operands',()=>{
  const d=decide('19:53 发车，途中 78 分钟，几点到？');
  expect(renderExecution(d,'{{ time（19：53， 78） }}')).toBe('21:11');
  expect(renderExecution(d,'{{ time(19:53,19) }}')).toBeUndefined();
  expect(renderExecution(d,'{{ time(19:54,78) }}')).toBeUndefined();
  const units=decide('6 分 24 秒分成六段，几秒一段？');
  expect(expressionInput(units.requests).numbers).toContain('60');
  expect(renderExecution(units,'｛｛（6＊60＋24）／6｝｝秒')).toBe('64秒');
  const cost=decide('原价76元打九折再减7元要多少？');
  expect(renderExecution(cost,'{{76*0.9-7}}元')).toBe('61.4元');
  expect(renderExecution(cost,'{{76*0.8-7}}元')).toBeUndefined();
});
it('shares one draft lease across syntax misses without suppressing a check',async()=>{
  let n=0;
  const writer=draftWriter('a',async()=>String(++n),{repaired:false});
  expect(await writer('draft',{})).toBe('1');
  expect(await writer('paraphrase',{})).toBeUndefined();
  expect(await writer('verify',{},true)).toBe('2');
});
it('limits assertions clause by clause and keeps external requests on the evidence path',()=>{
  expect(evidenceViolations('association','不能确定大小，但足以证明因果。')).not.toEqual([]);
  expect(evidenceViolations('comparison','交叉安排可以降低干扰，不能保证消除所有顺序效应。')).toEqual([]);
  expect(localExplanation(decide('查询官网最新的实验报告并解释原理'))).toBeUndefined();
});

it('shares a failed parse across speculative classifiers only inside a single turn',async()=>{
  const {scheduledIntentReader}=await import('../src/utils/site_assistant_intent_read.js');
  const {assistantBudget}=await import('../src/utils/site_assistant_latency.js');
  let calls=0;
  const make=()=>scheduledIntentReader(assistantBudget(),new AbortController().signal,true,async()=>{
    calls++;
    return undefined;
  });
  const read=make();
  await read('interpret',{text:'first'});
  await read('other planner',{text:'first'});
  expect(calls).toBe(1);
  await make()('next',{text:'next'});
  expect(calls).toBe(2);
});

it('checks intermediate values without accepting invented, forward or leaked operands',()=>{
  const d=decide('原有73个，搬来14个，再送走12个，还剩几个？');
  expect(renderExecution(d,'{{73+14;#1-12}}')).toBe('75');
  expect(renderExecution(d,'{{mod(73,14)}}')).toBe('3');
  for(const raw of ['{{73+14;87-12}}','{{73+14;#1+87}}','{{73+14;#2-12}}','{{#1-12}}',
    '{{73+14;#1-12}} #1','{{mod(73,0)}}','{{73+14;#1-12;#1+1}}'])
    expect(renderExecution(d,raw)).toBeUndefined();
});
it('keeps the selected public source and numeric passage together',async()=>{
  const {publisherPage,excerpts}=await import('../src/utils/site_assistant_public_document.js');
  const url='https://www.rfc-editor.org/rfc/rfc9110.html';
  const q='接着查那篇文档里的 417 状态';
  expect(publisherPage(q,url)).toBe(url);
  expect(excerpts('x'.repeat(5900)+' 417 Expectation Failed',q)).toContain('417 Expectation Failed');
  expect(publisherPage(q,'https://example.org/')).toBeUndefined();
  expect(publisherPage('新问题，查今天的天气',url)).toBeUndefined();
});
it('does not route a request for a source or sensitive context to plain explanation',async()=>{
  const {explanationBrief}=await import('../src/utils/site_assistant_response_plan.js');
  for(const q of ['查官网最新的资料，解释原因','为什么我的账号打不开？','请说明这张图片展示的原理'])
    expect(explanationBrief(decide(q),false)).toBeUndefined();
  expect(explanationBrief(decide('为什么冰会浮在水上？'),false)?.question).toBe('为什么冰会浮在水上？');
});
it('preserves scenario evidence independently from follow-up hypotheses',async()=>{
  const {explanationBrief}=await import('../src/utils/site_assistant_response_plan.js');
  const premise='先看过课文的人分数更高，能认定是阅读速度带来的效果吗？';
  const q='这样会彻底排除影响吗？';
  const h=[{role:'user' as const,content:premise},{role:'assistant' as const,content:'这是未经验证的结论。'}];
  const brief=explanationBrief(decideTurn(deriveContract(q,h),q),true);
  expect(brief?.conditions).toEqual([premise]);
  expect(explanationBrief(decide(q),true)).toBeUndefined();
  expect(evidenceViolations('mechanism','取平均能消除随机误差。')).not.toEqual([]);
  expect(evidenceViolations('mechanism','取平均不能消除随机误差。')).toEqual([]);
});
it('separates hypothetical variables from actual requests for current data',async()=>{
  const {interpretAssistantTask}=await import('../src/utils/site_assistant_routing.js');
  const route=(question:string)=>interpretAssistantTask({question,timeZone:'Asia/Shanghai',lang:'zh',history:[]}).route.intent;
  expect(route('假设气温同时影响两个变量，能据此说明因果吗？')).toBe('conversation');
  expect(route('如果明天下雨，帮我查询杭州天气预报。')).toBe('external');
  expect(evidenceViolations('association','因果要求存在直接作用。')).not.toEqual([]);
  expect(evidenceViolations('association','因果不要求直接作用。')).toEqual([]);
});
it('does not let a common cause rule out other mechanisms',()=>{
  expect(evidenceViolations('association','两者存在共同影响因素，所以没有任何因果关系。')).not.toEqual([]);
  expect(evidenceViolations('association','不能据此判断两者没有任何因果关系。')).toEqual([]);
});
it('limits terminal execution to failed arithmetic with all inputs supplied',async()=>{
  const {calculationFallback}=await import('../src/utils/site_assistant_response_plan.js');
  const start='纸箱每个32元，买了17个，运费11元，总共多少钱？';
  const h=[{role:'user' as const,content:start},{role:'assistant' as const,content:'错误草稿 667'}];
  const edit='改成15个。';
  const d=decideTurn(deriveContract(edit,h),edit);
  expect(calculationFallback(d,[start,edit])).toEqual({instructions:[start],current:edit});
  expect(calculationFallback(d)).toBeUndefined();
  const live='按最新汇率，38美元和19欧元共多少人民币？';
  expect(calculationFallback(decide(live),[live])).toBeUndefined();
});

it('keeps the same input history for planning, rendering and recovery',async()=>{
  const {calculationFallback}=await import('../src/utils/site_assistant_response_plan.js');
  const source='甲船32千米每小时，乙船42，同向乙落后50千米，多久追上？';
  const edit='乙提速到52，距离不变。';
  const last='乙行驶了多少千米？';
  const h=[source,edit].flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'曾经猜过999千米。'}]);
  const d=decideTurn(deriveContract(last,h),last);
  const trace=[source,edit,last];
  expect(calculationFallback(d,trace)?.instructions).toEqual(expressionInput(trace).timeline.slice(0,-1).map(t=>t.text));
  expect(renderExecution({...d,requests:trace},'{{52*50/(52-32)}}千米')).toBe('130千米');
  expect(renderExecution({...d,requests:trace},'{{42*50/(52-32)}}千米')).toBeUndefined();
  expect(calculationFallback(d,['查一下官网',...trace])).toBeUndefined();
  expect(calculationFallback(d,[source,edit])).toBeUndefined();
  expect(expressionInput([source,'途中乙提速到52。',last]).numbers).toContain('42');
});

it('recovers exact expressions without trusting new constants, rounded inputs or a claimed result',async()=>{
  const {expressionTemplate}=await import('../src/utils/site_assistant_execution_plan.js');
  const d=decide('有11.5米布，每份2.5米，求整份数量。');
  const run=(q:string)=>renderExecution(d,expressionTemplate(q)!);
  expect(run('结果：floor(11.5/2.5)')).toBe('4');
  expect(run('```math\nceil(11.5/2.5)\n```')).toBe('5');
  expect(run('{{ratio(11.5,2.5)}}')).toBe('23:5');
  expect(run('{{fraction(1/11.5,1/2.5)}}')).toBe('5/23');
  for(const raw of ['{{ceil(11.5/0)}}','{{ceil(11.5/3)}}','11.5/2.5=4.6','{{fraction(1,1-1)}}','{{floor(11.5*2.5abc)}}'])
    expect(run(raw)).toBeUndefined();
});

it.each(['fast','auto','deep'] as const)('isolates a rejected computation without reopening planning in %s',async mode=>{
  const {answerSiteQuestion}=await import('../src/utils/site_assistant.js');
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const history=['甲车32千米每小时，乙车42，同向乙落后50千米，多久追上？','乙提速到52，距离不变。'].flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'曾经猜过999千米。'}
  ]);
  const calls:{enable_thinking:boolean;messages:unknown[];tools?:unknown[]}[]=[];
  const transport:typeof fetch=async(_,init)=>{
    calls.push(JSON.parse(String(init?.body)));
    const content=calls.length===1?'{{999/2}}':'130千米';
    return Response.json({id:'fixture',object:'chat.completion',created:1,model:config.model,
      choices:[{index:0,message:{role:'assistant',content},finish_reason:'stop'}],
      usage:{prompt_tokens:50,completion_tokens:10,total_tokens:60}});
  };
  const result=await answerSiteQuestion('按新速度，追上时乙开了多远？','zh',config,AbortSignal.timeout(4000),transport,history,
    undefined,undefined,'UTC',[],mode);
  expect(result.answer).toBe('130千米');
  expect(calls).toHaveLength(2);
  expect(calls[1].tools?.length??0).toBe(0);
  expect(JSON.stringify(calls[1].messages)).toContain('乙车52');
  expect(JSON.stringify(calls[1].messages)).not.toMatch(/乙车42|999/);
  if(mode==='deep')expect(calls.every(c=>c.enable_thinking===true)).toBe(true);
});
