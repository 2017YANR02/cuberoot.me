import { describe, expect, it } from 'vitest';
import { trainingReferenceAnswer as answer } from '../src/utils/site_assistant_training_reference.js';

describe('lookup in the published training data', () => {
  it('keeps signs, order and direction for OLL labels', () => {
    expect(answer('OLL 的代号 O- 和 O+ 分别对应哪个编号？')?.answer).toContain('O- 对应 OLL 6；O+ 对应 OLL 5');
    expect(answer('OLL 第 60 号有短名吗？')?.answer).toContain('未收录');
    expect(answer('OLL 1 至 10 的简称分别是什么？')).toBeUndefined();
    expect(answer('详细复盘 OLL 27')).toBeUndefined();
  });
  it('reads the mnemonic dictionary and leaves personal mnemonics alone', () => {
    expect(answer('三盲词卡 FS 和 VA 分别是什么？')?.answer).toContain('FS：风扇；VA：默认词表未收录');
    expect(answer('反查三盲联想词「风扇」的字母。')?.answer).toContain('对应 FS');
    expect(answer('帮我为三盲联想词 FS 编一个故事。')).toBeUndefined();
  });
  it('grades the answer in its actual role and uses the correct length unit', () => {
    expect(answer('社区题我答「GAN」，关键词是「GAN356」，算对吗？')?.answer).toContain('判错');
    expect(answer('社区题我答「ＧＡＮ-356」，关键词是「GAN」，算对吗？')?.answer).toContain('判对');
    expect(answer('社区出题，单个选项写了 160 个汉字，超限吗？')?.answer).toContain('160 字未超过');
    expect(answer('社区出题选项数量上限是多少？')).toBeUndefined();
  });
});
