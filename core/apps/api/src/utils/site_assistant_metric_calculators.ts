// Delegate bounded user-supplied examples to the same calculators as the site.
import { parseSq1Algorithm } from '@cuberoot/shared/sq1-notation';
import { sq1MoveCounts } from '@cuberoot/shared/sq1-metrics';
import { normalizeLine, pocketCost } from '@cuberoot/shared/timer';
import { currentUtcWeekKey, utcWeekWindow, weeklyArenaScore, WEEKLY_ARENA_SLOTS } from '@cuberoot/shared/weekly-arena';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';

function result(answer: string, title: string, href: string): AssistantAnswer {
  const id = 'page:' + href;
  return { answer: answer + ' [[' + id + ']]', sources: [{ id, title, href, read: true }] };
}

function pocketExample(q: string) {
  if (!/(?:二阶|2[x×]2).*(?:转动代价|握位代价|手感评分|手感分)|pocket\s*cost/i.test(q)) return;
  const text = q.replace(/Pocket\s*Cost|TNoodle|2[x×]2/gi, '').replace(/[′’]/g, "'");
  // Keep whole Latin tokens: never drop an unknown move and score the remainder.
  const sequences = [...text.matchAll(/[A-Za-z][A-Za-z0-9']*(?:[ \t]+[A-Za-z][A-Za-z0-9']*)*/g)].map(m => m[0]);
  if (!sequences.length || sequences.length > 2 || sequences.some(s => !/^[RUF](?:2'?|')?(?:\s+[RUF](?:2'?|')?)*$/.test(s))) return;
  const remainder = sequences.reduce((s, alg) => s.replace(alg, ''), text);
  if (/重复|再做|执行两|几次|每步|不要计|省略|不计/.test(remainder)) return;
  if (/[\d()*+^\[\]/]|换手.{0,5}(?:几|多少|哪)|(?:几|多少)次换手|时间|秒|差多少|忽略|逆序/.test(remainder)) return;
  const scores = sequences.map(s => pocketCost(normalizeLine(s.trim().replace(/\s+/g, ' '))));
  if (scores.some(v => typeof v !== 'number')) return;
  const lines = sequences.map((s, i) => '「' + s + '」的二阶转动代价为 ' + scores[i] + ' 分。');
  if (scores.length === 2) lines.push(scores[0] === scores[1] ? '两条同分。' : (scores[0] < scores[1] ? '第一条' : '第二条') + '分数更低，按这个模型更顺手。');
  return result(lines.join(' '), '二阶转动代价', '/scramble/mcc?p=222');
}

function squareOneExample(q: string) {
  if (!/(?:SQ[ -]?1|方一|Square-1)/i.test(q) || !/计步|步数|几步|口径|斜切数|面转数|face.turn/i.test(q)) return;
  // Quoted and unquoted notation must both be consumed in full.
  const clean = q.replace(/SQ[ -]?1|Square-1|WCA|face.turn|slash|twist/gi, '').replace(/[′’]/g, "'")
    .replace(/（/g, '(').replace(/）/g, ')').replace(/(?<=\d)，(?=-?\d)/g, ',');
  const parts = clean.match(/[A-Za-z\d(),'\/\s-]+/g)?.map(s => s.trim()).filter(Boolean) ?? [];
  // A sequence surrounded by prose is unambiguous; multiple sequences need a comparison.
  if (parts.length !== 1 || /比较|哪条|哪种最短|最优|逆公式|消步|合法吗|是否能|能否还原/.test(clean)) return;
  const alg = parts[0];
  // A bare number in prose (e.g. “3 种口径”) is not a submitted algorithm.
  if (/^-?\d+$/.test(alg) && !clean.includes('「' + alg + '」') && !clean.includes('`' + alg + '`')) return;
  const { tokens, invalid } = parseSq1Algorithm(alg);
  if (!tokens.length || invalid.length || tokens.some(t => t.kind === 'turn' && (Math.abs(t.top) > 6 || Math.abs(t.bot) > 6))) return;
  const counts = sq1MoveCounts(alg);
  return result('「' + alg + '」按斜切（slash）计 ' + counts.twist + ' 步，按 WCA 计 ' + counts.wca + ' 步，按面转计 ' + counts.face + ' 步。', '方一计步器', '/math/god?event=sq1');
}

function weeklyWindowText(window: { startsAt: Date; endsAt: Date }): string {
  return 'UTC ' + window.startsAt.toISOString().slice(0, 10) + ' 00:00 至 ' + window.endsAt.toISOString().slice(0, 10) + ' 00:00，截止时刻起计入下一周。';
}

function weeklyCalendar(q: string) {
  if (!/赛周|周号|周编号|哪一周|哪期|这一期|周赛日历|周赛编号/.test(q)) return;
  if (/多少人|几个人|多少选手|有哪些项目|是否办赛|取消|延期|北京时间|本地时间|当地时间|太平洋|洛杉矶|换算|几天|剩余|倒计时/.test(q)) return;
  const date = /\b(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}(?::\d{2})?)(Z|[+-]\d{2}:\d{2}))?/i.exec(q);
  const key = /\b\d{4}-W\d{2}\b/i.exec(q);
  if (date && !key && !/\d|[+-]\s*UTC/i.test(q.replace(date[0], ''))) {
    const midnight = new Date(date[1] + 'T00:00:00Z');
    const when = date[2] ? new Date(date[0]) : midnight;
    if (!Number.isFinite(+when) || !Number.isFinite(+midnight) || midnight.toISOString().slice(0, 10) !== date[1] || Number(date[2]?.slice(0, 2) ?? 0) > 23) return;
    const week = currentUtcWeekKey(when);
    const window = utcWeekWindow(week);
    if (!window) return;
    return result('按 UTC 赛历，' + date[0] + ' 归入 ' + week + '。' + weeklyWindowText(window), '站内周赛', '/competitions/weekly');
  }
  if (!key || date || /\d/.test(q.replace(key[0], ''))) return;
  const id = key[0].toUpperCase(), window = utcWeekWindow(id);
  const answer = window
    ? id + ' 的赛周范围为 ' + weeklyWindowText(window)
    : id + ' 是无效赛周编号。';
  return result(answer, '站内周赛', '/competitions/weekly');
}

