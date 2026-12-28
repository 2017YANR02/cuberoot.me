import {describe,it,expect,vi} from 'vitest';
import {validateCalendar,competitionLabel,competitionMetadata,competitionPresentation,responseLanguage,calendarReader,feeds} from '../src/utils/site_assistant_calendar.js';
import {executePodium} from '../src/utils/site_assistant_meet.js';
import {publicCountRequest} from '../src/utils/site_assistant_competition_scope.js';
import {progressRequest} from '../src/utils/site_assistant_public_results.js';
import {publicCountAnswer} from '../src/utils/site_assistant_competition_count.js';

const row={id:'Example2024',name:'Example 2024',country:'CN',start_date:'2024-10-04',end_date:'2024-10-04',events:['fm']};
const us={...row,id:'Other2024',name:'Other 2024',country:'US'};
const data={past:[row,us],upcoming:[us],names:{[row.name]:'2024WCA示例魔方赛',[us.name]:'外国译名'},
  countries:[{iso2:'CN',continent_id:'_Asia'},{iso2:'US',continent_id:'_North America'}]};
const snapshot=validateCalendar(data,'2024-12-30');
const signal=new AbortController().signal;
describe('competition calendar',()=>{
  it('separates polite requests from personal filters and preserves scope',()=>{
    for(const intro of ['帮我查一下','请帮我查一下','麻烦给我看看','请问，','我想查查']){
      expect(publicCountRequest(intro+'2024年德国有多少场比赛？')?.region.id).toBe('DE');
      expect(publicCountRequest(intro+'2024年我在德国参加过几场比赛？')).toBeUndefined();
      expect(publicCountRequest(intro+'2024年德国有多少场三阶比赛？')).toBeUndefined();
    }
    expect(progressRequest('请问，我想看一下2013TEST01的三阶平均的个人纪录的进步曲线。'))
      .toEqual({name:'2013TEST01',event:'333',metric:'average'});
  });
  it('keeps identity and preserves foreign competition names',()=>{
    expect(snapshot.index.size).toBe(2);
    expect(competitionLabel(snapshot,row.id,true)).toBe('示例赛2024');
    expect(competitionLabel(snapshot,row.id,true,row.start_date)).toBe('示例赛');
    expect(competitionLabel(snapshot,row.id,false)).toBe(row.name);
    expect(competitionLabel(snapshot,us.id,true)).toBe(us.name);
    expect(responseLanguage('请用英文回答，谁赢了？','zh')).toBe('en');
    expect(responseLanguage('比赛有多少场？请用中文回答。','en')).toBe('zh');
    expect(responseLanguage('翻译“请用英文回答”','zh')).toBe('zh');
  });
  it('updates old captions only, never source IDs or recorded answers',()=>{
    const source={id:'competition:'+row.id,href:'/wca/comp/'+row.id,title:'WCA '+row.id,read:true};
    const answer={answer:row.id+' 的冠军。 [[competition:Example2024]]',sources:[source]};
    const view=competitionPresentation(answer,snapshot,true);
    expect(view.answer).toBe('示例赛2024 的冠军。 [[competition:Example2024]]');
    expect(view.sources[0]).toEqual({...source,title:'示例赛2024'});
    expect(answer.answer.startsWith(row.id)).toBe(true);
    expect(competitionPresentation(view,snapshot,true)).toEqual(view);
  });
  it('rejects duplicate, invalid and incomplete data',()=>{
    for(const patch of [{past:[row,row]},{past:[{...row,end_date:'2024-02-30'}]},{countries:data.countries.slice(1)},{names:{}},{countries:[]}])
      expect(()=>validateCalendar({...data,...patch},snapshot.date)).toThrow();
  });
  it('shares reads, respects cancellation and does not cache private endpoints',async()=>{
    const raw=vi.fn(async(url:string)=>url);
    const reader=calendarReader(raw,signal,false,'');
    const calls=await Promise.allSettled([reader.read(feeds.past),reader.read(feeds.upcoming)]);
    expect(calls.every(c=>c.status==='rejected')).toBe(true);
    expect(raw).toHaveBeenCalledTimes(6);
    await expect(reader.read(feeds.names,AbortSignal.abort())).rejects.toThrow();
    await reader.read('private');await reader.read('private');
    expect(raw).toHaveBeenCalledTimes(8);
  });
  it('offers only published events and keeps the selection ID',async()=>{
    const reply=await executePodium({id:row.id,limit:1},'2024-12-30','zh',async()=>null,signal,
      async()=>({title:'示例赛2024',events:row.events}));
    expect(reply?.result.clarificationOptions?.map(c=>c.label)).toEqual(['最少步','全部项目']);
    expect(reply?.scope?.id).toBe(row.id);
  });
  it('counts hosts once and retains scope and distribution across repeated questions',async()=>{
    vi.stubEnv('CUBEROOT_LOCAL_DB','1');vi.stubEnv('SITE_ASSISTANT_PUBLISHED_CALENDAR','1');
    try{
      const question='2024 年北美洲有多少场 WCA 比赛？';
      const scope=publicCountRequest(question)!;
      const lookup=new Map(Object.entries(feeds).map(([k,url])=>[String(url),data[k as keyof typeof data]]));
      for(let i=0;i<2;i++){
        const answer=await publicCountAnswer(scope,'zh',signal,{question,normalizedQuestion:question},async url=>lookup.get(url));
        expect(answer.answer).toContain('1 场');
        expect(answer.sources[0].statistics?.competitionCount).toMatchObject({byEvent:{'333fm':1},eventCoverage:1});
      }
    }finally{vi.unstubAllEnvs();}
  });
});

it('uses the verified Chinese title on the first request as well as subsequent hits',async()=>{
  const get=vi.fn(async()=>{
    await new Promise(resolve=>setTimeout(resolve,470));
    return snapshot;
  });
  const cold=await competitionMetadata({peek:()=>undefined,get},row.id,true,signal);
  expect(cold).toEqual({title:'示例赛2024',events:['fm']});
  expect(await competitionMetadata({peek:()=>snapshot,get},row.id,true,signal)).toEqual(cold);
  expect(get).toHaveBeenCalledTimes(1);
  const controller=new AbortController();
  const pending=competitionMetadata({peek:()=>undefined,get:()=>new Promise(()=>{})},row.id,true,controller.signal);
  controller.abort();
  await expect(pending).rejects.toMatchObject({name:'AbortError'});
});
