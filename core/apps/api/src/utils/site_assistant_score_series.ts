// Compute statistics directly for explicitly labelled series of solve times.
// The rows belong to the visitor's example, so a personal or WCA lookup would
// answer a different question.
import type { AssistantMessage } from '@cuberoot/shared/site-assistant';

interface Row { name: string; times: number[] }
const number = String.raw`\d+(?:\.\d+)?`;
const series = new RegExp(`([\\p{Script=Han}]{1,20})\\s*[:：]?\\s*(${number}(?:\\s*、\\s*${number})+)`, 'gu');
const display = (n: number) => String(Number(n.toFixed(6)));

function readRows(text: string): Row[] {
  const rows: Row[] = [];
  for (const match of text.matchAll(series)) {
    const name = match[1].replace(/^.*(?:记了|记录了|分别为|记为|记下|的是|记的是)/, '').replace(/(?:三阶|二阶)?(?:单次)?(?:是|为)?$/, '').trim();
    if (!name || rows.some(row => row.name === name)) return [];
    rows.push({ name, times: match[2].split('、').map(Number) });
  }
  return rows;
}
export function scoreSeriesAnswer(question: string, history: AssistantMessage[]): string | undefined {
  const turns = history.filter(m => m.role === 'user').map(m => m.content).concat(question);
  const index = turns.map(t => readRows(t).length).lastIndexOf(2);
  if (index < 0 || !/秒/.test(turns[index])) return;
  const rows = readRows(turns[index]);
  const initial = rows.map(r => ({ ...r, times: [...r.times] }));
  const edits = turns.slice(index + 1);
  // Unrecognised edits must go back to the contextual answer path.
  for (const turn of edits) {
    // References to the versions before/after a correction do not edit a row.
    if (!/改为|改成|抄错|更正(?![前后])/.test(turn)) continue;
    const row = rows.filter(r => turn.includes(r.name));
    const values = turn.match(new RegExp(number, 'g'))?.map(Number) ?? [];
    if (row.length !== 1) return;
    const times = row[0].times;
    const pos = /最后那?一?把|末把/.test(turn) ? times.length - 1
      : values.length === 2 && times.filter(t => t === values[0]).length === 1 ? times.indexOf(values[0]) : -1;
    if (pos < 0 || !values.length) return;
    times[pos] = values.at(-1)!;
  }
  const brief = /(?:只|仅)(?:写|填|给|发|要|报)(?:整数|数字|数值|数)/.test(question);
  const threshold = turns[index].match(/(?:低于|小于|sub\s*-?)\s*(\d+(?:\.\d+)?)/i);
  if (threshold && !edits.some(t => /含等|等于也|不超过|大于/.test(t))) {
    const limit = Number(threshold[1]);
    const byPerson = /人数|人头|不同选手|每人最多|几人|几位|多少人|多少位/;
    const bySolve = /把数|成绩数|几把|多少把/;
    const selectedUnit = turns.slice(index).reverse().find(t => byPerson.test(t) || bySolve.test(t));
    if (!selectedUnit || (byPerson.test(selectedUnit) && bySolve.test(selectedUnit))) return;
    if (edits.some(t => /低于|小于|sub\s*-?\d|门槛|阈值|至少\s*[2-9两二]|新增|补录|删掉/i.test(t))) return;
    const people = byPerson.test(selectedUnit);
    const count = (data: Row[]) => people ? data.filter(r => r.times.some(t => t < limit)).length : data.flatMap(r => r.times).filter(t => t < limit).length;
    if (/另外|为什么|分别|列出|哪些|以及|并且|并给|顺便/.test(question)) return;
    if (/减去|减掉/.test(question)) {
      const parts = question.split(/减去|减掉/);
      if (parts.length !== 2) return;
      const version = (part: string) => {
        const before = /原先|原版|原来|更正前|修改前/.test(part);
        const after = /现在|这次|更正后|修改后/.test(part);
        if (before !== after) return count(before ? initial : rows);
      };
      const left = version(parts[0]), right = version(parts[1]);
      return left !== undefined && right !== undefined ? display(left - right) : undefined;
    }
    if (/多少|几把|几人|几位|计|共|人头|人数|按把数/.test(question)) {
      const n = count(rows);
      return brief ? display(n) : people ? `共有 ${n} 位选手至少有一把低于 ${limit} 秒。` : `共有 ${n} 把成绩低于 ${limit} 秒。`;
    }
  }
  const byAverage = /平均|均值/.test(question) || /沿用|刚选/.test(question) && edits.some(t => /算术平均/.test(t));
  const bySingle = /只看单把|最好单次|最佳单次/.test(question);
  if (!byAverage && !bySingle) return;
  if (/中位|稳定|分别排名|另外|并且|排名前|去掉/.test(question)) return;
  const values = rows.map(r => byAverage ? r.times.reduce((a, b) => a + b, 0) / r.times.length : Math.min(...r.times));
  if (/差多少|相差/.test(question)) {
    const diff = display(Math.abs(values[0] - values[1]));
    return brief ? diff : `相差 ${diff} 秒。`;
  }
  if (!/比较|占优|谁|沿用|算术平均来比/.test(question)) return;
  const comparison = values[0] === values[1] ? '两人持平' : rows[values[0] < values[1] ? 0 : 1].name + '更快';
  return rows.map((r, i) => r.name + '的' + (byAverage ? '算术平均' : '最好单次') + '是 ' + display(values[i]) + ' 秒').join('，') + '。' + comparison + '。';
}

