import { EVENT_DISPLAY_ZH, WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { eventForLabel, roundEventMentions, scopeWords, normalizeEventReplacement, singleRoundEvent } from './site_assistant_event_scope.js';
import { displayCuberName } from '@cuberoot/shared/cuber-name-display';
import { formatWcaResult } from '@cuberoot/shared/wca-format-result';
import { withTransaction } from '../db/connection.js';
import type { QueryScope } from './site_assistant_context.js';
import type { ToolResult } from './site_assistant_tools.js';

import { localRankingSnapshot } from './site_assistant_ranking_snapshot.js';

type Lang = 'zh'|'en';
export const fourthsId = 'most_4th_places';
export const fourthsUrl = 'https://static.cuberoot.me/stats/most_4th_places.json';

/** A record in force at a cutoff, not all records set during the requested year. */
type History = readonly {role:string;content:string}[];
const recordWording=scopeWords(`
  截至 截止到 截止日期 截止时间 截止日 截止 日期 时间 日子 同日 同一 那天 那一天 刚才 这个 其余 项目 指标 口径 成绩 世界纪录 世界记录 世界纪录保持者
  几秒 多少秒 是多少 是几秒 由谁保持 谁保持 谁的 两项 两个指标 普通 速拧 魔方
  不换 不动 别动 保持 保留 沿用 照旧 照前面 不变 还是 仍然 同样 同 只要 只算 只查 只问 只看 只 给我 给 都 想看 看 报出来 报
  改看 改问 改到 改成 改为 改 换为 换到 换成 换 切换成 切换到 回到 回 前移到 到 去 再 先 这次 上一条 刚才 仍 是 的 和 然后 查
  用 同一天 如果 日子推到 推到 移到 挪到 往后 往前 回拨到 年份 同年年底 之前 之外 两种成绩 跟 同时看看 想知道 列 单次之外 算上 一起算上 最后 只留 那一个 上题 照前 一个 这项 这一项 那项 其他项 其他 其余 都留着 留着 它 我想把 把 就可以 吗 呢 了 也加上 加上 也列上 也 都报 两个
`);
function scopedRecord(text:string,today:string,parent?:Omit<Extract<QueryScope,{kind:'record'}>,'kind'>) {
  let rest=normalizeEventReplacement(text.normalize('NFKC'),parent?.event);
  if (!parent && !/世界[纪记]录/u.test(rest)) return;
  const date=/((?:19|20)\d{2})年(?:(\d{1,2})月(?:(\d{1,2})[日号]|[底末])|年?[底末])/u.exec(rest);
  let asOf=parent?.asOf;
  if (date) {
    const month=Number(date[2] ?? 12),day=date[3] ?? new Date(Date.UTC(+date[1],month,0)).getUTCDate();
    asOf=date[1]+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
    rest=rest.replace(date[0],'');
  }
  if (!date && parent && /同年年底/u.test(rest)) asOf=parent.asOf.slice(0,4)+'-12-31';
  if (!asOf || !isValidIsoDate(asOf) || asOf>today) return;
  const mentions=roundEventMentions(rest);
  if (mentions.length>1 || mentions.some(m=>!m.event)) return;
  const event=mentions[0]?.event ?? parent?.event;
  if (!event) return;
  if (mentions.length) rest=rest.replace(mentions[0].label,'');
  let metric=parent?.metric;
  const omitted=new Set<string>();
  rest=rest.replace(/不要(平均|单次)|(平均|单次)先?不看了/gu,(_,before,after)=>{omitted.add(before ?? after);return '';});
  const requested=[...rest.matchAll(/平均|单次/gu)].map(m=>m[0]);
  if (omitted.size>1 || requested.some(m=>omitted.has(m))) return;
  if (omitted.size) metric=omitted.has('平均')?'single':'average';
  else if (/两项|两个指标|两种成绩/u.test(rest) || new Set(requested).size===2) metric=undefined;
  else if (requested.length) {
    const next=requested[0]==='平均'?'average':'single';
    metric=parent && /加上|也列上|算上|之外/u.test(rest) && parent.metric!==next ? undefined : next;
  }
  if (!date && !mentions.length && !requested.length && !omitted.size && !/两项|两个指标|两种成绩/u.test(rest)) return;
  if (!recordWording(rest.replace(/平均|单次/gu,''))) return;
  return {tool:'records' as const,region:'world',asOf,event,metric};
}
export function historicalWorldRecord(question:string,today:string,history:History=[],saved?:Extract<QueryScope,{kind:'record'}>) {
  const direct=datedRecord(question,today) ?? scopedRecord(question,today);
  if (direct) return direct;
  const prev=history.at(-2),reply=history.at(-1);
  if (reply?.role==='assistant' && !reply.content.trim()) return;
  if (!saved && (prev?.role!=='user' || reply?.role!=='assistant' || !/世界纪[录錄]|records:world:/.test(reply.content))) return;
  // The displayed header contains the resolved date and event even after several edits.
  const header=/(?:^|\n)截至 (\d{4}-\d\d-\d\d)，([^，。\n]+?)世界纪录/u.exec(reply?.content ?? '');
  const displayedEvent=header && eventForLabel(header[2]);
  const prose=(reply?.content ?? '').split('Referenced destinations:')[0];
  const single=/单次[：:]|尚无单次/u.test(prose),average=/平均[：:]|尚无平均/u.test(prose);
  const parent=saved ? {tool:'records' as const,region:'world',event:saved.event,metric:saved.metric,asOf:saved.asOf} : header && displayedEvent && (single || average) && isValidIsoDate(header[1]) && header[1]<=today
    ? {tool:'records' as const,region:'world',event:displayedEvent,asOf:header[1],metric:single===average?undefined:single?'single' as const:'average' as const}
    : datedRecord(prev?.content ?? '',today);
  if (!parent) return;
  const scoped=scopedRecord(question,today,parent);
  if (scoped) return scoped;
  let rest=question.normalize('NFKC').replace(/[\s,?。!]/gu,'');
  rest=rest.replace(/^年份留在(\d{4})(?=改问|换)/u,(_,y)=>y===parent.asOf.slice(0,4)?'':y+'年底');
  rest=normalizeEventReplacement(rest,parent.event)
    .replace(/同一个日期|同一日期/u,'日期').replace(/那项|剩下那项/u,'').replace(/年份不变/u,'年份照旧')
    .replace(/我想把/u,'把')
    .replace(/(?:单次|平均)(?:换成|改为|改成)(单次|平均)/u,'$1')
    .replace(/单次加平均|平均加单次|(?:也列出平均)?两项我都要/u,'单次和平均')
    .replace(/(平均|单次)不用看了/u,'$1去掉')
    .replace(/常规三阶/u,'三阶');
  const monthEnd=/((?:19|20)\d{2})年(1[0-2]|[1-9])月底/u.exec(rest);
  if (monthEnd) {
    const last=new Date(Date.UTC(Number(monthEnd[1]),Number(monthEnd[2]),0)).getUTCDate();
    rest=rest.replace(monthEnd[0],monthEnd[1]+'年'+monthEnd[2]+'月'+last+'日');
  }
  const year=/(?:((?:19|20)\d{2})年(?:年?底|末)|年底((?:19|20)\d{2}))/u.exec(rest);
  const day=/((?:19|20)\d{2})年(\d{1,2})月(\d{1,2})[日号]/u.exec(rest);
  const asOf=day ? day[1]+'-'+day[2].padStart(2,'0')+'-'+day[3].padStart(2,'0') : year ? (year[1] ?? year[2])+'-12-31' : parent.asOf;
  if (!isValidIsoDate(asOf) || asOf>today) return;
  if (day) rest=rest.replace(day[0],'');
  if (year) rest=rest.replace(year[0],'');
  const event=singleRoundEvent(rest);
  if (event) rest=rest.replace(event.label,'');
  const removedMetric=/(?:先把)?(单次|平均)(?:不用了|去掉)/u.exec(rest);
  if (removedMetric) {
    rest=rest.replace(removedMetric[0],'');
    if (rest.includes(removedMetric[1])) return;
    if (!/平均|单次|两项|两种/u.test(rest)) rest+=removedMetric[1]==='单次' ? '平均' : '单次';
  }
  rest=rest.replace(/(单次|平均)也想知道只列\1/u,'$1').replace(/两种(?:指标各是多少|都列)/u,'单次和平均');
  rest=rest.replace(/不要平均只要单次/u,'单次').replace(/不要单次只要平均/u,'平均');
  rest=rest.replace(/单次也列上两项一起看|(?:两项|两种)(?:都报一下|都给我|一起看)/u,'单次和平均');
  rest=rest.replace(/(?:两项|两种)(?:纪录)?(?:都想看|都看一下|都列给我)/u,'单次和平均');
  const kind=/单次和平均|平均和单次|(?:两种|两项)(?:都要|成绩|纪录)|平均|单次/u.exec(rest);
  if (!event && !day && !year && !kind) return;
  if (kind) rest=rest.replace(kind[0],'');
  rest=rest.replace(/这回|别动|想改查|日期先留着|只想看|日期照上面|同一个截止点|同一个时间点|同样的时间|同一天|同一时间|只改成|指标换为|这个指标|指标沿用|日期推至|截止日期|照上面|先留着|只留下?|只报|仍按|只列|查一下|往前|上面|推至|想看看|看看|多少|两项分别|成绩|保留|不动|照旧|如果|[，,]/gu,'');
  rest=rest.replace(/截止时间|同样是|那一项|年份不换/gu,'');
  // Only consume scope changes. Preserve extra obligations and geographic or round filters for the planner.
  rest=rest.replace(/我想把年份|只查刚才那个指标|先保留年份|同一截止日|不变更时间|这个年份|其他(?:不改|一样|沿用)|口径不动|同样条件下|还按那年|那时候|只将年份|只把年份|先只报|只换到|时间换到|日期往后调到|(?:把)?项目换成|换回|调到|改为|改问|又?是多少|这一项|但只查刚才那个指标|这个项目|都告诉我/gu,'');
  rest=rest.replace(/时间不变|别动日期|截止日不变|同一天|项目不变|日期一样|仍用这个日期|别的照旧|同年|那年|那天|往前换到|换到|切换到|时间拨到|再看|再列|只保留|年份|项目(?=切换到)|把项目|再查|改用|仍然|继续看|现在都列出来|又是多少|也告诉我|也想看|吧|请|纪录|日期不改|日期不变|这个日期|同样日期|时间照旧|按同一天|同一年底|当年年底|那一年|同期|当时|同一项目|这个项目|其他不变|还是|只把年份|把时间再拨到|提前到|同样|如果|只改成|项目改成|改查|日期改到|改到|改看|换成|换|只看|只查|改成|只要|这次|那|截至|是谁保持的|也给我|都列一下|也查一下|的|呢/gu,'');
  rest=rest.replace(/截止时间|截止日|时间点|时间|日期|年份|原样|同项指标|指标|项目|其他|其余|条件|照上次|保持|维持|照旧|不动|不换|别改|同样是|同个|这一年|那一项|这个标准|这一项|这项|这一|同|一样|留(?:下)?|只|先|改|回到|换回|换|成|把|沿用|往后|推到|挪到|拨到|到|照|如果|现在|来个|想看看|都|那|个|的|呢/gu,'');
  rest=rest.replace(/剩下|上条|仍按|刚才|上面|切|后移|这一|那项|其[它他]|别变|比较|放|后|挪|只给|给|看到|要|我|和|常规|日|列|查|按|看|还|了/gu,'');
  if (rest) return;
  return {...parent,asOf,event:event?.event ?? parent.event,metric:!kind ? parent.metric : kind[0]==='平均'?'average' as const:kind[0]==='单次'?'single' as const:undefined};
}
function datedRecord(question:string,today:string) {
  const text=question.normalize('NFKC').replace(/\s+/g,'').replace(/^(?:请问|我想知道)/u,'').replace(/[?!。]+$/u,'');
  const normalized=text.replace(/^在(?=\d{4}年)/u,'').replace(/年结束时/u,'年底').replace(/年底的时候/u,'年底')
    .replace(/世界纪录,(单次|平均)是多少/u,'世界纪录$1是多少').replace(/^(.+?)在((?:19|20)\d{2}年(?:底|末))的/u,'$2$1').replace(/年年底/u,'年底').replace(/([日号])为止/u,'$1').replace(/当时的世界纪录/u,'世界纪录').replace(/年末为止/u,'年末').replace(/世界纪录两项(各|分别)/u,'世界纪录单次和平均$1').replace(/由谁保持$/u,'是多少');
  const date=/^(?:截至|截止到|到了|到)?(?:(\d{1,2}|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])年前(?:的今天)?|((?:19|20)\d{2})年(?:(\d{1,2})月(\d{1,2})[日号]|底|末)?|((?:19|20)\d{2}-\d{2}-\d{2}))[,的]?/u.exec(normalized);
  if (!date) return;
  let asOf=date[5] ?? (date[2]+'-'+(date[3] ?? '12').padStart(2,'0')+'-'+(date[4] ?? '31').padStart(2,'0'));
  if (date[1]) {
    const digits='零一二三四五六七八九';
    const n=date[1].replace('两','二');
    const [tens,ones]=n.split('十');
    const years=/^\d+$/.test(n) ? Number(n) : ones===undefined ? digits.indexOf(n) : (tens ? digits.indexOf(tens) : 1)*10+(ones ? digits.indexOf(ones) : 0);
    if (!years) return;
    asOf=String(Number(today.slice(0,4))-years)+today.slice(4);
    if (!isValidIsoDate(asOf) && asOf.endsWith('-02-29')) asOf=asOf.slice(0,8)+'28';
  }
  if (!isValidIsoDate(asOf) || asOf>today) return;
  const body=normalized.slice(date[0].length).replace(/[,，](单次和平均|平均和单次)各/u,'$1分别').replace(/是(?:谁保持的|谁的)$/u,'是多少');
  const match=/^(.+?)(?:魔方)?(?:速拧)?(?:的)?(单次(?:和平均)?|平均(?:和单次)?)?(?:世界纪[录錄]|世界记[录錄]|WR)(?:的)?(单次和平均|平均和单次|单次|平均)?(?:分别|各)?(?:是多少(?:秒)?|是几秒|是什么|多少秒|呢)?$/iu.exec(body);
  if (!match || (match[2] && match[3])) return;
  const event=eventForLabel(match[1]);
  if (!event) return;
  const kind=match[2] ?? match[3];
  const metric=kind==='单次' ? 'single' as const : kind==='平均' ? 'average' as const : undefined;
  return {tool:'records' as const,event,region:'world',asOf,metric};
}

