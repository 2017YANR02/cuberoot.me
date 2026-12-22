import {expect,it} from 'vitest';
import {sampleState} from '../src/utils/site_assistant_sample_state.js';
import {draftBranch,documentIssues} from '../src/utils/site_assistant_task_scope.js';
import {dialogueFrame} from '../src/utils/site_assistant_dialogue_frame.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn,checkTurn} from '../src/utils/site_assistant_decision.js';
import {renderExecution} from '../src/utils/site_assistant_execution_plan.js';

const decide=(q:string)=>decideTurn(deriveContract(q,[]),q);
const calc=(q:string,formula:string)=>renderExecution(decideTurn(deriveContract(q,[]),q),formula);
const pair=(q:string)=>[{role:'user' as const,content:q},{role:'assistant' as const,content:'上一稿'}];

it('separates a scalar, a proportion and a pair of terms',()=>{
  expect(calc('要花12元买5本，单价多少？','{{ratio(12,5)}}元')).toBe('2.4元');
  expect(calc('12次中成功5次，失败率百分之几？','{{ratio(12-5,12)}}')).toBe('(175/3)%');
  expect(calc('25件有5件退货，退货率是多少？','{{ratio(5,25)}}')).toBe('20%');
  expect(calc('12与5的最简比','{{ratio(12,5)}}')).toBe('12:5');
  expect(calc('12与5的比值是几倍？','{{ratio(12,5)}}倍')).toBe('2.4倍');
});
it('verifies every literal even in compound quotients',()=>{
  const q='8、4、2、6求值';
  expect(calc(q,'{{ratio(8,4)-ratio(6,2)}}')).toBe('-1');
  expect(calc(q,'{{ratio(fraction(4,8),fraction(2,6))}}')).toBe('3:2');
  expect(calc(q,'{{ratio(8,4)+fraction(99,2)}}')).toBeUndefined();
  expect(calc(q,'{{ratio(8,4)+fraction(6,0)}}')).toBeUndefined();
  expect(calc(q,'{{fraction(8,4,2)}}')).toBeUndefined();
});
it('anchors the day and clock to the same checked calculation',()=>{
  expect(calc('从23:48运行12分钟会跨天吗，几点结束？','不跨天，{{time(23:48,12)}}。')).toBe('会跨天，次日00:00。');
  expect(calc('从23:48运行12分钟会跨天吗，几点结束？','跨天，{{time(23:48,34)}}。')).toBeUndefined();
});
it('recomputes removal positions without mutating prior versions',()=>{
  const state=sampleState(['计时8、20、14、6、15秒，求平均','最后一把改为5秒，重算','去头尾的平均呢？']);
  expect(state?.versions[0].dropOneEachEnd.positions).toEqual([4,2]);
  expect(state?.versions[1].dropOneEachEnd.positions).toEqual([5,2]);
  expect(state?.versions[1].dropOneEachEnd.sum).toBe(28);
  expect(state?.versions[1].originalOrder).toEqual([8,20,14,6,5]);
});
it('declines ambiguous rows, unsupported operations and mixed units',()=>{
  const q='数据2、8、8、7秒，平均是多少？';
  for(const edit of ['最大值改为9秒','把8改为4秒','将最后一项改成2分钟','去掉第一项','全部翻倍','把9改为2','重新排序'])expect(sampleState([q,edit])).toBeUndefined();
  const state=sampleState([q,'最小值提高4','如果四项都各减1，中位数变多少？']);
  expect(state?.versions.map(s=>s.median)).toEqual([7.5,7.5,6.5]);
});
it('keeps edits on the selected user document without invented details',()=>{
  const q='周六下午到南门集合，写个通知。';
  const f=draftBranch('按最新版翻成英文',[...pair(q),...pair('时间改为周一下午。')])!;
  expect(f.source).toBe(q);
  expect(f.changes).toEqual(['时间改为周一下午。']);
  expect(documentIssues(f,'Meet at the south gate on Monday afternoon.')).toEqual([]);
  expect(documentIssues(f,'Meet January 8 at 4:30 PM.')).toHaveLength(2);
  expect(draftBranch('去官网查询最新公告',pair(q))).toBeUndefined();
  expect(draftBranch('改成两份', [...pair(q),...pair('新问题，求周长')])).toBeUndefined();
});
it('preserves the referent of a relational aside only',()=>{
  const h=pair('冷玻璃外侧为什么形成水珠？');
  expect(dialogueFrame('顺便问，瓶壁结露也是同一种现象吗？',h)?.conditions).toHaveLength(1);
  expect(dialogueFrame('顺便问，光年是什么？',h)?.conditions).toHaveLength(0);
});
it('detects contradictory conclusions and missing comparison direction',()=>{
  expect(checkTurn(undefined,'可以同时成立吗？','可能。两个条件矛盾，所以不可能。',[])).not.toEqual([]);
  expect(checkTurn(undefined,'比以前多还是少？','差4件',[])).not.toEqual([]);
  expect(checkTurn(undefined,'比以前多还是少？','少4件',[])).toEqual([]);
});
it('calculates net angle without treating the repeat count as a move',async()=>{
  const {notationReadingAnswer:answer}=await import('../src/utils/site_assistant_notation_reading.js');
  expect(answer("只做一次 B2，和做两次 B' 一样吗？",[])).toContain('净效果相同');
  expect(answer("四阶里 U 和 Uw 一样吗？",[])).toBeUndefined();
  expect(answer("三阶里 D2 和 D' 是一个动作吗？各是多少度？",[])).toContain('逆时针90°');
  expect(answer('F 连做四遍会是什么效果？',[])).toContain('回到原位');
});
it('keeps a single instant across locations, days and elapsed time',async()=>{
  const {localClock}=await import('../src/utils/site_assistant_measures.js');
  const q=['丙地时间固定比丁地快2小时，丙地周一01:15时丁地是什么时候？'];
  expect(localClock(q)?.value).toBe('丁地周日23:15');
  q.push('再过30分钟，丁地星期几和时间呢？');
  expect(localClock(q)?.value).toBe('丁地周日23:45');
  expect(localClock([...q,'再等30分钟，换报丙地时间和星期。'])?.value).toBe('丙地周一02:15');
  expect(localClock([...q,'同一时刻换报乙地。'])).toBeUndefined();
  expect(localClock(['从23:40开始工作25分钟，会跨天吗？报结束时刻。'])?.value).toBe('会跨天，次日00:05。');
  expect(localClock(['从23:40开始工作25分钟，期间暂停3分钟，会跨天吗？报结束时刻。'])).toBeUndefined();
});
it('uses the same capacity after a change for occupancy and slack',async()=>{
  const {replayMeasures}=await import('../src/utils/site_assistant_measures.js');
  const requests=['有86枚棋子，每盒装10枚，要几盒？','每盒容量提高到12枚，报盒数。','末盒实际装了多少枚？'];
  const d={...decide(requests[0]),quantitative:true,selfContained:true,requests};
  expect(replayMeasures(d)?.value).toBe('2');
  expect(replayMeasures({...d,requests:[...requests,'装满还要几枚？']})?.value).toBe('10');
});
it('resolves a revision as local only after a relevant quantity edit',async()=>{
  const {understandTurn}=await import('../src/utils/site_assistant_contract.js');
  const q='按最新状态算总共几米？';
  expect(understandTurn(q,'再增加两圈。').bounded).toBe(true);
  expect(understandTurn(q).bounded).toBe(false);
  expect(understandTurn(q,'官网记录多了两圈。').bounded).toBe(false);
  expect(understandTurn('按最新状态算总共几米？请附来源','再增加两圈。').bounded).toBe(false);
});
it('rejects invalid rational simplification in plain and TeX answers',()=>{
  const q='袋中有8个球，红球有4个，抽到红球的概率是多少？';
  const d={...decide(q),quantitative:true};
  expect(checkTurn(d,q,'计算：4 ÷ 8 = 1/3。',[])).not.toEqual([]);
  expect(checkTurn(d,q,'计算：$\\frac{4}{8} = \\frac{1}{3}$。',[])).not.toEqual([]);
  expect(checkTurn(d,q,'计算：4 ÷ 8 = 1/2。',[])).toEqual([]);
});
it('tracks adjusted factors in execution order including a zero net change',async()=>{
  const {rateChanges}=await import('../src/utils/site_assistant_balances.js');
  const seed='标价200元先涨20%再降10%，价格多少元？';
  expect(rateChanges([seed,'第一步改成涨10%，第二步不变','原价作基准，降幅多少？'])?.value).toBe('降低1%');
  expect(rateChanges([seed,'第二步改成涨20%'])).toBeUndefined();
  expect(rateChanges(['标价80元先涨25%再降20%，价格多少元？','比原价高百分之几？'])?.value).toBe('不变，0%');
});
it('only projects one unambiguous measurement after a revision',async()=>{
  const {sampleProjection}=await import('../src/utils/site_assistant_sample_state.js');
  const q=['用时10、12、13、11、15秒，去头尾平均是多少？','最后一把改成8秒，重新去头尾再算。'];
  const state=sampleState(q)!;
  expect(sampleProjection(q,state)).toBe('11秒');
  expect(sampleProjection([...q,'被排除的是第几把？'],state)).toBe('最小值在第5把，最大值在第3把。');
  expect(sampleProjection([...q,'给出去头尾平均以及总数'],state)).toBeUndefined();
  expect(sampleState(['计时1、2、3秒和DNF，平均是多少？'])).toBeUndefined();
});
it('preserves Chinese count operands and changing focal subjects',async()=>{
  const {expressionInput}=await import('../src/utils/site_assistant_execution_plan.js');
  const a=['甲做了八题，乙做了十题，平均几题？','乙有几题？'];
  expect(expressionInput(a).focus).toBe('乙');
  expect(expressionInput([...a,'甲呢？']).focus).toBe('甲');
  expect(expressionInput([...a,'甲比乙少多少题？']).focus).toBeUndefined();
  expect(expressionInput(a).numbers.map(Number)).toEqual(expect.arrayContaining([8,10]));
});
it('keeps accumulated universal premises separate from questions and official rules',async()=>{
  const {interpretAssistantTask}=await import('../src/utils/site_assistant_routing.js');
  const root='入库的货品全都有标签。有标签能认定已入库吗？';
  const next='增加规定，有标签的一律登记，入库的会登记吗？';
  const history=[...pair(root),...pair(next)];
  const interpret=(question:string)=>interpretAssistantTask({question,lang:'zh',history,timeZone:'Asia/Shanghai',instructions:[question],hasImages:false,explicitContext:false});
  const t=interpret('一件物品没登记，按两条规则能排除入库吗？');
  expect(t.requestedEvidence).toBe('auto');
  expect(t.decision?.premises).toEqual(['入库的货品全都有标签','有标签的一律登记']);
  expect(interpret('按两条规则能排除吗？请查 WCA 官方规则原文。').requestedEvidence).not.toBe('auto');
  expect(checkTurn(undefined,'可能吗？','可能。等等，让我重新推导。最终答案：不可能。',[]).length).toBeGreaterThan(0);
});
it('keeps only selected summary fields when comparing adjacent snapshots',async()=>{
  const {sampleProjection}=await import('../src/utils/site_assistant_sample_state.js');
  const q=['样本2、3、4、8、12，求平均数和中位数','只把最大数提高3，哪一项不变？'];
  expect(sampleProjection(q,sampleState(q)!)).toBe('中位数没变，平均数增大。');
});
