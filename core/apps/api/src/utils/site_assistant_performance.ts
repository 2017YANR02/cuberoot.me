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

// Only consume a complete annual attempt-count request. A named competitor,
// different event, average, regional filter or second question needs its own scope.
function annualThresholdCount(question: string) {
  const q = question.normalize('NFKC').trim();
  if (!/sub|WCA|三阶|3[x×]3|单次|魔方|成绩/i.test(q)) return;
  const period = /今年|去年|(?:19|20)\d{2}年/u.exec(q);
  const cutoff = /(?:sub\s*-?\s*(\d+(?:\.\d{1,2})?)(?:\s*秒)?|(?:低于|小于|不到)\s*(\d+(?:\.\d{1,2})?)\s*秒)/iu.exec(q);
  const quantity = /(?:多少|几)(?:个|把|次|条|笔)?/u.exec(q);
  const target = cutoff ?? /达标|破线/u.exec(q);
  if (!target || !quantity) return;
  const remainder = q.replace(target[0], '').replace(period?.[0] ?? '', '').replace(quantity[0], '')
    .replace(/请问|请|帮我|统计一下|统计|查一下|全球|全世界|世界范围内|WCA|正式|官方|比赛|三阶|3[x×]3|魔方|单次|成绩|一共|共有|总共|总计|有|的|在|中|了|呢|[\s,，。?？]/giu, '');
  if (remainder) return;
  const seconds = cutoff?.[1] ?? cutoff?.[2];
  if (seconds !== undefined && (Number(seconds) <= 0 || Number(seconds) > 86400)) return;
  return {period: period?.[0], seconds};
}

const countQuestion = (period: string, seconds?: string) =>
  seconds ? `${period}全球三阶单次有多少把低于${seconds}秒？` : `${period}全球三阶单次有多少把达标？`;
const yearPrompt = (seconds?: string) =>
  `你想统计哪一年的全球三阶${seconds ? ' sub' + seconds + ' ' : '达标'}成绩？也可以输入具体年份。`;
const cutoffPrompt = (period: string) => `${period}的全球三阶单次，低于多少秒算达标？也可以输入其他秒数。`;

function thresholdClarification(period?: string, seconds?: string): AssistantAnswer {
  const options = period ? ['3', '5', '10'].map(value => ({label: '低于 ' + value + ' 秒', reply: countQuestion(period,value)})) :
    ['今年','去年'].map(year => ({label: year, reply: countQuestion(year,seconds)}));
  return {answer: period ? cutoffPrompt(period) : yearPrompt(seconds), clarificationOptions: options, sources: []};
}

function thresholdRequest(question: string, history: AssistantMessage[]) {
  const current = annualThresholdCount(question);
  const last = history.at(-1);
  if (last?.role === 'assistant') {
    // Recover only the missing field from a prompt our own count flow emitted.
    // A full replacement question or additional filters keep their own scope.
    const prompt = last.content.trim();
    const known = /按已导入的 WCA 比赛成绩，(\d{4} 年)全球三阶有效单次严格低于 (\d+(?:\.\d+)?) 秒的共有/.exec(prompt);
    if (current && known) return {period:current.period ?? known[1].replace(' ',''), seconds:current.seconds ?? known[2]};
    const priorSeconds = /全球三阶 sub([0-9.]+) 成绩/u.exec(prompt)?.[1];
    const priorPeriod = /^(今年|去年|(?:19|20)\d{2}年)的全球三阶单次/u.exec(prompt)?.[1];
    const answer = question.normalize('NFKC').trim().replace(/[。!?？！]$/u, '');
    const ordinal = /^(?:我?选)?第([一二三四五六七八九1-9])(?:个|项)?$/u.exec(answer)?.[1];
    const index = ordinal ? ('一二三四五六七八九'.includes(ordinal) ? '一二三四五六七八九'.indexOf(ordinal) : Number(ordinal)-1) : -1;
    if (prompt === yearPrompt(priorSeconds)) {
      const value = ['今年','去年'][index] ?? /^(?:只看|就看|看|选|按)?(今年|去年|(?:19|20)\d{2}年?)(?:算|统计)?$/u.exec(answer)?.[1];
      if (value) return {period: value.replace(/(\d)$/u,'$1年'), seconds: priorSeconds};
      if (ordinal || /^(?:不确定|没想好|再说一次)$/u.test(answer)) return {period:undefined, seconds:priorSeconds};
    }
    if (priorPeriod && prompt === cutoffPrompt(priorPeriod)) {
      const value = ['3','5','10'][index] ?? /^(?:sub\s*-?\s*|低于\s*|小于\s*|不到\s*)?(\d+(?:\.\d{1,2})?)\s*秒?$/iu.exec(answer)?.[1];
      if (value && Number(value)>0 && Number(value)<=86400) return {period:priorPeriod,seconds:value};
      if (value || ordinal || /^(?:不确定|没想好|再说一次)$/u.test(answer)) return {period:priorPeriod,seconds:undefined};
    }
  }
  return current;
}