/** Resolve only fully consumed, current world-record requests. Walk adjacent
 * changes back to a self-contained request, never across a dated or local one. */
export function currentTimedRecord(question:string,history:History) {
  let event: (typeof WCA_TIMED_EVENT_ORDER)[number] | undefined;
  let kind: '单次' | '平均' | undefined;
  for (const message of [{role:'user',content:question},...history.slice().reverse()]) {
    if (message.role!=='user') continue;
    const original=message.content.normalize('NFKC').replace(/\s+/g,'').replace(/[。?!]+$/,'');
    const q=original.replace(/^(?:请问|请帮我查(?:一下)?|帮我查(?:一下)?|想知道|我想知道)?(?:现在|目前|当前)?/,'')
      .replace(/(?:现在|目前|当前)?(?:是多少秒?|多少秒?|是?几秒|是?由谁保持的?|是谁保持的?|是谁的|谁保持的?)?呢?$/,'');
    const world=/世界[纪记]录|WR/i.test(q);
    if (!world && !/^(?:再)?(?:那|改|换|看|只看|单次|平均)|呢$/.test(original)) return;
    const body=q.replace(/^(?:那)?(?:再)?(?:换成|换到|改成|改为|改看|只看|看看|换|看)?/,'')
      .replace(/(世界[纪记]录|WR)的?(单次|平均)$/i,'$2$1')
      .replace(/(?:世界[纪记]录|WR)$/i,'').replace(/的$/,'');
    const metric=/(单次|平均)$/.exec(body)?.[1];
    const label=body.replace(/(?:单次|平均)$/,'').replace(/的$/,'');
    if (!label && !metric) return;
    if (label) {
      const id=eventForLabel(label) ?? eventForLabel(label.replace(/(?:魔方)?(?:速拧)?$/,''));
      const timed=WCA_TIMED_EVENT_ORDER.find(value=>value===id);
      if (!timed) return;
      event??=timed;
    }
    if (metric) kind??=metric==='平均'?'平均':'单次';
    if (world) {
      if (!label || !metric || !event || !kind) return;
      return {event,metric:kind==='平均'?'average' as const:'single' as const,title:EVENT_DISPLAY_ZH[event]+kind+'世界纪录'};
    }
  }
}

