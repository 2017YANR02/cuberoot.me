import { describe, expect, it, vi } from 'vitest';
import { ASSISTANT_FEATURE_LINKS, ASSISTANT_MODE_DESTINATIONS, isAssistantNavigationTarget, assistantAnswerHistory, type AssistantMessage } from '@cuberoot/shared/site-assistant';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';
import { assistantNavigationRequest } from '../src/utils/site_assistant_navigation.js';

describe('spoken and typed site navigation',()=>{
  it.each([
    ['打开 ZBLL 识别','/recognize/zbll','open'],
    ['我想练习 ZBLL，打开训练页面。','/alg/3x3/zbll/select','open'],
    ['哪里可以打开二阶求解器？','/scramble/solver?event=222','link'],
  ])('resolves the actual learning destination and user action for %s', (q,path,mode)=>{
    const answer=assistantNavigationRequest(q,[],'zh');
    expect(answer?.actions?.map(a=>a.href)).toEqual([path]);
    expect(answer?.navigation).toBe(mode);
  });
  it('resolves model-listed links in rendered order and only opens on an explicit command',()=>{
    const actions=['pll','oll'].map(set=>({id:'page:'+set,title:set,href:'/recognize/'+set}));
    const shown=assistantAnswerHistory({answer:'1. [[page:oll]] 2. [[page:pll]]',actions,sources:actions.map(a=>({...a,read:false}))},'https://cuberoot.me');
    const history:AssistantMessage[]=[{role:'assistant',content:shown}];
    const second=assistantNavigationRequest('Take me to number two on that list.',history,'en');
    expect(second?.navigation).toBe('open');
    expect(second?.actions?.[0].href).toBe('/recognize/pll');
    expect(assistantNavigationRequest('第一本的入口能再贴一遍吗？我自己过去。',history,'zh')?.navigation).toBe('link');
    expect(assistantNavigationRequest('为什么要打开第二项？',history,'zh')?.navigation).not.toBe('open');
  });
  it('reselects the displayed ordinal from the named menu across a different menu',()=>{
    const h:AssistantMessage[]=[];
    const add=(q:string)=>{
      const reply=assistantNavigationRequest(q,h,'zh')!;
      h.push({role:'user',content:q},{role:'assistant',content:assistantAnswerHistory(reply,'https://cuberoot.me')});
      return reply;
    };
    const timers=add('把所有对战计时入口编号给我');
    const blind=add('盲拧训练的页面能不能全列出来让我选？');
    expect(timers.navigation).toBe('choose');
    expect(blind.navigation).toBe('choose');
    expect(add('回头看对战计时那份列表，打开第3项').actions).toEqual([timers.actions![2]]);
    expect(add('换回盲拧那张菜单，进第二项').actions).toEqual([blind.actions![1]]);
    const link=add('回对战计时原菜单，发第四项的链接，不用开。');
    expect(link.navigation).toBe('link');
    expect(link.actions).toEqual([timers.actions![3]]);
    expect(add('回到对战计时的选项，打开排最后的那一项').actions).toEqual([timers.actions!.at(-1)]);
    expect(assistantNavigationRequest('为什么进第二项？',h,'zh')?.navigation).not.toBe('open');
  });

  it('opens Frame Count without a model or a catalog read even when a provider is configured',async()=>{
    const fetcher=vi.fn<typeof fetch>(async()=>{throw Error('Unexpected network call');});
    const result=await answerSiteQuestion('打开数帧','zh',{key:'test',baseUrl:'https://model.example/v1',model:'qwen3.8-flash'},AbortSignal.timeout(1000),fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.navigation).toBe('open');
    expect(result.actions?.map(a=>a.href)).toEqual(['/frame-count']);
  });
  it.each([
    ['别跳转，把模拟器链接给我就好','link','/sim'],['魔方模拟器怎么进去？','link','/sim'],['模拟器页面在哪里','link','/sim'],['我从哪里能进入模拟器','link','/sim'],['带我去模拟器','open','/sim'],
    ['计时器入口在哪','link','/timer'],['带我去计时器','open','/timer'],
    ['请打开十字训练','open','/cross_trainer'],['带我去查三盲公式','open','/alg/3bld/lookup'],
    ['我想练盲拧','choose','/alg/3bld/memo'],['带我去视频数帧','open','/frame-count'],
    ['我想跟朋友在一台电脑上比一把，帮我打开两个人一起计时的页面','open','/timer?players=2'],
    ['我想跟朋友在一台电脑上比一把帮我打开两个人一起计时的页面','open','/timer?players=2'],
    ['我在和朋友联机，帮我打开两个人一起计时的页面','open','/timer?players=net'],
    ['两个人一起计时的入口在哪里','link','/timer?players=2'],
    ['请打开三阶梯ll公式训练','choose','/alg/3x3/pll/select'],
    ['麻烦你打开两人同屏即时','choose','/timer?players=2'],
    ['带我去皮艾尔艾尔公司训练','choose','/alg/3x3/pll/select'],
    ['带我去皮艾尔艾尔公式训练','choose','/alg/3x3/pll/select'],
    ['请帮我打开三阶 P L L 训练页面','open','/alg/3x3/pll/select'],
    ['公式库入口在哪','link','/alg'],['我想练毛宁','choose','/alg/3bld/memo'],
    ['带我去视频数证','choose','/frame-count'],['恭喜库入口在哪','choose','/alg'],
  ])('%s',async(question,mode,first)=>{
    const answer=await answerSiteQuestion(question,'zh',null,AbortSignal.timeout(1000),async()=>{throw Error('unexpected lookup')});
    expect(answer.navigation).toBe(mode);
    expect(answer.actions?.[0].href).toBe(first);
  });
  it('allows an address request after a no-jump prefix and never opens a conflicting command',()=>{
    expect(assistantNavigationRequest('暂时别跳，给我复盘页面地址。',[],'zh')?.navigation).toBe('link');
    expect(assistantNavigationRequest('暂时别跳，打开复盘页面。',[],'zh')?.navigation).not.toBe('open');
  });
  it('explains the whole-puzzle and stage solvers and keeps their choice order',()=>{
    const answer=assistantNavigationRequest('魔方求解器的两个入口怎么选？',[],'zh')!;
    expect(answer.navigation).toBe('choose');
    expect(answer.answer).toMatch(/scramble\/solver.*整个魔方/);
    expect(answer.answer).toMatch(/nav:\/solver.*XCross/);
    const history:AssistantMessage[]=[{role:'assistant',content:assistantAnswerHistory(answer,'https://cuberoot.me')}];
    expect(assistantNavigationRequest('我选第二个，直接进去',history,'zh')?.actions?.[0].href).toBe('/solver');
  });
  it('lists all registered battle modes and follows the fourth choice',()=>{
    const choices=assistantNavigationRequest('想找对战计时，把不同入口都给我看看',[],'zh')!;
    expect(choices.navigation).toBe('choose');
    expect(choices.actions?.map(a=>a.href)).toEqual(['2','3','4','net'].map(n=>'/timer?players='+n));
    const history:AssistantMessage[]=[{role:'assistant',content:assistantAnswerHistory(choices,'https://cuberoot.me')}];
    expect(assistantNavigationRequest('请打开你刚列的第四个',history,'zh')?.actions).toEqual([choices.actions![3]]);
  });
  it('lists the blindfold trainers while keeping the listed edge trainer selectable',()=>{
    const choices=assistantNavigationRequest('想练盲拧，有哪些训练入口可选？',[],'zh')!;
    expect(choices.actions?.map(a=>a.href)).toEqual(expect.arrayContaining([
      '/alg/3bld/memo','/alg/3bld/edge','/alg/3bld/corner','/alg/3bld/flip','/alg/3bld/twist','/alg/3bld/2c2c','/alg/3bld/2e2e',
    ]));
    const history:AssistantMessage[]=[{role:'assistant',content:assistantAnswerHistory(choices,'https://cuberoot.me')}];
    for (const [question,index] of [['打开第二个',1],['请打开你刚列的第十一项',10]] as const) {
      expect(assistantNavigationRequest(question,history,'zh')?.actions).toEqual([choices.actions![index]]);
    }
  });
  it('reselects from the displayed menu across an open and clarifies a mismatched menu',()=>{
    const choices=assistantNavigationRequest('对战计时一共有哪些入口？把它们列个编号。',[],'zh')!;
    const shown=(r:typeof choices):AssistantMessage=>({role:'assistant',content:assistantAnswerHistory(r,'https://cuberoot.me')});
    const history=[shown(choices)];
    const open=assistantNavigationRequest('帮我进去第3项。',history,'zh')!;
    history.push({role:'user',content:'帮我进去第3项。'},shown(open));
    expect(assistantNavigationRequest('从原菜单进第二项。',history,'zh')?.actions).toEqual([choices.actions![1]]);
    expect(assistantNavigationRequest('刚才盲拧菜单的第二个也帮我打开。',history,'zh')?.actions).toBeUndefined();
  });
  it('keeps an unspecified battle timer ambiguous and opens only the selected mode',()=>{
    const choices=assistantNavigationRequest('请打开对战计时',[],'zh')!;
    expect(choices.navigation).toBe('choose');
    expect(choices.actions?.map(a=>a.href)).toEqual(['/timer?players=2','/timer?players=net']);
    const history:AssistantMessage[]=[{role:'assistant',content:assistantAnswerHistory(choices,'https://cuberoot.me')}];
    expect(assistantNavigationRequest('就打开第二个吧',history,'zh')?.actions).toEqual([choices.actions![1]]);
    expect(assistantNavigationRequest('打开第二个',history,'zh')?.actions).toEqual([choices.actions![1]]);
  });
  it('explains a quoted command using the registered destination without navigating',()=>{
    const preview=assistantNavigationRequest('如果我说“帮我打开双人计时”，会发生什么？',[],'zh');
    expect(preview?.answer).toContain('直接打开「双人计时」');
    expect(preview?.navigation).toBeUndefined();
    expect(preview?.actions).toBeUndefined();
  });
  it('opens each registered feature in its actual view or offers it by name', () => {
    for (const [href,zh,en] of [...ASSISTANT_FEATURE_LINKS, ...ASSISTANT_MODE_DESTINATIONS]) {
      expect(isAssistantNavigationTarget(href),href).toBe(true);
      for (const [lang,command] of [['zh','打开'+zh],['en','open '+en]] as const) {
        const result=assistantNavigationRequest(command,[],lang);
        expect(result?.actions?.map(a=>a.href),command).toContain(href);
      }
    }
  });
  it.each(['/scramble/solver?event=unknown','/meet?view=join&room=1234','//elsewhere.example','/../admin','/docs/edit?id=other'])('rejects unregistered auto-open target %s',href=>{
    expect(isAssistantNavigationTarget(href)).toBe(false);
  });
  it('asks for the document link when no document was identified',()=>{
    const answer=assistantNavigationRequest('打开编辑协作文档',[],'zh');
    expect(answer?.answer).toContain('文档链接');
    expect(answer?.actions).toBeUndefined();
  });
  it('resolves the ordinal in the actual last displayed order and releases it after a new topic',()=>{
    const choices=assistantNavigationRequest('我想练盲拧',[],'zh')!;
    const history:AssistantMessage[]=[{role:'assistant',content:assistantAnswerHistory(choices,'https://cuberoot.me')}];
    expect(assistantNavigationRequest('打开第二个',history,'zh')?.actions).toEqual([choices.actions![1]]);
    history.push({role:'assistant',content:'新的普通回答'});
    expect(assistantNavigationRequest('打开第二个',history,'zh')?.actions).toBeUndefined();
  });
  it.each(['三盲是什么意思','三毛是什么意思','不要打开计时器','打开计时器以后怎么操作','我想知道计时器为什么不准','我想知道怎么让朋友帮我打开双人计时','我想翻译这句话，帮我打开双人计时','我想跟朋友讨论一下，别帮我打开双人计时','三阶梯ll公式训练是什么意思','双人计时比单人计时多了什么'])('keeps %s in chat',q=>{
    expect(assistantNavigationRequest(q,[],'zh')).toBeUndefined();
  });
});
