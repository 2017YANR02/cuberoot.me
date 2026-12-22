import {expect,it} from 'vitest';
import {unresolvedRequest} from '../src/utils/site_assistant_clarification.js';
import {currentDraft,checkMaterial,materialTurn,reviseQuantities,standalone,termFocus,unsupportedInference,writingState} from '../src/utils/site_assistant_turn_state.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn,checkTurn} from '../src/utils/site_assistant_decision.js';

it('applies independent replacements atomically and scopes subsequent edits to the new values',()=>{
  expect(reviseQuantities('一组4人，二组8人。',['4改成8，8改成3。','3改为5'])).toBe('一组8人，二组5人。');
  expect(reviseQuantities('一组4人，二组4人。',['4改成9。'])).toBe('一组4人，二组4人。');
  expect(reviseQuantities('借出19本。',['更正为21本','21换成30'])).toBe('借出30本。');
});
it('clarifies ambiguous operands using complete, distinct, actionable prompts',()=>{
  const h=[{role:'user' as const,content:'店里有27个，卖出4个，剩多少？'},{role:'assistant' as const,content:'23个。'}];
  const prompt=unresolvedRequest('改成12个','zh',h);
  expect(prompt?.clarificationOptions?.map(x=>x.reply)).toEqual(['店里有12个，卖出4个，剩多少？','店里有27个，卖出12个，剩多少？']);
  expect(unresolvedRequest('改成12份','zh',h)?.clarificationOptions).toBeUndefined();
  expect(unresolvedRequest('4改成12个','zh',h)?.clarificationOptions).toBeUndefined();
});
it('keeps the selected entity separate from the requested projection',()=>{
  const history=['用中文解释 PLL 和 OLL 的区别','先看前者','换后一张，还是中英双语'];
  expect(termFocus([...history,'只写英文全称'])).toEqual({codes:['PLL','OLL'],selected:'OLL',onlyExpansion:true});
  expect(termFocus(['DNS 和 DNF 的区别','只给未开始的英文全称'])?.selected).toBe('DNS');
  expect(termFocus(['没完成作业怎么解释'])).toBeUndefined();
  expect(termFocus([...history,'新任务，给我解释概率'])).toBeUndefined();
});
it('preserves the user action rather than copying editorial instructions into reminders',()=>{
  const root='用一句话肯定小田阅读前总会关掉手机。';
  const q='改成给自己的提醒，不提人名。';
  const requests=[root,q,'给我英文版'];
  expect(materialTurn(root,q)).toBe(true);
  expect(writingState(requests)).toMatchObject({act:'remind',language:'en',removeName:true,self:true});
  expect(writingState([...requests,'改成将来时'])).toMatchObject({act:'plan',language:'en'});
  expect(checkMaterial(requests,root,'I always turn off my phone.')).not.toEqual([]);
  expect(checkMaterial(requests,root,'Turn off your phone before reading.')).toEqual([]);
  const d=decideTurn(deriveContract(root,[]),root);
  expect(checkTurn(d,root,'小田看书前会关掉手机。',[])).not.toEqual([]);
});
it('distinguishes an independent task from a delta with two amounts',()=>{
  expect(standalone('另一个问题，能不能改成7件？')).toBe(true);
  expect(standalone('其中4人离场，再进9人，现有多少人？')).toBe(false);
  expect(standalone('商店有19本杂志和15本报纸，一共多少？')).toBe(true);
});
it('does not add promises, causes or unsupported significance',()=>{
  const q='写一份通知，活动日期未定。';
  expect(checkMaterial([q],q,'因天气原因活动日期待定。')).not.toEqual([]);
  expect(unsupportedInference(['怎么做对照实验？','均值一样呢？'],'没有显著差异。')).not.toEqual([]);
  expect(unsupportedInference(['怎么做对照实验？','均值一样呢？'],'不能说没有显著差异。')).toEqual([]);
});
it('keeps a hypothetical premise through intermediate questions but never masks an official rule request',()=>{
  const questions=['规定只要操作灯闪烁，就要关机。关机说明灯闪过吗？','假设规则严格执行，现在没关机呢？','如果根本没闪呢？'];
  const h=questions.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'参考回答'}]);
  const q='回到最初条件，它是充分条件吗？';
  expect(decideTurn(deriveContract(q,h),q).requests).toEqual([questions[0],q]);
  expect(deriveContract('假设规则严格执行，WCA 比赛怎么判？',h.slice(0,2)).meaning.requiresEvidence).toBe(true);
});

import {projectMeasures} from '../src/utils/site_assistant_projections.js';
import {replayMeasures} from '../src/utils/site_assistant_measures.js';