export function publicLeaderboard(question: string, previous?:string): 'fourths'|'annual'|undefined {
  const q = question.normalize('NFKC').toLowerCase()
    .replace(/(?:只留|列到)第(?=[一二三四五六七八九十])/g,'前')
    .replace(/历史榜|最常/g,'最多').replace(/(?:一个自然年里|一年里)/g,'同一个自然年')
    .replace(/殿军|(?:拿|得|获)第四(?!名)|第四(?=次数)/g,'第四名');
  if (previous) {
    const countEdit = /(?:缩到|扩到|改为|改成)前[一二两三四五六七八九十\d]+(?:位|名|人)?|(?:extend|reduce|expand|limit) (?:the )?(?:table|list) to (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:competitors|rows)/;
    const qualifiers = q.replace(countEdit,'').replace(/榜单|名单|三列|都保留|仍保留/g,'')
      .replace(/\b(?:keep|that|annual|measure|same|ranking|and|please)\b/g,'').replace(/[\s\p{P}]/gu,'');
    if (countEdit.test(q) && !qualifiers) {
      const previousBoard = publicLeaderboard(previous);
      if (!/annual/.test(q) || previousBoard === 'annual') return previousBoard;
    }
  }
  const fourth = /第\s*[四4]\s*名|4th[- ]places?|fourth[- ]places?|finished fourth|most_4th_places/.test(q);
  const annual = /单年|同一(?:个)?(?:自然)?年|自然年|每人参赛最多的一年|单个自然年|一个自然年|一年(?:之内|内)|single (?:calendar )?year|one[- ](?:calendar )?year/.test(q);
  if (fourth === annual || !/最多|榜|most|leader|top|排名|biggest|排前|前[一二两三四五六七八九十]/.test(q)) return;
  const remaining = q
    .replace(/(?:直接)?(?:读取?|查阅)(?=本站|站内|统计榜)|英文(?=姓名|名字)/g,'')
    .replace(/(?:前|列到第)(\d{1,2}|[一二两三四五六七八九十]+)(?:位|名|人)/g,'')
    .replace(/每人参赛最多的一年|同一(?=单年)|拿来比|峰值|对应|哪[一二两三四五六七八九十]+位|我想查|都写上|各人只出现一次|各人|最多的一年|单人|只要第一位|再加到[一二两三四五六七八九十]+位|\bboth\b|\btotals\b/g,'')
    .replace(/每人只取最好的一年|各人只出现一次|多列一人|历史上|历史|他们/g,'')
    .replace(/(?:排)?前[一二两三四五六七八九十]+|只列|场次|单年里|你们|列到|附|有效(?=决赛)|把这份|各人|我想看|得(?=最多)|两名|八名|\bperson.s\b/g,'')
    .replace(/哪一年|哪年|能参加|想看|只看|接着|请扩成|多列|这个|这份|同一张|每场|每个项目|单独算|每人取|最好的一年|各人只出现一次|魔友|跑|查一下|一份|用刚才的|口径|请扩成|仍显示|单独|有没有并列|次数|和场数|还有|分别|累[计积]|按选手|叫做|里/g,'')
    .replace(/\b(?:which|six|seven|eight|nine|four|two|holds|biggest|one-year|competition|show|with|peak|total|for|by|counting|give)\b/g,' ')
    .replace(/most_4th_places|第\s*[四4]\s*名|前\s*(?:[一二两三四五六七八九十]+|\d{1,2})(?:名|位|人)?|top\s+(?:\d{1,2}|three|five|ten)\b/g,'')
    .replace(/同一场比赛|同一场|同场|不同项目|各自|各项目|全世界|全项目|所有项目|所有正式项目|所有比赛|分开计(?:算)?|各计一次|每人只取最好的一年|同一个自然年|同一自然年|同一年|同一个年|一年之内|一年内|单个自然年|一个自然年|自然年|单年|职业生涯|生涯|有史以来|历史上|世界上|全球|世界范围内|正式|有效成绩|累计|累积|合计|总共|wca|比赛结果|魔方比赛|比赛数|决赛|比赛|最多|多少|分别|每人|列出|请问|请列|请|读取|把|站内|本站|告诉我|帮我|给我|给|选手|运动员|姓名|名字|次数|场数|数量|年份|参赛|参加过|参加|场|获得|拿过|拿到|拿了|拿|取得|取|排行榜|统计榜|榜单|排名|记录|榜|哪些|谁|以及|分别是多少|不同|几次|几场|多少场|给出|查询|赛事|成绩|列|中|在|按|的|是|和|与|有|人|位|名/g,'')
    .replace(/\b(?:who|which|a|is|are|has|have|had|the|most|fourth|4th|place|places|finishes|in|finals|final|across|all|events|event|count|separately|each|competition|competitions|competitors|cubers|players|finished|won|career|careers|list|their|names|and|counts|single|one|calendar|year|years|attended|distinct|per|person|only|best|lifetime|official|historically|top)\b/g,'')
    .replace(/[\s\p{P}]/gu,'');
  if (remaining || /所有轮|所有比赛轮|非决赛|预赛|半决赛/.test(q)) return;
  if (annual && (!/比赛|参赛|赛事|competitions?/.test(q) || /决赛|决賽|finals?|有效成绩|valid results?/i.test(q))) return;
  if (fourth && /年份|哪一年|which year|calendar year/i.test(q)) return;
  return fourth ? 'fourths' : 'annual';
}

