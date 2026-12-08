import { fastestPbMetrics, fastestPbSummary } from './site_assistant_fastest_pb.js';
import type { AssistantMessage, AssistantReference } from '@cuberoot/shared/site-assistant';

export function displayedReply(history: AssistantMessage[], references: AssistantReference[] = []) {
  if (references.length) {
    const [ref] = references;
    if (references.length === 1 && ref.role === 'assistant' && ref.sourceStatus === 'complete') return ref.selectedText;
    return;
  }
  const previous = history.at(-1);
  if (previous?.role === 'assistant') return previous.content;
}

// Read the displayed cells only for requests about an existing reply. A quote
// is not evidence for a new ranking, a different year, or an updated result.
export function displayedTable(text: string) {
  const lines = text.trim().split(/\r?\n/);
  const grids: string[][][] = [];
  for (let i = 0; i < lines.length; i++) {
    const tsv = lines[i].startsWith('UI row\t');
    const markdown = /^\|.+\|$/.test(lines[i]) && /^\|(?:\s*:?-{3,}:?\s*\|)+$/.test(lines[i+1] ?? '');
    if (!tsv && !markdown) continue;
    const split = (line: string) => tsv ? line.split('\t') : line.slice(1,-1).split(/(?<!\\)\|/).map(cell => cell.trim());
    const headers = split(lines[i]);
    if (markdown) i++;
    const grid = [headers];
    while (i+1 < lines.length && (tsv ? /^\d+\t/.test(lines[i+1]) : /^\|.+\|$/.test(lines[i+1]))) {
      const cells = split(lines[++i]);
      if (cells.length !== headers.length || (tsv && Number(cells[0]) !== grid.length)) return;
      grid.push(cells);
    }
    if (grid.length > 1) grids.push(grid);
  }
  if (grids.length === 1 && !text.includes('[Earlier answer context truncated')) return grids[0];
}

function cellLabel(cell: string) {
  const label = cell.replace(/^\[([^\]]+)\]\(<[^>]+>\)$/, '$1')
    .replace(/\s+\((?:https?:\/\/[^\s)]+|\/[^\s)]+)\)$/, '').trim();
  return label.length <= 180 && !/[\[\]<>\n]/.test(label) ? label : '';
}

