import {expect,it,vi} from 'vitest';
import {podiumAnswer,podiumIntent} from '../src/utils/site_assistant_meet';
import {ownerDataAnswer} from '../src/utils/site_assistant_owner_data';
import {validTaskScope} from '../src/utils/site_assistant_context';
const signal=new AbortController().signal;
const comp={id:'Test2026',city:'Beijing',country:'CN',name:'Test',start_date:'2026-04-01',end_date:'2026-04-02'};
const read=async(url:string)=>url.includes('names')?{}:url.includes('upcoming')?[]:[comp,
  {...comp,id:'Beyond2026',end_date:'2026-05-08'},{...comp,id:'Cancelled2026',cancelled:true,events:[],end_date:'2026-04-04'}];
it('scopes a clarification to a completed host meet, not the previous project',async()=>{
 const first=await podiumAnswer('中国上一场比赛的冠军是谁？',undefined,'2026-05-01','zh',read,signal);
 expect(first?.scope).toEqual({kind:'podium',id:comp.id,limit:1});
 expect(validTaskScope(first?.scope)).toBe(true);
 for(const {reply} of first!.result.clarificationOptions!){
   const answer=await podiumAnswer(reply,first?.scope,'2026-05-01','zh',read,signal);
   expect(answer?.result.podium).toMatchObject({id:comp.id,limit:1,event:expect.any(String)});
 }
 expect(podiumIntent('那二阶领奖台呢？',first?.scope)).toEqual({id:comp.id,limit:3,event:'222'});
 for(const q of ['三阶怎么练','我附近有什么比赛','三阶初赛冠军','推荐我第一场比赛去哪里参加','王艺衡拿了多少次冠军'])expect(podiumIntent(q,first?.scope)).toBeUndefined();
});
it('does not arbitrarily pick a same-day meet',async()=>{
 const reply=await podiumAnswer('Who won 3x3 at the last competition in China?',undefined,'2026-05-01','en',
  async url=>url.includes('upcoming')?[]:[comp,{...comp,id:'Other2026',name:'Other'}],signal);
 expect(reply?.result.clarificationOptions?.map(c=>podiumIntent(c.reply)?.id)).toEqual(['Test2026','Other2026']);
});
it('reads just the viewer location and switches to an explicit city without persisting profile values',async()=>{
 const profile=vi.fn(async()=>({countryIso2:'CN',regionCode:'CN-BJ',cityName:'Haidian',countrySource:'self' as const,birthDate:null,gender:null,fullName:'hidden'}));
 const list=async(url:string)=>url.includes('names')?{}:[{...comp,start_date:'2099-01-01',end_date:'2099-01-02'}];
 const first=await ownerDataAnswer('我从来没有参加过比赛，你推荐我第一场比赛去哪里参加？','zh',4,{kind:'podium',id:comp.id,limit:1},list,'UTC',signal,profile);
 expect(first?.result.sources.map(s=>s.href)).toEqual(['/wca/comp/Test2026']);
 expect(JSON.stringify(first?.scope)).not.toMatch(/Beijing|Haidian|hidden/);
 expect(first?.scope?.kind).toBe('home-events');
 const next=await ownerDataAnswer('那南京呢？','zh',4,first?.scope,list,'UTC',signal,profile);
 expect(next?.result.artifacts).toEqual([]);
 expect(profile).toHaveBeenCalledTimes(1);
});

it('joins localized and canonical titles while preserving ambiguous editions and event scope',async()=>{
 const names=async(url:string)=>url.includes('names')?{'Harbor Open 2026':'2026WCA海港魔方公开赛','Harbor Open 2025':'2025WCA海港魔方公开赛'}:
   url.includes('upcoming')?[]:[2025,2026].map(year=>({...comp,id:'HarborOpen'+year,name:'Harbor Open '+year,start_date:year+'-04-01',end_date:year+'-04-02'}));
 const answer=(q:string)=>podiumAnswer(q,undefined,'2026-09-02','zh',names,signal);
 expect((await answer('海港公开赛三阶冠军是谁？'))?.result.clarificationOptions?.map(o=>o.label))
   .toEqual(['2026-04-01 海港公开赛','2025-04-01 海港公开赛']);
 for(const q of ['2025年海港公开赛三阶冠军是谁？','Who won 3x3 at Harbor Open 2025?']){
   expect((await answer(q))?.result.podium).toMatchObject({id:'HarborOpen2025',event:'333',limit:1});
 }
 expect(await answer('新海港公开赛三阶冠军是谁')).toBeUndefined();
});

