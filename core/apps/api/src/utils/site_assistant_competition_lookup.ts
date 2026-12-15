import { scopeWords } from './site_assistant_event_scope.js';
import type { QueryScope } from './site_assistant_context.js';
import { CONTINENT_CODES, CONTINENT_NAMES } from '@cuberoot/shared/continent';
import { countryName } from '@cuberoot/shared/country-name';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, toWcaEventId } from '@cuberoot/shared/wca-events';
import { competitionHostRegion, hasStandingCompetitionConstraint, publicCountRequest } from './site_assistant_competition_scope.js';
import { isKnownCompetitionCity, localizeCity } from '@cuberoot/shared/city-localize';
import { resolveAssistantTime, type AssistantTable, type AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { competitionEntryFacets, competitionRoundTiming } from './site_assistant_competition_schedule.js';
import { toolCallSchema, type AssistantToolCall, type ToolResult } from './site_assistant_tools.js';

import { readAssistantBatch } from './site_assistant_execution.js';

const LOOKUP_LIMIT = 3;
const CALENDAR_ENTRY_LIMIT = 20;

/** Narrow direct path. Other date/place phrasing still has access to the same read tools. */
export function weekendCompetitionRequest(question: string) {
  const [search, timing, previous, ...extra] = question.normalize('NFKC').trim().split(/[?？。；;\n]+/).map(part => part.trim()).filter(Boolean);
  if (!search || extra.length) return;
  const placeAndDate = /^(?:请问[，, ]*)?([\p{Script=Han}\s]{4,28}?)\s*(?:有(?:哪[些几](?:场|个)?|什么)?|哪[些几](?:场|个)?)\s*(?:WCA\s*)?(?:(?:还)?(?:能|可以|可)\s*报名的\s*(?:WCA\s*)?(?:正式)?比赛|(?:正式)?比赛\s*(?:目前\s*|现在\s*)?(?:还)?(?:能|可以|可)\s*报名)$/iu.exec(search)?.[1].trim();
  if (!placeAndDate) return;
  const dateFirst = /^(本周末|这(?:个)?周末|周末|下(?:个)?周末)\s*(?:在\s*)?([\p{Script=Han}]{2,14})$/u.exec(placeAndDate);
  const cityFirst = /^([\p{Script=Han}]{2,14}?)\s*(本周末|这(?:个)?周末|周末|下(?:个)?周末)$/u.exec(placeAndDate);
  const city = dateFirst?.[2] ?? cityFirst?.[1];
  const phrase = dateFirst?.[1] ?? cityFirst?.[2];
  if (!city || !phrase) return;
  if (!isKnownCompetitionCity(city)) return;
  const roundTiming = timing ? competitionRoundTiming(timing) : undefined;
  if (timing && (!roundTiming?.event || /几组|报名|候补|名额|教程|练习/.test(timing))) return;
  const latest = !!previous && /^(?:我)?(?:上次|最近一次)(?:参加(?:过)?的|参赛的)那场(?:比赛)?(?:呢|怎么样)?$/.test(previous);
  if (previous && !latest) return;
  return { phrase, city, roundTiming, latest };
}

type WeekendRequest = NonNullable<ReturnType<typeof weekendCompetitionRequest>>;
type WeekendCall = Extract<AssistantToolCall, { tool: 'competitions' | 'competition_schedule' | 'person_competitions' }>;
type Run = (call: WeekendCall) => Promise<ToolResult>;
type Candidate = { id: string; name: string };

export async function weekendCompetitionAnswer(
  request: WeekendRequest, when: ReturnType<typeof resolveAssistantTime>, lang: 'zh' | 'en', run: Run, viewerWcaId?: string, signal?: AbortSignal,
): Promise<AssistantAnswer | undefined> {
  const phrase = request.phrase === '周末' ? '本周末' : request.phrase;
  const period = when.periods.find(period => period.unit === 'weekend' && period.phrase === phrase);
  if (!period) return;
  const label = (zh: string, en: string) => ({ zh, en })[lang];
  const catalogCall = { tool: 'competitions', query: '', upcoming: true, city: request.city, country: '', from: period.start, to: period.end, limit: LOOKUP_LIMIT } as const;
  const readLatest = request.latest && viewerWcaId
    ? run({ tool: 'person_competitions', wcaId: viewerWcaId, view: 'latest' }) : undefined;
  const [catalog, latest] = await Promise.allSettled([run(catalogCall), readLatest]);
  const answer: AssistantAnswer = { answer: '', sources: [], artifacts: [], actions: [] };
  const lines = [label(`${request.city} ${period.start} 至 ${period.end}`, `${request.city} ${period.start} to ${period.end}`)];
  const add = (result: ToolResult, includeTables: boolean) => {
    answer.sources.push(...result.sources);
    if (includeTables) answer.artifacts!.push(...result.artifacts);
  };
  const checkSchedule = async (candidate: Candidate, registration: boolean) => {
    const call = toolCallSchema.safeParse({ tool: 'competition_schedule', compId: candidate.id, ...request.roundTiming, schedule: !!request.roundTiming, registration });
    if (!call.success || call.data.tool !== 'competition_schedule') return;
    return run(call.data);
  };
  const addSchedule = (candidate: Candidate, result: ToolResult) => {
    add(result, true);
    for (const {id, title, href} of result.sources) answer.actions!.push({id, title, href});
    lines.push(result.factualSummary?.replace(/^[^\n]+? — /, `${candidate.name} — `) ?? candidate.name);
  };
  if (catalog.status === 'fulfilled') {
    const { competitions, total } = catalog.value.evidence as { competitions: Candidate[]; total: number };
    add(catalog.value, false);
    if (!competitions.length) lines.push(label('已导入的赛事目录中没有找到该城市和日期匹配的比赛。', 'No matching competition appears in the imported catalog for this city and date.'));
    // Bound concurrent official reads, even on a weekend with many candidate events.
    let verifiedOpen = false;
    const results = await readAssistantBatch(competitions, 2, candidate => checkSchedule(candidate, true), signal);
    for (const [index, result] of results.entries()) {
      const candidate = competitions[index];
      if (result.status === 'fulfilled' && result.value) {
        const { registrationState } = result.value.evidence as { registrationState?: string };
        verifiedOpen ||= registrationState === 'open';
        addSchedule(candidate, result.value);
      }
      else lines.push(label(`${candidate.name} 的公开资料暂时无法核实。`, `Could not verify ${candidate.name} right now.`));
    }
    if (competitions.length && !verifiedOpen) lines.push(label('本次核对暂未确认有仍可线上报名的赛事。', 'This check did not confirm any competition still open for online entry.'));
    if (total > competitions.length) lines.push(label(`赛事目录还有 ${total - competitions.length} 场匹配赛事，报名和赛程未逐一核实。`, `${total - competitions.length} other catalog matches were not individually checked.`));
  } else {
    lines.push(label('暂时读不到赛事目录，请稍后再试。', 'The competition catalog could not be retrieved right now.'));
  }
  if (request.latest) {
    if (!viewerWcaId) lines.push(label('绑定 WCA ID 后可以查询你最近一场有正式成绩的比赛。', 'Link a WCA ID to look up your latest competition with official results.'));
    else if (latest.status !== 'fulfilled' || !latest.value) lines.push(label('暂时读不到你的正式参赛记录。', 'Your official competition history could not be retrieved right now.'));
    else {
      const evidence = latest.value.evidence as { latest: Candidate[]; updated?: string; unknownDateCompetitions: number };
      add(latest.value, true);
      const citation = `[[${latest.value.sources[0].id}]]`;
      lines.push(evidence.latest.length
        ? label(`最近有正式成绩的赛事按比赛开始日期判断。 ${citation}`, `The latest competition with official results is determined by its start date. ${citation}`)
        : label(`已导入的记录中没有带有效日期的正式参赛成绩。 ${citation}`, `No dated official competition result appears in the imported records. ${citation}`));
      if (typeof evidence.updated === 'string' && Number.isFinite(Date.parse(evidence.updated))) lines.push(label(`成绩数据最近导入于 ${evidence.updated.slice(0, 10)}。`, `Results were last imported on ${evidence.updated.slice(0, 10)}.`));
      if (evidence.unknownDateCompetitions) lines.push(label('部分历史记录缺少日期，无法确认它们的先后顺序。', 'Some past records lack dates, so their order is unknown.'));
      if (request.roundTiming && evidence.latest.length === 1 && !evidence.unknownDateCompetitions) {
        const candidate = evidence.latest[0];
        const result = await checkSchedule(candidate, false).catch(() => undefined);
        if (result) addSchedule(candidate, result);
        else lines.push(label(`${candidate.name} 的历史赛程暂时无法核实。`, `The past schedule for ${candidate.name} could not be verified.`));
      } else if (request.roundTiming && evidence.latest.length > 1) {
        lines.push(label('有多场比赛同日开始，请选一场查看该项目的赛程。', 'Multiple competitions started on the same date. Choose one to view its event schedule.'));
      }
    }
  }
  answer.answer = lines.join('\n\n');
  return answer;
}

// An unconsumed qualifier (e.g. a specific event, radius or extra question)
// stays with the planner rather than silently widening the search.
function recentHost(search:string, timeZone:string) {
  // The month may precede the country in speech.
  search=search.replace(/^(1[0-2]|[1-9]|十一|十二|十|[一二三四五六七八九])月(.+?)(?=有)/u,'$2$1月');
  const month=/^(.*?)(1[0-2]|[1-9]|十一|十二|十|[一二三四五六七八九])月有(?:什么|哪些|哪几场)(?:比赛|赛事)$/u.exec(search);
  if (month) {
    const region=competitionHostRegion(month[1]);
    if (!region) return;
    const months=['一','二','三','四','五','六','七','八','九','十','十一','十二'];
    const number=Number(month[2]) || months.indexOf(month[2])+1;
    const today=resolveAssistantTime('',new Date(),timeZone).today;
    const year=Number(today.slice(0,4))+(number<Number(today.slice(5,7))?1:0);
    return {region,city:undefined,calendar:{start:year+'-'+String(number).padStart(2,'0')+'-01',end:new Date(Date.UTC(year,number,0)).toISOString().slice(0,10)}};
  }
  const match=/^(.*?)(最近|近期|接下来|(?:这|本|下)(?:个)?(?:周末|周|月))(.*?)的?(?:有(?:什么|哪些|哪几场)|哪几场)(?:即将举办的)?(?:WCA)?(?:魔方)?(?:比赛|赛事)$/iu.exec(search);
  if (!match || (match[1] && match[3])) return;
  const place=(match[1] || match[3]).replace(/^在|地区$/gu,'');
  const region=competitionHostRegion(place);
  if (place && !region && !isKnownCompetitionCity(place)) return;
  const phrase=match[2];
  const calendar=resolveAssistantTime(phrase,new Date(),timeZone).periods[0];
  if (!calendar && !['最近','近期','接下来'].includes(phrase)) return;
  return {region,city:place && !region ? place : undefined,calendar:calendar && {start:calendar.start,end:calendar.end}};
}

function discoverParts(question:string,timeZone:string) {
  const text=question.normalize('NFKC').replace(/\s+/g,'').replace(/^(?:那(?:么)?[,，]?)?(?:请问[,，]?)?/u,'').replace(/[?。!]+$/u,'');
  const listText=text.replace(/^(?:(?:请|帮我)?(?:汇总|整理|按场整理)(?:一下)?)/u,'').replace(/月份/u,'月').replace(/会有(?=哪些|哪几场)/u,'有');
  const calendar=/^(.*?(?:本月|下个?月|[0-9一二三四五六七八九十]{1,2}月))([^,?。]*?)(?:魔方)?(?:比赛|赛事)(.*)$/u.exec(listText);
  if (calendar) {
    const place=calendar[2].replace(/(?:的赛历|的)?(?:有(?:哪些|什么)|哪几场)?$/u,'');
    const facets=competitionEntryFacets(calendar[3].replace(/^(?:有哪些|能逐场列一下吗)/u,''));
    const search=calendar[1]+place+'有哪些比赛';
    if (facets?.listEvents && recentHost(search,timeZone)) return {search,registration:facets.registration};
  }
  const normalized=text.replace(/^(?:请列|请把)(.+?)(?:的)?(赛事|比赛)(?:列全)?(?=[,。?;])/u,(_,host,type)=>host.replace(/的$/u,'')+'有哪些'+type)
    .replace(/(月)都有/u,'$1有').replace(/的?(?:比赛|赛事)清单给我/u,'有哪些比赛').replace(/办哪些(?:比赛|赛事)/u,'有哪些比赛').replace(/(比赛|赛事)有哪些(?=[,、。?;]|$)/u,'有哪些$1');
  const parts=/^(.*?(?:比赛|赛事))[,、。?;]?(.*)$/iu.exec(normalized);
  const facets=parts && competitionEntryFacets(parts[2]);
  if (parts && facets?.listEvents) return {search:parts[1],registration:facets.registration};
}

/** A plain directory request has no event, registration, or ranking qualifiers. */
type DirectoryCall = Extract<AssistantToolCall,{tool:'competitions'}>;
// Resolve the list independently of an optional request to check events.
// A limit applies to the first N competitions, not to N event matches.
const eventNames = new Map(Object.entries(EVENT_DISPLAY_ZH).map(([id,name])=>[name.toLowerCase(),id]));
eventNames.set('五魔方','minx');
eventNames.set('三阶单手','333oh');
function directoryFacets(text:string) {
  const suffix=/[,。]?(?:顺便|再|并)?(?:告诉我)?(?:怎么看|如何查看|怎么查|标出|注明|看看)(?:哪场|哪些比赛|哪些场次|每场)(?:有|设有|是否有)([^,。?]+)$/.exec(text);
  if(!suffix)return;
  const labels=suffix[1].split(/和|与|、|或/);
  if(labels.length>4 || labels.some(label=>!eventNames.has(label.toLowerCase())))return;
  return {list:text.slice(0,suffix.index),requested:[...new Set(labels.map(label=>eventNames.get(label.toLowerCase())!))]};
}

export function withDirectoryEvents(table:AssistantTable,question:string, evidence:unknown):AssistantTable {
  const check=directoryFacets(question.normalize('NFKC').replace(/[\s。?!]+$/g,'').replace(/\s/g,''));
  if (!check) return table;
  const entries=(evidence as {competitions?:Array<{id:string;events?:string[]}>})?.competitions;
  const events=new Map(entries?.map(c=>['/wca/comp/'+c.id,c.events]));
  const {requested}=check;
  return {...table,columns:[...table.columns,...requested.map(id=>EVENT_DISPLAY_ZH[id])],
    columnKinds:table.columnKinds?.concat(requested.map(()=>'text' as const)),
    rows:table.rows.map((row,i)=>{
      const ids=events.get(table.links?.[i]??'');
      return [...row,...requested.map(id=>!Array.isArray(ids)||!ids.length?'未公布':ids.some(e=>toWcaEventId(e)===id)?'有':'无')];
    })};
}

export function upcomingDirectoryRequest(question:string, history:readonly {role:string;content:string}[], today?:string): DirectoryCall | undefined {
  if (hasStandingCompetitionConstraint(history)) return;
  const text=question.normalize('NFKC').trim().replace(/[?.!。]+$/u,'').trim();
  const zh=text.replace(/\s+/g,'').replace(/^(?:请问[,，]?|请)?(?:帮我)?(?:我想看|给我一份|列一下|找找|查查|列出|看看|查一下)?/u,'')
    .replace(/,?(?:能给我列个表|带上比赛链接|可以去看看)(?:吗)?$/u,'').replace(/(?:吗|呢)$/u,'')
    .replace(/^国内/u,'中国').replace(/(?:清单|日历)$/u,'').replace(/(最近|近期|接下来)的/u,'$1');
  const global = /^(?:全球|世界各地)?(?:最近|近期|接下来|即将|这两周)(?:全球|世界各地)?(?:有(?:哪些|什么|哪几场)|有哪些即将举行的|的)?(?:WCA)?(?:魔方)?(?:比赛|赛事)(?:有哪些|有什么)?$/iu.test(zh)
    || /^(?:有哪些|有什么|有哪几场)(?:近期|最近|即将)(?:举行|举办)?的?(?:WCA)?(?:魔方)?(?:比赛|赛事)$/iu.test(zh)
    || /^(?:what (?:are|cubing competitions are) coming up|(?:list (?:the )?|show me (?:the )?|what are the )?upcoming (?:wca |cubing )?competitions)(?: worldwide)?$/i.test(text);
  if (global) {
    // A country or a registration filter from the previous turn can still apply.
    const previous = history.filter(turn=>turn.role==='user').at(-1);
    if (previous && !/全球|世界各地|worldwide/i.test(text) && /比赛|赛事|参赛|报名|competit|register/i.test(previous.content)) return;
    today ??= resolveAssistantTime('',new Date(),'UTC').today;
    const end = new Date(today+'T00:00:00Z');
    end.setUTCDate(end.getUTCDate()+13);
    return {tool:'competitions' as const,query:'',country:'',upcoming:true,from:today,to:end.toISOString().slice(0,10),limit:CALENDAR_ENTRY_LIMIT};
  }
  const previousIndex=history.map(turn=>turn.role).lastIndexOf('user');
  if (previousIndex>=0) {
    // A change of venue only carries over a verified, plain directory request.
    const change=/^(?:那|把地点换成|改看)(.+?)(?:呢,也列给我|呢|的)?$/u.exec(zh)
      ?? /^(.+?)也来一份$/u.exec(zh) ?? /^what about (.+)$/i.exec(text);
    const host=change && competitionHostRegion(change[1]);
    const prior=host && upcomingDirectoryRequest(history[previousIndex].content,history.slice(0,previousIndex),today);
    if (prior && host.kind==='country') return {...prior,continent:undefined,country:host.id};
  }
  const list=(directoryFacets(zh)?.list??zh).replace(/^(?:那)?先不管([^,]+?)了?,(?:就)?把(?:刚才查到的)?/,(prefix,items:string)=>
    items.split(/和|与|、/).every(label=>eventNames.has(label.toLowerCase()))?'':prefix);
  const limited=/^(?:接下来|近期|最近)?(.+?)(?:接下来|近期|最近)?(?:有哪些|有什么)?(?:WCA)?(?:比赛|赛事)?,?(?:按时间(?:顺序)?)?(?:列出?|的)?前([1-9]|1\d|20|[一二三四五六七八九十])场(?:WCA)?(?:比赛|赛事)?(?:列出来)?$/i.exec(list);
  if(limited && /比赛|赛事/i.test(list)){
    const host=competitionHostRegion(limited[1]);
    if(host?.kind==='country')return {tool:'competitions',query:'',country:host.id,upcoming:true,limit:Number(limited[2])||'零一二三四五六七八九十'.indexOf(limited[2])};
  }
  const directoryText=zh.replace(/[。？，,]?(?:列出日期、城市和入口|按时间排列)$/u,'').replace(/[?？。]$/u,'');
  const published=/^(?:接下来)(.+?)境内有哪些已公布的(?:WCA)?比赛$/iu.exec(directoryText)
    ?? /^(?:能帮我看看)?(.+?)之后要办的几场魔方赛(?:吗)?$/u.exec(directoryText)
    ?? /^which upcoming (?:WCA )?competitions in (.+?) are next on the calendar$/i.exec(text);
  const match=published ?? /^(?:接下来|即将|近期|最近)在(.+?)(?:举行|举办)的(?:WCA)?(?:魔方)?(?:比赛|赛事)(?:有哪些)?$/iu.exec(zh)
    ?? /^(.+?)(?:接下来|近期|最近|即将)(?:有|会有|举办|举行)(?:哪些|什么|哪几场)(?:WCA)?(?:魔方)?(?:比赛|赛事)$/iu.exec(zh)
    ?? /^(?:接下来|近期|最近)在?(.+?)有(?:哪些|什么|哪几场)(?:WCA)?(?:魔方)?(?:比赛|赛事)$/iu.exec(zh)
    ?? /^(.+?)(?:接下来|近期|最近)的?(?:WCA)?(?:魔方)?(?:比赛|赛事)$/iu.exec(zh)
    ?? (!history.length ? /^(.+?)有(?:哪些|什么)(?:WCA)?(?:魔方)?(?:比赛|赛事)$/iu.exec(zh) : null)
    ?? /^(?:(?:please )?(?:find|list|show(?: me)?) |what are (?:the )?)?(?:the )?upcoming (?:wca )?competitions in (.+)$/i.exec(text);
  const region=match && competitionHostRegion(match[1].replace(/^the /i,''));
  if (!region) return;
  const continent=region.kind==='continent' ? CONTINENT_CODES.find(code=>CONTINENT_NAMES[code].en===region.en) : undefined;
  return {tool:'competitions' as const, query:'',country:region.kind==='country' ? region.id : '',continent,upcoming:true,limit:CALENDAR_ENTRY_LIMIT};
}

export function upcomingEntryRequest(question:string, history:readonly {role:string;content:string}[], timeZone='UTC') {
  const parts=discoverParts(question,timeZone);
  if (!parts || hasStandingCompetitionConstraint(history)) return;
  const explicit=recentHost(parts.search,timeZone);
  if (!explicit) return;
  const previous=[...history].reverse().find(turn=>turn.role==='user');
  let host=explicit;
  let period:ReturnType<typeof publicCountRequest>;
  if (previous && !explicit.region && !explicit.city) {
    const previousText=previous.content.normalize('NFKC').trim().replace(/[?。!]+$/u,'');
    const count=publicCountRequest(resolveAssistantTime(previousText,new Date(),timeZone).normalizedQuestion,history);
    if (count?.metric==='competitions') {
      host={...explicit,region:count.region};
      period=count;
    } else {
      const previousHost=recentHost(discoverParts(previousText,timeZone)?.search ?? previousText,timeZone);
      if (previousHost) host={...explicit,region:previousHost.region,city:previousHost.city};
    }
  }
  const continent=host.region?.kind==='continent' ? CONTINENT_CODES.find(code=>CONTINENT_NAMES[code].en===host.region?.en) : undefined;
  return { ...host,registration:parts.registration,continent,country:host.region?.kind==='country' ? host.region.id : '',period };
}

export async function upcomingEntryAnswer(request:NonNullable<ReturnType<typeof upcomingEntryRequest>>, today:string, lang:'zh'|'en', run:Run, signal:AbortSignal):Promise<AssistantAnswer> {
  const label=(zh:string,en:string)=>lang==='zh' ? zh : en;
  const place=request.city || request.region?.[lang] || label('全球','worldwide');
  const end=new Date(today+'T00:00:00Z');
  end.setUTCDate(end.getUTCDate()+29);
  if (request.period && request.period.from<=today && today<request.period.before && request.period.before<=end.toISOString().slice(0,10)) {
    end.setTime(Date.parse(request.period.before+'T00:00:00Z')-86_400_000);
  }
  const from=request.calendar && request.calendar.start>today ? request.calendar.start : today;
  const to=request.calendar?.end ?? end.toISOString().slice(0,10);
  const scope=label(`${place}，${from} 至 ${to}`,`${place}, ${from} to ${to}`);
  let catalog:ToolResult;
  try {
    catalog=await run({tool:'competitions',query:'',country:request.country,continent:request.continent,city:request.city,
      upcoming:true,preferRegistrationWindow:request.registration,from,to,limit:request.calendar && (request.city || request.region) ? CALENDAR_ENTRY_LIMIT : LOOKUP_LIMIT});
  } catch {
    signal.throwIfAborted();
    return {answer:label(`${scope}。赛事目录暂时无法读取，请稍后再试。`,`${scope}. The competition catalog is temporarily unavailable. Please retry.`),sources:[]};
  }
  const {competitions,total}=catalog.evidence as {total:number;competitions:(Candidate & {events?:string[];city:string;country:string;start_date:string;end_date:string})[]};
  if (!competitions.length) return {answer:label(`${scope}，已公布的赛事目录中没有匹配的比赛。`,`${scope}: no matching competition in the published catalog.`),sources:[]};
  const lines=[request.registration ? label(`${scope}。优先列出目录中仍在报名时段的近期赛事，共列 ${competitions.length} 场。`,
    `${scope}. Showing ${competitions.length} upcoming competitions, prioritizing active registration windows in the catalog.`)
    : label(`${scope}。按开赛日期列出 ${competitions.length} 场比赛。`,`${scope}. Showing ${competitions.length} competitions in start-date order.`)];
  if (total>competitions.length) lines.push(label(
    `目录共有 ${total} 场符合条件，以下为前 ${competitions.length} 场。可缩小日期或地点查看其余比赛。`,
    `The catalog contains ${total} matches. These are the first ${competitions.length}; narrow the date or location to see more.`));
  const sources=[...catalog.sources];
  const details=await readAssistantBatch(competitions,4,async comp=>{
    const call=toolCallSchema.parse({tool:'competition_schedule',compId:comp.id,schedule:false,registration:request.registration,listEvents:!request.registration});
    if (call.tool==='competition_schedule') return run(call);
  },signal);
  for (const [index,comp] of competitions.entries()) {
    const checked=details[index];
    const detail=checked.status==='fulfilled' ? checked.value : undefined;
    const verified=detail?.evidence as {name?:string;city?:string;eventIds?:string[];registrationSummary?:string}|undefined;
    const eventIds=verified?.eventIds ?? comp.events ?? [];
    const names=lang==='zh' ? EVENT_DISPLAY_ZH : EVENT_DISPLAY_EN;
    const events=[...new Set(eventIds.map(id=>names[toWcaEventId(id)] ?? id))].join(label('、',', '));
    // Compound international localities disambiguate namesakes such as Ota, Tokyo.
    // Keep the published municipality and subdivision together in the answer.
    const host=verified?.city || comp.city;
    const city=lang==='zh' && ['CN','HK','MO','TW'].includes(comp.country) ? localizeCity(host,true,comp.country) : host;
    const location=[city,countryName(comp.country,lang==='zh')].join(label('，',', '));
    const date=comp.start_date===comp.end_date ? comp.start_date : comp.start_date+' – '+comp.end_date;
    const citation=verified?.eventIds ? detail?.sources.find(s=>s.id===(request.registration?'registration:':'events:')+comp.id && s.read)?.id : undefined;
    const status=request.registration ? verified?.registrationSummary || label('暂时无法核实报名状态。','Registration status could not be verified.') : '';
    lines.push(`${index+1}. ${verified?.name && verified.name!==comp.id ? verified.name : comp.name}（${location} ${date}） [[comp:${comp.id}]] ${label('设项','Events')}${label('：',': ')}${events || label('尚未公布','not published')}${citation ? ' [['+citation+']]' : ''}${label('。 ','. ')}${status}`);
    sources.push(...(detail?.sources ?? []));
  }
  if (request.registration) lines.push(label('各场列出的是已公布的项目。单项资格、限报和剩余名额请以该场报名页为准。',
    'These are the published events. Check each registration page for event-specific eligibility, entry limits and remaining places.'));
  return {answer:lines.join('\n\n'),sources,actions:sources.filter(s=>s.id.includes('registration:')).map(({id,title,href})=>({id,title,href}))};
}

const listPointer=scopeWords(`
  排在 刚 排 末尾 开头 排头 最前面 中间 原 原来 刚才 刚刚 那份 名单 原表 从 挑 里面 还有 改看 想回到 再去 去 回头看 从头数 到 起初 顺序 照 刚才的顺序 这张 列表 清单 单子 目录
  换为 换 再看 先看 回 又想看 折回到 切回 另查 先选 再选 选 如果 按 你 列 的 那场
  也就是 中 里 那个 那一场 比赛 赛事 这次 也 呢 先 看
`);
function calendarSelection(text:string) {
  const match=/(?:第([一二三四五六七八九十]|[1-9]\d?)(?:场|位|项|的那场)|((?:开头|最开始|排头|最前面|末尾|最后)(?:的)?(?:那一?场|那个)|末场|头一场))/u.exec(text);
  if (!match || !listPointer(text.slice(0,match.index))) return;
  const ordinal=match[1] ? Number(match[1]) || '一二三四五六七八九十'.indexOf(match[1])+1 : /末|最后/u.test(match[2])?-1:1;
  const tail=text.slice(match.index+match[0].length).replace(/^(?:的那场|比赛|赛事|了)?[,。?]?/u,'');
  const facets=competitionEntryFacets(tail);
  // Existence checks still verify the selected row, including an out-of-bounds index.
  const existence=/^(?:有这么一场吗|可以选吗)[?。!]*$/u.test(tail);
  if (!facets && !existence && !/^(?:呢)?[?。!]*$/u.test(tail)) return;
  return {positions:[ordinal],reference:undefined,facets:facets ?? (existence?{registration:false,listEvents:false,listLocation:true}:undefined)};
}
function listedSelection(question:string) {
  const text=question.normalize('NFKC').replace(/\s+/gu,'')
    .replace(/^(?:另一场,也就是|(?:从)?那张清单选|回去选|重新看名单|先告诉我|我问回|再问|切回|改选|查一下|回原来|原来的)(?=第|首场|末场|开头|最后一场|清单)/u,'')
    .replace(/^(?:回到)?原名单的/u,'').replace(/^开头(?=[,。?])/u,'第一场')
    .replace(/排末位的那场/u,'最后一场').replace(/要是没有就直说[?。!]*$/u,'')
    .replace(/^(?:最开始那张清单,|从(?:原来的)?(?:清单|列表)(?:挑)?|转到(?:清单)?|换原列表|原清单|回到(?:刚才的)?|折回|再查回|再看|换回|沿用|那么)/u,'')
    .replace(/^(?:先查|去查|我改选|改查|再切回|再回头看|回看|回)(?=原|刚才|列表|清单|第)/u,'')
    .replace(/^(?:原来的|原来|原先的|原|刚才那张|那份)?(?:名单|清单|列表)(?:里的?|中)?(?:如果挑)?/u,'')
    .replace(/^(?:的|原先的)(?=第|倒数第|末场)/u,'').replace(/^最后那一场/u,'最后一场')
    .replace(/^(?:最前面的|开头那)一场/u,'第一场').replace(/^(?:排在)?末尾的?那场/u,'最后一场')
    .replace(/^还是该场/u,'同场')
    .replace(/^开头那场看起/u,'第一场')
    .replace(/^(?:照刚才顺序,|按原来的列表看|从你的清单里选|清单上?|回头看|如果选|改回|还是(?=第)|还是(?=首场|头一场)|排(?=第))/u,'')
    .replace(/^(?:同一个列表,|这份列表|列表里(?:的)?|列表中|列表(?=头)|那就回到|还能看|改看|接着看|我只想知道|换成|还是看|(?:上面|前面|刚才)(?:列出)?的?(?=第)|刚才[一二三四五六七八九十0-9]+场里有没有|那(?=第))/u,'')
    .replace(/^(?:刚才这场|刚选的这场|就这一场|这一场|同一场|还是这场|这场)/u,'同场')
    .replace(/^(?:最末那场|末场)/u,'最后一场').replace(/^首场/u,'第一场').replace(/^(?:排)?第([一二三四五六七八九十])的/u,'第$1场').replace(/^头一场/u,'第一场').replace(/^前两场/u,'第一场和第二场');
  const match=/^(?:(倒数)?第([一二三四五六七八九十]|[1-9]\d?)场(?:[和与、]第([一二三四五六七八九十]|[1-9]\d?)场)?|(最后[一那]场|同场|[这那]几场))(?:比赛)?[,、]?(.*)$/u.exec(text);
  if (!match) return;
  const facets=competitionEntryFacets(match[5]);
  if (!facets && !/^(?:呢|吗)?[?。!]*$/u.test(match[5])) return;
  const position=(n:string)=>Number(n) || '一二三四五六七八九十'.indexOf(n)+1;
  return {positions:[match[2],match[3]].filter(Boolean).map(n=>match[1]?-position(n):position(n)),reference:match[4],facets};
}

/** Resolve list positions from the immediately displayed answer. A fresh catalog
 * search can reorder the entries as registrations change between turns. */
export function listedEntryRequest(question:string, history:readonly {role:string;content:string}[], saved?:Extract<QueryScope,{kind:'calendar'}>) {
  if (hasStandingCompetitionConstraint(history)) return;
  let index=history.length-1;
  let previous=history[index];
  if (previous?.role!=='assistant') return;
  const selection=listedSelection(question) ?? calendarSelection(question.normalize('NFKC'));
  if (!selection) return;
  let {facets,positions}=selection;
  let reference:string|undefined=selection.reference;
  if (saved) {
    const fields=facets ?? saved.facets;
    if (!fields) return;
    if (reference==='同场') {
      if (saved.ordinal===undefined) return;
      positions=[saved.ordinal]; reference=undefined;
    }
    return resolveListedPositions(saved.ids,positions,reference,fields);
  }
  // A single-row answer or an out-of-range clarification still refers to the
  // same numbered list. Only traverse consecutive, recognizable selection turns.
  const prose=(message:{content:string})=>message.content.replace(/^\[Previous displayed answer and results, for conversation context only; reverify facts with tools\.\]\s*/u,'').split('\n\nReferenced destinations:')[0];
  while (/^(?:上条回答的第|上条回答只列了|上条回答中选定的场次|Selected competitions from the previous answer|Competition \d+ from the previous answer|The previous answer listed only )/u.test(prose(previous))) {
    const priorQuestion=history[index-1];
    const priorList=history[index-2];
    if (priorQuestion?.role!=='user' || priorList?.role!=='assistant') return;
    const prior=listedSelection(priorQuestion.content) ?? calendarSelection(priorQuestion.content.normalize('NFKC'));
    if (!prior) return;
    facets ??= prior.facets;
    if (reference==='同场') {
      if (prior.positions.length>1 || prior.reference?.endsWith('几场')) return;
      positions=prior.positions;
      reference=prior.reference;
    }
    previous=priorList;
    index-=2;
  }
  if (!facets) return;
  const body=prose(previous);
  const displayed=/(?:共列|列出|上次列出的)\s*(\d+)\s*场|(?:Showing|Previously listed) (\d+) (?:upcoming )?competitions?/i.exec(body);
  if (!displayed) return;
  const rows=[...body.matchAll(/^(\d+)\. ([^\n]+)/gm)];
  if (!rows.length || rows.length>CALENDAR_ENTRY_LIMIT || rows.length!==Number(displayed[1] ?? displayed[2])) return;
  const ids:string[]=[];
  for (const [index,row] of rows.entries()) {
    const refs=new Set([...row[2].matchAll(/\[\[(?:comp|events|registration):([A-Za-z0-9_-]{1,100})\]\]/g)].map(ref=>ref[1]));
    for (const link of row[2].matchAll(/\]\((https?:\/\/[^()\s]+)\)/g)) {
      const url=URL.parse(link[1]);
      if (!url) continue;
      const item=/^\/(?:zh\/|en\/)?wca\/comp\/([A-Za-z0-9_-]{1,100})$/.exec(url.pathname);
      const official=url.origin==='https://www.worldcubeassociation.org' && /^\/competitions\/([A-Za-z0-9_-]{1,100})(?:\/register)?$/.exec(url.pathname);
      if (official) refs.add(official[1]);
      else if (item && previous.content.includes(' (/wca/comp/'+item[1]+')')) refs.add(item[1]);
    }
    if (Number(row[1])!==index+1 || refs.size!==1) return;
    const [id]=refs;
    if (ids.includes(id)) return;
    ids.push(id);
  }
  return resolveListedPositions(ids,positions,reference,facets);
}

