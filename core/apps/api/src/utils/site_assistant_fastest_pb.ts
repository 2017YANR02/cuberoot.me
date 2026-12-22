import type {AssistantObservation} from './site_assistant_context.js';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { parseTimeToken } from '@cuberoot/shared/timer/average-calculator';

type Metric = 'single' | 'average';
function asksAboutSelf(text: string) {
  return /我|\bmy\b/i.test(text.replace(/告诉我|帮我|给我|为我/g, ''));
}

export function ownRecordOverview(question: string) {
  return /^(?:请\s*)?(?:(?:帮我|为我|给我)\s*)?(?:(?:查看|查询|展示|显示|看看|看一下|查一下)\s*)?我的\s*(?:WCA\s*成绩|官方(?:个人)?(?:最佳|最好)?成绩|个人(?:最佳|最好)成绩|(?:WCA\s*)?(?:PB|PR))[。？！!?\s]*$|^(?:please\s+)?(?:show|view|check|look up|list)\s+my\s+(?:WCA\s+(?:results|records|personal bests)|official\s+personal bests)[.!?\s]*$/i.test(question.trim());
}

export function fastestPbMetrics(question: string): Metric[] | undefined {
  const q = question.normalize('NFKC').trim();
  if (!/最快|最短|\bfastest\b|\bquickest\b/i.test(q)) return;
  // Consume the entire request. A named event, season, training log, rank or
  // second task cannot be answered from all-time official personal bests.
  const rest = q.replace(/个人最佳|个人纪录|个人|到目前为止|迄今|目前|现在|官方|所有|全部|各个|各项|哪个|哪一|哪项|哪种|哪一个|什么|这个|里面|表里|表中|上表|表格|这张表|这份表|刚才的表|项目|魔方|用时|时间|成绩|最快|最短|单次|平均|分别|多少|几秒|请问|告诉我|帮我查|查一下|看一下|请|我|自己|本人|我的|是|哪|个|的|和|与|中|里|有|了|呢|在|秒|一次|一把|还原|求|想知道|告诉|当中|当|最好|\b(?:what's|wca|pbs?|prs?|what|which|is|are|was|my|the|fastest|quickest|official|personal|best|times?|results?|singles?|averages?|events?|across|all|in|of|and|table|this|from)\b|[\s，,、。.!?？']/gi, '');
  if (rest) return;
  const average = /平均|\baverages?\b/i.test(q);
  if (average && /单次|\bsingles?\b/i.test(q)) return ['single','average'];
  return [average ? 'average' : 'single'];
}

export function ownFastestPbMetrics(question: string, history: readonly {role:string; content:string}[]) {
  if (asksAboutSelf(question)) return fastestPbMetrics(question);
  const previous = history.filter(m => m.role === 'user').at(-1)?.content ?? '';
  if (!asksAboutSelf(previous) || !(fastestPbMetrics(previous) || ownRecordOverview(previous))) return;
  const change = question.trim().match(/^(?:那|改看|换成|what about (?:the )?)?\s*(平均|单次|average|single)\s*(?:呢)?[?？。!！]*$/i);
  if (change && fastestPbMetrics(previous)) return [/平均|average/i.test(change[1]) ? 'average' : 'single'] as Metric[];
  return fastestPbMetrics(question);
}

const timedLabels = new Set(WCA_EVENT_ORDER.filter(id => !['333fm','333mbf','333mbo'].includes(id))
  .flatMap(id => [EVENT_DISPLAY_ZH[id], EVENT_DISPLAY_EN[id]]));
const otherLabels = new Set(['333fm','333mbf','333mbo'].flatMap(id => [EVENT_DISPLAY_ZH[id], EVENT_DISPLAY_EN[id]]));

export function fastestPbSummary(columns: readonly string[], rows: readonly string[][], metrics: Metric[], lang: 'zh' | 'en') {
  const eventColumn = columns.findIndex(c => c === '项目' || c === 'Event');
  if (eventColumn < 0) return;
  const lines: string[] = [];
  for (const metric of metrics) {
    const zh = metric === 'single' ? '单次' : '平均';
    const column = columns.findIndex(c => c === zh || c.toLowerCase() === metric);
    if (column < 0) return;
    let minimum = Infinity;
    let formatted = '';
    const winners: string[] = [];
    for (const row of rows) {
      const event = row[eventColumn];
      if (otherLabels.has(event)) continue;
      if (!timedLabels.has(event)) return;
      const cell = row[column];
      if (/^(?:—|DNF|DNS)$/.test(cell)) continue;
      if (!/^(?:\d+:){0,2}\d+\.\d{2}$/.test(cell)) return;
      const value = parseTimeToken(cell);
      if (value === null || value <= 0) return;
      if (value > minimum) continue;
      if (value < minimum) {
        minimum = value;
        formatted = cell;
        winners.length = 0;
      }
      winners.push(event);
    }
    if (!winners.length) {
      lines.push(lang === 'zh' ? `表中没有有效的计时项目${zh}成绩。` : `The table contains no valid timed ${metric}.`);
      continue;
    }
    const unit = formatted.includes(':') ? '' : lang === 'zh' ? ' 秒' : ' seconds';
    lines.push(lang === 'zh'
      ? `${winners.join('、')}${winners.length > 1 ? '并列' : ''}${zh}最快，${formatted}${unit}。`
      : `${winners.join(' and ')} ${winners.length > 1 ? 'tie for' : 'has'} the fastest ${metric} at ${formatted}${unit}.`);
  }
  return lines.join(' ');
}

