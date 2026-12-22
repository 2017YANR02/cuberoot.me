import {unitProjection} from '../src/utils/site_assistant_dimension_projection.js';
import {expect,it} from 'vitest';
import {presentScalar,teachingBranch,claimRules,confirmedUserTurns,evidenceFrame,teachingConflicts,faceDirection} from '../src/utils/site_assistant_response_scope.js';
import {assistantTrainingLinkMode} from '@cuberoot/shared/site-assistant';
import {explicitTrainer} from '../src/utils/site_assistant_navigation.js';
import {scheduleProjection} from '../src/utils/site_assistant_revision_state.js';
import {observedValues,weightedOutcomes} from '../src/utils/site_assistant_observed_values.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {assignmentState} from '../src/utils/site_assistant_thread_scope.js';
import {writingState} from '../src/utils/site_assistant_turn_state.js';
import {facePowers} from '../src/utils/site_assistant_notation_reading.js';
import {draftBranch,documentState,documentIssues,narratorBinding} from '../src/utils/site_assistant_task_scope.js';
import {groundingIssues} from '../src/utils/site_assistant_grounding.js';
import {checkTurn} from '../src/utils/site_assistant_decision.js';
import {recoverNotice,focusedTask} from '../src/utils/site_assistant_task.js';
import {restoreParticipants} from '../src/utils/site_assistant_task_scope.js';
import {incompleteProjection} from '../src/utils/site_assistant_response_scope.js';
import {usableFocusedReply} from '../src/utils/site_assistant_focused.js';
import {outcomeComparison} from '../src/utils/site_assistant_observed_values.js';


it('binds an observation to the active experiment without promoting a new topic to a follow-up',()=>{
  const prior=['抽样调查时如何减小误差？','如果只增加样本量，偏差就一定变小吗？'];
  const frame=evidenceFrame(prior,'那还要控制哪些因素？');
  expect(frame?.prior).toEqual(prior);
  expect(frame?.rules.join()).toContain('总体');
  expect(evidenceFrame(prior,'如何比较两种复习间隔？')?.prior).toEqual([]);
  expect(evidenceFrame(prior,'如何安排另一个实验？')?.prior).toEqual([]);
});
it('keeps external evidence, arithmetic, and unrelated personal requests off the short writer',()=>{
  for(const q of ['最新发布的调查能说明什么？','样本均值等于多少？','我的账号怎么恢复？','实验测量如何联网查询？','能否打开训练入口？'])
    expect(evidenceFrame(['复习如何检验？'],q)).toBeUndefined();
});
it('distinguishes a rule of inference from a supplied sample size',()=>{
  expect(teachingConflicts([],'问卷调查能推广到全年级吗？','必须五十份才行。')).toHaveLength(1);
  expect(teachingConflicts([],'问卷调查至少要多少份？','至少五十份。')).toEqual([]);
  expect(claimRules(['测验后如何安排复习间隔？']).join()).toContain('总时长');
});
it('does not apply orientation checks to a different topic, or suppress an unrelated violation',()=>{
  const turns=['练习OLL识别时如何避免认错？'];
  expect(teachingConflicts(turns,'新话题，如何拍摄照片？','需要检查侧贴与中心是否匹配。')).toEqual([]);
  expect(teachingConflicts(turns,'怎么判断？','需要检查侧面贴纸与中心颜色是否一致。')).toHaveLength(1);
});


