import {resizeAllocation,sessionRevisionBudget} from '../src/utils/site_assistant_plan.js';
import {ASSISTANT_ERROR_TEXT,readPracticeAttempts} from '@cuberoot/shared/site-assistant';
import {countInvariant} from '../src/utils/site_assistant_semantic_roles';
import {generationPrinciples} from '../src/utils/site_assistant_model';
import {coachingMethod,compositionBrief,adjacentList,adviceContinuation,publicationAddition} from '../src/utils/site_assistant_turn_execution';
import {countProduct} from '../src/utils/site_assistant_measures';
import {it,expect} from 'vitest';
import {resolveAo5} from '../src/utils/site_assistant_calculation';
import {inverseMoveAnswer} from '../src/utils/site_assistant_moves';
import {assistantPresentationContract,assistantPresentationViolation} from '../src/utils/site_assistant_presentation';

it('applies positional edits to the retained solve list, not previously generated prose',()=>{
  const first=resolveAo5('帮忙计算这一组6.40、7.00、8.00、9.00、10.00 秒，WCA 平均几秒？',[],'zh');
  expect(first?.scope.inputs).toEqual(['6.40','7.00','8.00','9.00','10.00']);
  for(const edit of ['首把实际是12.00 秒','把开头那次修正为12.00 秒']){
    const result=resolveAo5(edit+'，重新算 Ao5。',[],'zh',first?.scope);
    expect(result?.scope.inputs).toEqual(['12.00','7.00','8.00','9.00','10.00']);
    expect(result?.answer).toContain('9.00');
  }
});
it('uses verified inverses and declines partial transformations',async()=>{
  const signal=AbortSignal.timeout(4000);
  for(const request of ['请反演这套公式','求这一条手顺的逆公式','改用这组动作求逆']){
    const result=await inverseMoveAnswer(request+" L L U' D2 R",'zh',signal);
    expect(result?.answer).toContain("R' D2 U L' L'");
  }
  expect(await inverseMoveAnswer("请反演这套公式 L F' R 并解释指法",'zh',signal)).toBeUndefined();
});
it('checks the body of a language transformation without rejecting bilingual work',()=>{
  const target=assistantPresentationContract('把通知换成英语，保留开场白');
  expect(assistantPresentationViolation('News 现在我们开始吧',target)).toBe('presentation_language');
  expect(assistantPresentationViolation('We can start now.',target)).toBeUndefined();
  expect(assistantPresentationContract('译为英文，中英对照').outputLanguage).toBeUndefined();
});

it('keeps a local time budget and checks allocations before accepting a plan edit',()=>{
  const history=[
    {role:'user' as const,content:'练琴时如何分配音阶和视奏？'},
    {role:'assistant' as const,content:'音阶练习 5 分钟，视奏练习 10 分钟。'},
  ];
  const edit=adviceContinuation('缩短到十分钟，两项保留。',history);
  expect(edit?.context.seconds).toBe(600);
  expect(edit?.accept?.('音阶 3分钟\n视奏 7分钟')).toBe(true);
  expect(edit?.accept?.('音阶 4分钟\n视奏 7分钟')).toBe(false);
  expect(edit?.accept?.('音阶 10分钟和视奏 7分钟')).toBe(false);
  expect(adviceContinuation('如何评估这个练习的效果？',history)?.context.draft).toBe(history[1].content);
  expect(adviceContinuation('查询我的训练数据，用什么指标？',history)).toBeUndefined();
  expect(adviceContinuation('如何评估天气预报的准确率？',history)).toBeUndefined();
  expect(adviceContinuation('怎么评估这个练习？',history.slice(0,1))).toBeUndefined();
});

it('requires a closed count expression with matching dimensions',()=>{
  expect(countProduct('一盒装 17 支，共有 13 盒，总共多少支？')?.value).toBe('221');
  expect(countProduct('每班32人，7班，一共有几人？')?.value).toBe('224');
  for(const q of ['每班32人，7队，共几人？','每班32人，7班，共几张？','每班32人，7班，缺席5人，共几人？'])
    expect(countProduct(q)).toBeUndefined();
});

