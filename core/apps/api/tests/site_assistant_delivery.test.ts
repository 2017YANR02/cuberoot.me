import {describe, expect, it, vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {focusedConversation,focusedProse,translationLine,practiceAllocation,renderPracticePlan,keepLookahead,shortDrillGuide,previousDrill,titleEdits} from '../src/utils/site_assistant_focused.js';
import {focusedIssues,focusedTask,comparedRates,settleFocusedLayout,equalRemainder,speakingTime,checkExampleStatistics,selectedAdvice} from '../src/utils/site_assistant_task.js';
import {assistantBudget} from '../src/utils/site_assistant_latency.js';
import {compareAwardShares,publisherPage,publisherText,verifiedLabels} from '../src/utils/site_assistant_public_document.js';

describe('Agent response delivery',()=>{
  it('reserves delivery time without cancelling required checks',()=>{
    const fresh=assistantBudget();
    expect(fresh.fits('secondSearch')).toBe(true);
    const late=assistantBudget(performance.now()-3000);
    expect(late.fits('secondSearch')).toBe(false);
    expect(late.fits('extraReview')).toBe(true);
    expect(assistantBudget(performance.now()-4100).fits('extraReview')).toBe(false);
  });
  it('keeps a draft reference local and leaves real lookups to tools',()=>{
    const history=[{role:'user' as const,content:'拟一则学校义卖通知'}];
    expect(focusedConversation('请把最新稿译成英文',history)).toBe(true);
    for(const q of ['查一下最新天气','按官方网站最新版本修改','现在的比赛成绩呢？','查 2010TEST01 的排名'])
      expect(focusedConversation(q,history)).toBe(false);
  });
  it('detects a scalar format error even with correct arithmetic',()=>{
    const task=focusedTask('只输出每箱数量的数字',[]);
    expect(focusedIssues(task,'2+5=7')).not.toEqual([]);
    expect(focusedIssues(task,'7')).toEqual([]);
  });
  it('distinguishes an embedded reference from a new target',()=>{
    const page='https://www.python.org/downloads/release/python-3100/';
    expect(publisherPage('页面上怎么描述 PEP 604？',page)).toBe(page);
    expect(publisherPage('改查 PEP 604 原文',page)).toBe('https://peps.python.org/pep-0604/');
    expect(publisherPage('把刚才这句翻译成法语',page)).toBe(page);
    expect(publisherPage('翻译成法语：下午好',page)).toBeUndefined();
  });
  it('only compares fractions if every listed share reconciles',()=>{
    const shares=(...parts:string[])=>parts.map(s=>'Prize share: '+s).join(' ');
    expect(compareAwardShares(shares('1/2','1/3','1/6'))).toContain('一样多');
    expect(compareAwardShares(shares('1/4','1/2','1/4'))).toContain('其余得主合计更多');
    for(const incomplete of [shares('1/2','1/4'),shares('1/2','1/2','?'),shares('1/0','1/4')])
      expect(compareAwardShares(incomplete)).toBeUndefined();
  });
  it.each(['deep','fast','auto'] as const)('sends the selected effort for a rewrite in %s',async mode=>{
    const requests: Record<string,unknown>[]=[];
    const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
      requests.push(JSON.parse(String(init?.body)));
      return Response.json({id:'test',object:'chat.completion',created:1,model:'qwen3.8-flash',
        choices:[{index:0,message:{role:'assistant',content:requests.length===1?'Welcome to our reading club.':'OK'},finish_reason:'stop'}],
        usage:{prompt_tokens:50,completion_tokens:10,total_tokens:60}});
    });
    const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
    const result=await answerSiteQuestion('请把最新稿译成英文','zh',config,new AbortController().signal,fetcher,
      [{role:'user',content:'拟一则读书会通知'},{role:'assistant',content:'欢迎参加读书会。'}],undefined,undefined,'UTC',[],mode);
    expect(requests[0].enable_thinking).toBe(mode==='deep');
    expect(result.answer).toContain('reading club');
  });
});


it('uses cross-products at a tie after a score edit and drops ambiguous corrections',()=>{
  const turns=['甲答对5道共12道，乙答对4道共10道，比较正确率。','乙多答对1道，题量不变。','甲还需多答对几道才能超过？'];
  expect(comparedRates(turns)).toMatchObject({subject:'甲',additionalCorrectForStrictlyHigher:2,additionalCorrectForAtLeast:1});
  expect(comparedRates([...turns,'改回原先的题量'])).toBeUndefined();
});