it('keeps the navigation gate consistent with the selected action, never opening a quoted or negative request',()=>{
  for(const name of ['OLL','PLL']){
    const cmd='请帮我打开前面提到的'+name+'识别练习页';
    expect(assistantTrainingLinkMode(cmd)).toBe('open');
    expect(explicitTrainer(cmd,'zh')).toMatchObject({navigation:'open',actions:[{href:'/recognize/'+name.toLowerCase()}]});
    for(const q of ['不要'+cmd,'只发'+name+'识别入口','如果'+cmd+'会怎样？','“'+cmd+'”是什么意思？','打开OLL和PLL识别练习'])
      expect(explicitTrainer(q,'zh')).toBeUndefined();
  }
});
it('applies weight edits after count transfers and rejects unconsumed edits',()=>{
  const before=['联赛负场0分，胜一场积5分，平一场2分，蓝队三平四负二胜，积分多少？','两场负改判为平，现在几分？'];
  expect(weightedOutcomes(before)?.state.total).toBe(20);
  expect(weightedOutcomes([...before,'又赢一场，多少分？','每平改为1分，重算。'])?.state.total).toBe(20);
  expect(weightedOutcomes([...before,'三场负改成胜，积分多少？'])).toBeUndefined();
  expect(weightedOutcomes([...before,'对手扣分，我方加分怎么办？'])).toBeUndefined();
});
it('keeps absolute time separate from remaining duration and refuses ambiguous edits',()=>{
  const prior=['下午2点10分开场，先介绍10分钟再演练一刻钟，讨论几点开始？','开始提前5分钟，讨论几点开始？'];
  expect(scheduleProjection(prior)?.value).toBe('14:30');
  expect(scheduleProjection([...prior,'讨论持续20分钟，距下午3点还有多久？'])?.value).toBe('10分钟');
  expect(scheduleProjection([...prior,'其他项目增加20分钟，讨论几点开始？'])).toBeUndefined();
});
it('replaying a repeated validity description produces one invalid attempt, with or without a snapshot',()=>{
  const content='昨天五把计时是8、7、10、9、12秒，求Ao5。';
  const saved=resolveAo5(content,[],'zh')?.scope;
  expect(saved).toBeDefined();
  const edit='第三把未完成，算作DNF，平均是多少？';
  const raw=resolveAo5(edit,[{role:'user',content},{role:'assistant',content:'9秒'}],'zh');
  expect(raw?.scope.inputs).toEqual(['8','7','DNF','9','12']);
  expect(raw?.scope.inputs).toEqual(resolveAo5(edit,[],'zh',saved)?.scope.inputs);
});
it('retains the latest owners across independent edits and does not confuse logical certainty with praise',()=>{
  const rows=assignmentState(['写条群消息，小周负责开门，小李负责接待，周六集合。','两人交换任务。','场地改为教室，任务不变。']);
  expect(rows?.map(r=>[r.person,r.item])).toEqual([['小李','开门'],['小周','接待']]);
  expect(writingState(['没证据能肯定他到了吗？'])?.act).not.toBe('praise');
  expect(writingState(['请写一句话肯定他的努力。'])?.act).toBe('praise');
});
it('derives a direction from the face and viewpoint, rejecting mismatched labels',()=>{
  for(const [i,face] of [...'URFDLB'].entries()){
    const side='上右前下左后'[i];
    const q=face+"'和"+face+'哪个是正对'+side+'面逆时针？';
    expect(faceDirection(q)?.answer.startsWith(face+"'。")).toBe(true);
    expect(faceDirection(q.replace('逆','顺'))?.answer.startsWith(face+'。')).toBe(true);
    expect(faceDirection(q.replace(side,'另'))).toBeUndefined();
  }
});
it('rejects failed or discontinuous evidence and keeps evaluation distinct from measurement',()=>{
  const prior=confirmedUserTurns([{role:'user',content:'实验测量要怎么做？'},{role:'assistant',content:'查询失败'},
    {role:'user',content:'我练三阶十字，怎样检查转动？'},{role:'assistant',content:'先记录预案。'}]);
  expect(prior).toEqual(['我练三阶十字，怎样检查转动？']);
  expect(evidenceFrame(prior,'拧完能证明执行过程正确吗？')).toBeUndefined();
  expect(claimRules(['如何识别天气？']).join()).not.toContain('案例');
  expect(teachingConflicts([],'实验随机分组后有什么好处？','能确保各组起点一致。')).toHaveLength(1);
  expect(teachingConflicts([],'实验随机分组后有什么好处？','不能确保各组起点一致。')).toHaveLength(0);
});
it('keeps dimensions and identity when changing a value outside the median',()=>{
  const before=['4次记录依次是8、11、9、30分钟，普通算术平均呢？','改问中位数。'];
  expect(observedValues([...before,'把30分钟改成18分钟，中位数有变化吗？'])?.value).toBe('中位数不变，仍为10分钟。');
  expect(observedValues([...before,'把30秒改成18分钟，中位数有变化吗？'])).toBeUndefined();
});
it('recognizes distinct schedule anchors and leaves other edits unresolved',()=>{
  const log=['活动从09:45开始，先签到10分钟，再讲解30分钟，几点结束？','讲解延长5分钟，开始不变，几点结束？'];
  expect(scheduleProjection([...log,'将整个活动开始时间提前10分钟，几点结束？'])?.value).toBe('10:20');
  expect(scheduleProjection([...log,'将其他活动开始时间提前10分钟，几点结束？'])).toBeUndefined();
});
it('binds the original author separately from the narrator through a back translation',()=>{
  const prior=['把“我上周把书交给了姐姐”翻译成英文。','时间改成昨天，再翻成英文。'];
  const edited=[...prior,'从姐姐的视角讲，我叫小月，用英语。','翻回中文。'];
  expect(narratorBinding(edited)).toMatchObject({author:'小月',narrator:'姐姐'});
  expect(narratorBinding([...edited,'改回我的视角'])).toBeUndefined();
  expect(checkTurn(undefined,prior[1],'I gave my sister the book yesterday.',[{role:'user',content:prior[0]},{role:'assistant',content:'I gave my sister the book last week.'}])).toEqual([]);
});

