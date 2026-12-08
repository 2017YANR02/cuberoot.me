import { describe, expect, it } from 'vitest';
import { clarifyCompetitor, normalizeTimedThreshold, resumeCompetitorSelection, resumePublicIdentity, unresolvedRequest, withClarificationOptions } from '../src/utils/site_assistant_clarification.js';

describe('cubing language and identity clarification', () => {
  it('uses a strict threshold for both spellings while preserving other constraints', () => {
    expect(normalizeTimedThreshold('今年三阶魔方单次有多少个sub3？')).toBe('今年三阶魔方单次有多少个低于3秒？');
    expect(normalizeTimedThreshold('去年四阶平均统计 SUB-29.5 秒')).toBe('去年四阶平均统计 低于29.5秒');
    expect(normalizeTimedThreshold('翻译“统计三阶 sub3 成绩”')).toContain('sub3');
  });
  it('accepts yes for a single candidate and requires a choice for several',()=>{
    const original={role:'user' as const,content:'Tymon'};
    const one='Which competitor do you mean by “Tymon”?\n1. Tymon Kolasiński (2016KOLA02)';
    expect(resumeCompetitorSelection('yes',[original,{role:'assistant',content:one}])).toBe('2016KOLA02');
    expect(resumeCompetitorSelection('yes',[original,{role:'assistant',content:one+'\n2. Tymon Szalinski (2021SZAL01)'}])).toBe('yes');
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

describe('clarification choices and continuations',()=>{
  it.each(['查一下','发','第二个','打开那个','the second one','look it up'])('requires a referent in an empty conversation: %s',question=>{
    const locale=/[a-z]/i.test(question)?'en':'zh';
    expect(unresolvedRequest(question,locale,[])?.clarificationOptions).toHaveLength(3);
    expect(unresolvedRequest(question,locale,[{role:'assistant',content:'1. OLL  2. PLL'}])).toBeUndefined();
  });
  it.each(['查一下排名','看看成绩','show me rankings'])('offers different result searches for %s',q=>{
    expect(unresolvedRequest(q,/[a-z]/.test(q)?'en':'zh',[])?.clarificationOptions?.every(o=>o.compose)).toBe(true);
  });
  it.each([12,18,30])('retains the query when choosing the meaning of U%i',n=>{
    const choices=unresolvedRequest('查上海比赛三阶U'+n+'组成绩','zh',[])!.clarificationOptions!;
    expect(choices.map(o=>o.label)).toEqual([n+' 岁以下的年龄组','单次低于 '+n+' 秒','主办方设置的 U'+n+' 组']);
    for(const choice of choices){
      expect(choice.reply).toContain('上海比赛三阶');
      expect(unresolvedRequest(choice.reply,'zh',[])).toBeUndefined();
    }
  });
  it.each(['三阶单次低于30秒的有几把','介绍U30年龄组','查上海主办方自定义的U18组成绩','翻译“查询U30组成绩”'])('leaves explicit requests alone: %s',q=>{
    expect(unresolvedRequest(q,'zh',[])).toBeUndefined();
  });
  it('offers actual candidate receipt IDs without changing their spelling',()=>{
    expect(withClarificationOptions({answer:'请说明哪个编号成功或失败：7、007。 [[watch]]',sources:[]},'zh').clarificationOptions?.map(o=>o.reply)).toEqual(['7','007']);
  });
  it.each(['暂时读不到比赛记录，请稍后重试。','今天的说明已经写好。还想让我帮忙吗？','For example, “do you mean a trainer or a timer?”','主要有两类限制。请提供 WCA ID 才能查询个人成绩。'])('does not interrupt an answer: %s',answer=>{
    expect(withClarificationOptions({answer,sources:[]},'zh').clarificationOptions).toBeUndefined();
  });
  it('retains the subject and scope of a public question without changing account identity',()=>{
    const history=[{role:'user' as const,content:'我在中国的三阶排名多少？'},{role:'assistant' as const,content:'请提供你的 WCA ID 或姓名。'}];
    expect(resumePublicIdentity('要查的选手 WCA ID 是 2019wany36',history)).toBe('2019WANY36在中国的三阶排名多少？');
    expect(resumePublicIdentity('要查的选手姓名是王艺衡',history)).toBe('王艺衡在中国的三阶排名多少？');
    expect(resumePublicIdentity('2019WANY36',[{role:'user',content:'我有哪些私人比赛记录？'},history[1]])).toBe('2019WANY36');
  });
});

describe('contextual guesses',()=>{
  it('asks for a comparison metric and keeps both subjects',()=>{
    const q='甲选手和乙选手谁更强';
    const r=unresolvedRequest(q,'zh',[])!;
    for(const {reply} of r.clarificationOptions!) {
      expect(reply).toContain(q);
      expect(unresolvedRequest(reply,'zh',[])).toBeUndefined();
    }
    expect(unresolvedRequest(q,'zh',[{role:'assistant',content:'接下来按最好平均比较。'}])).toBeUndefined();
  });
  it('keeps an explicit competition instead of showing a general registration menu',()=>{
    expect(unresolvedRequest('报名','zh',[{role:'assistant',content:'杭州公开赛报名入口'}])).toBeUndefined();
    expect(unresolvedRequest('报名','zh',[])?.clarificationOptions).toHaveLength(3);
    expect(unresolvedRequest('怎么报名','zh',[])).toBeUndefined();
  });
  it('keeps over and under age groups distinct',()=>{
    expect(unresolvedRequest('国内O30组成绩','zh',[])?.clarificationOptions?.[0].reply).toBe('国内30 岁以上的年龄组成绩');
  });
});

it('suggests interpretations that match the request even if the model only asks for more detail',()=>{
  const prompt={answer:'你能再说清楚一点吗？',sources:[]};
  expect(withClarificationOptions(prompt,'zh',false,'那个训练我想试一下').clarificationOptions?.map(o=>o.reply)).toEqual(['想要练习建议','想打开训练页面']);
  expect(withClarificationOptions(prompt,'zh',false,'列一下排名').clarificationOptions?.map(o=>o.reply)).toEqual(['按单次排名','按平均排名']);
});

it('retains the specific alternatives when a provider writes them as a list',()=>{
  const answer='这里有两种理解。你指的是哪一种？\n1. 一轮中的有效成绩数\n2. 一年中不同选手的人数';
  expect(withClarificationOptions({answer,sources:[]},'zh').clarificationOptions?.map(o=>o.reply)).toEqual(['一轮中的有效成绩数','一年中不同选手的人数']);
});