it('unwraps prose without allowing invented tool responses or source identifiers',()=>{
  expect(focusedProse('{"answerKind":"general","answer":"Good morning."}')).toBe('Good morning.');
  expect(focusedProse('{"answerKind":"general","answer":"123","sourceIds":["unknown"]}')).toBeUndefined();
  expect(focusedProse('{"answerKind":"general","answer":"123","calls":[]}')).toBeUndefined();
});

it('keeps the latest stock, deduction and divisor separate',()=>{
  const turns=['有42张，先预留6张，剩余平分给三人。','原有56张。','取走的数量改为十六张。','人数增加到五人，只给每人张数的数字。'];
  expect(equalRemainder(turns)).toMatchObject({total:56,removed:16,groups:5,perGroup:8});
  const history=turns.slice(0,-1).map(content=>({role:'user' as const,content}));
  expect(settleFocusedLayout(focusedTask(turns.at(-1)!,history),'16')).toBe('8');
  for(const q of ['后来又多拿9张。','只预留1张，改为4人。','原有9张。'])
    expect(equalRemainder([...turns,q])).toBeUndefined();
});

it('recalculates an inclusive threshold and preserves explanations',()=>{
  const history=['甲答对5道共12道，乙答对4道共10道，比较正确率。','乙多答对1道，题量不变。','甲还需多答对几道才能超过？']
    .map(content=>({role:'user' as const,content}));
  expect(settleFocusedLayout(focusedTask('如果只求不低于，答案会改变吗？',history),'不变')).toContain('还需答对 1 道');
  expect(settleFocusedLayout(focusedTask('如果只求不低于，请解释变化。',history),'详解')).toBe('详解');
});

it('selects from the visible revision and avoids ambiguous references',()=>{
  const h=[{role:'assistant' as const,content:'1. 秋游\n2. 野餐\n3. 环湖'}];
  expect(translationLine('只把最后一条译成日文',h)).toBe('环湖');
  expect(translationLine('只把原始第一条译成日文',h)).toBeUndefined();
  expect(translationLine('仅把第四条译成英文',h)).toBeUndefined();
});

it('accounts for logging in each revised time budget without overwriting explicit splits',()=>{
  const h=[{role:'user' as const,content:'我的训练安排要留时间做记录'}];
  for(const minutes of [3,6,7,15,30]){
    const allocation=practiceAllocation('今天只有'+minutes+'分钟',h);
    expect(allocation?.seconds.reduce((a,b)=>a+b)).toBe(minutes*60);
  }
  expect(practiceAllocation('十分钟中有三分钟用来记录',h)).toBeUndefined();
});

it('uses the revised speaker allocation before adding group time',()=>{
  const turns=['24人分队，8人一组并行，每人轮流发言40秒。','给每人增加5秒。','每组结束后留一分钟总结。'];
  expect(speakingTime(turns)).toMatchObject({seconds:45,elapsed:420,groups:3});
  expect(speakingTime([...turns,'各组依次进行。'])).toMatchObject({elapsed:1260});
  expect(speakingTime([...turns,'取消记录时间。'])).toBeUndefined();
  expect(speakingTime([turns[0].replace('24人','25人')])).toBeUndefined();
});

it('rejects labels absent from the source and conflicting target qualifiers',()=>{
  expect(verifiedLabels('The Example Title (TET)','The Example Title','英文标题','zh')).toBe('The Example Title');
  expect(verifiedLabels('The Example Title (TET)','The Example Title (TET)','英文标题','zh')).toBe('The Example Title (TET)');
  const excerpt='DNA vaccines against XYZ.';
  expect(verifiedLabels('DNA疫苗',excerpt,'哪类疫苗','zh')).toContain('XYZ');
  expect(verifiedLabels('DNA疫苗',excerpt+' DNA vaccines against ABC.','哪类疫苗','zh')).toBe('DNA疫苗');
  expect(verifiedLabels('DNA疫苗',excerpt,'只说哪类疫苗','zh')).toBe('DNA疫苗');
});

it('keeps generated practice steps while assigning exact durations',()=>{
  const plan=practiceAllocation('训练计划共七分钟，要记录结果。',[])!;
  expect(renderPracticePlan(plan,'慢练熟悉的一组动作。')).toContain('180 秒，慢练熟悉的一组动作。');
  expect(renderPracticePlan(plan,'先练十分钟')).toBeUndefined();
  expect(renderPracticePlan(plan,'NEED_TOOLS')).toBeUndefined();
  const action='做当前动作时先观察下一步';
  expect(renderPracticePlan(plan,'用十秒预判下一步',action)).toContain(action);
  expect(renderPracticePlan(plan,'先练十分钟','先练八分钟')).toBeUndefined();
  expect(renderPracticePlan(plan,'NEED_TOOLS',action)).toBeUndefined();
});