it('matches whole relative dates across languages before deciding to request a repair',()=>{
  for(const [source,correct,wrong] of [['前天','the day before yesterday','yesterday'],['后天','the day after tomorrow','tomorrow']]){
    const t=['请翻译这条提醒，时间改成'+source+'，用英文。'];
    expect(groundingIssues(t,correct)).toEqual([]);
    expect(groundingIssues(t,wrong)).not.toEqual([]);
    expect(groundingIssues(['翻译成中文 '+correct],source)).toEqual([]);
    expect(groundingIssues(['翻译句子'],correct)).not.toEqual([]);
  }
});

it('keeps the whole document across a change of date, room and language',()=>{
  const log=['写个活动通知，周二去广场，小林负责摄影，小夏负责签到。','日期向前挪一天，重新写。','地点改为车站，分工不变，重新发通知。'];
  const history=log.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已修改'}]);
  const item=draftBranch('给我完整英文版。',history)!;
  expect(item.source).toBe(log[0]);
  expect(documentState(item).weekday?.en).toBe('Monday');
  expect(documentIssues(item,'Tuesday at the station.')).not.toHaveLength(0);
  expect(documentIssues(item,'Monday at the station.')).toHaveLength(0);
});
it('evaluates every saved or reconstructed attempt, removing exactly two extremes',()=>{
  const inputs=['这组五把是7.40、7.60、7.90、7.30、8.80秒，去极值后的Ao5是多少？',
    '将末把换成DNF，新的Ao5呢？','第一把再改成7.90，最后的DNF还在，现在平均？','若第二把也无效了，请说这时还有没有有效平均。'];
  let previous:ReturnType<typeof resolveAo5>;
  const history:{role:string;content:string}[]=[];
  for(const [i,q] of inputs.entries()){
    const replay=resolveAo5(q,history,'zh');
    const saved=resolveAo5(q,[], 'zh',previous?.scope);
    expect(replay?.answer).toContain('Ao5 = '+['7.63','7.63','7.80','DNF'][i]);
    expect(replay?.scope.inputs).toEqual(saved?.scope.inputs);
    history.push({role:'user',content:q},{role:'assistant',content:replay!.answer});
    previous=saved;
  }
});
it('checks the net effect of repeated face turns instead of requesting a second sequence',()=>{
  for(const face of 'RDFULB')expect(facePowers("同一面连续做两次 "+face+"',等价于哪个半圈记号？")).toContain(face+'2');
  expect(facePowers("连续做两次 F' R，等价于什么记号？")).toBeUndefined();
});

