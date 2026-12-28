import { describe, expect, it, vi } from 'vitest';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';
import { interpretAssistantTask, requestedAssistantEvidence } from '../src/utils/site_assistant_routing.js';
import { startAssistantMonitor } from '../src/utils/site_assistant_monitor.js';
import examples from './fixtures/assistant-intent-levels.json';

const defaults = {
  lang:'zh' as const, history:[], timeZone:'Asia/Shanghai', now:new Date('2026-12-31T17:00:00Z'),
};

describe('shared turn interpretation',()=>{
  // This is regression coverage of routing only. Never count it as new answers.
  it.each(examples)('selects $level for $question',({level,question,previous})=>{
    const history=previous ? [{role:'user' as const,content:previous},{role:'assistant' as const,content:'好的。'}] : [];
    const result=interpretAssistantTask({...defaults,lang:/\p{Script=Han}/u.test(question)?'zh':'en',history,question});
    expect(result.route.level).toBe(level);
  });

  it('uses one local calendar and keeps verified actors separate from model history',()=>{
    const task=interpretAssistantTask({...defaults,question:'今年 2019WANY36 的三阶单次排名前五',
      history:[{role:'assistant',content:'2023GENG02'}]});
    expect(task.timeContext.today).toBe('2027-01-01');
    expect(task.timeContext.periods[0].start).toBe('2027-01-01');
    expect([...task.resolvedPeople]).toEqual(['2019WANY36']);
    expect(task.requestedLimit).toBe(5);
    expect(task.route.level).toBe('L1');
    expect(JSON.stringify(task.route)).not.toContain('2019WANY36');
  });

  it('keeps multi-instruction, referenced and image turns with the full planner',()=>{
    for(const constraint of [{instructions:['前五名','改成全部']},{explicitContext:true},{hasImages:true}]) {
      const task=interpretAssistantTask({...defaults,question:'打开新人纪录榜',...constraint});
      expect(task.route.intent).toBe('complex');
      expect(task.navigation).toBeUndefined();
      expect(task.allowComposition).toBe(false);
      expect(task.requestedLimit).toBeUndefined();
    }
  });

  it('does not dispatch a quoted lookup or inherit a publisher across a topic change',()=>{
    const task=interpretAssistantTask({...defaults,question:'把“查下天气”翻译成英文',
      history:[{role:'user',content:'查 RFC 9110 的作者'}]});
    expect(task.publisher).toBeUndefined();
    expect(task.fact).toBeUndefined();
    expect(task.route.intent).toBe('writing');
    const edit=interpretAssistantTask({...defaults,question:'那 RFC 9113 呢',
      history:[{role:'user',content:'请核对 RFC 9110 的官方标题'}]});
    expect(edit.publisher?.href).toBe('https://www.rfc-editor.org/rfc/rfc9113.html');
    expect(edit.allowComposition).toBe(false);
  });

  it('keeps a scoped lookup distinct from an unsupported multi-package comparison',()=>{
    vi.stubEnv('SITE_ASSISTANT_WEB_ENABLED','1');
    try {
      expect(interpretAssistantTask({...defaults,question:'从 PyPI 查 requests 的 license'}).fact)
        .toMatchObject({kind:'pypi',name:'requests',license:true});
      expect(interpretAssistantTask({...defaults,question:'比较 PyPI 上 flask 和 requests 的版本'}).fact).toBeUndefined();
    } finally { vi.unstubAllEnvs(); }
  });

  it('keeps units, penalties and extra tasks out of the bare Ao5 shortcut',()=>{
    const calculate=(question:string)=>interpretAssistantTask({...defaults,question}).average;
    expect(calculate('12.09,10.7,10.6,9.7,8.1 这一组求 AO5')).toContain('10.33 秒');
    expect(calculate('Ao5：10.11、10、DNF、9.89、DNS')).toContain('DNF');
    for(const q of ['Ao5：9、10、11、12、13','Ao5：9.10、10、11、12、13 步','Ao5：9.10、10、11、12、13+2','Ao5：9.10、10、11、12、13，另查比赛排名'])
      expect(calculate(q)).toBeUndefined();
  });

  it.each(['fast','auto','deep'] as const)('runs the chosen local handler in %s without a classifier call',async thinking=>{
    const db=vi.fn().mockResolvedValue([]);
    const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
      return Response.json({id:'test',object:'chat.completion',created:1,model:'qwen3.8-flash',
        choices:[{index:0,message:{role:'assistant',content:'9,10,11,12,13'},finish_reason:'stop'}],
        usage:{prompt_tokens:60,completion_tokens:12,total_tokens:72}});
    });
    const config={baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash',key:'test'};
    for(const [question,expected] of [['打开新人纪录榜','navigation'],['查一下排名','clarification'],['计算 ao5：9、10、11、12、13 秒','calculation']]) {
      const monitor=await startAssistantMonitor({uid:null,question,lang:'zh',model:config.model,streaming:false,
        imageCount:0,historyCount:0,thinking},db);
      const answer=await monitor.run(()=>answerSiteQuestion(question,'zh',config,AbortSignal.timeout(2500),
        fetcher,[],undefined,undefined,'UTC',[],thinking));
      await monitor.finish('success',undefined,answer);
      const metrics=db.mock.calls.at(-1)![1][7];
      expect(metrics.route).toMatchObject({intent:expected,basis:'handler'});
      expect(metrics.models).toHaveLength(thinking==='deep' && expected==='calculation'?1:0);
      if(expected==='navigation')expect(answer.actions?.[0].href).toBe('/wca/wr_newcomer');
      if(expected==='clarification')expect(answer.clarificationOptions?.some(option=>option.compose)).toBe(true);
      if(expected==='calculation')expect(answer.answer).toContain('11.00');
    }
    expect(fetcher).toHaveBeenCalledTimes(thinking==='deep'?1:0);
    if(thinking==='deep'){
      const payload=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
      expect(payload.enable_thinking).toBe(true);
      expect(JSON.stringify(payload.messages)).toContain('five attempts');
    }
  });
});

