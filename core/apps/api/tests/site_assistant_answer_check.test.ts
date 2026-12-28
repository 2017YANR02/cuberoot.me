import { describe, expect, it, vi } from 'vitest';
import { answerSiteQuestion, requestedAssistantEvidence, requestedAssistantGlossary } from '../src/utils/site_assistant.js';
import { createRequirementPreview, assistantAnswerRequirements, missingAssistantRequirements, assistantClaimPassages, assistantClaimIssue } from '../src/utils/site_assistant_answer_check.js';
import { modelResponse } from './fixtures/site_assistant_model.js';

const config = {key:'fixture', baseUrl:'https://model.example/v1', model:'fixture'};
const question = '请逐项回答：1）蓝色标签的含义是什么？2）红色标签的含义是什么？';
const first = '1. 蓝色标签表示等待。';
const full = first + '\n2. 红色标签表示停止。';

describe('per-request coverage and claim citations', () => {
  it('distinguishes instructions to cite a short explanation from a second question',()=>{
    const prompt='单次成绩和平均成绩有什么区别？';
    expect(assistantAnswerRequirements(prompt+'请用两句话解释，附上可以点击核对的 WCA 官方规则来源。')).toEqual([]);
    expect(assistantAnswerRequirements(prompt+'请解释并给出 WCA 官方规则来源。')).toEqual([]);
    expect(assistantAnswerRequirements(prompt+'请解释 DNF 并给出 WCA 官方规则来源。')).toHaveLength(2);
    expect(assistantAnswerRequirements(prompt+'请用两句话解释 DNF 的含义。')).toHaveLength(2);
  });
  it('repairs an omitted item in the normal answer path using the same evidence', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementationOnce(async () => modelResponse({answerKind:'general', answer:first}))
      .mockImplementationOnce(async (_url, init) => {
        const request=JSON.parse(String(init?.body));
        const context=JSON.parse(request.messages.find((m:any)=>m.role==='user').content);
        expect(context).toMatchObject({question,unverifiedDraft:first,currentRequirements:assistantAnswerRequirements(question)});
        expect(context).not.toHaveProperty('statisticsCatalog');
        expect(String(init?.body)).toContain('Unverified request item numbers: 2');
        return modelResponse({answerKind:'general', answer:full});
      });
    const result = await answerSiteQuestion(question, 'zh', config, AbortSignal.timeout(5000), fetcher);
    expect(result.answer).toBe(full);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('accepts an already complete answer in one model call', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => modelResponse({answerKind:'general', answer:full}));
    const result = await answerSiteQuestion(question, 'zh', config, AbortSignal.timeout(5000), fetcher);
    expect(result.answer).toBe(full);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('rechecks two real source IDs attached to the wrong conclusions', async () => {
    const entries = [
      {id:101,headEn:'Azure',bodyEn:'The blue display lasts 12 seconds.'},
      {id:102,headEn:'Ruby',bodyEn:'The red display lasts 38 seconds.'},
    ];
    const correct = 'Blue lasts 12 seconds [[wiki:101]]. Red lasts 38 seconds [[wiki:102]].';
    const swapped = 'Blue lasts 12 seconds [[wiki:102]]. Red lasts 38 seconds [[wiki:101]].';
    let modelCalls = 0;
    const fetcher = vi.fn<typeof fetch>(async (url, init) => {
      if (String(url).endsWith('/wiki/terms')) return Response.json({sections:[{entries}]});
      if (++modelCalls === 1) return modelResponse([{tool:'glossary',query:'Azure'},{tool:'glossary',query:'Ruby'}]);
      const repair = String(init?.body).includes('Recheck the source of each individual claim');
      return modelResponse({answerKind:'grounded',answer:repair ? correct : swapped,sourceIds:['wiki:101','wiki:102']});
    });
    const result = await answerSiteQuestion('Compare the durations for Azure and Ruby.', 'en', config, AbortSignal.timeout(5000), fetcher);
    expect(result.answer).toBe(correct);
    expect(modelCalls).toBe(3);
  });

  it('keeps quoted material and formatting directions outside the task list', () => {
    expect(assistantAnswerRequirements('请翻译“怎么走？要多久？”')).toEqual([]);
    expect(assistantAnswerRequirements('PLL 的定义是什么？请用 JSON 输出。')).toEqual([]);
    expect(assistantAnswerRequirements('What does the median measure? Give one numerical example.')).toHaveLength(2);
    expect(assistantAnswerRequirements(question)).toEqual(['蓝色标签的含义是什么','红色标签的含义是什么？']);
  });

  it('checks distinct answer excerpts without changing requested prose formatting', () => {
    const items = ['计算差额','说明限制'];
    const body = '差额是三元，缺少收据，实际付款无法核实。';
    expect(missingAssistantRequirements(items,body,['差额是三元','实际付款无法核实'])).toEqual([]);
    expect(missingAssistantRequirements(items,body,['差额是三元','差额是三元'])).toEqual([2]);
    expect(missingAssistantRequirements(items,body,['差额是三元','已经核实'])).toEqual([2]);
  });

  const evidence = [{data:{pages:[
    {id:'page:a',content:'The blue display lasts 12 seconds.'},
    {id:'page:b',content:'The red display lasts 38 seconds.'},
    {id:'page:c',content:'An unread search result.'}
  ]}}, {data:{notEvidence:true,entries:[{sourceId:'page:a',body:'An unverified claim.'}]}}];
  const sources = new Map(['page:a','page:b','page:c'].map(id => [id,{read:id!=='page:c'}]));
  const passages = assistantClaimPassages(evidence,sources);

  it('ties exact quotations and measured values to the retained source', () => {
    expect([...passages]).toEqual([['page:a',['The blue display lasts 12 seconds.']],['page:b',['The red display lasts 38 seconds.']]]);
    expect(assistantClaimIssue('Blue lasts 12 seconds [[page:b]]. Red lasts 38 seconds [[page:a]].',[],passages)).toBe('claim_wrong_source');
    expect(assistantClaimIssue('“The red display lasts 38 seconds.” [[page:a]]',[],passages)).toBe('claim_wrong_source');
    expect(assistantClaimIssue('Blue lasts 12 seconds [[page:a]]. Red lasts 38 seconds [[page:b]].',[],passages)).toBeUndefined();
  });

  it('distinguishes a joint comparison from a detached list of references', () => {
    const ids = ['page:a','page:b'];
    expect(assistantClaimIssue('The two durations differ [[page:a]] [[page:b]].',ids,passages)).toBeUndefined();
    expect(assistantClaimIssue('Blue lasts 12 seconds.\nRed lasts 38 seconds.',ids,passages)).toBe('claim_missing_inline_source');
    expect(assistantClaimIssue('The blue display lasts 12 seconds. The red display lasts 38 seconds. [[page:a]][[page:b]]',ids,passages)).toBe('claim_missing_inline_source');
  });
});

describe('checked first answer and glossary evidence', () => {
  const lookup='请从站内词典查证并分别说明：1）括号有什么用途？2）OLL 的英文全称是什么？请把对应来源放在各自结论旁。';
  const entries=[
    {id:1,headZh:'括号',headEn:'(…)',bodyZh:'括号用于将转动序列分组。'},
    {id:2,headEn:'OLL (Orientation of LL)',headZh:'还原顶层色向'},
    {id:3,headEn:'LL (Last Layer)',headZh:'顶层'}
  ];
  it('accepts actual entry and expansion sources for both answers without requesting a page',async()=>{
    const answer='1）括号用于将转动序列分组。[[wiki:1]]\n2）OLL 是 Orientation of Last Layer。[[wiki:2]][[wiki:3]]';
    const urls:string[]=[];
    const fetcher=vi.fn<typeof fetch>(async input=>{
      urls.push(String(input));
      if (String(input).endsWith('/wiki/terms')) return Response.json({sections:[{entries}]});
      return modelResponse({answerKind:'site_content',answer,sourceIds:['wiki:1','wiki:2','wiki:3']});
    });
    expect(requestedAssistantEvidence(lookup)).toBe('auto');
    expect(requestedAssistantGlossary(lookup)).toEqual({tool:'glossary',query:'括号、OLL'});
    const result=await answerSiteQuestion(lookup,'zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toBe(answer);
    expect(result.sources.map(s=>s.id).sort()).toEqual(['wiki:1','wiki:2','wiki:3']);
    expect(urls.some(url=>url.endsWith('/pages.json'))).toBe(false);
  });

  it('shows a sourced entry after the lookup and before model composition', async()=>{
    let calls=0;
    const visible:Array<{text:string;calls:number;ids:string[]}>=[];
    const final='1. 括号用于将转动序列分组。[[wiki:1]]\n2. OLL 是 Orientation of Last Layer。[[wiki:2]][[wiki:3]]';
    const fetcher=vi.fn<typeof fetch>(async input=>{
      if(String(input).endsWith('/wiki/terms'))return Response.json({sections:[{entries}]});
      calls++;
      const content=JSON.stringify({answerKind:'grounded',answer:final,sourceIds:['wiki:1','wiki:2','wiki:3']});
      const frame={id:'fixture',object:'chat.completion.chunk',created:1,model:'fixture',choices:[{index:0,delta:{role:'assistant',content},finish_reason:'stop'}]};
      return new Response('data: '+JSON.stringify(frame)+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
    });
    const result=await answerSiteQuestion(lookup,'zh',config,AbortSignal.timeout(5000),fetcher,[],undefined,async event=>{
      if(event.type==='answer' && event.answer)visible.push({text:event.answer,calls,ids:event.sources.map(s=>s.id)});
    });
    expect(visible[0]).toEqual({text:'1. 括号用于将转动序列分组。 [[wiki:1]]',calls:0,ids:['wiki:1']});
    expect(result.answer).toBe(final);
  });

  it('keeps a verified definition when the independent page feature cannot be verified',async()=>{
    const question='请查站内词典，解释 OLL 的英文全称。另外，词典页面是否支持一键导出所有词条？';
    expect(requestedAssistantEvidence(question)).toBe('pages');
    const fetcher=vi.fn<typeof fetch>(async input=>{
      if (String(input).endsWith('/wiki/terms')) return Response.json({sections:[{entries}]});
      if (!String(input).startsWith(config.baseUrl)) return Response.json({pages:[],destinations:[]});
      return modelResponse({answerKind:'site_content',answer:'支持一键导出全部词条。[[wiki:2]]',sourceIds:['wiki:2']});
    });
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toContain('Orientation of Last Layer');
    expect(result.answer).toContain('没有可核实');
    expect(result.answer).not.toContain('支持一键导出');
    expect(result.sources.map(s=>s.id).sort()).toEqual(['wiki:2','wiki:3']);
  });

  it('streams the checked first item before the upstream finishes the second',async()=>{
    // The second half of the provider response is only released by the preview.
    const chunk=(content:string,stop=false)=>'data: '+JSON.stringify({id:'fixture',object:'chat.completion.chunk',created:1,model:'fixture',choices:[{index:0,delta:{content},finish_reason:stop?'stop':null}]})+'\n\n';
    const encoder=new TextEncoder();
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const wire=new ReadableStream<Uint8Array>({start(c){controller=c;c.enqueue(encoder.encode(chunk('{"answerKind":"general","answer":"'+first+'\\n2. ')));}});
    const fetcher=vi.fn<typeof fetch>(async()=>new Response(wire,{headers:{'Content-Type':'text/event-stream'}}));
    const visible:string[]=[];
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(2000),fetcher,[],undefined,async event=>{
      if(event.type==='answer' && event.answer){
        visible.push(event.answer);
        if(visible.length===1){
          controller.enqueue(encoder.encode(chunk('红色标签表示停止。","sourceIds":[]}',true)+'data: [DONE]\n\n'));
          controller.close();
        }
      }
    });
    expect(visible[0]).toBe(first);
    expect(result.answer).toBe(full);
    expect(fetcher).toHaveBeenCalledTimes(1);
  },3500);

  it('holds partial, out-of-order, echoed and source-dependent checklist drafts',()=>{
    const items=['第一项是什么','第二项是什么','第三项是什么'];
    for(const draft of ['1. 还没写完','1. 第一项是什么\n2. ','1. 属实 [[fake]]\n2. ','2. 跳过了一项\n3. ']) {
      expect(createRequirementPreview(items)(draft)).toBeUndefined();
    }
    const read=createRequirementPreview(items);
    expect(read('1. 蓝色。\n2. 红色还没写完')).toBe('1. 蓝色。');
    expect(read('1. 蓝色。\n2. 红色是停止。\n3. ')).toBe('1. 蓝色。\n2. 红色是停止。');
  });
});

it('accepts a verified title list and checks the measurements in each following claim',()=>{
  const ids=['wiki:1','wiki:2'];
  const passages=assistantClaimPassages([{data:{entries:[
    {sourceId:ids[0],head:'Blue 蓝色',bodyEn:'The display lasts 12 seconds.'},
    {sourceId:ids[1],head:'Red 红色',bodyEn:'The display lasts 2 seconds.'},
  ]}}],new Map(ids.map(id=>[id,{read:true}])));
  const intro='词条有“Blue 蓝色”和“Red 红色”：';
  expect(assistantClaimIssue(intro+'前者持续 12 seconds [[wiki:1]]，后者持续 2 seconds [[wiki:2]]。',ids,passages)).toBeUndefined();
  expect(assistantClaimIssue(intro+'前者持续 2 seconds [[wiki:1]]，后者持续 2 seconds [[wiki:2]]。',ids,passages)).toBe('claim_wrong_source');
  expect(assistantClaimIssue('“Red 红色” [[wiki:1]]，见 [[wiki:2]]。',ids,passages)).toBe('claim_wrong_source');
});

describe('quantity coverage in compound requests',()=>{
  it.each([
    ['今年三阶单次有多少把，涉及几场比赛？',2],
    ['哪位选手领先，快了几秒？',2],
    ['2025年有多少人达标，2026年有多少人达标？',2],
    ['能把“有多少人，涉及几场比赛”译成英文吗？',0],
    ['如果成绩低于 3 秒，能算几把？',0],
  ] as const)('distinguishes conditions from additional requests in %s',(q,count)=>{
    expect(assistantAnswerRequirements(q)).toHaveLength(count);
  });
  it.each(['2025 年的 3×3 数据见下表','涉及 2 名选手','3x3x3','查阅 [[web:123]]','2026-03-11','详见 https://example.org/333','2019WANY36'])('does not use %s for a competition count',text=>{
    expect(missingAssistantRequirements(['谁更快？','涉及几场比赛？'],'1. 小明更快。\n2. '+text)).toEqual([2]);
  });
  it.each(['共三场','共有 6 场比赛','12','尚无完整数据，无法核实场数。'])('accepts an explicit count or a scoped gap: %s',text=>{
    expect(missingAssistantRequirements(['谁更快？','涉及几场比赛？'],'1. 小明更快。\n2. '+text)).toEqual([]);
  });
  it('repairs a numeric label that does not answer the second question',async()=>{
    const question='请分别说明：1）第一组有多少名参赛者？2）第二组有多少名参赛者？';
    const full='1. 第一组有九名参赛者。\n2. 第二组有 12 名参赛者。';
    const fetcher=vi.fn<typeof fetch>()
      .mockImplementationOnce(async()=>modelResponse({answerKind:'general',answer:'1. 第一组有九名参赛者。\n2. 2025 年的第 2 组。'}))
      .mockImplementationOnce(async()=>modelResponse({answerKind:'general',answer:full}));
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toBe(full);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});

import {personalRecordClaimIssue} from '../src/utils/site_assistant_fastest_pb.js';
import {runDataTool,toolCallSchema} from '../src/utils/site_assistant_tools.js';
import {checkedDelivery} from '../src/utils/site_assistant_delivery.js';

it('keeps multiple requested measures even in one numbered part',()=>{
  const parts=['有多少名选手，涉及几场比赛？','最快几秒？'];
  expect(missingAssistantRequirements(parts,'1. 共 3 人。\n2. 7.50 秒。')).toEqual([1]);
  expect(missingAssistantRequirements(parts,'1. 共 3 人，涉及 2 场比赛。\n2. 7.50 秒。')).toEqual([]);
  expect(assistantAnswerRequirements('How many competitors and how many competitions?')).toHaveLength(2);
  expect(assistantAnswerRequirements('多少人和多少场比赛？')).toHaveLength(2);
  expect(assistantAnswerRequirements('翻译“几个人和多少场比赛？”')).toEqual([]);
});

it('aligns event, metric and rank against the cited profile across identical digits',async()=>{
  const call=toolCallSchema.parse({tool:'person',wcaId:'2019TEST01',event:'all'});
  if(call.tool!=='person')throw Error();
  const result=await runDataTool(call,'zh',async()=>({profile:{person:{name:'Test'},personal_records:{
    '222':{single:{best:237,world_rank:100},average:{best:348,world_rank:200}},
    '333':{single:{best:750,world_rank:99},average:{best:803,world_rank:300}},
  }}}));
  const check=(answer:string)=>personalRecordClaimIssue(answer,result.sources.map(s=>s.id),[{call,result}]);
  expect(check('二阶单次 2.37 秒，三阶平均 8.03 秒。')).toBeUndefined();
  expect(check('三阶单次 2.37 秒。')).toBe('profile_time_conflict');
  expect(check('2x2 average is 2.37 seconds.')).toBe('profile_time_conflict');
  expect(check('三阶（222）单次 2.37 秒')).toBe('profile_event_conflict');
  expect(check('最快的是三阶（222）的 2.37 秒。')).toBe('profile_event_conflict');
  expect(check('最快的是二阶（222）的 2.37 秒。')).toBeUndefined();
  expect(check('二阶单次世界排名第 200 名')).toBe('profile_rank_conflict');
  expect(check('二阶单次中国排名第 100 名')).toBe('profile_rank_scope');
  expect(check('两项单次相差 5.13 秒。')).toBeUndefined();
});

it('reduces only an explicitly requested single fraction using exact integers',()=>{
  for(const [input,output] of [['-18/24','-3/4'],['0/6','0'],['8/2','4'],['99999999999999999999/3','33333333333333333333']]){
    expect(checkedDelivery('只给最简分数',{answer:input,sources:[]},vi.fn()).answer).toBe(output);
    expect(checkedDelivery('按原样写',{answer:input,sources:[]},vi.fn()).answer).toBe(input);
  }
});

it('repairs a personal best copied from a different event using the original public profile',async()=>{
  const requests:string[]=[];
  const person='2019TEST01';
  const read=vi.fn(async()=>Response.json({profile:{person:{name:'Test'},personal_records:{
    '222':{single:{best:237}},'333':{single:{best:750}},
  }}}));
  const fetcher:typeof fetch=async(url,init)=>{
    if(String(url).includes('/person-page'))return read();
    if(!String(url).startsWith(config.baseUrl))return Response.json({categories:[]});
    requests.push(String(init?.body));
    if(requests.length===1)return modelResponse({calls:[{tool:'person',event:'333',wcaId:person}]});
    return modelResponse({answerKind:'grounded',answer:requests.length===2?'三阶单次 2.37 秒。':'三阶单次 7.50 秒。',sourceIds:['person:'+person]});
  };
  const result=await answerSiteQuestion('2019TEST01 的三阶 PB','zh',config,AbortSignal.timeout(5000),fetcher);
  expect(read).toHaveBeenCalledTimes(1);
  expect(requests.at(-1)).toContain('SAME row of personalRecords');
  expect(result.answer).toContain('7.50');
  expect(result.answer).not.toContain('2.37');
});

it('does not treat another national ranking as a Chinese ranking',async()=>{
  for(const country of ['US','CN'])for(const metric of ['single',undefined]){
    const call=toolCallSchema.parse({tool:'person',wcaId:'2019TEST01',event:'333',metric,rankRegion:'national'});
    if(call.tool!=='person')throw Error();
    const result=await runDataTool(call,'zh',async()=>({profile:{person:{name:'Test',country_iso2:country},
      personal_records:{'333':{single:{best:750,country_rank:16}}}}}));
    const check=(text:string)=>personalRecordClaimIssue(text,result.sources.map(s=>s.id),[{call,result}]);
    expect(check('三阶单次国内排名第 16 名')).toBeUndefined();
    expect(check('三阶单次中国排名第 16 名')).toBe(country==='CN'?undefined:'profile_rank_scope');
  }
});

it('groups a single requested drill with its question without dropping extra tasks',()=>{
  expect(assistantAnswerRequirements('我的十字怎么练？请给一个具体动作，一句话回答。')).toEqual([]);
  expect(assistantAnswerRequirements('控制转速怎样练习？给我一条训练建议。')).toEqual([]);
  expect(assistantAnswerRequirements('十字怎么练？请给一个具体动作，再列出两条比赛规则。').length).toBeGreaterThan(1);
});