// Bind assertions to the same event, person and metric used to build the
// table. Never validate a result by looking for a matching number anywhere.
const eventAliases=new Map<string,string>();
for(const event of WCA_EVENT_ORDER){
  for(const label of [EVENT_DISPLAY_ZH[event],EVENT_DISPLAY_EN[event]]){
    if(label)eventAliases.set(label.toLowerCase(),event);
  }
  if(/^([2-7])\1\1$/.test(event)){
    for(const sep of ['x','×'])eventAliases.set(event[0]+sep+event[0],event);
  }
}
const eventPattern=[...eventAliases.keys()].sort((a,b)=>b.length-a.length)
  .map(label=>label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
const eventCodes=new RegExp('('+eventPattern+')\\s*[(](222|333|444|555|666|777)[)]','gi');
const metricClaims=new RegExp('('+eventPattern+')\\s*(?:[(]([2-7]{3})[)])?(?:的|个人|最佳|最好|最快|官方|PB|PR|best|personal|\\s){0,20}(单次|平均|single|average)'+
  '\\s*(?:成绩|用时|个人最佳|PB|PR)?\\s*(世界排名|全国排名|国内排名|中国排名|world rank|national rank)?\\s*(?:为|是|[:=]|is|was)?\\s*(?:第|#)?\\s*((?:\\d+:){0,2}\\d+(?:\\.\\d+)?)\\s*(秒|s\\b|seconds?\\b|名|位)?','gi');

export function personalRecordClaimIssue(answer:string,selected:string[],observations:AssistantObservation[]) {
  const cited=new Set(selected);
  const profiles=observations.flatMap(({call,result})=>{
    if(call.tool!=='person' || call.progress || !result.sources.some(s=>s.read && cited.has(s.id)))return [];
    const data=result.evidence as {personalRecords?:Record<string,unknown>[];name?:string;rankScope?:string;country?:string};
    if(!Array.isArray(data?.personalRecords))return [];
    return [{id:call.wcaId,name:data.name,region:data.rankScope==='national' ? data.country ?? 'national' : data.rankScope,records:data.personalRecords}];
  });
  if(!profiles.length)return;
  for(const clause of answer.normalize('NFKC').replace(/[*_`]/g,'').split(/[。！？；;，,\n]|\.\s/)){
    for(const [,label,code] of clause.matchAll(eventCodes)){
      if(code!==eventAliases.get(label.toLowerCase()))return 'profile_event_conflict';
    }
    const named=profiles.filter(p=>clause.includes(p.id) || p.name && clause.includes(p.name));
    const possible=named.length?named:profiles;
    if(new Set(possible.map(p=>p.id)).size!==1)continue;
    for(const [,label,code,metric,rank,value,unit] of clause.matchAll(metricClaims)){
      const event=eventAliases.get(label.toLowerCase())!;
      if(code && code!==event)return 'profile_event_conflict';
      if(['333fm','333mbf','333mbo'].includes(event))continue;
      const field=/^(?:单次|single)$/i.test(metric)?'single':'average';
      const rows=possible.flatMap(p=>p.records.filter(r=>r.event===event).map(r=>({row:r,region:p.region})));
      if(!rows.length)continue;
      if(rank){
        const world=/世界|world/i.test(rank);
        const candidates=rows.filter(({region})=>rank==='中国排名' ? region==='CN'
          : world ? region==='world' : region && region!=='world');
        if(!candidates.length)return 'profile_rank_scope';
        if(!candidates.some(r=>Number(r.row[field+'Rank'])===Number(value)))return 'profile_rank_conflict';
      }else if((unit && !/名|位/.test(unit)) || value.includes(':')){
        // Whole seconds in prose are not compact timer input.
        const time=parseTimeToken(/[.:]/.test(value)?value:value+'.00');
        const known=rows.filter(r=>field in r.row);
        if(known.length && !known.some(r=>time!==null && time>0 && parseTimeToken(String(r.row[field]))===time))return 'profile_time_conflict';
      }
    }
  }
}
