import { describe, expect, it } from 'vitest';
import { cubeReferenceAnswer as lookup } from '../src/utils/site_assistant_cube_reference.js';

describe('site display and counting references', () => {
  it('distinguishes the order of faces, inverse prefixes and impossible orientations', () => {
    expect(lookup('计时器朝向 DR 和 RD 各配哪条前缀？')?.answer).toContain("DR：`z2 y'`；RD：`z' y`");
    expect(lookup("计时器朝向前缀「z' y」对应哪个标签？")?.answer).toContain('朝向 RD');
    expect(lookup('计时器朝向菜单能选 FF 吗？')?.answer).toContain('同一面');
    expect(lookup('计时器朝向菜单能选 FB 吗？')?.answer).toContain('相对面');
    expect(lookup('打开计时器朝向菜单')).toBeUndefined();
  });

  it('uses distinct sources for round display and chronological order', () => {
    expect(lookup('本站轮次代码 g、3，按先后排序并注明短标签。')?.answer)
      .toContain('3 → g。g 显示为 R2；3 显示为 R3');
    expect(lookup('轮次标签 Fi 包含哪些代码？')?.answer).toContain('b、c、f');
    expect(lookup('轮次代码 p 显示什么标签？')).toBeUndefined();
  });

  it('preserves sample boundaries, half turns and glued Megaminx moves', () => {
    expect(lookup("多盲打乱逐行数步：「U2 F\nR' L2 D」")?.answer).toContain('第 1 颗：2 步；第 2 颗：3 步');
    expect(lookup('五魔方打乱长度：R++D-- U')?.answer).toContain('3 步');
    expect(lookup('SQ1 打乱长度「/(3,0)/(0,3)/」按站内算几步？')?.answer).toContain('5 步，其中切层 3 刀');
    expect(lookup('五魔方打乱长度「R++oops」')).toBeUndefined();
  });
});
