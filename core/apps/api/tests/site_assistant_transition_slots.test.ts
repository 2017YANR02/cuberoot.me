import {expect,it} from 'vitest';
import {researchScope} from '../src/utils/site_assistant_research.js';
import {resolveTurnEdit} from '../src/utils/site_assistant_semantics.js';
import {focusedConversation} from '../src/utils/site_assistant_focused.js';
import {focusedTask,focusedIssues,settleFocusedLayout} from '../src/utils/site_assistant_task.js';

it('composes independent slot updates without losing the original order',()=>{
  const saved={kind:'standard-pair' as const,labels:['PEP 700','PEP 600'] as [string,string],field:'title' as const,reversed:true};
  for(const position of ['后者','末行','位于末尾那份']){
    const result=resolveTurnEdit('回到初始顺序，单列'+position+'的版本号',saved);
    expect(result).toEqual({kind:'edit',question:'交换两行，只给后者的Python 版本'});
  }
  expect(saved.labels[0]).toBe('PEP 700');
  for(const extra of ['并给出审阅意见','并列出其全部作者','再给出替代方案'])
    expect(resolveTurnEdit('选首行，单列标题'+extra,saved)).toBeUndefined();
});

it('tracks the latest verbatim copy constraint through an unrelated edit',()=>{
  const history=[{role:'user' as const,content:'帮我写一段活动通知，必须包含“携带纸笔”。'}];
  const a=focusedTask('提前一小时。',history);
  expect(focusedIssues(a,'活动提前了。').join()).toContain('携带纸笔');
  const b=focusedTask('删除“携带纸笔”，必须出现“现场提供”。',history);
  expect(focusedIssues(b,'携带纸笔。').join()).toContain('现场提供');
  expect(focusedIssues(b,'携带纸笔。').join()).toContain('Remove the exact');
});

it('relates new vocabulary in a revision to the last answer, preserving lookup boundaries',()=>{
  const history=[{role:'user' as const,content:'给小朋友解释雨滴从哪来。'},{role:'assistant' as const,content:'水蒸气凝结后形成小水滴。'}];
  expect(focusedConversation('水蒸气凝结需要啥环境？',history)).toBe(true);
  expect(focusedConversation('查一下水蒸气凝结的最新研究链接',history)).toBe(false);
});

it('distinguishes a single recommendation from alternatives',()=>{
  const task=focusedTask('给一个具体办法。',[]);
  expect(focusedIssues(task,'抽签决定，或者大家投票。').join()).toContain('one concrete action');
  expect(focusedIssues(task,'每组各派一人抽签决定顺序。')).toEqual([]);
});

it('retains observations when a follow-up questions an aggregate',()=>{
  const data='甲测出10、7、13克，乙测出12、7、14克，两组均值分别多少？';
  const task=focusedTask('能证明每次都赢吗？',[{role:'user',content:data},{role:'assistant',content:'甲10克、乙11克。'}]);
  expect(task.observations?.ties).toEqual([{position:2,value:7}]);
  expect(focusedIssues(task,'甲的第三次与乙的第二次相同。').join()).toContain('unequal');
  expect(focusedIssues(task,'乙的第三次是3克。').join()).toContain('original position');
});

it('preserves independently scheduled actions across a layout edit',()=>{
  const task=focusedTask('换一下两行的顺序。',[
    {role:'user',content:'写条留言，今晚七点收快递和喂猫。'},
    {role:'user',content:'提前半小时。'},
    {role:'user',content:'喂猫改到明早九点，其他时间不动。'},
  ]);
  expect(task.splitTime).toEqual({shared:'18:30',exception:'09:00',subject:'喂猫'});
  expect(focusedIssues(task,'今晚七点收快递。明早九点喂猫。').join()).toContain('18:30');
});

it('rejects a proposed counterexample with no possible witness',()=>{
  const task=focusedTask('举例说明平均值大不代表每个人都高。',[]);
  expect(focusedIssues(task,'甲为7、9，乙为1、2。').join()).toContain('counterexample');
  expect(focusedIssues(task,'甲为7、9，乙为1、8。')).toEqual([]);
});

