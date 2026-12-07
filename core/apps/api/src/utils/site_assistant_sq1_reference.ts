import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { canonicalSq1ShapeSourceName, SQ1_SHAPES } from '@cuberoot/shared/sq1-shapes';
import { SQ1_PBL_MNEMONIC_GROUPS, SQ1_PBL_UNDEFINED_MNEMONICS } from '@cuberoot/shared/sq1-notation';

const shapesPage = '/sq1/cs/name';
const notationPage = '/alg/sq1/karnaukh-notation';
const entries = new Map(SQ1_PBL_MNEMONIC_GROUPS.flatMap(group =>
  group.entries.map(entry => [entry.symbol, entry] as const)));
const undefinedSymbols = new Set<string>(SQ1_PBL_UNDEFINED_MNEMONICS);

function reply(answer: string, href: string, title: string): AssistantAnswer {
  const id = 'page:' + href;
  return { answer: `${answer} [[${id}]]`, sources: [{ id, href, title, read: true }] };
}

function notationReply(text: string) {
  if (!/展开|数字|原式|主式|备[用选]式|公式|手顺|怎么转|几步|定义|写法|格位|单元格/.test(text)) return;
  const normalized = text.replace(/Karnaukh|PBL/gi, '').replace(/[’′]/g, "'");
  const tokens = normalized.match(/[-+\d\p{Script=Latin}][\d\p{Script=Latin}'-]*|\/+|\\/gu) ?? [];
  const symbols = [...new Set(tokens)];
  if (!symbols.length || !symbols.every(s => entries.has(s) || undefinedSymbols.has(s))) return;
  // A list of independent entries is different from a composed algorithm.
  if (tokens.length > 1 && !/各|分别|两条|对照|区别|差别/.test(text)) return;
  const lines = symbols.map(symbol => {
    const entry = entries.get(symbol);
    if (!entry) return `\`${symbol}\`：原表未给出明确的数值展开。`;
    const extra = entry.sourceNote?.replace(/^Alt:\s*/, '');
    const meaning = entry.expansion.replace(' or ', ' 或 ');
    const alternative = extra ? `；备选 \`${extra}\`` : '';
    return `\`${symbol}\`：\`${meaning}\`${alternative}（Help!${entry.sourceCell}）。`;
  });
  return reply(lines.join('\n'), notationPage, 'SQ1 卡脑壳记号');
}

function shapeReply(text: string) {
  const body = text.replace(/Squanmate|c\s*\/\s*e/gi, '');
  // Treat Left 4-2 as a single name. An unknown second operand requires normal routing.
  const parts = body.match(/[+-]?[a-z0-9]+(?:[- ][a-z0-9]+)*/gi) ?? [];
  if (parts.length !== 1) return;
  const raw = parts[0];
  if (/^[ce]{6,11}$/i.test(raw)) {
    if (!/哪|什么|认|叫什么/.test(body) || /数量|几块|多少|预设/.test(body)) return;
    const pattern = raw.toLowerCase();
    const matches = SQ1_SHAPES.filter(s =>
      s.pattern.length === pattern.length && (s.pattern + s.pattern).includes(pattern));
    if (matches.length !== 1) return;
    return reply(`从任意一块起顺时针读，\`${pattern}\` 对应的单层形状是 **${matches[0].sourceName}**。`, shapesPage, 'SQ1 单层形状命名');
  }
  const name = canonicalSq1ShapeSourceName(raw);
  const shape = SQ1_SHAPES.find(s => s.sourceName === name);
  if (!shape) return;
  const counts = /几(?:块|个)?角|多少.{0,3}角|角块数|几角几棱|数量|数角块|各几块|角块.{0,5}棱块.{0,5}(?:几|多少)/.test(body);
  const drawing = /绘图|画图/.test(body);
  const encoding = /序列|编码|顺序|串/.test(body);
  if (!counts && !encoding) return;
  const facts: string[] = [];
  if (counts) {
    const corners = [...shape.pattern].filter(piece => piece === 'c').length;
    facts.push(`${corners} 个角块、${shape.pattern.length - corners} 个棱块`);
  }
  if (encoding && (!drawing || /标准|命名表/.test(body))) facts.push(`标准顺时针串 \`${shape.pattern}\``);
  if (encoding && drawing) facts.push(`绘图预设串 \`${shape.drawPattern}\``);
  return reply(`${shape.sourceName}：${facts.join('；')}。`, shapesPage, 'SQ1 单层形状命名');
}

export function sq1ReferenceAnswer(question: string): AssistantAnswer | undefined {
  if (question.length > 240 || !/sq\s*-?\s*1|square[- ]1|卡脑壳|Karnaukh|Squanmate/i.test(question)) return;
  if (/逆时针|翻面|反向|镜像|逆公式|打乱|复原|怎么练|训练计划|为什么|原理|打开|入口|不要|别用|只给|只要|只写|只输出|只返回|下一步|如何|怎么用|原因|再算|能否播放|是否合法|推荐/.test(question)) return;
  const text = question.replace(/\b(?:square[- ]1|sq\s*-?\s*1)\b/gi, '');
  if (/PBL|卡脑壳|Karnaukh|助记/i.test(text)) return notationReply(text);
  return shapeReply(text);
}
