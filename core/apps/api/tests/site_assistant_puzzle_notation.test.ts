import { describe, expect, it } from 'vitest';
import { assistantAnswerHistory } from '@cuberoot/shared/site-assistant';
import { puzzleNotationAnswer } from '../src/utils/site_assistant_puzzle_notation.js';

describe('site puzzle notation', () => {
  it('preserves distinct corner letters, expands macros and retains rotations', () => {
    expect(puzzleNotationAnswer("斜转 Sarah 转 WCA：R r H′ y")?.answer)
      .toContain("`UR R F' UL F UL' y`");
  });
  it('preserves grouped Kilominx notation and conversion direction across a replacement', () => {
    const first = puzzleNotationAnswer("Kilominx 从 cubing.js 转到 csTimer：[DR,FL]")!;
    expect(first.answer).toContain('`[DBR,DL]`');
    const previous = { role: 'assistant', content: assistantAnswerHistory(first, 'https://cuberoot.me') };
    expect(puzzleNotationAnswer("那这条呢：「(FR DL')2」", [previous])?.answer).toContain("`(DR DBL')2`");
    expect(puzzleNotationAnswer('那把「FR」也转一下', [previous, {role:'assistant', content:'我们在聊比赛。'}])).toBeUndefined();
  });
  it('interprets simultaneous ClockDB wheels including no motion', () => {
    expect(puzzleNotationAnswer('魔表 ClockDB 转播放器记号：UL(1,4)')?.answer).toContain('`UL1+ y2 DLw4- y2`');
    expect(puzzleNotationAnswer('魔表 ClockDB 转播放器记号：UR(12,0)')?.answer).toContain('无转动');
  });
  it('keeps the sticker class and wraps around within the same physical piece', () => {
    expect(puzzleNotationAnswer('彳亍棱贴纸 N 的另一面？')?.answer).toContain('`M`');
    expect(puzzleNotationAnswer('彳亍角块 N 后面两个是什么？')?.answer).toContain('`W M`');
  });
  it.each([
    '把斜转 WCA 的 U 转成 Sarah。',
    'Kilominx 从 csTimer 转到 cubing.js：[DR:Q]',
    'Kilominx 从 csTimer 转到 cubing.js：[DR:DL',
    '魔表 ClockDB 转播放器记号：UR(2,?)',
    '自定义彳亍角块 N 后面两个是什么？',
    '按彳亍的棱编码，和 V 在同一块的另一个字母是哪个？',
    '换成 D 呢？', '明天去哪儿玩？',
    '斜转 Sarah 转 WCA：R y，顺便解释每步为什么这么转。',
  ])('defers ambiguous, mixed and unsupported requests: %s', q => expect(puzzleNotationAnswer(q)).toBeUndefined());
});