it('replaces a sample in place and projects the new statistic independently of answer text',()=>{
  const a=['7、12、17、32，求平均值','32换成22，再算平均值'];
  expect(projectMeasures(a)?.value).toBe('14.5');
  expect(projectMeasures([...a,'这次算中位数'])?.value).toBe('14.5');
  expect(projectMeasures([...a,'这次算中位数'])?.state).toMatchObject({metric:'median',items:[7,12,17,22]});
  expect(projectMeasures(['7、12、12、32，求平均值','12改为5'])).toBeUndefined();
  expect(projectMeasures([...a,'去掉首个再求平均值'])).toBeUndefined();
});
it('replays time edits across midnight only once',()=>{
  const a=['从周日23:52到周一00:15有几分钟？','起点提前9分钟，终点不变','结束改成凌晨两点整'];
  expect(projectMeasures(a)).toMatchObject({value:'137分钟',state:{start:1423,end:1560}});
  expect(projectMeasures([...a,'换成小时和分钟'])?.value).toBe('2小时17分钟');
  expect(projectMeasures(['周一08:00到周三09:00多少分钟'])).toBeUndefined();
});
it('reverses one edge without guessing the relative order of unrelated items',()=>{
  const a=['丁在乙前，甲排在丁前，顺序呢？','反转甲和丁的关系，第一位是谁？'];
  expect(projectMeasures(a)?.value).toBe('丁');
  expect(projectMeasures([...a,'列出所有顺序'])?.value.split('\n').sort()).toEqual(['丁、乙、甲','丁、甲、乙'].sort());
  expect(projectMeasures([...a,'要求乙紧跟在丁后，次序呢？'])?.value).toBe('丁、乙、甲');
  expect(projectMeasures([...a,'改为另外的排列方式'])).toBeUndefined();
});
it('distinguishes unfilled seats from people in the last group and equal distribution',()=>{
  const draft=['23人按每组最多7人分，最少几组？','如果前几组坐满，最后一组几人？','希望每组人数尽量相同，怎么分？'];
  for(const [i,value] of ['4','2','3 组各 6 人，1 组各 5 人。'].entries()){
    const q=draft[i];
    const h=draft.slice(0,i).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'不知道'}]);
    expect(replayMeasures(decideTurn(deriveContract(q,h),q))?.value).toBe(value);
  }
});
it('uses the active denominator and inherits fraction format until changed',()=>{
  const a=['有20人出席，其中5人合格，比例是多少？','合格实际为6人，按分数写','出席改为21人'];
  expect(projectMeasures(a)?.value).toBe('2/7');
  expect(projectMeasures([...a,'改用百分比保留两位小数'])?.value).toBe('28.57%');
  expect(projectMeasures([...a,'出席改为2人'])).toBeUndefined();
});
it('distinguishes solute mass from total mass through additions and evaporation',()=>{
  const a=['一杯盐水300克，盐占10%，盐多重？','加入100克水','又蒸掉50克水，盐重变了吗？'];
  expect(projectMeasures(a)?.state).toMatchObject({part:30,total:350,view:'mass'});
  expect(projectMeasures([...a,'浓度保留两位小数'])?.value).toBe('8.57%');
  expect(projectMeasures([...a,'再加入80克盐水'])).toBeUndefined();
});
it('keeps display dimensions distinct and declines multi-metric prompts',()=>{
  const x=['有20人出席，其中6人合格，比例是多少？','按分数写'];
  expect(projectMeasures([...x,'换成百分数'])?.value).toBe('30%');
  expect(projectMeasures(['5、15、28，求平均和中位数'])).toBeUndefined();
  expect(projectMeasures(['有20人出席，其中6人合格，比例是多少？','出席实际为4人'])).toBeUndefined();
});
it('keeps exclusions separate from the equal shares and presentation unit',()=>{
  const q=['视频长8分30秒，去掉片头15秒和片尾30秒，还多长？','片头改为12秒。','平均分成三段，各多少秒？'];
  expect(projectMeasures(q)?.value).toBe('156秒');
  expect(projectMeasures([...q,'每段几分几秒？'])?.value).toBe('2分36秒');
  expect(projectMeasures([...q,'每段再剪去5秒'])).toBeUndefined();
});
it('replays replacement policy from the source population without counting the known draw twice',()=>{
  const a=['袋里有4只红球和5只蓝球，随机取一个，红球概率？','若第一颗是红球，不放回，再取红球概率？'];
  expect(projectMeasures(a)?.value).toBe('3/8');
  expect(projectMeasures([...a,'放回后再取呢？'])?.value).toBe('4/9');
  expect(projectMeasures([...a,'放回后连续两次都是红球的概率？'])?.value).toBe('16/81');
  expect(projectMeasures([...a,'再取蓝球呢？'])).toBeUndefined();
});
it('detects control omissions and restores the named stage by its mention order',()=>{
  expect(unsupportedInference(['怎么比较两种颜色的布升温快慢？'],'在阳光下测温。')).not.toEqual([]);
  expect(termFocus(['英文全称 OLL','换成 PLL','切回第一步，看目标'])?.selected).toBe('OLL');
});
it('checks the scope of supplied data and distinguishes observation from inference',()=>{
  const brief='写简报，收到7件作品。';
  expect(checkMaterial([brief],brief,'本学期共收到7件作品。')).not.toEqual([]);
  expect(checkMaterial([brief],brief,'已收到7件作品。')).toEqual([]);
  expect(unsupportedInference(['如何设计一个实验？'],'至少要做十次独立实验。')).not.toEqual([]);
  expect(unsupportedInference(['如何设计一个实验？'],'多次独立重复。')).toEqual([]);
});
it('uses position together with value, never a guessed correction',()=>{
  const root='数字5、10、10、15，平均是多少？';
  expect(projectMeasures([root,'第二个10订正为14，再算平均。'])?.value).toBe('11');
  expect(projectMeasures([root,'第四个10订正为12'])?.value).toBeUndefined();
  expect(projectMeasures([root,'第二个改为14'])?.value).toBeUndefined();
  expect(projectMeasures([root,'排除最大值，再算平均'])?.value).toBeUndefined();
});
it('separates travel weighting from the currently requested display',()=>{
  const x=['往返同一路程，去时速20公里，回时速5公里，平均速度多少？','若各用一小时，平均速度呢？'];
  expect(projectMeasures(x)?.value).toBe('12.5 公里/小时');
  expect(projectMeasures([...x,'两次结果为何不同？','只要等距离的速度'])?.value).toBe('8 公里/小时');
  expect(projectMeasures([...x,'另有停车时间呢？'])).toBeUndefined();
});
it('applies later resumption to the revised subject and rejects invented extra arrangements',()=>{
  const a=['帮我转达，原定周二的讲座暂停，恢复时间待定。','讲座换成班会，其他照旧。','确定周四恢复了，重写通知。'];
  const h=a.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'待定'}]);
  const d=decideTurn(deriveContract(a[2],h),a[2]);
  expect(d.requests).toEqual(a);
  expect(checkTurn(d,a[2],'周四恢复班会，其他安排照旧。',h)).not.toEqual([]);
});
it('keeps dates in sampling premises separate from live data requests',()=>{
  const s='今天只有部分社团成员参与调查，能代表所有社团吗？';
  expect(deriveContract(s,[]).meaning.requiresEvidence).toBe(false);
  expect(deriveContract('搜索今天发布的官方调查结果，能代表所有社团吗？',[]).meaning.requiresEvidence).toBe(true);
});
it('preserves the requested field after a question about the earlier status',()=>{
  expect(termFocus(['给一张中英双语 DNF 词卡','换成 DNS','第一项是选手主动放弃吗？','第二项只留下英文全称。'])).toMatchObject({selected:'DNS',onlyExpansion:true});
});
it('keeps the distribution constraint when the last group was inspected first',()=>{
  const x=['有19人分组，每组最多6人，至少分几组？','上限改为每组5人。','前面的组排满，最后这组几个人？','用这些组，人数尽量均匀怎么分？'];
  const h=x.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'4'}]);
  expect(replayMeasures(decideTurn(deriveContract(x[3],h),x[3]))?.value).toBe('3 组各 5 人，1 组各 4 人。');
});
it('carries the editing goal across a local version reference and refuses invented observations',()=>{
  const root='小光每次排练前先看一遍曲谱，鼓励他一句，只夸这个行为。';
  const edit='改成给自己的提醒，去掉人名。';
  const translate='把最新提醒译成英语。';
  const previous='我刚才从头到尾都看了一遍。';
  const history=[root,edit,translate].flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:previous}]);
  const q='继续用英文，改成过去时描述。';
  const d=decideTurn(deriveContract(q,history),q);
  expect(d.requests).toEqual([root,edit,translate,q]);
  expect(writingState(d.requests)).toMatchObject({act:'describe',language:'en'});
  expect(currentDraft([root,edit,translate],previous)).toBeUndefined();
  expect(currentDraft([root,edit,translate],'排练前先看一遍曲谱。')).toBe('排练前先看一遍曲谱。');
  expect(checkTurn(d,q,'I always read the score from start to finish.',history)).not.toEqual([]);
  expect(checkTurn(d,q,'I read the score before rehearsal.',history)).toEqual([]);
  expect(deriveContract('查一下最新发布的提醒',history).meaning.requiresEvidence).toBe(true);
});
it('does not promote a single observed action to a universal frequency or personality claim',()=>{
  const q='伙伴会整理资料，夸一句，只夸行为。';
  expect(checkMaterial([q],q,'你每次都整理资料，做得很好。')).not.toEqual([]);
  expect(checkMaterial([q],q,'你会整理资料，真的很靠谱。')).not.toEqual([]);
  expect(checkMaterial([q],q,'主动整理资料，做得很好。')).toEqual([]);
  expect(checkMaterial([q],q,'主动整理资料，这种习惯特别靠谱。')).toEqual([]);
});
it('requires baseline control and duration only for a comparable temperature change',()=>{
  const q='怎样设计不同颜色金属片升温快慢的对照实验？';
  const conditions='同材质、厚度和面积的片材各取多份。';
  expect(unsupportedInference([q],conditions+'测各片初始温度，照射相同时间后比较升温。')).not.toEqual([]);
  expect(unsupportedInference([q],conditions+'保持相同初温，照射后比较升温。')).not.toEqual([]);
  expect(unsupportedInference([q],conditions+'保持相同初温，同一光源等距照射相同时长后比较平均温升。')).toEqual([]);
  expect(unsupportedInference(['怎样设计一个比较升温到指定温度所需时间的实验？'],'初温相同，记录各组达标时间。')).toEqual([]);
});
it('keeps the population and uncertainty separate from the sign of bias',()=>{
  const q=['全校问卷调查，只收自愿参加者。','这样还会有问题吗？'];
  expect(unsupportedInference(q,'不能。样本无法代表全校。')).not.toEqual([]);
  expect(unsupportedInference(q,'仍会偏。')).not.toEqual([]);
  expect(unsupportedInference(q,'仍有风险，但不能断定必然偏离真值。')).toEqual([]);
  expect(unsupportedInference(['能证明因果吗？','观察期延长呢？'],'延长时间使相关更稳定。')).not.toEqual([]);
});
it('rejects false phase changes and incomplete directions',()=>{
  expect(unsupportedInference(['晾干是什么意思？'],'水会变成看不见的小分子。')).not.toEqual([]);
  expect(unsupportedInference(['晾干是什么意思？'],'水分子离开液面进入空气。')).toEqual([]);
  const q=['两个物体都高于手温。','只说热量流向。'];
  expect(unsupportedInference(q,'热量从一个物体传向手。')).not.toEqual([]);
  expect(unsupportedInference(q,'两个物体的热量都传向手。')).toEqual([]);
});