it('does not infer a host country from the script or carry a recommendation into a different task',async()=>{
 const profile=vi.fn();
 const list=async(url:string)=>url.includes('names')?{}:[{...comp,country:'JP',city:'Tokyo',start_date:'2099-03-03',end_date:'2099-03-03'}];
 const ask=(q:string,prior?:Parameters<typeof ownerDataAnswer>[3])=>ownerDataAnswer(q,'zh',4,prior,list,'UTC',signal,profile);
 const pick=await ask('帮我推荐一下北京和东京的比赛');
 expect(pick?.result.clarificationOptions?.map(o=>o.label)).toEqual(['北京','东京']);
 const reply=await ask('东京',pick?.scope);
 expect(reply?.result.sources[0]?.href).toBe('/wca/comp/Test2026');
 expect(await ask('东京有什么好吃的',reply?.scope)).toBeUndefined();
 expect(profile).not.toHaveBeenCalled();
});

it('separates future participation from attendance filters and preserves the destination',async()=>{
 const {recommendationRequest}=await import('../src/utils/site_assistant_owner_data');
 const profile=vi.fn(async()=>({countryIso2:'CN',regionCode:'CN-BJ',cityName:'Beijing',countrySource:'self' as const,birthDate:null,gender:null,fullName:'hidden'}));
 const list=async(url:string)=>url.includes('names')?{}:[{...comp,events:['3'],start_date:'2099-01-01',end_date:'2099-01-02'}];
 const first=await ownerDataAnswer('推荐我参加一场适合新手的赛事','zh',4,undefined,list,'UTC',signal,profile);
 expect(first?.scope).toMatchObject({kind:'home-events',recommend:true});
 expect(first?.result.sources[0]?.href).toBe('/wca/comp/Test2026');
 expect(recommendationRequest('推荐我参加过的赛事')).toBe(false);
 const later=await ownerDataAnswer('改成三阶呢？','zh',4,first?.scope,list,'UTC',signal,profile);
 expect(later?.scope).toMatchObject({kind:'home-events',recommend:true,events:['333']});
});

it('consumes typed projections across word order, leaving unknown filters untouched',()=>{
  const prior={kind:'podium' as const,id:'CityOpen2025',event:'333',limit:1 as const};
  for(const lead of ['接着，','那我再','麻烦也','顺便','这回呢，']){
    for(const body of ['查查同场四阶的前三名','把四阶领奖台列出','给我看四阶前三']){
      expect(podiumIntent(lead+body+'吧？',prior),lead+body).toEqual({id:prior.id,event:'444',limit:3});
    }
    for(const other of ['今年四阶前三','别查四阶冠军','全国四阶冠军','三阶练习成绩','四阶冠军的复盘','南京的四阶领奖台','四阶冠军和前三名'])
      expect(podiumIntent(lead+other,prior),other).toBeUndefined();
  }
});

it('never makes an independent competition key from a demonstrative',()=>{
  const prior={kind:'podium' as const,id:'RegionalOpen2026',event:'333',limit:3 as const};
  for(const q of ['该场比赛的二阶冠军','同一场比赛二阶第一名是谁','这场比赛二阶第一名是谁']){
    expect(podiumIntent(q,prior)).toEqual({id:prior.id,event:'222',limit:1});
    expect(podiumIntent(q)).toBeUndefined();
  }
  expect(podiumIntent('南京公开赛二阶冠军',prior)).toMatchObject({named:{name:'南京公开赛'}});
});
it('keeps rolling title counts out of single-competition lookups',()=>{
  for(const q of ['最近 WCA 官方比赛中,三阶速拧近 3 个月夺冠最多的人是谁?',
    '最近两个月中国 WCA 比赛中，三阶获得冠军次数最多的是谁？',
    'Who had the most wins in the last 6 months?'])
    expect(podiumIntent(q)).toBeUndefined();
});