// A fixed global leaderboard cannot establish a ranking within a subset.
// Keep unrecognized ranking requests on the scoped analysis path even when
// the planner has guessed the name of the published file correctly.
export function needsScopedLeaderboard(question:string,kind:'fourths'|'annual') {
  if(publicLeaderboard(question)===kind)return false;
  const ranking=/最多|榜|前三|前五|排名|\b(?:top|rank(?:ing)?|most)\b/i.test(question);
  const topic=kind==='fourths' ? /第四名|第4名|fourth|4th/i : /参赛|比赛|competitions?|attend/i;
  return (ranking && topic.test(question))
    || /(?:19|20)\d{2}|仅限|只看|只算|指定|地区|现役|半决赛|预赛|全部轮|所有轮|各轮|单手|盲拧|[二三四五六七]阶|\b(?:only|semifinals?|preliminary|active events|all rounds|dnfs?|[2-7]x[2-7])\b/i.test(question);
}

// Only public data, one slot per endpoint. The shared operation has its own
// deadline; cancellation of one visitor never cancels another visitor's read.
export function publicReadCache<T>(ttl: number) {
  let value: { result:T; expires:number }|undefined;
  let pending: {work:Promise<T>;refresh:boolean}|undefined;
  return (load:()=>Promise<T>, refresh=false)=>{
    if (!refresh && value && value.expires>Date.now()) return Promise.resolve(value.result);
    if (pending && (!refresh || pending.refresh)) return pending.work;
    // An explicit recheck supersedes earlier reads. Late results may
    // satisfy their original subscriber but cannot overwrite newer data.
    value=undefined;
    const work=load().then(result=>{
      if (pending?.work===work && ttl>0) value={result,expires:Date.now()+ttl};
      return result;
    }).finally(()=>{if(pending?.work===work)pending=undefined;});
    pending={work,refresh};
    return work;
  };
}
export const cachedFourths=publicReadCache<unknown>(60_000);