export function quotedTableReply(question: string, text: string): string | undefined {
  if (!/引用|表里|表中|上表|该表|这张[^。？，]{0,12}表|刚才|刚刚|上面|上一条|榜单|候选列表|那份|日历|行前提醒/.test(question)) return;
  const grid = displayedTable(text);
  if (!grid) return;
  const [headers, ...rows] = grid;
  const fastest = fastestPbMetrics(question);
  if (fastest && !/我|\bmy\b/i.test(question)) return fastestPbSummary(headers, rows, fastest, 'zh');
  const at = (row: string[], heading: string) => cellLabel(row[headers.indexOf(heading)] ?? '');
  // Leave extra questions and freshness requests to the regular planner.
  const task = question.replace(/(?:别|不要|不用|无需|省略)(?:再)?(?:重复第[一二三四五六七八九十0-9]+名|写编号|编号|查他的成绩|加报名状态)/g, '')
    .replace(/我还没选定/g,'');
  // Only handle the fields the reader can actually supply. A second request
  // such as listing competitions or giving the runner-up's age needs the planner.
  const fields = task.replace(/候选(?:选手)?列表|选手名单|引用|仅依据|根据|依据|榜单|上表|表里|表中|上面|刚才|刚刚|上一条|这张表|该表|这份表|这场|这位|那位|我|里的|请|只写|只看|只要|仅要|给我|告诉|分别|是什么|是谁|写出|说说|列出|一下|选手|两位|他们|名字|姓名|的|和|与|及|也|先|[\p{P}\s]/gu,'');
  if (/最新|今年|去年|重新|为什么|原因|分析|趋势|报名|还有|另外|并且|同时|训练|国籍|积分|世界排名|比赛次数|成绩单|只给数字|JSON|英文回答/i.test(task)) return;
  const scoreHeading = headers.find(h => /^(?:成绩|用时)(?:[（(]秒[）)])?$/.test(h));
  if (headers.includes('选手') && headers.includes('名次') && scoreHeading &&
      /亚军|第\s*[二2]\s*[名行]/.test(task) && /用时|秒数|成绩/.test(task)) {
    // A year or event in a reference must not change the table's scope.
    const season = /(?:19|20)\d{2}/g;
    const events = /三阶单手|[二三四五六七]阶/g;
    const qualifiers = [...task.matchAll(season),...task.matchAll(events),...task.matchAll(/中国|美国|单次|平均/g)];
    if (qualifiers.every(m=>text.includes(m[0]))) {
      const rest = task.replace(season,'').replace(events,'').replace(/中国|美国|单次|平均|年末|年|实际亚军|显示的第二行|第\s*[二2]\s*[行名]|第二行|亚军|这张|那份|上面|上表|刚才|从|中|的|表|我只取|请给|念一下|摘出|只要这一条|别把另一人写进来|不要复述整表|名字|姓名|谁|用时|成绩|多少|秒数|和|[\p{P}\s]/gu,'');
      const byRank = /亚军|第\s*[二2]\s*名/.test(task);
      const byRow = /第\s*[二2]\s*行/.test(task);
      if (!rest && byRank !== byRow) {
        const found = byRank ? rows.filter(r=>at(r,'名次')==='2') : rows.slice(1,2);
        if (found.length===1 && at(found[0],'选手') && at(found[0],scoreHeading))
          return at(found[0],'选手')+'，'+at(found[0],scoreHeading)+(/秒/.test(scoreHeading)?' 秒。':'。');
      }
    }
  }
  if (headers.includes('选手')) {
    const order = [...task.matchAll(/第\s*([一二三四五六七八九十]|\d{1,3})\s*(名|位|行|个)/g)];
    if (order.length === 1 && /姓名|名字|是谁/.test(task) &&
        !fields.replace(/第(?:[一二三四五六七八九十]|\d{1,3})(?:名|位|行|个)|编号|WCAID|成绩|用时/giu,'')) {
      const [,n,unit] = order[0];
      const index = Number(n) || '一二三四五六七八九十'.indexOf(n)+1;
      if (unit === '名' && !headers.includes('名次')) return;
      const matched = unit === '名'
        ? rows.filter(r => Number(at(r,'名次')) === index) : rows.slice(index-1,index);
      if (matched.length !== 1) return;
      const row = matched[0], name = at(row,'选手');
      if (!name) return;
      const wantsId = /编号|WCA\s*ID/i.test(task), wantsScore = /成绩|用时/.test(task);
      if (wantsId && !wantsScore) {
        const id = at(row,'WCA ID') || row[headers.indexOf('选手')].match(/\/persons\/(\d{4}[A-Z]{4}\d{2})(?=[)>])/i)?.[1];
        if (id && /^\d{4}[A-Z]{4}\d{2}$/.test(id)) return name+'，'+id+'。';
      }
      const value = at(row,'成绩');
      if (wantsScore && !wantsId && value) return name+'，'+value+'。';
    }
    if (rows.length === 2 && /相差|差值|快多少/.test(task) && /更快|领先|谁快/.test(task) &&
        !fields.replace(/对比|比较|算出|相差|差值|快多少|多少秒|几秒|更快|领先|谁快|结论|秒/gu,'')) {
      const scores = rows.map(r=>at(r,'最快轮次平均（秒）'));
      const names = rows.map(r=>at(r,'选手'));
      if (names.every(Boolean) && scores.every(s=>/^\d+(?:\.\d{1,2})?$/.test(s))) {
        const [a,b] = scores.map(s=>Math.round(Number(s)*100));
        return a===b ? '两人的最佳平均相同，相差 0 秒。' : names[Number(b<a)]+'更快，相差 '+(Math.abs(a-b)/100)+' 秒。';
      }
    }
  }
  if (rows.length === 1 && /日历|行前提醒/.test(question) && /开赛日|哪天开赛|首日/.test(question)) {
    const row=rows[0], event=at(row,'比赛'), city=at(row,'城市');
    const id=row.join(' ').match(/\/wca\/comp\/([a-z0-9]+)/i)?.[1];
    const start=at(row,'日期').match(/^(\d{4}-\d{2}-\d{2})(?:$|[~～至])/u)?.[1];
    const rest=question.replace(/\s+/g,'').toLowerCase().replace(id?.toLowerCase() || '\0','')
      .replace(event || '\0','').replace(/不用说怎么操作日历|就用刚刚那条|替我拟|我要发|给一句|(?:可|能)贴进|改写为|保留|一句|一行|带|都写上|日历标题|行前提醒|日历|举办地|开赛日|哪天开赛|首日|什么比赛|比赛名|赛名|城市|在哪里|文字|就行|那场|和|及|的|把|[\p{P}]/gu,'');
    if (id && event && city && start && !rest) return start+' 开赛 · '+event+'（'+city+'）。';
  }
  if (rows.length === 1 && /日历|提醒文案/.test(task) && /一句|文案|写成|做成/.test(task) &&
      /开赛|开始|首日/.test(task) && /举办地|地点|城市/.test(task) && !/截止|结束|赛程|项目|地址|几点|设置|添加到/.test(task)) {
    const row = rows[0], event = at(row,'比赛'), place = at(row,'城市');
    const date = at(row,'日期').match(/^(\d{4}-\d{2}-\d{2})(?:$|[~～至])/u)?.[1];
    if (!fields.replace(/把|比赛|赛事|做成|写成|一条|日历|提醒文案|提醒|一句话|文案|保留|开赛日期|开始日期|首日|举办地|地点|城市/gu,'') && event && place && date) return event+'将于 '+date+' 开赛（'+place+'）。';
  }
}

