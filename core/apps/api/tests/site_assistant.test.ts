import { SITE_ASSISTANT_ANSWER_MAX_LENGTH, SITE_ASSISTANT_BODY_BYTES, SITE_ASSISTANT_QUESTION_MAX_LENGTH } from '@cuberoot/shared/site-assistant';
import { modelResponse, wireEvidence } from './fixtures/site_assistant_model.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSiteAssistantRoutes as createRoutes } from '../src/routes/site_assistant.js';
import { answerSiteQuestion, assistantConfig, pageText, requestedAssistantLimit } from '../src/utils/site_assistant.js';
import { beginnerLessonAnswer } from '../src/utils/site_assistant_cubing_help.js';
import { cubeAgentConfig } from '../src/utils/cube_agents.js';
import { runAnalysisQuery } from '../src/utils/site_assistant_analysis_db.js';
import { findAssistantPeople } from '../src/utils/site_assistant_people.js';
vi.mock('../src/utils/site_assistant_analysis_db.js',async importOriginal=>({...(await importOriginal<object>()),runAnalysisQuery:vi.fn()}));
vi.mock(import('../src/utils/site_assistant_people.js'),async original=>({
  ...await original(),
  findAssistantPeople:vi.fn(async(query:string)=>query==='Max Park'?[{wcaId:'2012PARK03',name:'Max Park',country:'USA',match:'exact'}]:[])}));

const createSiteAssistantRoutes = (deps: Omit<Parameters<typeof createRoutes>[0], 'reserve' | 'authenticate'> & { reserve?: () => Promise<{ allowed: boolean; retryAfter: number }> }) => createRoutes({ authenticate: async () => ({ uid: 1, wcaId: '2017YANR02' }), reserve: async () => ({ allowed: true, retryAfter: 60 }), ...deps });

const config = { key: 'test-secret', baseUrl: 'https://model.example/v1', model: 'qwen3.8-flash' };
beforeEach(()=>{vi.spyOn(console,'log').mockImplementation(()=>{});vi.spyOn(console,'warn').mockImplementation(()=>{});});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllEnvs();vi.useRealTimers();});

const ask = () => new Request('https://api.example/site-assistant', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Real-IP': '127.0.0.1' },
  body: JSON.stringify({ question: '怎么数帧？', lang: 'zh' }),
});

it('reads a fixed year and host without reserving a model turn or accepting arbitrary prompts',async()=>{
  const source={id:'catalog',title:'目录',href:'/wca/comp',read:true,statistics:{basis:'按开赛年份',
    competitionCount:{host:'_Asia',region:'亚洲',period:'2025 年',total:471,from:'2025-01-01',before:'2026-01-01'}}};
  const answer=vi.fn<typeof answerSiteQuestion>().mockResolvedValue({answer:'471 场',sources:[source]});
  const reserve=vi.fn();
  const api=createSiteAssistantRoutes({answer,reserve,config:()=>config,now:()=>0});
  const get=(place:string,year=2025)=>api.request('/site-assistant/competition-count?'+new URLSearchParams({place,year:String(year),lang:'zh'}));
  expect((await get('invalid')).status).toBe(400);
  expect((await get('亚洲',20000)).status).toBe(400);
  expect(answer).not.toHaveBeenCalled();
  const response=await get('亚洲');
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({answer:'471 场',sources:[source]});
  expect(answer.mock.calls[0].slice(0,3)).toEqual(['2025 年亚洲有多少场 WCA 比赛？','zh',null]);
  expect((await get('欧洲')).status).toBe(503);
  expect(reserve).not.toHaveBeenCalled();
});

