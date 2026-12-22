import {elapsedAgenda} from '../src/utils/site_assistant_focused.js';
import {expect,it} from 'vitest';
import {populationTurn} from '../src/utils/site_assistant_population.js';
import {focusedIssues,focusedTask,resolvedFocusedAnswer,settleFocusedLayout} from '../src/utils/site_assistant_task.js';
import {researchScope} from '../src/utils/site_assistant_research.js';
import {resolveTurnEdit} from '../src/utils/site_assistant_semantics.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';

it('rejects silent extra edits to an unambiguous replacement',()=>{
  const text='The seminar opens at noon on Monday in room 302.';
  const task=focusedTask('只把“Monday”换成“Tuesday”，其他内容不变。',[
    {role:'user',content:'帮我写一句英文研讨会通知。'},{role:'assistant',content:text}
  ]);
  const partial='The seminar opens on Tuesday.';
  expect(focusedIssues(task,partial)).not.toHaveLength(0);
  expect(settleFocusedLayout(task,partial)).toBe(text.replace('Monday','Tuesday'));
});

it('does not mutate a selected population or keep a one-turn output constraint',()=>{
  const seed=populationTurn('31人，11人选篮球，12人选排球，4人两项都选。只选篮球的人数？只给数字');
  expect(seed).toMatchObject({shared:4,measure:'first',format:'number'});
  expect(populationTurn('交集从4改成3人',seed)).toMatchObject({shared:3,measure:'first',format:'count'});
  expect(populationTurn('交集从5改成3人',seed)).toBeUndefined();
  expect(populationTurn('交集改成12人',seed)).toBeUndefined();
  expect(seed?.shared).toBe(4);
});

it('keeps the confirmed venue consistent with a literal edit',()=>{
  const task=focusedTask('把“花园厅”替换为“礼堂”，其余保持原样。',[
    {role:'user',content:'写个通知，周一在花园厅集合。'},{role:'assistant',content:'请周一在花园厅集合。'}
  ]);
  expect(task.facts.place).toBe('礼堂');
  expect(settleFocusedLayout(task,'周一去礼堂。')).toBe('请周一在礼堂集合。');
});

it('distinguishes the language of the subject from the language of the response',()=>{
  expect(focusedTask('怎样练英语发音？',[]).format.language).not.toBe('en');
  expect(focusedTask('用英语解释英语发音。',[]).format.language).toBe('en');
});


it('keeps record identities when switching columns after a permutation',()=>{
  const state={kind:'standard-pair' as const,labels:['RFC 9112','RFC 9111'] as [string,string],reversed:true as const,field:'title' as const};
  const selected=researchScope(['当前第二行的编号是什么？'],state);
  expect(selected?.selected).toBe(1);
  const next=researchScope(['另一条的官方网址'],{...state,selected:selected!.selected});
  expect(next?.selected).toBe(0);
  expect(next?.docs[0].label).toBe('RFC 9112');
  expect(researchScope(['第一行的编号和标题是什么？'],state)?.expanded).not.toBe('前者的编号');
  expect(resolveTurnEdit('前面那条的英文怎么拼全？',{kind:'term-pair',pair:['EP','EO'],selected:'EO'})).toMatchObject({question:'前者的英文全称'});
});

it('restores all original solves after multiple invalidations, retaining scalar precision',()=>{
  const seed=resolveAo5('三阶五把是5、6、7、8、9，求Ao5并告诉我去掉哪两把。',[],'zh');
  const edited=resolveAo5('第三把改为DNF后再算。',[],'zh',seed?.scope);
  const invalid=resolveAo5('第四把也记成DNF呢？',[],'zh',edited?.scope);
  expect(invalid?.scope.inputs).toEqual(['5','6','DNF','DNF','9']);
  expect(resolveAo5('恢复原始的整组数据，只报数值。',[],'zh',invalid?.scope)?.answer).toBe('7.00');
});

it('distinguishes an event day from a deadline in bilingual copy',()=>{
  const task=focusedTask('翻成自然英文。',[
    {role:'user',content:'请写一条通知，借用的书要在周三归还。'},
    {role:'assistant',content:'请在周三归还借用的书。'}
  ]);
  expect(settleFocusedLayout(task,'Please return the books by Wednesday.')).toBe('Please return the books on Wednesday.');
  const deadline=focusedTask('写个英文通知，周三前归还图书。',[]);
  expect(settleFocusedLayout(deadline,'Return all books by Wednesday.')).toBe('Return all books by Wednesday.');
});

it('does not approve a choice when both purchases are affordable',()=>{
  const task=focusedTask('举例解释机会成本。假设买文具只有二十元。',[]);
  expect(focusedIssues(task,'钢笔11元，胶水9元。').join(' ')).toContain('mutually exclusive');
  expect(focusedIssues(task,'钢笔12元，胶水9元。').join(' ')).not.toContain('mutually exclusive');
});

