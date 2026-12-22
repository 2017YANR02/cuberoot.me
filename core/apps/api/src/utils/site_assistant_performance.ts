import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { thresholdRequest, thresholdClarification, annualIntent, type AnnualMeasure, type AnnualState, type AnnualPair } from './site_assistant_annual_scope.js';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';
import { query, type QueryRunner } from '../db/connection.js';
import { clarifyCompetitor, resumeCompetitorSelection } from './site_assistant_clarification.js';
import type { ReadAssistantIntent } from './site_assistant_intent_read.js';
import type { findAssistantPeople } from './site_assistant_people.js';

const name = '(?:[\\p{Script=Han}]{2,4}|\\d{4}[A-Z]{4}\\d{2})';
const pair = new RegExp('^(?:请|帮我)?(?:对比|比较)(?:一下|下)?\\s*(今年|去年|\\d{4}年)\\s*(' + name + ')\\s*(?:和|与|、)\\s*(' + name + ')的三阶(?:魔方)?平均(?:成绩|表现)?[。？?]?$','u');
function performancePair(question:string) {
  question=question.replace(/3[x×]3(?:[x×]3)?/giu,'三阶').replace(/(平均.*)$/u,tail=>tail.replace(/谁更稳(?:定)?|更稳定|稳定性|标准差/gu,''));
  // An unresolved pronoun next to a conjunction is not a Chinese name.
  // comparisonFollowUp handles it when the previous pair establishes both IDs.
  if (/[他她]\s*[和跟与对、]|[和跟与对、]\s*[他她]/u.test(question)) return;
  const canonical=pair.exec(question);
  if(canonical)return canonical;
  question=question.replace(/\s+/g,'');
  // A profile link is already provided by each name in the comparison table.
  question=question.replace(/(?:请)?(?:用|使用)选手姓名链接|(?:请|麻烦)?(?:让|把)?(?:表格?(?:里|中)的?)?(?:选手的?)?(?:姓名|名字)(?:链接到|(?:可以|能)?(?:直接)?(?:点击|点开|点进|打开|跳转到|跳到))(?:各自的?|对应的?|选手的?)?(?:个人)?主页/gu,'');
  const period=question.match(/今年|去年|(?:19|20)\d{2}年/g);
  if(period?.length!==1 || !/三阶(?:魔方|比赛)?(?:有效|最佳)?平均/.test(question))return;
  // Match arguments bounded by punctuation, a period, or a comparison verb;
  // keep the other words for coverage checking before answering directly.
  const body=question.replace(/^(?:我?想|请)?(?:核对|对比|比较)(?:两位选手|两个人|两人)的(?:赛季表现|年度成绩)[：:]/u,'').replace(period[0],'，')
    .replace(/^(?:(?:那就|接下来|接着|现在|帮我)?(?:想看|查一下|查|算算|比较|对比))(?:一下|下)?(?=[\p{Script=Han}\d，])/u,'，')
    .replace(/^(?:请|帮我)?(?:把|对比|比较)(?:一下|下)?/u,'，');
  const subject = '(?:[\\p{Script=Han}]{2,4}?|\\d{4}[A-Z]{4}\\d{2})';
  // For a confirmed identity the ID is a reliable left boundary, even in
  // prose such as “把刚选的他跟…并排”. Keep both operands when asking the
  // user to disambiguate the second name.
  const separator = '(?:跟|和|与|对|、)';
  const id = '\\d{4}[A-Z]{4}\\d{2}';
  const end = '(?=比|并排|放一起|在|的|谁|分别|各有|[，,？?。]|$)';
  const rightConfirmed = new RegExp('(?:^|[，,：:]|查一下|查|算算|想看|比较|对比)('+subject+')'+separator+'('+id+')'+end, 'u').exec(body);
  const confirmed = new RegExp('('+id+')'+separator+'('+subject+')'+end, 'u').exec(body);
  const m=rightConfirmed ?? confirmed ?? new RegExp('(?:^|[，,：:])('+subject+')(?:跟|与|和|对|、)('+subject+')(?=谁|分别|各有|在|的|[，,？?。]|$)','u').exec(body);
  if(!m)return;
  const rest = comparisonRemainder(body.replace(m[0], ''));
  return rest ? undefined : [question,period[0],m[1],m[2]];
}
// Preserve the rest of a compound question unless all of its requested
// measurements are provided by the two-row comparison. Recognize the same
// vocabulary when the user changes only the year on a later turn.
function comparisonRemainder(input: string) {
  return input
    .replace(/给我|秒数|多少轮|写上|以及|再往另一年查|(?:只改|改一下|换一?年)(?:年份)?|年份|(?:各有|有效)几轮|每人|领先差值|领先多少秒|差多少秒|差了多少秒|最佳值|哪个|哪位|一起给|两位的|列下|接着|帮我|算算|现在|查一下|就查/gu, '')
    .replace(/三阶|魔方|比赛|最佳|最好|最快|有效|平均|成绩|表现|轮次|轮数|几轮|一轮|相差|领先幅度|领先|差距|差值|差|几秒|更快|谁快|谁|快|赢|多少/gu, '')
    .replace(/同样三项|同样口径|选手和项目保持|按刚才的列|这两(?:位|人|名|个)|刚才(?:两位|两人)|两个人|两人|两位|他俩|她俩|选手/gu, '')
    .replace(/放一起|放表里|并排|接下来|刚选的|再给|也给我|都给我|重(?:新)?算|换成|换到|改看|改到|改查|把年份|拨回|更新|想看看|看看|比一遍|仍看|再看|只看|各自|各有|分别|都要|列上|列一下|对比|比较|更好|一些|你觉得|还是|数据|一下|知道/gu, '')
    .replace(/好|查|就|秒|各|算|报|再|给|放|上|跟|比|对|及|也|还|想|有|和|都|要|把|看|是|的|在|了|那|呢|[\p{P}\s]/gu, '');
}