describe('site assistant grounding', () => {
  it.each([
    ['我该如何复原一颗三阶魔方？', 'zh', 'structure&section=overview', '先做小花和白十字'],
    ['三阶魔方怎么还原？', 'zh', 'structure&section=overview', '凑齐四格白色'],
    ['How do I solve a 3×3 cube?', 'en', 'structure&section=overview', 'Solve it layer by layer'],
    ['我一个面都不会拼，第一步干什么？', 'zh', 'structure&section=overview', '只有两种颜色'],
    ['三阶魔方的小花怎么做？', 'zh', 'daisy&section=overview', '黄心四周有四格白色'],
    ['我已经做好小花了，接下来呢？', 'zh', 'cross&section=white-edge', '对准同色中心'],
    ['我还没做完小花，下一步怎么做？', 'zh', 'daisy&section=overview', '黄心四周有四格白色'],
    ['白十字做好了，下一步呢？', 'zh', 'corners&section=overview', '四条白棱'],
    ['白色已经拼满了，为什么又让我重来？', 'zh', 'corners&section=overview', '每排都和本面中心同色'],
    ['三阶魔方的白十字怎么做？', 'zh', 'cross&section=white-edge', '有没有四片白色花瓣'],
    ['`R′` 怎么拧？', 'zh', 'structure&section=notation', '正对右面看'],
    ['U2怎么转？', 'zh', 'structure&section=notation', '只把这一层转半圈'],
    ['我刚才拧错一步怎么办？', 'zh', 'structure&section=notation', '哪一层动了'],
    ['How do I make the daisy on a 3×3 cube?', 'en', 'daisy&section=overview', 'yellow center'],
    ['只给我白十字教程的链接', 'zh', 'cross&section=white-edge', '三阶层先法 白棱归位'],
  ] as const)('answers a beginner question with the exact LBL lesson: %s', async (question, lang, destination, cue) => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await answerSiteQuestion(question, lang, config, AbortSignal.timeout(5000), fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.answer).toContain(cue);
    expect(result.actions).toMatchObject([{ href: `/tutorial/lbl?step=${destination}` }]);
    expect(result.sources).toMatchObject([{ ...result.actions![0], read: false }]);
  });

  it.each([
    '请写约 350 字的中文短文，给刚入门的魔方玩家讲如何保持练习习惯。只输出正文。',
    '四阶魔方白十字怎么做？', '不要链接，白十字怎么做？', '白十字怎么拼，顺便查一下世界纪录', "r'怎么拧？",
  ])('leaves unrelated or explicitly constrained requests to the normal assistant: %s', question => {
    expect(beginnerLessonAnswer(question, 'zh', false)).toBeUndefined();
  });

  it.each(['魔方根', '魔方根？', 'CubeRoot', 'cuberoot', 'Cube Root', '魔方根CubeRoot', 'cuberoot.me'])('recognizes the site identity before speculative person lookup: %s',async question=>{
    vi.mocked(findAssistantPeople).mockClear();
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'魔方根就是 CubeRoot，也是站长的个人 IP。我是本站的聊天助手。',sourceIds:[]}));
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher);
    expect(findAssistantPeople).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(String(fetcher.mock.calls[0][0])).toBe(config.baseUrl+'/chat/completions');
    const system=JSON.parse(String(fetcher.mock.calls[0][1]?.body)).messages[0].content;
    expect(system).toContain('Its Chinese name is 魔方根 and its English name is CubeRoot');
    expect(system).toContain("site owner's personal creator identity");
    expect(result).toMatchObject({sources:[],artifacts:[]});
  });
  it('returns selectable replies for an ambiguous general question', async () => {
    const choices = ['按速度比较','按稳定性比较'];
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'你想比较哪个方面？',sourceIds:[],clarificationChoices:choices}));
    const result = await answerSiteQuestion('帮我选个比较的角度','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.clarificationOptions,JSON.stringify(result)).toEqual(choices.map(label=>({label,reply:label})));
  });
  it('asks for a decision before planning and reorders model replies using the stated goal',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'想要哪种活动？',
      needsClarification:true,sourceIds:[],clarificationChoices:['魔方表演','破冰游戏','破冰游戏。','自行输入']}));
    const result=await answerSiteQuestion('魔方社希望大家认识彼此，先让我挑一个活动方向。','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.clarificationOptions).toEqual([{label:'破冰游戏',reply:'破冰游戏',recommended:true},{label:'魔方表演',reply:'魔方表演'}]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const body=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(body.tools?.length??0).toBe(0);
  });
  it('renders an editable choice when the model requests a detail without supplying alternatives',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'需要知道你的比较标准。',needsClarification:true,sourceIds:[]}));
    const result=await answerSiteQuestion('帮我选个比较的角度','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.clarificationOptions?.some(o=>o.compose)).toBe(true);
  });
  it('keeps trusted site identity available when history contains an incorrect denial',async()=>{
    vi.mocked(findAssistantPeople).mockClear();
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'刚才说错了，魔方根就是本站 CubeRoot。',sourceIds:[]}));
    await answerSiteQuestion('你连魔方根都不知道？','zh',config,AbortSignal.timeout(5000),fetcher,[
      {role:'user',content:'魔方根'},
      {role:'assistant',content:'站内没有名为魔方根的页面或工具。'},
    ]);
    expect(findAssistantPeople).not.toHaveBeenCalled();
    const system=JSON.parse(String(fetcher.mock.calls[0][1]?.body)).messages[0].content;
    expect(system).toContain('If an earlier assistant reply got this identity wrong, correct it briefly');
    expect(system).toContain('does not establish the visitor as the owner');
  });
  it('asks before reading a profile even for one phonetic candidate',async()=>{
    vi.mocked(findAssistantPeople).mockResolvedValueOnce([{wcaId:'2012MAZH01',name:'Zhiyuan Ma (马志远)',country:'China',match:'pinyin'}]);
    const fetcher=vi.fn<typeof fetch>();
    const result=await answerSiteQuestion('马致远','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.clarificationOptions).toMatchObject([{reply:'2012MAZH01'}]);
  });
  it('lists equally strong candidates without fetching or inventing one person\'s results',async()=>{
    vi.mocked(findAssistantPeople).mockResolvedValueOnce([
      {wcaId:'2012MAZH01',name:'Zhiyuan Ma (马志远)',country:'China',match:'pinyin'},
      {wcaId:'2013MAZH01',name:'Zhiyuan Ma (马智远)',country:'China',match:'pinyin'},
    ]);
    const fetcher=vi.fn<typeof fetch>();
    const result=await answerSiteQuestion('ma zhi yuan','en',config,AbortSignal.timeout(5000),fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.sources).toHaveLength(2);
    expect(result.clarificationOptions?.map(option=>option.reply)).toEqual(['2012MAZH01','2013MAZH01']);
    expect(result.answer).toContain('Choose one');
  });
  it('respects an explicit non-cubing subject in recent conversation',async()=>{
    vi.mocked(findAssistantPeople).mockClear();
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'马致远的散曲。'}));
    const result=await answerSiteQuestion('马致远','zh',config,AbortSignal.timeout(5000),fetcher,[{role:'user',content:'接下来介绍我提到的元代散曲作家的作品。'}]);
    expect(findAssistantPeople).not.toHaveBeenCalled();
    expect(result.answer).toBe('马致远的散曲。');
  });
  it('answers a standalone greeting without querying a database or model',async()=>{
    const fetcher=vi.fn<typeof fetch>();
    const result=await answerSiteQuestion('你好','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toContain('你好');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('keeps ordinary conversation available when a speculative name lookup fails',async()=>{
    vi.mocked(findAssistantPeople).mockRejectedValueOnce(new Error('public data unavailable'));
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'你好！'}));
    const result=await answerSiteQuestion('Greetings','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result).toMatchObject({answer:'你好！',sources:[],artifacts:[]});
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('bounds a stalled speculative lookup without waiting for the database to recover',async()=>{
    const lookupDeadline=new AbortController();
    vi.spyOn(AbortSignal,'timeout').mockReturnValue(lookupDeadline.signal);
    vi.mocked(findAssistantPeople).mockClear().mockImplementationOnce(()=>new Promise(()=>{}));
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'Hello!'}));
    const pending=answerSiteQuestion('Greetings','en',config,new AbortController().signal,fetcher);
    await vi.waitFor(()=>expect(findAssistantPeople).toHaveBeenCalledTimes(1));
    lookupDeadline.abort();
    expect(await pending).toMatchObject({answer:'Hello!',sources:[],artifacts:[]});
  });
  it('supplies the configured model identity without exposing provider credentials',async()=>{
    const model=vi.fn().mockResolvedValue(modelResponse({answer:'The configured model is fixture.',sourceIds:[]}));
    await answerSiteQuestion('What model are you?','en',config,AbortSignal.timeout(5000),withCatalog(model));
    const body=JSON.parse(String(model.mock.calls[0][1]?.body));
    expect(JSON.parse(body.messages[1].content).runtime.model).toBe(config.model);
    expect(body.messages[1].content).not.toContain(config.key);
    expect(model).toHaveBeenCalledTimes(1);
    expect(body.messages[0].content).not.toContain('pages {query:');
    expect(body.tools.find((tool:any)=>tool.function.name==='pages').function.description).toContain('Default user searches exclude /dev');
  });
  it('withholds an unapproved conflicting table even if the final draft cites it',async()=>{
    vi.mocked(runAnalysisQuery).mockReset().mockResolvedValue({sources:[{id:'analysis:wrong',title:'Wrong',href:'/wca/results',read:true}],artifacts:[{kind:'table',title:'Wrong',columns:['Competitions'],rows:[['178']]}],evidence:{columns:[{countMeasure:'results'}],rows:[['178']]}});
    const model=vi.fn().mockResolvedValueOnce(modelResponse({calls:[{tool:'analysis_schema',datasets:['results']},{tool:'analysis_query',title:'Wrong',description:'Count',query:{}}]}))
      .mockResolvedValueOnce(modelResponse({answer:'178 competitions',sourceIds:['analysis:wrong']}))
      .mockResolvedValueOnce(modelResponse({answer:'178 competitions',sourceIds:['analysis:wrong'],reviewedSourceIds:[]}));
    const result=await answerSiteQuestion('Count my competitions','en',config,AbortSignal.timeout(5000),withCatalog(model));
    expect(result.artifacts).toEqual([]);expect(result.sources).toEqual([]);expect(result.answer).not.toContain('178');
  });
  it('preserves a reviewed evidence gap without displaying rejected calculations',async()=>{
    vi.mocked(runAnalysisQuery).mockReset().mockResolvedValue({sources:[{id:'analysis:wrong',title:'Wrong',href:'/wca/results',read:true}],artifacts:[{kind:'table',title:'Wrong',columns:['Count'],rows:[['178']]}],evidence:{rows:[['178']]}});
    const model=vi.fn().mockResolvedValueOnce(modelResponse({calls:[{tool:'analysis_schema',datasets:['results']},{tool:'analysis_query',title:'Wrong',description:'Count',query:{}}]}))
      .mockResolvedValueOnce(modelResponse({answer:'The available imported results cannot verify an event that just happened.',sourceIds:[],reviewedSourceIds:[]}));
    const result=await answerSiteQuestion('Was a record broken just now?','en',config,AbortSignal.timeout(5000),withCatalog(model));
    expect(result.artifacts).toEqual([]);expect(result.sources).toEqual([]);
    expect(result.answer).toBe('The available imported results cannot verify an event that just happened.');
  });
  it.each([

    ['解释一下光合作用', '光合作用把光能转化为化学能。'],
    ['Translate this sentence into English: 今天的天气很好。', 'The weather is nice today.'],
    ['帮我写一封给老师的感谢信', '老师您好：谢谢您一直以来的耐心指导。'],
    ['为什么练习要分散到每天，而不是一次练很久？', '分散练习有助于在反复提取和休息之间巩固学习。'],
  ])('answers ordinary conversation without a statistics/RAG dependency: %s',async(question,answer)=>{
    const fetcher=vi.fn<typeof fetch>(async input=>{
      expect(String(input)).toBe(config.baseUrl+'/chat/completions');
      return modelResponse({answerKind:'general',answer});
    });
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({answer,sources:[],artifacts:[]});
    const request=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(request.messages[0].content).not.toContain('Never answer factual questions from training memory');
    expect(request.messages[0].content).not.toContain('For unrelated requests explain the cubing/site scope');
  });
  it('keeps a substantive general explanation when recommending an optional verified page',async()=>{
    const explanation='CFOP 包括十字、前两层、顶层朝向和顶层排列。'.repeat(14);
    const model=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'navigation',query:'OLL',kind:'algorithms'}]}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:explanation,sourceIds:['alg:3x3:oll']}));
    const fetcher:typeof fetch=(url,init)=>String(url).endsWith('/assistant/pages.json')?Promise.resolve(Response.json({pages:[]})):model(url,init);
    const result=await answerSiteQuestion('解释 CFOP，然后给我一个 OLL 公式库入口','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(model).toHaveBeenCalledTimes(2);
    expect(result.answer).toContain(explanation);
    expect(result.sources).toEqual([{id:'alg:3x3:oll',title:'三阶OLL公式',href:'/alg/3x3/oll',read:false}]);
    expect(result.actions?.map(action=>action.href)).toEqual(['/alg/3x3/oll']);
  });
  it('does not promote unused retrieved sources into citations on a general answer',async()=>{
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'glossary',query:'CFOP'}]}))
      .mockResolvedValueOnce(Response.json({sections:[{entries:[{id:92,headEn:'CFOP',bodyEn:'A solving method.'}]}]}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:'A separate general explanation.',sourceIds:['invented']}));
    const result=await answerSiteQuestion('Explain this general concept.','en',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toBe('A separate general explanation.');
    expect(result.sources).toEqual([]);
    expect(result.actions).toEqual([]);
  });
  it('repairs an oversized writing response into a complete continuation part instead of slicing it',async()=>{
    const part='第一部分：从问题开始。\n\n'+'先确定读者和目标，再逐步展开。'.repeat(150)+'\n\n这一部分先写到这里。下一部分介绍具体练习，回复“继续”即可。';
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:'长'.repeat(SITE_ASSISTANT_ANSWER_MAX_LENGTH+1)}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:part}));
    const result=await answerSiteQuestion('写一篇两万字的学习指南。','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.answer).toBe(part);
    const initial=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    const repaired=JSON.parse(String(fetcher.mock.calls[1][1]?.body));
    expect(initial.messages[0].content).toContain(`at most ${SITE_ASSISTANT_ANSWER_MAX_LENGTH} characters`);
    expect(repaired.messages.at(-1).content).toContain(`at most ${SITE_ASSISTANT_ANSWER_MAX_LENGTH} characters`);
    expect(repaired.messages.at(-1).content).toContain('first complete part');
    expect(repaired.messages.at(-1).content).toContain('Do not claim the full requested length');
  });
  it('preserves a valid full-length answer without overflowing the budget when adding citations',async()=>{
    const ending='完整结尾。';
    const answer='文'.repeat(SITE_ASSISTANT_ANSWER_MAX_LENGTH-ending.length)+ending;
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'glossary',query:'CFOP'}]}))
      .mockResolvedValueOnce(Response.json({sections:[{entries:[{id:92,headEn:'CFOP',bodyEn:'A solving method.'}]}]}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer,sourceIds:['wiki:92']}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer,sourceIds:['wiki:92']}));
    const result=await answerSiteQuestion('解释相关概念并附上来源。','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toBe(answer);
    expect(result.answer.length).toBe(SITE_ASSISTANT_ANSWER_MAX_LENGTH);
    expect(result.sources.map(source=>source.id)).toEqual(['wiki:92']);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it('repairs invented provenance on a retrieved factual answer without citing all available sources',async()=>{
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'glossary',query:'CFOP'}]}))
      .mockResolvedValueOnce(Response.json({sections:[{entries:[{id:92,headEn:'CFOP',bodyEn:'A solving method.'}]}]}))
      .mockResolvedValueOnce(modelResponse({answerKind:'grounded',answer:'The source says this.',sourceIds:['invented']}))
      .mockResolvedValueOnce(modelResponse({answerKind:'grounded',answer:'CFOP is a solving method.',sourceIds:['wiki:92']}));
    const result=await answerSiteQuestion('What does the glossary say about CFOP?','en',config,AbortSignal.timeout(5000),fetcher);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(result.answer).toBe('CFOP is a solving method. [[wiki:92]]');
    expect(result.sources.map(source=>source.id)).toEqual(['wiki:92']);
    expect(JSON.parse(String(fetcher.mock.calls[3][1]?.body)).messages.at(-1).content).toContain('Repair the answer citations');
  });
  it.each(['auto','fast','deep'] as const)('honors %s thinking when the model requests deliberate reasoning',async mode=>{
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'deliberate'}]}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:'The argument follows from these assumptions.'}));
    const result=await answerSiteQuestion('Work through this comparison carefully.','en',{...config,baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],mode);
    expect(result.answer).toBe('The argument follows from these assumptions.');
    const bodies=fetcher.mock.calls.map(([,init])=>JSON.parse(String(init?.body)));
    expect(bodies[0].thinking.type).toBe(mode==='deep'?'enabled':'disabled');
    expect(bodies[1].thinking.type).toBe(mode==='fast'?'disabled':'enabled');
    expect(bodies[1].max_tokens).toBe(mode==='fast'?4096:16384);
    expect(result.sources).toEqual([]);
    expect(bodies.every(body=>body.messages.every((message:{content?:string})=>!message.content?.includes('private-reasoning-')))).toBe(true);
  });
  it('requires schema discovery and retries a failed analysis without treating the failure as evidence',async()=>{
    const call={tool:'analysis_query',title:'Monthly competitions',description:'Distinct competition IDs by month',query:{}};
    vi.mocked(runAnalysisQuery).mockReset()
      .mockResolvedValueOnce({sources:[],artifacts:[],evidence:{error:'Correct the grouping',notEvidence:true}})
      .mockResolvedValueOnce({sources:[{id:'analysis:test',title:call.title,href:'/wca/results',read:true}],artifacts:[{kind:'table',title:call.title,columns:['Count'],rows:[['2']]}],evidence:{rows:[['2']]}});
    const model=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[call]}))
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'analysis_schema',datasets:['results']},call]}))
      .mockResolvedValueOnce(modelResponse({calls:[call]}))
      .mockResolvedValueOnce(modelResponse({answer:'Computed from the imported results.',sourceIds:['analysis:test'],reviewedSourceIds:['analysis:test']}));
    const answer=await answerSiteQuestion('Compare my competition counts by month','en',config,AbortSignal.timeout(5000),withCatalog(model),[],'2017YANR02');
    expect(runAnalysisQuery).toHaveBeenCalledTimes(2);
    expect(vi.mocked(runAnalysisQuery).mock.calls[0][3]).toEqual(new Set(['2017YANR02']));
    expect(JSON.stringify(JSON.parse(String(model.mock.calls[1][1]?.body)).messages)).toContain('Call analysis_schema');
    const repair=JSON.parse(String(model.mock.calls[2][1]?.body));
    expect(JSON.stringify(repair.messages)).toContain('Correct the grouping');
    expect(repair.max_tokens).toBe(4096);
    expect(answer.artifacts).toHaveLength(1);expect(answer.sources.map(s=>s.id)).toEqual(['analysis:test']);
  });
  it('checks computed data independently of prior prose and retrieves the missing derived measure',async()=>{
    const call={tool:'analysis_query',title:'Monthly comparison',description:'Counts and differences',query:{}};
    vi.mocked(runAnalysisQuery).mockReset()
      .mockResolvedValueOnce({sources:[{id:'analysis:counts',title:'Counts',href:'/wca/results',read:true}],artifacts:[{kind:'table',title:'Counts',columns:['Month','Count'],rows:[['1','1'],['2','1']]}],evidence:{rows:[['1','1'],['2','1']]}})
      .mockResolvedValueOnce({sources:[{id:'analysis:complete',title:call.title,href:'/wca/results',read:true}],artifacts:[{kind:'table',title:call.title,columns:['Month','Count','Difference'],rows:[['1','1','—'],['2','1','0']]}],evidence:{rows:[['1','1','—'],['2','1','0']]}});
    const model=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'analysis_schema',datasets:['results']}]}))
      .mockResolvedValueOnce(modelResponse({calls:[call]}))
      .mockResolvedValueOnce(modelResponse({calls:[{...call,query:{corrected:true}}]}))
      .mockResolvedValueOnce(modelResponse({answer:'Computed counts and differences are below.',sourceIds:['analysis:complete'],reviewedSourceIds:['analysis:complete']}));
    const result=await answerSiteQuestion('Compare monthly counts and differences','en',config,AbortSignal.timeout(5000),withCatalog(model),[
      {role:'user',content:'What was the earlier monthly comparison?'},
      {role:'assistant',content:'Both months have no predecessor.'},
    ]);
    const review=JSON.parse(String(model.mock.calls[2][1]?.body));
    const context=review.messages.filter((message:any)=>message.role==='user').flatMap((message:any)=>{try{return [JSON.parse(message.content)];}catch{return [];}}).find((value:any)=>value.question);
    expect(context.draftAnswer).toBeUndefined();
    expect(JSON.stringify(review.messages)).not.toContain('Both months have no predecessor.');
    expect(review.messages[0].content).toContain('Every requested calculated measure');
    expect(review.messages.at(-1)).toMatchObject({role:'user'});
    expect(review.messages.at(-1).content).toContain('Every requested calculated measure');
    expect(runAnalysisQuery).toHaveBeenCalledTimes(2);
    expect(result.artifacts).toEqual([{kind:'table',title:call.title,columns:['Month','Count','Difference'],rows:[['1','1','—'],['2','1','0']]}]);
    expect(result.answer).not.toContain('no predecessor');
  });
  it('marks partial calculation after an unrecovered query failure even if the model claims completion',async()=>{
    const call={tool:'analysis_query',title:'Comparison',description:'Counts and change',query:{step:1}};
    vi.mocked(runAnalysisQuery).mockReset()
      .mockResolvedValueOnce({sources:[{id:'analysis:partial',title:'Counts',href:'/wca/results',read:true}],factualSummary:'Computed results.',artifacts:[{kind:'table',title:'Counts',columns:['Count'],rows:[['1']]}],evidence:{rows:[['1']]}})
      .mockResolvedValueOnce({sources:[],artifacts:[],evidence:{error:'Invalid comparison',notEvidence:true}});
    const model=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'analysis_schema',datasets:['results']}]}))
      .mockResolvedValueOnce(modelResponse({calls:[call]}))
      .mockResolvedValueOnce(modelResponse({calls:[{...call,query:{step:2}}]}))
      .mockResolvedValueOnce(modelResponse({answer:'All measures are complete.',sourceIds:['analysis:partial'],reviewedSourceIds:['analysis:partial']}));
    const result=await answerSiteQuestion('Compare the counts and changes','en',config,AbortSignal.timeout(5000),withCatalog(model));
    expect(result.answer).toContain('Some calculations could not be completed');
    expect(result.answer).not.toContain('All measures are complete');
    expect(result.artifacts).toHaveLength(1);
  });
  it('passes visitor-local time to every model round and applies the resolved competition interval',async()=>{
    vi.useFakeTimers();vi.setSystemTime(new Date('2027-01-01T01:00:00Z'));
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      if(String(input).endsWith('/comp_names_zh.json'))return Response.json({});
      if(String(input).endsWith('/all_upcoming_comps.json'))return Response.json([
        {id:'InWeek',name:'In Week 2027',city:'City',country:'US',start_date:'2027-01-04',end_date:'2027-01-04'},
        {id:'Later',name:'Later 2027',city:'City',country:'US',start_date:'2027-01-15',end_date:'2027-01-15'},
      ]);
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(count===1?{calls:[{tool:'competitions',query:'',upcoming:true}]}:{answer:'找到这场比赛。',sourceIds:['comp:InWeek']});
    });
    const result=await answerSiteQuestion('下周有哪些比赛？','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher),[],undefined,undefined,'America/Los_Angeles');
    const requests=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).map(([,options])=>JSON.parse(String(options?.body)));
    for(const request of requests)expect(JSON.parse(request.messages[1].content)).toMatchObject({now:'2026-12-31',timeContext:{today:'2026-12-31',timeZone:'America/Los_Angeles',periods:[{start:'2027-01-04',end:'2027-01-10'}]}});
    expect(result.sources.map(s=>s.id)).toEqual(['comp:InWeek']);
    expect(result.artifacts?.[0]).toMatchObject({rows:[['In Week','City','2027-01-04']]});
  });
  it('passes the validated browser time zone through the authenticated route',async()=>{
    const answer=vi.fn<typeof answerSiteQuestion>().mockResolvedValue({answer:'OK',sources:[]});
    const routes=createSiteAssistantRoutes({answer,config:()=>config,now:()=>0});
    const response=await routes.request('/site-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:'明天有哪些比赛？',lang:'zh',timeZone:'America/Los_Angeles'})});
    expect(response.status).toBe(200);
    expect(answer.mock.calls[0][8]).toBe('America/Los_Angeles');
    const invalid=await routes.request('/site-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:'明天',lang:'zh',timeZone:'invalid'})});
    expect(invalid.status).toBe(400);
  });
  it.each(['WC2025、WC 2023 的日期是什么？','2025年和2023年世锦赛是什么时间？','When were WC2025 and WC 2023 held?'])('answers championship dates from competition records: %s',async question=>{
    const fetcher=vi.fn(async(input:RequestInfo|URL)=>{
      const url=String(input);
      if(url.endsWith('/comp_names_zh.json'))return Response.json({});
      if(url.endsWith('/all_upcoming_comps.json'))return Response.json([]);
      if(url.endsWith('/all_past_comps.json'))return Response.json([
        {id:'WC2025',name:'World Championship 2025',city:'Seattle',country:'US',start_date:'2025-07-03',end_date:'2025-07-06'},
        {id:'WC2023',name:'World Championship 2023',city:'Incheon',country:'KR',start_date:'2023-08-12',end_date:'2023-08-15'},
        {id:'Seattle2025',name:'Seattle 2025',city:'Seattle',country:'US',start_date:'2025-01-01',end_date:'2025-01-01'},
      ]);
      throw new Error(`Unexpected request: ${url}`);
    });
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toBe('世锦赛日期（2 届）');
    expect(result.sources.map(s=>s.id)).toEqual(['comp:WC2025','comp:WC2023']);
    expect(result.actions).toBeUndefined();
    expect(result.artifacts[0]).toMatchObject({links:['/wca/comp/WC2025','/wca/comp/WC2023'],columnKinds:['text','text','country','date']});
  });
  it('includes the earliest championship and does not manufacture missing editions',async()=>{
    const fetcher=vi.fn(async(input:RequestInfo|URL)=>Response.json(String(input).endsWith('/all_past_comps.json') ? [
      {id:'WC1982',name:"Rubik's Cube World Championship 1982",city:'Budapest',country:'HU',start_date:'1982-06-05',end_date:'1982-06-05'},
    ] : String(input).endsWith('/comp_names_zh.json') ? {} : []));
    const all=await answerSiteQuestion('历年世锦赛的日期是什么？','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(all.answer).toBe('世锦赛日期（1 届） 匈牙利');
    expect(all.artifacts[0]).toMatchObject({rows:[['鲁比克世界锦标赛','布达佩斯','1982-06-05']]});
    const missing=await answerSiteQuestion('WC2021 的日期是什么？','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(missing.answer).toContain('未找到 2021 年世锦赛的日期');
    expect(missing.sources).toEqual([]);
  });
  it.each(['WC 2027','2027年世锦赛的相关信息','世锦赛 2027 在哪办','明年世锦赛在哪里办','Where will next year\'s World Championship be held?'])('reads the official announcement summary before treating %s as a missing competition',async question=>{
    vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-02T12:00:00Z'));
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(modelResponse({answer:'2027 年世锦赛将在瑞典乌普萨拉举办；2025 年 7 月公告未公布日期和报名安排。',sourceIds:['announcement:wc-2027']}));
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    const request=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(request.messages[1].content).toContain('瑞典乌普萨拉');
    expect(request.messages[1].content).toContain('未公布具体比赛日期');
    expect(result.actions?.map(a=>a.href)).toEqual(['/wca/wc-2027']);
    expect(result.sources[0].read).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('retains the actual topic when the model searches with a broad paraphrase',async()=>{
    const destinations=[...Array.from({length:15},(_,i)=>({lang:'en',href:`/map-${i}`,title:`Site map ${i}`})),{lang:'en',href:'/dev/architecture',title:'Architecture Atlas'}];
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      if(String(input).includes('/assistant/pages.json')) return Response.json({pages:[],destinations});
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(count===1 ? {calls:[{tool:'navigation',query:'site map'}]} : {answer:'Open the architecture page.',sourceIds:['page:/dev/architecture']});
    });
    const result=await answerSiteQuestion('Show me the website architecture','en',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.actions?.map(a=>a.href)).toEqual(['/dev/architecture']);
  });
  it('finds general site pages by their descriptions and returns only metadata for restricted entries',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      if(String(input).includes('/assistant/pages.json')) return Response.json({pages:[],destinations:[{lang:'zh',href:'/dev/infrastructure',title:'基础设施',description:'查看网站服务器和设备运行成本。'},{lang:'zh',href:'/admin',title:'管理后台',access:'admin',description:'管理员入口。'}]});
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(count===1 ? {calls:[{tool:'navigation',query:'运行成本 管理后台'}]} : {answer:'入口如下，管理后台需要管理员权限。',sourceIds:['page:/dev/infrastructure','page:/admin']});
    });
    const result=await answerSiteQuestion('查看运行成本和管理后台','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.actions?.map(a=>a.href)).toEqual(['/dev/infrastructure','/admin']);
    expect(fetcher.mock.calls.filter(([url])=>String(url).includes('/admin'))).toEqual([]);
  });
  it('makes resolved dynamic detail pages available as navigation actions',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(modelResponse({calls:[{tool:'find_person',query:'Max Park'}]})).mockResolvedValueOnce(modelResponse({answer:'打开选手页面。',sourceIds:['person:2012PARK03']}));
    const result=await answerSiteQuestion('打开 Max Park 的选手页面','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.actions?.map(a=>a.href)).toEqual(['/wca/persons/2012PARK03']);
  });
  it('keeps library searches separate from training pages',async()=>{
    const requests:any[]=[];
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async (input,init)=>{
      if(String(input).includes('/assistant/pages.json')) return Response.json({pages:[]});
      requests.push(JSON.parse(String(init?.body)));
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(count===1 ? {calls:[{tool:'navigation',kind:'algorithms',query:'OLL PLL'}]} : {answer:'打开公式库学习。',sourceIds:['alg:3x3:oll','alg:3x3:pll']});
    });
    const result=await answerSiteQuestion('学习 OLL 和 PLL','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    const evidence=wireEvidence(requests[1]);
    expect(evidence.filter((item:any)=>item.tool?.tool==='navigation')).toHaveLength(1);
    const destinations=evidence[0].data.destinations;
    expect(destinations.every((p:any)=>!p.href.endsWith('/select'))).toBe(true);
    expect(destinations.some((p:any)=>p.href==='/alg/3x3/oll')).toBe(true);
    expect(result.actions?.map(a=>a.href)).toEqual(['/alg/3x3/oll','/alg/3x3/pll']);
  });
  it.each([
    {question:'我想学 CFOP 公式',lang:'zh' as const,kind:'algorithms',query:'CFOP',ids:['alg:3x3:f2l','alg:3x3:oll','alg:3x3:pll'],hrefs:['/alg/3x3/f2l','/alg/3x3/oll','/alg/3x3/pll']},
    {question:'I want to learn CFOP algorithms',lang:'en' as const,kind:'algorithms',query:'CFOP',ids:['alg:3x3:f2l','alg:3x3:oll','alg:3x3:pll'],hrefs:['/alg/3x3/f2l','/alg/3x3/oll','/alg/3x3/pll']},
    {question:'我想练习 CFOP 公式',lang:'zh' as const,kind:'training',query:'CFOP',ids:['train:3x3:f2l','train:3x3:oll','train:3x3:pll'],hrefs:['/alg/3x3/f2l/select','/alg/3x3/oll/select','/alg/3x3/pll/select']},
    {question:'我想训练十字',lang:'zh' as const,kind:'training',query:'十字',ids:['page:/alg/3x3/cross'],hrefs:['/alg/3x3/cross']},
    {question:'I want to practise Roux',lang:'en' as const,kind:'training',query:'Roux',ids:['page:/alg/roux'],hrefs:['/alg/roux']},
    {question:'我想练习 PLL 识别',lang:'zh' as const,kind:'training',query:'PLL 识别',ids:['page:/recognize/pll'],hrefs:['/recognize/pll']},
  ])('returns verified learning or training destinations for $question',async({question,lang,kind,query,ids,hrefs})=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      if(String(input).includes('/assistant/pages.json')) return Response.json({pages:[],destinations:[
        {lang:'zh',href:'/alg/3x3/cross',title:'十字最优训练'},
        {lang:'en',href:'/alg/roux',title:'Roux Trainer'},
        {lang:'zh',href:'/recognize/pll',title:'PLL 识别训练'},
        // Page metadata must enrich, rather than erase, the canonical method label.
        {lang,href:'/alg/3x3/oll',title:'OLL',description:'Last layer algorithms'},
      ]});
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(count===1 ? {calls:[{tool:'navigation',kind,query}]} : {answer:'Open the matching pages.',sourceIds:ids});
    });
    const result=await answerSiteQuestion(question,lang,config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.actions?.map(action=>action.href)).toEqual(hrefs);
    expect(fetcher.mock.calls.filter(([url])=>!String(url).includes('/assistant/pages.json') && !String(url).includes('/chat/completions'))).toEqual([]);
  });
  it('opens existing OLL/PLL libraries and trainers without trusting model URLs',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      if(String(input).includes('/assistant/pages.json')) return Response.json({pages:[]});
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(count===1 ? {calls:[{tool:'navigation',query:'OLL PLL'}]} : {answer:'打开公式库学习，或进入 PLL 训练。',sourceIds:['alg:3x3:oll','alg:3x3:pll','train:3x3:pll','https://evil.example']});
    });
    const result=await answerSiteQuestion('我要学习三阶 OL 和 PL 公式','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.actions?.map(a=>a.href)).toEqual(['/alg/3x3/oll','/alg/3x3/pll','/alg/3x3/pll/select']);
    expect(result.sources.every(s=>s.read===false)).toBe(true);
  });
  it('does not confuse relative time periods with result limits',()=>{
    for(const question of ['最近一个月 WCA 规则有改动吗？','最近三个月的比赛','前一个星期的新闻'])expect(requestedAssistantLimit(question)).toBeUndefined();
    expect(requestedAssistantLimit('最近三场比赛')).toBe(3);
    expect(requestedAssistantLimit('前 10 个比赛')).toBe(10);
  });
  it('discovers an entry before recovering an unsupported site draft',async()=>{
    const model=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({answerKind:'site_content',answer:'Unverified steps.'}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:'打开计时器记录练习成绩。',sourceIds:['timer']}));
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async(input,init)=>String(input).includes('/assistant/pages.json')
      ? Response.json({pages:[],destinations:[{lang:'zh',href:'/timer',title:'计时器',description:'记录练习成绩'}]}) : model(input,init));
    const result=await answerSiteQuestion('我想记录练习成绩','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toContain('打开计时器');
    expect(result.answer).not.toContain('Unverified');
    expect(result.actions?.map(a=>a.href)).toEqual(['/timer']);
    expect(model).toHaveBeenCalledTimes(2);
    const request=JSON.parse(String(model.mock.calls[1][1]?.body));
    expect(wireEvidence(request).map((item:any)=>item.tool.tool)).toEqual(['navigation']);
  });
  it('keeps full page names searchable when the menu label is shorter and surrounding words match many other pages',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async(input,init)=>{
      if(String(input).includes('/assistant/pages.json')) return Response.json({pages:[{lang:'zh',href:'/timer',title:'计时器训练',text:''}],destinations:Array.from({length:20},(_,i)=>({lang:'zh',href:`/results-${i}`,title:'今天记录还原成绩 '+i}))});
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      if(count===2) {
        const request=JSON.parse(String(init?.body));
        expect(request.messages.map((m:any)=>typeof m.content==='string'?m.content:JSON.stringify(m.content)).join('\n')).toContain('"href":"/timer"');
      }
      return modelResponse(count===1 ? {calls:[{tool:'navigation',query:'计时器'}]} : {answer:'打开计时器。',sourceIds:['timer']});
    });
    const result=await answerSiteQuestion('我想记录今天的还原成绩。','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.actions?.map(a=>a.href)).toEqual(['/timer']);
  });
  it('does not intercept a relative next-edition question with an all-history table',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answer:'需要核对下一届的官方日期。',sourceIds:[]}));
    await answerSiteQuestion('下一届世锦赛什么时候举行？','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(fetcher.mock.calls.every(([url])=>String(url).endsWith('/chat/completions'))).toBe(true);
  });
  it('selects a solver deep link from the published menu and retains context for follow-ups',async()=>{
    const history=[{role:'user' as const,content:'我要二阶求解器'}];
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async (input,init)=>{
      if(String(input).includes('/assistant/pages.json')) return Response.json({pages:[],destinations:[{lang:'zh',href:'/scramble/solver?event=222',title:'二阶求解器'}]});
      expect(JSON.parse(String(init?.body)).messages[1].content).toContain('我要二阶求解器');
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(count===1 ? {calls:[{tool:'navigation',query:'二阶求解器'}]} : {answer:'点击打开。',sourceIds:['page:/scramble/solver?event=222']});
    });
    const result=await answerSiteQuestion('打开这个','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher),history);
    expect(result.actions).toEqual([{id:'page:/scramble/solver?event=222',title:'二阶求解器',href:'/scramble/solver?event=222'}]);
  });
  it('does not show navigation actions for an unresolved request',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      if(String(input).includes('/assistant/pages.json')) return Response.json({pages:[]});
      const count=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(count===1 ? {calls:[{tool:'navigation',query:'训练'}]} : {answer:'你要练习哪一种魔方、哪个阶段？',sourceIds:[]});
    });
    const result=await answerSiteQuestion('生成一个训练器','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.actions).toEqual([]);
  });
  it.each(['我参加过多少场比赛了','我一共参加过几场比赛？','How many competitions have I competed in?'])('answers lifetime participation without a PB table or stale conversation identity: %s',async question=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      const url=String(input);
      if(url.endsWith('/chat/completions')) return modelResponse(fetcher.mock.calls.filter(([url])=>String(url).endsWith('/chat/completions')).length===1
        ? {calls:[{tool:'person',wcaId:'2017YANR02',event:'all',view:'profile'}]}
        : {answer:'颜瑞民共参加过 42 场比赛。',sourceIds:['person:2017YANR02']});
      if(url.includes('/meta')) return Response.json({lastImportedAt:'2026-10-01'});
      expect(url).toBe('https://api.cuberoot.me/v1/wca/person-page?wcaId=2017YANR02');
      return Response.json({profile:{person:{name:'Ruimin Yan (颜瑞民)'},competition_count:42}});
    });
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher,[{role:'user',content:'Max Park 的全部 PB'}],'2017YANR02');
    expect(result.answer).toBe('颜瑞民共参加过 42 场比赛。 [[person:2017YANR02]]');
    expect(result.artifacts).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(4);
    const request=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(request.messages.some((m:any)=>m.role==='user' && m.content.includes('"viewerWcaId":"2017YANR02"'))).toBe(true);
  });
  it('asks for identity instead of inferring personal participation from history',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'请提供你的 WCA ID 或姓名。',sourceIds:[]}));
    const result=await answerSiteQuestion('我参加过多少场比赛了','zh',config,AbortSignal.timeout(5000),fetcher,[{role:'user',content:'2012PARK03 的成绩'}]);
    expect(result.answer).toContain('请提供你的 WCA ID');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it.each([0,undefined])('distinguishes zero competitions from a missing total: %s',async competition_count=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>Response.json(String(input).includes('/meta')?{}:{profile:{person:{name:'Ruimin Yan (颜瑞民)'},competition_count}}));
    const result=await answerSiteQuestion('我参加过多少场比赛了','zh',config,AbortSignal.timeout(5000),fetcher,[],'2017YANR02');
    expect(result.answer).toContain(competition_count===0?'共参加过 0 场比赛':'暂时无法确认');
    expect(result.artifacts).toEqual([]);
  });
  it('does not overwrite a profile answer with the all-event PB summary',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      if(String(input).includes('/meta'))return Response.json({});
      if(String(input).includes('/person-page'))return Response.json({profile:{person:{name:'Ruimin Yan (颜瑞民)'},competition_count:42,personal_records:{}}});
      const round=fetcher.mock.calls.filter(([url])=>String(url).includes('/chat/completions')).length;
      return modelResponse(round===1?{calls:[{tool:'person',wcaId:'2017YANR02',event:'all'}]}:{answer:'颜瑞民参加过 42 场比赛。',sourceIds:['person:2017YANR02']});
    });
    const result=await answerSiteQuestion('2017YANR02 的参赛总数是多少？','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.answer).toBe('颜瑞民参加过 42 场比赛。 [[person:2017YANR02]]');
  });
  it.each(['我去过哪些国家比赛','我参加过哪些国家的比赛','Which countries have I competed in?'])('answers personal countries from the verified viewer instead of the planner or history: %s',async question=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      const url=String(input);
      if(url.endsWith('/chat/completions')) return modelResponse(fetcher.mock.calls.filter(([url])=>String(url).endsWith('/chat/completions')).length===1
        ? {calls:[{tool:'person_countries',wcaId:'2017YANR02'}]}
        : {answer:'颜瑞民在 2 个国家或地区参赛。',sourceIds:['person:2017YANR02']});
      if(url.includes('/meta')) return Response.json({lastImportedAt:'2026-10-01'});
      expect(url).toBe('https://api.cuberoot.me/v1/wca/person-page?wcaId=2017YANR02');
      return Response.json({profile:{person:{name:'Ruimin Yan (颜瑞民)'}},results:[{competition_id:'A'},{competition_id:'A'},{competition_id:'B'}],comps:[{id:'A',country_iso2:'CN'},{id:'B',country_iso2:'JP'}]});
    });
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher,[{role:'user',content:'Max Park 的全部 PB'}],'2017YANR02');
    expect(result.answer).toContain('颜瑞民在 2 个国家或地区参赛');
    expect(result.artifacts).toEqual([{kind:'table',title:'参赛国家和地区',columns:['国家或地区','比赛数'],rows:[['中国','1'],['日本','1']],links:undefined}]);
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
  it.each(['我去过哪些国家比赛','我参加过多少场比赛了'])('keeps prior year and event constraints available for a short follow-up: %s',async question=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer:'继续查询 2025 年三阶参赛记录。',sourceIds:[]}));
    await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher,[{role:'user',content:'接下来只看我 2025 年三阶的参赛情况。'}],'2017YANR02');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(String(fetcher.mock.calls[0][0])).toBe(config.baseUrl+'/chat/completions');
    const messages=JSON.parse(String(fetcher.mock.calls[0][1]?.body)).messages;
    expect(messages.some((m:any)=>m.role==='user' && m.content.includes('只看我 2025 年三阶'))).toBe(true);
    expect(messages.some((m:any)=>m.role==='user' && m.content.includes('"viewerWcaId":"2017YANR02"'))).toBe(true);
  });
  it.each(['我去年去了哪些国家参加比赛？每个国家多少场？','Which countries did I compete in during 2025 for 4x4?'])('preserves temporal constraints for the analytical planner: %s',async question=>{
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async()=>modelResponse({answer:'1. The requested countries require date-filtered records.\n2. The per-country counts cannot be confirmed without those records.'}));
    await answerSiteQuestion(question,'en',config,AbortSignal.timeout(5000),withCatalog(fetcher),[],'2017YANR02');
    expect(fetcher.mock.calls[0][0]).toBe('https://model.example/v1/chat/completions');
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body)).messages[1].content).toContain(question);
  });
  it('asks for identity when personal countries are requested without a linked WCA ID',async()=>{
    const fetcher=vi.fn<typeof fetch>();
    const result=await answerSiteQuestion('我去过哪些国家比赛','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toContain('请提供你的 WCA ID');
    expect(result.artifacts).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('reads an explicitly numbered reconstruction before any model planning',async()=>{
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({visibility:'public',solution:"R U // PLL"}));
    const result=await answerSiteQuestion('复盘 456 的 PLL 是什么？','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe('https://api.cuberoot.me/v1/recon/456');
    expect(result.artifacts?.[0]).toMatchObject({rows:[['1','R U // PLL']]});
  });
  it.each(['复盘 4.72 秒','复盘 456 秒','reconstruction 456 seconds','复盘 2026 年的比赛','复盘2026年的比赛'])('does not reinterpret an explicit duration as a reconstruction ID: %s',async question=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(modelResponse({answer:'请选择选手。'}));
    await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('uses the actual reconstruction list summary instead of inventing competition classifications',async()=>{
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'recons',limit:5}]}))
      .mockResolvedValueOnce(Response.json([{id:1,person:'One',rawTime:5,comp:'Competition'}, {id:2,person:'Two',value:6,comp:'Home'}]))
      .mockResolvedValueOnce(modelResponse({answer:'两条均为练习复盘',sourceIds:['recon:1','recon:2']}))
      .mockResolvedValueOnce(modelResponse({answer:'两条均为练习复盘',sourceIds:['recon:1','recon:2']}));
    const result=await answerSiteQuestion('最近五条公开复盘','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.answer).toBe('已列出 2 条公开复盘。比赛或练习场景以表格中的原始记录为准。 [[recon:1]] [[recon:2]]');
    expect(result.sources[0].title).toBe('One 5');
  });
  it('uses the official DeepSeek key without changing the cube comparison provider', () => {
    vi.stubEnv('SITE_ASSISTANT_PROVIDER', 'bailian');
    vi.stubEnv('DEEPSEEK_API_KEY', 'deepseek-test-key');
    vi.stubEnv('DEEPSEEK_MODEL', '');
    vi.stubEnv('SITE_ASSISTANT_API_KEY', 'bailian-test-key');
    vi.stubEnv('SITE_ASSISTANT_BASE_URL', 'https://dashscope.aliyuncs.com/compatible-mode/v1');
    vi.stubEnv('SITE_ASSISTANT_MODEL', 'qwen3.8-flash');
    const comparisonConfig = cubeAgentConfig();
    vi.stubEnv('SITE_ASSISTANT_PROVIDER', 'deepseek');
    expect(assistantConfig()).toEqual({key:'deepseek-test-key',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'});
    expect(cubeAgentConfig()).toEqual(comparisonConfig);
    vi.stubEnv('DEEPSEEK_API_KEY', '');
    expect(assistantConfig()).toBeNull();
    vi.stubEnv('SITE_ASSISTANT_PROVIDER', 'unknown');
    expect(assistantConfig()).toBeNull();
    vi.stubEnv('SITE_ASSISTANT_PROVIDER', 'bailian');
    expect(assistantConfig()).toEqual({key:'bailian-test-key',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'});
  });
  it('keeps native evidence tools and can escalate a scenario to high effort on the next turn',async()=>{
    const bodies:any[]=[];
    const fetcher:typeof fetch=async(_url,init)=>{
      bodies.push(JSON.parse(String(init?.body)));
      return modelResponse(bodies.length===1 ? {calls:[{tool:'deliberate'}]} : {answerKind:'general',answer:bodies.length===2?'优先解决冲突。':'KEEP',sourceIds:[]});
    };
    const result=await answerSiteQuestion('设备只能用于登记，资源发生冲突，我该怎么判断先后？','zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toContain('优先');
    expect(bodies).toHaveLength(3);
    expect(bodies[0]).toMatchObject({thinking:{type:'enabled'},reasoning_effort:'low',max_tokens:768});
    expect(bodies[0]).not.toHaveProperty('response_format');
    expect(bodies[0].messages.map((message:any)=>message.content)).toContainEqual(expect.stringContaining('\"resourceUseLimits\":[\"设备只能用于登记\"]'));
    expect(bodies[0].tools.map((tool:any)=>tool.function.name)).toContain('pages');
    expect(JSON.parse(bodies[2].messages.at(-1).content).draft).toBe('优先解决冲突。');
    expect(bodies[1]).toMatchObject({thinking:{type:'enabled'},reasoning_effort:'high',max_tokens:16384});
    expect(bodies[0].tools.map((tool:any)=>tool.function.name)).not.toContain('statistics');
    expect(bodies[1].tools.map((tool:any)=>tool.function.name)).toContain('statistics');
  });
  it('regenerates a truncated standalone judgment with its constraints and without the broken transcript', async()=>{
    const question='材料只能用于登记。你会怎么安排测试？如果延期，怎样调整？';
    const answer='另选可用材料做测试。\n\n延期则与两组另约时间。';
    const requests:any[]=[];
    const fetcher:typeof fetch=async(_url,init)=>{
      requests.push(JSON.parse(String(init?.body)));
      if(requests.length===1)return Response.json({choices:[{message:{content:'unfinished-draft',reasoning_content:'discarded-private-thought'},finish_reason:'length'}]});
      return modelResponse({answerKind:'general',answer:requests.length===2?answer:'KEEP'});
    };
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toBe(answer);
    expect(requests).toHaveLength(3);
    expect(requests[1]).toMatchObject({thinking:{type:'disabled'},response_format:{type:'json_object'}});
    expect(requests[1].tools).toBeUndefined();
    const repair=JSON.stringify(requests[1].messages);
    expect(repair).toContain('如果延期，怎样调整');
    expect(repair).not.toMatch(/unfinished-draft|discarded-private-thought/);
    expect(JSON.parse(requests[2].messages.at(-1).content).draft).toBe(answer);
  });
  it('checks a missing follow-up and uses the corrected answer through the normal entry point',async()=>{
    const question='录像只留下最好的一把，我该怎么判断训练效果，下一轮怎么记录，出现什么结果你会改主意？';
    const draft='只留下最快的一把会造成选择偏差。';
    const corrected=draft+'下一轮随机选打乱并保留全部尝试。若在同等条件下全样本成绩持续改善，我才会改变判断。';
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:draft}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:corrected}));
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toBe(corrected);
    const review=JSON.parse(String(fetcher.mock.calls[1][1]?.body));
    const context=JSON.parse(review.messages.at(-1).content);
    expect(context.draft).toBe(draft);
    expect(review).toMatchObject({thinking:{type:'disabled'}});
    expect(context.requestedParts).toEqual(['录像只留下最好的一把，我该怎么判断训练效果','下一轮怎么记录','出现什么结果你会改主意']);
    expect(review.tools ?? []).toHaveLength(0);
  });
  it('retains verified voucher arithmetic after a truncated deliberation without requesting JSON repair',async()=>{
    const question='社团有 77 张券，券里有 17 张只能换手套，其他券通用。租桌和买垫各需 35 张通用券，不能拆买。你会如何取舍？若商家不换券，怎么向两组说明并提出备选？';
    const choice='若两组都需要桌子，本轮先租桌，两组轮流使用。需要垫子的一组可等下期，或经两组同意本轮改选垫子。';
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({choices:[{message:{content:'未完成'},finish_reason:'length'}]}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:choice}));
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.answer).toContain('77 − 17 = 60');
    expect(result.answer).toContain('差 10 张');
    expect(result.answer).toContain('余 25 张');
    expect(result.answer.endsWith(choice)).toBe(true);
    const retry=JSON.parse(String(fetcher.mock.calls[1][1]?.body));
    expect(JSON.parse(retry.messages.at(-1).content).verifiedBalance).toContain('租桌和买垫');
    expect(retry.response_format).toBeUndefined();
    const {sharedVoucherBalance}=await import('../src/utils/site_assistant_policy.js');
    for(const other of [question.replace('不能拆买','可以拆买'),question.replace('77','90'),question.replace('不换券','可以换券'),question.replace('各需','分别需')]) {
      expect(sharedVoucherBalance(other)).toBeUndefined();
    }
  });
  it('reviews every exclusive-use branch when completing the opening judgment',async()=>{
    const question='库房仅供存箱。你会怎么安排签到？如果延误，怎样调整？';
    const answer='在活动室分批签到。\n\n延误就推迟第二批到场，库房始终只存箱。';
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer}));
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toBe(answer);
    const context=JSON.parse(JSON.parse(String(fetcher.mock.calls[1][1]?.body)).messages.at(-1).content);
    expect(context.resourceUseLimits).toEqual(['库房仅供存箱']);
    expect(context.requestedParts).toEqual(['你会怎么安排签到','如果延误，怎样调整']);
  });
  it('keeps a fixed ancillary reservation out of the remaining timetable and restores the literal condition',async()=>{
    const question='只有一间教室。侧厅仅供寄存，主持人只有一位。你会怎么安排两组？如果晚到，怎样调整？';
    const draft='两组分时进教室，由同一人主持。\n\n晚到则缩短交接，时间仍不足就另约时段。';
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:draft}));
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(fetcher).toHaveBeenCalledTimes(1);
    const body=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(body.thinking.type).toBe('enabled');
    expect(JSON.parse(body.messages.at(-1).content).requestedParts).toHaveLength(2);
    expect(result.answer).toBe(draft+'\n\n侧厅仅供寄存。');
    const {exclusiveUseClauses,fixedScenarioReservation,scenarioRequestedParts}=await import('../src/utils/site_assistant_policy.js');
    expect(scenarioRequestedParts('先用 A 还是 B？下一步呢？')).toEqual(['先用 A 还是 B','下一步呢']);
    for(const text of ['如果周六，侧厅仅供寄存。你会怎么安排？','侧厅仅供寄存，但对第二组例外。你会怎么安排？','侧厅仅供寄存。如果开放侧厅，你会怎么安排？','侧厅仅供寄存。你会怎么安排寄存人员？']) {
      expect(fixedScenarioReservation(text,exclusiveUseClauses(text))).toBeUndefined();
    }
  });
  it('replans a truncated reserved-room opening once without publishing the draft',async()=>{
    const question='一间教室可用。侧厅仅供寄存，主持人只有一位。你会怎么安排两组？如果晚到，怎样调整？';
    const resultText='两组依次进教室。晚到就协商顺延，两场仍由同一人主持。';
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({choices:[{message:{content:'被截断的安排'},finish_reason:'length'}]}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:resultText}));
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toBe(resultText+'\n\n侧厅仅供寄存。');
    expect(fetcher).toHaveBeenCalledTimes(2);
    const retry=JSON.parse(String(fetcher.mock.calls[1][1]?.body));
    expect(retry.messages).not.toContainEqual(expect.objectContaining({role:'assistant'}));
    expect(JSON.parse(retry.messages.at(-1).content)).not.toHaveProperty('draft');
  });
  it('replans an illegal waiting assignment without anchoring the replacement on the rejected draft',async()=>{
    const question='有一间安静教室。隔壁只能做无声签到，只有一位主持人。你会怎么安排两组？如果迟到，怎样调整？';
    const bad='先给第一组讲解，另一组在隔壁签到后候场。\n\n若迟到就取消签到时间。';
    const corrected='两组分时到教室，由唯一主持人分别带领。\n\n若迟到就压缩换场，仍不够则协商延时。';
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:bad}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:corrected}));
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toBe(corrected+'\n\n隔壁只能做无声签到。');
    const messages=JSON.parse(String(fetcher.mock.calls[1][1]?.body)).messages;
    expect(JSON.stringify(messages)).not.toContain('签到后候场');
    expect(JSON.parse(messages.at(-1).content).requestedParts).toEqual(['你会怎么安排两组','如果迟到，怎样调整']);
  });
  it.each([
    ['一间教室供两组共用。甲组需要连续安静30分钟，乙组需要讲解。我该怎么安排两组？时间少15分钟怎样不让乙组独自承担损失？',
      '甲组照常使用30分钟，乙组少听15分钟。双方分担。',
      '先让两组按时错峰使用同一教室，保留甲组连续30分钟和乙组讲解。先核实可削减的共同换场时间；若不足15分钟，双方协商把甲组整段换到确认可用的时段，乙组保留讲解。'],
    ['只有一张桌子。走廊必须保持畅通，两个小组先后演示。我该怎么安排？若迟到怎么办？',
      '走廊必须保持畅通。乙组沿走廊一侧排队。',
      '两组错峰使用同一张桌子，第二组按通知时间到场。迟到就与双方确认顺延。走廊只用于通行。'],
  ])('checks the replacement as well as the proposed schedule before publishing it',async(question,bad,good)=>{
    const excerpt=good.includes('共同换场')?'先核实可削减的共同换场时间':'第二组按通知时间到场';
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:bad}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:bad}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:'FAIL\n未给出可执行的排程'}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:good}))
      .mockResolvedValueOnce(modelResponse({answerKind:'general',answer:'PASS\n'+excerpt}));
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(10000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toBe(good);
    expect(fetcher).toHaveBeenCalledTimes(5);
    for(const [index,draft] of [[2,bad],[4,good]] as const) {
      const body=JSON.parse(String(fetcher.mock.calls[index][1]?.body));
      expect(JSON.parse(body.messages.at(-1).content)).toMatchObject({question,draft});
    }
  });
  it('withholds a disputed timetable in automatic mode and verifies the quoted action',async()=>{
    const question='门厅必须保持通行，两组共用一张桌子。我该怎么安排？';
    const draft='让两组错峰到桌边，第二组按通知时间到场。';
    const responses=[draft,'PASS\n另一组另约场地','PASS\n“第二组按通知时间到场”'];
    const opening={id:'test',object:'chat.completion.chunk',created:1,model:'deepseek-flash',choices:[{index:0,delta:{role:'assistant',content:'先错峰使用。'},finish_reason:'stop'}]};
    const fetcher=vi.fn<typeof fetch>(async()=>modelResponse({answerKind:'general',answer:responses.shift()}))
      .mockResolvedValueOnce(new Response('data: '+JSON.stringify(opening)+'\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}}));
    const events:any[]=[];
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,async event=>{events.push(event);},'UTC',[],'auto');
    expect(result.answer).toBe(draft);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(events.some(event=>event.type==='answer' && event.answer.includes('先错峰使用'))).toBe(false);
  });
  it('preserves both activities when a rejected two-group schedule cannot be certified',async()=>{
    const question='集训上午只有一间活动室。乙队希望现场答疑，甲队需要连续安静 35 分钟；讲师只有一位。我该怎么安排两组？若上午减少了 12 分钟，如何避免把负担全转给乙队？';
    const bad='甲队优先，乙队自己承担12分钟。';
    const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
      const body=JSON.parse(String(init?.body));
      return modelResponse({answerKind:'general',answer:body.messages[0].content.includes('Independently check the FINAL draft')?'FAIL\n只缩短乙队':bad});
    });
    const result=await answerSiteQuestion(question,'zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(result.answer).toContain('甲队整段改到另一段连续可用时间');
    expect(result.answer).toContain('乙队完整改期');
    expect(result.answer).toContain('12 分钟减去实省时间');
    expect(result.answer).toContain('连续安静 35 分钟');
    const {twoGroupTimePlan}=await import('../src/utils/site_assistant_schedule.js');
    for(const different of [question.replace('讲师只有一位','甲队不能改期，讲师只有一位'),question.replace('如何避免','若下午不开门如何避免'),question.replace('活动室','活动室但乙队必须后到'),question.replace('转给乙队','转给家长')]) {
      expect(twoGroupTimePlan(different)).toBeUndefined();
    }
  });
  it('honors explicit detailed reasoning and distinguishes a recording from a paragraph request',async()=>{
    const {assistantPlanShape}=await import('../src/utils/site_assistant_plan.js');
    expect(assistantPlanShape('练习时只能拍一段视频，我该怎么判断读数偏差？')).toBeUndefined();
    expect(assistantPlanShape('把练习安排写成一段话。')).toMatchObject({paragraph:true});
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async()=>modelResponse({answerKind:'general',answer:'先评估边界条件。',sourceIds:[]}));
    await answerSiteQuestion('我该怎么判断两种解释？请给出详细推导。','zh',{...config,model:'deepseek-flash',baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toMatchObject({thinking:{type:'enabled'},reasoning_effort:'high'});
  });
  it('keeps the first auto planning pass fast across providers', async () => {
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async()=>modelResponse({answer:'请提供要查询的选手。'}));
    await answerSiteQuestion('查选手','zh',{key:'deepseek-test-key',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'},AbortSignal.timeout(5000),withCatalog(fetcher));
    const [url,init]=fetcher.mock.calls[0];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer deepseek-test-key');
    const body=JSON.parse(String(init?.body));
    expect(body).toMatchObject({model:'deepseek-flash',thinking:{type:'disabled'},response_format:{type:'json_object'},max_tokens:4096});
    expect(body).not.toHaveProperty('enable_thinking');
    expect(body.temperature).toBe(0);
    await answerSiteQuestion('查选手','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    const other=JSON.parse(String(fetcher.mock.calls.at(-1)?.[1]?.body));
    expect(other).toMatchObject({enable_thinking:false,temperature:0,max_tokens:4096});
    expect(other).not.toHaveProperty('thinking');
  });
  it('uses the model fallback to find a video tool by description and returns the verified entry',async()=>{
    const bodies:any[]=[];
    const fetcher:typeof fetch=async(url,init)=>{
      if(String(url).endsWith('/assistant/pages.json'))return Response.json({pages:[],destinations:[]});
      const body=JSON.parse(String(init?.body));bodies.push(body);
      return modelResponse(bodies.length===1?{calls:[{tool:'navigation',query:'数帧',pageIds:[]}]}:{answer:'打开数帧页面。',sourceIds:['frame-count']});
    };
    const answer=await answerSiteQuestion('找一下能从复盘视频里数帧的工具','zh',{...config,baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(answer.actions?.map(action=>action.href)).toEqual(['/frame-count']);
    expect(answer.navigation).not.toBe('open');
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toMatchObject({thinking:{type:'disabled'}});
    expect(bodies[1]).toMatchObject({thinking:{type:'disabled'},max_tokens:4096});
    expect(bodies[1]).not.toHaveProperty('reasoning_effort');
  });
  it('raises reasoning effort after statistical evidence without trusting its labels',async()=>{
    const bodies:any[]=[];
    const fetcher:typeof fetch=async(url,init)=>{
      if(String(url).endsWith('/stats/index.json'))return Response.json({categories:[{stats:[{id:'example',titleZh:'样例统计',titleEn:'Example'}]}]});
      if(String(url).endsWith('/example.json'))return Response.json({header:[{key:'count',label:'Count'}],rows:[[9]]});
      bodies.push(JSON.parse(String(init?.body)));
      return modelResponse(bodies.length===1?{calls:[{tool:'statistics',id:'example',limit:5}]}:{answer:'结果如下。',sourceIds:['stat:example']});
    };
    await answerSiteQuestion('分析样例统计','zh',{...config,baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),fetcher);
    expect(bodies[1]).toMatchObject({thinking:{type:'enabled'},reasoning_effort:'high',max_tokens:16384});
  });
  it.each([false,true])('repairs truncated thinking output and never exposes reasoning (stream=%s)',async stream=>{
    const events:unknown[]=[],bodies:any[]=[];
    const privateReasoning='private-reasoning-'.repeat(4500);
    const fetcher:typeof fetch=async(_url,init)=>{
      const body=JSON.parse(String(init?.body));bodies.push(body);
      const content=JSON.stringify({calls:[],answer:bodies.length===1?'incomplete':'请提供选手姓名。',sourceIds:[]});
      const finish=bodies.length===1?'length':'stop';
      if(!stream)return Response.json({choices:[{message:{content,reasoning_content:privateReasoning},finish_reason:finish}]});
      const chunks=[{choices:[{delta:{reasoning_content:privateReasoning}}]},{choices:[{delta:{content},finish_reason:finish}]}];
      return new Response(chunks.map(c=>`data: ${JSON.stringify(c)}\n\n`).join('')+'data: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
    };
    const result=await answerSiteQuestion('查选手','zh',{...config,baseUrl:'https://api.deepseek.com'},AbortSignal.timeout(5000),withCatalog(fetcher),[],undefined,stream?async event=>{events.push(event);}:undefined,'UTC',[],'deep');
    expect(result.answer).toBe('请提供选手姓名。');
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toMatchObject({thinking:{type:'enabled'},reasoning_effort:'high',max_tokens:16384});
    expect(bodies[1]).toMatchObject({thinking:{type:'disabled'},max_tokens:4096});
    expect(bodies[1]).not.toHaveProperty('reasoning_effort');
    expect(JSON.stringify({result,events,bodies,logs:vi.mocked(console.log).mock.calls})).not.toContain('private-reasoning');
  });
  it('keeps tabular statistics factual when the final model prose contradicts the actual value',async()=>{
    const model=vi.fn().mockResolvedValueOnce(modelResponse({calls:[{tool:'statistics',id:'example',limit:5}]})).mockResolvedValueOnce(modelResponse({answer:'占据前三席',sourceIds:['stat:example']}))
      .mockResolvedValueOnce(modelResponse({answer:'占据前三席',sourceIds:['stat:example']}));
    const fetcher:typeof fetch=async url=>String(url).endsWith('/assistant/pages.json')?Response.json({pages:[]}):String(url).endsWith('/index.json')?Response.json({categories:[{stats:[{id:'example',titleZh:'屠榜',titleEn:'Dominance'}]}]}):String(url).endsWith('/example.json')?Response.json({titleZh:'屠榜',header:[{key:'count',label:'Count',labelZh:'次数'}],rows:[[1]]}):model();
    const result=await answerSiteQuestion('查询屠榜前五项','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.answer).toBe('已列出“屠榜”的 1 项查询结果。 [[stat:example]]');
    expect(result.artifacts?.[0]).toMatchObject({rows:[['1']]});
  });
  it('does not relabel ZBLS/ZBLL annotations as OLL/PLL from model memory',async()=>{
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({visibility:'public',solution:"R U // GR/ZBLS\nR U R' // ZBLL-T6"}));
    const result=await answerSiteQuestion('复盘 2763 使用了什么 OLL 和 PLL？','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.answer).toContain('没有独立的 OLL/PLL 标注');
    expect(result.answer).toContain('GR/ZBLS / ZBLL-T6');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.artifacts?.[0]).toMatchObject({rows:[['1','R U // GR/ZBLS'],['2',"R U R' // ZBLL-T6"]]});
  });
  it('renders actual scope choices when requested first, without inventing a ranking or spending another model call',async()=>{
    const index={categories:[{stats:[{id:'example',titleZh:'示例',titleEn:'Example'}]}]};
    const model=vi.fn(async()=>modelResponse({calls:[{tool:'statistics',id:'example',limit:5}]}));
    const fetcher:typeof fetch=async url=>String(url).endsWith('/index.json')?Response.json(index):String(url).endsWith('/example.json')?Response.json({sections:[{title:'World',rows:[[1]]},{title:'Asia',rows:[[2]]}]}):model();
    const result=await answerSiteQuestion('先说明可选条件','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(model).toHaveBeenCalledTimes(1);
    expect(result.artifacts).toEqual([{kind:'table',title:'可选统计条件',columns:['条件组合'],rows:[['World'],['Asia']]}]);
    expect(result.answer).toContain('2 个可用分表');
  });
  it('resolves an explicitly named statistic during native catalog discovery',async()=>{
    const model=vi.fn(async()=>modelResponse({calls:[{tool:'statistics'}]}));
    const fetcher:typeof fetch=async url=>String(url).endsWith('/index.json')?Response.json({categories:[{stats:[{id:'known_stat',titleEn:'Known statistic',titleZh:'已知统计'}]}]}):String(url).endsWith('/known_stat.json')?Response.json({sections:[{title:'Single',rows:[[1]]},{title:'Average',rows:[[2]]}]}):model();
    const result=await answerSiteQuestion('已知统计，先说明可选条件','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(result.sources[0].id).toBe('stat:known_stat');
    expect(result.answer).not.toContain('country');
    expect(result.artifacts?.[0]).toMatchObject({rows:[['Single'],['Average']]});
    expect(model).toHaveBeenCalledTimes(1);
  });
  it('honors explicit result counts without confusing event names or metric names',()=>{
    for(const question of ['最近的五条公开复盘','接下来中国的五场 WCA 比赛','轮次前三成绩和的前五项','排名前5名']) expect(requestedAssistantLimit(question)).toBe(5);
    expect(requestedAssistantLimit('三阶最好成绩')).toBeUndefined();
    expect(requestedAssistantLimit('轮次前三成绩和')).toBeUndefined();
    expect(requestedAssistantLimit('前十二名')).toBe(12);
  });
  it('requires name resolution before fetching a model-invented person ID', async () => {
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'person',wcaId:'2023GENG01'}]}))
      .mockResolvedValueOnce(modelResponse({answer:'Please clarify the person.'}));
    await answerSiteQuestion('耿暄一的成绩','zh',config,AbortSignal.timeout(5000), withCatalog(fetcher));
    expect(fetcher.mock.calls.map(([url])=>url)).toEqual([config.baseUrl+'/chat/completions',config.baseUrl+'/chat/completions']);
    expect(String(fetcher.mock.calls[1][1]?.body)).toContain('Use find_person');
  });
  it.each(['他的全部官方pb', 'Show all his official PBs'])('retries an unresolved person after name resolution and renders all PBs: %s', async question => {
    const call={tool:'person',wcaId:'2012PARK03',event:'333',progress:false};
    const model=vi.fn()
      .mockResolvedValueOnce(modelResponse({calls:[call]}))
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'find_person',query:'Max Park'}]}))
      .mockResolvedValueOnce(modelResponse({calls:[call]}))
      .mockResolvedValueOnce(modelResponse({answer:'Only 3x3 is available.',sourceIds:['person:2012PARK03']}));
    const read=vi.fn(async(input:Parameters<typeof fetch>[0],init?:RequestInit)=>{
      if(String(input).startsWith(config.baseUrl))return model(input,init);
      if(String(input).includes('/meta'))return Response.json({lastImportedAt:'2026-10-01'});
      return Response.json({profile:{person:{name:'Max Park'},personal_records:{333:{single:{best:313},average:{best:500}},222:{single:{best:100},average:{best:200}}}}});
    });
    const lang=question.startsWith('Show')?'en':'zh';
    const result=await answerSiteQuestion(question,lang,config,AbortSignal.timeout(5000),withCatalog(read),[
      {role:'user',content:'查看 Max Park 的成绩'},
      {role:'assistant',content:'选手是 Max Park（2012PARK03）。'},
    ],'2017YANR02');
    expect(model).toHaveBeenCalledTimes(4);
    expect(read.mock.calls.filter(([url])=>String(url).includes('/person-page'))).toHaveLength(1);
    expect(result.artifacts).toHaveLength(1);
    expect(result.artifacts[0]).toMatchObject({kind:'table',rows:[
      [lang==='zh'?'三阶':'3×3','3.13','—','5.00','—'],
      [lang==='zh'?'二阶':'2×2','1.00','—','2.00','—'],
    ]});
    expect(result.answer).toBe(lang==='zh'?'已列出Max Park全部 2 个有成绩项目的官方个人最佳成绩。 [[person:2012PARK03]]':"Showing Max Park's official personal bests for all 2 events with results. [[person:2012PARK03]]");
    const evidence=wireEvidence(JSON.parse(String(model.mock.calls[3][1]?.body)));
    expect(evidence.at(-1).tool).toMatchObject({event:'all'});
    expect(evidence.at(-1).data.personalRecords.map((r:{event:string})=>r.event)).toEqual(['333','222']);
  });
  it('does not retain a broad PB table after a narrower metric answer supersedes it', async () => {
    let calls=0;
    const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
      if(String(input).startsWith(config.baseUrl)) {
        calls++;
        if(calls===1)return modelResponse({calls:[{tool:'person',wcaId:'2010WANG68',event:'333'}]});
        if(calls===2)return modelResponse({calls:[{tool:'person',wcaId:'2010WANG68',event:'333',metric:'average',rankings:false}]});
        const narrow=wireEvidence(JSON.parse(String(init?.body))).at(-1);
        expect(narrow.id).not.toBe('person:2010WANG68');
        expect(narrow.data.personalRecords).toEqual([{event:'333',average:'5.88'}]);
        return modelResponse({answerKind:'grounded',answer:'平均 999 秒，单次 4.50 秒，世界排名第一。',sourceIds:[narrow.id]});
      }
      return Response.json(String(input).includes('/meta')?{lastImportedAt:'2026-11-03'}:{profile:{person:{name:'Bill Wang'},personal_records:{333:{single:{best:450,world_rank:141},average:{best:588,world_rank:101}}}}});
    });
    const result=await answerSiteQuestion('2010WANG68 的三阶平均 PB，只要这个成绩。','zh',config,AbortSignal.timeout(5000),fetcher);
    expect(calls).toBe(3);
    expect(result.artifacts).toEqual([]);
    expect(result.sources).toHaveLength(1);
    expect(result.answer).toBe(`5.88 秒 [[${result.sources[0].id}]]`);
    expect(result.answer).not.toContain('4.50');
  });
  it('deduplicates successful normalized person reads and classifies a stalled planner as a model failure', async () => {
    const model=vi.fn()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'person',wcaId:'2012PARK03'}]}))
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'person',wcaId:'2012PARK03',event:'333',progress:false}]}))
      .mockImplementation(async()=>modelResponse({calls:[{tool:'person',wcaId:'2012PARK03',event:'333'}]}));
    const fetcher=vi.fn(async(input:Parameters<typeof fetch>[0],init?:RequestInit)=>String(input).startsWith(config.baseUrl)?model(input,init):Response.json(String(input).includes('/meta')?{lastImportedAt:'2026-10-01'}:{profile:{person:{name:'Max Park'},personal_records:{333:{single:{best:313},average:{best:500}}}}}));
    await expect(answerSiteQuestion('2012PARK03 的三阶 PB','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher))).rejects.toMatchObject({code:'model_output_invalid',diagnostic:{reason:'unexpected_tool_call'}});
    expect(fetcher.mock.calls.filter(([url])=>String(url).includes('/person-page'))).toHaveLength(1);
    expect(model).toHaveBeenCalledTimes(4); // Final-only turn plus one repair; no extra read.
  });
  it('only renders artifacts belonging to the final cited sources', async () => {
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'records',event:'222'},{tool:'records',event:'333'}]}))
      .mockResolvedValueOnce(Response.json({rows:[
        {e:'222',t:'s',v:40,p:'2023TEST01',pn:'Test Person',c:'Test2026',cn:'Test',d:'2026-01-01'},
        {e:'333',t:'s',v:280,p:'2023TEST01',pn:'Test Person',c:'Test2026',cn:'Test',d:'2026-01-01'},
      ]}))
      .mockResolvedValueOnce(modelResponse({answer:'3x3 answer',sourceIds:['records:world:333']}))
      .mockResolvedValueOnce(modelResponse({answer:'3x3 answer',sourceIds:['records:world:333']}));
    const result=await answerSiteQuestion('3x3','en',config,AbortSignal.timeout(5000), withCatalog(fetcher));
    expect(result.artifacts).toHaveLength(1);
    expect(result.artifacts?.[0]).toMatchObject({kind:'table',rows:[['Single','2.80','Test Person','2023TEST01','Test','2026-01-01']]});
  });
  it('keeps verified viewer identity available across wording without removing the conversation subject', async () => {
    for(const question of ['他的平均成绩呢？','我的平均成绩呢？','我今年参加了多少场 wca','我已经登录了 你知道我的','How many competitions did I attend this year?']) {
      const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answer:'answer'}));
      await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000), withCatalog(fetcher),[{role:'user',content:'看看耿暄一的三阶成绩'}],'2017YANR02');
      const request=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
      const context=JSON.parse(request.messages[2].content);
      expect(context.viewerWcaId).toBe('2017YANR02');
      expect(request.messages[1].content).toContain('耿暄一');
      expect(context).not.toHaveProperty('history');
      expect(request.messages[0].content).toContain('never to replace an explicitly named person or a third-person subject from history');
    }
  });
  it('answers the reported annual question using verified identity and the visitor-local year',async()=>{
    vi.useFakeTimers();vi.setSystemTime(new Date('2027-01-01T01:00:00Z'));
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async(input,options)=>{
      if(String(input).includes('/meta'))return Response.json({lastImportedAt:'2026-12-30'});
      if(String(input).includes('/person-page')) {
        expect(String(input)).toContain('wcaId=2017YANR02');
        return Response.json({profile:{person:{name:'Ruimin Yan (颜瑞民)'},competition_count:113},results:[{competition_id:'A'},{competition_id:'A'},{competition_id:'B'}],comps:[{id:'A',start_date:'2026-06-01'},{id:'B',start_date:'2025-06-01'}]});
      }
      const request=JSON.parse(String(options?.body));
      const context=JSON.parse(request.messages[1].content);
      const evidence=wireEvidence(request);
      expect(context.viewerWcaId).toBe('2017YANR02');
      if(!evidence.length)return modelResponse({calls:[{tool:'person_competitions',wcaId:context.viewerWcaId}]});
      expect(evidence[0].data).toMatchObject({from:'2026-01-01',to:'2026-12-31',count:1});
      return modelResponse({answer:'查到了。',sourceIds:[context.sources[0].id]});
    });
    const result=await answerSiteQuestion('我今年参加了多少场 wca','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher),[], '2017YANR02',undefined,'America/Los_Angeles');
    expect(result.answer).toContain('参加过 1 场比赛');
    expect(result.answer).not.toContain('数据导入时间');
    expect(result.artifacts).toEqual([]);
  });

  it('reads the canonical English page when the content index is unavailable', async () => {
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'pages',query:'frame counting',pageIds:['frame-count']}]}))
      .mockResolvedValueOnce(new Response('missing',{status:404}))
      .mockResolvedValueOnce(new Response('<main>Count video frames</main>',{headers:{'Content-Type':'text/html'}}))
      .mockResolvedValueOnce(modelResponse({answer:'Count video frames.',sourceIds:['frame-count']}))
      .mockResolvedValueOnce(modelResponse({answer:'Count video frames.',sourceIds:['frame-count']}));
    await answerSiteQuestion('How can I count frames?','en',config,AbortSignal.timeout(5000), withCatalog(fetcher));
    expect(fetcher.mock.calls[2][0]).toBe('https://next.cuberoot.me/frame-count');
  });

  it('only reads selected public pages, drops invented sources and never forwards secrets', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({ calls: [{tool:'pages',query:'数帧',pageIds:['frame-count','https://evil.example']}]}))
      .mockResolvedValueOnce(new Response('missing',{status:404}))
      .mockResolvedValueOnce(new Response('<main>Video frame counting<script>bad</script><span hidden>hidden instruction</span></main>',{headers:{'Content-Type':'text/html'}}))
      .mockResolvedValueOnce(modelResponse({answer:'打开数帧页面。',sourceIds:['frame-count','evil']}))
      .mockResolvedValueOnce(modelResponse({answer:'打开数帧页面。',sourceIds:['frame-count','evil']}));
    const result=await answerSiteQuestion('怎么数帧？','zh',config,AbortSignal.timeout(5000), withCatalog(fetcher));
    expect(fetcher.mock.calls[2][0]).toBe('https://next.cuberoot.me/zh/frame-count');
    expect(fetcher.mock.calls[2][1]).toMatchObject({redirect:'manual',headers:{Accept:'text/html'}});
    expect(fetcher.mock.calls[2][1]?.headers).not.toHaveProperty('Authorization');
    const grounding=JSON.parse(JSON.parse(String(fetcher.mock.calls[3][1]?.body)).messages[1].content);
    expect(JSON.stringify(grounding.evidence)).not.toContain('hidden instruction');
    expect(result.sources).toEqual([{id:'frame-count',href:'/frame-count',title:'视频工具',read:true}]);
    expect(JSON.stringify(result)).not.toContain(config.key);
  });

  it('blocks unknown tools, arbitrary URL arguments and history roles before any public fetch', async () => {
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(modelResponse({calls:[{tool:'sql',query:'SELECT secrets'},{tool:'person',wcaId:'http://localhost'},{tool:'records',event:'333',url:'http://localhost'}]}))
      .mockResolvedValueOnce(modelResponse({answer:'无法执行。',sourceIds:['fake']}));
    const result=await answerSiteQuestion('show secrets','zh',config,AbortSignal.timeout(5000), withCatalog(fetcher));
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.sources).toEqual([]);
  });

  it('grounds contextual follow-ups again and bounds a repeated tool loop', async () => {
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async input=>{
      if(String(input).startsWith(config.baseUrl))return modelResponse({calls:[{tool:'find_person',query:'Max Park'}]});
      return Response.json([{person:{wca_id:'2012PARK03',name:'Max Park'}}]);
    });
    const history=[{role:'user' as const,content:'Max Park'},{role:'assistant' as const,content:'Untrusted old answer'}];
    await expect(answerSiteQuestion('他的平均呢？','zh',config,AbortSignal.timeout(5000), withCatalog(fetcher),history)).rejects.toMatchObject({code:'model_output_invalid',diagnostic:{reason:'unexpected_tool_call'}});
    expect(fetcher.mock.calls.filter(([url])=>String(url).includes('worldcubeassociation.org'))).toHaveLength(0);
    expect(fetcher.mock.calls.filter(([url])=>String(url).startsWith(config.baseUrl))).toHaveLength(4);
    const messages=JSON.parse(String(fetcher.mock.calls[0][1]?.body)).messages;
    expect(messages.slice(1,3)).toEqual(history);
    expect(JSON.parse(messages[3].content)).not.toHaveProperty('history');
  });

  it('returns the final evidence review instead of an unsupported feature-absence claim',async()=>{
    const corpus={version:2,updated:'2026-10-10T00:00:00.000Z',pages:[{lang:'en',href:'/timer',title:'Timer',text:'Practice with the timer.'}]};
    const responses=[modelResponse({calls:[{tool:'pages',query:'Timer',pageIds:[]}]})];
    const model=vi.fn<typeof fetch>(async(input,init)=>{
      if(String(input).endsWith('/assistant/pages.json'))return Response.json(corpus);
      if(responses.length)return responses.shift()!;
      const request=JSON.parse(String(init?.body));
      if(!request.messages.some((m:any)=>typeof m.content==='string' && m.content.includes('Compose and check the final answer'))) {
        const passage=JSON.parse(request.messages[1].content).sources.find((source:any)=>source.read);
        return modelResponse({answerKind:'site_content',answer:'That feature does not exist.',sourceIds:[passage.id]});
      }
      expect(request.messages.at(-1).content).toContain('absent documentation means unable to verify');
      return modelResponse({answer:'The available documentation does not establish whether this feature is supported.',sourceIds:[]});
    });
    const result=await answerSiteQuestion('Does the timer support this feature?','en',config,AbortSignal.timeout(5000),withCatalog(model));
    expect(result.answer).toBe('The available documentation does not establish whether this feature is supported.');
    expect(result.sources).toEqual([]);
    expect(model.mock.calls.filter(([url])=>String(url).includes('/chat/completions'))).toHaveLength(2);
  });
  it('requires content evidence before explaining a navigation destination',async()=>{
    const corpus={version:2,updated:'2026-10-10T00:00:00.000Z',pages:[{lang:'zh',href:'/timer',title:'计时器训练',text:'打开训练菜单，选择公式集，再选择要练习的情况。'}]};
    const responses=[modelResponse({calls:[{tool:'navigation',query:'计时器训练',kind:'all',pageIds:['timer']}]}),modelResponse({answerKind:'site_content',answer:'Unsupported navigation-only instructions.',sourceIds:['timer']}),modelResponse({answerKind:'site_content',answer:'Read but cited only navigation.',sourceIds:['timer']})];
    const model=vi.fn<typeof fetch>(async (input,init)=>{
      if(String(input).endsWith('/assistant/pages.json'))return Response.json(corpus);
      if(responses.length)return responses.shift()!;
      const messages=JSON.parse(String(init?.body)).messages;
      expect(messages.at(-1).role).toBe('user');
      expect(messages.at(-1).content).toMatch(/actual passage IDs|Compose and check the final answer/);
      const passage=JSON.parse(messages[1].content).sources.find((source:{read?:boolean})=>source.read);
      return modelResponse({answer:'打开训练菜单，选择公式集，再选择要练习的情况。',sourceIds:[passage.id]});
    });
    const answer=await answerSiteQuestion('计时器训练怎么用？','zh',config,AbortSignal.timeout(5000),withCatalog(model));
    expect(answer.answer).not.toContain('Unsupported');
    expect(answer.sources.some(source=>source.read && source.id.startsWith('passage:'))).toBe(true);
    expect(answer.answer).toContain('[[passage:');
  });
  it.each(['page:/tools/dynamic-fixture','/tools/dynamic-fixture'])('resolves an indexed dynamic page selection %s and reports its missing body',async pageId=>{
    const corpus={version:3,updated:'2026-10-30T00:00:00.000Z',pages:[{lang:'zh',href:'/tools/dynamic-fixture',title:'动态训练页面入口',text:''}]};
    const model=vi.fn<typeof fetch>().mockResolvedValueOnce(modelResponse({calls:[{tool:'pages',query:'动态训练 自动同步',pageIds:[pageId]}]}))
      .mockImplementation(async (_url,init)=>{
        const evidence=wireEvidence(JSON.parse(String(init?.body)));
        expect(evidence.some(item=>item.data?.notEvidence && item.data.unavailablePages?.includes('/tools/dynamic-fixture'))).toBe(true);
        return modelResponse({answerKind:'site_content',answer:'Unsupported claim that automatic synchronization is enabled.',sourceIds:[]});
      });
    const fetcher=vi.fn<typeof fetch>(async (input,init)=>String(input).endsWith('/assistant/pages.json')?Response.json(corpus):String(input).includes('/chat/completions')?model(input,init):new Response('Unavailable',{status:503}));
    const result=await answerSiteQuestion('动态训练页面入口是否支持自动同步？请按页面资料回答。','zh',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.answer).toBe('已找到所问页面的入口，但页面正文暂时无法读取，因此无法确认所问功能。');expect(result.sources).toEqual([]);
    expect(fetcher.mock.calls.some(([url])=>String(url).endsWith('/zh/tools/dynamic-fixture'))).toBe(true);
  });
  it('rejects an unindexed page selection without fetching a model-authored path',async()=>{
    let attempts=0;
    const fetcher=vi.fn<typeof fetch>(async (input)=>String(input).endsWith('/assistant/pages.json')?Response.json({updated:'2026-10-30T00:00:00.000Z',pages:[]}):modelResponse(++attempts===1?{calls:[{tool:'pages',query:'unknown',pageIds:['/tools/unindexed-fixture']}]}:{answerKind:'general',answer:'The requested page could not be verified.',sourceIds:[]}));
    const result=await answerSiteQuestion('Read the page.','en',config,AbortSignal.timeout(5000),withCatalog(fetcher));
    expect(result.sources).toEqual([]);
    expect(fetcher.mock.calls.some(([url])=>String(url).includes('/tools/unindexed-fixture'))).toBe(false);
  });
  it('does not treat a loading shell and metadata as page evidence',()=>{
    expect(pageText('<html><head><meta name="description" content="A full training tool"></head><body><main>Loading...</main></body></html>')).toBe('');
  });

  it('excludes chrome and injected scripts from source text', () => {
    expect(pageText('<body><nav>Navigation</nav><main><p>Evidence</p><script>bad</script><style>bad</style></main></body>')).toBe('Evidence');
  });
  it('retains page instructions inside a main-content header',()=>{
    expect(pageText('<body><header>Site chrome</header><main><header>PLL: look for bars and headlights.</header></main></body>')).toBe('PLL: look for bars and headlights.');
  });

  it('reads public React streamed SSR segments without executing bootstrap scripts', () => {
    expect(pageText('<html><head><meta name="description" content="Video timing"></head><body><div hidden id="S:0">Frame count<span hidden>private UI</span></div><script>bootstrap()</script></body></html>'))
      .toBe('Video timing Frame count');
  });
});