// Explicitly counts results, so repeated solves by the same person remain eligible.
const seasonExtremes=/^(?:请列出|列出|查一下)?\s*(今年|去年|(?:19|20)\d{2}年)\s*(?:全球)?三阶(?:魔方)?(单次最快|平均最快|平均最慢)的?\s*([1-9]\d?|十)\s*(?:个|条|笔)?成绩[。？！?\s]*$/u;

export function isPerformanceRequest(question: string, history: AssistantMessage[]) {
  const resolved = resumeCompetitorSelection(question, history);
  return seasonExtremes.test(resolved) || !!performancePair(selectedSubject(resolved,history)) || !!comparisonFollowUp(resolved,history) || refersToPair.test(resolved) || !!thresholdRequest(resolved,history);
}

type AnnualScore = {id:string; best:number; rounds:number};
type PersonResultsPage = {wcaId?:string; results?:{event_id:string; date:string; average:number}[]};

function publishedAnnualScore(page:PersonResultsPage, id:string, year:number): AnnualScore | undefined {
  if (page.wcaId !== id || !Array.isArray(page.results) || !page.results.length) return;
  let rounds = 0;
  let best = 0;
  for (const row of page.results) {
    if (!row || typeof row.event_id !== 'string') return;
    if (row.event_id !== '333') continue;
    if (typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) return;
    if (!row.date.startsWith(year+'-')) continue;
    if (!Number.isSafeInteger(row.average)) return;
    if (row.average > 0) {
      rounds++;
      best = best ? Math.min(best,row.average) : row.average;
    }
  }
  return {id,best,rounds};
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
function countPublishedAttempts(page: ResultsPage, year: number, cutoff: number) {
  const {rows, total, size} = page;
  if (page.event !== '333' || page.type !== 'single' || page.year !== year || page.page !== 1 ||
      page.country !== '' || page.month !== 0 || page.q !== '' || page.gender !== 'all' ||
      (page.group !== undefined && page.group !== 'result') || (page.basis !== undefined && page.basis !== 'period') ||
      typeof total !== 'number' || !Number.isSafeInteger(total) || total <= 0 ||
      size !== 100 || !Array.isArray(rows) || rows.length !== Math.min(total, size)) return;

  let count = 0;
  let previous = 0;
  for (const [index, row] of rows.entries()) {
    if (row.rank !== index + 1 || !Number.isSafeInteger(row.value) || row.value <= 0 ||
        row.value < previous || !row.compDate?.startsWith(`${year}-`)) return;
    previous = row.value;
    if (row.value >= cutoff) continue;
    if (!Array.isArray(row.attempts) || !row.attempts.includes(row.value) ||
        !row.attempts.every(value => Number.isSafeInteger(value) && (value <= 0 || value >= row.value))) return;
    count += row.attempts.filter(value => value > 0 && value < cutoff).length;
  }
  if (previous >= cutoff || rows.length === total) return count;
}

async function countImportedAttempts(year: number, cutoff: number, run: QueryRunner) {
  const bounds = [year+'-01-01',(year+1)+'-01-01'];
  const rows = await run<{n:number}>(`SELECT COUNT(*)::int AS n FROM wca_results_flat r
    CROSS JOIN LATERAL unnest(r.attempts) AS a(value)
    WHERE r.event_id='333' AND r.is_avg=false AND r.comp_date >= ? AND r.comp_date < ?
      AND r.value > 0 AND r.value < ? AND a.value > 0 AND a.value < ?`,
    [...bounds,cutoff,cutoff]);
  if (!rows.length) return;
  if (rows[0].n > 0) return rows[0].n;
  const available = await run(`SELECT 1 FROM wca_results_flat WHERE event_id='333' AND is_avg=false
    AND comp_date >= ? AND comp_date < ? LIMIT 1`, bounds);
  if (available.length) return 0;
}

export async function performanceAnswer(question: string, history: AssistantMessage[], today: string,
  lookup: (name: string) => ReturnType<typeof findAssistantPeople>, run: QueryRunner = query,
  readPublic?: (url:string)=>Promise<ResultsPage & PersonResultsPage>): Promise<AssistantAnswer | undefined> {
  const yearOf = (period: string) => period === '今年' ? Number(today.slice(0,4)) : period === '去年' ? Number(today.slice(0,4))-1 : Number(period.slice(0,4));
  const extremes=seasonExtremes.exec(question.trim());
  if(extremes && readPublic) {
    const year=yearOf(extremes[1]),limit=extremes[3]==='十'?10:Number(extremes[3]);
    return seasonExtremesAnswer(year,extremes[2],limit,readPublic).catch(()=>({answer:`暂时无法读取 ${year} 年三阶比赛成绩，无法核实这份榜单。`,sources:[]}));
  }
  const count = thresholdRequest(question,history);
  if (count) {
    if (!count.period || !count.seconds) return thresholdClarification(count.period,count.seconds);
    const year = yearOf(count.period);
    const centiseconds = Math.round(Number(count.seconds)*100);
    let n = await countImportedAttempts(year,centiseconds,run).catch(()=>undefined);
    let href = 'https://www.worldcubeassociation.org/export/results';
    if (n === undefined && readPublic) {
      href = `https://api.cuberoot.me/v1/wca/all-results?event=333&type=single&year=${year}&group=result&size=100`;
      n = await readPublic(href).then(page=>countPublishedAttempts(page, year, centiseconds)).catch(()=>undefined);
    }
    if (n === undefined) return {answer:`暂时无法统计 ${year} 年全球三阶单次低于 ${count.seconds} 秒的总把数：尚未取得覆盖全部达标成绩的逐把数据。`,sources:[]};
    return {answer:`按已导入的 WCA 比赛成绩，${year} 年全球三阶有效单次严格低于 ${count.seconds} 秒的共有 ${n} 把，同一选手的不同还原分别计数。 [[wca:results-export]]`,sources:[
      {id:'wca:results-export',title:'WCA 三阶比赛成绩',href,read:true,statistics:{basis:`${year} 年三阶有效单次，严格低于 ${count.seconds} 秒，每把分别计数。`}}]};
  }
  const follow = refersToPair.test(question);
  const continued = comparisonFollowUp(question,history);
  let original = continued ?? selectedSubject(question,history);
  if (follow && !continued) {
    let index = history.length - 1;
    while (index >= 0 && history[index].role !== 'user') index--;
    original = index < 0 ? '' : resumeCompetitorSelection(history[index].content,history.slice(0,index));
  }
  const match = performancePair(original);
  if (!match) {
    if (follow && !history.length) return {answer:'你想比较哪两位选手？请给出两人的姓名或 WCA ID，以及想看的项目。',sources:[]};
    return;
  }
  const year = yearOf((follow && question.match(/今年|去年/)?.[0]) || match[1]);
  // Submit a self-contained comparison when either name needs a choice.
  const request = `对比${match[1]}${match[2]}和${match[3]}的三阶平均`;
  const people = [];
  for (const subject of match.slice(2)) {
    const matches = await lookup(subject);
    if (!matches.length) return {answer:`没有查到「${subject}」的 WCA 选手资料。能提供姓名的另一种写法或 WCA ID 吗？`,sources:[]};
    const sources = matches.map(p=>({id:'person:'+p.wcaId,title:p.name,href:'/wca/persons/'+p.wcaId,read:true}));
    const choice = clarifyCompetitor({sources,evidence:matches,artifacts:[]},subject,request,'zh');
    if (choice) return choice;
    people.push(matches[0]);
  }
  const rows = await run<AnnualScore>(`SELECT wca_id AS id, MIN(average) AS best, COUNT(*)::int AS rounds
    FROM wca_person_results WHERE event_id='333' AND average>0 AND wca_id IN (?,?)
    AND comp_date>=? AND comp_date<? GROUP BY wca_id`,[people[0].wcaId,people[1].wcaId,year+'-01-01',(year+1)+'-01-01']).catch(()=>undefined);
  const scores = await Promise.all(people.map(async person=>{
    const id = person.wcaId;
    const local = rows?.find(row=>row.id===id);
    if (local) return local;
    if (!readPublic) return rows ? {id,best:0,rounds:0} : undefined;
    return readPublic('https://api.cuberoot.me/v1/wca/person-page?wcaId='+id)
      .then(page=>publishedAnnualScore(page,id,year)).catch(()=>undefined);
  }));
  const names = people.map(person=>displayCuberName(person.name,true));
  const links = people.map(person=>'/wca/persons/'+person.wcaId);
  let conclusion = scores.includes(undefined) ? '未能取得完整的逐轮成绩，暂时无法比较两人的年度最佳平均。' : '已导入的当年成绩不足以比较两人的最佳平均。';
  if (scores[0]?.rounds && scores[1]?.rounds) {
    const delta = scores[0].best - scores[1].best;
    conclusion = delta === 0 ? '两人的年度最佳平均相同。' : `${names[delta<0 ? 0 : 1]}的年度最佳平均快 ${(Math.abs(delta)/100).toFixed(2)} 秒。`;
  }
  return {answer:conclusion,sources:people.map((p,i)=>({id:'person:'+p.wcaId,title:names[i],href:links[i],read:true,statistics:{basis:`${year} 年三阶正式比赛中每位选手最快的有效轮次平均。`}})),
    artifacts:[{kind:'table',title:`${year} 年三阶比赛平均成绩`,columns:['选手','最快轮次平均（秒）','有效轮次数'],
      rows:names.map((name,i)=>[name,scores[i]?.rounds ? (scores[i]!.best/100).toFixed(2) : '—',scores[i] ? String(scores[i]!.rounds) : '—']),
      links,personCountries:people.map(p=>p.country)}]};
}
