import {assistantDeadline} from './site_assistant_deadline.js';
import {calendarDataDate,verifiedCalendarRows} from './site_assistant_calendar.js';
import { toWcaEventId, WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import {countryName} from '@cuberoot/shared/country-name';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { mergeCompetitionIndexes } from '@cuberoot/shared/competition-index';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { competitionHostRegion, type PublicCountRequest } from './site_assistant_competition_scope.js';
import { assistantStage } from './site_assistant_diagnostics.js';
import { executeAnalysis, runAnalysisQuery } from './site_assistant_analysis_db.js';
import type { AnalysisExpr, AnalysisGoal } from './site_assistant_analysis.js';

type CompetitionRow = {events?:unknown;id:string; start_date:string; country:string; end_date?:string; name?:string; competitors?:number};
function countDetails(scope:PublicCountRequest,lang:'zh'|'en',total:number) {
  const {region,from,before,changed}=scope;
  return {host:region.id,region:region[lang],period:scope[lang],from,before,total,changed};
}
function isCatalog(value:unknown):value is CompetitionRow[] {
  return Array.isArray(value) && value.every(row=>row && typeof row.id==='string' &&
    typeof row.start_date==='string' && isValidIsoDate(row.start_date) && typeof row.country==='string' && row.country.length>0);
}

function breakdown(matches:CompetitionRow[]) {
  const count=matches.length;
  const byHost:Record<string,number>={};
  const byEvent:Record<string,number>={};
  let eventCoverage=0;
  for (const row of matches) {
    if (/^[A-Z]{2}$/.test(row.country)) byHost[row.country]=(byHost[row.country] ?? 0)+1;
    const events=Array.isArray(row.events) ? row.events.map(id=>typeof id==='string' ? toWcaEventId(id) : '') : [];
    if (!events.length || !events.every(id=>WCA_EVENT_ORDER.some(event=>event===id))) {
      continue;
    }
    eventCoverage++;
    for (const id of new Set(events)) byEvent[id]=(byEvent[id] ?? 0)+1;
  }
  return {
    ...(Object.keys(byHost).length>1 && Object.values(byHost).reduce((a,b)=>a+b,0)===count && {byHost}),
    ...(eventCoverage>0 && {byEvent,eventCoverage}),
  };
}

const base='https://static.cuberoot.me/stats/';
async function schedules(read:(url:string)=>Promise<unknown>) {
  const [past,upcoming]=await Promise.all([read(base+'all_past_comps.json'),read(base+'all_upcoming_comps.json')]);
  const verified=verifiedCalendarRows(past,upcoming);
  if(verified)return verified;
  if (isCatalog(past) && past.length && isCatalog(upcoming)) {
    const merged=mergeCompetitionIndexes(past,upcoming);
    const date=calendarDataDate.get(past);
    if(date)calendarDataDate.set(merged,date);
    return merged;
  }
}

async function catalogCount(scope:PublicCountRequest,lang:'zh'|'en',read:(url:string)=>Promise<unknown>):Promise<AssistantAnswer|undefined> {
  const [catalog,countries]=await Promise.all([schedules(read),
    scope.region.kind==='continent' ? read('https://www.worldcubeassociation.org/api/v0/countries') : undefined]);
  if (!catalog) return;
  let hosts:Set<string>|undefined;
  if (scope.region.kind==='continent') {
    if (!Array.isArray(countries) || !countries.every(c=>typeof c?.iso2==='string' && typeof c.continent_id==='string')) return;
    hosts=new Set(countries.filter(c=>c.continent_id===scope.region.id).map(c=>c.iso2));
    const known=new Set(countries.map(c=>c.iso2));
    if (!hosts.size||known.size!==countries.length||catalog.some(c=>!known.has(c.country))) return;
  } else if (scope.region.kind==='country') hosts=new Set([scope.region.id]);
  const matches=catalog.filter(c=>c.start_date>=scope.from && c.start_date<scope.before && (!hosts || hosts.has(c.country)));
  const count=matches.length;
  const zh=lang==='zh';
  const basis=zh ? '按举办地和开赛日期统计，同一赛事只计一次，包含已公布的后续赛程，未排除已取消的比赛。' :
    'Each competition is counted once by host location and start date, including future listings and any cancelled competitions still in the catalog.';
  const source={id:'wca:competition-catalog',title:zh?'WCA 比赛目录':'WCA competition catalog',
    href:'https://www.worldcubeassociation.org/competitions',read:true,
    statistics:{basis,dataDate:calendarDataDate.get(catalog),competitionCount:{...countDetails(scope,lang,count),...breakdown(matches)}}};
  const summary=zh ? `${scope.zh}${scope.region.zh}已收录的 WCA 比赛共有 ${count} 场。` :
    `The published calendar lists ${count} WCA competitions starting in ${scope.region.en} during ${scope.en}. `;
  return {answer:summary+basis+' [['+source.id+']]',sources:[source],artifacts:[]};
}

export async function publicCountAnswer(scope:PublicCountRequest, lang:'zh'|'en', signal:AbortSignal, context:{question:string;normalizedQuestion:string},read?:(url:string)=>Promise<unknown>,preferPublished=false):Promise<AssistantAnswer> {
  const {region,metric,from,before}=scope;
  const fromCatalog=async()=>{
    const count=read && await catalogCount(scope,lang,read).catch(()=>undefined);
    if(!count&&!signal.aborted)console.warn(JSON.stringify({event:'assistant_calendar',status:'unavailable',metric}));
    signal.throwIfAborted();
    return count;
  };
  const unavailable=()=>({answer:lang==='zh'?'暂时无法核实该范围的统计结果，请稍后重试。':'The count is temporarily unavailable. Please try again later.',sources:[],artifacts:[]});
  if (metric==='competitions' && read && process.env.NODE_ENV!=='production' &&
      process.env.CUBEROOT_LOCAL_DB==='1' && process.env.SITE_ASSISTANT_PUBLISHED_CALENDAR==='1') {
    return await assistantStage('tool',fromCatalog,0,'analysis_query') ?? unavailable();
  }
  // Page totals and their breakdown must use one complete, dated catalog.
  // Keep the imported projection for other metrics and cold or stale feeds.
  if(metric==='competitions' && read && preferPublished){
    // The shared reader already bounds a cold refresh (4.1 s). A shorter
    // deadline here made the first answer use a different import from
    // subsequent filter edits while the very same refresh was in flight.
    const page=await assistantDeadline(fromCatalog,signal);
    signal.throwIfAborted();
    const date=page?.sources[0]?.statistics?.dataDate;
    if(page && date && Date.parse(date)>=Date.now()-48*3600_000)return page;
  }
  const measure={
    competitions:{column:'c.id',zh:'WCA 比赛场数',en:'WCA competitions',unit:'场'},
    persons:{column:'r.wca_id',zh:'不同参赛选手数',en:'distinct competitors',unit:'人'},
    cities:{column:'c.city',zh:'不同举办城市名称数',en:'distinct host city names',unit:'个'},
    countries:{column:'c.country_id',zh:'可识别的不同举办国家或地区数',en:'distinct host countries or regions',unit:'个'},
  }[metric];
  const heading=measure[lang];
  const title=lang==='zh' ? scope.zh+region.zh+' '+measure.zh : measure.en+' in '+region.en+' in '+scope.en;
  const location:AnalysisGoal['location']=region.kind==='world' ? undefined : region.kind==='continent'
    ? {basis:'host',continentIds:[region.id]} : {basis:'host',countryIds:[region.id]};
  const goal:AnalysisGoal={metric,subject:'all',personIds:[],grain:'total',outputs:[heading],time:{basis:'competition_start',from,before},location};
  const filters:AnalysisExpr[]=[
    {op:'>=',args:[{col:'c.start_date'},{value:from}]},
    {op:'<',args:[{col:'c.start_date'},{value:before}]},
  ];
  if (location) filters.push({op:'=',args:[{col:region.kind==='continent'?'h.continent_id':'c.country_iso2'},{value:region.id}]});
  if (metric==='cities') filters.push({op:'!=',args:[{col:'c.city'},{value:''}]});
  if (metric==='countries') filters.push({op:'not',args:[{op:'like',args:[{col:'h.name'},{value:'Multiple Countries%'}]}]});
  const joins=[];
  if (region.kind==='continent' || metric==='countries') joins.push({dataset:'countries',as:'h',type:'inner',on:{op:'=',args:[{col:'c.country_id'},{col:'h.id'}]}});
  if (metric==='persons') joins.push({dataset:'results',as:'r',type:'inner',on:{op:'=',args:[{col:'r.comp_id'},{col:'c.id'}]}});
  const query={from:{dataset:'competitions',as:'c'},joins,where:{op:'and',args:filters},
    select:[{as:'count',label:heading,expr:{fn:'count',distinct:true,args:[{col:measure.column}]}}]};
  let listings:CompetitionRow[]=[];
  const execute:typeof executeAnalysis=(compiled,deadline,checkedGoal)=>
    executeAnalysis(compiled,deadline,checkedGoal,rows=>{listings=rows;});
  const result = await assistantStage('tool',()=>runAnalysisQuery({goal, query, title, description:title},lang,signal,new Set(),execute,context),0,'analysis_query');
  const table = result?.artifacts.find(a=>a.kind==='table');
  const count = table?.rows[0]?.[0];
  const evidence = (result?.evidence ?? {}) as {
    importedAt?:string; truncated?:boolean; projectionUnavailable?:boolean; columns?:Array<{countMeasure?:string}>;
    validation?:{status:string;notes:string[]};
  };
  const source = result?.sources[0];
  const verified=evidence.validation?.status==='program_checks_passed' && !evidence.validation.notes.length
    && evidence.columns?.length===1 && evidence.columns[0].countMeasure===metric && evidence.truncated===false;
  if (!verified || !source || !evidence.importedAt || table?.rows.length!==1 || !/^\d+$/.test(count ?? '')) {
    if (metric==='competitions' && evidence.projectionUnavailable) return await fromCatalog() ?? unavailable();
    return unavailable();
  }
  // A schedule supplements a counted competition only when its identity, date
  // and host agree. Missing or stale schedules cannot change the verified total.
  if (metric==='competitions' && listings.length===Number(count) && new Set(listings.map(r=>r.id)).size===listings.length) {
    if (read && listings.length) {
      const catalog=await schedules(read).catch(()=>undefined);
      signal.throwIfAborted();
      const index=new Map(catalog?.map(row=>[row.id,row]));
      for (const row of listings) {
        const match=index.get(row.id);
        if (match?.start_date===row.start_date && match.country===row.country) row.events=match.events;
      }
    }
  } else listings=[];
  const date = evidence.importedAt.slice(0,10);
  const zh=metric==='competitions' ? `${scope.zh}${region.zh}收录的 WCA 比赛共有 ${count} 场` : `${scope.zh}${region.zh} WCA 比赛的${measure.zh}为 ${count} ${measure.unit}`;
  const statusNote=metric==='persons' ? (lang==='zh'?'选手按有成绩记录的 WCA ID 去重。':' Competitors are counted by distinct WCA IDs in published round results.')
    : (lang==='zh'?'统计口径为已收录的赛程，当前数据未区分取消状态。':' This counts listed competitions. Cancellation status is unavailable in this projection.');
  const countBasis=metric==='competitions' ? (lang==='zh'?'按举办地归属统计，每个比赛 ID 只计一次。':' Competitions are grouped by host location, counting each competition ID once.') : '';
  const countryNote=metric==='countries' ? (lang==='zh'?'多国联合举办且未列明国家的记录不计入。':' Multi-country entries without named hosts are excluded.') : '';
  const unit=count==='1' ? measure.en.replace(/competitions$/,'competition').replace(/competitors$/,'competitor').replace(/names$/,'name').replace('countries or regions','country or region') : measure.en;
  const answer = lang==='zh' ? `按比赛开始日期统计，${zh}（数据导入于 ${date}）。`
    : `The WCA data imported on ${date} lists ${count} ${unit}${metric==='competitions' ? '' : ' at WCA competitions'} starting in ${region.en} during ${scope.en}.`;
  const basis=lang==='zh' ? `${region.zh}，按比赛开始日期从 ${from} 至 ${before} 前统计${measure.zh}。`
    : `${measure.en} in ${region.en}, for competitions starting on or after ${from} and before ${before}.`;
  const sourceTitle=lang==='zh' ? 'WCA 比赛目录' : 'WCA competition catalog';
  const method=basis+countBasis+statusNote+countryNote;
  // Keep text-only clients self-contained. The chat renders the exact method
  // separately in its scope disclosure, just like the published calendar.
  const prose=metric!=='competitions' ? answer+statusNote+countryNote :
    (lang==='zh' ? zh+'。' : `The WCA calendar lists ${count} ${unit} starting in ${region.en} during ${scope.en}. `)+method;
  return {answer:prose+' [['+source.id+']]',sources:[{
    ...source,title:sourceTitle,statistics:{basis:method,dataDate:date,
      ...(metric==='competitions' && {competitionCount:{...countDetails(scope,lang,Number(count)),...breakdown(listings)}})},
  }],artifacts:[]};
}

// Restrict superlatives to completed competitions. Counts and capacity are different measures.
export async function catalogSuperlative(question:string,today:string,read:(url:string)=>Promise<unknown>):Promise<AssistantAnswer|undefined> {
  const q=question.trim().replace(/[？?。！!]+$/,'');
  const size=/^(今年|去年|20\d{2}年)(.{1,14}?)(?:规模最大|参赛人数最多)的(?:WCA|魔方)?比赛是(?:哪个|哪一?场)$/i.exec(q);
  // Require a global question. A regional filter or a request about just
  // start dates cannot use the inclusive competition-interval sweep.
  const compact=q.replace(/\s/g,'').replace(/^(?:请问|帮我查一下)?(?:目前|历史上|历年来|全球)?/,'');
  const sameDay=/(?:同一天|一天|哪天|哪一天|单日)/.test(compact) && /比赛|赛事/.test(compact)
    && /最多|最大|最高/.test(compact)
    && !compact.replace(/WCA|全球|同一天|哪一天|哪天|一天|单日|同时|举办|举行|进行|魔方|比赛|赛事|最多|最大|最高|数量|场数|多少|有|达|在|的|是|几|场|了|过|,|，/gi,'');
  const hosts=/^(?:世界上|全球)?(?:都)?有哪些国家(?:或地区)?(?:举办|举行)过\s*WCA\s*比赛[？?]?(?:[（(]全部列出[)）])?$/i.test(q);
  const region=size && competitionHostRegion(size[2]);
  if (!hosts && !sameDay && (!size || region?.kind!=='country')) return;
  const url='https://static.cuberoot.me/stats/all_past_comps.json';
  const data=await read(url);
  if (!isCatalog(data) || !data.length) return;
  const source={id:'wca:past-competitions',title:'已举行赛事目录',href:url,read:true};
  const complete=data.filter(c=>c.end_date && isValidIsoDate(c.end_date) && c.end_date>=c.start_date && c.end_date<=today);
  if (!complete.length) return;
  if (hosts) {
    const countries=[...new Set(complete.map(c=>c.country))].filter(code=>/^[A-Z]{2}$/.test(code) && countryName(code,true)!==code);
    const names=countries.map(code=>countryName(code,true)).sort((a,b)=>a.localeCompare(b,'zh'));
    return {answer:'截至 '+today+'，已完赛目录有 '+names.length+' 个可识别的举办国家或地区：'+names.join('、')+'。多国联合举办且未分别登记国家的记录不拆分。 [['+source.id+']]',sources:[source]};
  }
  if (size && region) {
    const year=size[1]==='今年'?Number(today.slice(0,4)):size[1]==='去年'?Number(today.slice(0,4))-1:Number(size[1].slice(0,4));
    const matches=complete.filter(c=>c.start_date.startsWith(year+'-') && c.country===region.id);
    const known=matches.filter(c=>Number.isSafeInteger(c.competitors) && c.competitors!>0);
    if (!known.length) return;
    const maximum=Math.max(...known.map(c=>c.competitors!));
    const winners=known.filter(c=>c.competitors===maximum);
    const sources=winners.map(c=>({id:'comp:'+c.id,title:c.name || c.id,href:'https://www.worldcubeassociation.org/competitions/'+encodeURIComponent(c.id),read:false}));
    const missing=matches.length-known.length;
    return {answer:year+' 年'+region.zh+'已结束且有实际参赛人数的 '+known.length+' 场比赛中，'+sources.map(s=>s.title+' [['+s.id+']]').join('、')+'人数最多，为 '+maximum+' 人。'+(missing?'另有 '+missing+' 场缺少人数。':'')+'按开赛年份统计，截至 '+today+'。 [['+source.id+']]',sources:[...sources,source]};
  }
  // Sweep date boundaries instead of expanding each multi-day event into rows.
  const changes=new Map<number,number>();
  for (const c of complete) {
    const start=Date.parse(c.start_date),after=Date.parse(c.end_date!)+86400000;
    changes.set(start,(changes.get(start)??0)+1);
    changes.set(after,(changes.get(after)??0)-1);
  }
  let current=0,max=0,day=0;
  for (const [time,delta] of [...changes].sort((a,b)=>a[0]-b[0])) {
    current+=delta;
    if (current>max) {max=current;day=time;}
  }
  return {answer:'截至 '+today+'，已完赛目录中，同一当地日历日最多有 '+max+' 场 WCA 比赛同时处于赛期。首次达到这个数量的是 '+new Date(day).toISOString().slice(0,10)+'。跨日比赛从开赛日计至结束日，两端都计入。 [['+source.id+']]',sources:[source]};
}
