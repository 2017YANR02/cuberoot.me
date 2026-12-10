import {expect,it,vi,afterEach} from 'vitest';
import {answerSiteQuestion,requestedAssistantEvidence} from '../src/utils/site_assistant.js';
import {assistantAnswerContext,assistantContextFollowUpCall,rememberAssistantContext,parseAssistantContext,restoreAssistantContext,resolveAssistantSnapshotAnswer,assistantSnapshotReference} from '../src/utils/site_assistant_context.js';
import { fastestPbSummary, ownFastestPbMetrics } from '../src/utils/site_assistant_fastest_pb.js';
import { quotedTableReply } from '../src/utils/site_assistant_quoted_table.js';
import {modelResponse,wireEvidence} from './fixtures/site_assistant_model.js';
const config={key:'fixture',baseUrl:'https://model.example/v1',model:'test'};
const decodedEvidence=(request:any)=>wireEvidence(request).map((item:any)=>{
  try{return {...item,data:typeof item.data==='string'?JSON.parse(item.data):item.data};}catch{return item;}
});
afterEach(()=>vi.unstubAllEnvs());
it.each([
  ['请按活动规则说明迟到的处理方式。','pages'],
  ['计时课训练（秒）：7、8、DNF、9。连续两把合格算一窗，相邻起点可以重叠。','auto'],
  ['计时课训练（秒）：7、8、9。请根据计时器页面核对功能。','pages'],
  ['根据网页核对各月的场次数量。','pages'],
  ['按照本站教学示例计算分组数量。','pages'],
  ['Based on the site example, explain the counting method.','pages'],
  ['按我给的例子：120减90再除以30，结果多少？','auto'],
  ['Read the documentation and explain the steps.','pages'],
  ['请查站内百科核对 F2L 的含义，一句话并附来源；不要沿用之前的说法。','auto'],
  ['根据站内百科解释 OLL 的定义。','auto'],
  ['Check the glossary definition of F2L.','auto'],
  ['What does the glossary say about CFOP?','auto'],
  ['查百科定义；根据计时器页面说明怎么使用。','pages'],
  ['根据站内百科和 WCA 规则核对处罚。','pages'],
  ['站内百科怎么用？','pages'],
  ['只给我计时器入口，不要教程。','navigation'],
  ['打开 Max Park 的选手页面','navigation'],
  ['计时器是否支持云同步？','pages'],
  ['计时器云同步功能是否可用？','pages'],
  ['How does the timer work?','pages'],
  ['计时器有几条记录？','auto'],
  ['不要只给链接，请根据页面说明。','pages'],
  ['你好','auto'],['(450-120)/60 等于多少？','auto'],
  ['Translate: I read the book yesterday.','auto'],
])('recognizes explicit source obligations without changing ordinary requests: %s',(question,expected)=>{
  expect(requestedAssistantEvidence(question)).toBe(expected);
});
it('reads an explicitly requested page before a general-labelled draft and distinguishes an unloaded catalog',async()=>{
  vi.stubEnv('SITE_ASSISTANT_KNOWLEDGE_ENABLED','0');
  const corpus={version:2,updated:'2026-10-10T00:00:00Z',pages:[{lang:'zh',href:'/timer',title:'计时器训练',text:'先选择练习项目，再开始练习。'}]};
  const requests:any[]=[];
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    if(String(input).endsWith('/assistant/pages.json'))return Response.json(corpus);
    const request=JSON.parse(String(init?.body));requests.push(request);
    const context=JSON.parse(request.messages.find((m:any)=>m.role==='user').content);
    expect(context.statisticsCatalogStatus).toBe('not_loaded');
    expect(wireEvidence(request)[0].tool.tool).toBe('pages');
    return modelResponse({answerKind:'general',answer:'先选择练习项目，再开始练习。',sourceIds:[context.sources[0].id]});
  });
  const result=await answerSiteQuestion('请根据资料说明计时器训练的步骤。','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(String(fetcher.mock.calls[0][0])).toContain('/assistant/pages.json');
  expect(result.answer).toContain('先选择练习项目');
  expect(result.sources[0].read).toBe(true);
  expect(requests.length).toBeGreaterThan(0);
});
it('composes from full evidence without an unused draft or assistant history',async()=>{
  vi.stubEnv('SITE_ASSISTANT_KNOWLEDGE_ENABLED','0');
  const corpus={version:2,updated:'2026-10-10T00:00:00Z',pages:[{lang:'zh',href:'/timer',title:'计时器训练',text:'先选择项目，再开始练习。'}]};
  let calls=0;
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    if(String(input).endsWith('/assistant/pages.json'))return Response.json(corpus);
    const body=JSON.parse(String(init?.body));calls++;
    const context=JSON.parse(body.messages.find((m:any)=>m.role==='user'&&m.content.startsWith('{')).content);
    expect(body.tool_choice).toBe('auto');
    expect(JSON.stringify(body)).not.toContain('UNVERIFIED_DRAFT');
    expect(JSON.stringify(body)).not.toContain('EARLIER_ASSISTANT_CLAIM');
    expect(wireEvidence(body)[0].data.pages[0].content).toContain('先选择项目');
    return modelResponse({answerKind:'site_content',answer:'先选择项目，再开始练习。',sourceIds:[context.sources[0].id]});
  });
  const result=await answerSiteQuestion('请根据页面资料说明计时器训练步骤。','zh',config,AbortSignal.timeout(3000),fetcher,[{role:'assistant',content:'EARLIER_ASSISTANT_CLAIM'}]);
  expect(result.answer).toContain('先选择项目');expect(calls).toBe(1);
});
it('keeps a personal-results review on the current question and repairs only its format',async()=>{
  const question='分析我的 WCA 成绩';
  const previousQuestions=['用简单的例子解释什么是概率。','wca它的规则是什么？','展示 PLL','展示 OLL'];
  const history=previousQuestions.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'EARLIER_ASSISTANT_CLAIM'}]);
  const requests:any[]=[];
  const provider={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    const url=new URL(String(input));
    if(url.pathname.endsWith('/meta'))return Response.json({lastImportedAt:'2026-11-16'});
    if(url.pathname.endsWith('/wca/person-page')) {
      expect(url.searchParams.get('wcaId')).toBe('2017YANR02');
      return Response.json({profile:{person:{name:'Ruimin Yan (颜瑞民)'},personal_records:{333:{single:{best:800},average:{best:1000}}}}});
    }
    expect(url.origin).toBe('https://dashscope.aliyuncs.com');
    const body=JSON.parse(String(init?.body));requests.push(body);
    if(requests.length===1)return modelResponse([{tool:'person',wcaId:'2017YANR02',event:'all',progress:false}]);
    return modelResponse({answerKind:'grounded',answer:'个人最佳成绩见下表。 [[person:2017YANR02]]',sourceIds:requests.length===2?{id:'person:2017YANR02'}:['person:2017YANR02']});
  });
  const result=await answerSiteQuestion(question,'zh',provider,AbortSignal.timeout(5000),fetcher,history,'2017YANR02',undefined,'UTC',[],'deep');
  expect(requests).toHaveLength(3);
  for(const review of requests.slice(1)) {
    expect(review.messages.some((message:any)=>message.role==='user' && previousQuestions.includes(message.content))).toBe(false);
    expect(JSON.stringify(review.messages)).not.toContain('EARLIER_ASSISTANT_CLAIM');
    const historyContext=review.messages.filter((message:any)=>message.role==='user' && typeof message.content==='string').flatMap((message:any)=>{
      try { const context=JSON.parse(message.content); return Array.isArray(context.previousUserMessages)?[context]:[]; } catch { return []; }
    });
    expect(historyContext).toHaveLength(1);
    // Weakly related reviews retain one recent turn; older context is budgeted separately.
    expect(historyContext[0].previousUserMessages).toEqual(previousQuestions.slice(-1));
    expect(review.messages.at(-1).content).toContain(JSON.stringify({currentQuestion:question,instruction:'Answer only this current question; earlier questions are context, not additional pending requests.'}));
    expect(wireEvidence(review)[0].tool).toMatchObject({tool:'person',wcaId:'2017YANR02'});
  }
  expect(requests[1].enable_thinking).toBe(true);
  expect(requests[2]).toMatchObject({enable_thinking:false,response_format:{type:'json_object'}});
  expect(requests[2].tools).toBeUndefined();
  expect(fetcher.mock.calls.filter(([url])=>String(url).includes('/wca/person-page'))).toHaveLength(1);
  expect(result.sources.map(source=>source.id)).toEqual(['person:2017YANR02']);
  expect(result.artifacts?.[0]).toMatchObject({kind:'table',rows:[['三阶','8.00','—','10.00','—']]});
});
it.each(['为我查看我的 WCA 成绩','查看我的 WCA 成绩','Show my WCA results'])('renders an authenticated record overview directly from data: %s',async question=>{
  const fetcher=vi.fn<typeof fetch>(async input=>{
    const url=new URL(String(input));
    if(url.pathname.endsWith('/meta'))return Response.json({lastImportedAt:'2026-11-16'});
    expect(url.pathname).toBe('/v1/wca/person-page');
    expect(url.searchParams.get('wcaId')).toBe('2019LIUZ14');
    return Response.json({profile:{person:{name:'Zezhen Liu (刘泽震)'},personal_records:{333:{single:{best:750},average:{best:803}},222:{single:{best:237},average:{best:348}}}}});
  });
  const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher,[
    {role:'user',content:'展示 OLL'},{role:'assistant',content:'UNVERIFIED OLL AND PB 9.97'},
  ],'2019LIUZ14',undefined,'UTC',[],'deep');
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(result.sources).toMatchObject([{id:'person:2019LIUZ14',read:true}]);
  expect(result.answer).toBe('已列出刘泽震全部 2 个有成绩项目的官方个人最佳成绩。 [[person:2019LIUZ14]]');
  expect(result.artifacts?.[0]).toMatchObject({kind:'table',rows:[['三阶','7.50','—','8.03','—'],['二阶','2.37','—','3.48','—']]});
});
it('rejects an uncited general-labelled personal result after evidence review',async()=>{
  let models=0;
  const fetcher=vi.fn<typeof fetch>(async input=>{
    const url=new URL(String(input));
    if(url.pathname.endsWith('/meta'))return Response.json({lastImportedAt:'2026-11-16'});
    if(url.pathname.endsWith('/wca/person-page'))return Response.json({profile:{person:{name:'Zezhen Liu (刘泽震)'},personal_records:{333:{single:{best:750},average:{best:803}}}}});
    return ++models===1 ? modelResponse([{tool:'person',wcaId:'2019LIUZ14',event:'all',progress:false}])
      : modelResponse({answerKind:'general',answer:'你的三阶单次最好为 9.97 秒。',sourceIds:[]});
  });
  const result=await answerSiteQuestion('分析我的 WCA 成绩','zh',config,AbortSignal.timeout(5000),fetcher,[],'2019LIUZ14');
  expect(result.answer).toBe('现有证据未能支持可靠结论，暂时无法确认。');
  expect(result.sources).toEqual([]);
  expect(models).toBe(3);
});
it('revalidates citations invented by the final reviewer',async()=>{
  vi.stubEnv('SITE_ASSISTANT_KNOWLEDGE_ENABLED','0');
  const corpus={version:2,updated:'2026-10-10T00:00:00Z',pages:[{lang:'zh',href:'/timer',title:'计时器训练',text:'选择练习项目。'}]};let calls=0;
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    if(String(input).endsWith('/assistant/pages.json'))return Response.json(corpus);
    const context=JSON.parse(JSON.parse(String(init?.body)).messages.find((m:any)=>m.role==='user').content);
    calls++;return modelResponse({answerKind:'grounded',answer:'Unsupported [[forged]]',sourceIds:['forged']});
  });
  const result=await answerSiteQuestion('请按页面资料说明计时器训练。','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.answer).not.toContain('Unsupported');expect(result.sources).toEqual([]);expect(calls).toBe(3);
});
it('does not release a grounded answer when no evidence was read',async()=>{
  const fetcher=vi.fn<typeof fetch>().mockImplementation(async()=>modelResponse({answerKind:'grounded',answer:'Unverified 37 competitions',sourceIds:[]}));
  const result=await answerSiteQuestion('赛事数量？','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.answer).not.toContain('37');expect(result.sources).toEqual([]);expect(fetcher).toHaveBeenCalledTimes(2);
});
it('accepts a pure evidence-gap answer but not a mixed gap and unsupported assertion',async()=>{
  vi.stubEnv('SITE_ASSISTANT_KNOWLEDGE_ENABLED','0');
  const corpus={version:2,updated:'2026-10-10T00:00:00Z',pages:[{lang:'zh',href:'/timer',title:'计时器训练',text:'本文没有说明云同步是否可用。'}]};
  for(const [reviewAnswer,expected] of [
    ['现有资料无法确认云同步是否可用。','gap'],
    ['现有资料无法确认云同步是否可用，但计时器支持一键同步。','blocked'],
  ] as const) {
    let calls=0;
    const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
      if(String(input).endsWith('/assistant/pages.json'))return Response.json(corpus);
      const context=JSON.parse(JSON.parse(String(init?.body)).messages.find((message:any)=>message.role==='user'&&message.content.startsWith('{')).content);
      calls++;const answer={answerKind:'site_content',answer:reviewAnswer,sourceIds:[]};
      return modelResponse(answer);
    });
    const result=await answerSiteQuestion('计时器云同步功能是否可用？','zh',config,AbortSignal.timeout(3000),fetcher);
    if(expected==='gap') { expect(result.answer).toBe(reviewAnswer);expect(result.sources).toEqual([]); }
    else { expect(result.answer).not.toContain('支持一键同步');expect(result.sources).toEqual([]); }
    expect(calls).toBe(expected==='gap'?1:3);
  }
});
const priorTableSource={id:'rankings',title:'2025 测试排名',href:'/wca/results',read:true};
const priorTable={kind:'table' as const,title:'2025 年测试排名',columns:['名次','选手','WCA ID','成绩'],rows:[['1','测试甲','2099TEST01','6.10'],['2','测试乙','2099TEST02','6.25'],['3','测试丙','2099TEST03','6.80']]};
const makePriorContext=()=>{
  const answer={answer:'前三名见表。 [[rankings]]',sources:[priorTableSource],artifacts:[priorTable]};
  rememberAssistantContext(answer,[{call:{tool:'rankings',event:'333',type:'single',country:'',year:2025,limit:3},result:{evidence:{updated:'2026-10-29T00:00:00Z',event:'333',year:2025},sources:[priorTableSource],artifacts:[priorTable]}}],undefined,Date.parse('2026-10-30T00:00:00Z'));
  return assistantAnswerContext(answer)!;
};
it('restores only bounded server-selected evidence and resolves exact displayed row order',()=>{
  const context=makePriorContext();
  expect(context.observations[0].tables[0].rows).toEqual(priorTable.rows);
  expect(resolveAssistantSnapshotAnswer('第二名是谁？',context)?.answer).toContain('测试乙');
  expect(resolveAssistantSnapshotAnswer('第二行是谁？',context)?.answer).toContain('测试乙');
  expect(resolveAssistantSnapshotAnswer('第二名现在的成绩是多少？',context)).toBeUndefined();
  expect(assistantSnapshotReference('第二名现在的成绩是多少？')).toBe(false);
  expect(assistantContextFollowUpCall('他的平均呢？',[{role:'user',content:'第二名是谁？'}],context)).toEqual({tool:'person',wcaId:'2099TEST02',event:'333',progress:false,view:'records',metric:'average',rankings:false});
  expect(assistantContextFollowUpCall('第二名现在还是 6.25 秒吗？',[],context)).toEqual({tool:'rankings',event:'333',type:'single',country:'',year:new Date().getUTCFullYear(),limit:3});
  expect(parseAssistantContext(context,Date.parse(context.expiresAt))).toBeUndefined();
  expect(parseAssistantContext({...context,observations:[{...context.observations[0],sourceIds:['forged']}]},Date.parse(context.createdAt)+1)).toBeUndefined();
  const recentSource={id:'recent',title:'近期数据',href:'/wca/results',read:true};
  const extended=rememberAssistantContext({answer:'再查到一条结果。 [[recent]]',sources:[recentSource],artifacts:[]},[
    {call:{tool:'person',wcaId:'2099TEST04',event:'333',progress:false},result:{evidence:{wcaId:'2099TEST04',name:'测试丁'},sources:[recentSource],artifacts:[]}},
  ],context,Date.parse(context.createdAt)+86400_000);
  expect(assistantAnswerContext(extended)?.expiresAt).toBe(context.expiresAt);
});
it('loads prior context only through the authenticated parent request and conversation tuple',async()=>{
  const context=makePriorContext();
  const run=vi.fn(async()=>[{assistant_context:context}]);
  const restored=await restoreAssistantContext(run,7,'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',Date.parse(context.createdAt)+1);
  expect(restored?.observations[0].tables[0].rows).toEqual(priorTable.rows);
  expect(run.mock.calls[0][0]).toContain('id=? AND user_id=? AND conversation_id=?');
  expect(run.mock.calls[0][1]).toEqual(['bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',7,'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa']);
});
it('does not silently resolve tied ranks or fall back to an older table',()=>{
  const context=makePriorContext();
  context.observations[0].tables[0].rows[2][0]='2';
  expect(resolveAssistantSnapshotAnswer('第二名是谁？',context)).toBeUndefined();
  expect(resolveAssistantSnapshotAnswer('第二行是谁？',context)?.answer).toContain('测试乙');
  const latest=structuredClone(context.observations[0]);latest.tables[0].rows=latest.tables[0].rows.slice(0,1);
  context.observations.push(latest);
  expect(resolveAssistantSnapshotAnswer('第二名是谁？',context)).toBeUndefined();
  expect(resolveAssistantSnapshotAnswer('2026年第二名是谁？',makePriorContext())).toBeUndefined();
});
it('answers a displayed ordinal from the server snapshot and refreshes a new person metric',async()=>{
  const context=makePriorContext(),unused=vi.fn<typeof fetch>().mockRejectedValue(new Error('unexpected provider call'));
  const ordinal=await answerSiteQuestion('第二名是谁？','zh',config,AbortSignal.timeout(3000),unused,[],undefined,undefined,'UTC',[],'fast',{},context);
  expect(ordinal.answer).toContain('测试乙');expect(ordinal.sources[0].id).toBe('rankings');expect(unused).not.toHaveBeenCalled();
  let modelCalls=0;
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    const url=String(input);
    if(url.startsWith(config.baseUrl+'/')) {
      modelCalls++;
      const request=JSON.parse(String(init?.body));
      const payload=JSON.parse(request.messages.find((message:any)=>message.role==='user'&&typeof message.content==='string'&&message.content.startsWith('{')).content);
      expect(payload.question).toBe('他的平均呢？');
      expect(payload.priorEvidence.observations[0].tables[0].rows[1][1]).toBe('测试乙');
      expect(payload.priorEvidence.observations[0].call.year).toBe(2025);
      expect(decodedEvidence(request).some((item:any)=>item.tool?.tool==='person'&&item.tool.wcaId==='2099TEST02'&&item.data.personalRecords?.[0]?.average==='10.50')).toBe(true);
      expect(JSON.stringify(request.messages)).not.toContain('6.25 秒');
      return modelResponse({answerKind:'grounded',answer:'测试乙当前登记的三阶平均是 10.50 秒。',sourceIds:['person:2099TEST02']});
    }
    if(url.startsWith('https://api.cuberoot.me/v1/wca/person-page?')) return Response.json({profile:{person:{name:'测试乙',country_iso2:'CN'},competition_count:4,medals:{},records:{},personal_records:{'333':{single:{best:900,world_rank:1},average:{best:1050,world_rank:2}}}},results:[],comps:[]});
    if(url==='https://api.cuberoot.me/v1/wca/historical-ranks/meta') return Response.json({lastImportedAt:'2026-10-29T00:00:00Z'});
    throw new Error('Unexpected URL '+url);
  });
  const refreshed=await answerSiteQuestion('他的平均呢？','zh',config,AbortSignal.timeout(5000),fetcher,[{role:'user',content:'第二名是谁？'},{role:'assistant',content:'上一轮回答文本不能作为证据。'}],undefined,undefined,'UTC',[],'fast',{},context);
  expect(refreshed.answer).toContain('10.50');expect(refreshed.sources[0].id).toBe('person:2099TEST02:333:average:no-ranks:current');expect(modelCalls).toBe(0);
});
it('refreshes a current ranking instead of reusing the prior year-end value',async()=>{
  const context=makePriorContext();let modelCalls=0;let rankingUrl='';
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    const url=String(input);
    if(url.startsWith(config.baseUrl+'/')) {
      modelCalls++;
      const request=JSON.parse(String(init?.body));
      const payload=JSON.parse(request.messages.find((message:any)=>message.role==='user'&&typeof message.content==='string'&&message.content.startsWith('{')).content);
      expect(payload.question).toBe('第二名现在还是 6.25 秒吗？');
      expect(payload.priorEvidence.observations[0].call.year).toBe(2025);
      expect(decodedEvidence(request).some((item:any)=>item.tool?.tool==='rankings'&&item.data.year===new Date().getUTCFullYear()&&item.data.rows?.[1]?.[1]==='新榜乙')).toBe(true);
      return modelResponse({answerKind:'grounded',answer:'当前排名第二位是新榜乙，成绩为 5.80 秒。 [[rankings]]',sourceIds:['rankings']});
    }
    if(url.startsWith('https://api.cuberoot.me/v1/wca/historical-ranks?')) {
      rankingUrl=url;
      return Response.json({updated:'2026-10-29T00:00:00Z',total:2,rows:[
        {rank:1,name:'新榜甲',wcaId:'2099TEST05',value:560,iso2:'CN',compId:'TESTCOMP1',compName:'测试比赛',compDate:'2026-06-01'},
        {rank:2,name:'新榜乙',wcaId:'2099TEST06',value:580,iso2:'CN',compId:'TESTCOMP1',compName:'测试比赛',compDate:'2026-06-01'},
      ]});
    }
    if(url==='https://api.cuberoot.me/v1/wca/historical-ranks/meta')return Response.json({lastImportedAt:'2026-10-29T00:00:00Z'});
    if(url==='https://static.cuberoot.me/stats/comp_names_zh.json')return Response.json({});
    throw new Error('Unexpected URL '+url);
  });
  const result=await answerSiteQuestion('第二名现在还是 6.25 秒吗？','zh',config,AbortSignal.timeout(5000),fetcher,[{role:'user',content:'显示 2025 年三阶单次排名前三名。'},{role:'assistant',content:'结果见下表。'}],undefined,undefined,'UTC',[],'fast',{},context);
  expect(new URL(rankingUrl).searchParams.get('year')).toBe(String(new Date().getUTCFullYear()));
  expect(result.answer).toContain('新榜乙');expect(result.answer).toContain('5.80');expect(result.sources[0].id).toBe('rankings');expect(modelCalls).toBe(0);
});
it('blocks a stale snapshot answer when the required current read fails',async()=>{
  const context=makePriorContext();let modelCalls=0;
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    const url=String(input);
    if(url.startsWith(config.baseUrl+'/')) {
      modelCalls++;
      return modelResponse({answerKind:'grounded',answer:'第二名現在仍是 6.25 秒。 [[rankings]]',sourceIds:['rankings']});
    }
    if(url==='https://api.cuberoot.me/v1/wca/historical-ranks/meta')return Response.json({lastImportedAt:'2026-10-29T00:00:00Z'});
    if(url.startsWith('https://api.cuberoot.me/v1/wca/historical-ranks?'))throw new Error('synthetic current ranking outage');
    throw new Error('Unexpected URL '+url);
  });
  const result=await answerSiteQuestion('第二名现在还是 6.25 秒吗？','zh',config,AbortSignal.timeout(5000),fetcher,[{role:'user',content:'显示 2025 年三阶单次排名前三名。'}],undefined,undefined,'UTC',[],'fast',{},context);
  expect(result.answer).not.toContain('仍是 6.25');expect(result.answer).toMatch(/无法确认|证据不足/);expect(modelCalls).toBe(0);
});
it('retains the prior result source for non-ordinal contextual follow-ups',async()=>{
  const context=makePriorContext();let calls=0;
  const fetcher=vi.fn<typeof fetch>(async(_input,init)=>{
    const request=JSON.parse(String(init?.body));
    const payload=JSON.parse(request.messages.find((message:any)=>message.role==='user'&&typeof message.content==='string'&&message.content.startsWith('{')).content);
    expect(payload.priorEvidence.observations[0].call.year).toBe(2025);
    const answer={answerKind:'grounded',answer:'刚才表格统计的是 2025 年。',sourceIds:['rankings']};
    calls++;return modelResponse(answer);
  });
  const result=await answerSiteQuestion('刚才那个表统计的哪一年？','zh',config,AbortSignal.timeout(3000),fetcher,[{role:'user',content:'显示 2025 年测试排名。'}],undefined,undefined,'UTC',[],'fast',{},context);
  expect(result.answer).toContain('2025');expect(result.sources[0].id).toBe('rankings');expect(calls).toBe(0);
});
it('renders entry-only answers from verified destinations instead of model-authored URLs',async()=>{
  let calls=0;
  const fetcher=vi.fn<typeof fetch>(async input=>{
    if(String(input).endsWith('/assistant/pages.json'))return Response.json({version:2,updated:'2026-10-10T00:00:00Z',pages:[]});
    return modelResponse(++calls===1?[{tool:'navigation',query:'计时器',kind:'all',pageIds:['timer']}]:{answerKind:'general',answer:'[计时器](https://cuberoot.dev/timer) 支持自动备份',sourceIds:['timer']});
  });
  const result=await answerSiteQuestion('只给我计时器入口链接。','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.answer).not.toMatch(/cuberoot.dev|自动备份/);expect(result.actions?.[0].href).toBe('/timer');expect(calls).toBe(2);
});
it('preserves URLs in independently requested code and writing',async()=>{
  const answer='fetch("https://example.com/data").then(r => r.json())';
  const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer,sourceIds:[]}));
  const result=await answerSiteQuestion('写一个使用我给出的示例地址的 fetch 调用。','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.answer).toBe(answer);expect(fetcher).toHaveBeenCalledTimes(1);
});
it('rebuilds a selected exact destination and deduplicates aliases before checking discarded prose',async()=>{
  let calls=0;
  const fetcher=vi.fn<typeof fetch>(async input=>{
    if(String(input).endsWith('/assistant/pages.json'))return Response.json({version:2,updated:'2026-10-10T00:00:00Z',pages:[]});
    return modelResponse(++calls===1?[{tool:'navigation',query:'计时器',kind:'all',pageIds:['timer']}]:{answerKind:'grounded',answer:'未经验证的自动备份 [[forged]] [计时器](/timer)',sourceIds:['/timer','timer']});
  });
  const result=await answerSiteQuestion('只给我计时器入口链接。','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.answer).not.toMatch(/自动备份|forged/);
  expect(result.sources).toHaveLength(1);expect(result.actions).toEqual([{id:'timer',title:result.sources[0].title,href:'/timer'}]);
  expect(calls).toBe(2);
});
it('associates an exact Markdown destination with its actual returned source',async()=>{
  let calls=0;
  const fetcher=vi.fn<typeof fetch>(async input=>{
    if(String(input).endsWith('/assistant/pages.json'))return Response.json({version:2,updated:'2026-10-10T00:00:00Z',pages:[]});
    return modelResponse(++calls===1?[{tool:'navigation',query:'计时器',kind:'all',pageIds:['timer']}]:{answerKind:'general',answer:'[计时器](/timer)',sourceIds:[]});
  });
  const result=await answerSiteQuestion('只给我计时器入口链接。','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.actions?.[0].href).toBe('/timer');expect(result.sources[0].id).toBe('timer');
});
it.each([
  {answer:'假入口 [[forged]]',sourceIds:['forged']},
  {answer:'[计时器](/timer/unverified)',sourceIds:[]},
])('does not lend a nearby destination to an unverified selection: %j',async draft=>{
  let calls=0;
  const fetcher=vi.fn<typeof fetch>(async input=>{
    if(String(input).endsWith('/assistant/pages.json'))return Response.json({version:2,updated:'2026-10-10T00:00:00Z',pages:[]});
    return modelResponse(++calls===1?[{tool:'navigation',query:'计时器',kind:'all',pageIds:['timer']}]:{answerKind:'general',...draft});
  });
  const result=await answerSiteQuestion('只给我计时器入口链接。','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.sources).toEqual([]);expect(result.actions??[]).toEqual([]);expect(result.answer).not.toMatch(/假入口|unverified/);
});
it('preserves a source access challenge during explicit page prefetch',async()=>{
  const fetcher=vi.fn<typeof fetch>().mockResolvedValue(new Response('',{status:403}));
  await expect(answerSiteQuestion('请根据页面资料说明计时器。','zh',config,AbortSignal.timeout(3000),fetcher)).rejects.toMatchObject({code:'source_verification_required'});
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it('does not substitute navigation for an explicitly required but unavailable page',async()=>{
  let calls=0;
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    if(String(input).endsWith('/assistant/pages.json'))return new Response('',{status:404});
    calls++;const body=JSON.parse(String(init?.body));
    if(calls===2)expect(body.tools).toBeUndefined();
    return modelResponse({answerKind:'general',answer:'当前页面资料无法取得，无法确认具体步骤。',sourceIds:[]});
  });
  const result=await answerSiteQuestion('请根据页面资料说明计时器。','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.answer).toContain('无法确认');expect(calls).toBe(2);expect(fetcher).toHaveBeenCalledTimes(3);
});

it('accepts a retrieved glossary title with an empty body without demanding unrelated page evidence',async()=>{
  const fetcher=vi.fn<typeof fetch>(async input=>{
    if(String(input).endsWith('/wiki/terms'))return Response.json({sections:[{entries:[{id:219,head:'F2L (First Two Layers) 前两层',headEn:'F2L (First Two Layers)',headZh:'前两层',body:''}]}]});
    if(String(input).startsWith(config.baseUrl)) {
      const count=fetcher.mock.calls.filter(([url])=>String(url).startsWith(config.baseUrl)).length;
      return count===1 ? modelResponse([{tool:'glossary',query:'F2L'}]) : modelResponse({answerKind:'grounded',answer:'F2L 指前两层。 [[wiki:219]]',sourceIds:['wiki:219']});
    }
    throw new Error('Unexpected resource '+String(input));
  });
  const result=await answerSiteQuestion('请查站内百科核对 F2L 的含义，一句话并附来源；不要沿用之前的说法。','zh',config,AbortSignal.timeout(5000),fetcher);
  expect(result.answer).toContain('前两层');
  expect(result.sources).toMatchObject([{id:'wiki:219',read:true}]);
  expect(fetcher.mock.calls.filter(([url])=>String(url).startsWith(config.baseUrl))).toHaveLength(2);
  expect(fetcher.mock.calls.some(([url])=>String(url).includes('/assistant/pages'))).toBe(false);
});

it.each([false,true])('buffers a bounded plan and repairs an over-budget allocation only once: %s',async stillInvalid=>{
  const bad='1. 静态观察（6分钟）：只看角块。\n2. 观察复盘（6分钟）：只看棱块。';
  const good='1. 静态观察（3分钟）：只看角块。\n2. 观察复盘（3分钟）：只看棱块。';
  const streamed=(answer:string)=>new Response('data: '+JSON.stringify({id:'test',object:'chat.completion.chunk',created:1,model:'test',choices:[{index:0,delta:{role:'assistant',content:JSON.stringify({answerKind:'general',answer,sourceIds:[]})},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}});
  const fetcher=vi.fn<typeof fetch>()
    .mockResolvedValueOnce(streamed(bad))
    .mockResolvedValueOnce(streamed(stillInvalid?bad:good));
  const emit=vi.fn();
  const task=answerSiteQuestion('安排两项静态观察练习，总时长最多6分钟。','zh',config,AbortSignal.timeout(5000),fetcher,[],undefined,emit);
  if(stillInvalid)await expect(task).rejects.toMatchObject({code:'model_output_invalid'});
  else expect((await task).answer).toBe(good);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(emit.mock.calls.some(([event])=>event.type==='answer'&&event.answer?.includes('6分钟'))).toBe(false);
});

it.each([
  ['我目前所有项目中最快的单次成绩是多少？', '二阶单次最快，2.37 秒。', []],
  ['What is my fastest average?', '2×2 has the fastest average at 3.48 seconds.', []],
  ['哪个项目的成绩最快？', '二阶单次最快，2.37 秒。', ['查看我的 WCA 成绩']],
  ['那平均呢？', '二阶平均最快，3.48 秒。', ['我的哪个项目单次最快？']],
  ['我的单次和平均分别哪个项目最快？', '二阶单次最快，2.37 秒。 二阶平均最快，3.48 秒。', []],
] as const)('derives the fastest personal best from the returned row: %s', async (question, expected, previous) => {
  const lang = question.startsWith('What') ? 'en' : 'zh';
  const fetcher = vi.fn<typeof fetch>(async url => {
    if (String(url).endsWith('/meta')) return Response.json({lastImportedAt:'2026-12-01'});
    expect(String(url)).toContain('/wca/person-page?wcaId=2019LIUZ14');
    const pb = (single:number, average:number) => ({single:{best:single,world_rank:1},average:{best:average,world_rank:2}});
    return Response.json({profile:{person:{name:'Zezhen Liu (刘泽震)'},personal_records:{
      '333':pb(750,803), '222':pb(237,348), '444':pb(3744,4317), '333oh':pb(1582,1834), pyram:pb(551,935),
    }}});
  });
  const history = previous.flatMap(content => [{role:'user' as const,content},{role:'assistant' as const,content:'三阶（222）的 2.37 秒。'}]);
  const reply = await answerSiteQuestion(question,lang,config,AbortSignal.timeout(5000),fetcher,history,'2019LIUZ14');
  expect(reply.answer).toBe(expected+' [[person:2019LIUZ14]]');
  expect(reply.artifacts?.[0]).toMatchObject({kind:'table', rows:expect.arrayContaining([
    [lang==='zh'?'二阶':'2×2','2.37','1','3.48','2'],[lang==='zh'?'三阶':'3×3','7.50','1','8.03','2'],
  ])});
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('ties event names to the requested metric, ignoring ranks, failures and incompatible units', () => {
  const columns = ['项目','世界排名','平均','单次'];
  const rows = [
    ['四阶','1','1:02.00','1:00.01'],['三阶','5','5.20','3.12'],['二阶','8','DNF','3.12'],
    ['最少步','1','2.00','1'],['多盲','1','—','1/1 1:20'],['金字塔','3','3.95','DNS'],
  ];
  expect(fastestPbSummary(columns, rows, ['single','average'], 'zh')).toBe('三阶、二阶并列单次最快，3.12 秒。 金字塔平均最快，3.95 秒。');
  expect(fastestPbSummary(columns, rows.slice(0,1), ['single'], 'zh')).toBe('四阶单次最快，1:00.01。');
  expect(fastestPbSummary(columns, rows.slice(3,5), ['single'], 'zh')).toBe('表中没有有效的计时项目单次成绩。');
  expect(fastestPbSummary(columns, [['二阶','1','2.99','???']], ['single'], 'zh')).toBeUndefined();
});

it('reads the displayed event cell even when earlier prose names another event', () => {
  const quoted = '三阶（222）的 2.37 秒。\n|项目|单次|平均|\n|---|---|---|\n|三阶|7.50|8.03|\n|二阶|2.37|3.48|';
  expect(quotedTableReply('表中哪个项目单次最快？', quoted)).toBe('二阶单次最快，2.37 秒。');
});

it.each(['我今年的单次最快是多少？','我的三阶单次最快是多少？','我练习时最快的一把是多少？','告诉我哪个项目最快？','我哪个项目最快，世界排名多少？'])('does not broaden a scoped query into an all-event personal best: %s', question => {
  expect(ownFastestPbMetrics(question, [])).toBeUndefined();
});
