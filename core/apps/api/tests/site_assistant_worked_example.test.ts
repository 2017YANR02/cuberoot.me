import { practiceDialogueAnswer, practiceSeriesAnswer } from '../src/utils/site_assistant_practice_series.js';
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
  it('routes rosters through the same conversation guard as live chat and respects subtraction order', () => {
    const rows=user('名册：蓝 8.5、8.9，红 8.8、9.6，单位秒。低于9秒一共有几把？');
    const people=user('换成按不同选手人数统计。');
    const edit=user('红的8.8改为9.0，人头数变多少？');
    const history=[rows,assistant('3 把'),people,assistant('2 位'),edit,assistant('1 位')];
    expect(exampleConversation(rows.content,[])).toEqual([]);
    const ask=(q:string)=>{
      const context=exampleConversation(q,history);
      expect(context).toHaveLength(history.length);
      return scoreSeriesAnswer(q,context!);
    };
    expect(ask('原先的人数减去现在的人数，只写整数。')).toBe('1');
    expect(ask('更正后的人数减掉更正前的人数，只给数字。')).toBe('-1');
    expect(ask('改成低于 8 秒，人数是多少？')).toBeUndefined();
    expect(ask('现在的人数和把数分别多少？')).toBeUndefined();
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

describe('ordered training results', () => {
  it('pairs the same attempt and preserves whose time is subtracted', () => {
    const sheet = '单位秒。队友：11、6、11；我：9、12、10。';
    expect(practiceSeriesAnswer(sheet+'我的总用时减去队友总用时等于几秒？只给数字。')).toBe('3');
    expect(practiceSeriesAnswer(sheet+'我最长连胜多少把？只给数字。')).toBe('1');
    expect(practiceSeriesAnswer(sheet+'我的胜平负如何？')).toContain('2/0/1');
    expect(practiceSeriesAnswer(sheet.replace('9、12、10','9、12')+'我最长连胜多少把？')).toBeUndefined();
    expect(practiceSeriesAnswer(sheet.replace('9、12','9、DNF')+'我最长连胜多少把？')).toBeUndefined();
  });

  it('keeps the solve index across a DNF and treats a strict threshold differently from an inclusive one', () => {
    const sheet = '训练（秒）：10、9、DNF、9、9、9。低于10秒达标。';
    expect(practiceSeriesAnswer(sheet+'首次连续2把达标在第几把完成？没有填0，只给整数。')).toBe('5');
    expect(practiceSeriesAnswer(sheet.replace('低于','不超过')+'首次连续2把达标在第几把完成？只给整数。')).toBe('2');
    expect(practiceSeriesAnswer(sheet+'连续2把全达标的窗口有几个？可重叠，只给整数。')).toBe('2');
    expect(practiceSeriesAnswer(sheet+'连续2把全达标的窗口有几个？不可重叠，只给整数。')).toBeUndefined();
    expect(practiceSeriesAnswer(sheet+'最长连续达标多少把？同时列出每段的把序。')).toBeUndefined();
    expect(practiceSeriesAnswer(sheet.replace('、DNF','、坏数据')+'最长连续达标多少把？')).toBeUndefined();
  });
});


describe('training sheet follow-ups', () => {
  const pair='同题计时（秒）。甲：8、9、7；乙：8.5、9、8。按乙减甲算净差，正数带+。';
  const target='训练记录（秒）：10、9、DNF、10、9、9。低于10秒达标。按段数/窗口数，连续2把全过线允许重叠。';
  it('retains subtraction direction after reordering, reverses it once, and resets instead of silently replacing a row', () => {
    const first=practiceDialogueAnswer(pair);
    expect(first?.answer).toBe('+1.5');
    const reversed='把行序换一下：乙：8.5、9、8；甲：8、9、7。减法方向不动。';
    const second=practiceDialogueAnswer(reversed,first?.scope);
    expect(second?.answer).toBe('+1.5');
    expect(practiceDialogueAnswer('被减数和减数互换，再报一次。',second?.scope)?.answer).toBe('-1.5');
    expect(practiceDialogueAnswer(reversed.replace('8.5','18.5'),first?.scope)).toBeUndefined();
    const wins=practiceDialogueAnswer('甲最长连胜？平局中断。',first?.scope);
    expect(wins?.answer).toBe('1');
    expect(practiceDialogueAnswer('平局略过，最长连胜呢？',wins?.scope)?.answer).toBe('2');
    expect(practiceDialogueAnswer('平局是否打断连胜？',wins?.scope)?.answer).toMatch(/^会。/);
    const skipped=practiceDialogueAnswer('平局略过，最长连胜呢？',wins?.scope);
    expect(practiceDialogueAnswer('同秒会不会中断连胜？',skipped?.scope)?.answer).toMatch(/^不会。/);
    expect(practiceDialogueAnswer('小李最长连胜呢？',wins?.scope)).toBeUndefined();
  });
  it('retains DNF positions and recomputes windows when only the bound or width changes', () => {
    const first=practiceDialogueAnswer(target);
    expect(first?.answer).toBe('2/1');
    const second=practiceDialogueAnswer('改成不超过10秒，其他条件照旧。',first?.scope);
    expect(second?.answer).toBe('2/3');
    expect(practiceDialogueAnswer('这些达标段的起止把序？',second?.scope)?.answer).toBe('1-2,4-6');
    expect(practiceDialogueAnswer('窗口改为3把。只给窗口数。',second?.scope)?.answer).toBe('1');
    expect(practiceDialogueAnswer('改成大于10秒，重报段数/窗口数。',second?.scope)).toBeUndefined();
  });
  it('can recover from user inputs when a stored checkpoint is absent, without importing an unrelated earlier sheet', () => {
    const history=[user(pair),assistant('0'),user('被减数和减数互换'),assistant('错误回答')];
    expect(practiceDialogueAnswer('净差沿用原方向，只报数。',undefined,history)?.answer).toBe('-1.5');
    expect(practiceDialogueAnswer('净差沿用原方向，只报数。',undefined,[...history,user('介绍一下金字塔')])).toBeUndefined();
  });
});

it('preserves the athlete identified by the arithmetic, independently of row order and changes to the tie rule', () => {
  const sheet = '单位秒。小麦：7、8、6；阿尤：8、8、9。用阿尤的总秒数扣掉小麦的总秒数，正数写+。';
  const net = practiceDialogueAnswer(sheet);
  expect(net?.answer).toBe('+4');
  const moved = practiceDialogueAnswer('只是换行：阿尤：8、8、9；小麦：7、8、6。谁减谁不变。',net?.scope);
  expect(moved?.answer).toBe('+4');
  expect(practiceDialogueAnswer('把刚才的减式倒过来。',moved?.scope)?.answer).toBe('-4');
  const wins = practiceDialogueAnswer('小麦连续获胜的最高纪录？碰到相同就从头数。',moved?.scope);
  expect(wins?.answer).toBe('1');
  expect(practiceDialogueAnswer('换规则，平手那轮当作没比。',wins?.scope)?.answer).toBe('2');
});

it('recalculates inclusive one-based spans and sliding windows on either side of a DNF', () => {
  const sheet = '练习记录（秒）：9、10、9、DNF、10、9、9。严格低于10秒达标，给每段起止和连续2把的重叠窗口数。';
  const start = practiceDialogueAnswer(sheet+'只写区间|个数。');
  expect(start?.answer).toBe('1-1,3-3,6-7|1');
  expect(practiceDialogueAnswer(sheet)?.answer).toContain('重叠窗口共 1 个');
  const inclusive = practiceDialogueAnswer('刚好10秒也过，沿用原格式。',start?.scope);
  expect(inclusive?.answer).toBe('1-3,5-7|4');
  const wider = practiceDialogueAnswer('窗口拉到3把，沿用原格式。',inclusive?.scope);
  expect(wider?.answer).toBe('1-3,5-7|2');
  expect(practiceDialogueAnswer('改回低于10秒，两项照旧。',wider?.scope)?.answer).toBe('1-1,3-3,6-7|0');
  expect(practiceDialogueAnswer('改成不超过10秒，但等于门槛不算。',start?.scope)).toBeUndefined();
});

it('binds named subtraction roles independently of the current streak metric', () => {
  const pair='两行均为秒。青：5、6、3；紫：7、6、8。紫为被减数、青为减数。求净差，正值加+。';
  const initial=practiceDialogueAnswer(pair);
  expect(initial?.answer).toBe('+7');
  const swap=practiceDialogueAnswer('青放在减号左边，求总差。',initial?.scope);
  expect(swap?.answer).toBe('-7');
  const streak=practiceDialogueAnswer('青最多连着赢几把？平局断开。',swap?.scope);
  expect(streak?.answer).toBe('1');
  expect(practiceDialogueAnswer('青遇到平手略去，再给最长连胜。',streak?.scope)?.answer).toBe('2');
  expect(practiceDialogueAnswer('重新按原方向算净差。',streak?.scope)?.answer).toBe('-7');
  expect(practiceDialogueAnswer('紫为被减数，青也为被减数。总净差呢？',initial?.scope)).toBeUndefined();
});

it('remembers both requested measures when a follow-up changes the width and the threshold', () => {
  const first=practiceDialogueAnswer('训练记录（秒）：8、9、DNF、9、8、7。低于9秒才达标。给每段起止和连续2把达标的重叠窗口数。只填区间|窗口数。');
  expect(first?.answer).toBe('1-1,5-6|1');
  const equal=practiceDialogueAnswer('刚好卡在9秒的也合格。还是那两项。',first?.scope);
  expect(equal?.answer).toBe('1-2,4-6|3');
  const one=practiceDialogueAnswer('滑窗缩到1把。两个结果都给我。',equal?.scope);
  expect(one?.answer).toBe('1-2,4-6|5');
  expect(practiceDialogueAnswer('等于门槛不算。再报两项。',one?.scope)?.answer).toBe('1-1,5-6|3');
});

it('retains the meaning of segments and windows when a new threshold is given in shorthand', () => {
  const initial='训练（秒）：7、8、DNF、7、7。不超过8秒达标。连续2把为重叠窗口。';
  const ranges=practiceDialogueAnswer(initial+'给起止和窗口数，只写区间|个数。');
  const follow='低于8秒，达标段和窗口按原格式再报。';
  expect(practiceDialogueAnswer(follow,ranges?.scope)?.answer).toBe('1-1,4-5|1');
  const counts=practiceDialogueAnswer(initial+'数达标段和窗口数。按段数/窗口数。');
  expect(practiceDialogueAnswer(follow,counts?.scope)?.answer).toBe('2/1');
  expect(practiceDialogueAnswer('窗口改为1把，这次只报窗口数。',ranges?.scope)?.answer).toBe('4');
});

it('changes the displayed fields independently of the threshold and window width', () => {
  const initial = practiceDialogueAnswer('训练（秒）：9、10、9、DNF、9、9。不超过10秒达标，连续2把一窗。每段起止和窗口数只写区间|个数。');
  expect(initial?.answer).toBe('1-3,5-6|3');
  const count = practiceDialogueAnswer('低于10秒才算，这回只留窗口数，别列起止。', initial?.scope);
  expect(count?.answer).toBe('1');
  const wide = practiceDialogueAnswer('每3把一窗。照上一条，只填一个数。', count?.scope);
  expect(wide?.answer).toBe('0');
  expect(practiceDialogueAnswer('现在以不超过10秒为准，仍只写一个数。', wide?.scope)?.answer).toBe('1');
  const restored = practiceDialogueAnswer('恢复两个字段，格式照旧。', wide?.scope);
  expect(restored?.answer).toBe('1-1,3-3,5-6|0');
  expect(practiceDialogueAnswer('不超过10秒，两项照旧。', restored?.scope)?.answer).toBe('1-3,5-6|1');
});

it('tracks width edits separately from the requested columns on either side of a DNF', () => {
  const initial = practiceDialogueAnswer('训练记录（秒）：8、9、DNF、9、8、7。不超过9秒达标，连续2把算一个重叠窗口。先只给窗口个数。');
  expect(initial?.answer).toBe('3');
  const wide = practiceDialogueAnswer('每窗设为3把，重算窗口个数。', initial?.scope);
  expect(wide?.answer).toBe('1');
  const ranges = practiceDialogueAnswer('也列每段起止和窗口数，写成区间|个数。', wide?.scope);
  expect(ranges?.answer).toBe('1-2,4-6|1');
  const strict = practiceDialogueAnswer('改成低于9秒，同一行，别省区间。', ranges?.scope);
  expect(strict?.answer).toBe('1-1,5-6|0');
  const single = practiceDialogueAnswer('把连续把数从3调到1，起止先隐藏，只看窗口计数。', strict?.scope);
  expect(single?.answer).toBe('3');
  const two = practiceDialogueAnswer('窗宽回到2把，沿用达标条件。', single?.scope);
  expect(two?.answer).toBe('1');
  expect(practiceDialogueAnswer('恢复双列，等于门槛也算。', two?.scope)?.answer).toBe('1-2,4-6|3');
});

it('includes zero-window runs and restores per-run counts after showing a total', () => {
  const first=practiceDialogueAnswer('训练（秒）：8、DNF、8、7、DNF、7、8、7。低于9秒才达标，连续2把为重叠窗口。给每段起止和各自的窗口数。');
  expect(first?.answer).toBe('1-1:0,3-4:1,6-8:2');
  const total=practiceDialogueAnswer('只报窗口总数。',first?.scope);
  expect(total?.answer).toBe('3');
  expect(practiceDialogueAnswer('窗宽改成3把，恢复双列。', total?.scope)?.answer).toBe('1-1:0,3-4:0,6-8:1');
});

it('updates a named threshold, window width and display mode independently across a DNF', () => {
  const start = practiceDialogueAnswer('记录（秒）：8.90、9、DNF、9、8.99、8.98。低于9秒达标，连续2把为窗口。只给窗口总数。');
  expect(start?.answer).toBe('1');
  expect(practiceDialogueAnswer('步长为一把，给窗口总数。',start?.scope)?.answer).toBe('1');
  expect(practiceDialogueAnswer('步长改成两把，给窗口总数。',start?.scope)).toBeUndefined();
  const equal = practiceDialogueAnswer('线提到9秒，碰线也过。窗口总数呢？', start?.scope);
  expect(equal?.answer).toBe('3');
  const wide = practiceDialogueAnswer('窗口从2把加宽到3把，合计呢？', equal?.scope);
  expect(wide?.answer).toBe('1');
  const details = practiceDialogueAnswer('展开各段第一把到最后一把和这段自己的窗口数，写起-止:个数。', wide?.scope);
  expect(details?.answer).toBe('1-2:0,4-6:1');
  const total = practiceDialogueAnswer('先收掉每段起止，只看总共有几个窗口。', details?.scope);
  expect(total?.answer).toBe('1');
  expect(practiceDialogueAnswer('把逐段明细再展开。', total?.scope)?.answer).toBe('1-2:0,4-6:1');
  expect(practiceDialogueAnswer('门槛调到8秒，碰线也过，但碰线不算。', total?.scope)).toBeUndefined();
});

it('ties can be skipped without crediting a win, after an explicit change of subtraction roles', () => {
  const pair=practiceDialogueAnswer('同批，单位秒。甲：5、6、7；乙：7、6、8。净差按甲减乙，带符号。');
  expect(pair?.answer).toBe('-3');
  expect(practiceDialogueAnswer('乙的合计算在减号左边，净差呢？',pair?.scope)?.answer).toBe('+3');
  expect(practiceDialogueAnswer('甲的最长连胜，平局不累计胜场也不中断。',pair?.scope)?.answer).toBe('2');
});

it('keeps the boundary, window size and displayed columns independent across edits', () => {
  const first = practiceDialogueAnswer('训练（秒）：9、10、DNF、10、8、9。低于10秒，连续2把为一个窗口，只写窗口总数。');
  expect(first?.answer).toBe('1');
  const inclusive = practiceDialogueAnswer('放宽到10秒以内，只交合计数。', first?.scope);
  expect(inclusive?.answer).toBe('3');
  const longer = practiceDialogueAnswer('一窗的长度调成3把。给每段起止和各自的窗口数。', inclusive?.scope);
  expect(longer?.answer).toBe('1-2:0,4-6:1');
  const strict = practiceDialogueAnswer('上限为9秒，不含边界。沿用明细。', longer?.scope);
  expect(strict?.answer).toBe('5-5:0');
  expect(practiceDialogueAnswer('窗口的长度恢复成1把，只答总数。', strict?.scope)?.answer).toBe('1');
  expect(practiceDialogueAnswer('上限为9秒，但不超过10秒。', longer?.scope)).toBeUndefined();
});

it('does not mistake a negated streak reset for a positive reset', () => {
  const start = practiceDialogueAnswer('同批，单位秒。甲：5、6、5；乙：6、6、6。甲最长连胜，平局清零。');
  expect(start?.answer).toBe('1');
  expect(practiceDialogueAnswer('甲的最长连胜，同秒不加胜场也不清零。', start?.scope)?.answer).toBe('2');
});

it('accepts spoken window widths without changing the attempt numbering', () => {
  const sheet = practiceDialogueAnswer('记录（秒）：7、8、DNF、9、8、7。不超过9秒，连续两把为窗口。只写窗口总数。');
  expect(sheet?.answer).toBe('3');
  expect(practiceDialogueAnswer('三把一窗，给每段起止和各自的窗口数。', sheet?.scope)?.answer).toBe('1-2:0,4-6:1');
});

it('applies a named limit on either side of its value before restoring segment details', () => {
  const start = practiceDialogueAnswer('训练记录（秒）：9、10、DNF、10、9、8。低于9秒达标，连续2把是一个窗口。只给窗口总数。');
  const raised = practiceDialogueAnswer('达标线上调到10秒，踩线也过。沿用总数。', start?.scope);
  expect(raised?.answer).toBe('3');
  const resized = practiceDialogueAnswer('一窗容纳三把，给每段起止和各自的窗口数。', raised?.scope);
  expect(resized?.answer).toBe('1-2:0,4-6:1');
  expect(practiceDialogueAnswer('以9秒为上限，含边界。沿用明细。', resized?.scope)?.answer).toBe('1-1:0,5-6:0');
  expect(practiceDialogueAnswer('上限从10秒下调至9秒，含边界。沿用明细。', resized?.scope)?.answer).toBe('1-1:0,5-6:0');
});

it('moves the named athlete to the left of the minus sign independently of row order', () => {
  const initial = practiceDialogueAnswer('同组，单位秒。甲：6、6；乙：7、8。净差按甲减乙，正数带+。');
  expect(practiceDialogueAnswer('乙换到减号左边，给净差。', initial?.scope)?.answer).toBe('+3');
});

it('edits equality separately from width and retains zero-window runs after a DNF', () => {
  const sheet = practiceDialogueAnswer('训练（秒）：6、7、DNF、7、7、6。低于7秒达标，连续2把为一个窗口，只报窗口总数。');
  expect(sheet?.answer).toBe('0');
  const included = practiceDialogueAnswer('等于上限的那把也合格。按原格式重算。', sheet?.scope);
  expect(included?.answer).toBe('3');
  expect(practiceDialogueAnswer('去掉等号。', included?.scope)?.answer).toBe('0');
  expect(practiceDialogueAnswer('含等号。', sheet?.scope)?.answer).toBe('3');
  const detail = practiceDialogueAnswer('给每段起止和各自的窗口数。', included?.scope);
  const resized = practiceDialogueAnswer('每个窗口一次取3把，格式沿用。', detail?.scope);
  expect(resized?.answer).toBe('1-2:0,4-6:1');
  expect(practiceDialogueAnswer('等于上限的这回不达标。格式沿用。', resized?.scope)?.answer).toBe('1-1:0,6-6:0');
  expect(practiceDialogueAnswer('窗口一次取3把，但碰线算不算？', resized?.scope)).toBeUndefined();
});

it('resolves arithmetic roles with the participant on either side of the assignment', () => {
  const initial = practiceDialogueAnswer('同批，单位秒。甲：7、8；乙：6、5。净差按甲减乙，正数带+。');
  expect(practiceDialogueAnswer('减号左边换成乙，右边用甲。净差呢？', initial?.scope)?.answer).toBe('-4');
  expect(practiceDialogueAnswer('减号左边换成乙，右边用乙。净差呢？', initial?.scope)).toBeUndefined();
});

it('retains edited capacity and boundary even when both rules give zero windows', () => {
  const sheet = practiceDialogueAnswer('训练（秒）：8、DNF、7、8。严格低于8秒，连续3把全达标算一个窗口，只给窗口总数。');
  const resized = practiceDialogueAnswer('一个窗口里放四把，按上一轮格式。', sheet?.scope);
  const inclusive = practiceDialogueAnswer('等于上限的照样过线。', resized?.scope);
  expect(inclusive?.answer).toBe('0');
  expect(inclusive?.scope).toMatchObject({ limit: 800, inclusive: true, width: 4, times: [800,null,700,800] });
  expect(practiceDialogueAnswer('每段起止和各自的窗口数。', inclusive?.scope)?.answer).toBe('1-1:0,3-4:0');
  expect(practiceDialogueAnswer('把等号撤掉。', inclusive?.scope)?.scope).toMatchObject({ inclusive: false, width: 4 });
  expect(practiceDialogueAnswer('卡线算不算？', inclusive?.scope)).toBeUndefined();
});

it('makes independent threshold, equality and width edits commute in either output format', () => {
  const first = practiceDialogueAnswer('训练（秒）：7、8、9、DNF、8、8、7、8。严格低于7秒，连续2把全达标算一个窗口，只报窗口总数。');
  const edits = ['上限调到8秒。', '碰线也合格。', '每窗连续取三把。'];
  for (const detail of [false, true]) {
    const start = detail ? practiceDialogueAnswer('给每段起止和各自的窗口数。', first?.scope) : first;
    for (const [a,b,c] of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]) {
      let turn = start;
      const expected = { limit: 700, inclusive: false, width: 2, metric: detail ? 'segment-windows' : 'windows' };
      for (const index of [a,b,c]) {
        turn = practiceDialogueAnswer(edits[index], turn?.scope);
        Object.assign(expected, [{limit:800},{inclusive:true},{width:3}][index]);
        expect(turn?.scope).toMatchObject(expected);
      }
      expect(turn?.answer).toBe(detail ? '1-2:0,5-8:2' : '2');
    }
  }
});

it('binds width to the window while preserving the decision about individual attempts', () => {
  const initial = practiceDialogueAnswer('训练（秒）：7、8、DNF、8、7、8。每一把低于8秒才达标。连续三把都达标记一个窗口。只报窗口总数。');
  expect(initial?.scope).toMatchObject({ limit: 800, inclusive: false, width: 3 });
  const raised = practiceDialogueAnswer('目标线移至9秒；碰线算不算仍照上一轮。', initial?.scope);
  expect(raised?.scope).toMatchObject({ limit: 900, inclusive: false, width: 3 });
  expect(raised?.answer).toBe('1');
  const included = practiceDialogueAnswer('等号先加上。', raised?.scope);
  expect(included?.scope).toMatchObject({ inclusive: true, limit: 900 });
  const short = practiceDialogueAnswer('窗口覆盖两把，给每段起止和各自的窗口数。', included?.scope);
  expect(short?.answer).toBe('1-2:1,4-6:2');
  expect(practiceDialogueAnswer('碰线的成绩排除。', short?.scope)?.scope).toMatchObject({ inclusive: false, width: 2, metric: 'segment-windows' });
  expect(practiceDialogueAnswer('碰线算不算？', short?.scope)).toBeUndefined();
  expect(practiceDialogueAnswer('排除最后三把，窗口总数呢？', short?.scope)).toBeUndefined();
});

it('distinguishes an inherited equality decision from an affirmative or unanswered one', () => {
  const sheet = practiceDialogueAnswer('训练（秒）：7、8、DNF、8、7、8。每一把都要低于8秒，窗口长度是2把，只报窗口总数。');
  expect(sheet?.scope).toMatchObject({limit:800,width:2,inclusive:false});
  const inherited = practiceDialogueAnswer('阈值：8秒。是否含等号按前一轮来。',sheet?.scope);
  expect(inherited?.answer).toBe('0');
  expect(inherited?.scope).toMatchObject({limit:800,width:2,inclusive:false});
  expect(practiceDialogueAnswer('是否含等号？',sheet?.scope)).toBeUndefined();
  const switched = practiceDialogueAnswer('从严格小于切到小于等于。每个窗口占3把。',inherited?.scope);
  expect(switched?.answer).toBe('1');
  expect(practiceDialogueAnswer('只给每段起止和各自的窗口数。',switched?.scope)?.answer).toBe('1-2:0,4-6:1');
  expect(practiceDialogueAnswer('每窗2把，窗宽设为4把，只报窗口总数。',sheet?.scope)).toBeUndefined();
});

it('retains either comparator when a threshold edit refers back to equality', () => {
  for (const [operator, inclusive] of [['低于', false], ['不超过', true]] as const) {
    const sheet = practiceDialogueAnswer(`成绩：10、11、DNF、10、10。每把${operator}10秒，窗口覆盖相邻的两次，只给窗口总数。`);
    const edit = practiceDialogueAnswer('门槛挪到11秒，边界算不算，沿用刚才的约定。', sheet?.scope);
    expect(edit?.scope).toMatchObject({ limit: 1100, inclusive, width: 2 });
    expect(edit?.answer).toBe(inclusive ? '2' : '1');
    expect(practiceDialogueAnswer('门槛改到12秒，含不含等号？', edit?.scope)).toBeUndefined();
    const strict = practiceDialogueAnswer('等于门槛的成绩从合格段剔除。', edit?.scope);
    expect(strict?.scope).toMatchObject({ limit: 1100, inclusive: false, width: 2 });
    expect(strict?.answer).toBe('1');
  }
});

it('changes arithmetic roles independently of row order and keeps an established tie policy', () => {
  const original = practiceDialogueAnswer('两人同场，单位秒。阿霖：5、7、7、9；之南：6、7、8、6。净差用阿霖减之南，正数带+。');
  const reordered = practiceDialogueAnswer('换行抄。之南：6、7、8、6；阿霖：5、7、7、9。对调两行但减法不动，只报净差。', original?.scope);
  expect(reordered?.answer).toBe('+1');
  expect(reordered?.scope).toMatchObject({ minuend: '阿霖', rows: [{ name: '之南' }, { name: '阿霖' }] });
  const reversed = practiceDialogueAnswer('减号两边互换，报净差。', reordered?.scope);
  expect(reversed?.answer).toBe('-1');
  expect(practiceDialogueAnswer('净差别反转。', reversed?.scope)?.scope).toMatchObject({ minuend: '之南' });

  expect(practiceDialogueAnswer('之南的最长连胜，平局规则原封不动。', original?.scope)).toBeUndefined();
  const wins = practiceDialogueAnswer('阿霖最长连胜，平手跨过去。', reordered?.scope);
  const other = practiceDialogueAnswer('改查之南的最长连胜，同秒处理原封不动。', wins?.scope);
  expect(wins?.answer).toBe('2');
  expect(other?.answer).toBe('1');
  expect(other?.scope).toMatchObject({ racer: '之南', skipTies: true });
});

it('retains the last tie policy across a subtraction before changing racers', () => {
  const first = practiceDialogueAnswer('成绩单位秒。山青：5、7、7、9；星禾：6、7、8、6。山青减星禾，净差正的写+。');
  expect(first?.answer).toBe('+1');
  const wins = practiceDialogueAnswer('山青最长连胜，同秒轮不参与，把剩余轮次拼起来。', first?.scope);
  expect(wins?.answer).toBe('2');
  const reversed = practiceDialogueAnswer('刚才的净差变号，给数。', wins?.scope);
  expect(reversed?.scope).toMatchObject({ minuend: '星禾', plus: true });
  expect(reversed?.answer).toBe('-1');
  const changed = practiceDialogueAnswer('换星禾算最长连胜，同秒判法不变。', reversed?.scope);
  expect(changed?.scope).toMatchObject({ racer: '星禾', skipTies: true });
  expect(changed?.answer).toBe('1');
  expect(practiceDialogueAnswer('改看星禾的最长连胜。', reversed?.scope)?.scope)
    .toMatchObject({ racer: '星禾', skipTies: true });
  expect(practiceDialogueAnswer('回到上次的连胜，只填把数。', reversed?.scope)?.scope)
    .toMatchObject({ racer: '山青', skipTies: true });
});

it('changes width and output independently across a DNF and keeps both equality outcomes', () => {
  for (const [bound, inclusive] of [['低于', false], ['不超过', true]] as const) {
    const first = practiceDialogueAnswer(`训练成绩（秒）：10、10、DNF、9、10、9。每把${bound}11秒，相邻2把全部达标算一个窗口，只报总数。`);
    const lowered = practiceDialogueAnswer('把门槛的数字设为10，等号按先前的处理。', first?.scope);
    expect(lowered?.scope).toMatchObject({ limit: 1000, width: 2, inclusive });
    const resized = practiceDialogueAnswer('每窗连看3把。', lowered?.scope);
    const detail = practiceDialogueAnswer('给每段起止和本段窗口数，按 起-止:窗口数。', resized?.scope);
    expect(detail?.answer).toBe(inclusive ? '1-2:0,4-6:1' : '4-4:0,6-6:0');
    const total = practiceDialogueAnswer('把分段表收起来，这几段合起来有多少窗口？', detail?.scope);
    expect(total?.scope).toMatchObject({ limit: 1000, width: 3, inclusive, metric: 'windows' });
    expect(total?.answer).toBe(inclusive ? '1' : '0');
  }
});
