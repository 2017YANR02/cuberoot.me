import { countMoves } from '@cuberoot/shared/alg-notation';
import { invertAlg } from '@cuberoot/shared/recon/cube3';
import { suppliedAverage } from './site_assistant_calculation.js';

type Turn = {role: string; content: string};
type Problem =
  | {kind: 'ao5' | 'movesMean' | 'threshold'; values: number[]}
  | {kind: 'interval'; attempts: number; seconds: number; rest: number}
  | {kind: 'speed'; moves: number; seconds: number}
  | {kind: 'columns'; rows: {event: string; single: number; average: number}[]}
  | {kind: 'blind'; memo: number; execution: number}
  | {kind: 'order'; rows: {name: string; time: number}[]}
  | {kind: 'algorithm'; moves: string};

const numericList = /(?:是|为|：|:)\s*(\d+(?:\.\d{1,2})?(?:\s*[、,，]\s*\d+(?:\.\d{1,2})?){2,})\s*(秒|步)(?=[。，,？?]|$)/;
const ordinal = (value: string) => Number(value) || '零一二三四五六七八九'.indexOf(value);
const faceSequence = /^[URFDLB](?:2|')?(?:\s+[URFDLB](?:2|')?)*$/;
const comparison = /(严格低于|小于|低于|不超过|小于等于|至多)\s*(\d+(?:\.\d+)?)\s*秒/;