const refersToPair = /^(?:你觉得)?这两(?:名|位|个)选手(?:今年|去年)?(?:的表现)?谁(?:的表现)?更好(?:一些|一点)?[呢吗？?。]*$/;

function displayedPeople(history: AssistantMessage[]) {
  const last = history.at(-1);
  if (last?.role !== 'assistant') return {text:'',ids:[]};
  const destinations = last.content.split('Referenced destinations:\n')[1]?.split('\n\n')[0] ?? '';
  const ids = [...new Set(Array.from(destinations.matchAll(/\(\/wca\/persons\/(\d{4}[A-Z]{4}\d{2})\)/g), hit => hit[1]))];
  return {text:last.content,ids};
}

function selectedSubject(question: string, history: AssistantMessage[]) {
  const previous = displayedPeople(history);
  if (previous.ids.length === 1 && previous.text.includes('选定的选手') &&
      /我(?:点|选)的|刚才选中|选好|刚选|刚点的人/.test(question) && /三阶/.test(question) &&
      /平均/.test(question) && /有效/.test(question)) {
    const years = [...question.matchAll(/(?:19|20)\d{2}(?=年|赛季|的三阶)/g)];
    const opponent = /(?:跟|与|和)([\p{Script=Han}]{2,4}?)(?=比一比|放一起|，|,)/u.exec(question)?.[1]
      ?? /(?:^|[：:。])\s*([\p{Script=Han}]{2,4}?)(?=在前|和他|跟他)/u.exec(question)?.[1]
      ?? /(?:点的人|选的人)跟([\p{Script=Han}]{2,4})[，,]/u.exec(question)?.[1];
    if (years.length === 1 && opponent) {
      const rest = question.replace(years[0][0],'').replace(opponent,'')
        .replace(/就按我点的这位|换成对照表吧|我选的他在后|刚才选中的选手|刚点的人|选好了|在前|各是多少|两个人|各自|两边|轮次平均|谁领先|和他|赛季|并排|秒差|差几秒|再报|比一比|各有几轮|一轮|列|取|年/gu,'');
      if (!comparisonRemainder(rest)) {
        const opponentFirst = question.includes(opponent+'在前') || question.includes(opponent+'和他') || question.includes(opponent+'跟他');
        const subjects = opponentFirst ? [opponent, previous.ids[0]] : [previous.ids[0], opponent];
        return '对比'+years[0][0]+'年'+subjects.join('和')+'的三阶平均';
      }
    }
  }
  const pronoun = /(?:刚(?:才)?选(?:定|中)?的(?:选手|这位|那位|他|她)|这位选手|他|她)(?=\s*[跟和与对、])/;
  const reversed = /([和跟与、])\s*(?:刚选的(?:他|她|选手)|这位选手|他|她)(?=在|比|的|谁|[\p{P}\s]|$)/u;
  if (!pronoun.test(question) && !reversed.test(question)) return question;
  const {text,ids} = previous;
  if (ids.length !== 1 || !text.includes('选定的选手')) return question;
  return question.replace(pronoun, ids[0]).replace(reversed, (_, join: string) => join + ids[0]);
}