function resolveListedPositions(ids:string[], positions:number[], reference:string|undefined, facets:NonNullable<ReturnType<typeof competitionEntryFacets>>) {
  // Negative positions count from the end of the displayed list.
  positions=positions.map(n=>n<0 ? Math.max(0,ids.length+1+n) : n);
  if (reference==='同场') return;
  const ordinal=reference?.startsWith('最后') ? ids.length : positions[0];
  if (positions.length>1) {
    positions=[...new Set(positions)];
    return {catalog:ids,ids:positions.every(n=>n>=1 && n<=ids.length) ? positions.map(n=>ids[n-1]) : [],positions,total:ids.length,facets};
  }
  return {catalog:ids,ids:ordinal===undefined ? ids : ids.slice(ordinal-1,ordinal),ordinal,total:ids.length,facets};
}

export async function listedEntryAnswer(request:NonNullable<ReturnType<typeof listedEntryRequest>>, lang:'zh'|'en', run:Run, signal:AbortSignal):Promise<AssistantAnswer> {
  const label=(zh:string,en:string)=>lang==='zh' ? zh : en;
  if (!request.ids.length) return {answer:label(`上条回答只列了 ${request.total} 场比赛。请选第 1 至 ${request.total} 场，或告诉我比赛名称。`,
    `The previous answer listed only ${request.total} competitions. Choose a number from 1 to ${request.total}, or give the competition name.`),sources:[]};
  const results=await readAssistantBatch(request.ids,4,compId=>run({tool:'competition_schedule',compId,schedule:false,...request.facets}),signal);
  const sources:AssistantAnswer['sources']=[];
  const lines=results.map((result,index)=>{
    if (result.status==='fulfilled') {
      sources.push(...result.value.sources);
      return (request.ordinal ? '' : (index+1)+'. ')+result.value.factualSummary;
    }
    return (index+1)+'. '+request.ids[index]+' '+label('暂时无法读取官方赛事资料。','Official competition details could not be retrieved.');
  });
  const heading=request.positions ? label('上条回答中选定的场次','Selected competitions from the previous answer') : request.ordinal ? label(`上条回答的第 ${request.ordinal} 场`,`Competition ${request.ordinal} from the previous answer`)
    : label(`上次列出的 ${request.total} 场比赛`,`Previously listed ${request.total} competitions`);
  return {answer:[heading,...lines].join('\n\n'),sources,actions:sources.filter(s=>s.id.includes('registration:')).map(({id,title,href})=>({id,title,href}))};
}