it('checks that both subjects in a conditional are revised',()=>{
  const task=focusedTask('把两处主语都换成他们。',[
    {role:'user',content:'把这句译成英语。'},
    {role:'assistant',content:'If we finish early, we can leave.'},
  ]);
  expect(focusedIssues(task,'If they finish early, let them leave.').join()).toContain('MAIN clause');
  expect(focusedIssues(task,'If we finish early, they can leave.').join()).toContain('condition');
  expect(focusedIssues(task,'If they finish early, they can leave.')).toEqual([]);
});

it('resolves display position and stable menu origin without opening a destination',()=>{
  const first=['/alg/3x3/oll','/alg/3x3/f2l'];
  const menu={kind:'training-menu' as const,entries:[
    {menuNumber:1,paths:first},{menuNumber:2,paths:[...first].reverse()},
  ]};
  for(const [question,menuOrder] of [
    ['现在末项的网址单独贴一下','current-last'],
    ['最初首项的链接只发一下','initial-first'],
    ['两项交换顺序','swap'],
  ])expect(resolveTurnEdit(question,menu)).toEqual({kind:'edit',question,menuOrder});
  expect(resolveTurnEdit('打开第一项，顺便告诉我两者的区别',menu)).toBeUndefined();
});

it('holds each score row to its revised mean and bounds',()=>{
  const task=focusedTask('分数限定在65到90之间，仍给整数反例。',[
    {role:'user',content:'甲组均分79，乙组均分75，甲组每个人都比乙组的人高吗？用各两人的整数反例来说明。'},
    {role:'user',content:'甲组平均分改为81。'},
  ]);
  expect(focusedIssues(task,'甲组：80、82。乙组：74、76。').join()).toContain('counterexample');
  expect(focusedIssues(task,'甲组：71、91。乙组：70、80。').join()).toContain('counterexample');
  expect(focusedIssues(task,'甲组：72、90。乙组：70、80。')).toEqual([]);
});

it('does not let a former meeting point invalidate a revised notice',()=>{
  const task=focusedTask('集合改到三楼，分两行写。',[
    {role:'user',content:'给大家拟一份通知，明早八点在二楼展厅集合。'},
  ]);
  expect(task.facts.place).toBe('三楼');
});

it('preserves the mood of a translated conditional',()=>{
  const task=focusedTask('译成英语：“如果我们有空，我们就一起吃饭。”',[]);
  expect(focusedIssues(task,"If we have time, let's eat together.").join()).toContain('declarative');
  expect(focusedIssues(task,"If we have time, we'll eat together.")).toEqual([]);
});

it('keeps displayed counts independent from the original timed sequence',async()=>{
  const {practiceDialogueAnswer}=await import('../src/utils/site_assistant_practice_series.js');
  const initial=practiceDialogueAnswer('八次用时为5、7、7、DNF、6、5、7、9秒，每把不超过7秒达标，连续两把算一窗，允许重叠，只报窗口总数。');
  expect(initial?.answer).toBe('4');
  const strict=practiceDialogueAnswer('七秒整不再算达标，其他不变，报总窗数。',initial?.scope);
  expect(strict?.answer).toBe('1');
  const details=practiceDialogueAnswer('列出每段起止把序和各段的窗口数，保留短段。',strict?.scope);
  expect(details?.answer).toBe('1-1:0,5-6:1');
  expect(practiceDialogueAnswer('九次用时为1、2、3秒，每把不超过3秒达标，连续两把记一窗，只给窗口总数。')).toBeUndefined();
});

it('uses the chosen original slot when two timed attempts are equal',async()=>{
  const {resolveAo5,suppliedAveragePlan}=await import('../src/utils/site_assistant_calculation.js');
  const first=suppliedAveragePlan('五次成绩为6、13、8、12、6秒，请算一下Ao5。','zh')?.round;
  const ask=resolveAo5('6秒那把改为DNF，平均会如何？',[],'zh',first?.scope);
  expect(ask?.scope.pending).toBeTruthy();
  const selected=resolveAo5('我选第五把，只报结果。',[],'zh',ask?.scope);
  expect(selected?.scope.inputs).toEqual(['6','13','8','12','DNF']);
  expect(selected?.answer).toBe('11.00');
});