// Only carry identities from the last displayed comparison. A candidate
// list also contains profile links, but cannot establish a selected pair.
function comparisonFollowUp(question: string, history: AssistantMessage[]) {
  if (!/这两(?:位|人|名|个)|刚才(?:两位|两人)|他俩|她俩|两人|年份|换(?:到|成)|改查|(?:19|20)\d{2}年/.test(question)) return;
  const {text,ids} = displayedPeople(history);
  const previousYear = /(\d{4}) 年三阶比赛平均成绩/.exec(text)?.[1];
  if (!previousYear || ids.length !== 2) return;
  const years = question.match(/今年|去年|(?:19|20)\d{2}年/g) ?? [];
  if (years.length > 1) return;
  let pairIds = ids;
  let remainder = years[0] ? question.replace(years[0], '') : question;
  // A repeated comparison may reverse its operands. Resolve a named operand
  // against the last displayed pair; never silently replace a new opponent.
  if (/[他她](?!俩|们)/u.test(remainder)) {
    const destinations = text.split('Referenced destinations:\n')[1]?.split('\n\n')[0] ?? '';
    const mentioned = destinations.split('\n').flatMap(line => {
      const m = /^(.+?) \(\/wca\/persons\/(\d{4}[A-Z]{4}\d{2})\)$/.exec(line);
      if (!m) return [];
      const label = [m[1],m[2]].find(n => remainder.includes(n));
      return label ? [{id:m[2],label}] : [];
    });
    if (mentioned.length !== 1) return;
    remainder = remainder.replace(/\s+/gu,'');
    const literal = mentioned[0].label;
    const joiners = ['跟','和','与','对','、'];
    const operands = joiners.flatMap(join => ['他','她'].flatMap(ref =>
      [literal+join+ref, ref+join+literal])).find(pair => remainder.includes(pair));
    if (!operands) return;
    // When an earlier explicit selection is still available it establishes the
    // pronoun even if the other operand is also a valid member of the pair.
    for (let i=history.length-2; i>=0; i--) {
      if (history[i].role !== 'assistant') continue;
      const previous = displayedPeople([history[i]]);
      if (previous.text.includes('选定的选手') && previous.ids.length === 1) {
        if (previous.ids[0] === mentioned[0].id || !ids.includes(previous.ids[0])) return;
        break;
      }
      if (!previous.ids.length) break;
    }
    const other = ids.find(id => id !== mentioned[0].id)!;
    pairIds = operands.startsWith(literal) ? [mentioned[0].id,other] : [other,mentioned[0].id];
    remainder = remainder.replace(operands, '');
  }
  const rest = comparisonRemainder(remainder);
  if (!rest) return `对比${years[0] ?? previousYear+'年'}${pairIds[0]}和${pairIds[1]}的三阶平均`;
}

/** Interpret unfamiliar phrasing only after a verified person or comparison.
 * The interpreter classifies the operation. Identities, dates and scores
 * still come from the user's turn, the confirmed table and the results DB. */