it('distinguishes the requested duration units from an additional interval',()=>{
  const seed='20人分组，5人一组同时开始，每人轮流讲35秒，一组多少分钟多少秒？';
  const turns=[seed,'每人多给25秒。','每组结束后留12分钟总结。','各组依次进行。'];
  expect(speakingTime(turns)).toMatchObject({size:5,groups:4,seconds:60,extra:720,elapsed:4080});
  expect(speakingTime([seed+'另有3分钟休息'])).toBeUndefined();
  expect(speakingTime([seed,'每人增加20秒，再增加5秒。'])).toBeUndefined();
});

it('flags dimensional errors and leaked negative writing instructions',()=>{
  expect(focusedIssues(focusedTask('我想练习预判，避免漏看动作。',[]),'提速时加大间隔。')).not.toEqual([]);
  expect(focusedIssues(focusedTask('练习中怎么兼顾准确和速度？',[]),'放慢到准确率的80%。')).not.toEqual([]);
  expect(focusedIssues(focusedTask('Draft a letter. Do not promise a date.',[]),'No promise on the date.')).not.toEqual([]);
});

it('does not flag a shorter interval as slowing down',()=>{
  const prompt='我练习时看漏动作，怎样训练预判？';
  const task=focusedTask(prompt,[]);
  expect(focusedIssues(task,'无失误后缩短间隔来提速。')).toEqual([]);
  expect(focusedIssues(task,'加大间隔来提速。')).not.toEqual([]);
  expect(shortDrillGuide([prompt,'如何自测？'])).toBeTruthy();
  expect(shortDrillGuide([prompt,'打开训练链接'])).toBeUndefined();
});

it('reconciles the mean and median only for one plain series in a generated example',()=>{
  const q='请举例说明平均数与中位数';
  const text='例如：8、2、4、10秒，平均数为5.5秒，中位数9秒。';
  expect(checkExampleStatistics(q,text)).toBe('例如：8、2、4、10秒，平均数为6秒，中位数6秒。');
  for(const s of ['加权'+text,'另一组5、6、7秒。'+text,'3.5、2、4、10秒，平均数为3秒。','负数-1、2、5秒，均值为4秒。'])
    expect(checkExampleStatistics(q,s)).toBe(s);
  expect(checkExampleStatistics('翻译这个例子中的平均数',text)).toBe(text);
});

it('uses the canonical title rather than the running head and respects digits-only requests',()=>{
  const text='RFC 1234: Test Example RFC 1234 Test Example (TE) March 2020';
  expect(verifiedLabels('Test Example (TE)',text,'英文标题','zh')).toBe('Test Example');
  expect(verifiedLabels('RFC 1234',text,'只给对应的 RFC 数字','zh')).toBe('1234');
  expect(verifiedLabels('RFC 123',text,'只给对应的 RFC 数字','zh')).toBe('RFC 123');
  expect(verifiedLabels('RFC 1234',text,'保留前缀和数字','zh')).toBe('RFC 1234');
});

it('keeps a publisher title separate from running headers in the page body',()=>{
  const text=publisherText('<html><head><title>RFC 4321: Example Header</title></head><body>RFC 4321 Example Header (EH) July 2010</body></html>');
  expect(verifiedLabels('Example Header (EH)',text,'出处和英文标题','zh')).toBe('Example Header');
  expect(verifiedLabels('Example Header (EH)',text,'英文标题和缩写','zh')).toBe('Example Header (EH)');
});

it('distinguishes a drill from the requested self-check',()=>{
  const advice='固定节奏，观察下一步。';
  const task=focusedTask('怎样自测效果？',[{role:'user',content:'如何训练预判？'},{role:'assistant',content:advice}]);
  expect(focusedIssues(task,advice)).not.toEqual([]);
  expect(focusedIssues(task,'同样节奏和次数下，记录训练前后的漏看次数，减少就有进步。')).toEqual([]);
});
it('catches an unsupported inference after a single control',()=>{
  const task=focusedTask('选一种干扰因素，如何控制？',[]);
  expect(focusedIssues(task,'按照很相似的基础分组，结果显著即可归因于时长。')).not.toEqual([]);
  expect(focusedIssues(task,'先测水平，在同一水平内配对比较。')).toEqual([]);
});

