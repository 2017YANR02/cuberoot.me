import {expect,it} from 'vitest';
import {turnControl,divergentResult,reviewReceipts,premiseContext} from '../src/utils/site_assistant_turn_control.js';
import {checkTurn} from '../src/utils/site_assistant_decision.js';

it('keeps typed user deltas in order, preserving scoped rollbacks',()=>{
  const inputs=['每盒6个，5盒一共多少？','改成每盒8个。','总量变为40个。','恢复最初单价，数量多少。'];
  const view=turnControl(inputs)!;
  expect(view.events.map(e=>e.kind)).toEqual(['initial','revision','revision','restore']);
  expect(view.events.map(e=>e.input)).toEqual(inputs);
  expect(view.numeric).toBe(true);
});
it('keeps implications distinct from hypotheses, preserving the latest rule',()=>{
  const branch=['如果刷卡就开门，可以反推吗？','只在刷卡时才开门。','没刷卡呢？'];
  const v=premiseContext(branch,true)!;
  expect(v.operands.at(-1)?.kind).toBe('revision');
  expect(v.question).toBe(branch.at(-1));
  expect(premiseContext(branch.slice(-1),true)).toBeUndefined();
  for(const s of ['查询官网解释','解释一下诊断','为什么比赛规则变了','如何解释最新结果','请引用文献'])expect(premiseContext([s],false)).toBeUndefined();
});
it('validates the headline and result, not intermediate numbers',()=>{
  const q='平均比率是多少？';
  expect(checkTurn(undefined,q,'平均为60%。经计算，最终结果为75%。',[])).not.toEqual([]);
  expect(divergentResult('平均为75%。其中一组是60%，最终结果为75%。')).toBe(false);
  expect(divergentResult('原先是80%。调整后最终为72%。')).toBe(false);
  expect(divergentResult('总价为70元。最终为70米。')).toBe(false);
});
it('only reuses identical evidence across copies within one turn',()=>{
  const r=reviewReceipts(),step={answer:'内容',sourceIds:['a']},s=[{id:'a',data:'one'}];
  r.mark(step,s);
  expect(r.has(structuredClone(step),structuredClone(s))).toBe(true);
  expect(r.has({...step,answer:'另一种说法'},s)).toBe(false);
  expect(reviewReceipts().has(step,s)).toBe(false);
  s[0].data='two';
  expect(r.has(step,s)).toBe(false);
});
import {orderState} from '../src/utils/site_assistant_order_state.js';
import {changeLog,conflictingVerdict,unsupportedCalendar,closedInquiry} from '../src/utils/site_assistant_turn_control.js';
import {directoryLink} from '../src/utils/site_assistant_navigation.js';
import {localThread} from '../src/utils/site_assistant_thread_scope.js';