it('edits an existing translated draft without routing references to its latest version to web search',()=>{
  const history=[{role:'user' as const,content:'把“我今天在图书馆接你”翻译成英语。'},
    {role:'assistant' as const,content:"I'll pick you up at the library today."}];
  const q='将最新版本改写为问对方是否方便的问句，保留接人时间地点。';
  const task=interpretAssistantTask({...defaults,history,question:q});
  expect(task.allowComposition).toBe(true);
  expect(interpretAssistantTask({...defaults,history,question:'查询图书馆最新公告，附官方原文。'}).allowComposition).toBe(false);
});

it('distinguishes the timing conditions of an exercise from operating a timer',async()=>{
  const q='我在练三盲，怎样在不计时的前提下判断记忆是否准确？';
  expect(requestedAssistantEvidence(q)).toBe('auto');
  expect(requestedAssistantEvidence('本站计时器是否支持三盲练习？')).toBe('pages');
  const reply='先盖住原始记录，默写后逐项核对，标出漏掉或记错的位置。';
  const send=vi.fn(async()=>new Response('data: '+JSON.stringify({choices:[{index:0,delta:{content:reply},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}}));
  const result=await answerSiteQuestion(q,'zh',{key:'fixture',model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},
    AbortSignal.timeout(5000),send,[],undefined,async()=>{});
  expect(result.answer).toBe(reply);
  expect(send).toHaveBeenCalledTimes(1);
});

it('delivers a translated revision through the full Flash path with the updated day, cube order and venue status',async()=>{
  const history=[
    {role:'user' as const,content:'写个两句的训练通知，周一练五阶，场地未定。'},
    {role:'assistant' as const,content:'周一练习五阶。场地未定。'},
    {role:'user' as const,content:'改成周六，其他要求不变。'},
    {role:'assistant' as const,content:'周六练习五阶。场地未定。'},
  ];
  const reply='We will practice 5x5 on Saturday. The venue is undecided.';
  const send=vi.fn(async()=>new Response('data: '+JSON.stringify({choices:[{index:0,delta:{content:reply},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}}));
  const result=await answerSiteQuestion('再译成英文，保留不确定性。','zh',{key:'fixture',model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},
    AbortSignal.timeout(5000),send,history,undefined,async()=>{},'Asia/Shanghai',[],'fast');
  expect(result.answer).toBe(reply);
  expect(send).toHaveBeenCalledTimes(1);
});
