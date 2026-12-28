import {it,expect} from 'vitest';
import {intervalProjection,lessonState,lessonIssue,lessonTranscript} from '../src/utils/site_assistant_lesson_state.js';
import {executeSelected} from '../src/utils/site_assistant_turn_execution.js';
import {cubeFacts} from '../src/utils/site_assistant_cube_facts.js';

const activity='三阶配对前总有停顿，给我一个能重复的练习';
const pair=[{role:'user' as const,content:activity},{role:'assistant' as const,content:'固定起点。\n\nReferenced destinations:\n练习 (/zh/train)'}];
it('retains editable prose without exporting internal navigation metadata',()=>{
  const branch=lessonTranscript(pair);
  expect(branch[1].content).toBe('固定起点。');
  expect(pair[1].content).toMatch(/destinations/);
  expect(lessonState('我想再降低难度',branch)?.context.previous).toBe('固定起点。');
  expect(lessonIssue(['修订'],pair[1].content)).toBeTruthy();
});
it('binds observable endpoints to the same activity across operations',()=>{
  const drill=intervalProjection(lessonState(activity,[])!);
  const measure=intervalProjection(lessonState('给一个停顿指标',pair)!);
  expect(drill?.context.bounds).toEqual({start:'前一步最后一转结束',end:'配对第一转开始',unit:'s',statistic:'median'});
  expect(measure?.context.bounds).toEqual(drill?.context.bounds);
  expect(lessonState('换个话题，能否记录它',pair)).toBeUndefined();
  expect(lessonState('能不能查询我的训练记录',pair)).toBeUndefined();
  expect(lessonState('给个指标',pair.slice(0,1))).toBeUndefined();
  const changed=lessonState('不要录像，给个可用的指标',pair);
  expect(changed && intervalProjection(changed)).toBeUndefined();
});
it('requires an independent reasoning verdict before delivering a deep projection',async()=>{
  const proof=intervalProjection(lessonState(activity,[])!)!;
  const output=await executeSelected({...proof,rows:[activity],label:'interval',kind:'proof'},{
    read:async()=>undefined,deep:true,inspect:()=>[],presentation:{},verify:async()=>false});
  expect(output).toBeUndefined();
});
it('rejects unsupported equivalences and targets, and accepts qualified estimates',()=>{
  const rows=['练习魔方时我想区分找块和停顿','给一个可记录的指标'];
  expect(lessonIssue(rows,'静止时间就是找块时间')).toBeTruthy();
  expect(lessonIssue(rows,'完成八次以上才通过。')).toBeTruthy();
  expect(lessonIssue(rows,'停顿时间可以用来粗略估计找块耗时。')).toBeUndefined();
});
it('derives examples from a domain invariant without authorizing external facts',()=>{
  expect(cubeFacts('请举例说明三阶的十字错开是什么样',[])?.facts.join('')).toContain('四分之一圈');
  expect(cubeFacts('找个比赛里的三阶十字错开例子，给链接',[])).toBeUndefined();
});