import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {createTurnCapabilities} from '../src/utils/site_assistant_capabilities.js';
it('revalidates the correction and does not repeat the same failed drafting path',async()=>{
  const input={question:'为什么晾着的湿毛巾会干？',lang:'zh' as const,history:[],timeZone:'Asia/Shanghai'};
  const task=interpretAssistantTask(input);
  const cap=createTurnCapabilities({...input,task,signal:new AbortController().signal});
  const opts={replyLang:'zh' as const,plain:true,sentenceLimit:false,deep:true,timeZone:input.timeZone,
    pagesUrl:'',read:async()=>({}),fetcher:fetch};
  const bad='水变成看不见的小分子。';
  const good='周围空气未饱和时，水分子从湿毛巾表面进入空气，液态水逐渐减少。';
  let calls=0;
  const miss=await cap.general({...opts,compose:async()=>{calls++;return bad;}});
  expect(miss).toBeUndefined();
  expect(calls).toBe(2);
  const fixed=await cap.general({...opts,compose:async(_guide,_data,repair)=>repair?good:bad});
  expect(fixed?.result.answer).toBe(good);
});

it('keeps excluded minutes separate from independent endpoint edits across midnight',()=>{
  const a=['23点49分出发，次日1点13分到，总共多少分钟？','到达推迟7分钟，出发保持不变。','其中等了11分钟，只算移动时长。'];
  expect(projectMeasures(a)).toMatchObject({value:'80分钟',state:{start:1429,end:1520,excluded:11}});
  expect(projectMeasures([...a,'出发晚3分钟，到达时间不变'])?.value).toBe('77分钟');
  expect(projectMeasures([...a,'到达和出发都晚3分钟'])).toBeUndefined();
  expect(projectMeasures([...a,'其中等了12分钟，只算移动时长。'])).toBeUndefined();
});
it('applies a relative cut to the intended edge before splitting the net duration',()=>{
  const a=['总长11分20秒，片头剪掉10秒，片尾剪去30秒，净时长呢？'];
  expect(projectMeasures([...a,'片尾多留8秒，其他不动','现在等分为八段，每段多少秒？','每段时长改用分和秒表达。'])).toMatchObject({value:'1分21秒',state:{cuts:{start:10,end:22},divisor:8}});
  expect(projectMeasures([...a,'片头多留11秒'])).toBeUndefined();
});
it('carries the current capacity across a change in distribution rule',()=>{
  const a=['有73人搭车，每车最多坐10人，最少几辆车？','一车最多8人，要几辆？','人数尽量一样多，怎么安排？','前面都坐满，最后一车还有几个空位？'];
  for(const [i,value] of ['8','10','3 辆车各 8 人，7 辆车各 7 人。','7'].entries()){
    const h=a.slice(0,i).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'上轮答复'}]);
    expect(replayMeasures(decideTurn(deriveContract(a[i],h),a[i]))?.value).toBe(value);
  }
});

import {groundingIssues,materialEdits,claimChecks} from '../src/utils/site_assistant_grounding.js';
import {inverseMultiple} from '../src/utils/site_assistant_focused.js';

it('does not turn a proposed participant count into a record or an unconditional bound',()=>{
  const q=['收到32条建议，其中8条提到消防通道。可以说有8个人提出吗？'];
  expect(projectMeasures(q)?.value).toContain('不能确定');
  expect(projectMeasures([...q,'最多几人？'])).toBeUndefined();
  q.push('每条只有一位作者，最多几人？');
  expect(projectMeasures(q)?.value).toBe('最多8人。');
  expect(projectMeasures([...q,'最少几人？'])).toBeUndefined();
  q.push('允许同一个人重复提交，最少几人？');
  expect(projectMeasures(q)?.value).toBe('最少1人。');
  expect(projectMeasures([...q,'提到消防通道的建议条数占比，保留两位百分数。'])?.value).toBe('25.00%');
  expect(projectMeasures([...q,'未提到消防通道的建议条数占比，百分数。'])).toBeUndefined();
});
it('validates subject corrections, English scope and the missing quantity independently',()=>{
  expect(materialEdits(['周四的分享会延期。','说的是报告会，重新写。']).material).toBe('周四的报告会延期。');
  expect(groundingIssues(['译成英文','改成仅限周三'],'Available on Wednesdays.')).not.toEqual([]);
  expect(groundingIssues(['译成英文','改成仅限周三'],'Available on Wednesdays only.')).toEqual([]);
  expect(groundingIssues(['收到七份，录取人数未知','翻成英语'],'Seven submissions received.')).not.toEqual([]);
  expect(groundingIssues(['英文，用 We 开头'],'Tomorrow we will meet.')).not.toEqual([]);
});
it('verifies physical direction and does not confuse conditional alternatives with contradictions',()=>{
  expect(unsupportedInference(['保温杯用哪个指标？'],'温降等于末温减初温。')).not.toEqual([]);
  expect(unsupportedInference(['调查可能高估吗？'],'若没回复的人更支持则低估，反之则高估。')).toEqual([]);
  expect(claimChecks(['随机抽样怎么做？'],'简单随机抽样，每个人等概率且独立。')).not.toEqual([]);
  expect(claimChecks(['冰在零下会怎样？'],'会直接变成水蒸气。')).not.toEqual([]);
});
it('checks divisibility before offering a counterexample, excluding incomparable pairs',()=>{
  const example=(n:number)=>inverseMultiple(['充分条件和必要条件怎么区分？','用能被'+n+'整除和能被5整除举例','只给一个反驳逆命题的正整数。'],[]);
  expect(example(25)?.answer).toBe('5');
  expect(example(15)?.answer).toBe('5');
  expect(example(7)).toBeUndefined();
});

