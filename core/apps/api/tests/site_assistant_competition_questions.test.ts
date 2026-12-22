import {expect,it,vi} from 'vitest';
import {answerSiteQuestion,canReadPublicResult} from '../src/utils/site_assistant.js';
import {firstCompetitionGuide} from '../src/utils/site_assistant_wca_faq.js';
import {namedBestWithWorldRanks,personalRankRequest} from '../src/utils/site_assistant_scope.js';
import {asksForWorldRecordRecon,worldRecordReconRequest} from '../src/utils/site_assistant_record_recon.js';
import {upcomingDirectoryRequest} from '../src/utils/site_assistant_competition_lookup.js';

const id = '2019TEST01';
const ask = (q:string, fetcher:typeof fetch, viewer?:string) => answerSiteQuestion(q,'zh',null,AbortSignal.timeout(5000),fetcher,[],viewer,undefined,'UTC',[],'fast');

it.each(['fast','auto','deep'] as const)('serves the newcomer checklist without model or page reads in %s',async thinking=>{
  const question = '第一次参加比赛需要注意些什么';
  expect(canReadPublicResult({question,history:[],provider:'openai',thinking})).toBe(true);
  const fetcher=vi.fn();
  expect((await answerSiteQuestion(question,'zh',{key:'fixture',baseUrl:'https://model.invalid/v1',model:'qwen3.8-flash'},
    AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],thinking)).answer).toMatch(/报名.*分组[\s\S]+裁判[\s\S]+签字/);
  expect(fetcher).not.toHaveBeenCalled();
  expect(firstCompetitionGuide('第一次参加比赛需要注意些什么，上海报名费是多少？','zh')).toBeUndefined();
});

it.each([
  ['我的成绩在中国排名多少','中国排名','738','310'],
  ['我的三阶世界排名是多少','世界排名','5874','2053'],
])('selects the requested columns and values for %s',async(q,label,single,average)=>{
  const ranks={person:{name:'Test',country_iso2:'CN'},personal_records:{333:{single:{best:750,world_rank:5874,country_rank:738},average:{best:803,world_rank:2053,country_rank:310}}}};
  const result=await ask(q,async url=>Response.json(String(url).includes('person-page')?{profile:ranks}:{}),id);
  expect(result.artifacts).toMatchObject([{columns:['项目','单次',label,'平均',label],rows:[['三阶','7.50',single,'8.03',average]]}]);
});
it('never substitutes a foreign national rank or the world rank for missing Chinese results',async()=>{
  const q='我的三阶单次在中国排名多少';
  const lookup=(iso:string)=>ask(q,async url=>Response.json(String(url).includes('person-page') ?
    {profile:{person:{name:'Test',country_iso2:iso},personal_records:{333:{single:{best:750,world_rank:5874,country_rank:null}}}}}:{}),id);
  expect((await lookup('US')).artifacts).toEqual([]);
  expect((await lookup('CN')).artifacts).toMatchObject([{rows:[['三阶','7.50','—']]}]);
  expect(personalRankRequest('我去年在中国的平均排名是多少')).toBeUndefined();
  expect(personalRankRequest('帮我查他在中国的排名')).toBeUndefined();
});

it.each([true,false])('reads the correct solve or reports missing reconstruction (published=%s)', async published=>{
  const competition='ExampleOpen2026';
  const row={id:42,personId:id,person:'Test',compWcaId:competition,event:'3x3',official:'wca',value:'2.51',visibility:'public',solution:"x // insp\nR U // finish",optimalScramble:"U' R'"};
  const fetcher=vi.fn(async(input:RequestInfo|URL)=>{
    const path=new URL(String(input)).pathname;
    if(path.endsWith('world.json'))return Response.json({updated:'2026-12-01',rows:[{e:'333',t:'s',v:251,p:id,pn:'Test',c:competition,cn:'Example Open',d:'2026-10-05'}]});
    if(path.endsWith('/recon/list'))return Response.json([{...row,id:7,compWcaId:'Other2026'},...(published?[row]:[])]);
    if(path.endsWith('/recon/42'))return Response.json(row);
    if(path.endsWith('comp_names_zh.json'))return Response.json({});
    throw Error('unexpected request '+path);
  });
  const answer=await ask('复盘当前三阶单次世界记录',fetcher);
  if(published){
    expect(answer.answer).toContain('等效打乱');
    expect(answer.artifacts).toMatchObject([{rows:[['1','x // insp'],['2','R U // finish']]}]);
    expect(answer.sources.map(s=>s.href)).toContain('/recon/42');
  } else expect(answer.answer).toMatch(/暂未找到/);
  expect(asksForWorldRecordRecon('当前三阶单次世界纪录是多少')).toBe(false);
});