import {compositionBrief,adjacentRevision} from '../src/utils/site_assistant_turn_execution.js';
import {surfaceInventory,geometryEvidence} from '../src/utils/site_assistant_cube_evidence.js';
import {countProduct} from '../src/utils/site_assistant_measures.js';
const exchange=(q:string,a:string)=>[{role:'user' as const,content:q},{role:'assistant' as const,content:a}];
it('keeps source text distinct from revision instructions without reviving broken exchanges',()=>{
  const h=exchange('改成更委婉的口吻','我们改天再约，好吗？');
  expect(adjacentRevision('用自然的英文复述原意',h)?.context).toMatchObject({source:h[1].content});
  expect(adjacentRevision('用自然的英文复述原意',[...h,{role:'user',content:'另一个问题'}])).toBeUndefined();
  expect(adjacentRevision('用英语介绍新课',h)).toBeUndefined();
});
it('tracks uncertainty by field across omissions, time changes and reinstatement',()=>{
  const rows=exchange('周二校队练习，报名方式未定，写一条公告','周二校队练习，报名方式未定。');
  const plan=compositionBrief('暂时不要提报名，改到周五',rows);
  expect(plan?.kind).toBe('read');
  if(plan?.kind!=='read')throw Error('expected editorial plan');
  expect(plan.accept?.('周五校队练习。')).toBe(true);
  expect(plan.accept?.('周五校队练习，时间未定。')).toBe(false);
  expect(plan.accept?.('周五校队练习，报名方式未定。')).toBe(false);
});
it('binds an experiment to its controls, rather than inferring a trial outcome',()=>{
 const h=exchange('怎么比较魔方润滑前后手感','两组热身要一致。');
 const state=lessonState('只有一只魔方能排除顺序效应吗',h);
 expect(state?.rows).toHaveLength(2);
 expect(state?.context.facts.join('')).toContain('顺序');
 expect(lessonState('网络稳定吗',h)).toBeUndefined();
 expect(lessonIssue(['单手训练动作怎么练','成功标准是什么'],'连续完成12次单手还原。')).toBeTruthy();
});
it('binds a replacement dimension, without merging comparisons or assuming unseen colours',()=>{
 const h=['三阶贴纸一共几张','换成六阶呢'];
 expect(surfaceInventory(h)?.facelets).toBe(216);
 expect(surfaceInventory([...h,'比原来多多少'])).toBeUndefined();
 expect(geometryEvidence('镜头里能看见的颜色数量能证明合法吗',h)?.tables[0].perFace).toBe(36);
});
it('accepts presentation changes without loosening units or numeric conditions',()=>{
 expect(countProduct('目前是每组练11把，做7组，合计多少把？')?.value).toBe('77');
 expect(countProduct('目前是每组练11把，做7组，中途少一把，合计多少把？')).toBeUndefined();
});

it('keeps the order of compared actions separate from the order of follow-up references',()=>{
 const h=[...exchange('魔方的R层与整转 x 有何区别','只转右面和转动整体。'),...exchange('整转会影响各块的相对位置吗','不会。')];
 expect(cubeFacts('从复原开始只做前者呢',h)?.facts.join('')).toContain('动作是R层');
 expect(cubeFacts('从复原开始只做后者呢',h)?.facts.join('')).toContain('动作是整转 x');
 expect(cubeFacts('前者比赛成绩如何',h)).toBeUndefined();
});

import {surfaceProof} from '../src/utils/site_assistant_cube_evidence.js';
it('compares projections in the same units after changing order or part',()=>{
 const prior=['标准三阶角块共有多少贴纸'];
 for(const [q,answer] of [['角块和棱块一样吗','相同。'],['中心块和棱块一样吗','不同。'],['改成六阶，色格总数如何变化','增加162 格']]){
   const frame=geometryEvidence(q,prior);
   expect(frame && surfaceProof(frame)?.answer).toContain(answer);
 }
 expect(geometryEvidence('两个箱子的价格一样吗',prior)).toBeUndefined();
});

import {turnLedger} from '../src/utils/site_assistant_cube_facts.js';
it('replays only same-face signed updates including replacement, continuation and summary',()=>{
 for(const face of 'URFDLB'){
  const turns=['先做'+face+'再做'+face+'2，结果呢','后一步改成'+face+"'",'再做'+face+'2','继续同向转两个90度'];
  expect(turnLedger([...turns,'列出合计角度'])).toEqual({face,signed:[1,-1,2,2],angles:[90,-90,180,180],sumDegrees:360,offset:0});
  expect(turnLedger([...turns,'再做'+(face==='R'?'L':'R')])).toBeUndefined();
  expect(turnLedger([...turns,'再重复两次'])).toBeUndefined();
 }
});

import {sampleRevision} from '../src/utils/site_assistant_measures.js';
it('distinguishes replacing known outcomes from sampling more trials',()=>{
 const seed='本组试验共八次全部失败';
 expect(sampleRevision(seed,'改成两次成功，现在失败率是多少')?.state.hits).toBe(6);
 expect(sampleRevision(seed,'后来又两次成功，现在失败率是多少')).toBeUndefined();
 expect(sampleRevision(seed,'改成九次成功，失败率呢')).toBeUndefined();
 expect(sampleRevision('八次有一次失败','改成两次成功，成功率呢')).toBeUndefined();
});