it('keeps both measured variables separate from the control variable',()=>{
  const history=[{role:'user' as const,content:'举例讲解相关性与因果。'},
    {role:'assistant' as const,content:'冷饮销量与游客人数同时变化，可能都受气温影响。'}];
  const task=focusedTask('怎么让两组气温尽量一致？',history);
  expect(task.comparisonAnchor).toEqual(['冷饮销量','游客人数']);
  expect(focusedIssues(task,'在气温一致时比较游客人数和游泳人数。').join(' ')).toContain('comparisonAnchor');
  expect(focusedIssues(task,'比较气温一致的日子里的冷饮销量与游客人数。')).toEqual([]);
  expect(focusedTask('换个例子怎么分组？',history).comparisonAnchor).toBeUndefined();
});

it('checks the conclusion even if a later explanation mentions the right concept',()=>{
  const task=focusedTask('告诉我答案。',[{role:'user',content:'购物时如何理解机会成本？'},{role:'assistant',content:'如果用午餐券换了面包而放弃苹果呢？'}]);
  expect(focusedIssues(task,'机会成本是苹果。丢掉了吃苹果的好处。').join()).toContain('benefit');
  expect(focusedIssues(task,'机会成本是吃苹果本可获得的好处。')).toEqual([]);
});

it('distinguishes a confounded comparison from a measured difference',()=>{
  const task=focusedTask('比较吸水量时，浸泡时间不一致有什么影响？',[]);
  expect(focusedIssues(task,'会导致吸水量不同。').join()).toContain('Saturation');
  expect(focusedIssues(task,'可能导致吸水量不同。').join()).not.toContain('Saturation');
});

it('projects a title without deleting the venue or requiring it on every edit',()=>{
  const history=[{role:'user' as const,content:'帮我写一条招募消息，地点是文化馆，招四位志愿者整理书架。'},
    {role:'assistant' as const,content:'文化馆招募四位志愿者整理书架。'}];
  const title='招募四位整理书架的志愿者';
  const projection=focusedTask('提炼成一个标题，要说明工作和人数。',history);
  expect(projection.facts.place).toBe('文化馆');
  expect(focusedIssues(projection,title)).toEqual([]);
  expect(focusedIssues(focusedTask('改为一个标题，保留地点。',history),title)).toContain('check 文化馆');
  expect(focusedIssues(focusedTask('重写正文。',history),title)).toContain('check 文化馆');
});

it('merges consecutive generic thanks when adding a closing sentence',()=>{
  const task=focusedTask('再加一句感谢大家。',[{role:'user',content:'帮忙写一条还书提醒。'},{role:'assistant',content:'请还书，谢谢配合！'}]);
  expect(settleFocusedLayout(task,'请还书，谢谢配合！感谢大家！')).toBe('请还书。感谢大家！');
});

it('preserves the offset and keeps net activity time apart from clock time',()=>{
  const turns=['从08:55开始工作，工作15分钟休息6分钟，接着工作30分钟，几点结束？'];
  expect(elapsedAgenda(turns)).toBe('09:46 结束。');
  turns.push('开始延后12分钟，其余不变。','休息时间换成10分钟，何时结束？');
  expect(elapsedAgenda(turns)).toBe('10:02 结束。');
  expect(elapsedAgenda([...turns,'不算休息时间，总共工作了几分钟？只写数字'])).toBe('45');
  expect(elapsedAgenda([...turns,'工作调整到20分钟'])).toBeUndefined();
  expect(elapsedAgenda(['从07:00开始工作20分钟，同时阅读10分钟，几点结束？'])).toBeUndefined();
  expect(elapsedAgenda(['从23:45开始工作20分钟，休息10分钟，几点结束？'])).toBeUndefined();
});

it('requires the best alternative in a definition while keeping the supplied example',()=>{
  const example='比如看电影而放弃听音乐，失去了听音乐的乐趣。';
  const draft='机会成本是放弃的另一个选项的价值。'+example;
  const task=focusedTask('举例讲解什么是机会成本。',[]);
  expect(settleFocusedLayout(task,draft)).toContain('最有价值');
  expect(settleFocusedLayout(task,draft).endsWith(example)).toBe(true);
});

it('keeps the learning goal when the practice material changes',()=>{
  const history=[{role:'user' as const,content:'我想用主动回忆练习。'},{role:'assistant' as const,content:'遮住谱子，凭记忆演奏。'}];
  const task=focusedTask('怎么自测达标？',history);
  expect(focusedIssues(task,'计时器显示达到目标秒数。').join()).toContain('unaided recall');
  expect(focusedIssues(task,'不看谱子能准确弹完整段。')).toEqual([]);
  expect(focusedIssues(focusedTask('换个方法，怎么自测速度？',history),'记录耗时。').join()).not.toContain('unaided recall');
});

it('separates a two-sentence comparison and keeps a check independent of training steps',()=>{
  expect(settleFocusedLayout(focusedTask('用两句解释区别。',[]),'甲是方法；乙是结果。')).toBe('甲是方法。乙是结果。');
  const history=[{role:'user' as const,content:'想用主动回忆练手顺。'},{role:'assistant' as const,content:'遮住图，凭记忆还原手顺。'}];
  expect(resolvedFocusedAnswer(focusedTask('仅给验收标准。',history))).toContain('独立');
  expect(resolvedFocusedAnswer(focusedTask('仅给验收时间。',history))).toBeUndefined();
});