function weeklyExample(q: string) {
  if (!/试算|均值|均分|平均/.test(q) || /罚|[+]2|分钟|倒数|去掉|撤|如果|假如|改成|再加|晋级线|排名第/.test(q)) return;
  const text = q.replace(/(?:最快|前)\s*20\s*把/g, '');
  const entries = text.match(/(?:\d+(?:\.\d{1,2})?|DNF)(?:\s*(?:[、,，;；]|\s)\s*(?:\d+(?:\.\d{1,2})?|DNF))*/gi) ?? [];
  if (entries.length !== 1 || !/成绩|试算|这组|这几把/.test(text)) return;
  const list = entries[0];
  const rest = text.replace(list, '');
  if (/[0-9.+−-]|DNS|毫秒|小时|几分|第几名|哪些|中位|标准差|逐把|每一把|门槛线/i.test(rest)) return;
  // A count or threshold in prose is not an attempt time.
  if (text.slice(text.indexOf(list) + list.length).trimStart().match(/^(?:把|次|名|人|个|场)/)) return;
  if (!/[,，、;；\s]/.test(list) && !/DNF/i.test(list) && !/秒/.test(text)) return;
  const values = list.split(/[、,，;；\s]+/).filter(v => v.toUpperCase() !== 'DNF').map(v => Math.round(Number(v) * 100));
  if (values.some(v => !Number.isSafeInteger(v) || v <= 0 || v > 8640000)) return;
  const score = weeklyArenaScore(values);
  const qualified = values.length >= WEEKLY_ARENA_SLOTS;
  const summary = score
    ? '按最快的 ' + Math.min(values.length, WEEKLY_ARENA_SLOTS) + ' 把计算，均值 ' + (score.top20MeanCs / 100).toFixed(2) + ' 秒，最快 ' + (score.bestSingleCs / 100).toFixed(2) + ' 秒。'
    : '没有可计算的均值或最快成绩。';
  return result('有效 ' + values.length + ' 把。' + summary + (qualified ? '已达到 20 把有效成绩的上榜门槛。' : '未达到 20 把有效成绩的上榜门槛。'), '站内周赛', '/competitions/weekly');
}

export function siteMetricCalculation(q: string): AssistantAnswer | undefined {
  if (q.length > 1500 || /提交|报名|设置提醒|创建|冠军|参赛名单|谁|哪个选手|多少场|我的名次|导航|带我去|多少步能复原|然后|以及为什么|入口|打开|链接|根据.*文档|翻译|代码|为什么|另外|顺便|过程|分解|教程|只(?:给|报|算|说)(?:平均|斜切|面转)|真实排名/.test(q)) return;
  if (/周赛/.test(q)) {
    if (/WCA|方一|SQ[ -]?1|Pocket\s*Cost/i.test(q)) return;
    return weeklyCalendar(q) ?? weeklyExample(q);
  }
  return pocketExample(q) ?? squareOneExample(q);
}
