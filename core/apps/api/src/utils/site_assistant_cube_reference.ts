import { CUBE_ORIENTATIONS } from '@cuberoot/shared/timer/cube-orientation';
import { ROUND_ORDER, roundChronologicalOrder, roundLabel } from '@cuberoot/shared/wca-round';
import { scrambleMoveSamples } from '@cuberoot/shared/scramble-length';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';

function cited(answer: string, href: string, title: string): AssistantAnswer {
  const id = 'page:' + href;
  return { answer: `${answer} [[${id}]]`, sources: [{ id, href, title, read: true }] };
}

const orientations = CUBE_ORIENTATIONS.map(({ label, value }) => ({ faces: label.slice(1, 3), prefix: value }));
const orientationPage = (answer: string) => cited(answer, '/timer', '计时器打乱预览');
const roundPage = (answer: string) => cited(answer, '/dev/utils', '轮次标签与排序');

function displayOrientation(q: string) {
  if (!/计时器|打乱预览/.test(q) || !/朝向|上面|顶面|预览|标签/.test(q) || !/转体|转动|前缀|标签|简称|选项|菜单|反查|哪一项/.test(q)) return;
  if (/底色|镜像|逆向|反做|公式|解法|随机|训练计划|顺时针|贴纸/.test(q)) return;
  const tokens = q.replace(/csTimer/gi, '').match(/[a-z0-9]+['’′]?/gi) ?? [];
  if (!tokens.length) return;
  if (tokens.every(t => /^[xyz](?:2|['’′])?$/i.test(t))) {
    const prefix = tokens.join(' ').toLowerCase().replace(/[’′]/g, "'");
    const preset = orientations.find(o => o.prefix === prefix);
    if (!preset) return;
    return orientationPage(`前缀 \`${prefix}\` 对应朝向 ${preset.faces}（上面 ${preset.faces[0]}，前面 ${preset.faces[1]}）。`);
  }
  const top = /(?:上面|顶面|上方)\s*(?:是|为|朝)?\s*([URFDLB])\b/i.exec(q);
  const front = /(?:前面|正面|前方)\s*(?:是|为|朝)?\s*([URFDLB])\b/i.exec(q);
  const labels = top && front && tokens.length === 2 ? [top[1] + front[1]] : tokens;
  if (!labels.every(t => /^[URFDLB]{2}$/i.test(t))) return;
  const lines = labels.map(t => {
    const pair = t.toUpperCase();
    const preset = orientations.find(o => o.faces === pair);
    if (!preset) {
      const reason = pair[0] === pair[1] ? '同一面' : '一对相对面';
      return `${pair} 不是可选朝向：这两个字母表示${reason}，上面和前面必须相邻`;
    }
    return `${pair}：${preset.prefix ? '\`' + preset.prefix + '\`' : '不转体（空前缀）'}`;
  });
  return orientationPage(lines.join('；') + '。');
}

const chronologicalCodes = Object.keys(ROUND_ORDER).sort((a, b) => roundChronologicalOrder(a) - roundChronologicalOrder(b));

function resultRound(q: string) {
  if (!/轮次/.test(q)) return;
  const sort = /先后|时间顺序|谁在前|怎么排|排序/.test(q);
  const label = /标签|简写|缩写/.test(q);
  if (!sort && !label) return;
  if (/成绩最好|参赛人数|晋级|实际开赛|赛程表|几点/.test(q)) return;
  const ids = q.replace(/WCA/gi, '').match(/[a-z0-9]+/gi) ?? [];
  if (!ids.length) return;
  if (ids.length === 1 && /^(R[123]|Fi)$/i.test(ids[0]) && /代码|原始|合并/.test(q)) {
    const bucket = ids[0].toLowerCase();
    const members = chronologicalCodes.filter(id => roundLabel(id).toLowerCase() === bucket);
    return roundPage(`${roundLabel(members[0])} 包含的已知轮次代码：${members.join('、')}。`);
  }
  const codes = ids.map(id => id.toLowerCase());
  if (!codes.every(id => chronologicalCodes.includes(id))) return;
  const parts: string[] = [];
  if (sort) {
    if (codes.length < 2) return;
    const sorted = [...codes].sort((a, b) => roundChronologicalOrder(a) - roundChronologicalOrder(b));
    parts.push('站内赛程顺序：' + sorted.join(' → '));
  }
  if (label) parts.push(codes.map(id => `${id} 显示为 ${roundLabel(id)}`).join('；'));
  return roundPage(parts.join('。') + '。');
}

const scrambleSyntax = {
  '333': /^[URFDLB](?:2|')?(?:\s+[URFDLB](?:2|')?)*$/,
  '333mbf': /^[URFDLB](?:2|')?(?:\s+[URFDLB](?:2|')?)*$/,
  minx: /^(?:\s*(?:[RD](?:\+\+|--)|U'?))+$/,
  sq1: /^\/?\s*\(\s*-?\d+\s*,\s*-?\d+\s*\)(?:\s*\/\s*\(\s*-?\d+\s*,\s*-?\d+\s*\))*\s*\/?$/,
};

function scrambleLength(q: string) {
  if (!/打乱/.test(q) || !/长度|几步|步数|数步|多长|半转算|HTM|QTM/i.test(q)) return;
  const quoted = [...q.matchAll(/[「“`]([^」”`]+)[」”`]/g)];
  if (quoted.length > 1) return;
  const event = /多盲/.test(q) ? '333mbf' : /五魔方|Megaminx/i.test(q) ? 'minx'
    : /SQ[- ]?1|Square[- ]1/i.test(q) ? 'sq1' : /三阶|3[×x]3/i.test(q) ? '333' : undefined;
  if (!event || /最短|最优|消步|逆公式|镜像|概率|平均|STM|ETM|面转(?:数|计|口径)|face.turn/i.test(q)) return;
  if (event === 'minx' && /QTM|四分之一转/i.test(q)) return;
  // People also paste unquoted notation immediately after a colon.
  const raw = quoted[0]?.[1] ?? /[：:]\s*([URFDLB0-9()',+\-\/’′\s]+)[。！？?]?$/u.exec(q)?.[1];
  if (!raw) return;
  const sequence = raw.trim().replace(/[’′]/g, "'");
  if (!scrambleSyntax[event].test(sequence)) return;
  if (event === 'sq1' && sequence.match(/-?\d+/g)?.some(n => Math.abs(Number(n)) > 6)) return;
  const samples = scrambleMoveSamples(event, sequence);
  if (!samples.length) return;
  let answer: string;
  if (event === 'sq1') {
    const { len, qtm: slices } = samples[0];
    answer = `共 ${len} 步，其中切层 ${slices} 刀（每个数对和每条斜杠各计一步）。`;
  } else if (event === 'minx') {
    answer = `这段五魔方打乱共 ${samples[0].len} 步，连写的转动也分别计数。`;
  } else if (event === '333mbf') {
    const qtm = /QTM|四分之一转|半转算两步/i.test(q);
    answer = samples.map(({len, qtm: quarters}, i) =>
      `第 ${i + 1} 颗：${len} 步${qtm ? '（QTM ' + quarters + ' 步）' : ''}`).join('；') + '。';
  } else {
    answer = `普通步数（HTM）${samples[0].len} 步，四分之一转（QTM）${samples[0].qtm} 步。`;
  }
  return cited(answer, '/scramble/stats', '打乱长度统计');
}

export function cubeReferenceAnswer(question: string): AssistantAnswer | undefined {
  if (question.length > 2600 || /打开|带我去|给我链接|怎么练|帮我解|求解|更难|难度|是否合法|合法吗|只给数字|只写数字|顺便|另外/.test(question)) return;
  return displayOrientation(question) ?? resultRound(question) ?? scrambleLength(question);
}