import {conditionalObservation,phaseChange,activePremises,experimentOutline} from '../src/utils/site_assistant_turn_state.js';
it('separates replacements and extra conditions from old questions',()=>{
  const q=['已知只要甲到场就开会，反过来呢？','若改成只有甲到场才开会，能推出什么？'];
  expect(activePremises([...q,'新前提下不开会呢？'])).toEqual(['只有甲到场才开会']);
  expect(activePremises([...q,'如果所有部门都同意，规则变吗？'])).toHaveLength(2);
  expect(activePremises([...q,'改回原来呢？'])).toBeUndefined();
});
it('checks both the factor and the outcome before offering a controlled comparison',()=>{
  for(const q of ['我想知道保温杯套是否有效，怎么设计一个对照实验？','怎么设计实验比较两款橡皮擦擦得干净的程度？']){
    const outline=experimentOutline(q);
    expect(outline).toBeTruthy();
    expect(checkTurn(decideTurn(deriveContract(q,[]),q),q,outline!,[])).toEqual([]);
  }
  expect(experimentOutline('比较两款保温杯，只有一支探针，如何做实验？')).toBeUndefined();
  expect(experimentOutline('怎样设计实验对比两种保温杯与两种橡皮擦？')).toBeUndefined();
});
it('keeps a comma-separated consequent and reverses inference only on replacement',()=>{
  const q=['已知只要温控器开启，风扇就运行。能反推吗？'];
  expect(conditionalObservation([...q,'风扇没运行，依题设能推出什么？'])).toContain('「温控器开启」不成立');
  q.push('改成只有温控器开启时风扇才运行，如何理解？');
  expect(conditionalObservation([...q,'按新前提风扇不运行能确定什么？'])).toContain('不能确定');
  expect(conditionalObservation([...q,'按新前提水泵不运行能确定什么？'])).toBeUndefined();
});
it('projects the changed physical variable only when the original mechanism still applies',()=>{
  expect(phaseChange(['窗上为何有水珠？','湿度降低温度不变，还容易出现吗？'])).toContain('露点');
  expect(phaseChange(['窗上为何有水珠？','空气更干且换了玻璃，温度不变还容易吗？'])).toBeUndefined();
  expect(phaseChange(['湿衣服为何能晾干','空气饱和了呢？'])).toContain('动态平衡');
});
it('retains relative time across changes in audience and language unless explicitly removed',()=>{
  const r=['同学每次交卷前都核对姓名，夸一句','换成给自己的一句提醒','改成英文'];
  expect(checkMaterial(r,r[0],'Check your name.')).not.toEqual([]);
  expect(checkMaterial(r,r[0],'Check your name before handing in your paper.')).toEqual([]);
  expect(writingState([...r,'去掉时间要求'])?.timing).toBeUndefined();
});
it('keeps experimental units independent and distinguishes wet mass from water content',()=>{
  expect(unsupportedInference(['比较橡皮擦，设计实验','只给一句更公平的安排'],'相同压力，每条字迹两款各擦一次。')).not.toEqual([]);
  expect(unsupportedInference(['设计晾干实验，怎么比较含水量？'],'相同湿重即可。')).not.toEqual([]);
  expect(experimentOutline('怎么比较布料摊开和叠起来干得快慢，设计实验')).toContain('湿重减干重');
  expect(experimentOutline('只有一条毛巾怎么设计摊开和折叠的晾干实验')).toBeUndefined();
});
it('does not rank heat transfer mechanisms without supporting premises',()=>{
  const turns=['热茶为何凉得快？'];
  expect(phaseChange([...turns,'盖上盖子后蒸发是唯一因素吗？'])).toContain('容器壁');
  expect(phaseChange([...turns,'真空绝热容器盖住后蒸发是唯一因素吗？'])).toBeUndefined();
});
it('binds local rule numbers without capturing requests for external rules',()=>{
  const turns=['只要卡槽为空，屏幕就闪。能反过来吗？','假定规则没变，屏幕没闪呢？','换条规则，只有卡槽为空时屏幕才闪，闪了呢？'];
  const history=turns.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'按题设判断。'}]);
  const current='按第二条规则，屏幕没闪能说明卡槽不为空吗？';
  const d=decideTurn(deriveContract(current,history),current);
  expect(d.requests).toEqual([...turns,current]);
  expect(conditionalObservation(d.requests)).toContain('不能确定');
  expect(activePremises([...turns,'按第一条规则，屏幕没闪能推出什么？'])).toEqual(['只要卡槽为空，屏幕就闪']);
  expect(deriveContract('按第二条规则，WCA 官方怎么判罚？',history).meaning.requiresEvidence).toBe(true);
});
it('distinguishes a future commitment from a reminder and rejects unsupported claims',()=>{
  expect(writingState(['帮我写句提醒','换成我以后会怎么做'])?.act).toBe('plan');
  expect(unsupportedInference(['抽样问卷','按人抽样怎么做？'],'能保证每次样本都有代表性。')).not.toEqual([]);
  expect(unsupportedInference(['瓶口的水雾是哪里来的？'],'空气里飘着看不见的小水滴。')).not.toEqual([]);
  expect(unsupportedInference(['比较保温实验','初温不同怎么办？'],'统一初温或比较温降以消除初始条件差异。')).not.toEqual([]);
});
import {restateObservation} from '../src/utils/site_assistant_turn_state.js';
it('allows ellipsis for a selected consequent but never for a different subject',()=>{
  const q=['只要接口断开，屏幕就闪。','换条规则，只有接口断开时屏幕才闪。'];
  expect(conditionalObservation([...q,'按第二条规则，没闪能说明接口没断开吗？'])).toContain('不能确定');
  expect(conditionalObservation([...q,'按第二条规则，灯没闪能说明接口没断开吗？'])).toBeUndefined();
});
it('preserves the direction of an observation without extrapolating to its converse',()=>{
  expect(restateObservation(['早起的学生分数较高，可以说早起提高分数吗？','中性地复述原观察。'])).toBe('在这次观察中，早起的学生分数较高。');
  expect(restateObservation(['如果早起的学生分数较高，可以说有关系吗？','中性地复述原观察。'])).toBeUndefined();
});
it('distinguishes a relative cut from a contradictory or unrelated instruction',()=>{
  const base='一段录音共9分23秒，去掉开头13秒和末尾2秒，剩多长？';
  const changed=[base,'片尾比上次再多剪8秒，开头照旧呢？'];
  expect(projectMeasures(changed)?.state).toMatchObject({seconds:563,cuts:{start:13,end:10}});
  expect(projectMeasures([...changed,'均分成六段，一段几秒？'])?.value).toBe('90秒');
  expect(projectMeasures([base,'开头再多剪8秒，开头不改。'])).toBeUndefined();
});
it('preserves uncertainty in estimates and matched-surface comparisons',()=>{
  expect(unsupportedInference(['读书能提高分数吗？','把样本扩大一倍呢？'],'仅能提高统计精度。')).not.toEqual([]);
  expect(unsupportedInference(['抽样问卷','把这些人问遍了呢？'],'仍然存在偏差。')).not.toEqual([]);
  const first='冷玻璃上的水珠是怎么来的？';
  expect(phaseChange([first,'换成塑料一样冷，也会吗？'])).toContain('露点');
  expect(phaseChange([first,'换成塑料一样冷，湿度变了还会吗？'])).toBeUndefined();
});
it('verifies the actual split with the prior net duration in one reasoning request',async()=>{
  const history=[
    {role:'user' as const,content:'录音共8分40秒，剪掉开头10秒和末尾20秒，剩多长？'},
    {role:'assistant' as const,content:'8分10秒'},
    {role:'user' as const,content:'开头比刚才再多剪10秒，尾部不改呢？'},
    {role:'assistant' as const,content:'8分钟'}
  ];
  const input={question:'剩下的均分八段，一段几秒？',lang:'zh' as const,history,timeZone:'Asia/Shanghai'};
  const task=interpretAssistantTask(input);
  const cap=createTurnCapabilities({...input,task,signal:new AbortController().signal});
  const calls:unknown[]=[];
  const result=await cap.general({replyLang:'zh',plain:true,sentenceLimit:false,deep:true,timeZone:input.timeZone,
    pagesUrl:'',read:async()=>({}),fetcher:fetch,compose:async(_guide,data,review)=>{
      expect(review).toBeFalsy();
      calls.push(data);
      return '{"valid":true}';
    }});
  expect(calls).toHaveLength(1);
  expect(calls[0]).toMatchObject({answer:{对象:'裁剪后的剩余部分',操作:'等分',段数:8,所求:'每段时长',单位:'秒'}});
  expect(result?.result.answer).toBe('60秒');
});
it('separates unequal inclusion probabilities from absence of coverage',()=>{
  const q=['公交问卷抽样','按行程抽，常坐公交的人呢？'];
  expect(unsupportedInference(q,'被抽到的机会更大，导致覆盖偏差。')).not.toEqual([]);
  expect(unsupportedInference(q,'每一次乘坐都会多一次入样机会。')).toEqual([]);
});
import {inquiryFrame,inferenceChecks} from '../src/utils/site_assistant_inference.js';
it('separates a measured association from a proposed cause and an unrelated new investigation',()=>{
  const source='观察发现阅读更多的孩子得分较高，据此能说阅读提高了分数吗？';
  const requests=[source,'给一个共同原因','只做中性复述'];
  expect(inquiryFrame(requests)).toMatchObject({kind:'association',goal:'restatement',changes:[],source});
  expect(inferenceChecks(requests,'平均分更高。')).not.toEqual([]);
  expect(inferenceChecks([source],'可能有其他原因。睡眠才是真正原因。')).not.toEqual([]);
  expect(inferenceChecks([source],'不能确定真正原因。')).toEqual([]);
  const q='问卷只发给部分员工能代表全体员工吗？';
  const d=decideTurn(deriveContract(q,[{role:'user',content:source},{role:'assistant',content:'不能。'}]),q);
  expect(d.requests).toEqual([q]);
});
it('separates a premise about an opening from a navigation request and replaces its direction',()=>{
  const a='只要闸门打开，指示灯就亮。灯亮就表示开了吗？';
  const b='规则改为只有闸门打开时灯才亮，灯亮能说明什么？';
  expect(deriveContract(a,[]).meaning.bounded).toBe(true);
  expect(deriveContract(b,[]).meaning.bounded).toBe(true);
  expect(activePremises([a,b])).toEqual(['只有闸门打开时灯才亮']);
  for(const q of ['帮我打开公式页面','WCA规则改为只有闸门打开才算有效吗？','打开网站查一下最新的调查数据'])
    expect(deriveContract(q,[]).meaning.bounded).toBe(false);
});
it('distinguishes hypothetical coverage and causal claims from retrieving real data',()=>{
  const q='只调查在网站留言的买家，能代表所有人吗？';
  expect(deriveContract(q,[]).meaning.bounded).toBe(true);
  expect(inferenceChecks([q],'未覆盖的绝大多数买家没发言。')).not.toEqual([]);
  const observation='发现上午购物的顾客排队更快，就能说早来缩短等待吗？';
  expect(inquiryFrame([observation,'怎样验证这个结论，设计对照试验？'])).toMatchObject({goal:'design',kind:'association'});
});
it('scopes negation to the experimental claim and refuses invented logistics in edits',()=>{
  const subject=['对照实验怎样减小误差？'];
  expect(claimChecks(subject,'独立重复并不能完全消除个体差异。')).toEqual([]);
  expect(claimChecks(subject,'不能消除误差，但能消除个体差异。')).not.toEqual([]);
  const q='写一则通知，周一的报告延期到周二。';
  expect(checkTurn(decideTurn(deriveContract(q,[]),q),q,'周一的报告改在周二，地点不变。',[])).not.toEqual([]);
});
it('retains relative changes before a split and filters unsupported extra clauses',()=>{
  const root='视频时长12分14秒，片头删掉10秒，末尾剪去4秒，剩多少？';
  const turns=[root,'片头多剪8秒，末尾不动，算一下净时长。','平均分成四段，各多少秒？'];
  const history=turns.slice(0,2).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已计算'}]);
  const q=turns[2];
  expect(replayMeasures(decideTurn(deriveContract(q,history),q))?.value).toBe('178秒');
});

