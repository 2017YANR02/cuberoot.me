import { describe, expect, it } from 'vitest';
import { practiceReference } from '../src/utils/site_assistant_practice_reference.js';
import { conversationRuling } from '../src/utils/site_assistant_regulations.js';
import { personalRankRequest } from '../src/utils/site_assistant_scope.js';

describe('practice and ranking follow-ups', () => {
  it('uses the labels in either order and rejects fractional counts', () => {
    expect(practiceReference('STM 19 turns 24，复盘里合并了几对？', [], 'zh')?.answer).toContain('24 − 19 = 5');
    expect(practiceReference('28 physical turns but 24 STM, which moves merged?', [], 'en')?.answer).toContain('cannot identify');
    expect(practiceReference('Turns 23.5，STM 21，差多少？', [], 'zh')).toBeUndefined();
  });
  it('keeps only the requested PLL destination', () => {
    const history = [{ role: 'user' as const, content: '两面认 PLL 怎么练习？' }];
    expect(practiceReference('把刚才的指南发来，只要指南链接。', history, 'zh')?.actions?.map(a => a.href)).toEqual(['/recognize/pll/guide']);
  });
  it('reuses only the unchanged counter in a correction', () => {
    const history = [{role: 'user' as const, content: '之前有 50 turns 和 43 STM'}];
    expect(practiceReference('Turns 不变，STM 更正为 42', history, 'zh')?.answer).toContain('50 − 42 = 8');
    expect(practiceReference('Turns 不变，STM 更正为 42', [], 'zh')).toBeUndefined();
    expect(practiceReference('The physical turns column is 50. The STM column is 43.', [], 'en')?.answer).toContain('50 − 43 = 7');
  });
  it('keeps a drill explanation and both destinations when only the viewing angle is restricted', () => {
    const answer = practiceReference('两面认 PLL，怎么只看前右两面？先读指南再用哪个训练？', [], 'zh');
    expect(answer?.actions?.map(a => a.href).sort()).toEqual(['/recognize/pll','/recognize/pll/guide']);
    expect(answer?.answer).toContain('灯眼');
  });
  it('applies a revised start time only to an established ordinary inspection', () => {
    const edit = '同样条件提前到 16.31 秒启动，改判什么？';
    const history = [{ role: 'user', content: '普通三阶，观察 17.25 秒开表，怎么判？' }];
    expect(conversationRuling(edit, history).current).toEqual({ kind: 'standard', times: [16.31] });
    expect(conversationRuling(edit, []).current).toBeUndefined();
  });
  it('preserves the region and both metrics when switching events', () => {
    const history = [{ role: 'user', content: '看看我在中国的三阶单次和平均排名。' }];
    expect(personalRankRequest('换成四阶，国家和两项口径都照旧。', history)).toEqual({event:'444',rankRegion:'CN',metric:undefined});
    expect(personalRankRequest('换成四阶，只看去年拿的名次。', history)).toBeUndefined();
  });
});