import {motionProjection} from '../src/utils/site_assistant_cube_facts.js';
import {applyDraftFields} from '../src/utils/site_assistant_response_frame.js';
it('projects independent fields atomically and rejects unconsumed constraints',()=>{
 for(const [field,name] of [['报名方式','报名'],['地点','地点'],['费用','费用']]){
  const text='星期四上午练单手，'+field+'待定。';
  for(const q of ['改成周三中午，别提'+name,'不提'+name+'，换到周三中午'])
   expect(applyDraftFields(text,q)).toBe('周三中午练单手。');
  expect(applyDraftFields(text,'改成周三中午，别提'+name+'，取消训练')).toBeUndefined();
 }
});
it('does not discard intermediate turns when selecting the signed calculation',()=>{
 const h=[...exchange("先转L再转L'会怎样",'回到原位。'),...exchange('将后一步换成L2','还没复原。')];
 expect(motionProjection('然后再转一次L呢',h)?.context.state.offset).toBe(0);
 expect(motionProjection('把合计角度按L为正列出来',h)?.context.state.sumDegrees).toBe(270);
 expect(motionProjection('按逆时针为正列出总角度',h)).toBeUndefined();
 expect(motionProjection('再转一次B呢',h)).toBeUndefined();
 expect(motionProjection('再转两次L呢',h)).toBeUndefined();
});

it('keeps component units through elision but stops at a different subject',()=>{
 const root=['四阶的角块有多少贴纸','棱块同样多吗'];
 const q='换成三阶，六面色格总数怎么变化';
 const result=geometryEvidence(q,[...root,'还剩中心一共有几枚，合计多少']);
 expect(result && surfaceProof(result)?.answer).toContain('减少42 格');
 expect(geometryEvidence(q,[...root,'商场中心有多远'])?.tables).toHaveLength(1);
});

