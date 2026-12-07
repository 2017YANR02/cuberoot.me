import { describe, expect, it } from 'vitest';
import { clarifyCompetitor, normalizeTimedThreshold, resumeCompetitorSelection } from '../src/utils/site_assistant_clarification.js';

describe('cubing language and identity clarification', () => {
  it('uses a strict threshold for both spellings while preserving other constraints', () => {
    expect(normalizeTimedThreshold('今年三阶魔方单次有多少个sub3？')).toBe('今年三阶魔方单次有多少个低于3秒？');
    expect(normalizeTimedThreshold('去年四阶平均统计 SUB-29.5 秒')).toBe('去年四阶平均统计 低于29.5秒');
    expect(normalizeTimedThreshold('翻译“统计三阶 sub3 成绩”')).toContain('sub3');
  });
  it('preserves both subjects, period and metric when selecting by button or ordinal', () => {
    const original = '对比下今年耿暄一和王一恒的三阶魔方平均';
    const result = clarifyCompetitor({sources:[],artifacts:[],evidence:[{name:'Yiheng Wang (王艺衡)',wcaId:'2015WANY01',match:'pinyin',worldRank:2}]}, '王一恒',original,'zh')!;
    const expected = '对比下今年耿暄一和2015WANY01的三阶魔方平均';
    expect(result.clarificationOptions?.[0].reply).toBe(expected);
    const history = [{role:'user',content:original},{role:'assistant',content:result.answer}] as const;
    expect(resumeCompetitorSelection('第一位',[...history])).toBe(expected);
    expect(resumeCompetitorSelection('我选第一个',[...history])).toBe(expected);
    expect(resumeCompetitorSelection('王艺衡',[...history])).toBe(expected);
    expect(resumeCompetitorSelection('我指的是王艺衡',[...history])).toBe(original.replace('王一恒','王艺衡'));
    const second = clarifyCompetitor({sources:[],artifacts:[],evidence:[{name:'Xuanyi Geng (耿暄一)',wcaId:'2023GENG02',match:'pinyin'}]}, '耿暄一',expected,'zh')!;
    expect(resumeCompetitorSelection('第一位',[...history,{role:'user',content:'第一位'},{role:'assistant',content:second.answer}]))
      .toBe('对比下今年2023GENG02和2015WANY01的三阶魔方平均');
    expect(resumeCompetitorSelection('第一位',[])).toBe('第一位');
  });
});
