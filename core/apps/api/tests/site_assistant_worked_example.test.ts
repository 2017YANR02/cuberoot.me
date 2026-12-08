import { describe, expect, it } from 'vitest';
import { teamCompletionRates, compareDailyRates, thresholdListAnswer, entryFeeDifference, originalListRow, scheduleIntervalAnswer, scoreSeriesAnswer, teamNamesakeAnswer } from '../src/utils/site_assistant_score_series.js';
import { exampleClarification, exampleConversation, exampleValue, formulaFromWorksheet } from '../src/utils/site_assistant_worked_example.js';

const user = (content: string) => ({ role: 'user' as const, content });
const assistant = (content: string) => ({ role: 'assistant' as const, content });

describe('visitor-supplied practice sheets', () => {
  it('separates original positions from ranked positions until an order is chosen', () => {
    const history = [user('练习名单按原表行序记录：青 11 秒，白 10 秒，黑 12 秒。按快慢排序。'), assistant('排好了。')];
    expect(exampleClarification('第二个呢？', history)?.clarificationOptions?.map(o => o.label)).toEqual(['按原表从上到下的第二行', '按速度排序后的第二名']);
    expect(exampleClarification('按速度排序后的第二名', history)).toBeUndefined();
    expect(exampleConversation('按速度排序后的第二名', history)).toHaveLength(2);
    expect(exampleConversation('联网查世界纪录', history)).toBeUndefined();
  });
  it('separates resolving a term from choosing a card layout', () => {
    const history = [user('我的词卡要有中文和英文。')];
    expect(exampleClarification('那第二个怎么写？', history)?.clarificationOptions).toHaveLength(2);
    expect(exampleClarification('选第二个词条，正面给原文', history)).toBeUndefined();
  });
  it('reads the chosen alternative in the original row and counts the last displayed plain algorithm', () => {
    const sheet = '第一行的手顺依次是 B R B\'、L F L\'。第二行是 D U D\'。';
    expect(formulaFromWorksheet('第一个案例的第二条，照抄。', [user(sheet)])).toBe("L F L'");
    expect(formulaFromWorksheet('这一条取逆，只给动作', [user(sheet), assistant("L F L'")])).toBe("L F' L'");
    expect(formulaFromWorksheet('第二行第一条，不要取逆', [user(sheet), assistant("L F' L'")])).toBe("D U D'");
    expect(formulaFromWorksheet('按 HTM 算几步，只给数字', [user(sheet), assistant("D U D'")])).toBe('3');
  });
  it('evaluates finite decimal arithmetic and rejects unsupported input', () => {
    expect(exampleValue('(18.6-12.3)/3')).toBe('2.1');
    expect(exampleValue('2**8')).toBeUndefined();
    expect(exampleValue('3/0')).toBeUndefined();
    expect(exampleValue('(1+2')).toBeUndefined();
  });
});


describe('labelled, user-supplied times', () => {
  const paper = user('练习记了小冬三阶 7、12、14 秒，小夏 8、10、11 秒。只看单把谁占优？');
  it('compares records with the selected statistic, including after an edit', () => {
    expect(scoreSeriesAnswer(paper.content, [])).toContain('小冬更快');
    expect(scoreSeriesAnswer('按算术平均比较', [paper])).toContain('小夏更快');
    expect(scoreSeriesAnswer('小冬最后那把抄错了，是 4 秒。沿用刚选的标准呢？', [paper, user('按算术平均比较')])).toContain('小冬更快');
  });
  it('counts each qualifying solve or each distinct person and preserves the original version', () => {
    const rows = user('名册：黑 6.3、7.6，白 7.9、8.2，单位秒。低于8秒共几把？');
    const select = user('按不同选手人数计。');
    const edit = user('白的7.9改为8.0，人头数变多少？');
    expect(scoreSeriesAnswer(rows.content, [])).toContain('3 把');
    expect(scoreSeriesAnswer(select.content, [rows])).toContain('2 位');
    expect(scoreSeriesAnswer(edit.content, [rows, select])).toContain('1 位');
    expect(scoreSeriesAnswer('原先按人头的数减去现在，只写整数。', [rows, select, edit])).toBe('1');
    expect(scoreSeriesAnswer('改成全部除以二再算人数？', [rows, select])).toBeUndefined();
  });
});

describe('attributes retained across a choice', () => {
  it('replaces one endpoint without changing the other session', () => {
    const first = user('同一天甲场 09:10 开始 10:00 结束，乙场 09:30 开始 10:25 结束。');
    expect(scheduleIntervalAnswer('甲的结束改为 10:20，较短的是哪场？', [first])).toBe('乙场较短，为 55 分钟。');
  });
  it('applies a deferred correction to the selected person before comparing both rows', () => {
    const entries = user('纸面计分卡有两个“冬冬”：紫队三阶 12.1 秒，黄队 11.5 秒。');
    const change = user('把冬冬改成 10.1 秒。');
    const selected = user('确认修改紫队这位选手');
    expect(teamNamesakeAnswer(selected.content, [entries, change])).toBe('紫队冬冬 10.1 秒，黄队冬冬 11.5 秒。');
    expect(teamNamesakeAnswer('给较慢那位减 0.5 秒，哪队领先？', [entries, change, selected])).toBe('紫队领先，相差 0.9 秒。');
  });
  it('returns both the owner and value when switching back to the original list', () => {
    expect(originalListRow('按原表从上到下的第二行', [user('原始顺序是：秋 16.3，夏 14.1，冬 13.2，单位秒。')])).toBe('夏，14.1 秒。');
  });
});

it('compares the revised single fee with the revised discounted total', () => {
  const history = [user('社团报名费：三阶13元，四阶23元，两个都报减5元。'), user('四阶价格改为27元。'), user('只参加四阶能用双项优惠吗？')];
  expect(entryFeeDifference('比两项都报少付多少？只给数字。', history)).toBe('8');
});

it('restores the strict boundary without undoing the latest recorded time', () => {
  const history = [user('10.10、10.00、9.90 秒三把，严格 sub10 有几把？'),user('达标时包含等于阈值的成绩'),user('10.10 更正为 9.99，沿用含等号规则。')];
  expect(thresholdListAnswer('再用严格 sub10，只写把数。',history)).toBe('2');
});

it('keeps the pooled denominator separate from the pooled rate after a correction', () => {
  const history = [user('周一 8 人到场有 2 人达标，周二 4 人到场有 3 人达标。'), user('周一达标的从2改成6。')];
  expect(compareDailyRates('两个口径相同吗？合并后的比例多少？',history)).toBe('按天等权为 75%。合并后共 12 人次，其中 9 人次达标，达标率为 75%。两种结果相同。');
});

it('compares success rates by cross-multiplying the updated integer counts', () => {
  const first=user('青队完成 5 把，尝试 8 把；紫队完成 7 把，尝试 9 把。');
  const answer=teamCompletionRates('若青再成功一把、尝试也多一把，哪队完成率高？',[first]);
  expect(answer).toContain('青队 6/9');
  expect(answer).toContain('紫队完成率更高');
});