import {unresolvedFields} from '../src/utils/site_assistant_revision_state.js';
it('separates hiding from resolving pending attributes, including reversible changes',()=>{
  for(const field of ['报名办法','报名渠道','报名方式','报名方法']){
    const rows=['社团周六活动，'+field+'待定，教室待定，写条通知','暂时不提报名，换到周三早上'];
    expect([...unresolvedFields(rows)]).toEqual(['教室']);
    expect([...unresolvedFields([...rows,'恢复报名'])]).toEqual([field,'教室']);
    const h=[...exchange(rows[0],'周六社团活动，教室和报名方式待定。'),...exchange(rows[1],'周三早上社团活动，教室待定。')];
    const plan=compositionBrief('恢复报名',h);
    expect(plan?.kind).toBe('read');
    if(plan?.kind==='read')expect(plan.accept?.('周三早上社团活动，教室和报名方式待定。')).toBe(true);
  }
});
it('preserves the active deliverable through role, name and language changes',()=>{
  const h=[...exchange('替我给大家写一句欢迎新生的开场白','欢迎新同学！'),...exchange('把新同学换成嘉宾','欢迎各位嘉宾！')];
  const plan=compositionBrief('换成英文',h);
  expect(plan?.kind).toBe('read');
  if(plan?.kind==='read'){
    expect(plan.accept?.('Welcome to all our guests!')).toBe(true);
    expect(plan.accept?.('Hello! Welcome to all our guests!')).toBe(false);
  }
});
it('uses an exercise as a reference but skips an intervening inference',()=>{
  const h=[...exchange('单手怎么降低练习难度','练习单手握持。'),...exchange('一次成功就代表稳定吗','不能推出。')];
  expect(lessonState('给一个能打勾的验收标准',h)?.context.exercise).toBe('练习单手握持。');
});
import {readyNotice} from '../src/utils/site_assistant_response_frame.js';
import {sourceRevision} from '../src/utils/site_assistant_turn_execution.js';
it('projects only complete dated notices, leaving extra instructions to the writer',()=>{
 expect(readyNotice('周二下午训练暂停，地点待定，写条公告')).toBe('周二下午训练暂停，地点待定。');
 expect(readyNotice('周二下午训练暂停，加个原因，写条公告')).toBeUndefined();
 expect(readyNotice('周二下午训练暂停，写条英文公告')).toBeUndefined();
});
it('distinguishes a new claim from editing supplied material',()=>{
 const h=exchange('准备把春季测验写入简报，可以说是最高分吗','未提供其他人的分数。');
 const q='帮我写一句介绍，数学89分';
 expect(sourceRevision(q,h)?.rows).toEqual([h[0].content,q]);
 expect(sourceRevision('帮我写一句介绍，查一下最高分是否89分',h)).toBeUndefined();
 expect(sourceRevision(q,[])).toBeUndefined();
});
it('never substitutes a silent recording for a separate observation channel',()=>{
 const state=lessonState('在魔方练习时怎么分开记录转动和找块的时间',[])!;
 expect(intervalProjection(state)?.context.bounds).toMatchObject({overlap:true});
 const silent=lessonState('在魔方练习时怎么从静音视频分开记录转动和找块时间',[]);
 expect(silent && intervalProjection(silent)).toBeUndefined();
});
import {activeCopy} from '../src/utils/site_assistant_response_frame.js';
import {isDraftTranslation} from '../src/utils/site_assistant_turn_execution.js';
it('materializes unambiguous edits before further style or language instructions',()=>{
 const a='给小松和小于写一句介绍词';
 expect(activeCopy([a,'将小于换成小文，改成主持人口吻','把小文改为小张','换成英文'],'小松和小文'))
   .toEqual({brief:'给小松和小张写一句介绍词',changes:['改成主持人口吻','换成英文'],labels:['小张'],previous:'小松和小张'});
 expect(activeCopy([a,'把小于换成小松'])).toBeUndefined();
 expect(activeCopy([a,'把小于换成小赵','撤销修改'])).toBeUndefined();
 const h=exchange('明天社团见，写条消息','明天社团见。');
 const plan=compositionBrief('给我英文版，只发通知内容',h);
 expect(isDraftTranslation(plan,plan?.context)).toBe(true);
 expect(isDraftTranslation(plan,{})).toBe(false);
 const edit=compositionBrief('改成周五，再换成英文',h);
 expect(isDraftTranslation(edit,edit?.context)).toBe(false);
});

it('derives each effect and undo operation from the same counted face ledger',()=>{
 for(const face of 'URFDLB'){
  for(let n=1;n<=9;n++){
   const q='从还原态连续转'+n+'次'+face+"'，是否复原";
   expect(motionProjection(q,[])?.context.state.offset).toEqual((4-n%4)%4);
   const history=exchange(q,'解释文字不参与计算。');
   const undo=motionProjection('复原还差哪个动作',history);
   expect(undo?.answer).toContain(n%4?face+['','','2',"'"][n%4]:'不需要');
   expect(motionProjection('然后转一次'+face+'，讲一下指法',history)).toBeUndefined();
   expect(motionProjection('第二次做的是'+(face==='R'?'U':'R'),history)).toBeUndefined();
   const edit='改为只做一次'+face+'2';
   expect(motionProjection('第二步转'+face+"'",[...history,...exchange(edit,'好')])?.context.state.offset).toEqual(1);
  }
 }
});
it('retains the current day part across edits, including language changes',()=>{
 const h=[...exchange('周一早上社团练习，写一条通知','周一早上社团练习。'),...exchange('改到周三下午','周三下午社团练习。')];
 const plan=compositionBrief('给我英文版',h);
 if(plan?.kind!=='read')throw Error('missing text plan');
 expect(plan.accept?.('Club practice on Wednesday.')).toBe(false);
 expect(plan.accept?.('Club practice on Wednesday morning.')).toBe(false);
 expect(plan.accept?.('Club practice on Wednesday afternoon.')).toBe(true);
});

