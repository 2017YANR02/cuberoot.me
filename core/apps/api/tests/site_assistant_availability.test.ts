import { describe, expect, it, vi } from 'vitest';
import { assistantAnswerHistory, isAssistantNavigationTarget, type AssistantMessage, type AssistantThinkingMode } from '@cuberoot/shared/site-assistant';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';
import { assistantFeatureAvailability } from '../src/utils/site_assistant_navigation.js';

const config={key:'fixture',model:'qwen3.8-flash',baseUrl:'https://model.invalid'};
const original='是否有自动分解还原公式步骤的功能？';
async function direct(question:string,lang:'zh'|'en'='zh',mode:AssistantThinkingMode='auto',history:AssistantMessage[]=[]) {
  const fetcher=vi.fn<typeof fetch>(async()=>{throw Error('Unexpected request');});
  const result=await answerSiteQuestion(question,lang,config,AbortSignal.timeout(3000),fetcher,history,undefined,undefined,'UTC',[],mode);
  expect(fetcher).not.toHaveBeenCalled();
  expect(result.answer).not.toMatch(/无法确认|证据未能/);
  for(const action of result.actions??[]){
    expect(isAssistantNavigationTarget(action.href)).toBe(true);
    expect(result.sources).toContainEqual({...action,read:false});
    expect(result.answer).toContain('[['+action.id+']]');
  }
  return result;
}

describe('site capability questions',()=>{
  it.each(['auto','fast','deep'] as const)('distinguishes step playback from recorded stages in %s',async mode=>{
    const result=await direct(original,'zh',mode);
    expect(result.answer).toMatch(/^有。.*模拟器.*计时器/);
    expect(result.answer).toMatch(/解法.*上一步.*下一步/);
    expect(result.answer).toMatch(/转动记录.*成绩详情.*自动分段.*不能/);
    expect(result.navigation).toBe('choose');
    expect(result.actions?.map(a=>a.href)).toEqual(['/sim','/timer']);
  });

  it.each(['这个网站是否提供自动拆解魔方还原公式的功能？','请问一下，还原公式分解功能在哪里？','可以在 CubeRoot 上自动分解公式步骤吗？','有没有自动分解还原公式步骤的功能？如果有，请给我跳转链接。'])('keeps both options for %s',async question=>{
    const result=await direct(question);
    expect(result.actions?.map(a=>a.href)).toEqual(['/sim','/timer']);
  });

  it('resolves the second entry only when subsequently asked',async()=>{
    const shown=assistantAnswerHistory(await direct(original),'https://cuberoot.me');
    const next=await direct('打开第二个','zh','auto',[{role:'user',content:original},{role:'assistant',content:shown}]);
    expect(next.navigation).toBe('open');
    expect(next.actions?.map(a=>a.href)).toEqual(['/timer']);
  });

  it.each([
    ['这个网站能把公式一步步演示吗？','/sim'],
    ['有模拟器吗？','/sim'],
    ['请问，本站有没有 PLL 识别训练功能？有的话给我链接','/recognize/pll'],
    ['可以自动分段分析智能魔方的还原吗？','/timer'],
    ['有没有换位子分解的功能？','/alg/commutator'],
    ['有没有三阶视频自动复盘？','/frame-count?mode=detector'],
    ['网站支持逐帧计时吗？','/frame-count'],
    ['三阶求解','/scramble/solver?event=333'],
    ['能不能用本站给二阶涂色求解？','/scramble/solver?event=222'],
    ['有十字最优解训练吗？','/alg/3x3/cross'],
    ['CubeRoot有战队目录吗？','/wca/teams'],
    ['网站有没有双人计时功能？','/timer?players=2'],
    ['支持批量生成打乱吗？','/scramble/gen?mode=batch'],
    ['Does CubeRoot have a timer?','/timer'],
    ['Can I play an algorithm step by step?','/sim'],
    ['Is there a PLL recognition trainer?','/recognize/pll'],
  ])('supplies a single verified link without redirecting: %s',async(q,path)=>{
    const result=await direct(q,/^(Can|Does|Is) /.test(q)?'en':'zh');
    expect(result.answer).toMatch(/^(?:有。|Yes\.)/);
    expect(result.navigation).toBe('link');
    expect(result.actions?.map(a=>a.href)).toEqual([path]);
  });

  it('can resolve multiple catalog entries without dropping the second',async()=>{
    const result=await direct('有没有计时器和模拟器？');
    expect(result.actions?.map(a=>a.href)).toEqual(['/timer','/sim']);
  });
  it('keeps both requests and explains how to get TPS',async()=>{
    const result=await direct('我想在CubeRoot上用智能魔方连计时器练十字最优解，再顺便给我的三阶录像数帧算TPS，这两个功能分别在网站的哪个页面？直接给链接。');
    expect(result.actions?.map(a=>a.href)).toEqual(['/alg/3x3/cross','/frame-count']);
    expect(result.answer).toMatch(/智能魔方[\s\S]*步数除以用时/);
  });
  it('does not promise video attachments or infer timestamps from a formula',async()=>{
    const result=await direct('Can i give u some videos','en');
    expect(result.answer).toContain('not video files');
    expect(result.actions?.[0].href).toBe('/frame-count?mode=detector');
    const stages=await direct('可以只靠公式算出每段用时吗？');
    expect(stages.answer).toMatch(/^不能。/);
    expect(stages.actions?.[0].href).toBe('/timer');
  });
  it('lets an underspecified question ask for a rule category',async()=>{
    expect((await direct('有对应的规则吗')).clarificationOptions).toHaveLength(3);
    expect((await direct('为我解释一下 WCA 的规则')).actions?.map(a=>a.href)).toEqual(['/regulation/rules','/regulation/full']);
  });
  it.each([
    'WCA比赛里三阶魔方允许用带磁悬浮和AI自动还原功能的魔方吗？',
    '有没有 Tperm 的公式？','帮我翻译“是否有自动分解还原公式步骤的功能？”',
    '是否有自动分解任意数学公式步骤的功能？','有没有视频复盘自动上传所有聊天记录的功能？',
    '有没有自动分解公式并解释每一步原理的功能？','打开模拟器','有模拟器和离线手写翻译吗？',
    'Does the timer automatically publish results?','有管理后台用户管理功能吗？',
    '有什么网站支持自动分解公式？','有对应的规则吗',
  ])('does not affirm a partial, private or unrelated match: %s',q=>{
    expect(assistantFeatureAvailability(q,'zh')).toBeUndefined();
  });
});