export async function interpretPerformanceFollowUp(question: string, history: AssistantMessage[], read: ReadAssistantIntent) {
  const {ids, text} = displayedPeople(history);
  const selected = ids.length === 1 && text.includes('选定的选手');
  const compared = ids.length === 2 && /\d{4} 年三阶比赛平均成绩/.test(text);
  const years = question.match(/今年|去年|(?:19|20)\d{2}年/g);
  if ((!selected && !compared) || years?.length !== 1) return;
  if (selected && (!/他|她|这位|那位|刚选/.test(question) ||
    !/三阶|3[×x]3/i.test(question) || !/平均|均值|均速/.test(question))) return;
  if (/单次|冠军|奖牌|夺冠|胜率|中位数|标准差|所有项目|二阶|四阶|单手|盲拧/.test(question)) return;
  const interpretation = await read(
    'Classify the entire request. Supported operation: compare two competitors by their best official 3x3 round average during one calendar year, count each person’s valid rounds and give the gap. Return null for any additional operation, filter or unclear referent. For a previously selected person plus one explicitly named opponent return {"operation":"selected","opponent":"literal name from the question"}. For a year change keeping both previously compared competitors return {"operation":"same-pair"}. Do not supply facts or infer names.',
    {question, previous: selected ? 'one confirmed competitor' : 'two competitors compared by annual best 3x3 average'});
  if (!interpretation || typeof interpretation !== 'object') return;
  const value = interpretation as Record<string, unknown>;
  let opponent = ids[1];
  if (selected) {
    if (value.operation !== 'selected' || typeof value.opponent !== 'string' ||
      !new RegExp('^' + name + '$','u').test(value.opponent) || !question.includes(value.opponent)) return;
    opponent = value.opponent;
  } else if (value.operation !== 'same-pair' || /[他她](?!俩|们)/u.test(question)) return;
  return `对比${years[0]}${ids[0]}和${opponent}的三阶平均`;
}

// Explicitly counts results, so repeated solves by the same person remain eligible.
const seasonExtremes=/^(?:请列出|列出|查一下)?\s*(今年|去年|(?:19|20)\d{2}年)\s*(?:全球)?三阶(?:魔方)?(单次最快|平均最快|平均最慢)的?\s*([1-9]\d?|十)\s*(?:个|条|笔)?成绩[。？！?\s]*$/u;

export function isPerformanceRequest(question: string, history: AssistantMessage[]) {
  const resolved = resumeCompetitorSelection(question, history);
  return seasonExtremes.test(resolved) || !!performancePair(selectedSubject(resolved,history)) || !!comparisonFollowUp(resolved,history) || refersToPair.test(resolved) || !!thresholdRequest(resolved,history);
}

type AnnualScore = {id:string; best:number; rounds:number; spread?:number | null};
type PersonResultsPage = {wcaId?:string; results?:{event_id:string; date:string; average:number}[]};

function publishedAnnualScore(page:PersonResultsPage, id:string, year:number): AnnualScore | undefined {
  if (page.wcaId !== id || !Array.isArray(page.results) || !page.results.length) return;
  let rounds = 0, mean = 0, m2 = 0;
  let best = 0;
  for (const row of page.results) {
    if (!row || typeof row.event_id !== 'string') return;
    if (row.event_id !== '333') continue;
    if (typeof row.date !== 'string' || !isValidIsoDate(row.date)) return;
    if (!row.date.startsWith(year+'-')) continue;
    if (!Number.isSafeInteger(row.average)) return;
    if (row.average > 0) {
      rounds++;
      const shift=row.average-mean;
      mean+=shift/rounds;
      m2+=shift*(row.average-mean);
      best = best ? Math.min(best,row.average) : row.average;
    }
  }
  return {id,best,rounds,spread:rounds>1?Math.sqrt(m2/rounds):undefined};
}

type ResultsPage = {
  event?: string; type?: string; year?: number; page?: number; total?: number;
  country?: string; month?: number; q?: string; gender?: string; group?: string; basis?: string; size?: number;
  rows?: {rank:number; value:number; compDate:string; attempts:number[]; wcaId?:string; name?:string; compId?:string; compName?:string; iso2?:string}[];
};

