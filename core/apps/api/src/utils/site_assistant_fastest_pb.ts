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