describe('capability descriptions and ordered menu references',()=>{
  it.each([
    ['能把一条公式逐步播放吗？',['/sim']],
    ['用智能魔方录了一把，在哪儿看分步分析？',['/timer']],
    ['请问，是否支持三人同机计时？',['/timer?players=3']],
    ['这里有没有盲拧记忆训练？',['/alg/3bld/memo']],
    ['本站支持批量生成打乱和导入打乱文本吗？',['/scramble/gen?mode=batch','/scramble/gen?mode=paste']],
    ['有没有 PLL、OLL 和 ZBLL 识别训练？',['/recognize/pll','/recognize/oll','/recognize/zbll']],
    ['有二阶和三阶求解器吗？',['/scramble/solver?event=222','/scramble/solver?event=333']],
    ['这里有数帧和视频复盘两个入口吗？',['/frame-count','/frame-count?mode=detector']],
    ['能在模拟器上画箭头吗？',['/sim?tool=draw']],
    ['是否支持查看历史会议？',['/meet?view=past']],
    ['本站有 WCA 比赛列表吗？',['/wca/comp?view=list']],
    ['Can I practise OLL recognition here?',['/recognize/oll']],
    ['Is there a cube simulator and a timer?',['/sim','/timer']],
  ] as const)('preserves the requested tools and order for %s',async(q,expected)=>{
    const result=await direct(q,/^[A-Z]/.test(q)?'en':'zh');
    expect(result.actions?.map(action=>action.href)).toEqual(expected);
    expect(result.navigation).toBe(expected.length>1?'choose':'link');
    expect(result.answer).toMatch(/^(有。|Yes\.)/);
  });
  it.each([
    ['我只知道总用时，能推断每段用时吗？','/timer',/不能/],
    ['网站能按城市筛选战队吗？','/wca/teams',/不能按城市筛选/],
    ['可以在聊天框直接传录像吗？','/frame-count?mode=detector',/不支持/],
  ] as const)('answers limits explicitly: %s',async(q,path,limit)=>{
    const result=await direct(q);
    expect(result.answer).toMatch(limit);
    expect(result.actions?.map(a=>a.href)).toEqual([path]);
  });
  it.each(['有二阶和不存在的设备求解器吗？','有 PLL 和 XYZ 识别训练吗？','你们可以让视频复盘自动发到群里吗？','我朋友在比赛中能不能用计时器？'])('does not guess from a single known noun: %s',q=>{
    expect(assistantFeatureAvailability(q,'zh')).toBeUndefined();
  });
  it('keeps the original list and honours a later link-only instruction',async()=>{
    const history:AssistantMessage[]=[];
    const turn=async(q:string)=>{
      const r=await direct(q,'zh','auto',history);
      history.push({role:'user',content:q},{role:'assistant',content:assistantAnswerHistory(r,'https://cuberoot.me')});
      return r;
    };
    await turn('网站有计时器和模拟器两个工具吗？');
    expect((await turn('打开第二项')).navigation).toBe('open');
    const link=await turn('原来第一项只给我链接就好');
    expect(link.navigation).toBe('link');
    expect(link.actions?.map(a=>a.href)).toEqual(['/timer']);
    expect(link.answer).toBe('[[nav:/timer]]');
  });
});

it('uses refreshed public titles only for an exact registered destination',async()=>{
  const answer=async(question:string,title:string,lang:'zh'|'en')=>{
    const fetcher=vi.fn<typeof fetch>(async url=>{
      expect(String(url)).toMatch(/assistant\/pages.json$/);
      return Response.json({updated:'2026-12-16T00:00:00.000Z',pages:[{lang,href:'/timer',title,text:''}]});
    });
    const reply=await answerSiteQuestion(question,lang,null,AbortSignal.timeout(3000),fetcher);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(reply.navigation).toBe('link');
    expect(reply.actions?.map(a=>a.href)).toEqual(['/timer']);
    expect(reply.sources[0].read).toBe(false);
  };
  await answer('本站有没有定时操练这个工具？','定时操练','zh');
  await answer('Does CubeRoot have a timed drills page?','Timed drills','en');
});
it('does not turn a conditional claim, ambiguous title or private page into a feature link',async()=>{
  const {publishedFeatureLink,publishedFeatureSubject}=await import('../src/utils/site_assistant_navigation.js');
  const page={lang:'zh' as const, title:'专项练习',href:'/timer'};
  expect(publishedFeatureLink('专项练习','zh',[page,{...page,href:'/sim'}])).toBeUndefined();
  expect(publishedFeatureSubject('网站有专项练习以及自动转发功能吗？')).toBeUndefined();
  expect(publishedFeatureLink('自动转发','zh',[page])).toBeUndefined();
  for(const href of ['/admin','/dev/abc','/teachers','//external.example','/nonexistent']){
    expect(publishedFeatureLink('专项练习','zh',[{...page,href}])).toBeUndefined();
  }
});
