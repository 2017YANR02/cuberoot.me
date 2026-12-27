import { expect, it, vi } from 'vitest';
import { answerSiteQuestion } from '../src/utils/site_assistant';
import { assistantAnswerContext } from '../src/utils/site_assistant_context';
import { ownerDataAnswer, ownerRequest } from '../src/utils/site_assistant_owner_data';
import { personDataAnswer } from '../src/utils/site_assistant_person_data';
import { assistantPublicReadUrl } from '../src/utils/site_assistant_published';
import { ownerDataViews, personDataPaths } from '@cuberoot/shared/site-assistant';

const id='2019WANY36';
const signal=new AbortController().signal;
const sample={wcaId:id,events:{'333':{single:{world:{year:2024,rank:3,value:311},country:{rank:2,year:2024,value:311}},
  average:{world:{year:2025,rank:1,value:408}}}}};
const ask = (question:string,fetcher:typeof fetch,viewer=id)=>answerSiteQuestion(question,'zh',null,signal,fetcher,[],viewer,undefined,'UTC',[],'auto',{viewerUserId:4});
it('allows only public data paths on loopback',()=>{
  for(const p of Object.values(personDataPaths).map(path=>path.replace(':id',id)))expect(assistantPublicReadUrl('https://api.cuberoot.me'+p,false,'3001')).toBe('http://127.0.0.1:3001'+p);
  for(const [p] of Object.values(ownerDataViews))if(p.startsWith('/'))expect(assistantPublicReadUrl('https://api.cuberoot.me'+p,false,'3001')).toBe('https://api.cuberoot.me'+p);
});
it('dispatches from real answer path, scopes a follow-up and reads fresh data',async()=>{
  const read=vi.fn(async()=>Response.json(sample));
  const answer=await ask('我三阶单次生涯最高世界排名是多少？',read);
  expect(answer.artifacts?.[0]).toMatchObject({rows:[['三阶','单次','世界','3','2024','3.11']]});
  const ctx=assistantAnswerContext(answer);
  expect(ctx?.queryScope?.kind).toBe('person-data');
  const next=await answerSiteQuestion('平均呢？','zh',null,signal,read,[],id,undefined,'UTC',[],'deep',{viewerUserId:4},ctx);
  expect(next.artifacts?.[0]).toMatchObject({rows:[['三阶','平均','世界','1','2025','4.08']]});
  expect(read).toHaveBeenCalledTimes(2);
});
it('checks source identity and keeps partial successes',async()=>{
  const a=await personDataAnswer(id+' 的曾用名和历史最佳排名','zh',undefined,undefined,
    async url=>url.includes('aka')?{wcaId:'2018XXXX01',former:[{name:'wrong',iso2:null}]}:sample,signal);
  expect(a?.result.answer).toContain('暂时无法');
  expect(JSON.stringify(a)).not.toContain('wrong');
  expect(a?.result.artifacts).toHaveLength(1);
});
it('asks for the exact person before reading',async()=>{
  const read=vi.fn();
  const a=await personDataAnswer('王艺衡的曾用名','zh',undefined,undefined,read,signal,async()=>[id,'2025WANY02'].map(wcaId=>({wcaId,name:'王艺衡',country:'China',match:'exact' as const,worldRank:null})));
  expect(a?.result.clarificationOptions).toHaveLength(2);
  expect(read).not.toHaveBeenCalled();
});
it('does not route private fields to the model or store their values in history',async()=>{
  const fetcher=vi.fn();
  expect((await ask('我个人资料里填的是哪座城市？',fetcher)).ownerView).toEqual({key:'profile',fields:['cityName']});
  expect((await ask('我的默认收货地址是什么？',fetcher)).ownerView?.selection).toBe('default');
  expect((await ask('我的地址是什么？',fetcher)).clarificationOptions).toHaveLength(3);
  expect(fetcher).not.toHaveBeenCalled();
  expect(ownerRequest('他的收货地址是什么')).toBeUndefined();
  expect(ownerRequest('如何修改我的个人资料')).toBeUndefined();
});
it('filters competitions with the authenticated account, not a client identity',async()=>{
  const profile=vi.fn(async()=>({countryIso2:'CN',cityName:'Nanjing',regionCode:'CN-JS',countrySource:'self' as const,birthDate:null,gender:null,fullName:'secret'}));
  const read=async(url:string)=> url.includes('comp_names')?{}:[{country:'CN',id:'Nanjing2099',name:'Nanjing',city:'Nanjing, Jiangsu',start_date:'2099-01-01',end_date:'2099-01-02'},{country:'CN',id:'Suzhou2099',name:'Suzhou',city:'Suzhou',start_date:'2099-01-01',end_date:'2099-01-02'}];
  const askCity=(uid?:number)=>ownerDataAnswer('我所在城市有哪些比赛？','zh',uid,undefined,read,'UTC',signal,profile);
  await askCity();
  expect(profile).not.toHaveBeenCalled();
  const answer=await askCity(41);
  expect(profile).toHaveBeenCalledWith(41);
  expect(answer?.result.sources.map(s=>s.href)).toEqual(['/wca/comp/Nanjing2099']);
  expect(JSON.stringify(answer)).not.toContain('secret');
});
it('carries a private view type, never a profile value, through follow-ups',async()=>{
  const fetcher=vi.fn();
  const first=await ask('我个人资料的地址是什么？',fetcher);
  const ctx=assistantAnswerContext(first);
  expect(ctx?.queryScope).toMatchObject({kind:'owner-data',view:'profile'});
  const second=await answerSiteQuestion('那生日呢？','zh',null,signal,fetcher,[],id,undefined,'UTC',[],'auto',{viewerUserId:4},ctx);
  expect(second.ownerView).toEqual({key:'profile',fields:['birthDate']});
  expect(fetcher).not.toHaveBeenCalled();
  expect(ownerRequest('王艺衡的收货地址')).toBeUndefined();
  expect(ownerRequest('后台课程管理有多少门？')).toEqual({key:'admin-courses',count:true});
  expect(ownerRequest('我的学员有多少名')).toEqual({key:'instructor-students',count:true});
  expect(ownerRequest('怎么修改收货地址')).toBeUndefined();
});
it('filters events before the schedule limit, distinguishes missing events and carries filters to another month',async()=>{
  const profile=async()=>({countryIso2:'CN',regionCode:'BJ',cityName:'Haidian',countrySource:'self' as const,birthDate:null,gender:null,fullName:null});
  const list=Array.from({length:26},(_,i)=>({id:'Beijing'+i,country:'CN',city:'Beijing',name:'Beijing',
    start_date:'2099-05-10',end_date:'2099-05-11',events:i===25?['333','222']:i===24?[]:['222']}));
  const read=async(url:string)=>url.includes('comp_names')?{}:list;
  const result=await ownerDataAnswer('我所在城市有哪些三阶比赛？','zh',1,undefined,read,'UTC',signal,profile);
  expect(result?.result.sources.map(s=>s.href)).toEqual(['/wca/comp/Beijing25']);
  expect(result?.result.answer).toContain('1 场尚未公布项目');
  const next=await ownerDataAnswer('下个月呢？','zh',1,result?.scope,read,'UTC',signal,profile);
  expect(next?.scope).toMatchObject({kind:'home-events',events:['333'],from:expect.any(String)});
  expect(next?.result.sources).toEqual([]);
});
it('uses the event subset calculator even if the full sum would look plausible',async()=>{
  const read=vi.fn(async(url:string)=>{
    const params=new URL(url).searchParams;
    return {wcaId:id,events:['333','222'],isAvg:params.get('isAvg')==='1',eventsDone:2,sowr:{total:6,rank:2},socr:null,sonr:null};
  });
  const a=await personDataAnswer('我的二阶和三阶单次名次和','zh',id,undefined,read,signal);
  expect(read).toHaveBeenCalledTimes(1);
  expect(read.mock.calls[0][0]).toContain('person-subset?');
  expect(a?.result.artifacts?.[0]).toMatchObject({rows:[['二阶, 三阶','单次','2','SOWR','6','2']]});
  const next=await personDataAnswer('换平均呢？','zh',id,a?.scope,read,signal);
  expect(read.mock.calls[1][0]).toContain('isAvg=1');
  expect(next?.result.artifacts?.[0]).toMatchObject({rows:[['二阶, 三阶','平均','2','SOWR','6','2']]});
});
it('a clarification preserves the competitor and metric, no failing source becomes a zero',async()=>{
  const first=await personDataAnswer('我的平均世界排名变化','zh',id,undefined,vi.fn(),signal);
  const read=vi.fn(async()=>({wcaId:id,eventId:'333',granularity:'month',rows:[{year:2025,month:3,
    single:540,average:630,singleWorldRank:15,singleCountryRank:9,singleContinentRank:10,avgWorldRank:32,avgContinentRank:22,avgCountryRank:16}]}));
  const a=await personDataAnswer(first!.result.clarificationOptions![0].reply,'zh',id,first!.scope,read,signal);
  expect(a?.result.artifacts?.[0]).toMatchObject({rows:[['2025-03','三阶','6.30','32']]});
  const live=await personDataAnswer('我的直播成绩','zh',id,undefined,async()=>({wcaId:id,comps:[],results:[],unavailable:true}),signal);
  expect(live?.result.sources[0].read).toBe(false);
  expect(live?.result.answer).toContain('暂时无法读取');
});
it('uses the same rank formatter in planned and direct reads, rejects unknown sections',async()=>{
  const {toolCallSchema,runDataTool}=await import('../src/utils/site_assistant_tools');
  const spec={tool:'person' as const,wcaId:id,event:'333' as const,progress:false,section:'best' as const};
  expect(toolCallSchema.safeParse({...spec,section:'../../auth/profile'}).success).toBe(false);
  expect(toolCallSchema.safeParse({...spec,view:'profile'}).success).toBe(false);
  const planned=await runDataTool(spec,'zh',async()=>sample);
  const direct=await personDataAnswer('我三阶生涯最佳排名','zh',id,undefined,async()=>sample,signal);
  expect(planned.artifacts).toEqual(direct?.result.artifacts);
  expect(planned.artifacts[0]).toMatchObject({titleHref:'/wca/persons/'+id});
});
it('recognizes authorized collections without mistaking changes or addresses of others for reads',()=>{
  expect(ownerRequest('我的云盘还剩多少空间？')?.valueOf()).toMatchObject({key:'drive'});
  expect(ownerRequest('我今天的日程是什么？')).toMatchObject({key:'agenda',period:'今天'});
  expect(ownerRequest('我关注的赛事有哪些？')).toMatchObject({key:'follows'});
  expect(ownerRequest('How many unread notifications do I have in my account?')).toMatchObject({key:'unread'});
  expect(ownerRequest('我的默认收货地址是哪个城市？')).toMatchObject({key:'shipping-addresses',selection:'default',cityOnly:true});
  expect(ownerRequest('王艺衡的个人资料里填了地址吗？')).toBeUndefined();
  expect(ownerRequest('帮我删除好友')).toBeUndefined();
});
it('retains the filtered PB view across consecutive counts',async()=>{
  const read=vi.fn();
  const first=await ownerDataAnswer('我的二阶站内PB','zh',4,undefined,read,'UTC',signal);
  const count=await ownerDataAnswer('一共多少条？','zh',4,first?.scope,read,'UTC',signal);
  const again=await ownerDataAnswer('总共多少？','zh',4,count?.scope,read,'UTC',signal);
  expect(again?.result.ownerView).toEqual({key:'pb',count:true,events:['222']});
});
it('retains podium attempts, record badges and the same championship names as the page',async()=>{
  const answer=await personDataAnswer('我的锦标赛领奖台','zh',id,undefined,async()=>({wcaId:id,rows:[{
    compId:'Open2025',compName:'Open',compDate:'2025-01-01',eventId:'333',level:'_Asia',place:2,
    best:501,average:605,attempts:[501,605,605,605,-1],singleRecord:'NR',averageRecord:null,
  }]}),signal);
  expect(answer?.result.artifacts?.[0]).toMatchObject({rows:[[expect.any(String),'2025-01-01','三阶','亚洲','2','5.01','6.05','5.01, 6.05, 6.05, 6.05, DNF','NR','—']]});
});
it('distinguishes rank-sum subranks and returns every supplied tied combination',async()=>{
  const data={wcaId:id,single:{eventsDone:12,sowr:{rank:7,continentRank:5,countryRank:3,total:223},socr:null,sonr:null},
    average:null,bestSingle:null,bestAverage:null};
  const sums=await personDataAnswer('我的单次排名总和','zh',id,undefined,async()=>data,signal);
  expect(sums?.result.artifacts?.[0]).toMatchObject({rows:[['单次','SOWR','当前','223','7','—','5','3','12']]});
  const combos=await personDataAnswer('我的最佳项目组合','zh',id,undefined,async()=>({wcaId:id,inclCancelled:false,
    best:{average:{rank:1,comboCount:20,combos:[['333','222'],['444','555']]}}}),signal);
  expect(combos?.result.artifacts?.[0]).toMatchObject({rows:[['平均','1','20','三阶, 二阶 / 四阶, 五阶']]});
});
it('uses the profile province to separate identically spelled cities before counting competitors or matches',async()=>{
  const directory=['Suzhou, Anhui','Suzhou, Jiangsu','Suzhou'].map((city,i)=>({
    country:'CN',id:'Open'+i,name:'Open',city,start_date:'2099-05-11',end_date:'2099-05-11'}));
  for(const [regionCode,cityName,index,city] of [['AH','Suzhou',0,'宿州市'],['JS','SuZhou',1,'苏州市']] as const){
    const profile=async()=>({countryIso2:'CN',regionCode,cityName,countrySource:'self' as const,birthDate:null,gender:null,fullName:null});
    const result=await ownerDataAnswer('我这里有哪些比赛','zh',1,undefined,async url=>url.includes('comp_names')?{}:directory,'UTC',signal,profile);
    expect(result?.result.sources.map(s=>s.href)).toEqual(['/wca/comp/Open'+index]);
    expect(result?.result.answer).toContain('无法确认省份');
    expect(JSON.stringify(result?.result.artifacts)).toContain(city);
  }
});
it.each([
  ['我在教学机构有多少名学员？','org-students'],['我的机构班级有哪些','org-groups'],
  ['我的教学机构有哪些','organizations'],['我的机构的训练任务','org-assignments'],
  ['我的论坛回复','my-replies'],['我上传的音乐有哪些','my-music'],['我的未读反馈','feedback-unread'],
  ['我的主题帖','my-threads'],['我收藏的复盘','my-recons'],['我的最近通知','recent-notices'],
])('answers through the page loader without giving the model account details: %s',async(q,key)=>{
  const read=vi.fn();
  const first=await ask(q,read);
  expect(first.ownerView?.key).toBe(key);
  expect(read).not.toHaveBeenCalled();
});
it('does not route mutations, another user or unsupported filtering as a full list',()=>{
  for(const q of ['删除我的论坛回复','他的机构有哪些学员','我今年上传的音乐','我的机构今天有多少课次','我收藏的复盘排名'])expect(ownerRequest(q)).toBeUndefined();
});