it('binds repeated powers to a compatible viewpoint, not a mixed algorithm',()=>{
  expect(facePowers('正对右面，连续做两次 R 等价于什么记号？')).toContain('R2');
  expect(facePowers('那连续做四次 B 呢，最终会改变状态吗？')).toContain('不变');
  expect(facePowers('面向右面，两次 U 等价于哪个记号？')).toBeUndefined();
  expect(facePowers('连续做四次 U R 会复原吗？')).toBeUndefined();
});
it('keeps interventions and asserted subject facts with the governing rule',()=>{
  const chain=['只有参加了测试才能晋级。小田没参加，能晋级吗？','小刘已参加，是否一定可以晋级？'];
  expect(evidenceFrame(chain,'补充一条，所有参加测试的都能晋级。小刘可以晋级吗？')?.prior).toEqual(chain);
  expect(evidenceFrame(['两种处理的差别能归因于施肥吗？'],'只控制浇水量够吗？')?.rules.join()).toContain('独立样本');
});
it('distinguishes a request to draft a broadcast from copying the instruction',()=>{
  const msg='在志愿者群里发一条通知，周五下午体育馆集合。';
  const draft=draftBranch(msg,[])!;
  expect(documentIssues(draft,msg).length).toBeGreaterThan(0);
  expect(documentIssues(draft,'志愿者们，请在周五下午到体育馆集合。')).toEqual([]);
});