import {heatDirection} from '../src/utils/site_assistant_inference.js';
it('projects heat flow only from an unambiguous current temperature comparison',()=>{
  const q='只说明热流方向。';
  expect(heatDirection(['两块都比手冷。',q])).toBeUndefined();
  expect(heatDirection(['两块金属都低于手温。',q])).toContain('皮肤流向两种物体');
  expect(heatDirection(['两种物体都比皮肤更热。',q])).toContain('物体流向皮肤');
  expect(heatDirection(['两块金属中一个低于手温，一个高于手温。',q])).toBeUndefined();
  expect(heatDirection(['两块金属都低于手温。','若改成一样热，只说明热流方向。'])).toBeUndefined();
});
it('respects the target measure, experimental stage and explicit units',()=>{
  const source='设计对照实验看看哪种纸吸水多。';
  expect(unsupportedInference([source],'比较独立样本的吸水率。')).not.toEqual([]);
  expect(unsupportedInference([source],'比较多个独立样品湿重减干重的平均值。')).toEqual([]);
  expect(unsupportedInference([source,'挤干和滴干是否公平？'],'初始状态不同。')).not.toEqual([]);
  expect(inferenceChecks(['抽查服务订单能代表全部客户的意见吗？'],'不一定，未必覆盖全部。')).not.toEqual([]);
});

import {recognitionLink} from '../src/utils/site_assistant_navigation.js';
import {scheduleState} from '../src/utils/site_assistant_grounding.js';
it('uses the latest affirmed schedule when the instruction also quotes an old day',()=>{
  const q=['通知大家周一讲座改期，时间待定。','调整到周四，注明周一原定时间。','更正为周五，周四不要再写。'];
  expect(scheduleState(q)).toMatchObject({original:'周一',replacement:'周五'});
  expect(scheduleState([...q,'又加开周三或周四'])).toBeUndefined();
});
it('resolves a single requested recognition destination without swallowing a compound instruction',()=>{
  expect(recognitionLink('我想练 OLL 识别，能给我发训练页吗？','zh')?.actions[0].href).toBe('/recognize/oll');
  expect(recognitionLink('PLL识别练习，发链接并解释练法','zh')).toBeUndefined();
});

import {precisionLimit} from '../src/utils/site_assistant_inference.js';
it('does not apply an observational precision bound to a redesigned intervention',()=>{
  const source='记录中越早出门的人越少迟到，据此能断言提早出门降低了迟到率吗？';
  expect(precisionLimit([source,'扩大样本能排除混杂吗？'])).toContain('随机误差');
  expect(precisionLimit([source,'改为随机干预并增加样本能排除混杂吗？'])).toBeUndefined();
  expect(inferenceChecks([source],'不能下结论，但增加样本一定提高统计显著性。')).not.toEqual([]);
  expect(inferenceChecks([source],'不能保证提高统计显著性。')).toEqual([]);
});
it('keeps absolute uptake separate from relative and rate calculations',()=>{
  const q='怎么设计实验比较两种纸的吸水量？';
  const answer=experimentOutline(q)!;
  expect(answer).toContain('湿重减干重');
  expect(checkTurn(decideTurn(deriveContract(q,[]),q),q,answer,[])).toEqual([]);
  for(const target of ['吸水量占干重的百分比','单位时间吸水量','吸水速度'])
    expect(experimentOutline(q.replace('吸水量',target))).toBeUndefined();
});
it('checks study scope, independent interventions and unsupported minimum sizes',()=>{
  const q='调查博物馆访客就能代表全市居民吗？';
  expect(inferenceChecks([q],'当晚没有来的人没被覆盖。')).not.toEqual([]);
  expect(inferenceChecks([q],'存在严重的覆盖不足和选择偏差。')).not.toEqual([]);
  const turns=['记录中越早出门的人越少迟到，据此能断言提早出门降低了迟到率吗？','怎么设计对照试验？'];
  expect(inferenceChecks(turns,'随机分组比较。')).not.toEqual([]);
  expect(inferenceChecks(turns,'招募志愿者，同一起点随机分组，同一任务，多人独立重复，比较两组迟到率。')).toEqual([]);
  expect(precisionLimit([turns[0],'现在已经随机分组。','增加样本能排除混杂吗？'])).toBeUndefined();
  expect(unsupportedInference(['如何设计实验比较两种材料？'],'每组≥8片。')).not.toEqual([]);
  expect(heatDirection(['三样东西都比手温更高。','只说热流方向。'])).toBeUndefined();
});
it('keeps experimental constraints on vessel selection and controls',()=>{
  const q='用热水比较哪款水杯保温更好，怎么设计实验？';
  const draft=experimentOutline(q)!;
  expect(draft).toContain('平均温降');
  expect(checkTurn(decideTurn(deriveContract(q,[]),q),q,draft,[])).toEqual([]);
  expect(experimentOutline('无盖情况下'+q)).toBeUndefined();
});

