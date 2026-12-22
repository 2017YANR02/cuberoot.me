import {populationProjection} from '../src/utils/site_assistant_population.js';
import {executionPremises} from '../src/utils/site_assistant_turn_control.js';
import {missingAssistantRequirements} from '../src/utils/site_assistant_answer_check.js';
import {draftProjection} from '../src/utils/site_assistant_response_frame.js';
import {expect,it} from 'vitest';
import {resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';
import {asksImplication,scopeVersion,suppliedPremise,countInvariant,proceduralIssue,responseObligations} from '../src/utils/site_assistant_semantic_roles.js';
import {calculationText} from '../src/utils/site_assistant_operand_frame.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {suppliedAveragePlan} from '../src/utils/site_assistant_calculation.js';
import {replayMeasures} from '../src/utils/site_assistant_measures.js';

it('preserves a parent through add and retract while excluding outside evidence',()=>{
  const input=['规定的规则是登船的人都验过票，可以断定验票者都登船了吗？','再补一个条件，验票后都登船。现在呢？','撤掉刚加的限制。没验票能登船吗？'];
  const history=input.slice(0,2).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已分析。'}]);
  const {authority}=resolveDialogue(input[2],history);
  expect(authority.rows()).toEqual(input);
  expect(resolveDialogue('换个话题，几何图形是什么？',history).authority.rows()).toHaveLength(1);
  expect(suppliedPremise('官方规则是都要验票吗，可以断定吗？')).toBe(false);
  expect(authority.execution()).toEqual(input);
});
it('preserves source obligations and separates entailment from navigation',()=>{
  expect(asksImplication('仅由访问量能断定链接失效吗？')).toBe(true);
  for(const q of ['根据官网判断，给我入口','只给预约链接','不要只给链接，请根据页面说明。','凭这个能证明吗？再打开链接'])
    expect(asksImplication(q)).toBe(false);
  expect(scopeVersion('互换人数，比例继续用最初的')).not.toContain('最初');
  expect(scopeVersion('回到最初的版本再改成英文')).toContain('最初');
});
it('accepts only flat math labels and preserves suspicious structural text',()=>{
  expect(calculationText('\\(12-\\text{余量}=8\\)')).toBe('(12-余量=8)');
  for(const s of ['{"answer":"a"}','\\(2+\\text{a{b}}=4\\)','\\(1+1=2\\) tool_call','\\(x+1\\) https://example.com'])
    expect(calculationText(s)).toBe(s);
});
it('keeps the typed dimension, null slots and distinct views across edits',()=>{
  const source=practiceDialogueAnswer('我们记录了六次，耗时为7、7、DNF、8、7、7秒，低于8秒算达标，连续两把算一窗，可重叠。共几个窗？');
  expect(source?.answer).toBe('2');
  const next=practiceDialogueAnswer('恰好8秒也达标，列出每个窗口的起止。',source?.scope);
  expect(next?.answer).toBe('1-2,4-5,5-6');
  expect(practiceDialogueAnswer('改为连续三把，总数即可。',next?.scope)?.answer).toBe('1');
  expect(practiceDialogueAnswer('我记录了五次，耗时为7、7、DNF、8、7、7秒，低于8秒算达标，连续两把算一窗，可重叠。共几个窗？')).toBeUndefined();
});
it('discards extremes by value but preserves input order for future adjustments',()=>{
  const out=suppliedAveragePlan('训练五把用时为11、13、9、12、10秒，去掉两头后取平均值保留两位。','zh');
  expect(out?.answer).toBe('11.00 秒');
  expect(out?.round?.scope?.inputs).toEqual(['11','13','9','12','10']);
});
it('refuses to collapse multiple projections to one scalar',()=>{
  const d=resolveDialogue('需要76支笔，每盒9支，最少买多少盒还剩几支？',[]).decision;
  expect(replayMeasures(d!)?.value).toBe('需要 9 盒，余量 5 支。');
});

it('projects only user premises for a new operation and leaves the journal untouched',()=>{
  const rows=['已知五个车位，至少有多少人能停车？','假如多出一辆车，谁先走？','此时谁最后？'];
  const original=rows.slice();
  const view=executionPremises(rows);
  expect(view?.[0].clauses.map(c=>c.text)).toEqual(['已知五个车位']);
  expect(view?.[1].clauses[0].text).toContain('多出一辆车');
  expect(rows).toEqual(original);
  expect(executionPremises([...rows,'照旧，还是求谁最后？'])).toBeUndefined();
});
it('requires an actual explanation, while accepting prose with causal evidence',()=>{
  const parts=['What happens to the object?', '请解释一下。'];
  expect(missingAssistantRequirements(parts,'The object changes. 因为两个变量引用同一对象。')).toEqual([]);
  expect(missingAssistantRequirements(parts,'The object changes.')).toContain(2);
});
it('links a version translation to the displayed draft, not the change request',()=>{
  const response=draftProjection('请把最后这版译成英文。',[{role:'assistant',content:'可改为：“每人限拿一袋。”这样没有歧义。'}]);
  expect(response?.context.source).toBe('每人限拿一袋。');
});

it('uses every feasible two-set partition, never a previous bound or an impossible overlap',()=>{
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let intersection=0;intersection<=Math.min(a,b);intersection++){
    const n=a+b-intersection+2;
    const seed=n+'名学生中有'+a+'人喜欢阅读，'+b+'人喜欢绘画，最少重叠几人？';
    const result=populationProjection([seed,'最多重叠几人？','已知2人两项都不喜欢，只喜欢一项的几人？']);
    expect(result?.answer).toBe((a+b-2*intersection)+' 人。');
  }
  for(const extra of ['新增3人','其中6人两项都不喜欢','改为9人','至少2人两项都不喜欢'])
    expect(populationProjection(['8名学生中有6人喜欢阅读，4人喜欢绘画。',extra,'只喜欢一项的几人？'])).toBeUndefined();
});
it('validates task postconditions without rejecting a stated intermediate operation',()=>{
  expect(proceduralIssue('安排练习','先打乱魔方，确认底层已做好。')).toBeTruthy();
  expect(proceduralIssue('安排练习','先打乱魔方，再完成底层，确认底层已做好。')).toBeUndefined();
  expect(countInvariant(['四队打单循环。'],'甲队三胜一负。')).toBeTruthy();
  expect(countInvariant(['四队打单循环。'],'甲队两胜一负。')).toBeUndefined();
});
it('distinguishes observational explanations from randomized design requests',()=>{
  expect(responseObligations(['要比较几种纸张强度。','如何设计实验方案？'])).toContain('随机分组');
  expect(responseObligations(['为什么纸张受潮后变软？'])).not.toContain('随机分组');
});