/** Old exported conversations may retain visible titles and dates but lose destination links. */
export async function recoverListedEntryIds(question:string, history:readonly {role:string;content:string}[],
  read:(url:string)=>Promise<any>):Promise<string[]> {
  if(!/^(?:这些|这几场|这两场)比赛(?:分别|各自)?有哪些项目可以报名[？?。]?$/.test(question.trim()))return [];
  const previous=history.at(-1);
  if(previous?.role!=='assistant')return [];
  const lines=previous.content.split('\n');
  const header=lines.findIndex(s=>/^比赛\s*\|\s*城市\s*\|\s*日期/.test(s.trim()));
  if(header<0)return [];
  const narrative=lines.slice(0,header).join(' ');
  const entries=lines.slice(header+1).map(line=>line.split('|').map(cell=>cell.trim())).filter(cells=>cells.length>=3 && cells[0] && /^\d{4}-\d{2}-\d{2}/.test(cells[2]));
  const named=entries.filter(([name])=>narrative.includes(name));
  const requested=named.length ? named : entries;
  if(!requested.length || requested.length>12)return [];
  const [catalog,names]=await Promise.all([read('https://static.cuberoot.me/stats/all_upcoming_comps.json'),read('https://static.cuberoot.me/stats/comp_names_zh.json')]);
  if(!Array.isArray(catalog))return [];
  const normalize=(s:string)=>s.replace(/\d{4}|WCA|魔方|\s/gi,'');
  const ids:string[]=[];
  for(const [title,,date] of requested){
    const matches=catalog.filter(entry=>entry.start_date===date.slice(0,10) && [entry.name,names?.[entry.name]].some(name=>typeof name==='string' && normalize(name)===normalize(title)));
    if(matches.length!==1 || typeof matches[0].id!=='string')return [];
    ids.push(matches[0].id);
  }
  return ids;
}
