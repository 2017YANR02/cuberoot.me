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
