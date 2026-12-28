import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { CONTINENT_CODES, CONTINENT_NAMES } from '@cuberoot/shared/continent';
import { canonicalCountryNamesByIso2 } from '@cuberoot/shared/country-flag';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { countryName } from '@cuberoot/shared/country-name';

type HostRegion = {kind:'country'|'continent'|'world'; id:string; en:string; zh:string};
export const continentIds = CONTINENT_CODES.map(code=>'_'+CONTINENT_NAMES[code].en);
const regions = new Map<string, HostRegion>();
const world:HostRegion={kind:'world',id:'world',en:'the world',zh:'全球'};
for (const name of ['全球','世界','全世界','the world','worldwide']) regions.set(name,world);
for (const code of CONTINENT_CODES) {
  const names = CONTINENT_NAMES[code];
  const region:HostRegion = {kind:'continent', id:'_'+names.en, ...names};
  for (const alias of [names.zh, names.en.toLowerCase(), names.zh.replace(/美洲$/, '美')]) regions.set(alias, region);
}
for (const [code, canonical] of Object.entries(canonicalCountryNamesByIso2())) {
  if (!/^[a-z]{2}$/i.test(code)) continue;
  const en = countryName(code, false), zh = countryName(code, true);
  const region:HostRegion = {kind:'country', id:code.toUpperCase(), en, zh};
  for (const alias of [canonical, en, zh]) regions.set(alias.toLowerCase(), region);
}

export function competitionHostRegion(name:string) {
  return regions.get(name.trim().toLowerCase());
}

// The shared time resolver expands relative ranges in the visitor's timezone.
// Accept its compact ISO ranges as well as explicitly written years and months.
function countPeriod(text:string) {
  const match = /((?:19|20)\d{2})-(\d{2})-(\d{2})(?:\s*(?:~|至|到|to)\s*((?:\d{4}-\d{2}-|\d{2}-)?\d{2}))?|((?:19|20)\d{2})(?:\s*年(?:\s*(\d{1,2})\s*月)?|-(\d{2}))?/i.exec(text);
  if (!match) return;
  const [token,year,month,day,until,calendarYear,zhMonth,isoMonth] = match;
  if (year) {
    const from = [year,month,day].join('-');
    const end = until ? from.slice(0,10-until.length)+until : from;
    if (!isValidIsoDate(from) || !isValidIsoDate(end) || end<from) return;
    const exclusive = new Date(end+'T00:00:00Z');
    exclusive.setUTCDate(exclusive.getUTCDate()+1);
    const label = end===from ? from : from+' – '+end;
    return {token,from,before:exclusive.toISOString().slice(0,10),zh:label,en:label};
  }
  const m = zhMonth || isoMonth;
  if (!m) return {token,from:calendarYear+'-01-01',before:(Number(calendarYear)+1)+'-01-01',zh:calendarYear+' 年',en:calendarYear};
  const date = calendarYear+'-'+m.padStart(2,'0');
  if (!isValidIsoDate(date+'-01')) return;
  const before = new Date(Date.UTC(Number(calendarYear),Number(m),1)).toISOString().slice(0,10);
  return {token,from:date+'-01',before,zh:calendarYear+' 年 '+Number(m)+' 月',en:date};
}

// Only promote a standalone calendar interval to a required WHERE constraint.
// Comparisons, named editions, as-of dates and rolling windows need review.
export function requestedAnalysisPeriod(question:string, normalized:string) {
  const period=countPeriod(normalized);
  if (!period) return;
  const remainder=normalized.replace(period.token,' ');
  if (/(?:19|20)\d{2}|[上下]半年|锦标赛|公开赛|邀请赛|资格赛|季度|赛季|年初|年底|年末|\d+\s*[月日号]|至|到\s*\d|以来|以前|以后|之前|之后|截至|截止|早于|晚于|最近|近\s*\d|过去|从.+(?:开始|起)|\b(?:from|between|since|until|before|after|through|as of|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|championships?|quarter|season|past|rolling)\b/i.test(remainder)) return;
  if (/^\d{4}\s*年/.test(period.token) || normalized!==question || /\b(?:in|during|for)\s+$/i.test(normalized.slice(0,normalized.indexOf(period.token)))) return period;
}

