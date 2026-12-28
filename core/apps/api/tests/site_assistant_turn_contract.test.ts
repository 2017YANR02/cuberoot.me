import {resolveTrainingLinks} from '../src/utils/site_assistant_navigation.js';
import {it,expect} from 'vitest';
import {bookmark,scopePolicy,turnState} from '../src/utils/site_assistant_state.js';
import {validTaskScope,type AssistantContext,type QueryScope} from '../src/utils/site_assistant_context.js';
import {completeCapability} from '../src/utils/site_assistant_capabilities.js';
import {strictOutput} from '../src/utils/site_assistant_delivery.js';
import {conditionalRewrite,causalExample,renderCausalExample,focusedIssues,focusedTask} from '../src/utils/site_assistant_task.js';
import {resolveTurnEdit} from '../src/utils/site_assistant_semantics.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {sampleTurn} from '../src/utils/site_assistant_sample.js';
import {researchScope} from '../src/utils/site_assistant_research.js';

it('keeps unconfirmed actions in the active turn, never in an archived bookmark',()=>{
  const scope:QueryScope={kind:'sample',values:[1,2,1],original:[1,2,1],measures:['median'],pending:{old:1,next:4}};
  const state=turnState({queryScope:scope} as AssistantContext);
  expect(state.intent).toBe('calculation');
  expect(state.read('formula')).toBeUndefined();
  expect(bookmark(scope)).not.toHaveProperty('pending');
  expect(state.read('sample')?.pending).toEqual({old:1,next:4});
  expect(Object.keys(scopePolicy).filter(k=>!scopePolicy[k as QueryScope['kind']].subject).sort()).toEqual(['annual-pending','fun-board','home-events','owner-data','person-data','podium','progress','publisher']);
});

it('requires two matching input positions even when numeric tokens have different precision',()=>{
  const pending={kind:'ao5',inputs:['5.5','8','6','5.50','9'],original:['5.5','8','6','5.50','9'],pending:{old:'5.50',next:'7'}};
  expect(validTaskScope(pending)).toBe(true);
  expect(validTaskScope({...pending,pending:{old:'9',next:'DNF'}})).toBe(false);
  expect(validTaskScope({...pending,pending:{old:'5.5',next:'5.50'}})).toBe(false);
});

it('refuses unusable choices, incomplete output and targets outside the returned list',()=>{
  expect(completeCapability({result:{answer:' ',sources:[]}})).toBe(false);
  expect(completeCapability({result:{answer:'请选择',sources:[],clarificationOptions:[
    {label:'一',reply:'a'},{label:'二',reply:'a'},
  ]}})).toBe(false);
  expect(validTaskScope({kind:'calendar',ids:['Competition2020'],ordinal:2})).toBe(false);
  expect(validTaskScope({kind:'calendar',ids:['Competition2020','Competition2021'],ordinal:2})).toBe(true);
});

it('does not apply output constraints from a quotation, negative or a request for multiple values',()=>{
  for(const q of ['不要只给整数','翻译“仅给纯数字”','分别只报整数'])expect(strictOutput(q)).toBeUndefined();
  const rule=strictOutput('差额只返回整数。');
  expect(rule?.pattern.test('-12')).toBe(true);
  expect(rule?.pattern.test('年收入12')).toBe(false);
});

it('round trips an operation on display order instead of falling through to ungrounded prose',()=>{
  const relation:QueryScope={kind:'term-pair',pair:['CO','CP'],reversed:false};
  expect(resolveTurnEdit('这两行的次序换一下，只写简称。',relation)).toMatchObject({kind:'edit'});
});

it('rejects a static force imbalance and accepts equal forces for a floating body',()=>{
  const lesson=focusedTask('给孩子解释木板在水里静止漂浮时的浮力。',[]);
  expect(focusedIssues(lesson,'漂浮时浮力比重力大。').join(' ')).toContain('equilibrium');
  expect(focusedIssues(lesson,'漂浮时浮力和重力大小相等。').join(' ')).not.toContain('equilibrium');
});


it('allows an unset inactive role but rejects an absent or invented active competitor',()=>{
  const sheet=practiceDialogueAnswer('两人同场，单位秒。小明：8、7、7；小强：7、9、8。净差用小明减小强，正数带+。');
  expect(validTaskScope(sheet?.scope)).toBe(true);
  expect(validTaskScope({...sheet?.scope,minuend:''})).toBe(false);
  expect(validTaskScope({...sheet?.scope,racer:'小飞'})).toBe(false);
});

it('separates the solve list, the threshold and the window size without a colon',()=>{
  const a=practiceDialogueAnswer('训练成绩 3、4、5、DNF、3、6 秒，不超过5秒算达标，两个连续达标算一窗，只给窗口总数。');
  expect(a?.scope).toMatchObject({times:[300,400,500,null,300,600],limit:500,width:2,inclusive:true});
  expect(a?.answer).toBe('2');
  expect(practiceDialogueAnswer('逐段列出起点、终点、各自的窗口数。',a?.scope)?.answer).toBe('1-3:2,5-5:0');
});