async function seasonExtremesAnswer(year:number, metric:string, limit:number, read:(url:string)=>Promise<ResultsPage>):Promise<AssistantAnswer> {
  const type=metric.startsWith('单次')?'single':'average';
  const descending=metric.endsWith('最慢');
  const url=`https://api.cuberoot.me/v1/wca/all-results?event=333&type=${type}&year=${year}&basis=period&group=result&size=100`;
  const title=`${year} 年全球三阶${metric}的 ${limit} 个有效成绩`;
  const unavailable={answer:`暂时无法核实${title}，需要取得该年对应的比赛成绩页。`,sources:[]};
  const first=await read(url);
  const total=first.total;
  if(typeof total!=='number' || !Number.isSafeInteger(total) || total<=0)return unavailable;
  const lastPage=Math.ceil(total/100);
  const pages=descending ? [...new Set([Math.floor(Math.max(0,total-limit)/100)+1,lastPage])] : [1];
  const batch=await Promise.all(pages.map(n=>n===1?first:read(url+'&page='+n)));
  const entries=[];
  let previous=0;
  for(const [k,page] of batch.entries()) {
    const offset=(pages[k]-1)*100;
    if(page.page!==pages[k] || page.total!==total || page.size!==100 || page.event!=='333' || page.type!==type ||
       page.year!==year || page.month!==0 || page.q!=='' || page.country!=='' || page.gender!=='all' ||
       (page.basis!==undefined && page.basis!=='period') || (page.group!==undefined && page.group!=='result') ||
       page.rows?.length!==Math.min(100,total-offset))return unavailable;
    for(const [i,row] of page.rows.entries()) {
      if(row.rank!==offset+i+1 || !Number.isSafeInteger(row.value) || row.value<=0 || row.value<previous ||
         !row.compDate?.startsWith(year+'-') || !row.name || !row.compName || !row.compId || !row.wcaId)return unavailable;
      previous=row.value;
      const values=type==='single'?row.attempts:[row.value];
      if(!Array.isArray(values) || !values.includes(row.value) || values.some(v=>!Number.isSafeInteger(v) || (v>0 && v<row.value)))return unavailable;
      for(const v of values)if(v>0)entries.push({value:v,name:row.name,id:row.wcaId,comp:row.compName,compId:row.compId,date:row.compDate,country:row.iso2??''});
    }
  }
  const selected=entries.sort((a,b)=>descending?b.value-a.value:a.value-b.value).slice(0,limit);
  // An unseen round cannot contain an attempt faster than its best attempt.
  if(!selected.length || (!descending && total>100 && selected.at(-1)!.value>previous))return unavailable;
  return {answer:title,sources:[{id:'wca:annual-results',title,href:url,read:true}],artifacts:[{kind:'table',title,
    columns:['成绩','选手','比赛','日期'],rows:selected.map(r=>[formatWcaResult(r.value,'333',type),displayCuberName(r.name,true),r.comp,r.date.slice(0,10)]),
    cellLinks:selected.map(r=>[null,'/wca/persons/'+encodeURIComponent(r.id),'/wca/comp/'+encodeURIComponent(r.compId),null]),personCountries:selected.map(r=>r.country)}]};
}

// A sorted prefix is sufficient only if it reaches the cutoff, or exhausts the
// entire year. Each row contains one round; several of its attempts can count.
type Counts = { n:number; people?:number; events?:number };
function countPublishedAttempts(page: ResultsPage, year: number, cutoff: number, measures:AnnualMeasure[]):Counts|undefined {
  const {rows, total, size} = page;
  if (page.event !== '333' || page.type !== 'single' || page.year !== year || page.page !== 1 ||
      page.country !== '' || page.month !== 0 || page.q !== '' || page.gender !== 'all' ||
      (page.group !== undefined && page.group !== 'result') || (page.basis !== undefined && page.basis !== 'period') ||
      typeof total !== 'number' || !Number.isSafeInteger(total) || total <= 0 ||
      size !== 100 || !Array.isArray(rows) || rows.length !== Math.min(total, size)) return;

  const people = new Set<string>(), events = new Set<string>();
  let count = 0;
  let previous = 0;
  for (const [index, row] of rows.entries()) {
    if (row.rank !== index + 1 || !Number.isSafeInteger(row.value) || row.value <= 0 ||
        row.value < previous || !row.compDate?.startsWith(`${year}-`)) return;
    previous = row.value;
    if (row.value >= cutoff) continue;
    if (!Array.isArray(row.attempts) || !row.attempts.includes(row.value) ||
        !row.attempts.every(value => Number.isSafeInteger(value) && (value <= 0 || value >= row.value))) return;
    if (measures.includes('people')) {
      if (!row.wcaId || !/^\d{4}[A-Z]{4}\d{2}$/.test(row.wcaId)) return;
      people.add(row.wcaId);
    }
    if (measures.includes('events')) {
      if (!row.compId?.trim()) return;
      events.add(row.compId);
    }
    count += row.attempts.filter(value => value > 0 && value < cutoff).length;
  }
  if (previous >= cutoff || rows.length === total) return {n:count,people:people.size,events:events.size};
}