// Parse each axis separately. Only a complete, single-measure question can
// bypass planning. Extra wording (an event, an exclusion, another request)
// must not disappear when extracting the region or the period.
const publicMeasures = [
  {metric:'competitions', zh:/^(?:有|举办了?|办了|举行了?)?(?:多少|几)场\s*(?:WCA\s*)?(?:魔方)?(?:比赛|赛事)$/i, en:'(?:wca )?competitions'},
  {metric:'persons', zh:/^(?:有)?(?:多少|几)(?:名|位|个)?(?:不同)?选手(?:参加(?:过|了)?(?:WCA\s*)?比赛|参赛)$/, en:'(?:distinct |different )?competitors (?:competed|participated)'},
  {metric:'cities', zh:/^(?:有)?(?:多少|几)(?:个|座)?(?:不同)?城市(?:举办|举行)(?:了|过)?(?:WCA\s*)?(?:比赛|赛事)$/i, en:'(?:distinct |different )?cities hosted (?:wca )?competitions'},
  {metric:'countries', zh:/^(?:有)?(?:多少|几)个(?:不同)?国家(?:或地区)?(?:举办|举行)(?:了|过)?(?:WCA\s*)?(?:比赛|赛事)$/i, en:'(?:different )?countries(?: or regions)? hosted (?:wca )?competitions'},
] as const;

export function hasStandingCompetitionConstraint(history:readonly {role:string;content:string}[]) {
  return history.some(message=>message.role==='user' && /(?:接下来|之后|后续|以后|本次对话|这次对话).{0,30}(?:只|仅|一律|始终|都|统一)|(?:from now on|for the rest of (?:this|our) (?:chat|conversation)|always (?:use|count|exclude|include))/i.test(message.content));
}

type History = readonly {role:string;content:string}[];
function explicitCount(normalizedQuestion:string,history:History) {
  // Presentation requests for the count's own basis and source add no filters.
  // Keep any other clause so a subtotal cannot answer a different question.
  const text=normalizedQuestion.trim().replace(/[?？。.!！]+$/, '').trim()
    // Strip only the request verb. Personal and event-specific constraints
    // must remain part of the anchored scope match.
    .replace(/^(?:请问[，,]?\s*)?(?:请|麻烦)?(?:帮我|给我|为我|我想)?(?:查一下|查查|查询|查一查|统计一下|统计|看看|看一下|查)[，,]?\s*/u,'')
    .replace(/^请问[，,]\s*/u,'')
    .replace(/[？?。，,；;]\s*(?:请)?(?:说明|注明|给出|列出|提供)\s*(?:统计口径(?:[及和与]|并(?:注明|给出|列出|提供))?)?(?:数据)?来源$/u, '')
    .replace(/[？?。，,；;]\s*(?:请)?(?:说明|注明|给出)统计口径$/u, '')
    .trim();
  const period=countPeriod(text);
  if (!period || text.includes('@')) return;
  const q=text.replace(period.token,'@').replace(/(?:的)?(?:WCA\s*)?(?:魔方)?(?:比赛|赛事)(?:一共|总共|共)?有(多少|几)场$/i,'有$1场比赛');
  // An unqualified count starts worldwide. After a prior results query the
  // omitted subject or host may come from the conversation.
  if (!history.some(m=>m.role==='user' && /比赛|赛事|参赛|competitions?/i.test(m.content)) &&
      /^(?:请问)?@(?:一共|共|总共)?有(?:多少|几)场(?:WCA\s*)?(?:比赛|赛事)$/i.test(q))
    return {region:world,metric:'competitions' as const,...period};
  const zh=/^(?:请问|请统计|请查询)?\s*(?:@\s*(?:在)?(.{1,32}?)|(.{1,32}?)\s*@)(?:地区)?(?:一共|总共|共)?((?:有|举办|办了|举行|多少|几).+)$/i.exec(q);
  if (zh) {
    const region=regions.get((zh[1] ?? zh[2]).trim().toLowerCase());
    const measure=publicMeasures.find(item=>item.zh.test(zh[3]));
    if (region && measure) return {region,metric:measure.metric,...period};
  }
  for (const measure of publicMeasures) {
    const location=measure.metric==='competitions'?'(?:were (?:held )?in|are (?:there )?in|in)':'in';
    const match=new RegExp('^how many '+measure.en+' '+location+' (.{1,50}?) (?:in |on |from )?@$','i').exec(q);
    const region=match && regions.get(match[1].trim().toLowerCase());
    if (region) return {region,metric:measure.metric,...period};
  }
}

export type PublicCountRequest=NonNullable<ReturnType<typeof explicitCount>> & {changed?:'region'|'period'};

type CountEdit = {region:HostRegion} | {period:NonNullable<ReturnType<typeof countPeriod>>};