import {comparisonProjection} from '../src/utils/site_assistant_lesson_state.js';
it('preserves measured controls across a request to shorten the design',()=>{
 const h=[...exchange('想比较两天的魔方停顿次数，怎么测试','保持条件一致。'),
  ...exchange('第一天只在上午练，另一天晚上练，有影响吗','可能。'),
  ...exchange('第二天打乱变难，这样还能比较吗','难度也有影响。')];
 const s=lessonState('用一句话建议如何改进对照',h);
 expect(s && comparisonProjection(s)?.context.controls).toEqual(['练习时段','打乱难度','练习量']);
 const changed=lessonState('如果不能统一时段怎么改进对照',h);
 expect(changed && comparisonProjection(changed)).toBeUndefined();
 expect(lessonIssue(['练配对插入'],'按逆序操作就能复位。')).toBeTruthy();
 expect(lessonIssue(['练配对插入'],'按逆序执行每个动作的逆操作来复位。')).toBeUndefined();
});
it('keeps the physical move independent of the observer and rejects mixed axes',()=>{
 for(const face of 'URFDLB'){
  for(const suffix of ['',"'"]){
   const move=face+suffix;
   const h=exchange('动作'+move+'从对面看是顺时针吗','观察方向会影响视觉效果。');
   const q='换视角能保持原来的'+move+'吗';
   expect(motionProjection(q,h)?.context.state.offset).toBe(suffix?3:1);
   expect(motionProjection(q+'，怎么做镜像',h)).toBeUndefined();
   expect(motionProjection(q+'和D2吗',h)).toBeUndefined();
  }
 }
});
it('does not turn a failed prose edit into draft material, or lose the source constraints',()=>{
 const h=[...exchange('周四教室待定，写一条通知','周四请到场，教室待定。'),
  ...exchange('不要用命令语气','现有证据未能支持可靠结论，暂时无法确认。')];
 const brief=compositionBrief('改到周一',h);
 expect(brief?.context).toMatchObject({brief:h[0].content,active:{days:['周一'],noImperatives:true}});
 expect(JSON.stringify(brief?.context)).not.toMatch(/可靠结论|请到场/);
 expect(compositionBrief('用英文表达同样的意思',h)).toBeUndefined();
 expect(compositionBrief('改到周三',h.slice(2))).toBeUndefined();
});

import {trialConditions} from '../src/utils/site_assistant_lesson_state.js';
it('distinguishes fixed factors, changes, and uncertain observations',()=>{
 const rows=['用同一批打乱比较两款魔方，能断言硬件收益吗'];
 expect(trialConditions(rows)).toMatchObject({'打乱难度':'fixed'});
 expect(trialConditions([...rows,'后来改用更难的打乱'])).toMatchObject({'打乱难度':'changed'});
 expect(trialConditions([...rows,'如果打乱难度不同呢'])).toMatchObject({'打乱难度':'unknown'});
 expect(lessonIssue(rows,'还混入了打乱难度差异。')).toBeTruthy();
 expect(lessonIssue(rows,'没有打乱难度差异。')).toBeUndefined();
});
import {assistantPresentationContract} from '../src/utils/site_assistant_presentation.js';
it('recognizes output counts at the end without turning quoted or negated examples into limits',()=>{
 expect(assistantPresentationContract('结论能成立吗，说明一句').sentences).toBe(1);
 expect(assistantPresentationContract('请概括两句').sentences).toBe(2);
 expect(assistantPresentationContract('不要只解释一句').sentences).toBeUndefined();
 expect(assistantPresentationContract('怎么翻译“说明一句”').sentences).toBeUndefined();
});
import {practiceProtocol} from '../src/utils/site_assistant_lesson_state.js';
it('only closes single drills with observable checks and a reset',()=>{
 const protocol=(q:string)=>{
  const scope=lessonState(q,[]);
  return scope && practiceProtocol(scope);
 };
 expect(protocol('给我一个F2L插入定位练习，设计一种练法')?.answer).toContain('逆操作');
 expect(protocol('PLL识别训练推荐一个练习')?.answer).toContain('标签');
 expect(protocol('PLL识别训练推荐一个练习，不用图片')).toBeUndefined();
 expect(protocol('给我一个三阶插入定位练习，设计一种练法，同时要给公式')).toBeUndefined();
});
