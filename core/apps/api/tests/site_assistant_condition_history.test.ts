import {impossibleCount} from '../src/utils/site_assistant_response_plan.js';
import {expect,it} from 'vitest';
import type {AssistantDurableInput} from '@cuberoot/shared/site-assistant';
import {calculationHistory} from '../src/utils/site_assistant_recovery.js';
import {rankedRows} from '../src/utils/site_assistant_measures.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {renderExecution,expressionTemplate} from '../src/utils/site_assistant_execution_plan.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {costProjection,cycleProjection,splitDuration} from '../src/utils/site_assistant_operand_ledger.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {conversationRuling} from '../src/utils/site_assistant_regulations.js';
import {assistantNavigationRequest} from '../src/utils/site_assistant_navigation.js';
import {publisherPage} from '../src/utils/site_assistant_public_document.js';
import {inverseMoveAnswer} from '../src/utils/site_assistant_moves.js';

const payload=(question:string):AssistantDurableInput=>({question,lang:'zh',thinking:'deep',timeZone:'Asia/Shanghai',history:[],provider:'bailian'});
const root={payload:payload('每件34元，买21件，包装费6元，总共多少？'),state:'completed',updates:[]};
const failure={payload:payload('把包装费改成8元'),state:'error',error:'timeout',updates:[],answer:'invented 100000'};
it('restores the same absolute correction on first execution and future replay without an error draft',()=>{
  const next=payload('总共多少？');
  const first=calculationHistory([root,failure],next);
  expect(first.question).toBe('把包装费改成8元。总共多少？');
  expect(first.completed).toEqual([root]);
  const again=calculationHistory([root,failure,{...root,payload:next}],payload('再把单价改为37元'));
  expect(again.completed.at(-1)?.payload.question).toBe(first.question);
  expect(JSON.stringify(again)).not.toContain('invented');
  expect(next.question).toBe('总共多少？');
});
it('isolates failures across topic, permission, ambiguous action, unit and stop boundaries',()=>{
  const next=payload('那总价呢？');
  for(const f of [{...failure,state:'stopped'},{...failure,error:'login_required'},
      {...failure,payload:payload('增加8元')},{...failure,payload:payload('重量改成8克')},
      {...failure,payload:payload('不要把包装费改成8元')},{...failure,payload:{...failure.payload,lang:'en' as const}}]){
    expect(calculationHistory([root,f],next).question).toBe(next.question);
  }
  expect(calculationHistory([root,failure],payload('新话题，运费怎么算？')).question).toBe('新话题，运费怎么算？');
});
it('projects row and rank independently without accepting partial tables',()=>{
  const source='登记顺序：丁第2名，青第3名，桔第1名。第一名是谁？';
  expect(rankedRows([source])?.value).toBe('桔');
  expect(rankedRows([source,'那第一行呢？'])?.value).toBe('丁');
  expect(rankedRows([source,'那第一行呢？','改问第三名'])?.value).toBe('青');
  expect(rankedRows([source.replace('第2名','第1名')])).toBeUndefined();
  expect(rankedRows([source,'交换两行后第三名？'])).toBeUndefined();
});
it('keeps the participant and tie rule independent from row positions',()=>{
  let state=practiceDialogueAnswer('小林 8、4、7、9、7，小江 9、4、8、7、9。用时少赢，平手打断，小林最长连胜几把？');
  for(const [q,n] of [['如果平手跳过呢，算同一人的最长连胜。','2'],['两人在表里上下换位置，看的还是小林。','2'],['沿用跳平，只改成小江的最长连胜。','1']]){
    state=practiceDialogueAnswer(q,state?.scope);
    expect(state?.answer,q).toBe(n);
  }
});
it('recovers harmless scalar wrapping while rejecting foreign values and units',()=>{
  const q='每本23元，7本要花多少钱？';
  const d=decideTurn(deriveContract(q,[]),q);
  expect(renderExecution(d,'{{23 * 7 元}}')).toBe('161元');
  expect(renderExecution(d,'{{23 * 7 秒}}')).toBeUndefined();
  expect(renderExecution(d,'{{25 * 7 元}}')).toBeUndefined();
});