// Compare named same-day intervals in integer minutes; preserve either endpoint
// when the visitor changes the other. Overnight or unspecified intervals fall through.
export function scheduleIntervalAnswer(question: string, history: AssistantMessage[]): string | undefined {
  const turns = history.filter(m => m.role === 'user').map(m => m.content).concat(question);
  const time = String.raw`([01]?\d|2[0-3])[:：]([0-5]\d)`;
  const intervals = new RegExp(`([\\p{Script=Han}]{1,4}场)(?:[二三四五六七]阶)?\\s*${time}\\s*开始[，, ]*${time}\\s*结束`, 'gu');
  const start = turns.map(t => [...t.matchAll(intervals)]).map(a => a.length).lastIndexOf(2);
  if (start < 0 || !/同一天|同日/.test(turns[start])) return;
  const items = [...turns[start].matchAll(intervals)].map(m => ({ name: m[1].replace(/^同一天|^同日/, ''), start: Number(m[2]) * 60 + Number(m[3]), end: Number(m[4]) * 60 + Number(m[5]) }));
  for (const turn of turns.slice(start + 1)) {
    if (!/改|更正|推迟|提前/.test(turn)) continue;
    const edit = new RegExp(`([\\p{Script=Han}]{1,4})(?:的)?(开始|结束)(?:时间)?(?:改为|改成|更正为)\\s*${time}`, 'u').exec(turn);
    if (!edit) return;
    const subject = edit[1].replace(/的$/, '');
    const row = items.find(r => r.name === subject || r.name.replace(/场$/, '') === subject);
    if (!row) return;
    row[edit[2] === '开始' ? 'start' : 'end'] = Number(edit[3]) * 60 + Number(edit[4]);
  }
  const [a, b] = items, durations = items.map(r => r.end - r.start);
  if (durations.some(n => n < 0) || /另外|还要|同时给|几点到/.test(question)) return;
  if (/时长差|差多少分钟/.test(question)) {
    const n = Math.abs(durations[0] - durations[1]);
    return /只|仅/.test(question) ? String(n) : `相差 ${n} 分钟。`;
  }
  if (/时长|持续时间|较短|开始得早/.test(question)) {
    if (/较短|哪个短/.test(question)) {
      if (durations[0] === durations[1]) return `两场均为 ${durations[0]} 分钟。`;
      const i = durations[0] < durations[1] ? 0 : 1;
      return `${items[i].name}较短，为 ${durations[i]} 分钟。`;
    }
    if (/开始得早/.test(question)) return a.start === b.start ? '两场同时开始。' : (a.start < b.start ? a : b).name + '开始得早。';
    return items.map((r, i) => r.name + '持续 ' + durations[i] + ' 分钟').join('，') + '。';
  }
}