function countEdit(question:string):CountEdit|undefined {
  // Match the entire edit. A second filter, a named event or a new measure
  // must go through planning instead of silently losing a constraint.
  const text=question.trim().replace(/[?？。.!！]+$/, '').trim()
    .replace(/[，,]\s*(?:其余|其他)(?:条件)?不变$/, '');
  const match=/^(?:(同年|同一年|同一地区|同一举办地)[，,]?\s*)?(?:那(?:么)?\s*)?(?:(年份|时间|地区|举办地)?(?:改成|改为|换成|换到|换为)\s*|(?:what|how) about\s+)?(.{1,40}?)(?:有多少场(?:\s*(?:WCA\s*)?(?:比赛|赛事))?)?(?:呢)?$/i.exec(text);
  if (!match) return;
  const [,same,field,raw]=match;
  const value=raw.trim();
  if (value===text && !/[?？]$/.test(question.trim())) return;
  const region=competitionHostRegion(value);
  if (region && !/^(年份|时间)$/.test(field) && !/^(同一地区|同一举办地)$/.test(same)) return {region};
  const period=countPeriod(value);
  if (period?.token===value && !/^(地区|举办地)$/.test(field) && !/^(同年|同一年)$/.test(same)) return {period};
}

function applyEdit(scope:PublicCountRequest, edit:CountEdit):PublicCountRequest {
  return 'region' in edit ? {...scope,region:edit.region,changed:'region'} : {...scope,...edit.period,changed:'period'};
}

// Verify both boundaries of server-owned counts. A new lookup inherits
// only the last filters, while a subtraction needs the preceding result too.
function verifiedCount(answer?:AssistantAnswer|null) {
  if (!answer || answer.clarificationOptions?.length || answer.sources.length!==1) return;
  const source=answer.sources[0];
  const count=source.read && source.statistics?.competitionCount;
  if (!count || !Number.isSafeInteger(count.total) || count.total<0) return;
  const region=competitionHostRegion(count.region);
  const period=countPeriod(count.period.replace(/\s*–\s*/, '至'));
  if (region && period && period.from===count.from && period.before===count.before) {
    return {scope:{region,metric:'competitions' as const,...period},total:count.total,source,changed:count.changed};
  }
}

export function previousCatalogScope(answer:AssistantAnswer|null, earlier?:AssistantAnswer|null) {
  const latest=verifiedCount(answer);
  if (!latest) return;
  const baseline=latest.changed && verifiedCount(earlier);
  return {...latest,baseline};
}