it('checks the number of requested suggestions only on the turn asking for them',()=>{
  const q='请给三条针对性的建议';
  expect(focusedIssues(focusedTask(q,[]),'练稳再提速。')).not.toEqual([]);
  expect(focusedIssues(focusedTask(q,[]),'先慢练。\n回看录像。\n记录错处。')).toEqual([]);
  expect(focusedIssues(focusedTask('保留第二条建议',[{role:'user',content:q}]),'回看录像。')).toEqual([]);
});

it('grounds numbered practice advice in the actual last list and keeps the trial count',()=>{
  const history=[
    {role:'user' as const,content:'请给两条初学者的练习建议'},
    {role:'assistant' as const,content:'记录每次速度。\n连续四次无失误才提速。'},
  ];
  const q='保留第二条建议，不用电子设备怎么检验？';
  expect(selectedAdvice(q,history)).toBe('连续四次无失误才提速。');
  expect(selectedAdvice('保留第三条建议',history)).toBeUndefined();
  expect(selectedAdvice(q,[history[0],{role:'assistant',content:'记录每次速度。'}])).toBeUndefined();
  expect(focusedIssues(focusedTask(q,history),'连续六次无误才提速。')).not.toEqual([]);
  expect(focusedIssues(focusedTask(q,history),'用纸笔计数，连续4次无误才提速。')).toEqual([]);
});

it('avoids stating a certain opportunity cost on the basis of possible benefits',()=>{
  const task=focusedTask('免费就没有机会成本吗？',[]);
  expect(settleFocusedLayout(task,'有潜在收益，因此机会成本不为零。')).toContain('可能不为零');
  expect(settleFocusedLayout(task,'若已知收益大于零，机会成本不为零。')).toBe('若已知收益大于零，机会成本不为零。');
});

it('keeps the exercise across an intervening assessment, but respects a new subject',()=>{
  const history=[{role:'assistant' as const,content:'完成当前动作前，先看下一步。接着再提速。'},
    {role:'user' as const,content:'怎样自测？'},{role:'assistant' as const,content:'比较与基线的差异。'}];
  expect(previousDrill(history)).toBe('完成当前动作前，先看下一步');
  expect(previousDrill([...history,{role:'user',content:'改练别的动作'}])).toBeUndefined();
});

it('keeps a middle slogan while replacing both surrounding lines',()=>{
  const history=[{role:'user' as const,content:'给志愿队写三句口号'},{role:'assistant' as const,content:'甲\n乙\n丙'}];
  const plan=titleEdits('中间一句照旧，首尾换成新的',history);
  expect(plan?.apply('丙\n丁\n戊')).toBe('丁\n乙\n戊');
  expect(plan?.apply('丙\n甲')).toBeUndefined();
});

it('keeps the previous streak when only the attempt limit changes',()=>{
  const task=focusedTask('如果只有八次尝试，过关线呢？',[
    {role:'user',content:'怎么练习才能手稳？'},
    {role:'assistant',content:'要求连续4次没有失误。'}]);
  expect(focusedIssues(task,'八次中做对六次即可。')).not.toEqual([]);
  expect(focusedIssues(task,'八次以内连续四次正确。')).toEqual([]);
});

it('keeps numbered coaching suggestions distinct and leaves compound tasks alone',()=>{
  expect(shortDrillGuide(['速度不稳，求三条训练建议'])).toContain('3条');
  expect(shortDrillGuide(['速度不稳，求三条训练建议，同时给一个表格'])).toBeUndefined();
  expect(shortDrillGuide(['速度不稳，求三条训练建议','第二条怎么练'])).toBeUndefined();
});

it('uses the literary sense only with a matching source and translation request',()=>{
  const literary='https://www.nobelprize.org/prizes/literature/2000/summary/';
  expect(verifiedLabels('临床般的精准','clinical precision','译成中文','zh',literary)).toBe('精准');
  expect(verifiedLabels('临床的敏锐','clinical acuity','翻译','zh',literary)).toContain('敏锐的洞察力');
  expect(verifiedLabels('临床的敏锐','clinical acuity','翻译','zh',literary.replace('literature','medicine'))).toBe('临床的敏锐');
  expect(verifiedLabels('临床的敏锐','clinical acuity','逐字翻译','zh',literary)).toBe('临床的敏锐');
});

