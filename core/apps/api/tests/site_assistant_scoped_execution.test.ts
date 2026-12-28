import {optionalActions} from '../src/utils/site_assistant_response_frame.js';
import {expect,it} from 'vitest';
import {adjacentRevision,adviceContinuation,compositionBrief,unprovedReturn} from '../src/utils/site_assistant_turn_execution.js';
import {sampleWitness,effectConflict,learningExchange,sampleInvariantViolated} from '../src/utils/site_assistant_learning_frame.js';
import {cubeFacts} from '../src/utils/site_assistant_cube_facts.js';
import {inheritedConcepts} from '../src/utils/site_assistant_local_read.js';

const pair=(q:string,a:string)=>[{role:'user' as const,content:q},{role:'assistant' as const,content:a}];
it('projects the adjacent completed revision without selecting an older draft or an external reference',()=>{
  const prior=[...pair('帮我安排跑步活动','活动草案'),...pair('换成游泳','请带泳镜。')];
  const edit=adjacentRevision('精简成一句话',prior);
  expect(edit?.context).toMatchObject({source:'请带泳镜。'});
  expect(edit?.rows).not.toContain('帮我安排跑步活动');
  expect(adjacentRevision('概括为一句',prior.slice(0,-1))).toBeUndefined();
  expect(adjacentRevision('压缩成一句',pair('内容','参考 https://example.com'))).toBeUndefined();
  expect(adjacentRevision('换成另一版，再精简成一句',prior)).toBeUndefined();
});
it('binds edits by owner and keeps omissions, delivery language and latest date together',()=>{
  const prior=[...pair('给同事写两句话，周日排练，不写费用','周日排练。请准备。'),
    ...pair('日期调整为周三','周三排练。请准备。')];
  const plan=compositionBrief('译成英语',prior);
  if(plan?.kind!=='read')throw Error('missing scoped draft');
  expect(plan.accept?.('Rehearsal is on Sunday. Please prepare.')).toBe(false);
  expect(plan.accept?.('Rehearsal is on Wednesday. Please prepare.')).toBe(true);
  expect(plan.accept?.('Rehearsal is on Wednesday. There is no fee.')).toBe(false);
  expect(compositionBrief('给新人写两句话解释配棱为什么有效',prior)).toBeUndefined();
});
it('keeps mechanical evidence through a change of presentation, and stops at a subject boundary',()=>{
  const prior=[...pair('五阶内层可以随便动吗？','会拆开。'),...pair('配棱以后呢？','请保持配棱。')];
  expect(inheritedConcepts('总结降阶的要点',prior)?.prior).toHaveLength(2);
  expect(inheritedConcepts('矩阵降阶的要点',prior)).toBeUndefined();
  expect(inheritedConcepts('市中心的车什么时候到？',prior)).toBeUndefined();
  const info=cubeFacts('蓝色能唯一确定哪一块吗？',pair('三阶的角块有几种颜色？','三种。'));
  expect(info?.facts.join('')).toContain('每色对应9块');
});
it('keeps active equalities and checks an effect only against the same aggregate',()=>{
  expect(sampleInvariantViolated(['波动不同但合计相同'],'甲：2、4、6；乙：1、3、4')).toBe(true);
  expect(sampleInvariantViolated(['波动不同但合计相同','合计可以不同'],'甲：2、4、6；乙：1、3、4')).toBe(false);
  expect(effectConflict(['这样对均值有影响吗'],'有影响，因此均值不变。')).toBe(true);
  expect(effectConflict(['这样对均值有影响吗'],'有影响，但中位数不变。')).toBe(false);
  expect(learningExchange('如何比较魔方训练的效果？',pair('如何比较步行的耗时？','记录即可。'))?.rows).toHaveLength(1);
});

it('reserves multi-part evaluations and non-cubing quantities for their own checker',()=>{
  expect(learningExchange('录像怎样取样，怎么记录，哪些情况应当排除？',[])).toBeUndefined();
  expect(learningExchange('用礼券换手套有什么好处？',[])).toBeUndefined();
});

it('separates a conclusion from a contrary statement even across explanatory sentences',()=>{
  expect(effectConflict(['对平均有影响吗？'],'有影响。删除的值仍被排除。因此平均不变。')).toBe(true);
  expect(effectConflict(['总数会变化吗？'],'不会改变。各项的值都增加了，因此总数增加。')).toBe(true);
});

it('retains permission on each activity across language changes',()=>{
  const actions=optionalActions(['大家可以自备材料','出席自愿','改成英文']);
  expect(actions.matches('You may bring materials.')).toBe(false);
  expect(actions.matches('Attendance is optional. You may bring materials.')).toBe(true);
  expect(optionalActions(['自愿报名','改成必须报名']).keys).toEqual([]);
});