export function teamNamesakeAnswer(question: string, history: AssistantMessage[]): string | undefined {
  const turns = history.filter(m => m.role === 'user').map(m => m.content).concat(question);
  const sheetIndex = turns.map(t => /两个[“「]|同名/.test(t) && /纸面|纸上|记分卡|算例/.test(t)).lastIndexOf(true);
  if (sheetIndex < 0) return;
  const sheet = turns[sheetIndex];
  const namesake = sheet.match(/[“「]([^”」]{1,12})[”」]/)?.[1];
  if (!namesake) return;
  const entries = [...sheet.matchAll(/([\p{Script=Han}]{1,4}队)(?:[二三四五六七]阶)?\s*(\d+(?:\.\d+)?)\s*秒/gu)];
  if (entries.length !== 2 || entries[0][1] === entries[1][1]) return;
  const rows = entries.map(m => ({ name: m[1], time: Number(m[2]) }));
  let awaiting: number | undefined;
  for (const turn of turns.slice(sheetIndex + 1)) {
    const asserted = turn.match(/(?:改成|改为|更正为)\s*(\d+(?:\.\d+)?)/);
    const teams = rows.filter(row => turn.includes(row.name));
    if (asserted && turn.includes(namesake) && teams.length === 0) { awaiting = Number(asserted[1]); continue; }
    if (awaiting !== undefined && teams.length === 1) {
      teams[0].time = awaiting;
      awaiting = undefined;
    } else if (asserted && teams.length === 1) teams[0].time = Number(asserted[1]);
    else if (/较慢|较快/.test(turn)) {
      const delta = turn.match(/(减|加)\s*(\d+(?:\.\d+)?)/);
      if (!delta || rows[0].time === rows[1].time) return;
      const slower = rows[0].time > rows[1].time ? 0 : 1;
      rows[turn.includes('较慢') ? slower : 1 - slower].time += Number(delta[2]) * (delta[1] === '减' ? -1 : 1);
    } else if (/改成|更正为|换成/.test(turn)) return;
  }
  if (awaiting !== undefined) return;
  if (/总秒数|合计|总用时/.test(question)) return display(rows[0].time + rows[1].time) + (/只|仅/.test(question) ? '' : ' 秒');
  if (/领先|谁更快/.test(question)) {
    const diff = display(Math.abs(rows[0].time - rows[1].time));
    return diff === '0' ? '两队并列，差 0 秒。' : rows[rows[0].time < rows[1].time ? 0 : 1].name + '领先，相差 ' + diff + ' 秒。';
  }
  if (question !== sheet && rows.some(r => question.includes(r.name)) && !/怎么|为什么|另外/.test(question))
    return rows.map(r => r.name + namesake + ' ' + display(r.time) + ' 秒').join('，') + '。';
}

export function originalListRow(question: string, history: AssistantMessage[]): string | undefined {
  const index = /(?:原表|纸面|从上往下|从上到下|原始顺序).{0,10}第([一二三四五六七八九1-9])行/.exec(question);
  if (!index || /改|更正|重新|差|为什么|并且|另外/.test(question)) return;
  const number = Number(index[1]) || '零一二三四五六七八九'.indexOf(index[1]);
  const earlier = history.filter(m => m.role === 'user').map(m => m.content);
  for (const turn of earlier.reverse()) {
    if (/更正|改成|改为|删去|移项|移出/.test(turn)) return;
    const list = /(?:名单顺序|原表顺序|原始顺序)(?:是|为)?[：:]([^。；;]+)/.exec(turn);
    if (!list) continue;
    const rows = [...list[1].matchAll(/(?:^|[，,、])\s*([\p{L}]{1,20})\s+(\d+(?:\.\d+)?)(?=\s*(?:秒|[，,、]|$))/gu)];
    const row = rows[number - 1];
    if (row && /秒/.test(turn)) return row[1] + '，' + row[2] + ' 秒。';
    return;
  }
}