it('keeps a run of successes separate from the new maximum attempt count',()=>{
  const history=[{role:'user' as const,content:'怎么练习？'},{role:'assistant' as const,content:'连续完成5次零错误才算过关。'}];
  const task=focusedTask('只能尝试十次，如何过关？',history);
  expect(task.attemptRule).toEqual({maxAttempts:10,requiredConsecutiveSuccesses:5});
  expect(focusedIssues(task,'总共十次做对五次。')).not.toEqual([]);
  expect(focusedIssues(task,'十次尝试中连续做对五次。')).toEqual([]);
  expect(focusedTask('只有十次，取消连续要求，怎样过关？',history).attemptRule).toBeUndefined();
});

it('only checks the selected practice step and catches inverted error position',()=>{
  const turns=['给两条练习建议','保留第二条建议，设计一次自测'];
  expect(shortDrillGuide(turns,'分析第一处错误')).toContain('越靠后');
  expect(shortDrillGuide(turns,'跟随节拍')).not.toContain('首错');
  const task=focusedTask(turns[1],[{role:'user',content:turns[0]},{role:'assistant',content:'跟随节拍\n分析第一处错误'}]);
  expect(focusedIssues(task,'每轮首错步数不超过上一轮。')).not.toEqual([]);
});

it('includes an individually described outlier and skips ambiguous additional groups',()=>{
  const question='举例说明均值可能误导人';
  expect(checkExampleStatistics(question,'1、3、5秒，另一个人用了31秒。均值3秒，中位数3秒。')).toBe('1、3、5秒，另一个人用了31秒。均值10秒，中位数4秒。');
  expect(checkExampleStatistics(question,'5人等车：1、2、3、4分钟，一人60分钟。平均数2.5分钟，中位数2.5分钟。')).toContain('平均数14分钟，中位数3分钟');
  const ambiguous='1、2、3分钟，还有两人45分钟。均值19.2分钟。';
  expect(checkExampleStatistics(question,ambiguous)).toBe(ambiguous);
});

it('keeps lookahead before completion while permitting later verification',()=>{
  const goal='我会漏看下一步';
  const step='每步做完后立刻喊出下一步';
  const earlier='动作刚开始就喊出下一步';
  expect(keepLookahead(goal,step,earlier)).toBe(earlier);
  expect(keepLookahead(goal,'每步做完立刻喊出下一步')).toBe('在当前动作完成前喊出下一步');
  expect(keepLookahead(goal,'每步做完后核对预判')).toBe('每步做完后核对预判');
  expect(keepLookahead('回顾练习',step,earlier)).toBe(step);
});

it('counts only actual misses in lookahead practice',()=>{
  const task=focusedTask('我练习时常漏看下一步，怎么练？',[]);
  expect(settleFocusedLayout(task,'检查是否提前看到下一步，记一次漏看。')).toContain('只有没提前看到才记一次漏看');
  expect(settleFocusedLayout(task,'检查是否提前看到下一步，如果没有就记一次漏看。')).toContain('如果没有就记一次漏看');
});

it('does not invent a musical instrument when only practice time changes',()=>{
  const goal='一加速就漏看下一步';
  const drill='在离开当前音符的瞬间报出第二个动作';
  const initial='慢速时在每个动作做完前报出下一步';
  const established=previousDrill([{role:'assistant',content:initial+'；快速时逐渐提速。'},{role:'user',content:'怎么自测？'},{role:'assistant',content:'与自己的基线对比。'}]);
  expect(established).toBe(initial);
  expect(keepLookahead(goal,drill,established)).toBe(initial);
  expect(keepLookahead(goal,drill)).not.toContain('音符');
  expect(keepLookahead('练钢琴时'+goal,drill)).toBe(drill);
});