// The comparison shown in chat can also be requested as a subtraction.
// Use only the adjacent pair, never numbers parsed from the conversation.
export function catalogDifference(question:string,lang:'zh'|'en',latest:NonNullable<ReturnType<typeof previousCatalogScope>>) {
  const {baseline,source,scope,changed}=latest;
  if (!baseline || baseline.source.href!==source.href || baseline.source.statistics?.dataDate!==source.statistics?.dataDate) return;
  const prior=baseline.scope;
  const sameTime=scope.from===prior.from && scope.before===prior.before;
  const sameRegion=scope.region.id===prior.region.id;
  if (changed==='region' ? !sameTime || sameRegion : !sameRegion || sameTime) return;
  const q=question.trim().replace(/\s+/g,'').replace(/^(?:只|仅)?根据(?:上面|刚才|前两次)(?:查到)?的?(?:数据|结果)[，,]?/,'')
    .replace(/[?？。，,]?(?:请)?(?:写出|给出|列出)(?:减法|计算)?算式[。.]?$/,'').replace(/[？?。.]$/,'');
  const named=/^((?:19|20)\d{2}年)?(.{1,20}?)比(.{1,20}?)(?:多|少)多少场$/.exec(q);
  if (q.startsWith('这两个地区') && !sameTime) return;
  if (q.startsWith('这两年') && (!sameRegion || ![scope,prior].every(item=>/^\d{4} 年$/.test(item.zh)))) return;
  if (named) {
    if (!sameTime || (named[1] && named[1]!==scope.zh.replace(/\s/g,''))) return;
    const a=competitionHostRegion(named[2]),b=competitionHostRegion(named[3]);
    if (!a || !b || a.id===b.id || ![a.id,b.id].every(id=>id===scope.region.id || id===prior.region.id)) return;
  } else if (!/^(?:那|这两次|这两个地区|这两年|两者)?相?差(?:了)?多少场$/.test(q) &&
      !/^(?:what(?:'s| is) the difference(?: in (?:competition )?counts)?|how many competitions apart are they)\??$/i.test(question.trim())) return;
  const [more,less]=latest.total>=baseline.total ? [latest,baseline] : [baseline,latest];
  const label=(item:typeof baseline)=>sameTime ? item.scope.region[lang] : item.scope[lang];
  const diff=more.total-less.total;
  const calculation=more.total+' − '+less.total+' = '+diff;
  const common=sameTime ? scope[lang] : scope.region[lang];
  if (lang==='zh') return common+'，'+label(more)+(diff ? '比'+label(less)+'多 '+diff+' 场' : '和'+label(less)+'场数相同')+'。'+calculation+'。';
  return 'For '+common+', '+label(more)+(diff ? ' had '+diff+' more competitions than ' : ' had the same count as ')+label(less)+'. '+calculation+'.';
}

// Only transform a verified published count. Keep catalog URLs, raw answer
// text and older conversation instructions out of the writing material.
export function catalogRewrite(question:string,lang:'zh'|'en',prior:NonNullable<ReturnType<typeof previousCatalogScope>>) {
  const q=question.trim();
  if (!/^(?:(?:请)?(?:把|将)?(?:上一[条轮个次]|刚才|上面)的?(?:回答|答复|答案|结果|结论|统计)(?:改写|改成|写成|整理|概括|缩写|翻译|译成|翻成)|(?:please )?(?:rewrite|summarize|translate) (?:the |your )?(?:last|previous) (?:answer|result|reply)\b)/i.test(q)
    || q.length>120 || /\d|[\n{}<>]|再查|重查|核实|查证|来源|对比|比较|增加|另外|为什么|怎么|表格|JSON|latest|compare|verify|sources?/i.test(q)) return;
  const target=/英[语文]|\bEnglish\b/i.test(q) ? 'en' : /中文|汉语|\bChinese\b/i.test(q) ? 'zh' : lang;
  if (/翻译|翻成|译成|translate/i.test(q) && !/英[语文]|中文|汉语|\b(?:English|Chinese)\b/i.test(q)) return;
  const {scope,total}=prior;
  const region=scope.region[target],period=scope[target];
  const source=target==='zh' ? `${period}${region}收录的 WCA 比赛共 ${total} 场。`
    : `The WCA calendar lists ${total} competitions in ${region} in ${period}.`;
  return {
    context:{operation:'transform',question,source},
    guide:'Rewrite the catalog result as requested. Return only the finished wording. Keep WCA, the exact year or date range, location and numeric count. Listed competitions are not necessarily completed. Do not invent facts or links.',
    accept(text:string) {
      const normalized=text.replace(/(\d),(?=\d{3}\b)/g,'$1');
      const numbers=(s:string)=>s.match(/\d+/g)?.sort().join('|');
      const countUnit=target==='zh' ? /(\d+)\s*场/ : /(\d+)\s+(?:WCA\s+)?competitions?\b/i;
      return text.length<=480 && text.toLowerCase().includes(region.toLowerCase()) && /WCA/i.test(text)
        && countUnit.exec(normalized)?.[1]===String(total) && numbers(source)===numbers(normalized) && !/https?:|\[\[|[{}<>]|NEED_TOOLS|无法|不能确认|已举办|已举行|cannot|unable to/i.test(text)
        && (target==='zh' ? /场|比赛|赛事/.test(text) : !/[一-龥]/.test(text));
    },
  };
}

// Only carry a single edit across contiguous competition-count questions.
// Never take a count, filter or place name from generated prose.
export function publicCountRequest(question:string,history:History=[],normalize?:(question:string)=>string,
  previous?:PublicCountRequest):PublicCountRequest|undefined {
  if (hasStandingCompetitionConstraint(history)) return;
  const direct=explicitCount(question,history);
  if (direct) return direct;
  const edits:CountEdit[]=[];
  let cursor=history.length;
  let current=question;
  while (cursor>=2 && history[cursor-1].role==='assistant' && history[cursor-2].role==='user') {
    const edit=countEdit(current);
    if (!edit) return;
    if (!edits.length && previous?.metric==='competitions') return applyEdit(previous,edit);
    edits.push(edit);
    cursor-=2;
    current=normalize?.(history[cursor].content) ?? history[cursor].content;
    const base=explicitCount(current,history.slice(0,cursor));
    if (!base) continue;
    if (base.metric==='competitions') return edits.reverse().reduce<PublicCountRequest>(applyEdit,base);
    return;
  }
}

// Also protect explicit hosting language in longer analysis requests. A named
// championship or a reference to competitors from a region is a different scope.
export function requestedHostContinent(question:string) {
  if (/(?:除|以外|之外|不在|未在|没有在|excluding|outside|except|not (?:held )?in)/i.test(question)) return;
  const named = CONTINENT_CODES.filter(code=>{
    const {zh,en} = CONTINENT_NAMES[code];
    return question.includes(zh) || new RegExp('\\b'+en+'\\b','i').test(question);
  });
  if (named.length!==1) return;
  const {zh,en} = CONTINENT_NAMES[named[0]];
  if (new RegExp('(?:在|于)'+zh+'(?:地区)?(?:举办|举行)|(?:competitions?|events?) (?:held |hosted )?in '+en+'\\b','i').test(question)) return '_'+en;
}

export function matchesHostCountry(id:string, iso2:string) {
  return id.toUpperCase()===iso2 || regions.get(id.toLowerCase())?.id===iso2;
}