it.each([
  ['我的机构运营概览','org-operations'],
  ['我的机构审计日志','org-audit'],
  ['我的机构学员周报','org-reports'],
  ['我的机构看板','org-dashboard'],
  ['我的日历导入记录','my-imports'],
  ['我的邮件通知打开了吗','my-email-pref'],
  ['我的视频会议有哪些','my-meetings'],
  ['我的过去30天视频会议','my-past-meetings'],
  ['我的桌宠等级是多少','my-pets'],
])('dispatches %s without page data entering the model',async(question,key)=>{
  const read=vi.fn();
  const answer=await ask(question,read);
  expect(answer.ownerView?.key).toBe(key);
  expect(read).not.toHaveBeenCalled();
});

import {rowToJson} from '../src/utils/recon_helpers';
it('keeps public and saved reconstruction fields under their page JSON names',()=>{
  expect(rowToJson({person:'Test',event:'333',value:'7.01',person_id:id,comp:'Open',date:'2026-01-02',
    optimal_scramble:"U R'",raw_time:'7.01',video_url:null,created_at:'1767398400'})).toEqual({
    person:'Test',event:'333',value:'7.01',personId:id,comp:'Open',date:'2026-01-02',
    optimalScramble:"U R'",rawTime:7.01,createdAt:1767398400});
});

