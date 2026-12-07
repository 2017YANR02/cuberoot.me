import words from '@cuberoot/shared/draw/words';
import { OLL_NAME_BY_NUMBER } from '@cuberoot/shared/recon/oll-names';
import { gradeOpen, QUIZ_LIMITS } from '@cuberoot/shared/quiz';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';

function cited(text: string, href: string, title: string): AssistantAnswer {
  const id = 'page:' + href;
  return { answer: `${text} [[${id}]]`, sources: [{ id, href, title, read: true }] };
}

const memoPage = (text: string) => cited(text, '/alg/3bld/memo', '三盲记忆训练');
const ollPage = (text: string) => cited(text, '/recognize/oll', 'OLL 识别训练');
const quizPage = (text: string) => cited(text, '/quiz/new', '社区出题');
const normalize = (value: string) => value.normalize('NFKC').trim().toLowerCase();
const shortWord = (word: string) => word.split(/[（(【]/u, 1)[0].trim();

function memoLookup(q: string) {
  if (!/盲拧|三盲/.test(q) || !/联想|词表|词库|词卡|记忆词/.test(q)) return;
  if (/自定义|自编|我的词表|自己的词|造句|故事|编一个|标记|应该怎么记|如何记|能不能用|评分|为什么/.test(q)) return;
  const quoted = [...q.matchAll(/[「“"]([^」”"]+)[」”"]/g)];
  if (quoted.length && (/反查/.test(q) || (!/^[a-z]{2}$/i.test(quoted[0][1]) && /字母|编码/.test(q)))) {
    if (quoted.length !== 1) return;
    const needle = normalize(quoted[0][1]);
    const matches = Object.entries(words).filter(([, word]) =>
      normalize(word) === needle || normalize(shortWord(word)) === needle);
    return memoPage(matches.length
      ? `内置联想词「${quoted[0][1]}」对应 ${matches.map(([code]) => code).join('、')}。`
      : '内置词表中未找到这个词的精确匹配。');
  }
  if (/反查|对应哪对字母|还原成什么字母/.test(q)) return;
  const codes = q.normalize('NFKC').match(/[a-zA-Z0-9]+/g) ?? [];
  if (!codes.length || !codes.every(code => /^[a-z]{2}$/i.test(code))) return;
  return memoPage(codes.map(code => {
    const pair = code.toUpperCase();
    return Object.hasOwn(words, pair) ? `${pair}：${words[pair]}` : `${pair}：默认词表未收录`;
  }).join('；') + '。');
}

const ollNumbers = new Map(Object.entries(OLL_NAME_BY_NUMBER).map(([number, name]) => [name.toUpperCase(), number]));

function ollLookup(q: string) {
  if (!/(?<![a-z])OLL(?![a-z])/i.test(q) || !/短名|短标签|短称|简称|简写|代号|简码|编号|几号|哪(?:一|个)?号/i.test(q)) return;
  if (/手顺|公式|步骤|概率|识别特征|怎么看|怎么认|为什么|多少种|一共|总共|区别|正负号代表/.test(q)) return;
  const body = q.normalize('NFKC').replace(/(?<![a-z])OLL(?![a-z])/gi, '').replace(/3\s*[x×]\s*3/gi, '').replace(/−/g, '-');
  const tokens = body.match(/[+-]?[A-Za-z0-9]+[+-]?/g) ?? [];
  if (!tokens.length || /\d\s*(?:至|到|[~～–—-])\s*\d|以[上下]|之[前后]|范围内/.test(body)) return;
  const reverse = tokens.every(t => /^[a-z]/i.test(t)) && /编号|号/.test(body);
  if (!reverse && !tokens.every(t => /^\d+$/.test(t))) return;
  const rows = tokens.map(token => {
    const number = reverse ? ollNumbers.get(token.toUpperCase()) : String(Number(token));
    const label = number && OLL_NAME_BY_NUMBER[Number(number)];
    if (!label) return `站内 OLL 短名表未收录「${token}」（编号范围 1–57）`;
    return reverse ? `${label} 对应 OLL ${number}` : `OLL ${number}：${label}`;
  });
  return ollPage(rows.join('；') + '。');
}

const quizFields = [
  [/题干|题面/, QUIZ_LIMITS.question],
  [/选项/, QUIZ_LIMITS.option],
  [/参考答案/, QUIZ_LIMITS.answer],
  [/解析/, QUIZ_LIMITS.why],
  [/关键词|判对词/, QUIZ_LIMITS.acceptWord],
] as const;

function quizLookup(q: string) {
  if (!/社区题|社区出题|开放题|本站出题/.test(q)) return;
  const parts = [...q.matchAll(/[「“"]([^」”"]*)[」”"]/g)];
  if (parts.length) {
    if (parts.length !== 2 || !/判|算对|得分/.test(q)) return;
    const key = /(?:关键词|判对词)\s*(?:是|为|设为|为准)?\s*[:：]?\s*[「“"]([^」”"]+)[」”"]|[「“"]([^」”"]+)[」”"]\s*设为关键词/.exec(q);
    const attempt = /(?:我(?:的答案|写|答|填)|填了|作答)\s*(?:了|是|为)?\s*[:：]?\s*[「“"]([^」”"]*)[」”"]/.exec(q);
    if (!key || !attempt) return;
    return quizPage(gradeOpen(attempt[1], [key[1] ?? key[2]]) ? '会判对，作答归一化后包含这个关键词。' : '会判错，作答归一化后没有包含这个关键词。');
  }
  if (!/长度|上限|超限|过限/.test(q)) return;
  const fields = quizFields.filter(([field]) => field.test(q));
  if (fields.length !== 1) return;
  const limit = fields[0][1];
  const digits = q.match(/\d+/g) ?? [];
  if (!digits.length && !/长度|多少字|字符/.test(q)) return;
  if (!digits.length) return quizPage(`这个字段的长度上限是 ${limit} 个 UTF-16 代码单元。`);
  // One ordinary BMP Han character occupies one UTF-16 code unit in the form.
  const count = /(\d+)\s*个(?:常用)?汉字/.exec(q);
  if (!count || digits.length !== 1 || /[负.\-]\d|生僻|扩展区|表情|混合/.test(q)) return;
  const used = Number(count[1]);
  if (!Number.isSafeInteger(used)) return;
  return quizPage(`按常用汉字每字占一个长度单位计算，${used} 字${used > limit ? '超过' : '未超过'}上限。该字段最多 ${limit} 个长度单位。`);
}

/** Look up public training data only when the user actually asks about the reference. */
export function trainingReferenceAnswer(question: string): AssistantAnswer | undefined {
  if (question.length > 220 || /打开|带我|跳转|哪里|在哪个页面|给我链接|只给|只写|只要|翻译|改成|修改|不要|别用|顺便|另外/.test(question)) return;
  return memoLookup(question) ?? ollLookup(question) ?? quizLookup(question);
}