it('uses user constraints, never text in model drafts or commands, to select grounded principles',()=>{
  const frame={question:'这样能证明稳定性吗',prior:['看转速'],draft:'概率'};
  const rules=generationPrinciples(frame);
  expect(rules).toContain('位置统计量');
  expect(rules).toContain('比率');
  expect(rules).not.toContain('概率');
  expect(generationPrinciples({question:'写一封信',draft:'稳定性'})).toBe('');
  expect(generationPrinciples({question:'转速：xxx'})).not.toContain('xxx');
});

it('separates total sample size from attempts retained or still missing',()=>{
  expect(countInvariant([], '用四把成绩就能计算 Ao5。')).toBeTruthy();
  expect(countInvariant([], '共10次尝试组成一个Ao12。')).toBeTruthy();
  for(const reply of ['用五把成绩计算Ao5。','四次不足以算 Ao5。','Ao5 中去掉两端，保留三次。','还差两把就能算Ao5。'])
    expect(countInvariant([],reply)).toBeUndefined();
});

it('binds declared samples independently of the surrounding narration',()=>{
  for(const subject of ['我记录了五把','刚计了五把','这一轮的五次用时','练习成绩']){
    const x=readPracticeAttempts(subject+'9.01、10.32、11.25、10.00、12.31 秒，求 Ao5');
    expect(x?.inputs).toHaveLength(5);
  }
  expect(readPracticeAttempts('这次记录了三把9.01、10.32、11.25、10.00、12.31 秒，求 Ao5')).toBeUndefined();
});
it('separates a nominal transformation from discussion of the same operator',async()=>{
  for(const noun of ['动作','手顺','公式']){
    const reply=await inverseMoveAnswer('写出下面'+noun+'的逆：U2 B L','zh',AbortSignal.timeout(4000));
    expect(reply?.answer).toContain("L' B' U2");
  }
  expect(await inverseMoveAnswer("讨论公式的逆是否唯一 U2 B L",'zh',AbortSignal.timeout(4000))).toBeUndefined();
});
it('keeps an explicit language in scope for amendments and clears it for unrelated prompts',()=>{
  const draft='Everyone is welcome at the meeting on Friday.';
  expect(assistantPresentationContract('补充一句请按时到场',[],draft).outputLanguage).toBe('en');
  expect(assistantPresentationContract('计算三加一',[],draft).outputLanguage).toBeUndefined();
});

it('binds an addition only to a contiguous conversation about an editable draft',()=>{
  const draft=[
    {role:'user' as const,content:'写一条课程通知'},
    {role:'assistant' as const,content:'下一次课程安排待定。'}
  ];
  expect(publicationAddition('再加一句会提前公布',draft)?.context).toMatchObject({source:draft[1].content});
  expect(publicationAddition('再加一句会提前公布',[...draft,{role:'user',content:'今天天气怎样'}, {role:'assistant',content:'暂无资料'}])).toBeUndefined();
  expect(publicationAddition('请补充第一版的正文',draft)).toBeUndefined();
});

it('resolves a counted set only from a single adjacent enumeration of that size',()=>{
  const previous={role:'user' as const,content:'推荐三种活动'};
  const reply={role:'assistant' as const,content:'可选方案：跳绳、游泳、散步。'};
  const q='班里人多适合这三种吗';
  expect(adjacentList(q,[previous,reply])).toEqual(['跳绳','游泳','散步']);
  expect(adjacentList('比较这两个',[previous,reply])).toBeUndefined();
  expect(adjacentList(q,[previous,{...reply,content:reply.content+'另有：甲、乙、丙。'}])).toBeUndefined();
  expect(adjacentList(q,[previous,reply,previous,{...reply,content:'仅推荐一项。'}])).toBeUndefined();
  expect(adjacentList('换个话题，'+q,[previous,reply])).toBeUndefined();
});
it('never edits a service error as if it were the last draft',()=>{
  const last={role:'assistant' as const,content:ASSISTANT_ERROR_TEXT.model_unavailable.zh};
  const brief={role:'user' as const,content:'给同学写一份英文通知，周五放假'};
  expect(publicationAddition('补上请查收',[brief,last])?.context).toEqual({prior:[brief.content],question:'补上请查收'});
  expect(publicationAddition('补上请查收',[{...brief,content:'改写上面的通知'},last])).toBeUndefined();
});