import {surveyScope} from '../src/utils/site_assistant_inference.js';
it('separates venue coverage, response rate and unobserved opinions',()=>{
  const start='在食堂出口发问卷，能代表全校学生的意见吗？';
  expect(surveyScope([start])).toContain('没有经过这里的人');
  expect(surveyScope([start,'如果每位离场者都回答呢？'])).toContain('仍不能保证');
  expect(surveyScope([start,'改问全校学生，每个出口都答了呢？'])).toBeUndefined();
  expect(surveyScope([start,'换成完整名单抽取。','没回答的人都赞成吗？'])).toContain('态度未知');
  expect(surveyScope([start,'能用英文回答吗？'])).toBeUndefined();
  expect(unsupportedInference(['怎么设计对照实验？'],'每组至少取 3 片。')).not.toEqual([]);
});
it('separates controlled exposure and the measured outcome',()=>{
  const q='怎样设计实验比较两种面料的耐磨性？';
  expect(unsupportedInference([q],'固定摩擦次数，记录磨破所需次数。')).not.toEqual([]);
  expect(experimentOutline(q)).toContain('平均质量损失');
  expect(experimentOutline(q+'要求比较磨破所需的次数。')).toBeUndefined();
});
it('does not resurrect an obsolete rule on an anaphoric follow-up',()=>{
  const turns=['只有验票才可离场，甲走了。','这回换成只要验票就可离场，乙呢？','按新条件，离场就说明验票了吗？'];
  expect(activePremises(turns)).toEqual(['只要验票就可离场']);
  expect(scheduleState(['写通知，周四课堂改期，日子另定。','改在周六。','改在周日而非周六。'])).toMatchObject({original:'周四',replacement:'周日'});
});
it('keeps delta cuts and display units independent of media type',()=>{
  const turns=['音乐会录音12分40秒，去掉起首的25秒和末尾15秒，剩多久？','片尾还要再剪掉12秒。','余下等分为三段，每段多少秒？'];
  expect(projectMeasures(turns)?.value).toBe('236秒');
  expect(projectMeasures([...turns,'只把每段时长写成分秒。'])?.value).toBe('3分56秒');
});

import {qualifyConverse} from '../src/utils/site_assistant_turn_state.js';
it('does not convert lack of entailment into a disproof',()=>{
  const turns=['只有凭票才能入场，甲已入场。','乙有票就一定能进吗？'];
  const draft='凭票是入场的必要条件，而非充分条件。';
  expect(qualifyConverse(turns,draft)).toContain('但未必是充分条件');
  expect(qualifyConverse(turns,'这是必要条件而非充分条件。')).toContain('未必是');
  expect(qualifyConverse([...turns,'举个反例。'],draft)).toBe(draft);
  expect(qualifyConverse(['原样照抄：'+draft],draft)).toBe(draft);
});

it('rebuilds the same implicit subject boundary on the next turn and on restore',()=>{
  const observation='观察发现乘车越久越疲惫，能说明乘车导致疲惫吗？';
  const independent='空气中的水蒸气遇冷是怎么形成小水滴的？';
  const history=[{role:'user' as const,content:observation},{role:'assistant' as const,content:'不能证明因果。'}];
  const current=decideTurn(deriveContract(independent,history),independent);
  expect(current.requests).toEqual([independent]);
  history.push({role:'user',content:independent},{role:'assistant',content:'遇冷凝结。'});
  for(const q of ['那温度升高呢？','恢复第一版']){
    const task=deriveContract(q,history);
    expect(task.versions?.original.request).toBe(independent);
    expect(decideTurn(task,q).requests).toEqual([independent,q]);
  }
});
it('separates observations from questions about causation and treats conditions as updates',()=>{
  const q='只客观复述。';
  const contract=deriveContract(q,[
    {role:'user',content:'观察发现步行多的人睡得好，能说明步行改善睡眠吗？'},
    {role:'assistant',content:'不能证明。'},
    {role:'user',content:'举一个例子可以吗？'},
    {role:'assistant',content:'假设有共同原因。'},
    {role:'user',content:'如果增加样本，能确定吗？'},
    {role:'assistant',content:'不能。'},
  ]);
  const frame=decideTurn(contract,q).inquiry;
  expect(frame?.evidence).toBe('观察发现步行多的人睡得好，');
  expect(frame?.updates).toEqual(['如果增加样本，']);
});

it('replaces rules without losing separately stated evidence or importing a hypothesis',()=>{
  const q='改成只要借过书就发勋章，小乐呢？';
  const history=[
    {role:'user' as const,content:'只有借过书才发勋章，领了勋章就借过书吗？'},
    {role:'assistant' as const,content:'是。'},
    {role:'user' as const,content:'小乐借过书，是否一定有勋章？'},
    {role:'assistant' as const,content:'不一定。'},
  ];
  const d=decideTurn(deriveContract(q,history),q);
  expect(d.observations).toEqual(['小乐借过书']);
  expect(d.premises).toEqual(['只要借过书就发勋章']);
  expect(qualifyConverse(['只要录入就保存。已保存说明录入了吗？'],'这是充分条件而非必要条件。')).toContain('未必');
});

import {partitionState,shareState} from '../src/utils/site_assistant_balances.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
it('keeps replacements distinct from transfers and never infers a negative balance',()=>{
  const sequence=['写进度简报，已审核42件，另有9件待审核。','42改为38。','又完成4件，更新消息。'];
  expect(partitionState(sequence)?.state.ledger).toEqual([{done:42,left:9},{done:38,left:9},{done:42,left:5}]);
  expect(partitionState([...sequence,'还有多少件？只给数字。'])?.value).toBe('5');
  expect(partitionState([...sequence,'又完成9件，更新消息。'])).toBeUndefined();
  expect(partitionState([...sequence,'又完成2份，更新消息。'])).toBeUndefined();
  expect(partitionState(['写进度，已发出3份，另有3份待发出。','3改为4'])).toBeUndefined();
});
it('uses the latest denominator and preserves the previous fraction',()=>{
  const seq=['餐厅有80个座位,已坐32人,上座率多少?','又来了8人。','容量改为100,上座率呢?'];
  expect(shareState(seq)?.value).toBe('40%');
  expect(shareState([...seq,'比之前降低几个百分点?'])?.value).toBe('10 个百分点');
  expect(shareState([...seq,'容量改为3。'])).toBeUndefined();
});
it('changes a solve by index, preserving other penalties across restores',()=>{
  const round=resolveAo5('三阶连续五把是7、8、9、10、11秒，按去掉最好和最差的平均是多少？',[],'zh');
  expect(round?.scope.inputs).toEqual(['7','8','9','10','11']);
  const first=resolveAo5('最后一把变成DNF，平均呢？',[],'zh',round?.scope);
  expect(first?.scope.inputs).toEqual(['7','8','9','10','DNF']);
  const next=resolveAo5('第二把也变成DNF，这次平均怎么算？',[],'zh',first?.scope);
  expect(next?.scope.inputs).toEqual(['7','DNF','9','10','DNF']);
  expect(next?.answer).toContain('Ao5 = DNF');
  expect(resolveAo5('把最后一把恢复为11秒，第二把仍DNF，平均呢？',[],'zh',next?.scope)?.scope.inputs)
    .toEqual(['7','DNF','9','10','11']);
});