function parseProblem(text: string): Problem | undefined {
  const list = numericList.exec(text);
  if (list) {
    const values = list[1].split(/[、,，]/).map(Number);
    if (values.some(n => n <= 0)) return;
    if (list[2] === '步' && /最少步|FMC/i.test(text) && values.length === 3 && values.every(Number.isInteger)) return {kind:'movesMean', values};
    if (list[2] === '秒' && comparison.test(text)) return {kind:'threshold', values};
    if (list[2] === '秒' && values.length === 5 && /ao5|五次平均/i.test(text)) return {kind:'ao5', values};
  }
  const interval = /(\d+)把[，,]\s*每把(?:按|用时|用)?\s*(\d+(?:\.\d+)?)秒[，,]\s*(?:两把之间|把间|中间)(?:休息|间隔|歇)\s*(\d+(?:\.\d+)?)秒/.exec(text);
  if (interval && Number(interval[1]) > 0) return {kind:'interval', attempts:+interval[1], seconds:+interval[2], rest:+interval[3]};
  const speed = /(\d+)步[，,]\s*(?:计时|用时|耗时)\s*(\d+(?:\.\d+)?)秒/.exec(text);
  if (speed && +speed[2] > 0 && /TPS/i.test(text)) return {kind:'speed', moves:+speed[1], seconds:+speed[2]};
  const phases = /(?:从开表到记完|记忆用时)(?:是|为)?\s*(\d+(?:\.\d{1,2})?)秒[，,]\s*(?:从记完到停表|执行用时)(?:是|为)?\s*(\d+(?:\.\d{1,2})?)秒/.exec(text);
  const continuous=/^(?:同一把)?先记忆\s*(\d+(?:\.\d{1,2})?)秒[，,]\s*(?:再)?执行\s*(\d+(?:\.\d{1,2})?)秒[，,]\s*中间无停顿[，,]/.exec(text);
  if (continuous) return {kind:'blind', memo:+continuous[1], execution:+continuous[2]};
  if (phases) return {kind:'blind', memo:+phases[1], execution:+phases[2]};
  const table = /[“「]?单次\s*[／/]\s*平均[”」]?(?:列)?[：:]([^。？?]+)/.exec(text);
  if (table) {
    const rows = table[1].split(/[;；]/).map(s => /^\s*([\p{L}\d×]+)\s+(\d+(?:\.\d{1,2})?)\s*[／/]\s*(\d+(?:\.\d{1,2})?)秒?\s*$/u.exec(s));
    if (rows.length > 0 && rows.every(r=>r !== null)) return {kind:'columns', rows:rows.map(r=>({event:r![1], single:+r![2], average:+r![3]}))};
  }
  if (/表|两列|单次.{0,12}平均/.test(text)) {
    const rows = [...text.matchAll(/([二三四五六七]阶)\s*单次\s*(\d+(?:\.\d+)?)\s*秒?\s*[、，,]\s*平均\s*(\d+(?:\.\d+)?)\s*秒?/g)];
    if (rows.length >= 2 && new Set(rows.map(m => m[1])).size === rows.length) {
      return {kind:'columns', rows:rows.map(m=>({event:m[1],single:Number(m[2]),average:Number(m[3])}))};
    }
  }
  const rawRows = /(?:录入顺序|原始顺序)(?:是|为|[：:])([^。？?]+)/.exec(text)?.[1];
  if (rawRows) {
    const rows = rawRows.split(/[；;、]/).map(s => /^\s*([\p{L}·]+)\s*(\d+(?:\.\d+)?)秒\s*$/u.exec(s));
    if (rows.length > 1 && rows.every(r => r !== null)) return {kind:'order',rows:rows.map(r => ({name:r![1],time:+r![2]}))};
  }
  const quoted = [...text.matchAll(/`([^`]+)`/g)];
  if (quoted.length === 1 && faceSequence.test(quoted[0][1].trim())) return {kind:'algorithm', moves:quoted[0][1].trim()};
}

function calculate(problem: Problem, q: string, follow: boolean): string | undefined {
  switch (problem.kind) {
    case 'ao5':
    case 'movesMean': {
      const averageOfFive = problem.kind === 'ao5';
      if (!(averageOfFive ? /ao5|五次平均/i : /三次平均|平均步数/).test(q)) return;
      const values = [...problem.values];
      if (follow) {
        const edit = /第\s*([1-9一二三四五])\s*(?:把|题)[^\d。]{0,12}?(?:实际是|是|为|改到|改成)\s*(\d+(?:\.\d{1,2})?)(秒|步)/.exec(q);
        if ((q.match(/第\s*[1-9一二三四五]\s*(?:把|题)/g)?.length !== 1) || !edit || edit[3] !== (averageOfFive ? '秒' : '步') || ordinal(edit[1]) > values.length || +edit[2] <= 0) return;
        values[ordinal(edit[1])-1] = +edit[2];
      }
      if (averageOfFive) {
        const ms = suppliedAverage(values.map(String),5);
        if (ms != null && Number.isFinite(ms)) return 'Ao5 为 '+(ms/1000).toFixed(ms >= 600000 ? 0 : 2)+' 秒。';
        return;
      }
      if (values.every(Number.isInteger)) return '三次平均为 '+(values.reduce((a,b)=>a+b,0)/3).toFixed(2)+' 步。';
      return;
    }
    case 'threshold': {
      const limit = comparison.exec(q);
      if (!limit || !/几把|多少把/.test(q) || /小于但不等于|除外|剔除|去掉|排除/.test(q)) return;
      if ([...q.matchAll(new RegExp(comparison,'g'))].length !== 1) return;
      const inclusive = /等于|不超过|至多/.test(limit[1]);
      const count = problem.values.filter(n => inclusive ? n <= +limit[2] : n < +limit[2]).length;
      return count+' 把。';
    }
    case 'interval': {
      if (!/(?:几|多少)秒/.test(q) || !/最后|末把/.test(q)) return;
      const edit = /(?:休息|间隔|间歇)(?:改为|改成|延长到|缩短到|调整为)\s*(\d+(?:\.\d+)?)秒/.exec(q);
      const attempts = /(\d+)把/.exec(q);
      if (follow && (!edit || (attempts && +attempts[1] !== problem.attempts))) return;
      const rest = edit ? +edit[1] : problem.rest;
      const total = problem.attempts * problem.seconds + (problem.attempts-1) * rest;
      return problem.attempts+' × '+problem.seconds+' ＋ '+(problem.attempts-1)+' × '+rest+' ＝ '+Number(total.toFixed(6))+' 秒。';
    }
    case 'speed': {
      if (!/TPS/i.test(q)) return;
      const edit = /(少记|漏记|多记)(?:了)?\s*(\d+)步/.exec(q);
      const seconds = /(?:秒表|用时|计时)(?:仍为|仍是|改为|改成)?\s*(\d+(?:\.\d+)?)秒/.exec(q);
      if (follow && !edit) return;
      const moves = problem.moves + (edit ? +edit[2] * (edit[1] === '多记' ? -1 : 1) : 0);
      const elapsed = seconds ? +seconds[1] : problem.seconds;
      // Round the rational quotient once, including exact half-cent boundaries.
      const hundredths = Math.round(elapsed * 100);
      if (moves >= 0 && hundredths > 0 && Number.isSafeInteger(moves*20000 + hundredths)) {
        const rounded = Math.floor((moves*20000 + hundredths)/(2*hundredths));
        return (rounded/100).toFixed(2)+' 步/秒。';
      }
      return;
    }
    case 'blind': {
      if (!/(?:整把|停表|总用时|总成绩).*(?:多少|几秒)/.test(q)) return;
      const change = /执行(?:用时|时间)?(?:缩短|减少|延长)(\d+(?:\.\d{1,2})?)秒/.exec(q);
      if (follow && (!change || !/记忆(?:耗时|时间)?(?:照旧|不变)/.test(q))) return;
      const execution = Math.round(problem.execution*100) + (change ? Math.round(+change[1]*100)*(/延长/.test(change[0]) ? 1 : -1) : 0);
      if (execution >= 0) return ((Math.round(problem.memo*100)+execution)/100).toFixed(2)+' 秒。';
      return;
    }
    case 'columns': {
      const match = /(单次|平均)(?:用时|成绩)?(?:最短|最快)/.exec(q);
      if (!match || !/项目/.test(q) || /剔除|排除|除外|不算|不看/.test(q)) return;
      const column = match[1] === '平均' ? 'average' : 'single';
      const minimum = Math.min(...problem.rows.map(row=>row[column]));
      return problem.rows.filter(row=>row[column] === minimum).map(row=>row.event).join('、')+'，'+minimum.toFixed(2)+' 秒。';
    }
    case 'order': {
      const position = /第([一二三四五六七八九\d]+)(行|名)|(?:排|数[，,]?\s*)第([一二三四五六七八九\d]+)/.exec(q);
      if (!position || !/谁|姓名/.test(q)) return;
      const index = ordinal(position[1] ?? position[3])-1;
      if (position[2]==='行') return problem.rows[index]?.name;
      if (/从长到短|降序|按姓名|从慢到快|倒着/.test(q)) return;
      const sorted = [...problem.rows].sort((a,b)=>a.time-b.time);
      if (new Set(sorted.map(r=>r.time)).size === sorted.length) return sorted[index]?.name;
      return;
    }
    case 'algorithm': {
      let moves = problem.moves;
      if (follow && /逆公式|求逆/.test(q)) {
        const appended = /(?:末尾|最后)(?:又|再)?(?:追加|加上|加)(?:一个|一手)?\s*([URFDLB](?:2|')?(?:\s+[URFDLB](?:2|')?)*)[。，,？?]/.exec(q);
        if (!appended || !/原(?:始)?(?:手顺|公式|序列)/.test(q)) return;
        moves += ' '+appended[1];
      }
      if (/逆公式|求逆/.test(q) && /只(?:贴|要|给|写)公式/.test(q)) return invertAlg(moves).replace(/2'/g,'2');
      const metrics = q.match(/\b(?:HTM|QTM)\b/ig);
      if (metrics?.length === 1 && /几步|多少步/.test(q) && (!follow || /原样|原式|上(?:面|一条)|刚才/.test(q))) return countMoves(moves, metrics[0].toLowerCase() === 'htm' ? 'htm' : 'qtm')+' 步。';
      return;
    }
  }
}

/** Use only the visitor's stated measurements. Never recover inputs from generated prose. */
export function workoutAnswer(question: string, history: Turn[]): string | undefined {
  const q = question.trim();
  const extraTask = /为什么|如何|分别|正确吗|对不对|是不是|比上|相比|差多少|增加多少|和最快|按降序|倒序排名|目标|分别|倒数|最长|最慢|最大|分钟|毫秒|平均每|中位|还有|并给|并说|顺带|原因|另外算|同时|以及|然后|并且|顺便|不要算|是否|怎么算|解释|过程|列出|只[要给写]数字|表格|链接|卡片|排名榜|世界|官方|翻译|英文|DN[FS]|[+＋]2|(?:保留|精确到)(?!两位|2位)/i;
  if (q.length > 400 || extraTask.test(q) || (q.match(/[？?]/g)?.length ?? 0)>1) return;
  const own = parseProblem(q);
  // Compound what-ifs and conditional targets need the normal planner.
  if (own && /改成|每把再|追加|缩短|延长|如果|假如|假设|再查|顺带|再求|再算|不计|排除/.test(q)) return;
  if (own) return calculate(own,q,false);
  const previous = history.filter(turn=>turn.role==='user').at(-1)?.content;
  if (!previous || extraTask.test(previous) || /如果|假设|改成|追加/.test(previous)) return;
  const prior = parseProblem(previous);
  return prior && calculate(prior,q,true);
}

export function suppliedColumnAnswer(question: string, history: Turn[]): string | undefined {
  const turns = history.filter(m=>m.role==='user').map(m=>m.content).concat(question);
  const source = turns.map(t=>parseProblem(t)?.kind === 'columns').lastIndexOf(true);
  if (source < 0 || turns.slice(source+1).some(t=>/改成|改为|更正|删掉|加上/.test(t))) return;
  const table = parseProblem(turns[source]);
  if (table?.kind !== 'columns' || /为什么|同时|并且|分别|另外|排名前|最低排名/.test(question)) return;
  const current = source === turns.length-1 ? question.split(/[。；;]/).filter(Boolean).at(-1) ?? '' : question;
  const column = /平均/.test(current) ? 'average' : /单次/.test(current) ? 'single' : undefined;
  if (!column) return;
  const event = /只看([二三四五六七]阶)/.exec(current)?.[1];
  const value = table.rows.find(row=>row.event===event);
  if (value && !/减|差|其他|谁|如何/.test(current)) return value.event+'的'+(column==='average'?'平均':'单次')+'是 '+value[column]+' 秒。';
  if (!event && /最快|更快|比较表中已有/.test(current)) {
    const fastest = Math.min(...table.rows.map(row=>row[column]));
    return table.rows.filter(row=>row[column]===fastest).map(row=>row.event).join('、')+'，'+fastest+' 秒。';
  }
}