it('verifies brief updates against the user timeline and rejects a new channel or a stale day',()=>{
  const prev=[{role:'user' as const,content:'写一份英文通知，周日图书室不开放'},
    {role:'assistant' as const,content:'The library will be closed on Sunday.'}];
  const amendment=compositionBrief('补上周一恢复开放',prev);
  if(amendment?.kind!=='read')throw Error('missing amendment');
  expect(amendment.accept?.('Closed on Sunday.')).toBe(false);
  expect(amendment.accept?.('Closed on Sunday. Open on Monday. Please register.')).toBe(false);
  expect(amendment.accept?.('Closed on Sunday. Open on Monday.')).toBe(true);
  const change=compositionBrief('改成周六',prev);
  if(change?.kind!=='read')throw Error('missing change');
  expect(change.accept?.('Closed on Saturday.')).toBe(true);
  expect(change.accept?.('Closed on Saturday and Sunday.')).toBe(false);
  expect(compositionBrief('根据官网资料写通知',[])).toBeUndefined();
  expect(compositionBrief('再加一行',[])).toBeUndefined();
});

it('isolates coaching methods from personal lookups and never binds across a failed turn',()=>{
  const previous={role:'user' as const,content:'慢拧时如何衡量进步？'};
  const reply={role:'assistant' as const,content:'记录停顿。'};
  expect(coachingMethod(previous.content,[])?.rows).toEqual([previous.content]);
  expect(coachingMethod('这个办法怎么验证',[previous,reply])?.context).toMatchObject({previous:reply.content});
  for(const q of ['如何查看我的练习记录','练习成绩如何查询','比赛时魔方掉落怎么判罚','怎么打开训练入口','如何治疗手痛','如何评价我的三阶段记录'])
    expect(coachingMethod(q,[previous,reply])).toBeUndefined();
  expect(coachingMethod('这个办法怎么验证',[previous,{...reply,content:ASSISTANT_ERROR_TEXT.unavailable.zh}])).toBeUndefined();
});

it('binds labeled lists with descriptions while retaining the original measurement names',()=>{
  const users={role:'user' as const,content:'介绍两个不同指标'};
  const last={role:'assistant' as const,content:'两种参考方式：\n1. 中位数（单位为秒）：看排序。\n2. 极差：查看跨度。'};
  expect(adjacentList('可以合用这两个指标吗',[users,last])).toEqual(['中位数','极差']);
});

it('keeps coordinated item names separate from their parenthetical definitions',()=>{
  const users={role:'user' as const,content:'举两个速度指标'};
  const answer={role:'assistant' as const,content:'可选择：移动速度（单位为米每秒）和转速。'};
  expect(adjacentList('这两个能直接比吗',[users,answer])).toEqual(['移动速度','转速']);
});
it('can assign time to a previously suggested method without assuming a measured speed',()=>{
  const messages=[
    {role:'user' as const,content:'魔方入门怎么评估手指熟练程度？'},
    {role:'assistant' as const,content:'先慢慢转一遍，观察停顿。'}
  ];
  const task=adviceContinuation('把这个练习缩到六分钟',messages);
  expect(task?.accept?.('2分钟观察\n4分钟检查')).toBe(true);
  expect(task?.accept?.('原先没有指定每项花费的时间。')).toBe(false);
});

it('limits generation constraints to actual user premises on the current branch',()=>{
  const question='改回实际情况，数量不变。';
  const result=generationPrinciples({requests:['假设售价翻倍',question],question});
  expect(result).toContain('假设只在相应分支');
  expect(result).toContain('重新计算');
  expect(generationPrinciples({requests:[question],question,draft:'假设 70 元'})).toBe('');
});