it('generates only admissible optional illustrations with equal moments',()=>{
  for(const n of [5,6,7,8,9]){
    const sample=sampleWitness(['用时的波动','举例，每组'+n+'把，两端相同'])!;
    expect(sample.first).toHaveLength(n);
    expect(sample.first).not.toEqual(sample.second);
    expect(sample.ranges[0]).toBe(sample.ranges[1]);
    for(const values of [sample.first,sample.second]){
      expect(values.reduce((a,b)=>a+b,0)).toBe(n*sample.mean);
      expect(values[Math.floor(n/2)]).toBe(sample.median);
    }
  }
  expect(sampleWitness(['成绩的波动','举例，三把，两端相同'])).toBeUndefined();
  expect(sampleWitness(['用时的波动','举例，五把，均值相同且为八秒'])).toBeUndefined();
});

it('checks the actual composed moves before claiming a reset',async()=>{
  expect(await unprovedReturn("从复原状态先做 R U，然后做 L' U'，就回到复原状态。")).toBe(true);
  expect(await unprovedReturn("从还原状态先做 R U，然后做 U' R'，就回到初始状态。")).toBe(false);
  expect(await unprovedReturn("从复原状态做 R U，重复执行多次会回到复原状态。")).toBe(false);
});

it('can replace a field status without deleting the actual field',()=>{
  const prior=pair('写一条通知，周日活动，地点待定','周日活动，地点待定。');
  const p=compositionBrief('补充地点在礼堂，删除地点待定的说明',prior);
  if(p?.kind!=='read')throw Error('missing draft');
  expect(p.accept?.('周日活动在礼堂，地点仍然待定。')).toBe(false);
  expect(p.accept?.('周日活动在礼堂。')).toBe(true);
});

it('verifies each repeated sequence independently and leaves questions untouched',async()=>{
  expect(await unprovedReturn("用 R U R' U' 或 L' U' L U，各做四次都会复原。")).toBe(true);
  expect(await unprovedReturn("用 R U R' U' 或 L' U' L U，各做六次都会复原。")).toBe(false);
  expect(await unprovedReturn("用 R 和 R' 各做两次都能回到原位。")).toBe(false); // ambiguous isolated moves
  expect(await unprovedReturn("R U 各做二次会复原吗？")).toBe(false);
});

it('does not let an optional action license a compulsory one in the same sentence',()=>{
  const plan=optionalActions(['大家可以报名','费用自愿缴费']);
  expect(plan.matches('Registration is required but payment is optional.')).toBe(false);
  expect(plan.matches('Registration and payment are optional.')).toBe(true);
  expect(plan.matches('必须报名，但可以自愿缴费。')).toBe(false);
  expect(plan.matches('报名和缴费都是自愿的。')).toBe(true);
});

it('does not create an unspecified scheduling status when editing a notice',()=>{
  const p=compositionBrief('换成两句话',pair('写一条通知，周三培训，不承诺通知时间','周三培训。'));
  if(p?.kind!=='read')throw Error('missing draft');
  expect(p.accept?.('周三培训。具体通知时间待定。')).toBe(false);
});

it('retains the original activity through a chain of time-only edits',()=>{
  const history=[...pair('比较慢拧与速拧练习','慢拧和速拧可以交替练习。'),
    ...pair('改成十分钟','练习五分钟，再练习五分钟。'),
    ...pair('保留两种训练，改为六分钟','第一种练习三分钟，再练习三分钟。')];
  const plan=adviceContinuation('怎样评估这个安排，给我两项指标',history);
  expect(plan?.rows[0]).toBe(history[0].content);
  history[2].content='怎么计算骑车十分钟的距离？';
  expect(adviceContinuation('怎样评估这个安排，给我两项指标',history)?.rows).not.toContain(history[0].content);
});

it('projects only an unambiguous, user-resolved standalone pending property',async()=>{
  const {resolvePendingField}=await import('../src/utils/site_assistant_response_frame.js');
  const draft='周五有读书会。\n会场尚未确认。';
  expect(resolvePendingField(draft,'补充会场在图书馆，去掉地点未定的说法')).toBe('周五有读书会。\n会场在图书馆。');
  expect(resolvePendingField(draft,'补充会场在图书馆，去掉收费未定的说法')).toBeUndefined();
  expect(resolvePendingField(draft+'费用待定。','补充会场在图书馆')).toBeUndefined();
  expect(resolvePendingField(draft,'补充会场在图书馆，改写成英文')).toBeUndefined();
});

it('retimes a request to retain all activities only when the counts match',async()=>{
  const {resizeAllocation}=await import('../src/utils/site_assistant_plan.js');
  const source='3 分钟，慢速音阶练习\n7 分钟，视奏乐谱练习';
  expect(resizeAllocation(source,'改成五分钟，保留两项练习',300)).toMatch(/慢速音阶练习\n.+视奏乐谱练习/);
  expect(resizeAllocation(source,'改成五分钟，保留三项练习',300)).toBeUndefined();
  expect(resizeAllocation(source,'改成五分钟，增加和弦练习',300)).toBeUndefined();
});

