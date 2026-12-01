import { describe, expect, it } from 'vitest';
import { canReadPublicResult } from '../src/utils/site_assistant.js';
import { siteMetricCalculation } from '../src/utils/site_assistant_metric_calculators.js';

describe('local calculator examples', () => {
  it.each([
    ['二阶握位代价 R R 是多少分？', '30 分'],
    ["二阶转动代价 U′ R' F2 呢？", '43 分'],
    ['方一 (0,0)/(3,3) 记谱按三种口径各几步？', '计 1 步，按 WCA 计 2 步，按面转计 3 步'],
    ['方一（3，-3）/ 三种步数？', '计 1 步，按 WCA 计 2 步，按面转计 3 步'],
    ['周赛日历 2024-12-30T01:00:00+08:00 属于哪期？', '2024-W52'],
    ['周赛赛周 2020-W53 的截止时刻？', '2021-01-04 00:00'],
    ['站内周赛试算：10.00、10.01 秒，平均多少？', '均值 10.01 秒'],
    ['周赛成绩 DNF、DNF，平均呢？', '有效 0 把'],
  ])('evaluates %s without requiring a provider', (q, expected) => {
    expect(siteMetricCalculation(q)?.answer).toContain(expected);
    expect(canReadPublicResult({ question: q, history: [] })).toBe(true);
  });

  it.each([
    '周赛成绩 -10.25 秒，给个平均？',
    '周赛成绩 15.125、12.0 秒，均值？',
    '周赛成绩 17 把，均值多少？',
    '这组周赛成绩 9.00、DNS、12.00，均值多少？',
    '周赛 2026-02-29 是哪一期？',
    '周赛 2026-01-05 00:20 北京时间是哪一周？',
    '帮我打开二阶转动代价页，R 的评分先不用。',
    '按二阶握位代价，R D U 值多少？',
    'SQ1 的 3 种计步口径指什么？',
    '周赛日历 2026-W49 多少人参赛？',
    '方一 (3,0) broken / 的三种步数？',
  ])('defers incomplete or unrelated requests: %s', q => {
    expect(siteMetricCalculation(q)).toBeUndefined();
  });
});