async function countImportedAttempts(year:number, cutoff:number, run:QueryRunner, measures:AnnualMeasure[]):Promise<Counts|undefined> {
  const bounds = [year+'-01-01',(year+1)+'-01-01'];
  // Each qualifying round contributes one or more attempts. Count distinct
  // identities on rounds, before expansion; never group by name or date.
  const people=measures.includes('people'), events=measures.includes('events');
  const [row] = await run<Counts>(`WITH candidates AS (
    SELECT value,attempts${people?',wca_id':''}${events?',comp_id':''} FROM wca_results_flat
    WHERE event_id='333' AND is_avg=false AND comp_date>=? AND comp_date<? AND value>0 AND value<?
  ) SELECT CASE WHEN BOOL_OR(attempts IS NULL OR NOT (value=ANY(attempts))
      OR array_position(attempts,NULL) IS NOT NULL OR a.minimum<value
      ${people?"OR NULLIF(trim(wca_id),'') IS NULL":''}
      ${events?"OR NULLIF(trim(comp_id),'') IS NULL":''}) THEN NULL
    ELSE COALESCE(SUM(a.hits),0)::int END AS n
    ${people?', COUNT(DISTINCT wca_id)::int AS people':''}
    ${events?', COUNT(DISTINCT comp_id)::int AS events':''}
    FROM candidates CROSS JOIN LATERAL (
      SELECT MIN(t) AS minimum, COUNT(*) FILTER (WHERE t<?) AS hits
      FROM unnest(attempts) AS u(t) WHERE t>0
    ) a`,[...bounds,cutoff,cutoff]);
  if (!row || !Number.isSafeInteger(row.n) || row.n<0) return;
  for (const key of measures) {
    const n=key==='attempts'?row.n:row[key];
    if (n===undefined || !Number.isSafeInteger(n) || n<0 || n>row.n || (!n && row.n)) return;
  }
  if (row.n > 0) return row;
  const available = await run(`SELECT 1 FROM wca_results_flat WHERE event_id='333' AND is_avg=false
    AND comp_date >= ? AND comp_date < ? LIMIT 1`, bounds);
  if (available.length) return row;
}

// Interpret once at the turn boundary. The executor receives identities or
// unresolved names separately from year and view, never a rewritten prompt.
export function performanceIntent(question:string,history:AssistantMessage[],previous?:AnnualState['previous']){
  const extremes=seasonExtremes.exec(question.trim());
  if(extremes)return {kind:'extremes' as const,period:extremes[1],metric:extremes[2],limit:extremes[3]==='十'?10:Number(extremes[3])};
  const revision=annualIntent(question,history,previous);
  if(revision?.kind==='threshold')return revision;
  if(revision?.kind==='comparison'){
    const {period,ids,view,reversed}=revision.pair;
    return {kind:'comparison' as const,period,subjects:ids,view,reversed};
  }
  const follow=refersToPair.test(question);
  const continued=comparisonFollowUp(question,history);
  let original=continued ?? selectedSubject(question,history);
  if(follow && !continued){
    let index=history.length-1;
    while(index>=0 && history[index].role!=='user')index--;
    original=index<0?'':resumeCompetitorSelection(history[index].content,history.slice(0,index));
  }
  const match=performancePair(original);
  if(!match){
    if(follow && !history.length)return {kind:'missing-pair' as const};
    return;
  }
  const period=(follow && question.match(/今年|去年/)?.[0]) || match[1];
  const view:AnnualPair['view']=/平均.*(?:谁更稳|更稳定|稳定性|标准差)/.test(question)?'both':'best';
  return {kind:'comparison' as const,period,subjects:[match[2],match[3]] as [string,string],view,reversed:false};
}