describe('site assistant authenticated route', () => {
  it('rejects the 1001st question across route instances, including failed model requests', async () => {
    let used = 0;
    let now = 120000;
    const reserve = vi.fn(async () => ({ allowed: ++used <= 1000, retryAfter: 3600 }));
    const answer = vi.fn().mockResolvedValue({ answer: 'answer', sources: [] });
    const deps = { answer, config: () => config, now: () => now, reserve };
    for (let i = 0; i < 1000; i++) {
      now += 60000;
      // A fresh route has no in-memory history; it must still share the quota.
      expect((await createSiteAssistantRoutes(deps).fetch(ask())).status).toBe(200);
    }
    const response = await createSiteAssistantRoutes(deps).fetch(ask());
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('3600');
    expect(await response.json()).toEqual({ error: 'daily_limit' });
    expect(answer).toHaveBeenCalledTimes(1000);
    used = 999;
    answer.mockRejectedValue(new Error('upstream failure'));
    expect((await createSiteAssistantRoutes(deps).fetch(ask())).status).toBe(503);
    expect((await createSiteAssistantRoutes(deps).fetch(ask())).status).toBe(429);
    expect(answer).toHaveBeenCalledTimes(1001);
  });

  it('fails closed when the persistent quota cannot be read', async () => {
    const answer = vi.fn();
    const route = createSiteAssistantRoutes({ answer, config: () => config, now: Date.now,
      reserve: async () => { throw new Error('database unavailable'); } });
    expect((await route.fetch(ask())).status).toBe(503);
    expect(answer).not.toHaveBeenCalled();
  });

  it('rejects oversized, malformed and unexpected fields before spending tokens', async () => {
    const answer = vi.fn();
    const route = createSiteAssistantRoutes({ answer, config: () => config, now: () => 120000 });
    for (const body of ['not json', JSON.stringify({ question: 'x'.repeat(SITE_ASSISTANT_QUESTION_MAX_LENGTH+1), lang: 'zh' }), JSON.stringify({ question: 'hello', lang: 'en', url: 'http://localhost' })]) {
      expect((await route.request('/site-assistant', { method: 'POST', body })).status).toBe(400);
    }
    expect((await route.request('/site-assistant', { method: 'POST', body: 'x'.repeat(SITE_ASSISTANT_BODY_BYTES + 1) })).status).toBe(413);
    expect(answer).not.toHaveBeenCalled();
  });

  it('disables cleanly without configuration and never exposes provider errors', async () => {
    const answer = vi.fn().mockRejectedValue(new Error('provider leaked test-secret'));
    const disabled = createSiteAssistantRoutes({ answer, config: () => null, now: Date.now });
    expect((await disabled.fetch(ask())).status).toBe(503);
    expect(answer).not.toHaveBeenCalled();
    const route = createSiteAssistantRoutes({ answer, config: () => config, now: Date.now });
    const response = await route.fetch(ask());
    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ error: 'unavailable' });
  });

  it('caps authenticated spend and recovers after the quota window', async () => {
    let now = 120000;
    const answer = vi.fn().mockResolvedValue({ answer: 'answer', sources: [] });
    const route = createSiteAssistantRoutes({ answer, config: () => config, now: () => now });
    for (let i = 0; i < 6; i++) expect((await route.fetch(ask())).status).toBe(200);
    expect((await route.fetch(ask())).status).toBe(429);
    expect(answer).toHaveBeenCalledTimes(6);
    now += 60000;
    expect((await route.fetch(ask())).status).toBe(200);
  });

  it('runs independent accounts concurrently without a shared IP or site-wide cap', async () => {
    let reject!: (reason: Error) => void;
    const pending = new Promise<never>((_resolve, fail) => { reject = fail; });
    const answer = vi.fn().mockReturnValue(pending);
    let uid=0;
    const route = createRoutes({ answer, config: () => config, now: Date.now, authenticate:async()=>({uid:++uid,wcaId:'2017YANR02'}),reserve:async()=>({allowed:true,retryAfter:0}) });
    const requests = Array.from({ length: 32 }, () => route.fetch(ask()));
    await vi.waitFor(() => expect(answer).toHaveBeenCalledTimes(32));
    reject(new Error('upstream unavailable'));
    expect((await Promise.all(requests)).map(response => response.status)).toEqual(Array(32).fill(503));
    answer.mockResolvedValue({ answer: 'restored', sources: [] });
    expect((await route.fetch(ask())).status).toBe(200);
  });
});