it('applies one confirmed property to a translated draft without regenerating unchanged sentences',async()=>{
  const {answerSiteQuestion}=await import('../src/utils/site_assistant.js');
  const history=[
    ...pair('用英文写两句话提醒大家周三有讲座，地点未定，不承诺通知时间','There is a talk on Wednesday. The venue has not been confirmed.'),
    ...pair('周三改成周日，其他不变','There is a talk on Sunday. The venue has not been confirmed.'),
    ...pair('翻回中文，保持两句话','周日有讲座。\n地点尚未确认。'),
  ];
  const reply=await answerSiteQuestion('补充地点在报告厅，去掉场地未定的说法','zh',
    {key:'local-fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'},AbortSignal.timeout(4000),
    async()=>{throw Error('unexpected generation')},history);
  expect(reply.answer).toBe('周日有讲座。\n地点在报告厅。');
});

it('keeps other pending properties and never treats removed wording as confirmation',async()=>{
  const {unresolvedFields}=await import('../src/utils/site_assistant_revision_state.js');
  const initial='写通知，人数待定，教室未确认';
  expect([...unresolvedFields([initial,'补充教室在东楼，去掉场地未定的说法'])]).toEqual(['人数']);
  expect(unresolvedFields([initial,'去掉教室未确认的说法'])).toEqual(new Set(['人数','教室']));
  expect(unresolvedFields([initial,'如果教室在东楼'])).toEqual(new Set(['人数','教室']));
});

it('keeps editing constraints out of translated content unless they are quoted material',()=>{
  const request='写一条周日通知，下午见面，不承诺结束时间';
  const plan=compositionBrief('翻回中文',pair(request,'We will meet on Sunday afternoon.'));
  if(plan?.kind!=='read')throw Error('missing draft');
  expect(plan.accept?.('周日下午见面，不承诺结束时间。')).toBe(false);
  expect(plan.accept?.('周日下午见面。')).toBe(true);
  const quoted=compositionBrief('写一条周日通知，明确写明“不承诺结束时间”',[]);
  if(quoted?.kind!=='read')throw Error('missing quoted draft');
  expect(quoted.accept?.('周日见面，不承诺结束时间。')).toBe(true);
});

it('projects a resolved property without consuming the punctuation or sibling fields',async()=>{
  const {resolvePendingField}=await import('../src/utils/site_assistant_response_frame.js');
  const draft='周日下午三点读书，场地还没定，主题为游记。';
  expect(resolvePendingField(draft,'保留原来时间，场地确认在三楼了')).toBe('周日下午三点读书，场地在三楼，主题为游记。');
  expect(resolvePendingField('周日读书，名额待定','名额确定为八人，沿用日期')).toBe('周日读书，名额为八人');
  for(const edit of ['场地在甲，场地在乙','场地暂定在乙','场地定在乙，保留人数','场地在甲，保留地点','场地在甲，另加说明'])
    expect(resolvePendingField(draft,edit)).toBeUndefined();
  expect(resolvePendingField('读书会的场地待定，仍需联系。','场地在甲')).toBeUndefined();
});

it('keeps one factual status through clause projection, publication and final validation',async()=>{
  const {answerSiteQuestion}=await import('../src/utils/site_assistant.js');
  const {unresolvedFields}=await import('../src/utils/site_assistant_revision_state.js');
  const {readyNotice}=await import('../src/utils/site_assistant_response_frame.js');
  const first='写一条通知，周三晚八点练书法，尚未确定场地';
  const draft=readyNotice(first)!;
  expect(draft).toBe('周三晚八点练书法，场地待定。');
  const update='场地确认在东楼，保留时间';
  expect([...unresolvedFields([first,'场地确认在东楼吗'])]).toEqual(['地点']);
  expect([...unresolvedFields([first,'人数待定',update])]).toEqual(['人数']);
  const response=await answerSiteQuestion(update,'zh',{key:'fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'},
    AbortSignal.timeout(4000),async()=>{throw Error('unexpected network')},pair(first,draft),undefined,undefined,'UTC',[],'fast');
  expect(response.answer).toBe('周三晚八点练书法，场地在东楼。');
});

it('allows a verified time span without authorizing unrelated quantities',async()=>{
  const {omitConfirmedClock}=await import('../src/utils/site_assistant_revision_state.js');
  const rows=pair('写一条提醒，周五晚八点看书，场地待定','周五晚八点看书，场地待定。');
  rows.push(...pair('场地确认在西楼，保留时间','周五晚八点看书，场地在西楼。'));
  const plan=compositionBrief('翻成英文',rows);
  const clock=plan?.scheduleClock;
  expect(clock?.hhmm).toBe('20:00');
  for(const text of ['Friday 8 PM, 8 books','Friday 8 p.m., 8 books','Friday 20:00, 8 books']){
    expect(clock?.accept(text)).toBe(true);
    expect(omitConfirmedClock(text,clock?.hhmm).match(/\d+/g)).toEqual(['8']);
  }
  expect(clock?.accept('Friday 8 AM, 8 books')).toBe(false);
  expect(omitConfirmedClock('20:08 PM',clock?.hhmm)).toBe('20:08 PM');
});