// A discount conditional on entering both events is not applied to a single
// entry. Derive both totals from the latest stated prices, not a previous reply.
export function entryFeeDifference(question: string, history: AssistantMessage[]): string | undefined {
  if (!/(?:比.*(?:两项|两个).*少付|(?:双项|两项).*贵|差多少元)/.test(question) ||
      !/只(?:写|给|填)(?:数字|数值|整数)/.test(question)) return;
  const turns = history.filter(m => m.role === 'user').map(m => m.content);
  const source = turns.map(t => /报名费/.test(t) && /(?:都报|同报|一起报|同时报).{0,4}(?:减|优惠)/.test(t)).lastIndexOf(true);
  if (source < 0) return;
  const prices = new Map(Array.from(turns[source].matchAll(/([二三四五六七]阶)\s*(\d+(?:\.\d+)?)\s*元/g), m => [m[1], Number(m[2])]));
  const discount = /(?:都报|同报|一起报|同时报)(?:时|可|立)?(?:减|优惠)\s*(\d+(?:\.\d+)?)\s*元/.exec(turns[source]);
  if (prices.size !== 2 || !discount) return;
  let selected: string | undefined;
  for (const turn of turns.slice(source + 1)) {
    if (/改|更正|取消|撤销|调整/.test(turn)) {
      const edit = /([二三四五六七]阶)(?:的)?(?:报名费|价格|费用)?(?:改成|改为|更正为)\s*(\d+(?:\.\d+)?)/.exec(turn);
      if (!edit || !prices.has(edit[1]) || /取消|撤销|折扣改|优惠改/.test(turn)) return;
      prices.set(edit[1], Number(edit[2]));
    }
    const single = /只(?:参加|报|报名)([二三四五六七]阶)/.exec(turn);
    if (single) selected = single[1];
  }
  if (selected && prices.has(selected)) {
    const together = [...prices.values()].reduce((a,b)=>a+b,0)-Number(discount[1]);
    if (together >= prices.get(selected)!) return display(together - prices.get(selected)!);
  }
}

export function thresholdListAnswer(question: string, history: AssistantMessage[]): string | undefined {
  if (/谁|选手|人头|人数|分别|列出|名单|为什么|边界|怎么|另算|并且|还要/.test(question)) return;
  const turns = history.filter(m => m.role === 'user').map(m => m.content).concat(question);
  const list = /(\d+(?:\.\d+)?(?:\s*、\s*\d+(?:\.\d+)?){1,})\s*秒/g;
  const begin = turns.map(t => /sub\s*-?\s*\d|(?:低于|不超过)\s*\d/i.test(t) && [...t.matchAll(list)].length === 1).lastIndexOf(true);
  if (begin < 0) return;
  const initial = turns[begin];
  const match = [...initial.matchAll(list)][0];
  if (/[\d、]/.test(initial.slice(0,match.index))) return;
  const values = match[1].split('、').map(Number);
  let limit: number | undefined;
  let inclusive = false;
  for (const turn of turns.slice(begin)) {
    if (/剔除|删|新增|追加|不计|大于|至少|以上/.test(turn)) return;
    if (/更正|改为|改成/.test(turn)) {
      const edit = /(\d+(?:\.\d+)?)\s*(?:秒)?\s*(?:更正为|改为|改成)\s*(\d+(?:\.\d+)?)/.exec(turn);
      if (!edit || values.filter(n => n === Number(edit[1])).length !== 1) return;
      values[values.indexOf(Number(edit[1]))] = Number(edit[2]);
    }
    const boundary = /(?:sub\s*-?|低于|不超过|小于(?:等于)?)\s*(\d+(?:\.\d+)?)/i.exec(turn);
    if (boundary) {
      limit = Number(boundary[1]);
      inclusive = /不超过|小于等于/.test(boundary[0]);
    }
    if (/含等号|包含等于|等于.{0,8}也算/.test(turn)) inclusive = true;
    if (/严格小于|严格低于|严格\s*sub/i.test(turn)) inclusive = false;
  }
  if (limit === undefined || !/几把|把数|达标|阈值|含等号|规则|统计/.test(question)) return;
  const count = values.filter(n => inclusive ? n <= limit! : n < limit!).length;
  return /只|仅/.test(question) ? String(count) : `共 ${count} 把达标。`;
}

