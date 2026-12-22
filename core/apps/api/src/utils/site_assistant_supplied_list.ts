import type { AssistantAnswer, AssistantMessage } from '@cuberoot/shared/site-assistant';

import {mutatesOrder} from './site_assistant_transition.js';
interface Row { name: string; seconds?: number }
interface List { label: string; rows: Row[] }

const labelPattern = /(?:[A-Z]\s*表|(?:报名|成绩|签到|登记|排序|排名|原)表|(?:出场|报名|原|新)?名单|榜单|(?:录入|候场|出发|签到)顺序)/g;
const rowPattern = /^([\p{Script=Han}]{1,8}|[A-Za-z][A-Za-z '-]{0,30}?)(?:\s+(\d+(?:\.\d+)?)\s*秒)?$/u;

function suppliedLists(text: string): List[] {
  const lists: List[] = [];
  for (const clause of text.split(/[；;。！？?!\n]/)) {
    const pair = /^((?:原表|名单|签到表|报名表))只有([\p{Script=Han}]{1,6})和([\p{Script=Han}]{1,6}?)两(?:个)?人$/u.exec(clause.trim());
    if (pair) {
      lists.push({ label: pair[1], rows: [{ name: pair[2] }, { name: pair[3] }] });
      continue;
    }
    // A comma can also separate clauses; accept comma-separated cells only
    // after an explicit list introducer and before a question or instruction.
    const introduced = /(?:名单|名册|原表|[A-Z]\s*表|顺序|次序|报名表|签到表)(?:依次|分别)?[：:为是]\s*/g;
    const intro = [...clause.matchAll(introduced)].at(-1);
    let items = clause;
    if (!clause.includes('、') && intro) {
      const splitAt = intro.index! + intro[0].length;
      const body = clause.slice(splitAt).replace(/[，,]\s*(?:第|请|只|就|按|给|问|再|取|谁).*$/u, '');
      items = clause.slice(0, splitAt) + body.replace(/[，,]/g, '、');
    }
    const cells = items.split('、');
    if (cells.length < 2) continue;
    // In "没有表头：签到顺序是甲、乙", the final boundary introduces the name.
    const boundary = [...cells[0].matchAll(/[:：，,]|(?:依次|顺序|次序|原样|名单)(?:为|是)|(?:名单|顺序|名字)?按/g)].at(-1);
    if (!boundary) continue;
    const start = boundary.index! + boundary[0].length;
    const prefix = cells[0].slice(0, start);
    cells[0] = cells[0].slice(start);
    cells[cells.length - 1] = cells.at(-1)!.replace(/(?:依次排开|排列)$|[，,].*$/u, '');
    const rows = cells.map(cell => rowPattern.exec(cell.trim()));
    if (rows.some(row => !row)) continue;
    const label = [...prefix.matchAll(labelPattern)].at(-1)?.[0] ?? '原名单';
    lists.push({ label, rows: rows.map(row => ({ name: row![1].trim(), seconds: row![2] === undefined ? undefined : Number(row![2]) })) });
  }
  return lists;
}
const digits = '零一二三四五六七八九';
function positions(text: string): number[] {
  return [...text.matchAll(/倒数第\s*(\d+|[一二三四五六七八九])|最前面|最后(?:一)?|第\s*(\d+|十[一二三四五六七八九]?|[一二三四五六七八九])/g)].map(m => {
    if (m[0] === '最前面') return 1;
    if (m[0].startsWith('最后')) return -1;
    const s = m[1] ?? m[2], n = /^\d+$/.test(s) ? Number(s) : s[0] === '十' ? 10 + (digits.indexOf(s[1]) > 0 ? digits.indexOf(s[1]) : 0) : digits.indexOf(s);
    return m[1] ? -n : n;
  });
}
function recentListTurns(history: AssistantMessage[]): string[] {
  const turns: string[] = [];
  for (const m of [...history].reverse()) {
    if (m.role !== 'user') continue;
    if (suppliedLists(m.content).length) { turns.push(m.content); break; }
    if (!/名单|表|顺序|同一行|第.{0,3}[行项个位名]|只[给回报].{0,2}[姓名字]/.test(m.content)) break;
    turns.push(m.content);
  }
  return turns;
}
export function suppliedListAnswer(q: string, history: AssistantMessage[]): AssistantAnswer | undefined {
  if (/(?:另外|顺便|还要|同时)(?!只给)|(?:哪年|哪场|哪国|在哪|地点|城市|哪天|省市|几秒|多少秒|电话|住址|手机号)|(?:用|译成|翻译成)(?:英语|英文)|链接|网址|WCA|公式|训练入口|菜单|中位数|一共|相差|平均值|为什么|差几秒|差多少|同时.{0,8}(?:日期|成绩|秒数)/i.test(q)) return;
  const request = q.replace(/(?:不(?:要|用|想)?(?:问|看|取|报|选|查)|忽略|排除)(?:的是)?\s*第\s*(?:\d+|[一二三四五六七八九十]+)\s*(?:名|位|项|个|行)/gu, '').replace(/(?:刚才|原来|之前|上次)(?:是|问|看)[^。；，,]{0,20}[，,](?=现在|这次|改为|切回)/gu, '');
  const ordinal = positions(request);
  const follow = /同一行|刚才的行号|继续刚才|还是那行|^我选.{1,10}表[。！]?$/u.test(q);
  if (!ordinal.length && !follow && !/谁(?:最|更)?快/.test(q)) return;
  const previous = recentListTurns(history);
  // A static index cannot answer a mutation or read a stale position.
  if(mutatesOrder(q) || !suppliedLists(q).length && previous.some(mutatesOrder))return;
  let lists = suppliedLists(q);
  const useHistory = !lists.length;
  const missingNewList = /(?:新(?:的)?|另(?:一张|一份))(?:名单|列表|表).{0,10}(?:没|未)|(?:不用|不要用|别用)(?:上次|之前|旧)[^。]{0,4}(?:名单|表)/.test(q);
  if (useHistory && !missingNewList) lists = suppliedLists(previous.at(-1) ?? '');
  const choices = (answer: string, labels: string[], compose = false): AssistantAnswer => ({ answer, sources: [], clarificationOptions: labels.map(label => ({ label, reply: compose ? label + '：' : '我选' + label, compose })) });
  if (!lists.length) {
    if (/先.{0,4}(?:问|选|确认)/.test(q) && /第二名/.test(q) && /第二行/.test(q))
      return choices('你要按原表行序取人，还是按成绩取名次？请补上相应的表。', ['原表行序', '成绩排名'], true);
    if (/(?:没|未|无).{0,10}(?:名单|列表|清单)/.test(q) && ordinal.length)
      return choices('请补充所指的名单及排列顺序。', ['粘贴原列表', '填写列表名称'], true);
    return;
  }
  const selection = request.split(/[。；;！？?]/).filter(s => !suppliedLists(s).length).join(' ');
  const mentions = (s: string) => lists.filter(list => s.replace(/\s/g, '').includes(list.label.replace(/\s/g, '')));
  let selected = mentions(selection);
  if (!selected.length && useHistory && !/选表|哪[张份]|先问/.test(q)) {
    selected = previous.slice(0, -1).map(mentions).find(matches => matches.length === 1) ?? [];
  }
  let indexes = ordinal;
  if (!indexes.length && follow) indexes = previous.map(positions).find(p => p.length > 0) ?? [];
  if (lists.length > 1 && selected.length !== 1) {
    if (indexes.length && !/排名|名次|先问|先.{0,4}选/.test(selection)) {
      const answers = lists.map(list => indexes.map(i => list.rows[i < 0 ? list.rows.length + i : i - 1]?.name));
      if (answers[0].every(Boolean) && answers.every(row => row.every((v, i) => v === answers[0][i])))
        return { answer: answers[0].join('、'), sources: [] };
    }
    return choices('你想查看哪张表？', lists.map(list => list.label));
  }
  const list = selected[0] ?? lists[0];
  const fastest = /谁(?:最|更)?快/.test(q.replace(/不(?:用)?(?:看|管|问)谁(?:最|更)?快/g, '')) && !indexes.length;
  if (!indexes.length && fastest) indexes = [1];
  if (!indexes.length) return;
  const rank = /按(?:耗时|用时|成绩|速度).{0,8}第|第\s*(?:\d+|[一二三四五六七八九十]+)\s*名(?!字)/.test(selection) && !/倒数第/.test(selection);
  let rows = list.rows;
  if (fastest || rank && rows.every(r => r.seconds !== undefined)) {
    if (rows.some(r => r.seconds === undefined)) return;
    rows = [...rows].sort((a, b) => a.seconds! - b.seconds!);
    if (new Set(rows.map(r => r.seconds)).size < rows.length) return;
  } else if (rank && !/排好的榜单|排名表|排序表/.test(q + ' ' + (useHistory ? previous.at(-1) : ''))) return;
  const result = indexes.map(i => rows[i < 0 ? rows.length + i : i - 1]);
  if (result.some(row => !row)) return { answer: '这份名单只有 ' + rows.length + ' 项，所问位置超出范围。', sources: [] };
  return { answer: result.map(row => row!.name).join('、'), sources: [] };
}