it('resolves the original attempt, then switches statistic without replaying an old edit',()=>{
  const start=resolveAo5('五把成绩为9、10、12、14、9，求Ao5',[],'zh')!;
  const ask=resolveAo5('把9秒改成DNF，重算平均。',[],'zh',start.scope)!;
  expect(ask.clarificationOptions).toHaveLength(2);
  const next=resolveAo5('是第5把，重算后只要数字。',[],'zh',ask.scope)!;
  expect(next.scope.inputs).toEqual(['9','10','12','14','DNF']);
  expect(next.answer).toBe('12.00');
  const plain=resolveAo5('要是这组不去头尾算普通平均呢？',[],'zh',start.scope)!;
  expect(plain.scope.metric).toBe('mean');
  expect(plain.answer).toBe('10.80');
});

it('can restore and compare without replacing the comparison operands',()=>{
  const first=sampleTurn('请计算这组数据的中位数和极差：10、40、30、20。')!;
  const next=sampleTurn('将第2项换为80，重报两项。',first.scope)!;
  const diff=sampleTurn('改回原来的那组数据，我想看修改前后的均值相差多少。',next.scope)!;
  expect(diff.answer).toContain('相差 10');
  expect(diff.scope.values).toEqual(first.scope.values);
});

it('recognises a shared publisher prefix and treats one row as layout, not creative writing',()=>{
  const q=researchScope(['在 RFC 网站查下 9111 和 9114 的英文标题，各写一行。']);
  expect(q?.docs.map(r=>r.label)).toEqual(['RFC 9111','RFC 9114']);
  expect(researchScope(['根据 RFC 9111 和 RFC 9114 的标题写一个故事。'])).toBeUndefined();
});

it('retains the requested number of valid measurements through a follow-up',()=>{
  const task=focusedTask('四次距离的平均值如果有一次撞墙了呢？',[
    {role:'user',content:'想公平比较两种投掷方法，实验要怎么做？'},
    {role:'assistant',content:'保持材料和高度不变，反复投掷。'},
  ]);
  expect(focusedIssues(task,'删除这一次，取剩余三次的平均值。').join()).toContain('sample size');
  expect(focusedIssues(task,'提前约定规则，撞墙作废并补测，取四次有效结果的平均。').join()).not.toContain('sample size');
});

it('projects a possible common cause without introducing variables or claiming proof',()=>{
  const lesson=focusedTask('讲讲相关性和因果关系，举个降雨、雨伞销量和路面湿度的例子。',[]);
  const plan=causalExample(lesson)!;
  expect(plan.terms).toEqual(['降雨','雨伞销量','路面湿度']);
  expect(renderCausalExample(plan,'降雨|雨伞销量|路面湿度|下雨使雨伞销量上升|雨水增加路面湿度')).toContain('不能仅凭');
  expect(renderCausalExample(plan,'温度|雨伞销量|路面湿度|雨伞销量增加|路面湿度上升')).toBeUndefined();
  expect(renderCausalExample(plan,'降雨|雨伞销量|路面湿度|雨伞销量增加|雨伞销量增加')).toBeUndefined();
  expect(causalExample(focusedTask('只用英文解释相关性和因果关系，举个降雨、雨伞销量和路面湿度的例子。',[]))).toBeUndefined();
});

it('enforces the main subject as well as preserving the condition in a translation',()=>{
  const task=focusedTask('换成我们主语，保留原意。',[
    {role:'user',content:'请翻成英文，如果我坐公交就能省钱。'},
    {role:'assistant',content:'If I take a bus, I save money.'},
  ]);
  expect(conditionalRewrite(task)).toEqual({subject:'we',condition:'I take a bus',result:'I save money'});
  expect(focusedIssues(task,'If we take a bus, the cost goes down.').join()).toContain('MAIN');
  expect(focusedIssues(task,'If we take a bus, we save money.').join()).not.toContain('MAIN');
});

it('resolves an explicit optimal cross request without substituting the general trainer',async()=>{
  const r=await resolveTrainingLinks('十字最优解要在哪里练，也来个链接。',[],'zh',async()=>undefined);
  expect(r?.actions?.[0]?.href).toBe('/alg/3x3/cross');
});

it('binds an immediate reference to the most recent single training destination',async()=>{
  const r=await resolveTrainingLinks('打开刚才推荐的那个入口。',[
    {role:'assistant',content:'Navigation destination: /alg/3x3/cross'},
  ],'zh',async()=>undefined);
  expect(r?.actions?.[0]?.href).toBe('/alg/3x3/cross');
});

it('keeps a possible common cause tentative across a mechanism follow-up',()=>{
  const task=focusedTask('这个共同原因分别怎么起作用？',[
    {role:'user',content:'讲讲相关性与因果，举个降雨、雨伞销量和路面湿度的例子。'},
    {role:'assistant',content:'降雨可能同时影响两者。'},
    {role:'user',content:'可以认定雨伞销量导致路面湿度增加吗？'},
    {role:'assistant',content:'仅凭相关性不能认定。'},
  ]);
  const plan=causalExample(task)!;
  expect(plan.mechanisms).toBe(true);
  const answer=renderCausalExample(plan,'降雨｜雨伞销量｜路面湿度｜雨天需求增加使雨伞销量上升。｜雨水落地使路面湿度上升。');
  expect(answer).toContain('不能据此认定');
  expect(focusedIssues(task,'两者无直接因果。').join()).toContain('proof');
});