it('routes review stats privately without dropping project or timing qualifiers',async()=>{
  expect((await ask('我的公式复习统计',vi.fn())).ownerView).toEqual({key:'srs'});
  expect(ownerRequest('How many of my algorithms are due for review?')).toEqual({key:'srs'});
  expect(ownerRequest('我明天有多少公式到期')).toBeUndefined();
  expect(ownerRequest('我的PLL公式复习进度')).toBeUndefined();
});

it('matches collected category medals to the requested competitor, event and year',async()=>{
  const entry={wcaId:id,competitionId:'Open2025',competitionName:'Test Open',date:'2025-02-11',endDate:null,
    group:{type:'age',age:12,under:true},roundNumber:1,eventId:'333',place:1,best:513,average:620,attempts:[513,-1],provisional:false};
  const read=vi.fn(async(_input:Parameters<typeof fetch>[0])=>Response.json({coverage:'collected',stale:false,rows:[
    entry,{...entry,provisional:true,place:2},{...entry,eventId:'222'},{...entry,date:'2024-05-16'}]}));
  const answer=await ask(id+' 2025年三阶分组获奖记录',read);
  expect(String(read.mock.calls[0]?.[0])).toContain('/group-awards/persons/'+id+'?v=1');
  expect(answer.artifacts?.[0]).toMatchObject({title:expect.stringContaining('金 1 银 0 铜 0'),
    rows:[expect.arrayContaining(['U12','5.13','6.20']),expect.arrayContaining(['2（暂定）'])],
    links:['/wca/comp/Open2025','/wca/comp/Open2025']});
  const mismatch=await ask(id+' 分组奖牌',async()=>Response.json({coverage:'collected',stale:false,rows:[{...entry,wcaId:'2000AAAA01'}]}));
  expect(mismatch.artifacts).toEqual([]);
  expect(mismatch.sources[0]?.read).toBe(false);
});