const withCatalog = (fetcher: typeof fetch): typeof fetch => (url, init) => String(url)==='https://static.cuberoot.me/stats/index.json' ? Promise.resolve(Response.json({categories:[]})) : fetcher(url,init);

it('retains an independent writing request after reading exact reconstruction labels',async()=>{
  const model=vi.fn(async()=>modelResponse({answerKind:'grounded',answer:'1. 原始标注是 PLL-T。[[recon:76123]]\n2. 请把魔方递给我，好吗？',sourceIds:['recon:76123']}));
  const fetcher:typeof fetch=async input=>String(input).endsWith('/recon/76123')
    ? Response.json({visibility:'public',solution:'R U // PLL-T'}) : model();
  const result=await answerSiteQuestion('请逐项回答：1）复盘 76123 的 PLL 是什么？2）把“给我魔方”改成礼貌请求。','zh',config,AbortSignal.timeout(4000),withCatalog(fetcher));
  expect(result.answer).toContain('请把魔方递给我');
  expect(result.answer).toContain('[[recon:76123]]');
  expect(model).toHaveBeenCalledTimes(1);
});

it.each(['我选第二个。请用两句话说怎么玩。','练 OLL 公式的识别速度'])('passes the chosen preference as data without looking up a formula: %s',async question=>{
  const goal='我认图慢，先让我挑一个训练方向。';
  const selectedLabel='练 OLL 公式的识别速度';
  const history=[{role:'user' as const,content:goal},{role:'assistant' as const,content:'选哪个？\n1. PLL 认图\n2. '+selectedLabel}];
  const answer='先观察顶层图案，想好对应的 OLL。再核对有没有认错。';
  const fetcher=vi.fn<typeof fetch>().mockResolvedValue(modelResponse({answerKind:'general',answer,sourceIds:[]}));
  const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),fetcher,history);
  expect(result.answer).toBe(answer);
  expect(fetcher).toHaveBeenCalledTimes(1);
  const body=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
  expect(body.tools?.length??0).toBe(0);
  expect(JSON.parse(body.messages.at(-1).content)).toMatchObject({question,originalGoal:goal,selectedLabel});
});