export function worldsFinalRequest(question:string) {
  if (!/(?:三阶|3x3(?:x3)?)/i.test(question) || !/决赛|\bfinal\b/i.test(question)
    || !/第四名|第\s*4\s*名|fourth|4th/i.test(question) || !/铜牌|第三名|bronze|third/i.test(question)
    || !/平均|average/i.test(question)) return;
  // Fail closed on other events, qualifiers and additional tasks.
  const match=question.match(/(?:WC|WCA World Championship\s*|Worlds\s*)(20\d\d)\b|\b(20\d\d)\s*年?(?:WCA\s*)?(?:世锦赛|世界锦标赛|world(?:s| championship))/i)
    ?? question.match(/(?:世锦赛|世界锦标赛)\s*(20\d\d)/);
  if (!match) return;
  const residual=question.toLowerCase().replace(match[0].toLowerCase(),'')
    .replace(/按(?:比赛|实际|原)?顺序|五[把次]|5[把次]|逐把(?:成绩)?|每一?把|单次明细|不计入|被?剔除|最快(?:的)?(?:一把)?|最慢(?:的)?(?:一把)?|标出|标注|两[把人]|两位|各自|并给|给出|官方|wca|主页|链接|并|个人资料/gi,'')
    .replace(/\b(?:all|five|attempts?|solves?|in order|competition order|excluded|discarded|fastest|slowest|mark|give|both|profiles?|official|links?|list|each|their|to)\b/gi,'')
    .replace(/只看|三阶|魔方|决赛|谁|拿了|获得|第四名|第4名|第三名|铜牌|他|她|和|与|的|平均|成绩|分别|是多少|是|多少|相差|差距|差|几秒|秒|请问|请|列出|及|两者|名次|3x3(?:x3)?/gi,'')
    .replace(/\b(?:in|the|final|who|was|finished|fourth|4th|third|bronze|medalist|and|what|were|their|average|averages|times|how|many|seconds|apart|difference|gap|between|them|is)\b/gi,'').replace(/[\s\p{P}]/gu,'');
  if (residual || /单手|盲|最佳单次|预赛|半决赛|资格|女子|男子|少年|仅限|分别列出每|one.hand|blind|semifinal|women|men's|junior|qualif/i.test(question)) return;
  return 'WC'+(match[1]??match[2]);
}

export function introductoryF2lDrill(question:string,lang:Lang):string|undefined {
  const q=question.normalize('NFKC').toLowerCase();
  if(!/f2l/.test(q) || !/练习|drill|exercise/.test(q) || !/10\s*分钟|十分钟|10[- ]minute/.test(q))return;
  const extra=q.replace(/什么是|cfop|里的|f2l|给|刚学完|层先法|的人|一个|不用计时|不计时|今天|花|10\s*分钟|十分钟|就能做的|练习|新手|入门|请|解释|适合|的|和|并/g,'')
    .replace(/\b(?:what|is|in|give|me|a|an|beginner|untimed|10|minute|exercise|drill|for|someone|who|just|learned|the|layer|by|method|today|and)\b/gi,'').replace(/[\s\p{P}]/gu,'');
  if(extra)return;
  return lang==='zh'
    ? "F2L 是 CFOP 的前两层阶段。做好底层十字后，把一个底角和对应的中层棱块配成一对，一起放进它们的槽。白红绿角配红绿棱，两块共有的红、绿对应两侧中心。\n\n今天用约 10 分钟，只练一对，不记还原时间。\n1. 拿一个已还原的三阶，白色朝下、绿色朝前、红色朝右，先找到右前槽里的白红绿角和红绿棱。\n2. 做 R U R′，观察这两块到了哪里。慢做逆序 R U′ R′ 把它们送回槽，每步都看着同一对块。\n3. 重复几次，然后停下来，先指出角、棱和目标槽，再尝试插入。成功标准是两层侧面都与中心对色，白色十字也完整。"
    : "F2L means First Two Layers. After the cross, pair a bottom corner with its matching middle-layer edge and insert them together. The white-red-green corner pairs with the red-green edge.\n\nSpend about ten minutes on one pair without timing solves. Start solved with white down, green in front and red on the right. Find the pair in the front-right slot. Do R U R′ to take it out, then slowly undo it with R U′ R′ while following both pieces. Repeat, pointing to both pieces and their slot before inserting. Check that both side colors match their centers and your cross is intact.";
}

type YearRow={wca_id:string;name:string;year:number;competitions:number};
const cachedYears=publicReadCache<YearRow[]>(60_000);

async function bestYears() {
  return withTransaction(async run=>{
    await run('SET TRANSACTION READ ONLY');
    await run("SET LOCAL statement_timeout='6s'");
    // Imported primary key (wca_id,comp_id) already counts each competition
    // exactly once, including DNF-only participation. Never rank round counts.
    return run<YearRow>(
      `WITH totals AS (
         SELECT s.wca_id, extract(year FROM c.start_date)::int AS year, count(*)::int AS competitions
         FROM wca_fs_person_comp_solves s JOIN wca_competitions c ON c.id=s.comp_id
         WHERE c.start_date IS NOT NULL GROUP BY s.wca_id, year
       ), best AS (
         SELECT DISTINCT ON (wca_id) * FROM totals ORDER BY wca_id, competitions DESC, year
       ), leaders AS (
         SELECT * FROM best ORDER BY competitions DESC, wca_id LIMIT 20
       )
       SELECT l.*, p.name FROM leaders l JOIN wca_persons p USING (wca_id)
       ORDER BY competitions DESC, wca_id`);
  });
}

export async function annualAnswer(lang:Lang,limit:number):Promise<ToolResult> {
  let exportDate:string|undefined;
  const leaders=await cachedYears(async()=>{
    const rows=await bestYears();
    if (!rows.length) throw new Error('Attendance data unavailable');
    return rows;
  }).catch(async error=>{
    const snapshot=await localRankingSnapshot();
    if(!snapshot) throw error;
    exportDate=snapshot.importedAt.slice(0,10);
    return snapshot.annual;
  });
  const rows=leaders.slice(0,limit);
  const title={zh:'单年参赛次数',en:'Competitions in one calendar year'}[lang];
  const columns={zh:['选手','年份','不同比赛数'],en:['Competitor','Year','Distinct competitions']}[lang];
  const basis={zh:'按比赛开始年份统计有正式成绩的不同比赛，包括仅有 DNF 的参赛记录。每人取最高的一年，同次数取较早年份。',en:'Distinct competitions with official results, including DNF-only participation, by start year. Each person appears once, with the earliest of their best years.'}[lang];
  const datedBasis=exportDate ? basis+(lang==='zh' ? ' WCA 导出日期为 ' : ' WCA export date: ')+exportDate : basis;
  return {evidence:{rows,basis:datedBasis},factualSummary:datedBasis,
    sources:rows.map(r=>({id:'person:'+r.wca_id,title:r.name,href:'/wca/persons/'+r.wca_id,read:true,statistics:{basis}})),
    artifacts:[{kind:'table',title,columns,rows:rows.map(r=>[displayCuberName(r.name,lang==='zh'),String(r.year),String(r.competitions)]),links:rows.map(r=>'/wca/persons/'+r.wca_id)}]};
}