describe('practice revisions in a conversation',()=>{
  const history=[
    {role:'user' as const,content:'练习时一快就漏看下一步，怎么练习？'},
    {role:'assistant' as const,content:'在当前动作做完前报出下一步，结束后核对。'},
    {role:'user' as const,content:'我能怎么自测？'},
    {role:'assistant' as const,content:'在相同速度下比较漏看次数。'}
  ];
  it.each(['fast','auto','deep'] as const)('preserves the goal on a budget revision with one primary %s generation',async mode=>{
    const calls:boolean[]=[];
    const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
      calls.push(JSON.parse(String(init?.body)).enable_thinking);
      return Response.json({id:'test',object:'chat.completion',created:1,model:'qwen3.8-flash',
        choices:[{index:0,message:{role:'assistant',content:'先花三分钟看谱，然后弹完整段乐曲。'},finish_reason:'stop'}],
        usage:{prompt_tokens:65,completion_tokens:16,total_tokens:81}});
    });
    const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
    const result=await answerSiteQuestion('训练计划改成 9 分钟，分段安排，留时间做好记录。','zh',config,
      new AbortController().signal,fetcher,history,undefined,undefined,'UTC',[],mode);
    expect(result.answer).toContain('做完前报出下一步');
    expect(result.answer).toContain('漏看');
    expect(result.answer).not.toMatch(/谱|乐曲/);
    expect([...result.answer.matchAll(/^(\d+) 秒/gm)].reduce((n,m)=>n+Number(m[1]),0)).toBe(540);
    expect(calls).toEqual([mode==='deep']);
  });
  it('distinguishes a changed total from a duration delta or a new explicit split',()=>{
    const prior=[...history,{role:'user' as const,content:'分段安排训练计划，留时间记录。'}];
    expect(practiceAllocation('换成十二分钟呢？',prior)?.minutes).toBe(12);
    for(const q of ['只练四分半钟','改成3.5分钟','再加三分钟','总共少两分钟','专门拿两分钟记录','六分钟，不留记录时间','九分钟，其中三分钟复盘','有十五分钟，还要一个英文版本']){
      expect(practiceAllocation(q,prior),q).toBeUndefined();
    }
  });
  it('preserves a chosen streak independently of the attempt limit',()=>{
    const list=[{role:'user' as const,content:'请给我两条训练建议。'},
      {role:'assistant' as const,content:'1. 注意观察。\n2. 连续做对三次再加速。'}];
    expect(selectedAdvice('我选第二条，如何检查？',list)).toContain('连续做对三次');
    expect(selectedAdvice('第二条和第一条分别怎么检查？',list)).toBeUndefined();
    const task=focusedTask('最多能试 12 次，怎样算过关？',[...list,{role:'user',content:'选第二条。'},
      {role:'assistant',content:'连续做对三次即可。失误重计，要求连续3次正确。'}]);
    expect(task.attemptRule).toEqual({maxAttempts:12,requiredConsecutiveSuccesses:3});
    expect(focusedIssues(task,'连续3次就过关。')).not.toEqual([]);
    expect(focusedIssues(task,'10次内连续3次正确。')).not.toEqual([]);
    expect(focusedIssues(task,'12次内连续3次正确。')).toEqual([]);
  });
});

describe('practice thresholds from the selected criterion',()=>{
  const task=(standard:string,question='如果只能尝试十次，怎样定一条可量化的过关线？')=>focusedTask(question,[
    {role:'user',content:'提两条练习建议，速度要在准确之后考虑。'},
    {role:'assistant',content:'先慢练。\n'+standard},
    {role:'user',content:'就用第二条建议，怎么自测？'},
    {role:'assistant',content:standard}
  ]);
  it.each([
    ['正确率不低于95%再提速。',10,0],
    ['记录错误率，低于20%就过关。',9,1],
    ['错误率不超过20%。',8,2],
    ['正确率要超过90%。',10,0],
    ['失误率至多5%。',10,0],
    ['全程零失误才提速。',10,0]
  ] as const)('keeps %s when only the sample size changes',(rule,correct,errors)=>{
    const output=settleFocusedLayout(task(rule),'正确六次就过关。');
    expect(output).toContain('至少正确 '+correct+' 次');
    expect(output).toContain('最多失误 '+errors+' 次');
  });
  it('does not apply a binary threshold to a different task, a denominator change or an explanation',()=>{
    const text='这里需要进一步分析。';
    for(const [rule,question] of [
      ['正确率要超过90%。','现在放宽到80%，十次尝试怎么算？'],
      ['第一阶段正确率至少80%，第二阶段正确率至少95%。','只能尝试十次，怎样过关？'],
      ['准确率不低于95%。','尝试10次，为什么这个标准合适？'],
      ['连续三次无失误。','最多能试十次，还要一份练习计划。'],
      ['正确率达到90%。','只有十二次，改用英文说明达标要求。']
    ])expect(settleFocusedLayout(task(rule,question),text)).toBe(text);
  });
  it('keeps an achievable run distinct from total successes',()=>{
    const output=settleFocusedLayout(task('连续做对四次才算达标。','最多能试十二次，怎样算达标？'),'累计四次就够了。');
    expect(output).toContain('12 次');
    expect(output).toContain('连续正确 4 次');
    expect(output).not.toContain('累计四次就够');
  });
});