it('keeps fixed costs and both reference states separate from a projection',()=>{
  const root='每箱36元，预订5箱，另有运费8元，应付多少钱？';
  const edits=[root,'又买2箱','每箱便宜5元'];
  expect(costProjection(edits)?.value).toBe('225元');
  expect(costProjection([...edits,'同最初相比多花多少？'])?.value).toBe('37元');
  expect(costProjection([...edits,'同上轮相比少花多少？'])?.value).toBe('35元');
  expect(costProjection([...edits,'再买2箱，免邮'])?.value).toBeUndefined();
  expect(costProjection([root,'单价减1元，数量改成3箱'])).toBeUndefined();
});
it('distinguishes intervals from event count and uses the original time as baseline',()=>{
  const root='09:03开始，四节课，每节11分钟，中间休息5分钟，几点下课？';
  const q=[root,'提前九分钟开始','取消最后一个课间'];
  expect(cycleProjection(q)?.value).toBe('09:48');
  expect(cycleProjection([...q,'比原定早几分钟？'])?.value).toBe('早14分钟');
});
it('rejects simultaneous mutually inconsistent edits and updates retained failures by index',()=>{
  const seed=resolveAo5('魔方计时8.55、7.71、7.31、9.16、8.47秒，Ao5去头尾后是多少？',[],'zh');
  expect(seed?.scope.inputs).toHaveLength(5);
  const edited=resolveAo5('把第四次设为DNF重算平均。',[],'zh',seed!.scope);
  expect(edited?.scope.inputs[3]).toBe('DNF');
  const both=resolveAo5('第二次再判为DNF，平均结果呢？',[],'zh',edited!.scope);
  expect(both?.answer).toContain('DNF');
  const restored=resolveAo5('保留第二次DNF，第四次恢复原成绩，新平均是几秒？',[],'zh',both!.scope);
  expect(restored?.scope.inputs).toEqual(['8.55','DNF','7.31','9.16','8.47']);
});
it('separates ordinary inspection, a replacement and a relative offset',()=>{
  const q='WCA普通三阶赛其他操作正常，观察16.09秒时开表怎么判？';
  const root=conversationRuling(q,[]);
  expect(root.current).toEqual({kind:'standard',times:[16.09]});
  expect(conversationRuling('提前到14.36秒，判罚有变化吗？',[{role:'user',content:q}]).current).toEqual({kind:'standard',times:[14.36]});
});
it('preserves allowlisted sources and differentiates a library from a trainer',()=>{
  const source='https://www.rfc-editor.org/rfc/rfc9110.html';
  expect(publisherPage('只发这份文档的官方网页链接即可。',source)).toBe(source);
  expect(publisherPage('只发这份文档的官方网页链接即可。','http://localhost')).toBeUndefined();
  expect(assistantNavigationRequest('想在本站找三阶OLL手顺库，直接给地址。',[],'zh')?.actions?.[0].href).toBe('/alg/3x3/oll');
});
it('reverses the checked product, with the underlying cube solver',async()=>{
  const q="给出三阶手顺 L2 F D' B 的逆串。";
  const first=await inverseMoveAnswer(q,'zh',new AbortController().signal);
  expect(first?.answer).toContain("B' D F' L2");
  const second=await inverseMoveAnswer('将刚生成的逆串本身视为输入，再取一次逆。','zh',new AbortController().signal,[{role:'user',content:q},{role:'assistant',content:first!.answer}]);
  expect(second?.answer).toContain("L2 F D' B");
});
it('recomputes totals from the unrounded cut source and the current segment count',()=>{
  const initial=['音频长6分05秒，先剪去25秒片头，还剩几秒？','片尾再裁掉40秒，均分六段，每段多长？'];
  expect(splitDuration(initial)?.value).toBe('50秒');
  const updated=[...initial,'只把段数改成五，其他保留。','各段增加8秒，合计多少秒？'];
  expect(splitDuration(updated)?.value).toBe('340秒');
  expect(splitDuration([...updated,'换成分秒'])?.value).toBe('5分40秒');
  expect(splitDuration([...initial,'均分七段'])).toBeUndefined();
  expect(splitDuration([...initial,'每段增加8秒，另一部分另外加3秒'])).toBeUndefined();
});
it('restores only identical measures and never treats a topic switch as a retry',()=>{
  const km={...root,payload:payload('前段10千米，后段20千米，共多少千米？')};
  expect(calculationHistory([km,{...failure,payload:payload('前段改成8米')}],payload('总共多少？')).question).toBe('总共多少？');
  expect(calculationHistory([root,failure],payload('那今天气温怎样？')).question).toBe('那今天气温怎样？');
});
it('transitions from index projection to runs without changing a strict boundary',()=>{
  let state=practiceDialogueAnswer('序列5.8、6.1、DNF、6.2、5.8、5.5秒，不超过6.2的原序号有哪些？');
  expect(state?.answer).toBe('1,2,4,5,6');
  for(const [q,n] of [['临界值不收了，哪些还在？','1,2,5,6'],['门槛提到6.3，沿用刚才的严格比较。','1,2,4,5,6'],['按当前条件，连续两把合格算一窗，共有几个可重叠窗口？','3']]){
    state=practiceDialogueAnswer(q,state?.scope);
    expect(state?.answer,q).toBe(n);
  }
});
it('carries the active overlap width through a threshold-only edit',()=>{
  let state=practiceDialogueAnswer('7、7、7、8、DNF、8、8、11、8秒，最多7秒算合格，连续两次一窗，可重叠，共多少窗？');
  expect(state?.answer).toBe('2');
  for(const [q,n] of [['只改门槛到8秒，边界照旧。','4'],['窗口要求连续三把之后有几个？','2'],['把这时每段起止把序和窗口数全列出，短段也要。','1-4:2,6-7:0,9-9:0']]){
    state=practiceDialogueAnswer(q,state?.scope);
    expect(state?.answer,q).toBe(n);
  }
});
it('excludes variable delivery charges and keeps count edits separate from a retained flat fee',()=>{
  const root='每盒水彩笔19元，先订4盒，运费一单9元，总价怎么算？';
  expect(costProjection([root,'数量改为5盒，运费不变。','每盒优惠3元','和最开始相比增加多少？'])?.value).toBe('4元');
  expect(costProjection([root.replace('运费一单','含运费')])).toBeUndefined();
});
it('retains singleton runs when switching from a count to a per-segment report',()=>{
  let state=practiceDialogueAnswer('用时9、8、8、DNF、7、8、9、7秒，低于9才行，连续两把算一窗，报重叠窗总数。');
  expect(state?.answer).toBe('2');
  for(const [q,n] of [['9秒也纳入，其他照旧。','5'],['窗宽改三，数量现在多少？','3'],['重新把9挡在外，报各达标段的首尾和各自窗口数。','2-3:0,5-6:0,8-8:0']]){
    state=practiceDialogueAnswer(q,state?.scope);
    expect(state?.answer,q).toBe(n);
  }
});
it('distinguishes negative signed differences from impossible counts',()=>{
  expect(impossibleCount('离满箱还差几件？','-15件')).toBe(true);
  expect(impossibleCount('按原顺序的净差几件？','-15件')).toBe(false);
  expect(impossibleCount('总共几件？','0')).toBe(false);
});
it('reuses the guarded evaluator for an unwrapped operation without accepting a claimed result',()=>{
  const q='每件12.50元，4件总价多少？';
  const d=decideTurn(deriveContract(q,[]),q);
  expect(renderExecution(d,expressionTemplate('12.5 * 4元')!)).toBe('50元');
  for(const raw of ['12.51 * 4元','12.5 * 4秒','12.5 * 4 = 50','50','12.5 * 4;process.exit()'])
    expect(renderExecution(d,expressionTemplate(raw)!)).toBeUndefined();
});