it('binds retained durations before recovering an earlier reference point',()=>{
  const start=['会议从12:10开始，先汇报25分钟，再提问20分钟，几点结束？','提问延长7分钟，汇报不动，结束时间呢？'];
  const rows=[...start,'开始时间提前十五分钟，提问按延长后的算，重新算结束时刻。'];
  expect(scheduleProjection(rows)?.value).toBe('12:47');
  expect(scheduleProjection([...rows,'这比最初计划早还是晚，差几分钟？'])?.state.delta).toBe(-8);
  expect(scheduleProjection([...start,'开始时间提前五分钟，汇报按延长后的算，结束时间呢？'])).toBeUndefined();
});
it('keeps the original rule when reversing an amendment about another participant',()=>{
  const prior=['只有通过考试才能晋级。小白没通过，能晋级吗？','小刘已通过，是否一定可以晋级？','补充一条，所有通过考试的都能晋级，小刘可以了吗？'];
  expect(evidenceFrame(prior,'如果只撤掉补充的条件，小白能晋级吗？')?.prior).toEqual(prior);
});
it('checks the count dimension and refuses implied conversions or unequal groups',()=>{
  expect(unitProjection(['仓库有20箱，每箱装8本书，一共多少本书？'])?.value).toBe('160本书');
  expect(unitProjection(['教室7排，每排6个座位，可以坐多少人？'])?.value).toBe('42人');
  for(const q of ['仓库有20箱，每组8本书，一共多少本书？','仓库有20箱，每箱8本书，一共多少页？','仓库约20箱，每箱8本书，一共多少本书？'])
    expect(unitProjection([q])).toBeUndefined();
});
it('keeps scope when a visual aid is removed and retains the evidence rules for selection',()=>{
  const first='跟着视频做出十字，算独立完成了吗？';
  expect(teachingBranch([first],'离开视频后怎么验收？')).toEqual([first,'离开视频后怎么验收？']);
  expect(teachingBranch([first],'打开十字视频')).toBeUndefined();
  expect(evidenceFrame([],'只统计成功的成绩，平均用时能代表全部训练吗？')?.topic).toEqual('dispersion');
  expect(teachingConflicts(['测识别速度怎么练？','三阶练习识别时怎么计时？'],'只计时一次能看出稳定吗？','至少重复五次。')).not.toEqual([]);
});
it('limits numeric presentation to a single unambiguous measured value',()=>{
  expect(presentScalar('把净差告诉我，数字就好。','-2.30秒。')).toBe('-2.30');
  expect(presentScalar('给我数字就好。','-2.3秒，+2.8秒')).toBe('-2.3秒，+2.8秒');
  expect(presentScalar('请保留单位，给出数值。','50人')).toBe('50人');
});
it('preserves a corrected attempt, then replays two failures from a valid ordered list',()=>{
  const log=['三阶练了五把，依次9.01、9.22、9.33、9.44、9.55秒，Ao5是多少？','第三次成绩录入错了，应为9.34，改后呢？','第五次现在改判 DNF，平均还变吗？','如果第一把也改成 DNF，平均是否还有效？'];
  const history:{role:string;content:string}[]=[];
  let scope;
  for(const [idx,q] of log.entries()){
    const replay=resolveAo5(q,history,'zh');
    const next=resolveAo5(q,[],'zh',scope);
    expect(replay?.scope.inputs, q).toBeDefined();
    expect(replay?.scope.inputs).toEqual(next?.scope.inputs);
    if(idx)expect(next?.scope.inputs[2]).toBe('9.34');
    if(idx===3)expect(next?.answer).toContain('DNF');
    history.push({role:'user',content:q},{role:'assistant',content:next!.answer});
    scope=next!.scope;
  }
});
it('keeps explicit narrator identity on a transfer, excluding hypothetical agents',()=>{
  const frame=['把“我把两只球借给了小明”译成英语。','改从小明的视角说，原来出借的人叫小平，保持英文。'];
  expect(narratorBinding(frame)?.transfer).toEqual({from:'小平',to:'小明',action:'借给'});
  expect(narratorBinding(['如果我把两只球借给了小明',frame[1]])).toBeUndefined();
});
it('keeps language and replacement dates together across delivery paths',()=>{
  const d={source:'译成英文：“我周三在车站看见了弟弟。”',changes:['日期改成昨天，仍用英文。'],question:'把地点改成校门口，重发。'};
  expect(documentIssues(d,'I saw my younger brother at the school gate yesterday.')).toEqual([]);
  expect(documentIssues(d,'我昨天在校门口看见了弟弟。').length).toBeGreaterThan(0);
  expect(documentIssues({...d,changes:['改为过去式。']},'I saw my younger brother at the school gate.').length).toBeGreaterThan(0);
});
it('reuses a two-field projection only for homogeneous observations',()=>{
  const root='三次记录是6米、8米和10米，均值和中位数各是多少？';
  expect(observedValues([root,'第二次修改为11米，这两个数呢？'])?.state.samples).toEqual([6,11,10]);
  expect(observedValues([root.replace('10米','10秒')])).toBeUndefined();
});
it('replaces a debit before distributing a balance and refuses ambiguous units',()=>{
  const req=['书店有5箱，每箱装12本书，共多少本书？','卖给顾客10本书，还剩多少本书？','刚才卖出的数量改为12本书，还剩多少本书？'];
  expect(unitProjection(req)?.value).toBe('48本书');
  expect(unitProjection([...req,'均分给6组，每组多少本书？'])?.value).toBe('8本书');
  expect(unitProjection([...req,'均分给7组，每组多少本书？'])).toBeUndefined();
  expect(unitProjection([...req,'发给学生2支笔，还剩多少支笔？'])).toBeUndefined();
});
it('can reconstruct a closed notice without accepting a made up instruction',()=>{
  const source='给合唱团写个通知，周二上午9点在南厅集合，带好水杯。';
  const history=[{role:'user' as const,content:source},{role:'assistant' as const,content:'不确定。'}];
  expect(recoverNotice(focusedTask('换到北厅。',history))).toBe('合唱团通知：周二09:00在北厅集合，带好水杯。');
  expect(recoverNotice(focusedTask('如果下雨就取消。',history))).toBeUndefined();
});
it('preserves an explicit age relationship, but never rewrites a narrator change',()=>{
  const base='把“弟弟去了车站”译成英文。';
  expect(restoreParticipants([base],'My brother went to the station.')).toContain('younger brother');
  expect(restoreParticipants([base,'改为弟弟的视角。'],'My brother was there.')).toBe('My brother was there.');
});
it('checks the dimension of a short result and the strength of an experimental claim',()=>{
  expect(incompleteProjection('装满60箱需要多久？','15箱')).toBe(true);
  expect(incompleteProjection('装满60箱需要多久？','15分钟')).toBe(false);
  expect(teachingConflicts([],'测一次行吗？','多次测量可以消除随机误差。')).not.toEqual([]);
  expect(teachingConflicts([],'测一次行吗？','多次测量不能消除随机误差。')).toEqual([]);
});
it('does not publish truncated tool handoffs as an answer',()=>{
  expect(usableFocusedReply('NEED_TO')).toBe(false);
  expect(usableFocusedReply('You need to time the attempt.')).toBe(true);
});
it('does not replay a superseded duration on an appended interval',()=>{
  const all=['列车10:20出发，行驶55分钟，几点到达？','时长改为45分钟，何时结束？','接着停留12分钟，下一段何时出发？'];
  expect(unitProjection(all)?.value).toBe('11:17');
  expect(unitProjection([...all,'时长改为15分钟，何时结束？'])).toBeUndefined();
});
it('keeps metric reads side effect free before a correction to every sample',()=>{
  const data=['测量三次，分别是30毫米、32毫米和40毫米，均值和中位数是多少？','最后一次改为31毫米，重算这两项。'];
  const read=[...data,'哪个指标变了？'];
  expect(observedValues(read)?.state.prior).toEqual([30,32,40]);
  expect(observedValues([...read,'三次读数均少记了2毫米，修正后中位数呢？'])?.state.samples).toEqual([32,34,33]);
  expect(observedValues([...read,'三次读数均少记了2厘米，修正后中位数呢？'])).toBeUndefined();
});
it('applies attempt edits identically with either replay or persisted scope',()=>{
  const questions=['本次三阶五把成绩是9、10、11、12、13秒，求一下Ao5。','第1次应为14秒，重新求平均。','第五次改判DNF，平均会变化多少？'];
  const history:{role:'user'|'assistant';content:string}[]=[];
  let saved:ReturnType<typeof resolveAo5>;
  for(const [i,q] of questions.entries()){
    saved=resolveAo5(q,[],'zh',saved?.scope);
    expect(saved?.answer).toContain('Ao5 = '+['11.00','12.00','12.33'][i]);
    expect(resolveAo5(q,history,'zh')?.scope).toEqual(saved?.scope);
    history.push({role:'user',content:q},{role:'assistant',content:saved!.answer});
  }
});
it('uses counts, not rates, and never skips a changed operand',()=>{
  const seed='乙共10局胜6局，甲共20局胜8局，谁胜率高？';
  const change='谁胜的局数更多，相差几局？';
  expect(outcomeComparison([seed,'相差几个百分点？',change])?.value).toContain('甲多2局');
  expect(outcomeComparison([seed,'甲换成丙',change])).toBeUndefined();
  expect(outcomeComparison([seed,change.replace('几局','几场')])).toBeUndefined();
});
it('accepts only mathematically supported normalized values in source copy',()=>{
  const copy='把“十位顾客里有七位喜欢新版”压缩成一句带百分比的话。';
  expect(checkTurn(undefined,copy,'10位顾客中70%喜欢新版。',[])).toEqual([]);
  expect(checkTurn(undefined,copy,'10位顾客中10%喜欢新版。',[])).not.toEqual([]);
  const meeting='给读书社写个通知，周五上午8点在西楼集合，带好借书卡。';
  expect(checkTurn(undefined,meeting,'读书社通知：周五08:00在西楼集合，带好借书卡。',[])).toEqual([]);
  expect(checkTurn(undefined,meeting,'读书社通知：周五09:00在西楼集合，带好借书卡。',[])).not.toEqual([]);
});
