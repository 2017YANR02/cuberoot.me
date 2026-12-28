import {displayCuberName} from '@cuberoot/shared/cuber-name-display';
import {isValidIsoDate} from '@cuberoot/shared/iso-date';
import {AssistantFailure} from './site_assistant_diagnostics.js';
import type {JsonReader} from './site_assistant_tools.js';
import type {QueryScope} from './site_assistant_context.js';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {EVENT_DISPLAY_EN,EVENT_DISPLAY_ZH} from '@cuberoot/shared/wca-events';
import {formatWcaResult} from '@cuberoot/shared/wca-format-result';

const official = 'https://www.worldcubeassociation.org/api/v0';
const publicId = /^\d{4}[A-Z]{4}\d{2}$/;
const unavailable = () => new AssistantFailure('source_unavailable');

// Only known public datasets participate. Never retain a viewer failure, an
// arbitrary URL, a query, or an authenticated response across conversations.
export function publicSourceHealth(now = Date.now) {
  const failures = new Map<string,{count:number;until:number;error:AssistantFailure}>();
  return async <T>(url:string,load:()=>Promise<T>):Promise<T>=>{
    const {origin,pathname}=new URL(url);
    const shared = origin==='https://static.cuberoot.me'
      ? /^\/stats\/(?:persons_search\.json\.gz|comp_names_zh\.json|all_(?:past|upcoming)_comps\.json)$/.test(pathname)
      : origin==='https://api.cuberoot.me' && /^\/v1\/wca\/(?:person-page|historical-ranks\/meta)$/.test(pathname);
    if(!shared)return load();
    const failure=failures.get(pathname);
    if(failure && failure.until>now())throw failure.error;
    try{
      const data=await load();
      failures.delete(pathname);
      return data;
    }catch(error){
      if(error instanceof AssistantFailure && [403,429,502,503,504].includes(error.upstreamStatus??0)){
        const count=(failures.get(pathname)?.count??0)+1;
        failures.set(pathname,{count,until:now()+(count>=2?15000:0),error});
      }
      throw error;
    }
  };
}

function validResults(data:any,id:string,event?:string,strict=false){
  if(!data?.profile?.person?.name || (data.profile.person.wca_id && data.profile.person.wca_id!==id)
    || !Array.isArray(data.comps) || !Array.isArray(data.results))return false;
  const dates=new Set(data.comps.filter((c:any)=>typeof c?.start_date==='string' && isValidIsoDate(c.start_date)).map((c:any)=>c.id));
  // A well-formed but truncated page can otherwise produce a convincing
  // curve that ends at the wrong PB. Compare only rows from this event.
  if(event){
    const rows=data.results.filter((r:any)=>r?.event_id===event);
    for(const [key,metric] of [['best','single'],['average','average']] as const){
      const pb=data.profile.personal_records?.[event]?.[metric]?.best;
      if(pb>0 && (!rows.some((r:any)=>r[key]===pb) || rows.some((r:any)=>r[key]>0 && r[key]<pb)))return false;
    }
  }
  return data.results.every((r:any)=>r && (!strict&&!r.wca_id || r.wca_id===id)
    && (!strict || !event || r.event_id===event)
    && (!event || r.event_id!==event || (Number.isInteger(r.best)&&Number.isInteger(r.average)&&typeof r.round_type_id==='string'))
    && (!strict && (!event || r.event_id!==event) || dates.has(r.competition_id)));
}

// Resolve a complete public dataset as one unit. Dates and results from
// different snapshots must never be stitched together. Registration alone
// is not attendance. Import metadata describes only the local snapshot.
export async function publicPersonResults(read:JsonReader,id:string,event?:string) {
  if(!publicId.test(id) || event && !/^[a-z0-9]{1,12}$/.test(event))throw unavailable();
  const base=official+'/persons/'+id;
  try{
    const data=await read('https://api.cuberoot.me/v1/wca/person-page?wcaId='+id);
    if(!validResults(data,id,event) || (event && !data.results.length))throw unavailable();
    return {data,official:false};
  }catch(error){
    if(error instanceof Error && error.name==='AbortError')throw error;
    const [profile,results,comps]=await Promise.all([read(base),read(base+'/results'+(event?'?event_id='+event:'')),read(base+'/competitions')]);
    const data={profile,results,comps};
    if(profile?.person?.wca_id!==id || !validResults(data,id,event,true))throw unavailable();
    return {data,official:true};
  }
}


