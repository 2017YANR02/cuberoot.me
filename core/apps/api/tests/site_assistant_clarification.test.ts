import { assistantAnswerHistory } from '@cuberoot/shared/site-assistant';
import { describe, expect, it } from 'vitest';
import { clarifyCompetitor, preferenceContext, normalizeTimedThreshold, resumeCompetitorSelection, resumePublicIdentity, suppliedEdit, unresolvedRequest, withClarificationOptions } from '../src/utils/site_assistant_clarification.js';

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
    const choices=unresolvedRequest(q,/[a-z]/.test(q)?'en':'zh',[])?.clarificationOptions;
    expect(choices).toHaveLength(3);
    expect(choices?.every(o=>o.compose && o.description && o.placeholder && !o.recommended)).toBe(true);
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
  it('recommends the unique ID and gives a separate name entry field',()=>{
    const choices=withClarificationOptions({answer:'请提供 WCA ID 或参赛登记姓名。',sources:[]},'zh').clarificationOptions!;
    expect(choices.filter(choice=>choice.recommended)).toEqual([choices[0]]);
    expect(choices.map(choice=>choice.placeholder)).toEqual(['输入 WCA ID','输入选手姓名']);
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

describe('intent-aware clarification',()=>{
  const ask=(subject:string,labels:string[],previous='')=>withClarificationOptions(
    {answer:'你希望按哪种方式比较？',sources:[]},'zh',true,subject,
    previous?[{role:'user',content:previous},{role:'assistant',content:'可以按单次比较。'}]:[],labels);
  it('distinguishes rankings from results without guessing a metric or a competitor',()=>{
    expect(unresolvedRequest('查成绩','zh',[])?.clarificationOptions?.[0].label).toBe('选手成绩');
    const opts=unresolvedRequest('帮我看看排名吧','zh',[])!.clarificationOptions!;
    expect(opts.map(o=>o.label)).toEqual(['项目排名','选手排名','比赛名次']);
    expect(opts.some(o=>o.recommended)).toBe(false);
    expect(opts[1].reply).toContain('选手排名');
    expect(unresolvedRequest('show me rankings','en',[])?.clarificationOptions?.[0].label).toBe('Event rankings');
    const previous=[{role:'user' as const,content:'刚才说的是三阶平均'}];
    expect(unresolvedRequest('查排名','zh',previous)).toBeUndefined();
    expect(unresolvedRequest('换个话题，查排名','zh',previous)?.clarificationOptions).toEqual(opts);
  });
  it('ranks a specific concern over the default order and avoids already learned material',()=>{
    expect(unresolvedRequest('顶层公式已经会了，但手指卡手，不知道该进哪练','zh',[])?.clarificationOptions)
      .toMatchObject([{label:'练习执行顶层手顺',recommended:true},{label:'练顶层看图识别'}]);
    expect(unresolvedRequest('第一次想报名，从哪开始','zh',[])?.clarificationOptions?.[0])
      .toMatchObject({label:'首次参赛报名流程',recommended:true});
    expect(unresolvedRequest('想报名杭州公开赛，不知道从哪开始','zh',[])).toBeUndefined();
    expect(unresolvedRequest('比较两位选手，最关心成绩波动，按什么比','zh',[])?.clarificationOptions?.[0])
      .toMatchObject({label:'发挥稳定性',recommended:true});
  });
  it('prioritizes corrections and keeps tie order without inventing a recommendation',()=>{
    const labels=['按单次比较','按平均比较','按稳定性比较'];
    const result=ask('那不要看单次，想看发挥波动',labels,'只比较单次');
    expect(result.clarificationOptions).toEqual([{label:'按稳定性比较',reply:'按稳定性比较',recommended:true},{label:'按平均比较',reply:'按平均比较'}]);
    expect(assistantAnswerHistory(result,'https://cuberoot.me')).toContain('1. 按稳定性比较\n2. 按平均比较');
    const tie=ask('单次和平均都行',labels);
    expect(tie.clarificationOptions?.some(o=>o.recommended)).toBe(false);
    expect(tie.clarificationOptions?.map(o=>o.label)).toEqual(labels);
  });
  it('uses related user context, never the assistant suggestion or a discarded topic',()=>{
    const labels=['按单次比较','按平均比较'];
    expect(ask('那继续吧',labels,'更关心平均').clarificationOptions?.[0]).toMatchObject({label:'按平均比较',recommended:true});
    expect(ask('那换个话题',labels,'更关心平均').clarificationOptions).toEqual(labels.map(label=>({label,reply:label})));
  });
  it('removes generic choices and punctuation duplicates without modifying real IDs',()=>{
    const labels=['按平均比较','按平均比较。','其他','按单次比较','自行输入'];
    expect(ask('比较一下',labels).clarificationOptions?.map(o=>o.reply)).toEqual(['按平均比较','按单次比较']);
    const fixed={answer:'选哪个？',sources:[],clarificationOptions:[{label:'007',reply:'007'},{label:'7',reply:'7'}]};
    expect(withClarificationOptions(fixed,'zh',true,'7',[],labels)).toBe(fixed);
  });
  it('does not reorder a numbered list or duplicate it in history',()=>{
    const answer='比较哪项？\n1. 单次\n2. 平均';
    const result=withClarificationOptions({answer,sources:[]},'zh',true,'我更关心平均',[],['单次','平均']);
    expect(result.clarificationOptions?.map(o=>o.label)).toEqual(['单次','平均']);
    expect(assistantAnswerHistory(result,'https://cuberoot.me')).toBe(answer);
  });
  it.each([
    ['请把公告原文发给我。','在这里粘贴原文'],
    ['你想查哪场比赛？','输入比赛名称或链接'],
    ['请告诉我你所在的城市。','输入城市或地区'],
    ['你想查哪个项目？','输入项目名称'],
    ['Sure! Could you paste the text? I can then shorten it.','Paste the text here'],
  ])('asks only for the missing field in %s',(answer,placeholder)=>{
    const choices=withClarificationOptions({answer,sources:[]},answer.startsWith('Sure')?'en':'zh',false,'查排名').clarificationOptions;
    expect(choices).toMatchObject([{compose:true,placeholder}]);
  });
  it('leaves a completed answer and optional invitation alone',()=>{
    expect(withClarificationOptions({answer:'报名已经截止。还想看哪个城市的比赛？',sources:[]},'zh').clarificationOptions).toBeUndefined();
  });
});

it('extracts missing copy even when the provider adds optional questions, and protects quoted requests',()=>{
  const result=withClarificationOptions({answer:'当然可以，把原文贴过来。\n1. 发给谁？\n2. 需要哪种语气？',sources:[]},'zh',false,'请润色一下这份通知');
  expect(result.clarificationOptions).toMatchObject([{label:'提供原文',reply:'',compose:true}]);
  expect(result.answer).not.toContain('发给谁');
  const supplied={answer:'请把原文发给我，谢谢。',sources:[]};
  expect(withClarificationOptions(supplied,'zh',false,'请润色这句：“原文发我”')).toEqual(supplied);
  const english=withClarificationOptions({answer:'Sure — just paste the current version here.',sources:[]},'en',false,'Please shorten my club intro.');
  expect(english.clarificationOptions).toMatchObject([{label:'Provide the original text',reply:'',compose:true}]);
});

it('does not recommend an incompatible format even when it matches the budget',()=>{
  const q='社团办线下活动，预算很少，不想办竞速赛，先让我选方向';
  const result=withClarificationOptions({answer:'想怎么安排？',sources:[]},'zh',true,q,[],
    ['纯线上，费用最低','线下竞速赛','线下破冰活动','魔方拼画']);
  expect(result.clarificationOptions?.map(o=>o.label)).toEqual(['线下破冰活动','魔方拼画']);
});

it('keeps a deferred plan on hold for a bare selection but honors an explicit change of task',()=>{
  const original='我更关心稳定性，先让我挑一个方向，不要直接写方案。';
  const result=withClarificationOptions({answer:'选哪个指标？',sources:[]},'zh',true,original,[],
    ['用 ao5 和 mo3 的差距','看成绩波动','看失误率']);
  expect(result.clarificationOptions?.map(o=>o.reply)).toEqual(['看成绩波动','看失误率']);
  const history=[{role:'user' as const,content:original},
    {role:'assistant' as const,content:assistantAnswerHistory(result,'https://cuberoot.me')}];
  expect(preferenceContext('看成绩波动',history)?.deferred).toBe(true);
  expect(preferenceContext('看成绩波动，现在给出完整方案',history)).toBeUndefined();
  expect(preferenceContext('看成绩波动',[])).toBeUndefined();
});

describe('continuing the displayed preference question',()=>{
  const goal='社团迎新，先让我选一种活动形式。';
  const history=[{role:'user' as const,content:goal},
    {role:'assistant' as const,content:'想办什么活动？\n1. 接力赛\n2. 自由交流茶话会\n3. 教学配对'}];
  it.each(['我选第二个。请用两句话说怎么玩。','第２项，请说说玩法','the second one','option 2','2','自由交流茶话会'])('binds %s to the visible second label',question=>{
    expect(preferenceContext(question,history)).toEqual({goal,label:'自由交流茶话会',deferred:false});
  });
  it.each(['第二个和第三个都行','第一个，改选第二个','第四个','第二名是谁','2.51 秒','我换个问题','第二个案例'])('does not guess a unique preference for %s',question=>{
    expect(preferenceContext(question,history)).toBeUndefined();
  });
  it('does not apply a preference to unrelated lists or later topic changes',()=>{
    expect(preferenceContext('第二个',[{role:'user',content:'列出前几名'},history[1]])).toBeUndefined();
    const chosen=[...history,{role:'user' as const,content:'第二个'},{role:'assistant' as const,content:'可以分桌聊天。'}];
    expect(preferenceContext('只剩十分钟，怎么缩短？',chosen)?.label).toBe('自由交流茶话会');
    expect(preferenceContext('换个话题，今天怎么练习？',chosen)).toBeUndefined();
  });
  it('ranks the bottleneck above an existing skill and drops unsupported case counts before storing labels',()=>{
    const question='我认图慢，公式执行很熟，先让我挑一个训练方向。';
    const result=withClarificationOptions({answer:'练哪一项？',sources:[]},'zh',true,question,[],
      ['强化公式执行','练 OLL 61 个公式的识别速度']);
    expect(result.clarificationOptions?.[0]).toEqual({label:'练 OLL 公式的识别速度',reply:'练 OLL 公式的识别速度',recommended:true});
    const prompt=assistantAnswerHistory(result,'https://cuberoot.me');
    expect(preferenceContext('第一个',[{role:'user',content:question},{role:'assistant',content:prompt}])?.label).toBe(result.clarificationOptions?.[0].reply);
  });
});

it('keeps a chosen activity on hold until the user explicitly asks to proceed',()=>{
  const history=[{role:'user' as const,content:'先让我选一种活动方式，不要直接写方案。'},
    {role:'assistant' as const,content:'想选哪个？\n1. 安静练习\n2. 书面交流'}];
  expect(preferenceContext('第一项',history)?.deferred).toBe(true);
  expect(preferenceContext('第一项，谢谢',history)?.deferred).toBe(true);
  expect(preferenceContext('第一项，现在给我玩法',history)?.deferred).toBe(false);
  const selected=[...history,{role:'user' as const,content:'第一项'},{role:'assistant' as const,content:'已选择安静练习。'}];
  expect(preferenceContext('现在给我一个具体的玩法。',selected)).toMatchObject({label:'安静练习',deferred:false});
  expect(preferenceContext('现在给我一个链接。',selected)).toBeUndefined();
});

it('retains the original editing instruction when the assistant requests the draft in prose',()=>{
  const instruction='请润色我稍后发来的社团交流通知，保留时间地点。';
  const prompt=withClarificationOptions({answer:'好的，请发送通知内容。',sources:[]},'zh',false,instruction);
  expect(prompt.clarificationOptions).toMatchObject([{label:'提供原文',reply:'',compose:true}]);
  const history=[{role:'user' as const,content:instruction},
    {role:'assistant' as const,content:assistantAnswerHistory(prompt,'https://cuberoot.me')}];
  const text='星期五下午四点，北楼二层，带上魔方。';
  expect(suppliedEdit(text,history)).toEqual({text,instruction});
  expect(suppliedEdit('换个问题，明天有比赛吗？',history)).toBeUndefined();
  expect(suppliedEdit(text,[])).toBeUndefined();
});
