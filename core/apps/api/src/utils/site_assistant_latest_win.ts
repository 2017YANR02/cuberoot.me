import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH } from '@cuberoot/shared/wca-events';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { competitionFinalDate, publicWcifSchedule } from './site_assistant_competition_schedule.js';
import { publicReadCache } from './site_assistant_public_queries.js';
import type { QueryScope } from './site_assistant_context.js';
import { normalizeEventReplacement, roundEventMentions, scopeWords, singleRoundEvent } from './site_assistant_event_scope.js';
import type { AssistantToolCall, JsonReader, ToolResult } from './site_assistant_tools.js';

function competitorName(name:string) {
  return /^(?:[\p{Script=Han}]{2,5}|[\p{Script=Latin}][\p{Script=Latin}\p{M}'’ .-]{1,60}|\d{4}[a-z]{4}\d{2})$/iu.test(name)
    && !/^(?:看看|查查|一下|最近的|好么|请问)$/u.test(name)
    && !/他|她|项目|那位|这位|在|今年|去年|世界|全国|亚洲|欧洲|最近|上次|选手|冠军|单次|平均|女子|男子|如果|只看|哪场/u.test(name);
}

// Recombine the requested fields without accepting an unknown filter or a second question.
const winVocabulary=/最近一次|最近|上一次|上回|上次|哪一场|哪场|哪次|叫什么|多少秒|什么|比赛名|和|比赛|赛事|叫|赢了|赢|拿到|拿了|拿下|夺冠|决赛|冠军|一冠|成绩|是多少|列出|告诉我|如果|是在|在哪|是|在|的|一场|[?,。!\s]/gu;
const changeVocabulary=/同样|这个人|别换|要是|进去|仍是|照查|照旧|不变|跟|都想知道|想知道|看看|继续|还是刚才那个|刚才那个|要是|的最近|现在|和|还是|刚才的|刚开始问的|最开始那位|同一个人|同一个项目|相同项目|先不看了|同一位|这个项目|项目|选手|其余|其它|其他|条件|照刚刚的|照旧|保持|不换|不动|别动|沿用|也帮我|帮我|想看|只看|先看|只查|改查|换查|看|查|再回到|回到|那|他|她|也|都|只|再|先|呢|吧|人|用|把|切换到|切换|切回|改用|换到|换回|改回|改成|换成|到/gu;

function namedLatestWin(text:string) {
  text=text.replace(/决赛第一名/u,'决赛冠军').replace(/[,?。](?:能给|把)?(?:夺冠)?成绩(?:也列上|呢|吗)?$/u,'')
    .replace(/(?:哪一站|哪站)/u,'哪场').replace(/拿冠军/u,'夺冠');
  const event=singleRoundEvent(text);
  const q=(event ? text.replace(event.label,'') : text).trim().replace(/^(最近(?:一次)?),\s*(.+?)(?=在哪场)/u,'$2$1')
    .replace(/的?[, ]+(?=最近|上回|上次|上一次)/u,'').replace(/,\s*(?:夺冠)?成绩(?:又)?是多少$/u,'').replace(/赢下决赛/u,'夺冠').replace(/冠军是哪一场$/u,'冠军是哪场');
  const when='(?:最近|上次|上回|上一次)(?:的?一[次场回])?';
  const win='(?:冠军|夺冠|(?:拿到?|获得|赢得|拿下)冠军)';
  const which='(?:哪(?:一)?[场个](?:比赛|赛事)?|什么比赛|赛事叫(?:什么|啥))';
  const ending=new RegExp('^(.+?)(?:夺冠'+when+'的?(?:一[场次])?(?:比赛|赛事)?(?:是在|是|在)?'+which+'|'+when+'(?:'+win+'(?:的(?:比赛|赛事)?)?(?:是在|是|在)?'+which+'|在'+which+win+'))$','u').exec(q);
  const subject=ending?.[1].replace(/的$/u,'').trim();
  if (subject && competitorName(subject)) return {subject,event:event?.event};
  const natural=/^(.+?)(?=(?:的)?(?:最近|上回|上次|上一次|冠军))/u.exec(q);
  if (natural && competitorName(natural[1].trim())) {
    const request=q.slice(natural[0].length);
    if (/最近|上回|上次|上一次/u.test(request) && /冠军|夺冠|一冠|赢(?:了)?决赛/u.test(request)
        && /哪|什么/u.test(request) && !request.replace(winVocabulary,'')) return {subject:natural[1].trim(),event:event?.event};
  }
}

const winFields=scopeWords(`
  最近一次 最近 上次 上回 上一次 最近一站 冠军 一冠 夺冠 拿冠军 赢下 赢 决赛 拿第一 场次 比赛名 比赛 赛事 场名 成绩
  赛事名称 名称 赛名 叫什么 是什么 什么 普通 最新 第一 第一名 里 及 名字 照 来查 同前 能 这个人 回 一开始 首位 最先问到 同时改看 最后 问 不换人 拿下 能给我 场 是 哪个 哪一场 哪场 哪次 多少 哪儿 在 能追到 拿 的 给出 和 看看 知道 我想 给我
  同一个 同样 继续 接着 还是 项目 选手 人 这位 那位 上面 就 他 她 改成 改为 改问 改 换个 换成 换到 换
  再 查回 查 看 切回 回到 回 最初 开头 照旧 沿用 照前面 不变 留着 不碰 不要切人
  先 只 只比 仍 限定 把 用 去 这一项 同一 这回 一遍 哪儿 呢 了 一场 在哪儿
`);
function scopedWin(text:string,parent?:Pick<Extract<QueryScope,{kind:'win'}>,'subject'|'event'> & {first?:string}) {
  let rest=normalizeEventReplacement(text,parent?.event);
  // A removed event is the old value, never the new filter.
  const release=/把(.+?)的(?:限定|限制)去掉/u.exec(rest);
  if (release && singleRoundEvent(release[1])?.label===release[1]) {
    if (singleRoundEvent(release[1])?.event!==parent?.event) return;
    rest=rest.replace(release[0],'不限项目');
  }
  const events=roundEventMentions(rest);
  if (events.length>1 || events.some(m=>!m.event)) return;
  if (events.length) rest=rest.replace(events[0].label,'');
  const remove=/项目不限了?|(?:把)?项目(?:限制|筛选)(?:取消|去掉)|(?:取消|去掉)项目(?:限制|筛选)|(?:所有|全部)项目(?:照算|都算)?|不限项目/u.exec(rest);
  if (remove && events.length) return;
  if (remove) rest=rest.replace(remove[0],'').replace(/(?:所有|全部)项目/u,'');
  const named=[...rest.matchAll(/\d{4}[A-Z]{4}\d{2}|[\p{Script=Latin}][\p{Script=Latin}\p{M}'’. -]*/giu)];
  if (named.length>1 || (named.length && !competitorName(named[0][0].trim()))) return;
  const initial=/(?:这段对话)?(?:(?:开头|起初|最初|最开始|一开始|最先)(?:问到的|问的|的)?(?:那个人|那位|那名选手|选手)|首位选手)/u.exec(rest);
  if (initial && (named.length || !parent?.first)) return;
  const subject=named[0]?.[0].trim() ?? (initial?parent?.first:parent?.subject);
  if (!subject) return;
  if (!parent && (!/最近|最新|上回|上次|上一次/u.test(text) || !/第一|冠|赢|拿下.{0,6}决赛/u.test(text))) return;
  if (!named.length && !initial && !events.length && !remove) return;
  if (named.length) rest=rest.replace(named[0][0],'');
  if (initial) rest=rest.replace(initial[0],'');
  if (!winFields(rest)) return;
  return {subject,event:remove?undefined:events[0]?.event ?? parent?.event};
}
export function latestWinRequest(question:string,history:readonly {role:string;content:string}[]=[],saved?:Extract<QueryScope,{kind:'win'}>) {
  const text=question.normalize('NFKC').trim().replace(/[?。!]+$/u,'').replace(/^请问\s*/u,'');
  if (/(?:别查|不要查|排除|不包括|不计入)/u.test(text)) return;
  const direct=namedLatestWin(text) ?? (!saved ? scopedWin(text) : undefined);
  if (direct) return direct;
  const prev=history.at(-2),answer=history.at(-1);
  if (answer?.role==='assistant' && !answer.content.trim()) return;
  if (!saved && (prev?.role!=='user' || answer?.role!=='assistant' || !/冠军|夺冠|final wins/i.test(answer.content))) return;
  const header=/(?:^|\n)[^\n（]+（([^）]+)），按正式成绩/u.exec(answer?.content ?? '');
  const id=/(?:\/persons\/|\[\[person:)(\d{4}[A-Z]{4}\d{2})\b/u.exec(answer?.content ?? '')?.[1];
  const parent=saved ?? (header && id && (header[1]==='所有项目' || singleRoundEvent(header[1])?.label===header[1])
    ? {subject:id,event:singleRoundEvent(header[1])?.event}
    : namedLatestWin((prev?.content ?? '').normalize('NFKC').trim().replace(/[?。!]+$/u,'')));
  if (!parent) return;
  const scoped=scopedWin(text,parent);
  if (scoped) return scoped;
  let rest=text.replace(/[,，]\s*/g,',').trim();
  rest=normalizeEventReplacement(rest,parent.event)
    .replace(/条件不撤|不改|仍限定|先只看这一项|回到(?=最初问的那位)|同一位的|上次赢在哪场/gu,'')
    .replace(/(?:先别限定项目|删掉项目条件)/u,'不限项目')
    .replace(/最初问的那位|最初那位/u,'最开始那位')
    .replace(/(?:回到开头的|换个人看|换为|切回|还是)(?=\s*[\p{Script=Latin}])/u,'换成');
  rest=rest.replace(/把([^,]+?)改为([^,]+)$/u,(phrase,from,to)=>{
    const original=singleRoundEvent(from),replacement=singleRoundEvent(to);
    return original?.event===parent.event && original?.label===from && replacement?.label===to ? '改成'+to : phrase;
  });
  rest=rest.replace(/(?:项目从)?([^,]+?)(?:换成|改)([^,]+?)(?=,|$)/gu,(phrase,from,to)=>{
    const source=singleRoundEvent(from),dest=singleRoundEvent(to);
    return source?.event===parent.event && source?.label===from && dest?.label===to ? '改成'+to : phrase;
  });
  const drop=/^([^,]+?)先不看了,/u.exec(rest);
  if (drop && singleRoundEvent(drop[1])?.event===parent.event && singleRoundEvent(drop[1])?.label===drop[1]) rest=rest.slice(drop[0].length);
  const unrestricted=/所有项目都算进去|先不限定是哪一项|所有项目都算|把项目筛选取消|取消项目条件|不限项目|(?:取消|去掉)项目限制|把项目限制去掉|不(?:限制|限定)项目|(?:回到|查)(?:所有|全部)项目/u.exec(rest);
  if (unrestricted) rest=rest.replace(unrestricted[0],'');
  const removed=/^不看([^,]+)了,(?=只看|想查)/u.exec(rest);
  if (removed && singleRoundEvent(removed[1])?.label===removed[1]) rest=rest.slice(removed[0].length);
  const event=singleRoundEvent(rest);
  if (event) rest=rest.replace(event.label,'');
  let subject=parent.subject;
  const firstPerson=/最开始那位|最早那位|第一位选手|第一个人/u.exec(rest);
  if (firstPerson) {
    if (!saved?.first) return;
    subject=saved.first; rest=rest.replace(firstPerson[0],'');
  }
  // A Latin name is delimited by the surrounding Chinese clause, not by a comma.
  const substitution=/(?:回到|查回|换(?:成)?|人改成|查)\s*([\p{Script=Latin}][\p{Script=Latin}\p{M}'’. -]{1,60})/u.exec(rest);
  if (substitution && competitorName(substitution[1].trim())) {
    subject=substitution[1].trim(); rest=rest.replace(substitution[0],'');
  }
  rest=rest.replace(/(?:项目别换|项目改回|别换人|同样只看|继续查这个人|仍是|要是|想查)/gu,'');
  const change=/(?:选手改用|把人切回|改回|改查|帮我查|回到刚开始问的|(?:用相同项目|同项目)查|换成)\s*([\p{Script=Latin}][\p{Script=Latin}\p{M}'’. -]{1,60}|[\p{Script=Han}]{2,5}?)(?=\s*(?:最近|的(?:最近|成绩)|,|$))/u.exec(rest);
  if (change && competitorName(change[1].trim())) {
    subject=change[1].trim(); rest=rest.replace(change[0],'');
  }
  rest=rest.replace(/(?:选手|人)(?:改成|改为|换成)|换查(?=\s*[A-Za-z])|改问(?=\s*[A-Za-z])|换回(?=\s*[A-Za-z])|只换人,查|(?:现在)?改看/gu,'换成');
  rest=rest.replace(/把换成/g,'换成').replace(/(换成[^,]+?)\s*来查$/u,'$1');
  const person=/(?:换成|改查|换)\s*([\p{Script=Latin}\p{M}'’. -]+|\d{4}[A-Z]{4}\d{2}|[\p{Script=Han}]{2,4}?)(?=\s*(?:呢|[,.。]|$))/iu.exec(rest)
    ?? /^那(.+?)呢$/u.exec(rest);
  if (person && competitorName(person[1].trim()) && !/^(?:他|她|他最近|成他|最近|这位|同一|项目)/u.test(person[1])) {
    subject=person[1].trim();
    rest=rest.replace(person[0],'');
  }
  if (!event && !unrestricted && subject===parent.subject) return;
  if (!rest.replace(/(?:他|她)?(?:的)?上一次|最近一次/gu,'最近').replace(changeVocabulary,'').replace(winVocabulary,'')) return {subject,event:unrestricted?undefined:event?.event ?? parent.event};
  rest=rest.replace(/继续看他|把项目筛选取消|选手还是刚才那位|项目沿用|项目不动|先别换人|同一位选手|这个人|同一个项目|还是这个项目|选手还是|还是他|给出赛事和成绩|夺冠成绩也带上|最近(?:的|一场)?冠军|最近是哪次|最近一场|最近的|拿下|来查|沿用|改看|这回|只换成|再查他|查他|换查|在哪场|是哪场|哪一场|哪次|(?:^|,)看他|他在/gu,'');
  rest=rest.replace(/给我赛事名称和成绩|比赛和夺冠项目都给我|列出比赛和成绩|比赛和夺冠成绩|赛事和成绩都列|最近夺冠成绩也要|最近是哪场拿冠军|最近在哪儿夺冠|有冠军吗|同一个人|这名选手|的选手|项目保持|同项目|项目改回|选手照旧|选手不变|项目改|只换人|沿用|这位|再只看|再查|比赛和成绩都说一下|成绩是多少|还是这位选手|同样查|同一项目|选手不换|项目不变|项目换成|只把项目|如果只算|如果只看|最近(?:一次|一回)?|一冠|上次|拿冠军|夺冠|冠军|是哪场|改成|改查|换成|只算|只看|还是|仍然|不变|这次|比赛|成绩|换|改|他|她|那|的|呢|了|[,\s]/gu,'');
  rest=rest.replace(/开头|项目|仍限定|条件不撤|只算|只把|场次|上回|在哪儿拿|仍查|仍|这一项|选手|限定|别|后|回|最初|问|给我|给|人|不改|单项|和|的|拿|只|把/gu,'');
  if (rest) return;
  return {subject,event:unrestricted?undefined:event?.event ?? parent.event};
}

type WinCall=Extract<AssistantToolCall,{tool:'person_competitions'}>;
type ResultRow={competition_id:string;round_type_id:string;event_id:string;pos:number;format_id:string;average:number;best:number;date?:string};
type Competition={id:string;name:string;start_date:string;end_date?:string};
type CompetitionDates = ReadonlyMap<string,Competition>;
const readDates=publicReadCache<CompetitionDates>(300_000);
export function publishedCompetitionDates(read:JsonReader) {
  return readDates(async()=>{
    // The two published calendars meet at the export cutoff. WCA can post
    // results for a competition still in the second file before the next export.
    const calendars=await Promise.allSettled(['all_upcoming_comps','all_past_comps'].map(
      name=>read('https://static.cuberoot.me/stats/'+name+'.json')));
    const rows=calendars.flatMap(result=>result.status==='fulfilled' && Array.isArray(result.value)?result.value:[]);
    if (!rows.length) throw Error('Competition dates unavailable');
    const index=new Map<string,Competition>();
    for (const row of rows) {
      if (typeof row?.id==='string' && typeof row.name==='string' && row.name
          && typeof row.start_date==='string' && isValidIsoDate(row.start_date)
          && typeof row.end_date==='string' && isValidIsoDate(row.end_date) && row.end_date>=row.start_date)
        index.set(row.id,{id:row.id,name:row.name,start_date:row.start_date,end_date:row.end_date});
    }
    return index;
  });
}
async function loadOfficialHistory(id:string,read:JsonReader,event?:string,calendar?:()=>Promise<Competition[]>,dates?:()=>Promise<CompetitionDates>,knownName?:string) {
  const official='https://www.worldcubeassociation.org/api/v0/persons/'+id;
  const loadCalendar=calendar ?? (()=>read(official+'/competitions'));
  // Start the shared date index alongside the official result feed. A verified
  // empty set of winning finals needs no competition dates at all.
  const indexRead=dates?.().catch(()=>undefined);
  const results=await read(official+'/results'+(event?'?event_id='+encodeURIComponent(event):''));
  if (!Array.isArray(results) || results.some(row=>row?.wca_id!==id || (event && row.event_id!==event))) throw new Error('Incomplete official results');
  // The live WCA feed determines every winning ID. If even one is absent in
  // the date index, fetch the official calendar including newly posted results.
  const winningIds=new Set<string>(results.filter(r=>r.pos===1 && ['f','c'].includes(r.round_type_id)).map(r=>r.competition_id));
  const name=results[0]?.name ?? knownName ?? (await read(official))?.person?.name;
  if (typeof name!=='string') throw Error('Unidentified competitor');
  if (!winningIds.size) return compactHistory(name,results,[],true);
  const comps=await winningCalendar(winningIds,indexRead,loadCalendar);
  if (!Array.isArray(comps)) throw Error('Incomplete official calendar');
  return compactHistory(name,results,comps,true);
}

/** The index is normally already warm. If it stalls, let the official calendar
 * run too. Neither source may win a race by omitting a just-posted victory. */
async function winningCalendar(ids:Set<string>, index:Promise<CompetitionDates|undefined>|undefined,
    official:()=>Promise<Competition[]>) {
  if (!index) return official();
  const known=index.then(map=>map && [...ids].flatMap(id=>map.get(id) ?? []));
  let timer:ReturnType<typeof setTimeout>|undefined;
  const early=await Promise.race([known,new Promise<null>(resolve=>{
    timer=setTimeout(()=>resolve(null),250);
  })]).finally(()=>clearTimeout(timer));
  if (early!==null) return early?.length===ids.size ? early : official();

  const calendar=official();
  const complete=(rows:Competition[]|undefined)=>{
    const dated=new Set(rows?.filter(c=>isValidIsoDate(c.start_date)).map(c=>c.id));
    if (!rows || [...ids].some(id=>!dated.has(id))) throw Error('Missing winning dates');
    return rows;
  };
  try { return await Promise.any([known.then(complete),calendar.then(complete)]); }
  catch {
    // Preserve the existing missing-date warning when neither is complete.
    return calendar;
  }
}

function compactHistory(name:string,results:ResultRow[],competitions:Competition[],officialResults:boolean) {
  const finals=results.filter(row=>row.pos===1 && ['f','c'].includes(row.round_type_id));
  const ids=new Set(finals.map(row=>row.competition_id));
  const comps=competitions.filter(comp=>ids.has(comp.id)).map(({id,name,start_date,end_date})=>({id,name,start_date,end_date}));
  return {name,officialResults,comps,finals:finals.map(({competition_id,round_type_id,event_id,pos,format_id,average,best,date})=>
    ({competition_id,round_type_id,event_id,pos,format_id,average,best,date}))};
}
type WinHistory=Awaited<ReturnType<typeof loadOfficialHistory>>;
function personCache() {
  return {calendar:publicReadCache<Competition[]>(60_000),scopes:new Map<string,ReturnType<typeof publicReadCache<WinHistory>>>(),
    identity:undefined as {name:string;expires:number}|undefined,
    full:undefined as {data:WinHistory;expires:number}|undefined};
}
const histories=new Map<string,ReturnType<typeof personCache>>();
export function sharedWinHistory(id:string,read:JsonReader,event?:string,dates?:()=>Promise<CompetitionDates>) {
  let entry=histories.get(id);
  if (!entry) {
    if (histories.size>=16) histories.delete(histories.keys().next().value!);
    entry=personCache();
    histories.set(id,entry);
  }
  const person=entry;
  if (person.full && person.full.expires>Date.now()) return Promise.resolve(person.full.data);
  const scope=event ?? 'all';
  let file=person.scopes.get(scope);
  if (!file) {
    file=publicReadCache(60_000);
    person.scopes.set(scope,file);
  }
  return file(async()=>{
    const data=await loadOfficialHistory(id,read,event,()=>person.calendar(async()=>{
      const comps=await read('https://www.worldcubeassociation.org/api/v0/persons/'+id+'/competitions');
      if (!Array.isArray(comps)) throw new Error('Incomplete official competitions');
      return comps;
    }),dates,person.identity && person.identity.expires>Date.now() ? person.identity.name : undefined);
    person.identity={name:data.name,expires:Date.now()+60_000};
    if (!event) person.full={data,expires:Date.now()+60_000};
    return data;
  });
}

export async function readLatestWin(call:WinCall,lang:'zh'|'en',read:JsonReader,history=loadOfficialHistory):Promise<ToolResult> {
  const id=call.wcaId;
  const data=await history(id,read,call.event).catch(async()=>{
    const mirror=await read('https://api.cuberoot.me/v1/wca/person-page?wcaId='+id);
    if (mirror?.wcaId!==id || typeof mirror.profile?.person?.name!=='string' || !Array.isArray(mirror.results) || !Array.isArray(mirror.comps)) throw new Error('Incomplete person mirror');
    return compactHistory(mirror.profile.person.name,mirror.results,mirror.comps,false);
  });
  const competitions=new Map(data.comps.map(c=>[c.id,c]));
  const label=(zh:string,en:string)=>lang==='zh'?zh:en;
  const names=lang==='zh'?EVENT_DISPLAY_ZH:EVENT_DISPLAY_EN;
  const person=displayCuberName(data.name,lang==='zh');
  const out:ToolResult={sources:[{id:'person:'+call.wcaId,title:person,href:data.officialResults ? 'https://www.worldcubeassociation.org/persons/'+id : '/wca/persons/'+id,read:true,
    statistics:{basis:[person, call.event ? names[call.event] : label('全部项目','All events'),
      label('正式比赛决赛第一名；平均赛制须有有效平均成绩','Official first-place finals, requiring a valid average for average formats')].join(' / ')}}],artifacts:[],evidence:null};
  let missing=false;
  const wins:{row:ResultRow;date:string;end:string;id:string;name:string;average:boolean;verifiedDay?:string}[]=[];
  for (const row of data.finals) {
    if (call.event && row.event_id!==call.event) continue;
    const average=['a','m'].includes(row.format_id);
    if (!(row.best>0 && (!average || row.average>0))) continue;
    const comp=competitions.get(row.competition_id);
    const date=comp?.start_date || row.date;
    if (!date || !isValidIsoDate(date)) {missing=true;continue;}
    if ((call.from && date<call.from) || (call.to && date>call.to)) continue;
    wins.push({row,date,end:comp?.end_date && isValidIsoDate(comp.end_date) && comp.end_date>=date ? comp.end_date : date,id:row.competition_id,name:comp?.name || row.competition_id,average});
  }
  const lastStart=wins.reduce((last,w)=>w.date>last?w.date:last,'');
  let candidates=wins.filter(w=>w.end>=lastStart);
  const ids=new Set(candidates.map(w=>w.id));
  if (ids.size>1 && ids.size<=4) {
    await Promise.all([...ids].map(async id=>{
      const races=candidates.filter(w=>w.id===id && w.date!==w.end);
      if (!races.length) return;
      const raw=await read('https://api.cuberoot.me/v1/wca/comp/'+id+'/schedule').catch(()=>undefined);
      let schedule=raw?.schedule;
      if (races.some(w=>!competitionFinalDate(schedule,w.row.event_id))) {
        const wcif=await read('https://www.worldcubeassociation.org/api/v0/competitions/'+id+'/wcif/public').catch(()=>undefined);
        if (wcif?.id===id) schedule=publicWcifSchedule(wcif,id) ?? wcif.schedule ?? schedule;
      }
      for (const w of races) {
        const date=competitionFinalDate(schedule,w.row.event_id);
        if (date && w.date<=date && date<=w.end) w.verifiedDay=date;
      }
    }));
    const latestDay=candidates.map(w=>w.verifiedDay ?? w.date).sort().at(-1)!;
    candidates=candidates.filter(w=>(w.verifiedDay ?? w.end)>=latestDay);
  }
  const ref=' [[person:'+call.wcaId+']]';
  const scope=[call.from,call.to].filter(Boolean).join(' – ');
  const event=call.event ? names[call.event] : label('所有项目','all events');
  const lines=[label(`${person}（${[scope,event].filter(Boolean).join(' ')}），按正式成绩中的有效决赛第一名查询最近夺冠赛事。`,
    `${person} (${[scope,event].filter(Boolean).join(' ')}), using latest wins from official finals.`)+ref];
  if (!data.officialResults) lines.push(label('WCA 最新成绩暂时无法核验。以下仅是站内已导入的记录，可能有更新的比赛。','Current WCA results could not be verified. These are imported results; a newer competition may exist.'));
  for (const win of candidates) {
    const id='comp:'+win.id;
    if (!out.sources.some(s=>s.id===id)) out.sources.push({id,title:win.name,href:'/wca/comp/'+win.id,read:true});
    const raw=win.average?win.row.average:win.row.best;
    const kind=win.average?'average':'single';
    const value=formatWcaResult(raw,win.row.event_id,kind);
    const scheduleId='schedule:'+win.id;
    if (win.verifiedDay && !out.sources.some(s=>s.id===scheduleId)) out.sources.push({id:scheduleId,title:label('决赛赛程','Final schedule'),href:'/wca/comp/'+win.id+'?view=schedule',read:true});
    const day=win.verifiedDay ?? (win.end===win.date ? win.date : win.date+' – '+win.end);
    const unit=/^\d+\.\d+$/.test(value) && win.row.event_id!=='333fm' ? label(' 秒',' s')
      : /^\d+:.*\.\d{2}$/.test(value) ? label('，合 ',' = ')+formatWcaResult(raw,win.row.event_id,kind,{timeUnit:'seconds'})+label(' 秒',' s') : '';
    lines.push(`${day} ${win.name} ${names[win.row.event_id] ?? win.row.event_id}${label('冠军',' winner')}（${win.average?label('平均','average'):label('最佳单次','best single')} ${value}${unit}）。 [[${id}]]${win.verifiedDay?' [['+scheduleId+']]':''}`);
  }
  if (new Set(candidates.map(w=>w.id)).size>1) lines.push(label('这些比赛的夺冠日期相同或赛期重叠，公开资料无法确定唯一最晚的一场。','The winning dates coincide or overlap; the public data do not establish one latest competition.')+ref);
  if (missing) lines.push(label('有夺冠记录缺少日期，无法确认哪场最晚。','Some wins are undated, so the latest cannot be confirmed.')+ref);
  else if (!wins.length) lines.push(label('此范围内没有找到有效的决赛夺冠成绩。','No valid final wins were found in this scope.')+ref);
  out.evidence={wcaId:call.wcaId,event:call.event,wins:candidates,missingDate:missing};
  out.factualSummary=lines.join('\n');
  return out;
}