export async function performanceAnswer(question: string, history: AssistantMessage[], today: string,
  lookup: (name: string) => ReturnType<typeof findAssistantPeople>, run: QueryRunner = query,
  readPublic?: (url:string)=>Promise<ResultsPage & PersonResultsPage>, state: AnnualState = {},
  intent=performanceIntent(question,history,state.previous)): Promise<AssistantAnswer | undefined> {
  const yearOf = (period: string) => period === '今年' ? Number(today.slice(0,4)) : period === '去年' ? Number(today.slice(0,4))-1 : Number(period.slice(0,4));
  if(!intent)return;
  if(intent.kind==='missing-pair')return {answer:'你想比较哪两位选手？请给出两人的姓名或 WCA ID，以及想看的项目。',sources:[]};
  if(intent.kind==='extremes'){
    if(!readPublic)return;
    const year=yearOf(intent.period);
    return seasonExtremesAnswer(year,intent.metric,intent.limit,readPublic).catch(()=>({answer:`暂时无法读取 ${year} 年三阶比赛成绩，无法核实这份榜单。`,sources:[]}));
  }
  if (intent.kind==='threshold') {
    const {count}=intent;
    if (!count.period || !count.seconds) {
      state.next={kind:'annual-pending',year:count.period?yearOf(count.period):undefined,
        cutoff:count.seconds?Math.round(Number(count.seconds)*100):undefined,
        boundary:count.boundary ?? 'strict',measures:count.measures};
      return thresholdClarification(count);
    }
    const year = yearOf(count.period);
    const cutoff = Math.round(Number(count.seconds)*100);
    const measures:AnnualMeasure[]=count.measures ?? ['attempts'];
    state.next={kind:'annual-attempts',year,cutoff,boundary:count.boundary ?? 'strict',measures:count.measures};
    if (count.boundary==='ask') return thresholdClarification(count);
    const operator=count.boundary==='inclusive'?'不超过':'严格低于';
    // Both the SQL and public-page readers use an exclusive integer bound.
    const centiseconds = cutoff+(count.boundary==='inclusive'?1:0);
    let counts = await countImportedAttempts(year,centiseconds,run,measures).catch(()=>undefined);
    let href = 'https://www.worldcubeassociation.org/export/results';
    if (counts === undefined && readPublic) {
      href = `https://api.cuberoot.me/v1/wca/all-results?event=333&type=single&year=${year}&group=result&size=100`;
      counts = await readPublic(href).then(page=>countPublishedAttempts(page, year, centiseconds, measures)).catch(()=>undefined);
    }
    const basis=`${year} 年全球三阶有效单次${operator} ${count.seconds} 秒`;
    if (!counts) return {answer:`暂时无法统计${basis}的结果，尚未取得覆盖全部达标成绩的完整数据。`,sources:[]};
    const parts:string[]=[], rules:string[]=[];
    if (measures.includes('attempts')) { parts.push(counts.n+' 把'); rules.push('每把分别计数'); }
    if (measures.includes('people')) { parts.push(counts.people+' 名选手'); rules.push('按选手去重'); }
    if (measures.includes('events')) { parts.push(counts.events+' 场比赛'); rules.push('按比赛去重'); }
    const explanation=measures.length===1 && measures[0]==='attempts'?'，同一选手的不同还原分别计数':'';
    return {answer:`按已导入的 WCA 比赛成绩，${basis}的共有 ${parts.join('、')}${explanation}。 [[wca:results-export]]`,sources:[
      {id:'wca:results-export',title:'WCA 三阶比赛成绩',href,read:true,statistics:{basis:basis+'，'+rules.join('，')+'。'}}]};
  }
  const {period,subjects,view,reversed}=intent;
  const year=yearOf(period);
  // Submit a self-contained comparison when either name needs a choice.
  const request = '对比'+period+subjects.join('和')+'的三阶平均'+(view==='both'?'，谁更快、更稳定？':'');
  const people = [];
  // Resolve both names concurrently, but always clarify the first ambiguous
  // subject in question order, even when the other lookup fails first.
  const resolve = async (name: string) => {
    try { return {matches: await lookup(name)} as const; }
    catch (error) { return {error} as const; }
  };
  const pending = new Map([...new Set(subjects)].map(name => [name, resolve(name)]));
  for (const subject of subjects) {
    const result = await pending.get(subject)!;
    if ('error' in result) throw result.error;
    const matches = /^\d{4}[A-Z]{4}\d{2}$/.test(subject)
      ? result.matches.filter(p=>p.wcaId===subject)
      : result.matches;
    if (!matches.length) return {answer:`没有查到「${subject}」的 WCA 选手资料。能提供姓名的另一种写法或 WCA ID 吗？`,sources:[]};
    const sources = matches.map(p=>({id:'person:'+p.wcaId,title:p.name,href:'/wca/persons/'+p.wcaId,read:true}));
    const choice = clarifyCompetitor({sources,evidence:matches,artifacts:[]},subject,request,'zh');
    if (choice) return choice;
    people.push(matches[0]);
  }
  const ids:[string,string]=[people[0].wcaId,people[1].wcaId];
  if (ids[0]===ids[1]) return {answer:'这两个名字指向同一位选手。另一位选手的姓名或 WCA ID 是什么？',sources:[]};
  state.next={kind:'annual-pair',year,ids,view,...(reversed ? {reversed:true} : {})};
  const rows = await run<AnnualScore>(`SELECT wca_id AS id, MIN(average) AS best, COUNT(*)::int AS rounds, STDDEV_POP(average)::float8 AS spread
    FROM wca_person_results WHERE event_id='333' AND average>0 AND wca_id IN (?,?)
    AND comp_date>=? AND comp_date<? GROUP BY wca_id`,[people[0].wcaId,people[1].wcaId,year+'-01-01',(year+1)+'-01-01']).catch(()=>undefined);
  const scores = await Promise.all(people.map(async (person):Promise<AnnualScore|undefined>=>{
    const id = person.wcaId;
    const local = rows?.find(row=>row.id===id);
    if (local && Number.isSafeInteger(local.rounds) && local.rounds>0 && Number.isSafeInteger(local.best) && local.best>0) return local;
    if (local && !readPublic) return;
    if (!readPublic) return rows ? {id,best:0,rounds:0} : undefined;
    return readPublic('https://api.cuberoot.me/v1/wca/person-page?wcaId='+id)
      .then(page=>publishedAnnualScore(page,id,year)).catch(()=>undefined);
  }));
  const names = people.map(person=>displayCuberName(person.name,true));
  const links = people.map(person=>'/wca/persons/'+person.wcaId);
  const showBest=view==='best' || view==='both';
  const showStability=view==='stability' || view==='both';
  const title=year+' 年三阶比赛平均成绩';
  const conclusions:string[]=[];
  if (showBest) {
    if (scores[0]?.rounds && scores[1]?.rounds) {
      const delta=scores[0].best-scores[1].best;
      conclusions.push(delta===0 ? '两人的年度最佳平均相同。' :
        names[delta<0?0:1]+'的年度最佳平均快 '+(Math.abs(delta)/100).toFixed(2)+' 秒。');
    } else conclusions.push(scores.includes(undefined) ? '未能取得完整的逐轮成绩，暂时无法比较两人的年度最佳平均。' : '已导入的当年成绩不足以比较两人的最佳平均。');
  }
  // Compare at the same precision shown in the table. Neither missing rows
  // nor the zero population deviation of one observation indicate stability.
  const deviations=scores.map(s=>s && s.rounds>=2 && typeof s.spread==='number' &&
    Number.isFinite(s.spread) && s.spread>=0 ? (s.spread/100).toFixed(3) : undefined);
  if (showStability) {
    const [a,b]=deviations;
    if (a===undefined || b===undefined) conclusions.push('每人至少需要两轮可核实的有效平均，现有数据不足以比较稳定性。');
    else if (a===b) conclusions.push('按有效轮次平均的总体标准差，两人的稳定性在表中精度下相同。');
    else conclusions.push('按有效轮次平均的总体标准差，'+names[Number(a)<Number(b)?0:1]+'更稳定，标准差小 '+
      Math.abs(Number(a)-Number(b)).toFixed(3)+' 秒。');
  }
  if (view==='rounds' && scores.includes(undefined)) conclusions.push('未能核实的轮次数用横线标记。');
  const longTime=scores.some(s=>s && s.best>=6000);
  const columns=['选手',...(showBest?[longTime?'最快轮次平均':'最快轮次平均（秒）']:[]),'有效轮次数',
    ...(showStability?['总体标准差（秒）']:[])];
  const tableRows=names.map((name,i)=>{
    const s=scores[i];
    return [name,...(showBest?[s?.rounds?formatWcaResult(s.best,'333','average'):'—']:[]),
      s?String(s.rounds):'—',...(showStability?[deviations[i] ?? '—']:[])];
  });
  return {answer:conclusions.join('') || title,sources:people.map((p,i)=>({id:'person:'+p.wcaId,title:names[i],href:links[i],read:true,
    statistics:{basis:title+'，按比赛开始日期统计有效轮次。'+(showStability?'标准差采用总体标准差，数值越小越稳定。':'')}})),
    artifacts:[{kind:'table',title,columns,rows:tableRows,links,personCountries:people.map(p=>p.country)}]};
}