it('keeps date and region constraints on simple and compound calendar requests',()=>{
  expect(upcomingDirectoryRequest('最近有什么比赛？',[],'2026-12-25')).toMatchObject({from:'2026-12-25',to:'2027-01-07',upcoming:true});
  expect(upcomingDirectoryRequest('请问，有哪些即将举办的魔方比赛呢？',[],'2026-12-25')).toMatchObject({from:'2026-12-25',to:'2027-01-07'});
  expect(upcomingDirectoryRequest('最近在中国有哪些比赛？',[])).toMatchObject({country:'CN'});
  expect(upcomingDirectoryRequest('最近有哪些比赛，报名截止日期呢？',[])).toBeUndefined();
  expect(upcomingDirectoryRequest('最近有什么比赛？',[{role:'user',content:'上海的比赛呢？'}])).toBeUndefined();
});

it('keeps only the active directory, personal rank, or guide topic across short follow-ups',()=>{
  const turns=(...lines:string[])=>lines.map(content=>({role:'user',content}));
  expect(upcomingDirectoryRequest('那韩国呢？',turns('日本近期有什么比赛？','改看加拿大的。'))?.country).toBe('KR');
  expect(upcomingDirectoryRequest('那韩国呢？',turns('日本三阶全国纪录是多少？'))).toBeUndefined();
  expect(personalRankRequest('平均呢？',turns('我的二阶在全国排第几名？','换成世界排名呢？'))).toEqual({event:'222',metric:'average',rankRegion:'world'});
  expect(personalRankRequest('平均呢？',turns('我的三阶在全国排名多少？','介绍一下另一名选手'))).toBeUndefined();
  expect(firstCompetitionGuide('停表之后我要做什么？','zh',turns('我第一次参赛怎么准备？'))?.answer).toContain('保持魔方原样');
  expect(firstCompetitionGuide('我第一次参赛怎么准备，报名费是多少？','zh')).toBeUndefined();
});

it('keeps a reconstruction in scope only for questions it covers',()=>{
  expect(worldRecordReconRequest('这把有官方打乱吗？',[{role:'user',content:'三阶单次世界纪录这把怎么拧出来的？'}])).toBe('scramble');
  expect(worldRecordReconRequest('分析当前三阶单次世界纪录和我上次成绩的差距')).toBeUndefined();
  expect(worldRecordReconRequest('复盘2019年的三阶单次WR')).toBeUndefined();
  expect(worldRecordReconRequest('这把用什么方法？')).toBeUndefined();
});

it('keeps both current PBs and world ranks together without dropping narrower constraints',()=>{
  const q='耿暄一的三阶个人最好单次和平均各是多少？请给出对应世界排名和数据来源。';
  expect(namedBestWithWorldRanks('耿暄一的三阶单次和平均成绩、世界排名分别是多少？请给出来源。')).toEqual({name:'耿暄一',event:'333',view:'records'});
  expect(namedBestWithWorldRanks(q)).toEqual({name:'耿暄一',event:'333',view:'records'});
  expect(canReadPublicResult({question:q,provider:'bailian',thinking:'fast',history:[]})).toBe(true);
  for (const other of [q.replace('世界排名','全国排名'),q.replace('个人最好','去年年底的个人最好'),q+'也列出每次比赛。'])
    expect(namedBestWithWorldRanks(other)).toBeUndefined();
});

it.each([2,null])('retains both results, available ranks and their profile citation (average rank %s)',async rank=>{
  const name='Xuanyi Geng (耿暄一)', wcaId='2023GENG02';
  const answer=await ask('耿暄一的三阶个人最好单次和平均各是多少？请给出对应世界排名和数据来源。',async input=>{
    const url=new URL(String(input));
    if (url.pathname.endsWith('/search/persons')) return Response.json({result:[{name,wca_id:wcaId,country_iso2:'CN'}]});
    if (url.pathname.endsWith('/person-page')) return Response.json({profile:{person:{name,country_iso2:'CN'},personal_records:{333:{single:{best:251,world_rank:1},average:{best:367,world_rank:rank}}}}});
    if (url.pathname.endsWith('/meta')) return Response.json({lastImportedAt:'2026-12-07'});
    return Response.json([]);
  });
  expect(answer.answer).toContain('单次 2.51（世界第 1 名）');
  expect(answer.answer).toContain(rank?'平均 3.67（世界第 2 名）':'平均 3.67（暂无世界排名）');
  expect(answer.sources).toMatchObject([{href:'/wca/persons/'+wcaId,read:true}]);
  expect(answer.artifacts).toMatchObject([{rows:[['三阶','2.51','1','3.67',rank?'2':'—']]}]);
});