it('separates repeated observations from independent units and checks comparator consistency',()=>{
  const prompt='怎样设计公平实验，测试不同条件下的材料变化？';
  const requests=[prompt,'同一个物体每隔一小时看一次，算多少独立样本？'];
  expect(inferenceChecks(requests,'一个，绝不可能提高统计效力。')).not.toEqual([]);
  expect(inferenceChecks(requests,'只是一个独立样本。')).toEqual([]);
  expect(inferenceChecks([prompt],'甲比乙少排出更多水。')).not.toEqual([]);
});

import {measureConversions,renderExecution} from '../src/utils/site_assistant_execution_plan.js';
it('permits only metric conversions grounded in both units',()=>{
  const q='再走多少米能达到一千米？';
  const history=[{role:'user' as const,content:'走了180米和240米，共多少米？'},{role:'assistant' as const,content:'420米。'}];
  const d=decideTurn(deriveContract(q,history),q);
  expect(measureConversions(d.requests)).toEqual([{from:'千米',to:'米',factor:1000}]);
  expect(renderExecution(d,'{{1000-180-240}}米')).toBe('580米');
  expect(renderExecution(d,'{{10000-180-240}}米')).toBeUndefined();
  expect(measureConversions(['5公斤和4公斤'])).toEqual([]);
});
it('binds a locally declared implication but preserves authoritative evidence requests',()=>{
  const history=[{role:'user' as const,content:'规则改为只要持证就可以通行。'},{role:'assistant' as const,content:'好的。'}];
  expect(deriveContract('按照后面的规则，不能通行的人持证吗？',history).meaning.bounded).toBe(true);
  expect(deriveContract('按照后面的规则，WCA规定什么？',history).meaning.bounded).toBe(false);
});
it('keeps the current condition and audience after changing perspective',()=>{
  expect(heatDirection(['两个杯子比手凉。','现在两只杯子都比皮肤温度高呢？','只说净热量流向。'])).toContain('流向皮肤');
  expect(writingState(['夸他一句。','改成提醒。','写成我明早准备做的事。'])?.act).toBe('plan');
});

import {conditionalObservation as inferAction} from '../src/utils/site_assistant_turn_state.js';
it('distinguishes missing permission from an action that did not occur',()=>{
  const first='只要办了卡就可以借阅图书。';
  expect(inferAction([first,'按这条规则，不能借阅的人办过卡吗？'])).toMatch(/^没有/);
  expect(inferAction([first,'按这条规则，没有借阅的人办过卡吗？'])).toBeUndefined();
  expect(inferAction([first,'按这条规则，不能借阅的人交过费吗？'])).toBeUndefined();
});
it('keeps additive observations separate from a cross-unit target',()=>{
  const old=['昨天跑了260米，今天跑了335米，一共多少米？','今天比原先少了15米，更新合计。','还差多少米才到一千米？'];
  const q='再跑134米后还有多远？';
  const d=decideTurn(deriveContract(q,[]),q);
  expect(replayMeasures({...d,selfContained:true,quantitative:true,requests:[...old,q]})?.value).toBe('286米');
});

it('replays an edited round only if every explicitly retained attempt still matches',()=>{
  const initial=resolveAo5('连续五次是12、11、13、14、15秒，按 Ao5 给出平均值。',[],'zh');
  const changed=resolveAo5('第三把变成DNF，重算这五把。',[],'zh',initial?.scope);
  const penalized=resolveAo5('接着第二把也判为DNF，平均还有效吗？',[],'zh',changed?.scope);
  expect(penalized?.scope.inputs).toEqual(['12','DNF','DNF','14','15']);
  expect(resolveAo5('把第二把恢复成11秒，保留第三把DNF呢？',[],'zh',penalized?.scope)?.scope.inputs)
    .toEqual(['12','11','DNF','14','15']);
  expect(resolveAo5('把第二把恢复成11秒，保留第四把DNF呢？',[],'zh',penalized?.scope)).toBeUndefined();
});
it('restores observations without inheriting the causal question',()=>{
  const root='数据显示经常出游的学生拍照更多，能证明出游让学生多拍照吗？';
  const t=inquiryFrame([root,'那举个共同原因。','只要最初的观察结果。']);
  expect(t).toMatchObject({kind:'association',goal:'restatement',evidence:'数据显示经常出游的学生拍照更多，'});
});

it('preserves scope and uses the active implication regardless of its introductory wording',()=>{
  const prefix='只有拿到票才可以入场。';
  for(const clause of ['新前提改为','现在把条件换成','更新规则为']){
    expect(activePremises([prefix,clause+'只要拿到票就可以入场。'])).toEqual(['只要拿到票就可以入场']);
  }
});
it('checks the identity key and the measurement baseline separately',()=>{
  const survey=['只调查晚到的学生，能代表全校吗？','合并所有同姓名的人再抽吗？'];
  expect(inferenceChecks(survey,'可以且应当去重。')).not.toEqual([]);
  expect(inferenceChecks(survey,'不应凭姓名合并，按学号核实身份。')).toEqual([]);
  const test=['设计实验比较材料吸水量。','湿重相同可以证明吸水量相同吗？'];
  expect(inferenceChecks(test,'能。干重和湿重均相同。')).not.toEqual([]);
  expect(inferenceChecks(test,'不能。要分别减去各自的干重。')).toEqual([]);
});