it('reads first-person unread counts without widening other account requests',()=>{
  for(const q of ['我还有几条未读的通知？','我目前还有多少条未读通知？','我的通知还有几条没看？'])
    expect(ownerRequest(q)).toEqual({key:'unread',count:true});
  expect(ownerRequest('我还剩几条未读的反馈？')).toEqual({key:'feedback-unread',count:true});
  for(const q of ['我朋友还有几条未读的通知？','我还有几条未读的通知要删除？','他还有多少条未读通知？'])
    expect(ownerRequest(q)).toBeUndefined();
});

it('bounds positive measurements while leaving rounded, quoted and trimmed averages alone',async()=>{
  const {factualBasis,factualIssues}=await import('../src/utils/site_assistant_factual_basis');
  const q='知道三次耗时的平均值，能反推第一次吗？';
  expect(factualBasis([q])?.join('')).toContain('严格小于合计');
  expect(factualIssues([q],'第一次可以是任意正数。')).not.toEqual([]);
  expect(factualIssues([q],'第一次可以是任意正数，只要其余用时为正且合计不变。')).toEqual([]);
  expect(factualIssues(['翻译'+q],'第一次可以是任意正数。')).toEqual([]);
  expect(factualBasis(['去掉最快一次后'+q])?.join('')??'').not.toContain('严格小于合计');
});