it('separates row order from changing times and ranking views',()=>{
  const start='按行，月19秒、星18秒、辰15秒，第一行多少？';
  const edit='第一行改为14秒，速度第二名是谁？';
  expect(orderState([start,edit])?.value).toBe('辰');
  expect(orderState([start,edit,'第二行是谁？'])?.value).toBe('星');
  expect(orderState([start,edit,'把星和月互换，谁最快？'])?.value).toBe('月');
  expect(orderState([start,'第一行改为15秒，速度第二名是谁？'])).toBeUndefined();
  expect(orderState([start,'有一行错了，谁最快？'])).toBeUndefined();
  expect(orderState([start,'第三行是谁，领先多少秒？'])).toBeUndefined();
});
it('replays queue mutations by identity and declines disconnected edits',()=>{
  const s=['排队顺序为小张、小李、小胡、小宋，谁第二？','小胡移至最前，谁第二？'];
  expect(orderState(s)?.value).toBe('小张');
  expect(orderState([...s,'小李离队，按顺序念一遍。','小胡回到队尾，谁第二？'])?.value).toBe('小宋');
  expect(orderState([...s,'小方退出，谁第二？'])).toBeUndefined();
});
it('does not give a bare weekday an invented calendar anchor',()=>{
  expect(unsupportedCalendar(['写提醒，周三早上交表。'],'5月2日交表。')).toBe(true);
  expect(unsupportedCalendar(['写提醒，5月2日周三早上交表。'],'5月2日交表。')).toBe(false);
});
it('compares only final assertions with the same predicate',()=>{
  expect(conflictingVerdict('不成立。按此计算，因此成立。')).toBe(true);
  expect(conflictingVerdict('不适用。因此成立。')).toBe(false);
  expect(conflictingVerdict('不成立。所以不成立。')).toBe(false);
});
it('retains user corrections without binding ambiguous scalar changes',()=>{
  expect(changeLog(['盒内有3个，另有2个','3改成9。'])).toEqual([{from:0,to:1,before:'3',after:'9'}]);
  expect(changeLog(['3箱每箱3千克','3改成9。'])).toEqual([]);
  const rows=['今天如何报名？','改为找训练入口'];
  expect(closedInquiry(rows,true)).toBeUndefined();
  const past=[{role:'user' as const,content:'如何理解物体的惯性？'},{role:'assistant' as const,content:'示意回答'}];
  expect(localThread('惯性越大越难停吗？',past,['惯性越大越难停吗？'])).toHaveLength(2);
  expect(localThread('换个问题，惯性大吗？',past,['换个问题，惯性大吗？'])).toHaveLength(1);
});
it('limits indirect directory lookups to exact public titles',()=>{
  expect(directoryLink('从哪能访问站内的模拟器？')?.href).toBe('/sim');
  expect(directoryLink('哪里能打开本站的管理员设置？')).toBeUndefined();
  expect(directoryLink('哪里能打开本站的模拟器和词典？')).toBeUndefined();
});
import {renderExecution,measureConversions} from '../src/utils/site_assistant_execution_plan.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
it('derives implicit rate dimensions without admitting unrelated literals',()=>{
  const q='沿路去程3公里花16分，返程14分，求往返平均时速。';
  const t=decideTurn(deriveContract(q,[]),q);
  expect(renderExecution(t,'{{3*2/((16+14)/60)}}公里/小时')).toBe('12公里/小时');
  expect(measureConversions(['工作一小时得3分，满分5分。'])).toHaveLength(0);
  expect(renderExecution(t,'{{3*2/((16+14)/50)}}')).toBeUndefined();
});
it('uses checked integer operators without accepting model-supplied intermediate literals',()=>{
  const q='周期分别为10和14分钟，210分钟内重合几次？';
  const t=decideTurn(deriveContract(q,[]),q);
  expect(renderExecution(t,'{{lcm(10,14)}}')).toBe('70');
  expect(renderExecution(t,'{{gcd(10,14)}}')).toBe('2');
  expect(renderExecution(t,'{{floor(210/lcm(10,14))+1}}')).toBe('4');
  for(const raw of ['lcm(10,14)+70','gcd(10,0)','lcm(12,14)','gcd(10,14.0)'])
    expect(renderExecution(t,'{{'+raw+'}}')).toBeUndefined();
});
import {comparisonError} from '../src/utils/site_assistant_turn_brief.js';
it('checks literal comparisons even with qualifiers, keeping mixed units separate',()=>{
  expect(comparisonError('9.8 秒，仍然低于小林的7.1秒。')).toBe(true);
  expect(comparisonError('9.8 秒，仍然低于小林的7.1分钟。')).toBe(false);
  expect(comparisonError('9.8 秒，仍然低于小林的12秒。')).toBe(false);
});
it('declines unknown attributes, shifts and composite requests on ordered rows',()=>{
  const source='按行，甲16秒、乙13秒、丙17秒，第二行是谁？';
  for(const query of ['第二行是哪队的谁？','第二名之后是谁？','第二行得分多少？','第12行是谁？'])
    expect(orderState([source,query])).toBeUndefined();
  expect(orderState([source,'第二名是谁？'])?.value).toBe('甲');
});
import {draftBranch,documentIssues} from '../src/utils/site_assistant_task_scope.js';
import {currentClock} from '../src/utils/site_assistant_revision_state.js';
it('uses effective schedule across independent date and time deltas, then translation',()=>{
  const turns=['帮我拟一条提醒，周二上午九点交卷。','往前推三天，钟点不动。','开场推迟半小时。'];
  const history=turns.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已调整'}]);
  const frame=draftBranch('译成英文，保留安排。',history)!;
  expect(frame?.changes).toEqual(turns.slice(1));
  expect(currentClock(frame)).toEqual('09:30');
  expect(documentIssues(frame,'Submit on Saturday at 9:30 AM.')).toEqual([]);
  for(const invalid of ['Submit on Tuesday at 9:30 AM.','Submit on Saturday at 9 AM.','周六（12月5日）上午9:30交卷。'])
    expect(documentIssues(frame,invalid)).not.toEqual([]);
  const first={source:turns[0],changes:[],question:turns[1]};
  expect(documentIssues(first,'周六上午九点交卷。')).toEqual([]);
});
it('separates directional comparisons from signed arithmetic and quoted premises',()=>{
  expect(checkTurn(undefined,'哪种更便宜？','第二种便宜 -3 元。',[]).length).toBeGreaterThan(0);
  expect(checkTurn(undefined,'按方向带符号写净差。','-3元',[])).toEqual([]);
  expect(conflictingVerdict('不通过。实测满足“至少”的要求，因此应该通过。')).toBe(true);
  expect(conflictingVerdict('通过。实测满足“不低于”的要求，所以应当通过。')).toBe(false);
  expect(conflictingVerdict('不通过。之前不通过，所以现在通过。')).toBe(false);
});
import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {pairedPriceGuide} from '../src/utils/site_assistant_execution_plan.js';
it('resolves user premises separately from page evidence, without dropping mixed obligations',()=>{
  const task=(question:string,previous:string)=>interpretAssistantTask({question,lang:'zh',timeZone:'Asia/Shanghai',history:[
    {role:'user',content:previous},{role:'assistant',content:'好的。'}
  ]}).requestedEvidence;
  const earlier='若只在刷卡后才开门，能反推吗？';
  expect(task('按上一条规则，没开门一定没有刷卡吗？',earlier)).toBe('auto');
  expect(task('按前一个规则，能否推出结论？请核对官方文档。',earlier)).toBe('pages');
  expect(task('按后一个规则，能否判定？','请列出比赛规则。')).toBe('pages');
});
it('only requests independent totals for two alternatives',()=>{
  const rows=['原价150元，折后返现怎么办？','改成先返现呢？','哪种方案省钱，能省几元？'];
  expect(pairedPriceGuide(rows)).toContain('两行');
  expect(pairedPriceGuide(rows.slice(1))).toBeUndefined();
  expect(pairedPriceGuide(['三种选择',...rows])).toBeUndefined();
});
import {premiseEdge} from '../src/utils/site_assistant_turn_control.js';
it('binds the latest single implication in its stated direction only',()=>{
  const prior='若只在通电时才亮灯，能反推吗？';
  expect(premiseEdge(prior,'能从没亮灯推出断电吗？')?.entails).toEqual(['亮灯','通电']);
  expect(premiseEdge(prior,'改为只要通电就亮灯。')?.entails).toEqual(['通电','亮灯']);
  expect(premiseEdge(prior,'改为只有通电或有备用电池才亮灯。')).toBeUndefined();
  expect(premiseEdge(prior,'前一个规则呢？')).toBeUndefined();
});
it('authorizes complete discount ratios, never the trailing digit alone',()=>{
  for(const rate of ['六五折','六点五折','6.5折','65折']){
    const q='原价200元，按'+rate+'结算，多少元？';
    const d=decideTurn(deriveContract(q,[]),q);
    expect(renderExecution(d,'{{200*0.65}}元')).toBe('130元');
    expect(renderExecution(d,'{{200*0.5}}元')).toBeUndefined();
  }
});
import {implicationProjection} from '../src/utils/site_assistant_turn_control.js';
it('evaluates all admissible assignments rather than accepting the converse',()=>{
  const prior='只有光线强才闭合，能判定吗？';
  for(const [q,yes] of [['闭合就一定光线强吗？',true],['光线强就一定闭合吗？',false],
    ['未闭合就一定没有光线吗？',false],['未闭合就一定不光线强吗？',false],
    ['并非光线强就一定未闭合吗？',true]] as const)
    expect(implicationProjection([prior,q])?.value.startsWith(yes?'能。':'不能。')).toBe(true);
  expect(implicationProjection(['从刷卡推出到岗吗？','若只在到岗时才刷卡，这样能反推吗？'])?.value).toMatch(/^能/);
  for(const q of ['闭合就一定干燥吗？','闭合就一定光线强吗？请举例','按官方规则，闭合就一定光线强吗？'])
    expect(implicationProjection([prior,q])).toBeUndefined();
});
it('keeps bound references aligned across evidence and execution stages',()=>{
  const context='若只在风力强时才关门，这次能反推了吗？';
  expect(implicationProjection([context,'按后一个规则，没关门就一定没有风力吗？'])?.value).toMatch(/^不能/);
  expect(implicationProjection([context,'按网站规则，没关门就一定没有风力吗？'])).toBeUndefined();
});
