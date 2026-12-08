import { describe, expect, it } from 'vitest';
import { stageReadingAnswer } from '../src/utils/site_assistant_stage_readings.js';

const initial = 'CFOP 累计读数：Cross 2.05秒，F2L 10.15秒，OLL 14.60秒，停表 17.80秒。';
const editOll = 'OLL完成时的读数改为14.25秒。PLL这段用了多少秒？只给数字。';
const editEnd = '停表读数改到18.65秒，其他不变。PLL这段是多少秒？只回数字。';
const history = (...questions: string[]) => questions.flatMap(content => [
  { role: 'user', content }, { role: 'assistant', content: '无关的生成结果 333.00 秒' },
]);

describe('cumulative timer marks supplied in chat', () => {
  it('keeps a record-only turn and computes only the requested segment', () => {
    expect(stageReadingAnswer('F2L这段用了多少秒？只给我数字。', history(initial))).toBe('8.10');
    expect(stageReadingAnswer(editOll, history(initial))).toBe('3.55');
    expect(stageReadingAnswer(editEnd, history(initial, editOll))).toBe('4.40');
  });
  it('restores exactly one mark while keeping the order and the other correction', () => {
    const q = '把OLL的读数恢复为最早的14.60秒，另一处更正保留。再报PLL、OLL的分段秒数，只发数字，用逗号隔开。';
    expect(stageReadingAnswer(q, history(initial, editOll, editEnd))).toBe('4.05,4.45');
  });
  it('distinguishes memo and execution and preserves millisecond precision', () => {
    const q = '盲拧累计读数：记忆完成15.123秒，停表30.101秒。执行这段用了多少秒？';
    expect(stageReadingAnswer(q, [])).toBe('执行 14.978 秒。');
  });
  it.each([
    '把OLL的读数恢复为最早的14.55秒。PLL这段用了多少秒？只给数字。',
    'OLL完成时的读数改为19.00秒。PLL这段用了多少秒？',
    '执行这段用了多少秒？只给数字。',
    'PLL耗时是多少？还要说明该怎么练。',
    'PLL耗时是多少？只给整数。',
    'F2L和OLL总和耗时多少秒？',
    '如果停表读数改成18.01秒，PLL这段是多少秒？',
    '将十字和OLL交换，再把停表读数改到20.00秒。PLL这段是多少秒？',
  ])('leaves unsupported instructions or measurements to the planner: %s', q => {
    expect(stageReadingAnswer(q, history(initial, editOll))).toBeUndefined();
  });
  it('does not inherit a previous solve across a new topic or a partial record', () => {
    const q = 'OLL这段用了多少秒？只给数字。';
    expect(stageReadingAnswer(q, history(initial, '接下来有什么比赛？'))).toBeUndefined();
    expect(stageReadingAnswer(q, history(initial, 'CFOP累计读数：十字完成2秒，停表12秒。'))).toBeUndefined();
  });
});

describe('lap and elapsed split records', () => {
  const laps = 'CFOP 每段单独用时（单位秒）：十字 2.10、F2L 4.25、OLL 1.75、PLL 1.90。';
  const elapsed = 'CFOP 累计打点（单位秒）：十字=2.10 / F2L=6.35 / OLL=8.10 / PLL=10.00。';
  const both = '给我F2L结束时刻和整把总用时，单位秒，只写两个数字，用逗号隔开。';
  it('evaluates equivalent input representations and distinguishes changes that affect total time', () => {
    expect(stageReadingAnswer(both, history(laps))).toBe('6.35,10.00');
    expect(stageReadingAnswer(both, history(elapsed))).toBe('6.35,10.00');
    expect(stageReadingAnswer('给我十字和F2L的结束时刻，只发两个数字，用逗号隔开。', history(laps))).toBe('2.10,6.35');
    expect(stageReadingAnswer('给我F2L耗时和整把总用时，只发两个数字，用逗号隔开。', history(elapsed))).toBe('4.25,10.00');
    expect(stageReadingAnswer(both, history(laps, 'F2L的段用时缩短0.35秒。'))).toBe('6.00,9.65');
    expect(stageReadingAnswer(both, history(elapsed, 'F2L的结束打点往前移0.35秒。'))).toBe('6.00,10.00');
  });
  it('undoes the latest change to one stage and preserves independent edits', () => {
    const turns = [laps, 'F2L的段用时改为5.00秒。', 'F2L的段用时延长0.50秒。', 'OLL的段用时改为2.00秒。'];
    const undo = '只撤回F2L的更正，保留OLL的2.00秒。';
    expect(stageReadingAnswer(both, history(...turns, undo))).toBe('7.10,11.00');
    expect(stageReadingAnswer(both, history(...turns, undo, undo))).toBe('6.35,10.25');
    expect(stageReadingAnswer(both, history(...turns, undo, undo, undo))).toBeUndefined();
  });
  it('rejects contradictory units, invalid ordering and a retained value that does not match', () => {
    expect(stageReadingAnswer(both, history(laps, 'F2L的结束打点往前移0.35秒。'))).toBeUndefined();
    expect(stageReadingAnswer(both, history(elapsed, 'F2L的结束打点往后移7秒。'))).toBeUndefined();
    expect(stageReadingAnswer(both, history(laps, 'F2L的段用时改为5.00秒。', '撤回F2L的更正，保留OLL的20.00秒。'))).toBeUndefined();
    expect(stageReadingAnswer(both, history('CFOP 各段用时或累计读数（单位秒）：十字 1 / F2L 2 / OLL 3 / PLL 4。'))).toBeUndefined();

  });
});