it('folds revisions before rendering across further language and audience changes',()=>{
  const history=[
    '请写两句通知，周三办座谈会，地点未定。','周三有座谈会。地点未定。',
    '换成周六','周六有座谈会。地点未定。',
    '翻成英语','There is a seminar on Saturday. Venue to be confirmed.',
  ].map((content,i)=>({role:i%2?'assistant' as const:'user' as const,content}));
  const plan=compositionBrief('换回中文',history);
  if(plan?.kind!=='read')throw Error('lost brief');
  expect(plan.context).toMatchObject({active:{days:['周六'],language:'中文',sentences:2}});
  expect(plan.accept?.('周六有座谈会。地点待定。')).toBe(true);
  expect(plan.accept?.('周三有座谈会。地点待定。')).toBe(false);
  expect(plan.accept?.('周六有座谈会，地点待定。')).toBe(false);
  expect(compositionBrief('换回中文',[...history,{role:'user',content:'换个话题'},{role:'assistant',content:'好'}])).toBeUndefined();
});
it('reuses the teaching subject classifier without routing private records into advice',()=>{
  for(const skill of ['三阶','三盲','盲拧']){
    expect(coachingMethod(skill+'练习时怎样判断动作是否熟练？',[])?.label).toBe('coachingMethod');
    expect(coachingMethod('查询我的'+skill+'练习成绩',[])).toBeUndefined();
  }
});

it('reallocates only validated action lines on a pure change to the total duration',()=>{
  const draft='1 分钟，慢速还原\n30 秒，记录停顿\n30 秒，核对次数';
  expect(resizeAllocation(draft,'总时间改为一分钟。',60)).toBe('30 秒，慢速还原\n15 秒，记录停顿\n15 秒，核对次数');
  expect(resizeAllocation(draft,'改为一分钟，删掉最后一步',60)).toBeUndefined();
  expect(resizeAllocation(draft,'改为两分钟，合计三分钟',120)).toBeUndefined();
  expect(resizeAllocation(draft+'\n根据情况选择','改为一分钟',60)).toBeUndefined();
});

it('retains user constraints through a scoped event log without treating draft text as evidence',()=>{
  const events=[[1,'现实','练习的表现如何衡量？'],[2,'试算','假如改为只看这轮呢？']];
  const rules=generationPrinciples({events,draft:'中位数'});
  expect(rules).toContain('假设');
  expect(rules).toContain('受众');
  expect(rules).not.toContain('中位数');
  expect(generationPrinciples({events:[[2,'assistant','中位数']]})).toBe('');
});

it('distinguishes a total repeated as a checksum from two independent allocations',()=>{
  const history=[{role:'user' as const,content:'请安排一个三分钟的练习。'},
    {role:'assistant' as const,content:'90 秒，停下观察\n90 秒，检查动作'}];
  const q='缩短到两分钟，各段合计要正好120秒。';
  expect(sessionRevisionBudget(q,true)).toBe(120);
  expect(adviceContinuation(q,history)?.context.seconds).toBe(120);
  expect(resizeAllocation(history[1].content,q,120)).toBe('1 分钟，停下观察\n1 分钟，检查动作');
  expect(sessionRevisionBudget('改为两分钟，合计180秒',true)).toBeUndefined();
  expect(sessionRevisionBudget('左边改为两分钟，右边两分钟',true)).toBeUndefined();
});

it('keeps omitted fields across languages until an explicit amendment reopens them',()=>{
  const history=[{role:'user' as const,content:'写一条读书会公告，星期一开始，不提地点。'},
    {role:'assistant' as const,content:'读书会周一开始。'}];
  const edit=compositionBrief('把它翻译成英文',history);
  if(edit?.kind!=='read')throw Error('lost draft');
  expect(edit.accept?.('The reading group starts on Monday.')).toBe(true);
  expect(edit.accept?.('The reading group starts on Monday. Location TBD.')).toBe(false);
  expect(edit.accept?.('The group starts on Monday. Details will be announced later.')).toBe(false);
  const changed=compositionBrief('补充地点在图书馆',history);
  if(changed?.kind!=='read')throw Error('lost amendment');
  expect(changed.accept?.('读书会周一在图书馆开始。')).toBe(true);
});