// Keep sample sizes separate from percentages when reporting both aggregation
// methods. Only accept an explicitly supplied attendance and pass count per day.
export function compareDailyRates(question: string, history: AssistantMessage[]): string | undefined {
  if (!/两个口径|两种口径|两种算法|两种算法结果/.test(question) || !/合并|汇总/.test(question)) return;
  const previous = history.filter(m=>m.role==='user').map(m=>m.content);
  const dayRows = /(周[一二三四五六日天])\s*(\d+)\s*人到场(?:有|，|,|其中)?\s*(\d+)\s*人(?:\s*sub\s*-?\d+(?:\.\d+)?|达标)/gi;
  const start = previous.map(t=>[...t.matchAll(dayRows)].length >= 2).lastIndexOf(true);
  if (start < 0) return;
  const rows = new Map<string,{attended:number;passed:number}>();
  for (const m of previous[start].matchAll(dayRows)) {
    if (rows.has(m[1])) return;
    rows.set(m[1],{attended:Number(m[2]),passed:Number(m[3])});
  }
  for (const turn of previous.slice(start+1)) {
    if (!/改|更正|新增|删除|又来/.test(turn)) continue;
    const edit = /(周[一二三四五六日天])(?:达标|合格)(?:人数|的)?(?:从\s*\d+\s*)?(?:改成|改为|更正为)\s*(\d+)/.exec(turn);
    if (!edit || !rows.has(edit[1])) return;
    rows.get(edit[1])!.passed=Number(edit[2]);
  }
  const samples=[...rows.values()];
  if(samples.some(r=>r.attended<=0 || r.passed>r.attended))return;
  const passed=samples.reduce((n,r)=>n+r.passed,0);
  const attended=samples.reduce((n,r)=>n+r.attended,0);
  const pooled=passed/attended, equalWeight=samples.reduce((n,r)=>n+r.passed/r.attended,0)/samples.length;
  const equal=Math.abs(pooled-equalWeight)<1e-12;
  return `按天等权为 ${display(100*equalWeight)}%。合并后共 ${attended} 人次，其中 ${passed} 人次达标，达标率为 ${display(100*pooled)}%。两种结果${equal?'相同':'不同'}。`;
}

export function teamCompletionRates(question: string, history: AssistantMessage[]): string | undefined {
  if (!/完成率|成功率/.test(question) || /怎么|为什么|如何|如果都|哪些数据|需要哪些|另外/.test(question)) return;
  const turns = history.filter(m => m.role === 'user').map(m => m.content).concat(question);
  const pair = /([\p{Script=Han}]{1,4}队)完成\s*(\d+)\s*把[，,、]\s*尝试\s*(\d+)\s*把/gu;
  const start = turns.map(t => [...t.matchAll(pair)].length).lastIndexOf(2);
  if (start < 0) return;
  const rows = [...turns[start].matchAll(pair)].map(m=>({name:m[1],done:Number(m[2]),tries:Number(m[3])}));
  const count = (n: string) => n === '一' ? 1 : Number(n);
  for (const turn of turns.slice(start+1)) {
    if (!/再成功|多成功|尝试.*多|增加.{0,4}把|改成|更正|失败一把/.test(turn)) continue;
    const edit = /([\p{Script=Han}]{1,5})(?:再|多)成功\s*(一|\d+)\s*把[、，,]\s*尝试也(?:多|增加)\s*(一|\d+)\s*把/u.exec(turn);
    if (!edit) return;
    const who=rows.filter(row=>edit[1].endsWith(row.name) || edit[1].endsWith(row.name.replace(/队$/,'')));
    if (who.length!==1) return;
    who[0].done+=count(edit[2]); who[0].tries+=count(edit[3]);
  }
  const [a,b]=rows;
  if(a.name===b.name || rows.some(r=>r.tries<=0 || r.done>r.tries))return;
  const comparison=a.done*b.tries-b.done*a.tries;
  const outcome=comparison===0?'两队持平':(comparison>0?a:b).name+'完成率更高';
  return rows.map(r=>r.name+' '+r.done+'/'+r.tries+'（'+display(100*r.done/r.tries)+'%）').join('，')+'。'+outcome+'。';
}