it('binds new group means to their labels and drops stale examples on an unknown edit',()=>{
  const seed={role:'user' as const,content:'甲组均分82，乙组均分71，甲组每个人都比乙组的人高吗？用各两人的整数反例说明。'};
  for(const op of ['变为','调整到','现在为']){
    const task=focusedTask('甲组均分'+op+'84，其他不变。',[seed]);
    expect(focusedIssues(task,'甲组：74、90。乙组：60、82。').join()).toContain('counterexample');
    expect(focusedIssues(task,'甲组：78、90。乙组：60、82。')).toEqual([]);
  }
  expect(focusedIssues(focusedTask('每组增加1人。',[seed]),'甲组的平均分较高。').join()).not.toContain('counterexample');
});

it('computes an end after a duration change once, including the preceding shifts',()=>{
  const task=focusedTask('练习缩短为十分钟，几点结束？',[
    {role:'user',content:'活动13:30开始，示范10分钟，练习20分钟，给各段起止。'},
    {role:'user',content:'示范延长五分钟。'},
  ]);
  expect(focusedIssues(task,'13:50').join()).toContain('13:55');
});

it('keeps a single unit count compact without hiding multiple quantities',async()=>{
  const {formatFocusedReply}=await import('../src/utils/site_assistant_focused.js');
  expect(formatFocusedReply('只写最少补的支数。','还差3支。')).toBe('3');
  expect(formatFocusedReply('只写最少补的支数。','还差3支或4支。')).toContain('4');
});

it('provides the same original menu to the resolver and the reasoning check',async()=>{
  const {trainingMenuFrames}=await import('../src/utils/site_assistant_navigation.js');
  const first=['/alg/3x3/oll','/alg/3x3/f2l'],latest=[...first].reverse();
  const paths=[['/alg/3x3/pll','/alg/3x3/f2l'],first,latest,[latest[0]]];
  expect(trainingMenuFrames(paths)).toEqual({current:latest,original:first,last:[latest[0]]});
});

it('separates the basis for an ordinal from the identity of a previously selected row',()=>{
  const docs={kind:'standard-pair' as const,labels:['PEP 700','PEP 600'] as [string,string],selected:0 as const,field:'title' as const,reversed:true};
  expect(resolveTurnEdit('换回原先的排列，第一份的版本号单列',docs))
    .toEqual({kind:'edit',question:'交换两行，只给前者的Python 版本'});
  const terms={kind:'term-pair' as const,pair:['CO','EO'] as [string,string],selected:'EO',form:'short' as const};
  expect(resolveTurnEdit('同一条术语，单列英文全名',terms))
    .toEqual({kind:'edit',question:'只给后者的英文全称'});
  expect(resolveTurnEdit('同一条新闻的标题',docs)).toBeUndefined();
});

it('binds a conversational clarification to the open document pair and requested precision',()=>{
  const scope={kind:'standard-pair' as const,labels:['RFC 7000','RFC 6000'] as [string,string],field:'published' as const,choosing:true};
  for(const verb of ['意思是','指的是','说的是','要的是']){
    expect(resolveTurnEdit('我'+verb+'排在前面的那份，只报年月',scope))
      .toEqual({kind:'edit',question:'只给前者的发布年月'});
  }
  expect(resolveTurnEdit('我说的是另一篇新公告，请查全文',scope)).toBeUndefined();
});

it('uses the current order when an output language repeats the field constraint',()=>{
  const terms={kind:'term-pair' as const,pair:['EO','CO'] as [string,string],reversed:true,form:'short' as const};
  expect(resolveTurnEdit('现在首行的英文全名，仅保留英文即可',terms))
    .toEqual({kind:'edit',question:'只给前者的英文全称'});
  expect(resolveTurnEdit('帮忙翻译这个句子，仅保留英文',terms)).toBeUndefined();
});

it('checks a reduced fraction against the active trial count and the selected event',()=>{
  const prior=['独立抛一枚公平硬币九次，恰好一次正面的概率？','改为至少一次正面。'];
  for(const [n,k,numerator] of [[3,2,3],[4,1,4],[5,3,10],[6,2,15]]){
    const history=[...prior,'抛'+n+'次，求至少一次正面。'].map(content=>({role:'user' as const,content}));
    const task=focusedTask('现恰有'+k+'次正面，只给最简分数。',history);
    const fraction=settleFocusedLayout(task,'1/2').split('/').map(Number);
    expect(fraction[0]*2**n).toBe(numerator*fraction[1]);
    expect(fraction[0]%2).toBe(1);
    expect(settleFocusedLayout(focusedTask('现在是连续两次正面，只给最简分数。',history),'待核对')).toBe('待核对');
  }
});