export function bilingualCardTerm(question: string) {
  if (!/一行|单行|不换行/.test(question) || !/英文|英语名/.test(question) || !/中文名|中文词头/.test(question) ||
      !/释义|解释|定义|意思/.test(question) || /例子|举例|区别|比较|以及它|用法|音标/.test(question)) return;
  const terms = question.match(/[A-Za-z][A-Za-z0-9'’ -]*(?:[A-Za-z0-9])?/g)?.map(s=>s.trim()).filter(Boolean);
  if (terms?.length !== 1) return;
  const extra = question.replace(terms[0],'')
    .replace(/英文词头|中文词头|英文在前|中文名居中|最后|整条只占|压成|我来粘贴|我要直接粘贴|三个都留|这张卡|这张|这条|想存进|卡组|要背下来|给我一条|不换行的|依次是|意思|我在整理|我想整理|请|帮我|双语|术语|词卡|把|将|刚才讲的|刚才的|上面提到的|整理成|写成|做成|列成|一行|单行|英文名(?:称)?|英语名(?:称)?|中文名(?:称)?|一句(?:话)?|中文|释义|解释|定义|只要|只给|和|与|及|[\p{P}\s]/gu,'');
  if (!extra) return terms[0];
}

// Preserve the visitor's own ranking labels and row order when transcribing a
// pasted result. The header explicitly specifies seconds, so no event-specific
// WCA result conversion or fresh ranking is implied.
export function transcribeRanking(question: string) {
  if (!/(?:原(?:始|来)?|抄(?:写)?的|提供的|列出的|给(?:出)?的)顺序/.test(question) || !/表/.test(question)) return;
  const input = /[（(](?:名次|排名)[、，,](?:选手|姓名)[、，,](?:成绩秒|成绩[（(]秒[）)])[）)]\s*[：:]\s*(.+?)[。\n]\s*(.*)$/su.exec(question);
  if (!input || !input[2] || input[2].replace(/按名次|请|照|按照|按|我|抄的|抄写的|提供的|列出的|给出的|给的|原始|原来|原|顺序|做成?|整理成|三列|表格?|别|不要|重排|排序|[\p{P}\s]/gu,'') ||
      /核实|核对|更新|查一下|是否正确|重新查询/.test(question.slice(0,input.index))) return;
  const rows: string[][] = [];
  for (const item of input[1].split(/[;；\n]/)) {
    const match = /^\s*([1-9]\d{0,4})[、，,]\s*([\p{L}\p{M} .'’·-]{1,90}?)[、，,]\s*(\d+(?:\.\d{1,2})?)\s*$/u.exec(item);
    if (!match || !match[2].trim()) return;
    rows.push(match.slice(1));
  }
  if (rows.length) return {kind:'table' as const,title:[question.slice(0,input.index).match(/(?:19|20)\d{2}年(?:末|底)?[\p{Script=Han}]{0,18}?(?:三阶单手|[二三四五六七]阶)(?:单次|平均)/u)?.[0], '按原顺序整理的成绩'].filter(Boolean).join(' · '),columns:['名次','选手','成绩（秒）'],rows};
}
