import {expect,it} from 'vitest';
import {answerConditions,checkConditions} from '../src/utils/site_assistant_assertions.js';
import {claimPlan,executionSnapshot} from '../src/utils/site_assistant_execution_snapshot.js';
import {verifyTaskClaims} from '../src/utils/site_assistant_semantic_execution.js';
import {activeTranscript,completedTransition} from '../src/utils/site_assistant_semantic_state.js';
import {semanticPolicy} from '../src/utils/site_assistant_semantic_plan.js';
import {understandTurn} from '../src/utils/site_assistant_contract.js';

it('replays only a validated suffix and never a different transcript',()=>{
 const pair=(text:string)=>[{role:'user' as const,content:text},{role:'assistant' as const,content:'已记录'}];
 const policy=semanticPolicy({intent:'unknown',level:'fallback',basis:'fallback'},understandTurn('再加两件呢'));
 const source='库里有五件',update='再加两件呢';
 const prior=[...pair('另一份草稿'),...pair(source)];
 const saved=completedTransition(prior,[source,update],policy)!;
 expect(saved).toHaveLength(2);
 expect(activeTranscript([...prior,...pair(update)],'再加一件',saved)).toEqual([...pair(source),...pair(update)]);
 const changed=[...prior,...pair('再加三件')];
 expect(activeTranscript(changed,'再加一件',saved)).toEqual(changed);
});

it('keeps the result boundary across format and language changes',()=>{
 const rows=['给初学者写建议，不保证成功','改得积极些','请再翻成英文'];
 const claims=claimPlan(executionSnapshot(rows));
 const validate=(s:string)=>verifyTaskClaims(rows,s,{grounded:false,checkClaims:true,claims});
 expect(validate("You'll succeed!")).not.toHaveLength(0);
 expect(validate('Practice can help, but there is no guarantee.')).toEqual([]);
 expect(checkConditions(answerConditions(['翻译“保证成功”']),'You will succeed.')).toEqual([]);
});

it('isolates hypothetical assignments and drops them on a return to the original',()=>{
 const rows=['绿色做底','如果底色改成蓝色','再简化一点'];
 expect(answerConditions(rows).state.reference).toBe('蓝');
 expect(answerConditions([...rows,'回到实际情况']).state.reference).toBe('绿');
 expect(answerConditions(['黄色打底','底色换成红色吗？']).state.reference).toBe('黄');
});
it('probes cannot certify a causal effect or an unobserved population',()=>{
 const trial=answerConditions(['两轮对比，顺序固定','反复测能排除顺序吗']);
 expect(checkConditions(trial,'反复测试就能消除顺序影响。')).not.toHaveLength(0);
 expect(checkConditions(trial,'不能完全消除顺序影响。')).toEqual([]);
 expect(checkConditions(answerConditions(['仅公布最快纪录']),'足以代表整体。')).not.toHaveLength(0);
});

