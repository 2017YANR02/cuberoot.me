import {expect,it} from 'vitest';
import {numericSheetAnswer} from '../src/utils/site_assistant_numeric_sheet.js';
import {assistantAnswerRequirements} from '../src/utils/site_assistant_answer_check.js';

const sheet='训练数据，单位是秒。\n|选手|观察|还原|\n|---|---|---|\n|白鹭|1.121|10.5|\n|云杉|2|9.621|\n';
const first=sheet+'白鹭合计多少？只写数字。';
const correction='云杉的还原从9.621改成8。云杉全行合计多少？仅输出数字。';
const history=(...turns:string[])=>turns.flatMap(content=>[{role:'user',content},{role:'assistant',content:'99'}]);

it('reads a decimal worksheet without trusting generated values',()=>{
  expect(numericSheetAnswer(first,[])).toBe('11.621');
  expect(numericSheetAnswer(correction,history(first))).toBe('10');
  expect(numericSheetAnswer('把白鹭的观察减去云杉的还原。只回数字。',history(first,correction))).toBe('-6.879');
  expect(numericSheetAnswer('原表里云杉全行合计多少？只回数字。',history(first,correction))).toBe('11.621');
  expect(numericSheetAnswer('撤回刚才对云杉的改动。云杉全行合计多少？只回数字。',history(first,correction))).toBe('11.621');
});

it('does not invent missing rows, convert mismatched units or accept a stale correction',()=>{
  for (const q of ['云杉的还原从7改成9。云杉合计多少？只回数字。','云杉的还原改为8步。云杉合计多少？只回数字。',
    'R合计多少？只回数字。','白鹭三栏合计多少？只回数字。','先去掉最慢的成绩，白鹭合计多少？只回数字。']) {
    expect(numericSheetAnswer(q,history(first))).toBeUndefined();
  }
  expect(numericSheetAnswer(correction,history(first,'现在看另一个赛季。'))).toBeUndefined();
});

it('separates response format from genuine multiple questions',()=>{
  expect(assistantAnswerRequirements('蓝队合计多少？请只给一个数。')).toEqual([]);
  expect(assistantAnswerRequirements('蓝队合计多少？红队合计多少？请只给一个数。')).toHaveLength(2);
});
