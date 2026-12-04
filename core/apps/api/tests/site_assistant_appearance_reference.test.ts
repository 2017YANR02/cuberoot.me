import { describe, expect, it } from 'vitest';
import { appearanceReferenceAnswer as answer } from '../src/utils/site_assistant_appearance_reference.js';

describe('appearance catalog questions', () => {
  it('distinguishes a picker sample from the two preset accent variants', () => {
    expect(answer('网站预设白色强调色的菜单色样、浅色和深色值各是什么？')?.answer)
      .toMatch(/菜单色样为 #FFFFFF.*浅色模式为 #52525B.*深色模式为 #F4F4F5/);
  });
  it('keeps custom validation and foreground selection consistent with the picker', () => {
    expect(answer('自定义强调色 #757575 的前景色号是多少？')?.answer).toContain('白字（#FFFFFF）');
    expect(answer('自定义强调色 #767676 的前景色号是多少？')?.answer).toContain('黑字（#000000）');
    expect(answer('自定义强调色 #12345678 是有效格式吗？')?.answer).toContain('无效');
  });
  it('separates themes and scenes with similar English names', () => {
    expect(answer('外观里 Inkstone Blue 是哪个中文主题？')?.answer).toContain('砚青');
    expect(answer('背景 Moonlit Labyrinth 的中文名是什么？')?.answer).toContain('月下迷宫');
  });
  it.each(['打开寒潭主题', '背景 Moonlit Peaks 是用什么相机拍的？', '推荐一个自定义强调色好吗？',
    '外观设置里的 Blueberry 强调色号是多少？', '寒潭主题实际网页正文的色号是多少？'])(
    'leaves navigation, unrelated names and details outside the catalog to other paths: %s', q => expect(answer(q)).toBeUndefined());
});