it('retains document identity through a month-level publication comparison',()=>{
  const scope={kind:'standard-pair' as const,labels:['RFC 8446','RFC 9110'] as [string,string]};
  for(const query of ['同月发布吗？','在同一个月发布的吗？','同一年同一个月发布吗？']){
    const state=researchScope([query],scope);
    expect(state?.docs.map(d=>d.label)).toEqual(scope.labels);
    expect(state?.field).toBe('published');
  }
  expect(researchScope(['最近的天气怎样？'],scope)).toBeUndefined();
});

it('binds the target language to the conversion verb, independent of source order',()=>{
  for(const [input,language] of [['请翻回中文，参考刚才的英文','zh'],['前面的英文邮件请转成汉语','zh'],['把中文通知换成英语','en']]){
    const task=focusedTask(input,[{role:'user',content:'帮我起草一封英文邮件。'}]);
    expect(task.format.language).toBe(language);
  }
});

it('checks a supplied prior value against the selected raw sample position',async()=>{
  const {sampleTurn}=await import('../src/utils/site_assistant_sample.js');
  const query=sampleTurn('样本31、27、16、30，求极差和中位数。');
  expect(query?.scope.values).toEqual([31,27,16,30]);
  expect(sampleTurn('第二项由16改为17，重算这两项。',query?.scope)).toBeUndefined();
  expect(sampleTurn('第二项由27改为17，重算这两项。',query?.scope)?.scope.values).toEqual([31,17,16,30]);
});

it('separates selection of a boundary from the deletion of an arbitrary solve',async()=>{
  const {practiceDialogueAnswer}=await import('../src/utils/site_assistant_practice_series.js');
  const start=practiceDialogueAnswer('练了六把：6、5、DNF、6、4、5秒。单把不超过6秒达标，连续两把算一窗，允许重叠，只报窗口总数。');
  expect(start?.answer).toBe('3');
  const edited=practiceDialogueAnswer('现在正好6秒也排除，只报窗口总数。',start?.scope);
  expect(edited?.answer).toBe('1');
  for(const unsafe of ['现在正好5秒也排除，只报窗口总数。','排除第二把后只报窗口总数。'])
    expect(practiceDialogueAnswer(unsafe,start?.scope)).toBeUndefined();
});

it('accepts a judgement and an intervention only when both are supported',()=>{
  const task=focusedTask('先测一种会有偏差吗？怎样安排顺序？',[
    {role:'user',content:'用秤公平比较不同厨房纸的吸水量，怎么实验？'},
  ]);
  const answer=settleFocusedLayout(task,'可能有偏差。交替安排两种测试顺序，平衡先后影响。');
  expect(answer).toContain('干燥');
  expect(focusedIssues(task,answer)).toEqual([]);
  expect(focusedIssues(task,'有可能。').length).toBeGreaterThan(0);
});

it('uses independent trials when changing the event, regardless of sentence order',()=>{
  const task=focusedTask('八次恰好两次反面，最简分数即可。',[
    {role:'user',content:'公平硬币抛六次，每次独立，至少一次反面的概率？'},
  ]);
  expect(settleFocusedLayout(task,'1/2')).toBe('7/64');
});

it('requires a valid unit and arithmetic before reducing a count to a scalar',async()=>{
  const {formatFocusedReply}=await import('../src/utils/site_assistant_focused.js');
  const q='只要最少的张数。';
  expect(formatFocusedReply(q,'8 - 3 = 5\n补5张即可刚好平分。',[])).toBe('5');
  for(const text of ['8 - 3 = 4\n补4张即可刚好平分。','8 - 3 = 5\n补5本即可刚好平分。'])
    expect(formatFocusedReply(q,text,[])).toBe(text);
});

it('binds quoted suffix directives to the meeting rather than a generated venue extension',()=>{
  const task=focusedTask('提前一刻钟，其余不动。',[
    {role:'user',content:'写通知，周六上午十点在体育馆集合，原句“自备饮用水”务必出现。'}
  ]);
  const bad=focusedIssues(task,'周六09:45在体育馆南门集合。');
  expect(bad).toContain('Include the exact text "自备饮用水"');
  expect(bad.some(s=>s.includes('sublocation'))).toBe(true);
  expect(focusedIssues(task,'周六09:45在体育馆集合，自备饮用水。')).toEqual([]);
});