import { proofContext } from '../src/utils/site_assistant_capabilities.js';
it('uses the same parsed clauses as execution, keeping probes and quoted examples read-only',()=>{
 const source=['红色打底','把“黄色打底”翻成英文','底色换成蓝色？'];
 const plan=claimPlan(executionSnapshot(source));
 expect(plan.constraints.state.reference).toBe('红');
 expect(answerConditions(source)).toEqual(plan.constraints);
 expect(answerConditions(['对比两组','如果不保证成功','回到实际情况']).state.outcomeBounded).toBe(false);
});
it('checks positive claims even after a caveat, without certifying a conditional',()=>{
 const limits=answerConditions(['请不要保证效果','改成英文']);
 for(const text of ["I cannot promise a result, but you'll succeed.","不敢作承诺，但你一定会成功。"])
   expect(checkConditions(limits,text)).not.toHaveLength(0);
 expect(checkConditions(limits,'You might improve, but success is not guaranteed.')).toEqual([]);
});
it('retains inputs, transition evidence and any stronger caller-defined proof task',()=>{
 const p={question:'change unit',requests:['measure','change unit'],state:{total:0},answer:'0'};
 expect(proofContext(p)).toEqual({question:p.question,prior:['measure'],answer:'0',state:p.state,task:expect.any(String)});
 expect(proofContext({...p,task:'retain me'})).toMatchObject({task:'retain me'});
 expect(p.requests).toHaveLength(2);
});
import {indexedSolveEdit,resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {trialConditions} from '../src/utils/site_assistant_lesson_state.js';
import {timedSolves} from '../src/utils/site_assistant_assertions.js';
import {compositionBrief} from '../src/utils/site_assistant_turn_execution.js';

it('updates exactly one attempt per edit before sorting regardless of the requested projection',()=>{
 const setup='三阶刚测完一轮：8.05、7.99、10.01、9.21、7.99 秒，计算Ao5。';
 const source=resolveAo5(setup,[],'zh')!;
 expect(source.scope.inputs).toHaveLength(5);
 for(const lead of ['接下来','现在','刚才','请将',''])for(const tail of ['，重算平均。','，新的 Ao5 是多少？','']){
   const next=resolveAo5(lead+'第五把调整为10.66 秒'+tail,[],'zh',source.scope)!;
   expect(next?.scope.inputs).toEqual(['8.05','7.99','10.01','9.21','10.66']);
   expect(source.scope.inputs[4]).toBe('7.99');
 }
 for(const edit of ['第六把改成10秒','第二把改为3 2秒','不要改第二把','第一把改成7秒，再加罚','第一把改为3秒或5秒','第四把改为0秒'])
   expect(indexedSolveEdit(edit)).toBeUndefined();
});
it('does not let questions or a discarded hypothetical change the experimental frame',()=>{
 const topic=['同一批打乱','换了打乱吗？'];
 expect(trialConditions(topic)).toMatchObject({'打乱难度':'fixed'});
 expect(trialConditions([...topic,'如果换了打乱','回到现实情况'])).toMatchObject({'打乱难度':'fixed'});
 expect(timedSolves('这三把都破了PB')).toBe(true);
 expect(timedSolves('跑步练习速度提高了')).toBe(false);
 expect(timedSolves('骑行轴距，破了三把PB')).toBe(false);
});
it('keeps the resolved event after the venue and date change independently',()=>{
 const history=[{role:'user' as const,content:'写个班群提醒，周三下午练四阶，教室待定。'},
    {role:'assistant' as const,content:'周三下午练四阶，教室待定。'},
    {role:'user' as const,content:'教室确认在东楼302'},
    {role:'assistant' as const,content:'周三下午在东楼302练四阶。'}];
 const plan=compositionBrief('改到周五，时段不变',history);
 expect(plan?.context).toMatchObject({active:{days:['周五'],noLongerPending:['地点']}});
});
import {outerLayerMotion} from '../src/utils/site_assistant_cube_evidence.js';
it('separates inventory from the support of the permutation for every order and turn direction',()=>{
 for(let size=2;size<=12;size++){
   for(let k=-4;k<=4;k++){
     const {all,moved}=outerLayerMotion(size,k)!;
     expect(all.corners).toBe(8);
     expect(moved).toEqual(k%4===0?{corners:0,edge:0,center:0}:{
        corners:4,edge:4*(size-2),center:(size-2)**2-size%2});
   }
 }
});
it('preserves the active population while changing the requested statistic',()=>{
 const inputs=['本次仅上报最快的成绩','是否有代表性？','全组平均数呢？','如果有总量和次数够吗？'];
 expect(answerConditions(inputs).state).toMatchObject({partialSample:true,statistic:'mean'});
});

import {cyclicAlignment,evidenceFrame,observationBasis} from '../src/utils/site_assistant_cube_evidence.js';
it('separates zero, uniform, and non-cyclic displacement across every permutation',()=>{
  function permutations(values:number[]):number[][]{
    return values.length ? values.flatMap(x=>permutations(values.filter(y=>y!==x)).map(tail=>[x,...tail])) : [[]];
  }
  for(const order of permutations([0,1,2,3])){
    const rotations=[0,1,2,3].map(i=>order.slice(i).concat(order.slice(0,i)));
    const target=rotations.findIndex(seq=>seq.join('')==='0123');
    const state=cyclicAlignment(order)!;
    expect(state.aligned).toBe(target===0);
    expect(state.minimumSteps).toBe(target<0?null:Math.min(target,4-target));
    if(state.shift)expect(state.fixed).toBe(0);
  }
  expect(cyclicAlignment([1,2,2,3])).toBeUndefined();
  const task={prior:['在底层练习十字'],question:'怎么判断是否对齐',facts:[]};
  expect(evidenceFrame(task)).not.toHaveProperty('offsets');
  expect(evidenceFrame({...task,question:'列出侧色偏移的编号'}).offsets?.map(o=>o.minimumQuarterTurns)).toEqual([0,1,2,1]);
});
it('uses the notation authority across register changes and does not guess the net rotation',()=>{
  for(const token of ['U','D','F','B','R','L']){
    for(const prime of ['',"'"]){
      const rows=['从正对该面看'+token+prime,'如果挪动观察者呢','换一种通俗说法'];
      const {state,rules}=answerConditions(rows);
      expect(state.view?.front).toBe(prime?'逆时针':'顺时针');
      expect(state.view?.opposite).not.toBe(state.view?.front);
      expect(rules).toContain(token+prime);
      expect(checkConditions({state,rules},'题目未给出旋转方向。')).not.toHaveLength(0);
      expect(checkConditions({state,rules},'观察位置未指定，无法确定你看到的方向。')).toEqual([]);
    }
  }
  for(const q of ['正对右面看 R2','正对右面看 R 和 U','自定义正对 B','正对 Rw','正对 L 的镜像'])
    expect(observationBasis([q])).toBeUndefined();
});
it('validates the same predicate only within the requested observation range',()=>{
  const check=answerConditions(['只凭一份成绩单能看出进步吗？']);
  expect(checkConditions(check,'能。它说明当前成绩。因此仅凭一份成绩单无法比较前后。')).not.toEqual([]);
  expect(checkConditions(check,'能。因此只看一份问卷无法核对，但此处有成绩单。')).toEqual([]);
  expect(checkConditions(check,'不能。已有信息只说明当次表现。')).toEqual([]);
  expect(answerConditions(['将“正对左面看 L”改写成标题']).state.view).toBeUndefined();
});
import {readyNotice} from '../src/utils/site_assistant_response_frame.js';
it('binds a standalone editing command independently of clause order',()=>{
 const statement='星期三下午开会，地点尚未确定';
 for(const q of ['请写条通知，'+statement,statement+'，请写条通知'])
    expect(readyNotice(q)).toBe(statement+'。');
 for(const q of ['请写条通知，'+statement+'，说一下理由','写条通知，星期二上午练习，顺便发出去','写英文通知，'+statement])
    expect(readyNotice(q)).toBeUndefined();
});
it('can amend an unrendered brief but cannot quote or translate a failed reply',()=>{
 const prompt='拟一条公告，星期三上午集合，教室待定';
 const history=[{role:'user' as const,content:prompt},
   {role:'assistant' as const,content:'现有证据未能支持可靠结论，暂时无法确认。'}];
 const change='教室改到东楼五层';
 const plan=compositionBrief(change,history);
 expect(plan?.rows).toEqual([prompt,change]);
 expect(plan?.context).not.toHaveProperty('previousDraft',history[1].content);
 expect(compositionBrief('翻译成英文',history)).toBeUndefined();
 expect(compositionBrief(change,[...history,{role:'user',content:'换个话题'},{role:'assistant',content:'好的'}])).toBeUndefined();
 expect(compositionBrief(change,[{role:'user',content:'查一个人的成绩'},history[1]])).toBeUndefined();
});
it('maintains independent measuring constraints with scoped overrides and probes',()=>{
 const base=['训练不计时，也不用录像','改变为独自练习'];
 expect(checkConditions(answerConditions(base),'要求在八秒内完成。')).not.toEqual([]);
 expect(checkConditions(answerConditions(base),'不要求在八秒内完成。')).toEqual([]);
 expect(answerConditions([...base,'能不能允许计时？']).state.measures.clock).toBe(false);
 expect(answerConditions([...base,'假设计时可以使用','回到现实']).state.measures.clock).toBe(false);
 expect(answerConditions([...base,'改为计时']).state.measures).toMatchObject({clock:true,video:false});
});
it('keeps the active metric anchor through elliptical edits without applying a quoted metric',()=>{
 const rows=['目前只统计成功尝试','能代表整体吗','求入选组的平均值','只给数量和总和呢'];
 const frame=answerConditions(rows);
 expect(frame.state).toMatchObject({partialSample:true,statisticAt:2,statistic:'mean'});
 expect(answerConditions([...rows,'只改题名为“代表性”']).state.statisticAt).toBe(2);
});
import {noticeTime} from '../src/utils/site_assistant_response_frame.js';
it('does not turn a clock format change into a second event or time shift',()=>{
 const original='拟一条提醒，星期六下午三点训练';
 const state=noticeTime([original,'提前半个小时','再延后十五分钟','英文']);
 expect(state?.hhmm).toBe('14:45');
 for(const display of ['周六下午两点四十五分','Saturday 2:45 p.m.','14:45 Sat','2:45PM on Saturday'])
    expect(state?.accept(display)).toBe(true);
 for(const display of ['周六下午','Saturday 2:45 am','Saturday 3:00 PM','14:45 and 2:00 PM'])
    expect(state?.accept(display)).toBe(false);
 expect(noticeTime([original,'推迟十小时'])).toBeUndefined();
 expect(noticeTime([original,'删去时间'])).toBeUndefined();
 expect(noticeTime([original+'，晚上六点结束'])).toBeUndefined();
});
import {contradictsMotion} from '../src/utils/site_assistant_cube_evidence.js';
it('compares an asserted moving quantity to the calculated support, separately from total inventory',()=>{
 for(const n of [3,4,5,6,7,8,9]){
   const q=n+'阶魔方旋转底面，哪些棱块会移动？';
   expect(contradictsMotion(q,'8个角块都跟着移动。')).toBe(true);
   expect(contradictsMotion(q,'共8个角块，4个角块移动。')).toBe(false);
   expect(contradictsMotion(q,4*(n-2)+'个棱块会移动。')).toBe(false);
   expect(contradictsMotion(q,12*(n-2)+'个棱块会移动。')).toBe(true);
   expect(contradictsMotion(q+'同时转动两层','8个角块移动。')).toBe(false);
 }
});
it('carries the event name as an editorial fact into the translated schedule',()=>{
 const history=[{role:'user' as const,content:'写一条提醒，星期四上午九点练五魔'},
  {role:'assistant' as const,content:'周四上午九点练五魔。'}];
 const plan=compositionBrief('英文版只保留项目和时间',history);
 expect(plan?.kind).toBe('read');
 if(plan?.kind!=='read')return;
 expect(plan.accept?.('Megaminx practice on Thursday at 9 am.')).toBe(true);
 expect(plan.accept?.('Five Magic on Thursday at 9 am.')).toBe(false);
 expect(plan.accept?.('Megaminx on Thursday at 9 pm.')).toBe(false);
});