it('does not turn a one-round change into a diagnosis or reverse a negation',()=>{
  const task=focusedTask('给我练习时调整速度的建议',[]);
  const cautious='失误比上轮增加不能说明当前速度过快。';
  expect(settleFocusedLayout(task,cautious)).toBe(cautious);
  expect(focusedIssues(task,cautious)).toEqual([]);
  expect(settleFocusedLayout(task,'失误比上轮增加就说明当前速度过快。')).toContain('不能确定原因');
});

it('keeps the draft for explicit questions about a concrete attempt record',()=>{
  const history=[{role:'user' as const,content:'我的练习怎样才过关？'},
    {role:'assistant' as const,content:'正确率至少90%。'}];
  const task=focusedTask('只有十次，实际做对七次，算不算达标？',history);
  const draft='没有达标，七次正确只占70%。';
  expect(settleFocusedLayout(task,draft)).toBe(draft);
});

describe('latency and correctness at the optional editing boundary',()=>{
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const response=(content:string)=>Response.json({id:'test',object:'chat.completion',created:1,model:config.model,
    choices:[{index:0,message:{role:'assistant',content},finish_reason:'stop'}],
    usage:{prompt_tokens:50,completion_tokens:10,total_tokens:60}});
  const history=[{role:'user' as const,content:'帮我写群通知，周三15:40在西厅集合，带笔记本。'},
    {role:'assistant' as const,content:'周三15:40在西厅集合，请带笔记本。'}];
  it.each(['fast','auto','deep'] as const)('validates a simple schedule edit without a second generation in %s',async mode=>{
    const calls:boolean[]=[];
    const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
      calls.push(JSON.parse(String(init?.body)).enable_thinking);
      return response('周三16:30在西厅集合。');
    });
    const result=await answerSiteQuestion('时间顺延二十五分钟，其余不变。','zh',config,
      new AbortController().signal,fetcher,history,undefined,undefined,'UTC',[],mode);
    expect(result.answer).toBe('周三16:05在西厅集合，请带笔记本。');
    expect(calls).toEqual(mode==='deep'?[true]:[]);
  });
  it('repairs a missing location even if the discretionary budget has run out',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(response('周三15:40集合。'))
      .mockResolvedValueOnce(response('周三15:40在西厅集合，请带笔记本。'));
    const result=await answerSiteQuestion('帮我写群通知，周三15:40在西厅集合，带笔记本。','zh',config,
      new AbortController().signal,fetcher,[],undefined,undefined,'UTC',[],'auto',{startedAtMs:performance.now()-4900});
    expect(result.answer).toContain('西厅');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it.each([429,503])('keeps a validated draft on optional HTTP %s but never hides a required correction failure',async status=>{
    const draft=history[1].content;
    for(const needsRepair of [false,true]){
      const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(response(needsRepair?'周三15:40集合。':draft))
        .mockResolvedValueOnce(Response.json({error:{code:'busy'}},{status}));
      const reply=answerSiteQuestion(history[0].content,'zh',config,new AbortController().signal,fetcher);
      if(needsRepair)await expect(reply).rejects.toMatchObject({upstreamStatus:status});
      else expect((await reply).answer).toBe(draft);
      expect(fetcher).toHaveBeenCalledTimes(2);
    }
  });
  it.each([true,false])('keeps parent cancellation distinct from optional review expiry (cancel=%s)',async cancel=>{
    const parent=new AbortController();
    const deadline=new AbortController();
    const timeout=vi.spyOn(AbortSignal,'timeout').mockReturnValue(deadline.signal);
    const draft='周三15:40在西厅集合，请带笔记本。';
    let n=0;
    const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
      if(++n===1)return response(draft);
      if(n>2)throw Error('unexpected replan');
      const signal=init!.signal!;
      return new Promise<Response>((_,reject)=>{
        signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
        if(cancel)parent.abort();
        else deadline.abort(new DOMException('timeout','TimeoutError'));
      });
    });
    try{
      const run=answerSiteQuestion(history[0].content,'zh',config,parent.signal,fetcher);
      if(cancel)await expect(run).rejects.toMatchObject({name:'AbortError'});
      else expect((await run).answer).toBe(draft);
      expect(fetcher).toHaveBeenCalledTimes(2);
    }finally{timeout.mockRestore();}
  });
});

