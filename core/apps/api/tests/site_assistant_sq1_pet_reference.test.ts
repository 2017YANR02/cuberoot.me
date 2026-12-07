import { describe, expect, it } from 'vitest';
import { sq1ReferenceAnswer } from '../src/utils/site_assistant_sq1_reference.js';
import { petCareAnswer } from '../src/utils/site_assistant_pet_care.js';

describe('project reference questions', () => {
  it('preserves the shape table and drawing tool starting positions', () => {
    const answer = sq1ReferenceAnswer('SQ1 的 4-4 标准串和绘图串分别是什么？')!;
    expect(answer.answer).toContain('标准顺时针串 `eceeeeceee`');
    expect(answer.answer).toContain('绘图预设串 `eeceeeecee`');
    expect(answer.sources[0].href).toBe('/sq1/cs/name');
    expect(sq1ReferenceAnswer('SQ1 的 eccceeec 是什么形状？')?.answer).toContain('Left pawn');
    expect(sq1ReferenceAnswer('SQ1 的 -8 单层有几角几棱？')).toBeUndefined();
    expect(sq1ReferenceAnswer('SQ1 的 Star 逆时针编码怎么写？')).toBeUndefined();
  });

  it('distinguishes notation operands, source ranges and undefined symbols', () => {
    const answer = sq1ReferenceAnswer('SQ1 PBL 的 U 和 u′ 分别怎么展开？')!.answer;
    expect(answer).toContain('`U`：`3,0`');
    expect(answer).toContain('B24:C24');
    expect(answer).toContain("`u'`：`-2,1`");
    expect(sq1ReferenceAnswer('SQ1 PBL 的 pN 有数字写法吗？')?.answer).toContain('未给出');
    expect(sq1ReferenceAnswer('请展开 SQ1 PBL 的 JJ/JJ。')).toBeUndefined();
    expect(sq1ReferenceAnswer('SQ1 的 JJ 和未知记号 XYZ 分别怎么展开？')).toBeUndefined();
  });

  it('uses earned experience and the remaining cooldown independently', () => {
    expect(petCareAnswer('桌宠亲密度 269，几级还差多少点升级？')?.answer).toContain('15 级，升到下一级还差 1 点');
    expect(petCareAnswer('桌宠有 270 点亲密度，徽章几颗星星？')?.answer).toContain('1 个太阳、0 个月亮、0 颗星星');
    expect(petCareAnswer('桌宠刚喂食已经过了 61 秒，还剩多久冷却？')?.answer).toContain('0 秒');
    expect(petCareAnswer('桌宠亲密度 10 是几级，喂食冷却多久？')).toBeUndefined();
    expect(petCareAnswer('桌宠亲密度 1.5 算几级？')).toBeUndefined();
  });
});