const events={二阶:'222',三阶:'333',四阶:'444',五阶:'555',六阶:'666',七阶:'777','2x2':'222','3x3':'333','4x4':'444','5x5':'555','6x6':'666','7x7':'777'} as const;
export function progressRequest(input:string,scope?:QueryScope){
  const q=input.normalize('NFKC').replace(/×/g,'x').trim().replace(/[。!?？.]+$/,'')
    .replace(/^请问,?\s*/u,'')
    .replace(/(个人(?:最佳|最好|纪录)|pb|pr)的(?=(?:进步|变化|提升|历史|趋势)?(?:曲线图?|过程|图表|折线图)$)/iu,'$1');
  if(q.length>125)return;
  const follow=scope?.kind==='progress' && /^(?:那|改看|换成|再看|what about )?(单次|平均|single|average)(?:呢|成绩呢)?$/i.exec(q);
  if(follow && scope?.kind==='progress')return {name:scope.subject,event:scope.event,metric:/单次|single/i.test(follow[1])?'single' as const:'average' as const};
  const hit=/^(?:请\s*)?(?:(?:帮我|给我|为我|我想|想)\s*)?(?:展示|显示|画出|画一下|绘制|查看|看看|看一下|看|给出|列出|查询|查一下|调出|提供)?\s*([\p{Script=Han}]{2,5}?|\d{4}[a-z]{4}\d{2})\s*的?\s*([二三四五六七]阶|[2-7]x[2-7])\s*(单次|平均)(?:成绩)?的?\s*(?:个人(?:最佳|最好|纪录)|pb|pr)\s*(?:进步|变化|提升|历史|趋势)?(?:曲线图?|过程|图表|折线图)$/iu.exec(q)
    ?? /^(?:please )?(?:show|plot|graph)(?: me)? ([a-z -]{2,48}|\d{4}[a-z]{4}\d{2})(?:'s)? ([2-7]x[2-7]) (single|average) (?:pb|personal best) (?:chart|progression|progress|curve)$/i.exec(q);
  if(!hit||/^(?:不要|不用|我的|自己|他的|最近|假设)/.test(hit[1]))return;
  const event=events[hit[2].toLowerCase() as keyof typeof events];
  if(event)return {name:hit[1].trim(),event,metric:/单次|single/i.test(hit[3])?'single' as const:'average' as const};
}

export function unspecifiedWinner(input:string,lang:'zh'|'en'):AssistantAnswer|undefined{
  const q=input.normalize('NFKC').trim().replace(/[。?!]+$/,'');
  const hit=/^(?:请问)?(?:上一次|上次|上场|上一场|最近一次|最近一场|最近结束的)(?:比赛|赛事)的?([二三四五六七]阶)?(?:冠军|第一名)(?:是谁|是哪个选手|谁拿的)?$/.exec(q)
    ?? /^who (?:won|was the (?:champion|winner) (?:of|at)) (?:the )?(?:last|previous|most recent) (?:competition|meet)$/i.exec(q);
  if(!hit)return;
  const zh=lang==='zh',event=hit[1]??'';
  return {answer:zh?'你指哪一场比赛？可以告诉我赛事名称或 WCA 比赛编号。':'Which competition do you mean? Enter its name or WCA competition ID.',sources:[],
    clarificationOptions:[
      {label:zh?'全球最近结束的比赛':'Latest worldwide',reply:zh?'全球上一次比赛的'+event+'冠军是谁':'Who won the last worldwide competition?'},
      {label:zh?'中国最近结束的比赛':'Latest in China',reply:zh?'中国上一次比赛的'+event+'冠军是谁':'Who won the last competition in China?'},
      {label:zh?'我上次参加的比赛':'My last competition',reply:zh?'我上次参加的比赛的'+event+'冠军是谁':'Who won the last competition I attended?'},
    ]};
}

// Only use published, final, unambiguous WCA placements. Combined events,
// linked rounds and live competitions still use the full competition reader.
export async function publishedWinner(scope:Extract<QueryScope,{kind:'podium'}>,read:JsonReader,lang:'zh'|'en',label=scope.id):Promise<AssistantAnswer|undefined>{
  const {id,event,limit}=scope;
  if(!event || event==='all' || limit!==1 || !/^[a-z][a-z0-9]{1,95}$/i.test(id))return;
  const data=await read(official+'/competitions/'+id+'/results/'+event);
  if(data?.id!==event || !Array.isArray(data.rounds))return;
  const finals=data.rounds.filter((r:any)=>['f','c'].includes(r?.roundTypeId));
  const final=finals[0];
  if(finals.length!==1 || final.isH2hMock || final.isLinked || !Array.isArray(final.results) || !final.results.length)return;
  if(!final.results.every((r:any)=>r?.competition_id===id && r.event_id===event && r.round_type_id===final.roundTypeId && Number.isInteger(r.pos)))return;
  const top=final.results.filter((r:any)=>r.pos===1);
  if(!top.length || !top.every((r:any)=>typeof r.name==='string' && r.name.trim() && publicId.test(r.wca_id) && Number.isInteger(r.best) && r.best>0))return;
  return winnerTable(id,event,top,lang,label);
}

export function winnerTable(id:string,event:string,top:{name:string;wca_id:string;best:number;average:number}[],lang:'zh'|'en',label:string):AssistantAnswer{
  const zh=lang==='zh',title=(zh?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN)[event];
  const names=top.map((r:any)=>displayCuberName(r.name,zh)).join(zh?'、':', ');
  const source='competition:'+id;
  return {answer:(zh?label+' 的'+title+'冠军是'+names+'。':label+' '+title+' winner'+(top.length===1?'':'s')+' — '+names+'.')+' [['+source+']]',
    sources:[{id:source,title:label===id?'WCA '+id:label,href:'https://www.worldcubeassociation.org/competitions/'+id+'/results/all#'+event,read:true}],
    artifacts:[{kind:'table',title:label+' '+title,titleHref:'/wca/comp/'+id,
      columns:zh?['名次','选手','单次','平均']:['Place','Competitor','Single','Average'],
      rows:top.map((r:any)=>['1',r.name,formatWcaResult(r.best,event,'single'),r.average>0?formatWcaResult(r.average,event,'average'):'—']),
      cellLinks:top.map((r:any)=>[null,'/wca/persons/'+r.wca_id,null,null])}]};
}

// Use the bulk endpoint only for a slow official read. It has no bracket
// metadata, so require a single ordinary final and verify every placement.
export async function readPublishedWinner(scope:Extract<QueryScope,{kind:'podium'}>,
  read:(url:string,signal:AbortSignal)=>Promise<any>,lang:'zh'|'en',turn:AbortSignal,label=scope.id){
  const controller=new AbortController();
  const signal=AbortSignal.any([turn,controller.signal,AbortSignal.timeout(3900)]);
  let timer:ReturnType<typeof setTimeout>|undefined;
  try {
    const main=publishedWinner(scope,url=>read(url,signal),lang,label);
    const alternate=new Promise<AssistantAnswer>((resolve,reject)=>{
      timer=setTimeout(async()=>{
        try{
          signal.throwIfAborted();
          const rows=await read(official+'/competitions/'+scope.id+'/results',signal);
          if(!Array.isArray(rows))throw unavailable();
          const event=rows.filter(r=>r?.event_id===scope.event);
          const finals=event.filter(r=>r.round_type_id==='f');
          if(!finals.length || event.some(r=>r.competition_id!==scope.id || r.isH2hMock || r.isLinked ||
            !['1','2','3','f','d','e','g','b','h','0'].includes(r.round_type_id)) ||
            !finals[0].round_id || finals.some(r=>r.round_id!==finals[0].round_id))throw unavailable();
          const answer=await publishedWinner(scope,async()=>({id:scope.event,rounds:[{roundTypeId:'f',results:finals}]}),lang,label);
          if(!answer)throw unavailable();
          resolve(answer);
        }catch(error){reject(error)}
      },1450);
    });
    return await Promise.race([main,alternate.catch(()=>main)]);
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

// A short, bounded official calendar is sufficient for recent results only.
// Exhaust the short range or abstain. A moving page boundary is unsafe.
export async function recentMeets(today:string,country:string,read:JsonReader) {
  if(!isValidIsoDate(today) || !/^(?:[A-Z]{2}|\*)$/.test(country))throw unavailable();
  const before=(days:number)=>new Date(Date.parse(today)-days*86400000).toISOString().slice(0,10);
  const url=official+'/competitions?start='+before(14)+'&end='+before(1)+'&per_page=100'+(country==='*'?'':'&country_iso2='+country);
  const rows=new Map<string,{id:string;name:string;country:string;start_date:string;end_date:string}>();
  for(let page=1;page<=3;page++){
    const batch=await read(url+'&page='+page);
    if(!Array.isArray(batch) || batch.length>100)throw unavailable();
    for(const c of batch){
      if(!c?.id || rows.has(c.id) || !c.name || !c.country_iso2 || !isValidIsoDate(c.start_date) ||
          !isValidIsoDate(c.end_date) || c.end_date<c.start_date)throw unavailable();
      rows.set(c.id,{...c,country:c.country_iso2});
    }
    if(batch.length<100)return [...rows.values()];
  }
  throw unavailable();
}