it('binding both an order verdict and an intervention does not drop sample independence',()=>{
  const task=focusedTask('总先测甲会有偏差吗？怎么安排先后顺序？',[
    {role:'user',content:'怎么做公平实验比较两种布料的吸水量？'}
  ]);
  const result=settleFocusedLayout(task,'有可能。可以轮流做。');
  expect(result).toMatch(/先甲后乙.*先乙后甲/);
  expect(result).toContain('独立');
  expect(focusedIssues(task,result)).toEqual([]);
});

it('separates a quoted courtesy phrase from requests for safety guidance',()=>{
  const seed='给学生写一则集合通知，须保留“请注意交通安全”。';
  expect(focusedConversation(seed,[])).toBe(true);
  expect(focusedConversation(seed+'另外怎么判断器材是否安全？',[])).toBe(false);
  expect(focusedConversation('写一则通知，查询官网的安全规则。',[])).toBe(false);
});

it('resolves displayed ordinals separately from reference ambiguity',()=>{
  const state={kind:'standard-pair' as const,labels:['PEP 400','PEP 310'] as [string,string],field:'title' as const,reversed:true};
  expect(resolveTurnEdit('此时第二行对应的版本号，只写数字。',state))
    .toEqual({kind:'edit',question:'只给后者的Python 版本'});
  const publications={...state,labels:['RFC 9110','RFC 9113'] as [string,string]};
  expect(resolveTurnEdit('它是哪年哪月发布的？',publications)?.kind).toBe('ask');
  expect(researchScope(['这两条是同年同月发的吗？'],publications)?.expanded).toContain('发布');
});

it('keeps the last edited sentence as the back-translation source',async()=>{
  const {translationLine}=await import('../src/utils/site_assistant_focused.js');
  const current='If he is free, he will run.';
  expect(translationLine('把刚刚这版翻回中文，只给译文。',[
    {role:'user',content:'把阅读改成跑步。'},{role:'assistant',content:current}
  ])).toBe(current);
});

it('checks both edited means and the last example on a format-only turn',()=>{
  const task=focusedTask('只用两行列出两组分数。',[
    {role:'user',content:'甲组均分76，乙组均分64，甲每个人都超过乙每个人吗？给每组两人的反例。'},
    {role:'assistant',content:'甲组64、88，乙组66、62。'}
  ]);
  const result=settleFocusedLayout(task,'甲组：63、88\n乙组：66、62');
  expect(result).toBe('甲组：64、88\n乙组：66、62');
});

it('distinguishes unlabeled attempt count from the following inclusive threshold',async()=>{
  const {practiceDialogueAnswer}=await import('../src/utils/site_assistant_practice_series.js');
  const start=practiceDialogueAnswer('成绩为6、7、5、DNF、7、6秒，每把不超过7秒算达标，连续两把算一窗，能重叠，只报总窗口数。');
  expect(start?.answer).toBe('3');
  const strict=practiceDialogueAnswer('卡在7秒的都不算达标，窗数仅报数字。',start?.scope);
  expect(strict?.answer).toBe('0');
  const detail=practiceDialogueAnswer('列每段的起止和该段窗口数，零窗段也列。',strict?.scope);
  expect(detail?.answer).toBe('1-1:0,3-3:0,6-6:0');
});

it('keeps unrelated negation inside a quoted reminder out of the reschedule',()=>{
  const seed='周三下午四点在展厅集合，带纸和笔，通知必须包含“不要迟到”。';
  const edits=['把时间提前一刻钟。','纸不需要带了，还要带笔。'];
  const history=[seed,...edits].map(content=>({role:'user' as const,content}));
  expect(focusedConversation('地点换成礼堂。',history)).toBe(true);
  const task=focusedTask('地点换成礼堂。',history);
  expect(task.facts).toMatchObject({place:'礼堂',weekday:'周三',time:'15:45'});
  expect(focusedIssues(task,'周三16:00在礼堂集合，请带笔，不要迟到。')).toContain('wrong clock 15:45');
});
