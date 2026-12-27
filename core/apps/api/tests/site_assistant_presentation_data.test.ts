import {expect,it,vi} from 'vitest';
import {runDataTool,toolCallSchema} from '../src/utils/site_assistant_tools.js';
import {publicCountAnswer} from '../src/utils/site_assistant_competition_count.js';
import {publicCountRequest} from '../src/utils/site_assistant_competition_scope.js';

vi.mock('../src/utils/site_assistant_analysis_db.js',()=>({
  runAnalysisQuery:async()=>({artifacts:[],sources:[],evidence:{projectionUnavailable:true}}),
}));

it('only exposes positive verified ranks, keeping metrics and geographies independent',async()=>{
  const call=toolCallSchema.parse({tool:'person',wcaId:'2019TEST01',event:'333',rankings:true});
  if(call.tool!=='person')throw Error();
  const reply=await runDataTool(call,'zh',async()=>({profile:{person:{name:'Test'},personal_records:{
    '333':{single:{best:700,world_rank:120,continent_rank:11,country_rank:1},average:{best:800,world_rank:100,country_rank:0}},
  }}}));
  const table=reply.artifacts.find(a=>a.kind==='table');
  expect(table?.standings).toEqual({initial:'world',ranks:{single:{world:120,continent:11,country:1},average:{world:100}}});
});

it('counts hosts once and reports missing schedules separately when filtering by event',async()=>{
  const question='2025 年亚洲有多少场 WCA 比赛？';
  const scope=publicCountRequest(question,[])!;
  const date={start_date:'2025-01-01'};
  const read=async(url:string)=>url.endsWith('countries') ? ['CN','JP','GB'].map(iso2=>({iso2,continent_id:iso2==='GB'?'_Europe':'_Asia'}))
    : url.endsWith('all_upcoming_comps.json') ? [{...date,id:'A',country:'CN',events:['3','333','2']}]
    : [{...date,id:'A',country:'CN',events:['4']},{...date,id:'B',country:'JP'},{...date,id:'C',country:'GB',events:['3']}];
  const reply=await publicCountAnswer(scope,'zh',AbortSignal.timeout(5000),{question,normalizedQuestion:question},read);
  expect(reply.sources[0]?.statistics?.competitionCount).toMatchObject({
    total:2,byHost:{CN:1,JP:1},byEvent:{333:1,222:1},eventCoverage:1,
  });
});

it('does not present a partial continent as a complete count',async()=>{
  const question='2025 年亚洲有多少场 WCA 比赛？';
  const read=async(url:string)=>url.endsWith('countries') ? [{iso2:'CN',continent_id:'_Asia'}]
    : url.endsWith('all_upcoming_comps.json') ? []
    : ['CN','JP'].map(country=>({country,start_date:'2025-01-01',id:country}));
  const reply=await publicCountAnswer(publicCountRequest(question,[])!,'zh',AbortSignal.timeout(5000),{question,normalizedQuestion:question},read);
  expect(reply.sources.some(s=>s.statistics?.competitionCount)).toBe(false);
  expect(reply.answer).not.toContain('1 场');
});