it('tracks per-person duration and group overlap independently across reversible edits',()=>{
  const initial='24人，6人一组同时进行，每人轮流发言50秒，多久？';
  const turns=[initial,'每人再多给12秒，全场多久？','各组改为依次进行，总共多久？'];
  expect(speakingTime(turns)).toMatchObject({groups:4,seconds:62,perGroup:372,elapsed:1488});
  expect(speakingTime([...turns,'各组改回同时进行，每人减少十五秒，要多久？']))
    .toMatchObject({groups:4,seconds:47,perGroup:282,elapsed:282,sequential:false});
  expect(speakingTime([...turns,'每位发言时间改为三十秒。'])).toMatchObject({seconds:30,elapsed:720});
  for(const q of ['每人少给62秒','各组不要改为同时进行','每人增加8秒，另留2分钟记录','各组改成同时进行还是依次进行？'])
    expect(speakingTime([...turns,q]),q).toBeUndefined();
});

it('identifies a practice standard without capturing an external rules request',()=>{
  const prior=[{role:'user' as const,content:'请给我练习时的过关标准，要求可测。'},
    {role:'assistant' as const,content:'正确率超过80%才算过关。'}];
  expect(focusedConversation('最多试15次，怎样算合格？',prior)).toBe(true);
  expect(focusedConversation('帮我查官方规则条款。',prior)).toBe(false);
  expect(settleFocusedLayout(focusedTask('最多试15次，怎样算合格？',prior),'')).toContain('至少正确 13 次');
});

it.each(['fast','auto','deep'] as const)('retimes only a verified plan and keeps primary thinking in %s',async mode=>{
  const first='帮我安排八分钟练习计划，分段训练预判下一步，留时间记录。';
  const step='在当前动作完成前说出下一步，随后核对';
  const plan=renderPracticePlan(practiceAllocation(first,[])!,step,undefined,true)!;
  const history=[{role:'user' as const,content:first},{role:'assistant' as const,content:plan}];
  const calls:boolean[]=[];
  const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
    calls.push(JSON.parse(String(init?.body)).enable_thinking);
    return Response.json({id:'test',object:'chat.completion',created:1,model:'qwen3.8-flash',
      choices:[{index:0,message:{role:'assistant',content:step},finish_reason:'stop'}],
      usage:{prompt_tokens:65,completion_tokens:16,total_tokens:81}});
  });
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const question='改成五分钟，其余不变。';
  const result=await answerSiteQuestion(question,'zh',config,new AbortController().signal,fetcher,history,undefined,undefined,'UTC',[],mode);
  expect(result.answer).toEqual(renderPracticePlan(practiceAllocation(question,history)!,step,undefined,true));
  expect(calls).toEqual(mode==='deep'?[true]:[]);
});

it.each(['fast','auto','deep'] as const)('preserves %s reasoning and reconciles a model median with the edited series',async mode=>{
  const history=[{role:'user' as const,content:'8、10、11秒，中位数只报数字。'},{role:'assistant' as const,content:'10'}];
  const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
    expect(JSON.parse(String(init?.body)).enable_thinking).toBe(true);
    return Response.json({id:'test',object:'chat.completion',created:1,model:'qwen3.8-flash',
      choices:[{index:0,message:{role:'assistant',content:'错误草稿为 10 秒。'},finish_reason:'stop'}],
      usage:{prompt_tokens:65,completion_tokens:16,total_tokens:81}});
  });
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const result=await answerSiteQuestion('第二把改为12秒，中位数只给数字。','zh',config,new AbortController().signal,fetcher,history,undefined,undefined,'UTC',[],mode);
  expect(result.answer).toBe('11');
  expect(fetcher).toHaveBeenCalledTimes(mode==='deep'?1:0);
});

it('repairs a missing verification request even when time for optional review is exhausted',async()=>{
  const history=[{role:'user' as const,content:'帮我拟一则失物招领，捡到蓝色的背包。'}];
  const outputs=['捡到背包，请失主前来认领。','捡到背包，请失主描述颜色后认领。'];
  const fetcher=vi.fn<typeof fetch>(async()=>Response.json({id:'test',object:'chat.completion',created:1,model:'qwen3.8-flash',
    choices:[{index:0,message:{role:'assistant',content:outputs.shift()},finish_reason:'stop'}],usage:{prompt_tokens:65,completion_tokens:16,total_tokens:81}}));
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const result=await answerSiteQuestion('删掉颜色，让失主描述颜色。','zh',config,new AbortController().signal,fetcher,history,undefined,undefined,'UTC',[],'auto',{startedAtMs:performance.now()-4900});
  expect(result.answer).toContain('描述颜色');
  expect(fetcher).toHaveBeenCalledTimes(2);
});