import {orderedEnglishNames} from '../src/utils/site_assistant_capabilities.js';
it('projects ordered stage names from the shared vocabulary only for an exhaustive list',()=>{
  expect(orderedEnglishNames(['oll','pll'],'只把两个英文全称按顺序给我。'))
    .toEqual(['Orientation of the Last Layer','Permutation of the Last Layer']);
  expect(orderedEnglishNames(['oll','pll'],'只给一个英文全称并解释。')).toBeUndefined();
});
it('separates round extraction from edit and request clauses',()=>{
  const first=resolveAo5('训练的五次依序为7.4、9、8、13、12秒，按Ao5怎么算，结果多少？',[],'zh');
  const second=resolveAo5('将第三把记作DNF，其余没变，均值是多少？',[],'zh',first?.scope);
  expect(second?.scope.inputs).toEqual(['7.4','9','DNF','13','12']);
  expect(second?.answer).toContain('11.33');
  const third=resolveAo5('接着把第二把也判DNF，这组还有效吗？',[],'zh',second?.scope);
  expect(third?.answer).toContain('Ao5 = DNF');
  expect(resolveAo5('第二把恢复成9秒，第三把仍是DNF，现在的Ao5呢？',[],'zh',third?.scope)?.scope.inputs)
    .toEqual(second?.scope.inputs);
  expect(resolveAo5('五把是1、2、3、4、5、6秒，求Ao5',[],'zh')).toBeUndefined();
});
it('preserves the distinction between study variables and real results',()=>{
  const seed='班里参加读书会的同学考试分数更高，足以证明读书会提高语文成绩吗？';
  const q='举一个能同时影响参加读书会和语文成绩的因素。';
  const history=[{role:'user' as const,content:seed},{role:'assistant' as const,content:'不能确定。'}];
  expect(decideTurn(deriveContract(q,history),q).inquiry?.kind).toBe('association');
  expect(deriveContract('查询今年官方比赛成绩。',history).meaning.bounded).toBe(false);
  expect(inferenceChecks(['冷饮瓶外为什么有水滴？','换个说法。'],'空气里有看不见的小水珠。')).not.toEqual([]);
});
it('replaces a premise introduced by a separate clause without reversing its implication',()=>{
  expect(activePremises(['只有登记才可以参加。','更正规定，只要报名即可参加。','满足吗？']))
    .toEqual(['只要报名就可以参加']);
});
it('binds a subset and population by role and compares against one prior observation',()=>{
  const edits=['发放200份调查表，其中35份有效，有效率多少?','更正为50份有效，总数不变。','有效数量没变，总份数改为250份。'];
  expect(shareState(edits)?.value).toEqual('20%');
  expect(shareState([...edits,'和改成50份那轮相比，少了几个百分点？'])?.value).toEqual('减少5 个百分点');
  expect(shareState([...edits,'和改成200份那轮相比，少了几个百分点？'])).toBeUndefined();
});
it('shares the semantic target between generation and postflight on a style-only turn',()=>{
  const turns=['为什么冷饮瓶上有小水珠？','瓶温不变，只降低房间湿度呢？','说得通俗些。','再概括为一句话。'];
  const frame=inquiryFrame(turns);
  expect(frame?.target).toBe(turns[1]);
  expect(inferenceChecks(turns,'水蒸气在冰冷的瓶身上凝结。',frame)).not.toEqual([]);
  expect(inferenceChecks(turns,'瓶子还是那么凉，空气里的水汽少了，就更难形成小水珠。',frame)).toEqual([]);
});
it('checks the new time instead of requiring the superseded time on a translation',()=>{
  const turns=['写一句提醒，散会后要关灯。','写成我明天会做的事，翻译成英文。','明天调整到今晚，保持英文。'];
  expect(checkMaterial(turns,turns[0],'I will turn off the lights after the meeting tonight.')).toEqual([]);
  expect(checkMaterial(turns,turns[0],'I will turn off the lights after the meeting tomorrow.')).not.toEqual([]);
});
it('links a negative permission to the actor only under the active rule',()=>{
  const chain=['只有申请过才能领取材料。','更新规定，只要提交申请即可领取材料。'];
  expect(inferAction([...chain,'根据新规，如果小杨不能领取材料，她提交申请了吗？'])).toMatch(/^没有/);
  expect(inferAction([...chain,'根据新规，如果小杨不能领取材料，小何提交申请了吗？'])).toBeUndefined();
});
it('distinguishes measuring a baseline from controlling it',()=>{
  const q=['设计对照实验比较两种杯套的降温速度。'];
  const method='各组取多个独立样品重复实验，相同时长后比较平均温降，越小则降温越慢。';
  expect(inferenceChecks(q,'各组记录初温。'+method).some(s=>s.includes('起始温度'))).toBe(true);
  expect(inferenceChecks(q,'各组起始温度相同。'+method)).toEqual([]);
});

it('coalesces identical generation calls only within one execution and separates verification',async()=>{
  const {scopedComposer}=await import('../src/utils/site_assistant_capabilities.js');
  const state={repaired:false};
  let calls=0;
  const writer=async()=>String(++calls);
  const run=scopedComposer(writer,state);
  expect(await Promise.all([run('a',{x:1}),run('a',{x:1})])).toEqual(['1','1']);
  expect(await run('a',{x:1},true)).toBe('2');
  expect(await run('a',{x:2})).toBe('3');
  expect(state.repaired).toBe(false);
  await run('edit',{issues:['format']},true);
  expect(state.repaired).toBe(true);
  expect(await scopedComposer(writer,{repaired:false})('a',{x:1})).toBe('5');
});
it('retains the last semantic goal through successive changes in presentation',async()=>{
  const {inquiryFrame}=await import('../src/utils/site_assistant_inference.js');
  const q='如果把灯移近遮挡物，影子怎么变化？';
  expect(inquiryFrame(['为什么灯照物体会产生影子？',q,'用一句话解释','说得通俗些'])?.target).toBe(q);
});

it('invalidates the previous rule on replacement while retaining a universal predicate',()=>{
  const rule='只有通过面试才能入职。';
  const next='替换规则：通过初审的申请人均能入职。';
  expect(activePremises([rule,next,'谁能入职？'])).toEqual(['通过初审的申请人均能入职']);
  expect(activePremises([rule,'新条件不变。'])).toEqual(['只有通过面试才能入职']);
  expect(activePremises([rule,'改用以下条件，具体要求待定。'])).toBeUndefined();
});

it('reserves the local draft only when a writer runs and keeps independent checks available',async()=>{
  const {draftWriter}=await import('../src/utils/site_assistant_capabilities.js');
  const state={repaired:false};
  let calls=0;
  const compose=async()=>String(++calls);
  const one=draftWriter('one',compose,state),two=draftWriter('two',compose,state);
  expect(await two('draft',{})).toBe('1');
  expect(await one('alternate draft',{})).toBeUndefined();
  expect(await one('independent check',{},true)).toBe('2');
  expect(await draftWriter('one',compose,{repaired:false})('new turn',{})).toBe('3');
});

it('checks the identification unit in the actual recommendation, not in unrelated clauses',async()=>{
  const {inferenceChecks}=await import('../src/utils/site_assistant_inference.js');
  const qs=['抽样调查读者借阅记录，能代表所有人吗？','按姓名去重可以吗？'];
  expect(inferenceChecks(qs,'不能仅按姓名，重名会误合并。请按流水号去重。').join()).toContain('个人');
  expect(inferenceChecks(qs,'不能仅按姓名，重名会误合并。不能使用流水号，应核实读者身份标识。')).toEqual([]);
});
it('guards physical quantities with spaces and preserves requested quantities',async()=>{
  const {inferenceChecks,qualitativeExplanation}=await import('../src/utils/site_assistant_inference.js');
  const qs=['为什么信号返回有延迟？'];
  const s='因为信号传播需要时间，且需要到达接收器并返回，所以测到延迟。';
  const extra='比如需要 125 毫秒。';
  expect(inferenceChecks(qs,s+extra)).not.toEqual([]);
  expect(qualitativeExplanation(qs,s+extra)).toBe(s);
  expect(qualitativeExplanation(['为什么信号有延迟？请举例。'],s+extra)).toBe(s+extra);
});
it('does not smuggle additional variables into a single-factor reply',async()=>{
  const {inferenceChecks}=await import('../src/utils/site_assistant_inference.js');
  const turns=['怎样设计对照实验比较两种材料？','仅列一个控制变量。'];
  expect(inferenceChecks(turns,'质量（或面积、厚度）应相同。').length).toBeGreaterThan(0);
  expect(inferenceChecks(turns,'保持质量相同。')).toEqual([]);
});

it('separates a removed factor from its entire class, and a control from a treatment',async()=>{
  const {inferenceChecks,controlProjection}=await import('../src/utils/site_assistant_inference.js');
  const context=['为什么声音传得很远？','去掉空气后，还能判断吗？'];
  expect(inferenceChecks(context,'没有任何介质。').join()).toContain('撤去');
  expect(inferenceChecks(context,'没有空气不代表没有任何介质。')).toEqual([]);
  const q='只给一个控制条件。';
  const plan='怎么设计公平试验比较不同表面的升温速度？';
  expect(controlProjection([plan,q])).toContain('初始温度');
  expect(controlProjection(['如何设计实验测试不同初温的影响？',q])).toBeUndefined();
  expect(inferenceChecks([plan,q],'材质和面积都相同。').length).toBeGreaterThan(0);
  expect(inferenceChecks([plan,'怎样设计公平试验比较升温速度？'],'初温相同，每组独立重复再比较平均温升。').join()).toContain('加热');
});
it('allows a supplied reference point in units without admitting unrelated measurements',async()=>{
  const {inferenceChecks}=await import('../src/utils/site_assistant_inference.js');
  const q=['为什么水的温度低于冰点还没冻住？'];
  expect(inferenceChecks(q,'低于 0℃ 也可能处于过冷状态。')).toEqual([]);
  expect(inferenceChecks(q,'低于 0℃ 后必须再等 25 秒。').length).toBeGreaterThan(0);
});
