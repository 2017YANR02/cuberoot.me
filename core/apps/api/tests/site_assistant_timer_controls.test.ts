import { describe, expect, it } from 'vitest';
import { assistantAnswerHistory } from '@cuberoot/shared/site-assistant';
import { timerControlExample } from '../src/utils/site_assistant_timer_controls.js';

describe('timer settings examples', () => {
  it('uses the last four taps, resets only beyond three seconds and retains the previous setting', () => {
    expect(timerControlExample('节拍器敲击时刻 0,10,400,900,1600 毫秒，最后呢？')?.answer).toContain('113 BPM');
    expect(timerControlExample('节拍器敲击时间 10、3010 毫秒，多少 BPM？')?.answer).toContain('30 BPM');
    expect(timerControlExample('节拍器敲击时刻 0、500、4001 毫秒，末次呢？')?.answer).toContain('显示值仍为 120 BPM');
  });
  it('matches the actual readout near a floating point rounding boundary', () => {
    expect(timerControlExample('节拍器敲击 300,600,1100,1900 毫秒，多少 BPM？')?.answer).toContain('112 BPM');
  });
  it('applies the form parser and can replace a quoted list on the next turn', () => {
    const initial = timerControlExample('观察报时输入「bad，4.9，4，60，65」保留哪些？')!;
    expect(initial.answer).toContain('4、60 秒');
    const last = {role:'assistant', content:assistantAnswerHistory(initial, 'https://cuberoot.me')};
    expect(timerControlExample('那「abc，0，100」留下哪些秒数？', [last])?.answer).toContain('列表为空');
    expect(timerControlExample('那「3」留下哪些秒数？', [last,{role:'assistant',content:'现在说比赛。'}])).toBeUndefined();
  });
  it('treats queue entries as opaque lines and includes duplicates on wraparound', () => {
    expect(timerControlExample('手动打乱队列第5把是什么，队列有多长？列表：\nR U\n\nF, L\nR U')?.answer)
      .toContain('共 3 条打乱。从头循环取，第 5 把是「F, L」');
  });
  it.each([
    ['Shift + Esc','取消'], ['右 Shift','等待'], ['Shift+回车','保留键'], ['Ctrl + Shift + X','浏览器'],
    ['Shift + B','可以绑定'],
  ])('checks the keyboard capture priority for %s', (chord, expected) => {
    expect(timerControlExample('计时器快捷键录制时按「'+chord+'」会怎样？')?.answer).toContain(expected);
  });
  it.each([
    '站内节拍器敲击时刻为 700、300 毫秒，最后呢？',
    '节拍器敲击间隔 300、400 毫秒，最后呢？',
    '计时器快捷键编辑器，换了绑定后旧键会怎样？',
    '观察报时设置里填「1」，另外「2」呢？',
    '手动打乱框「U\nR」，第2把和第3把是什么？',
    '我想打开页面设置观察报时「3」秒。',
  ])('leaves other intents to the agent', q => expect(timerControlExample(q)).toBeUndefined());
});
