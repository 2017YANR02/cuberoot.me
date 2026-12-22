import { expect, it } from 'vitest';
import { helpReference } from '../src/utils/site_assistant_help_references.js';

const answer = (question: string) => helpReference(question, [], '2026-12-07');

it('keeps an explicit move count to the requested metric', () => {
  expect(answer("只按HTM数 R2 F' U2，是多少步？")?.answer).toBe('3 步。');
  expect(answer("只按QTM数 R2 F' U2，是多少步？")?.answer).toBe('5 步。');
  expect(answer("只按HTM数 R2 F' U2，是多少步？同时求逆。")).toBeUndefined();
});

it('asks for course progress without inferring any private completion data', () => {
  const result = answer('我没有提供课程进度或账号信息，能确定我学完哪节课了吗？');
  expect(result?.clarificationOptions?.map(option => option.compose)).toEqual([true, true]);
  expect(result?.answer).toContain('无法确认');
});

it('preserves the selected training event in the clarification reply', () => {
  const result = answer('我想练盲拧，三盲还是多盲，先让我选');
  expect(result?.clarificationOptions?.map(option => option.reply)).toEqual([
    '我想练三阶盲拧，请给我练习建议。', '我想练多个三阶盲拧，请给我练习建议。',
  ]);
});

it('distinguishes a clarification of result terms from a request for records, evidence or examples',()=>{
  expect(answer('我其实想知道单次排名和平均排名有什么区别？用一句话解释。')?.answer).toContain('最好的一轮有效平均成绩');
  expect(answer('我想了解比赛成绩里的 DNF 和 DNS，简单解释一下。')?.answer).toContain('没有取得有效成绩');
  expect(helpReference('What is the difference between single and average rankings?',[],'2026-12-16','en')?.answer).toContain('best valid round');
  expect(answer('单次排名和平均排名有什么区别？请给来源。')).toBeUndefined();
  expect(answer('DNF 和 DNS，给我一个例子。')).toBeUndefined();
});

it('keeps the best single before trimming the average only for a follow-up to the ranking definition',()=>{
  const q='能用一个具体例子解释刚才的区别吗？';
  const previous=answer('单次排名和平均排名有什么区别？')!;
  const history=[{role:'assistant' as const,content:previous.answer}];
  const result=helpReference(q,history,'2026-12-16');
  expect(result?.answer).toContain('直接取最快的 8 秒');
  expect(result?.answer).toContain('平均排名用 10 秒');
  expect(answer(q)).toBeUndefined();
  expect(helpReference('用我的实际数据举个例子',history,'2026-12-16')).toBeUndefined();
});
