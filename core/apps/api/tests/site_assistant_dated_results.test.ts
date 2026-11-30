import {afterEach,describe,expect,it,vi} from 'vitest';
import {answerSiteQuestion,canReadPublicResult} from '../src/utils/site_assistant.js';
import {historicalWorldRecord} from '../src/utils/site_assistant_public_queries.js';
import {latestWinRequest,sharedWinHistory} from '../src/utils/site_assistant_latest_win.js';

import {exactPublishedPeople,resolveWinName} from '../src/utils/site_assistant_people.js';

afterEach(()=>vi.useRealTimers());
const signal=()=>AbortSignal.timeout(2000);
describe('dated records and latest competition wins',()=>{
  it('updates only the requested field of a server-verified subject or record',()=>{
    const win={kind:'win' as const,subject:'2010WEYE02',first:'2010WEYE01',event:'444' as const};
    expect(latestWinRequest('回到最开始那位，项目照旧。',[],win)).toEqual({subject:win.first,event:'444'});
    expect(latestWinRequest('换成二阶项目，他的最近一次冠军呢？',[],win)).toEqual({subject:win.subject,event:'222'});
    expect(latestWinRequest('同一位选手，只查国内的三阶冠军。',[],win)).toBeUndefined();
    const record={kind:'record' as const,event:'444' as const,asOf:'2016-12-31',metric:'average' as const};
    expect(historicalWorldRecord('同个年份，想看看五阶。','2026-11-29',[],record))
      .toMatchObject({event:'555',asOf:record.asOf,metric:record.metric});
  });
  it('preserves independently edited fields and defers extra conditions',()=>{
    const win={kind:'win' as const,subject:'2010WEYE02',first:'2010WEYE01',event:'444' as const};
    expect(latestWinRequest('项目照旧，选手切回起初那位',[],win)).toEqual({subject:win.first,event:'444'});
    expect(latestWinRequest('人改为 Patrick Ponce，只比女子比赛',[],win)).toBeUndefined();
    const record={kind:'record' as const,event:'555' as const,asOf:'2019-12-31',metric:'average' as const};
    expect(historicalWorldRecord('把这项的单次也加上','2026-11-29',[],record)).toMatchObject({event:'555',metric:undefined,asOf:record.asOf});
    const interrupted=[{role:'user',content:'改查金字塔'}, {role:'assistant',content:''}];
    expect(historicalWorldRecord('时间往前到2010年年底，改为平均','2026-11-29',interrupted,record)).toBeUndefined();
    expect(latestWinRequest('先不换人，项目换成七阶看看',[],win)).toEqual({subject:win.subject,event:'777'});
    expect(historicalWorldRecord('同年年底，改查六阶，只需单次','2026-11-29',[],{...record,asOf:'2019-04-01'}))
      .toMatchObject({asOf:'2019-12-31',metric:'single',event:'666'});
    expect(historicalWorldRecord('日期改为2018年3月底，同时解释为什么进步','2026-11-29',[],record)).toBeUndefined();
  });

  it('composes player, event and metric edits across different starting scopes',()=>{
    for (const [event,label] of [['222','二阶'],['555','五阶'],['pyram','金字塔']] as const) {
      const current={kind:'win' as const,subject:'2012TEST01',first:'2011TEST01',event};
      for (const name of ['Alpha Adams','Beta Baker','Gamma Cole']) {
        for (const phrase of ['选手改成 '+name+'，继续看'+label,'同样看'+label+'，人改为 '+name]) {
          expect(latestWinRequest(phrase,[],current)).toEqual({subject:name,event});
        }
      }
      for (const [metric,next] of [['average','单次'],['single','平均']] as const) {
        const record={kind:'record' as const,asOf:'2017-04-15',metric,event};
        expect(historicalWorldRecord('日期改成2012年2月底，其余别动','2026-11-29',[],record))
          .toMatchObject({asOf:'2012-02-29',event,metric});
        expect(historicalWorldRecord('把这项的'+next+'也加上','2026-11-29',[],record))
          .toMatchObject({asOf:record.asOf,event,metric:undefined});
      }
    }
  });

  it('keeps distinct people with the same local name and requires the entire name to match',()=>{
    const rows=[
      ['2012TEST01','Alpha Test (测试)','cn'],
      ['2013TEST02','Beta Test (测试)','sg'],
      ['invalid','测试','zz'],
    ];
    expect(exactPublishedPeople(rows,'测试').map(p=>p.wcaId)).toEqual(['2012TEST01','2013TEST02']);
    expect(exactPublishedPeople(rows,'Alpha Test')).toEqual([{wcaId:'2012TEST01',name:'Alpha Test (测试)',country:'CN',match:'exact'}]);
    expect(exactPublishedPeople(rows,'Test')).toEqual([]);
  });

  it('uses an exact official name while a cold index is still loading',async()=>{
    vi.useFakeTimers();
    const matches=exactPublishedPeople([['2012TEST01','Alpha Test','gb']],'Alpha Test');
    let finishIndex!:(rows:typeof matches)=>void;
    const index=new Promise<typeof matches>(resolve=>{finishIndex=resolve;});
    const official=vi.fn(async()=>matches);
    const local=vi.fn(async()=>[]);
    const answer=resolveWinName(()=>index,official,local);
    await vi.advanceTimersByTimeAsync(301);
    try {
      expect(await answer).toEqual(matches);
      expect(official).toHaveBeenCalledOnce();
      expect(local).not.toHaveBeenCalled();
    } finally {
      finishIndex([]);
    }
  });

  it('keeps a cutoff or a competitor when the next question changes just the event',()=>{
    const prior=(question:string,answer:string)=>[{role:'user',content:question},{role:'assistant',content:answer}];
    const history=prior('2012年底三阶世界纪录是多少？','截至 2012-12-31，三阶世界纪录。');
    expect(historicalWorldRecord('同一年底，四阶的平均呢？','2026-11-27',history)).toMatchObject({asOf:'2012-12-31',metric:'average',event:'444'});
    const winner=prior('耿暄一最近一次夺冠是哪场比赛？','香港锦标赛，三阶冠军。');
    expect(latestWinRequest('只看三阶，他上次夺冠是哪场？',winner)).toEqual({subject:'耿暄一',event:'333'});
    expect(latestWinRequest('如果只算全国赛呢？',winner)).toBeUndefined();
    expect(historicalWorldRecord('那只看平均呢？','2026-11-27',winner)).toBeUndefined();
  });

  it('keeps the latest displayed scope across substitutions without absorbing unrelated filters',()=>{
    const h=[{role:'user',content:'只查平均。'},{role:'assistant',content:'截至 2010-12-31，三阶世界纪录。\n平均：10.00 秒'}];
    expect(historicalWorldRecord('换成二阶的，日期不改。','2026-11-27',h)).toMatchObject({event:'222',asOf:'2010-12-31',metric:'average'});
    expect(historicalWorldRecord('换成二阶的亚洲纪录呢？','2026-11-27',h)).toBeUndefined();
    const winner=[h[0],{role:'assistant',content:'Alex（五阶），按正式成绩查询最近夺冠赛事。 [[person:2012ABCD01]]'}];
    expect(latestWinRequest('只把项目改成四阶呢？',winner)).toEqual({subject:'2012ABCD01',event:'444'});
    expect(latestWinRequest('只看四阶，另外报名费呢？',winner)).toBeUndefined();
  });

  it('applies an explicit event replacement to the same competitor and preserves outstanding questions',()=>{
    const history=[{role:'user',content:'刚才问的是他二阶。'},{role:'assistant',content:'Alex（二阶），按正式成绩查询最近夺冠赛事。 [[person:2012ABCD01]]'}];
    expect(latestWinRequest('继续看他，把二阶改为四阶。',history)).toEqual({subject:'2012ABCD01',event:'444'});
    expect(latestWinRequest('那他最近在哪场拿下六阶冠军？',history)).toEqual({subject:'2012ABCD01',event:'666'});
    expect(latestWinRequest('改问六阶，冠军和亚军各是谁？',history)).toBeUndefined();
    expect(latestWinRequest('那他最近在哪场拿下六阶冠军？',[])).toBeUndefined();
  });

  it('shares the official calendar across events and refreshes expired winning results',async()=>{
    vi.useFakeTimers({toFake:['Date']});
    const id='2011TEST01';
    let newest='Old';
    const read=vi.fn(async(url:string)=>{
      if(url.endsWith('/competitions')) return ['Old','New'].map((id,i)=>({id,name:id,start_date:'2026-11-'+(20+i)}));
      const event=new URL(url).searchParams.get('event_id');
      if(!event) throw Error('Expected an event-scoped request');
      return [{wca_id:id,name:'Test',competition_id:newest,event_id:event,round_type_id:'f',pos:1,average:450,best:410,format_id:'a'}];
    });
    const [a,b]=await Promise.all(['444','555'].map(event=>sharedWinHistory(id,read,event)));
    expect([a.finals[0].event_id,b.finals[0].event_id]).toEqual(['444','555']);
    expect(read).toHaveBeenCalledTimes(3);
    newest='New';
    vi.setSystemTime(Date.now()+61_000);
    expect((await sharedWinHistory(id,read,'444')).finals[0].competition_id).toBe('New');
    expect(read).toHaveBeenCalledTimes(5);
  });

  it('requires dates for every live winning ID before using the published calendar',async()=>{
    const id='2010ABCD02';
    const dateRow=(cid:string,day:string)=>({id:cid,name:cid,start_date:day,end_date:day});
    const old=dateRow('Old','2025-11-15'),latest=dateRow('JustPosted','2026-11-29');
    const index=async()=>new Map([[old.id,old]]);
    const read=vi.fn(async(url:string)=>{
      if (url.endsWith('/competitions')) return [old,latest];
      const event=new URL(url).searchParams.get('event_id');
      return (event==='444'?[old]:[old,latest]).map(c=>({wca_id:id,name:'Test',competition_id:c.id,event_id:event,
        round_type_id:'f',pos:1,format_id:'a',best:500,average:600}));
    });
    expect((await sharedWinHistory(id,read,'444',index)).comps).toEqual([old]);
    expect(read).toHaveBeenCalledTimes(1);
    expect((await sharedWinHistory(id,read,'555',index)).comps).toEqual([old,latest]);
    expect(read.mock.calls.some(([url])=>url.endsWith('/competitions'))).toBe(true);
  });

  it('filters the history before selecting both records and keeps all tied holders',async()=>{
    vi.setSystemTime(new Date('2026-11-26T17:00:00Z'));
    const row=(t:string,v:number,d:string,p:string)=>({e:'333',t,v,d,p,pn:p,c:'Test',cn:'Test Open',a:null,l:'WR'});
    const rows=[row('s',1000,'2006-11-28','Too late'),row('a',1430,'2005-01-01','Older average'),row('s',1100,'2006-11-27','On boundary'),row('s',1100,'2006-11-25','Tied')];
    const fetcher=vi.fn<typeof fetch>(async()=>Response.json({updated:'2026-11-24',rows}));
    const q='20年前的三阶速拧世界纪录是多少';
    expect(canReadPublicResult({question:q,provider:'openai',history:[]})).toBe(true);
    const answer=await answerSiteQuestion(q,'zh',null,signal(),fetcher,[],undefined,undefined,'Asia/Shanghai');
    expect(answer.answer).toContain('2006-11-27');
    for(const part of ['11.00','14.30','Older average','Tied','On boundary']) expect(answer.answer).toContain(part);
    expect(answer.answer).not.toContain('Too late');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(historicalWorldRecord('一年前的三阶单次世界纪录是多少','2024-02-29')).toMatchObject({asOf:'2023-02-28',metric:'single'});
    expect(historicalWorldRecord('2006年中国三阶世界纪录是多少','2026-11-27')).toBeUndefined();
    expect(historicalWorldRecord('2006年三阶世界纪录被打破几次','2026-11-27')).toBeUndefined();
  });

  it('recovers the latest win from official results when the mirror is unavailable',async()=>{
    const id='2023GENG02';
    const fetcher=vi.fn<typeof fetch>(async url=>{
      const path=String(url);
      if (path.includes('person-page')) return new Response('',{status:502});
      if (path.endsWith('/results')) return Response.json([{wca_id:id,name:'Xuanyi Geng (耿暄一)',competition_id:'Day',event_id:'333',round_type_id:'f',pos:1,best:380,average:414,format_id:'a'}]);
      if (path.endsWith('/competitions')) return Response.json([{id:'Day',name:'Day Open',start_date:'2026-11-15',end_date:'2026-11-15'}]);
      throw Error('Unexpected request '+path);
    });
    const answer=await answerSiteQuestion(id+'最近一次夺冠是哪场比赛？','zh',null,signal(),fetcher);
    expect(answer.answer).toContain('Day Open · 三阶冠军（平均 4.14 秒）');
    expect(answer.sources[0].href).toBe('https://www.worldcubeassociation.org/persons/'+id);
  });

  it('uses final results and overlapping final dates, retaining multiple winning events',async()=>{
    const id='2023GENG02';
    const result=(comp:string,event:string,round:string,pos:number,average=409)=>({competition_id:comp,event_id:event,round_type_id:round,pos,best:343,average,format_id:'a'});
    const profile={wcaId:id,profile:{person:{name:'Xuanyi Geng (耿暄一)'}},comps:[
      {id:'Multi',name:'Multi',start_date:'2026-11-13',end_date:'2026-11-15'},{id:'Day',name:'Day',start_date:'2026-11-14',end_date:'2026-11-14'},
      {id:'Later',name:'Later',start_date:'2026-11-20',end_date:'2026-11-20'}],
      results:[result('Day','333','f',1),result('Multi','333','c',1),result('Multi','222','f',1),result('Later','333','1',1),
        result('Later','333','f',2),result('Later','222','b',1),result('Later','444','f',1,-1)]};
    const schedule={rounds:{},venues:[{rooms:[{id:1}],timezone:'Asia/Hong_Kong'}],activities:[] as object[]};
    for(const event of ['333','222']) {
      Object.assign(schedule.rounds,{[event+'-r2']:{totalRounds:2,roundNumber:2}});
      schedule.activities.push({activityCode:event+'-r2',roomId:1,startTime:'2026-11-15T07:00:00Z',endTime:'2026-11-15T08:00:00Z'});
    }
    const fetcher=vi.fn<typeof fetch>(async url=>{
      if (String(url).endsWith('/results')) return Response.json(profile.results.map(row=>({...row,wca_id:id,name:profile.profile.person.name})));
      if (String(url).endsWith('/competitions')) return Response.json(profile.comps);
      return Response.json({schedule});
    });
    const answer=await answerSiteQuestion(id+'最近一次夺冠是哪场比赛？','zh',null,signal(),fetcher);
    for(const part of ['2026-11-15','Multi','三阶冠军','二阶冠军','4.09 秒']) expect(answer.answer).toContain(part);
    expect(answer.answer).not.toMatch(/Later|Day/);
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(latestWinRequest('耿暄一最近一次在欧洲夺冠是哪场比赛')).toBeUndefined();
  });
});
