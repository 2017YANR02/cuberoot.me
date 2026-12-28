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

import {recoverAttemptEdits} from '../src/utils/site_assistant_recovery.js';
import type {AssistantContext} from '../src/utils/site_assistant_context.js';
it('replays only a complete chain of compatible absolute attempt corrections after service failures',()=>{
  const input=(question:string):AssistantDurableInput=>({lang:'zh',question,history:[]});
  const parent={state:'completed',payload:input('求五把平均'),updates:[]};
  const failed={state:'error',error:'timeout',payload:input('第二把改成8.22'),updates:[]};
  const prior={queryScope:{kind:'ao5',original:['7','8','9','10','11'],inputs:['7','8','9','10','11']}} as AssistantContext;
  const current=input('第四把改成10.33');
  const replay=(row=failed,q=current)=>recoverAttemptEdits([parent,row],q,prior);
  expect(replay()?.queryScope).toMatchObject({inputs:['7','8.22','9','10','11']});
  expect(replay({...failed,state:'cancelled'})).toBe(prior);
  expect(replay({...failed,payload:input('如果第二把改成8.22')})).toBe(prior);
  expect(replay(failed,input('重新查询我的地址'))).toBe(prior);
  expect(prior.queryScope).toMatchObject({inputs:['7','8','9','10','11']});
});

import {arrivalState,departureState} from '../src/utils/site_assistant_revision_state.js';
it('preserves which end of a trip is known when applying a delay',()=>{
  const root='我原计划下午4点20出发，路程45分钟，预计几点到达？';
  expect(departureState([root])).toBeUndefined();
  expect(arrivalState([root])?.arrival).toBe('17:05');
  expect(arrivalState([root,'出发晚12分钟，其他条件不变，几点到？'])?.arrival).toBe('17:17');
  expect(arrivalState([root,'改成提前15分钟出发，车程现在60分钟，几点到？'])).toBeUndefined();
  expect(arrivalState(['晚上11点40出门，车程40分钟，几点到？'])).toBeUndefined();
});
it('updates the original timed position when a judging result changes',()=>{
  const base=resolveAo5('求Ao5：9.84、8.27、11.95、9.55、10.26秒',[],'zh')!.scope;
  const first=resolveAo5('要是第1把改判 DNF，平均还剩多少',[],'zh',base)!;
  expect(first.scope.inputs).toEqual(['DNF','8.27','11.95','9.55','10.26']);
  const second=resolveAo5('第3把也没完成，这组现在的 Ao5？',[],'zh',first.scope)!;
  expect(second.scope.inputs).toEqual(['DNF','8.27','DNF','9.55','10.26']);
  expect(second.answer).toContain('DNF');
  expect(second.scope.original).toEqual(base.inputs);
});

import {quantityProjection} from '../src/utils/site_assistant_quantity_projection.js';
it('applies named durations as absolute assignments, changes and filtered totals',()=>{
  const rows=['我用7分钟练十字，13分钟练F2L，最后5分钟录视频，合起来多久？',
    '把十字调整到11分钟，其它照旧，总时长呢','录视频不算训练了，训练净用时还有几分钟？','只把 F2L 延长三分钟，再算净时长'];
  for(const [i,minutes] of [25,29,24,27].entries())
    expect(quantityProjection(rows.slice(0,i+1))?.state.minutes).toBe(minutes);
  expect(quantityProjection([...rows,'把复盘调整到3分钟，再算净时长'])).toBeUndefined();
  expect(quantityProjection([...rows,'只把F2L延长5分钟，其他翻倍，再算净时长'])).toBeUndefined();
});

it('keeps timed attempts for a prefix or suffix operator and accepts a recorded verdict',()=>{
  for(const question of ['请算一下本轮五次去尾平均，时间为10.82、10.03、7.60、8.44、9.41秒',
    '五把练习成绩是10.82、10.03、7.60、8.44、9.41秒，给出Ao5']){
    const base=resolveAo5(question,[],'zh')!;
    expect(base?.answer).toContain('9.29');
    const next=resolveAo5('请把第三把改为8.61秒，新的平均是多少',[],'zh',base.scope)!;
    expect(next?.answer).toContain('9.35');
    expect(resolveAo5('将第五把记为DNF，新的平均是多少？',[],'zh',next.scope)?.scope.inputs)
      .toEqual(['10.82','10.03','8.61','8.44','DNF']);
  }
});
it('keeps exclusion active after a later duration edit',()=>{
  const series=['练习计划先热身6分钟，再练习F2L 14分钟，最后复盘8分钟，总计多久？',
    '将热身改为9分钟，其他不变，总时长多少分钟','复盘不计入训练，净用时多久？','把F2L缩短两分钟，再算训练净时长'];
  expect(series.map((_,i)=>quantityProjection(series.slice(0,i+1))?.state.minutes)).toEqual([28,31,23,21]);
});

it('separates entrants from transfers and carries both sides into a fraction',()=>{
  const series=['一个魔方社团有18人参加练习，其中7个人用白底，其余都用黄底。黄底人数多少？',
    '另有3个新人加入，全部是黄底，现在总人数是多少','如果白底的两个人改用黄底，现在黄底几人？','按这个新条件，白底占总人数的几分之几？'];
  expect(series.map((_,i)=>quantityProjection(series.slice(0,i+1))?.value)).toEqual(['11 人。','21 人。','16 人。','5/21']);
  expect(quantityProjection([series[0],'若白底的8个人改用黄底，现在黄底几人？'])).toBeUndefined();
  expect(quantityProjection([series[0],'若绿底的1个人改用黄底，现在黄底几人？'])).toBeUndefined();
});
import {inferenceBasis} from '../src/utils/site_assistant_inference_basis.js';
import {replayReduction} from '../src/utils/site_assistant_bound_turn.js';
it('keeps practice comparisons separate from piece counts and resolves matching aliases to a link',()=>{
  expect(inferenceBasis(['怎样用一组小实验比较两种F2L练法？简短一点'])?.domain).not.toBe('composition');
  expect(inferenceBasis(['F2L 一共有几组角棱对？'])?.domain).toBe('composition');
  expect(assistantNavigationRequest('想在本站练公式，有没有公式训练的入口？',[],'zh')).toMatchObject({
    navigation:'link',actions:[{href:'/alg-trainers'}]
  });
});
it('binds a subtotal to the categories requested by the user even if a previous reply is wrong',()=>{
  const history=['三阶在完全复原时有几个颜色中心块？','角块有几个？只答阿拉伯数字','棱块的数量也只报数字']
    .flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'999'}]);
  expect(replayReduction(history,'不包括中心块，上述两类一共有几块？')?.answer).toBe('20 块。');
  expect(replayReduction(history,'不包括中心块，上述三类一共有几块？')).toBeUndefined();
});
import {executionRead} from '../src/utils/site_assistant_bound_turn.js';
import {stageComparison} from '../src/utils/site_assistant_lesson_state.js';
it('applies counts in the selected layer, validates clock shifts and discards the correct two extremes',()=>{
  const start='标准三阶魔方的顶层有几个角块？数字即可。';
  const end='把这两类顶层块相加有几个？';
  expect(quantityProjection([start,'顶层的棱块也只报数字',end])?.state.total).toBe(8);
  expect(quantityProjection([start,'底层的棱块也只报数字',end])).toBeUndefined();
  expect(quantityProjection(['周日下午3点半往后推85分钟是几点？'])?.value).toBe('16:55');
  expect(quantityProjection(['00:10提前25分钟是几点？'])?.value).toBe('前一天23:45');
  expect(quantityProjection(['下午19:00提前25分钟是几点？'])).toBeUndefined();
  const q='五次去掉最快最慢的平均中，有一次 DNF，另外四次都有成绩，剔除的是哪两项？';
  expect(executionRead([],q,[q])?.proof?.answer).toContain('最快');
  expect(executionRead([],q.replace('一次','两次'),[])?.proof).toBeUndefined();
});
it('checks the scope of a proposed protocol and respects constraints outside its design',()=>{
  const q='想比较两种 PLL 练习方法，怎样做一次公平的小实验？用两句说明。';
  expect(stageComparison(q,[])?.answer).toContain('配对');
  expect(stageComparison('为了减小熟悉顺序的影响，测试顺序怎么安排？',[q])?.answer).toContain('随机');
  expect(stageComparison(q+'每人只能试一次。',[])).toBeUndefined();
  expect(stageComparison('如果两种PLL练法都不好，怎么办？',[])).toBeUndefined();
});

import {exampleRanges} from '../src/utils/site_assistant_learning_frame.js';
import {assistantPlanShape} from '../src/utils/site_assistant_plan.js';
it('keeps the preceding example when measuring its ranges',()=>{
  const compute=(content:string)=>exampleRanges('刚才例子中两组的极差分别是多少？',[
    {role:'user',content:'举例说明平均数相同不表示稳定性相同'},{role:'assistant',content}]);
  expect(compute('第一组 (5,6,7)，第二组 (1,6,11)。')?.context.arrays).toEqual([[5,6,7],[1,6,11]]);
  expect(compute('A组为6、7、8，B组为2、7、12。')?.answer).toContain('B组为 10');
  expect(compute('A组为6、7、8.3，B组为2、7、12。')).toBeUndefined();
  expect(compute('A组为6、7、8，只有一组。')).toBeUndefined();
});
it('separates elapsed readings, additive penalties and strict thresholds',()=>{
  for(const [time,result] of [['57.82','小于'],['58.00','等于'],['58.01','大于']]){
    const rows=['单次计时器显示0:'+time+'，请换成毫秒','沿用该读数，以秒为单位是多少？','如果判罚加两秒，最后是多少秒？'];
    expect(quantityProjection([...rows,'那会超过一分钟吗？'])?.value).toContain(result);
    expect(quantityProjection([...rows,'如果取消加罚，会超过一分钟吗？'])).toBeUndefined();
  }
});
it('keeps a fixed population and changes representation after edits',()=>{
  const rows=['一个班有32人，8人报名魔方社，占全班人数的百分之几？','再有4位同班同学报名，现在报名比例是多少？','之后有两位报名的学生退出，目前报名人数还有几人？'];
  expect(quantityProjection(rows)?.value).toBe('10 人。');
  expect(quantityProjection([...rows,'剩下的报名人数占全班多少，写成最简分数？'])?.value).toBe('5/16。');
  expect(quantityProjection([...rows,'再有25人报名，现在报名比例是多少？'])).toBeUndefined();
  expect(quantityProjection([...rows,'又有两位学生转学，现在报名比例是多少？'])).toBeUndefined();
});
it('distinguishes reported activity durations and Ao5 exclusions from requests for a plan',()=>{
  const first='我练了7分钟十字，11分钟慢拧，最后8分钟复盘，合计是多少分钟？';
  expect(assistantPlanShape(first)).toBeUndefined();
  expect(quantityProjection([first])?.value).toContain('26');
  expect(executionRead([],'对一组五次平均来说，只有一次DNF时，去掉它之外还应去掉哪一把？',[])?.proof?.answer).toContain('最快');
});
it('recomputes both extremes when a discarded attempt becomes invalid',()=>{
  const a=resolveAo5('五次用时分别为13.61、11.14、10.03、12.22、15.16秒，问Ao5是多少？',[],'zh')!;
  expect(a?.answer).toContain('12.32');
  const b=resolveAo5('把第5次更正为11.80秒，平均成绩变成多少？',[],'zh',a.scope)!;
  expect(b?.answer).toContain('11.72');
  const c=resolveAo5('在此基础上第3次改为DNF，新的平均成绩？',[],'zh',b.scope)!;
  expect(c?.answer).toContain('12.54');
  expect(c.scope.inputs).toEqual(['13.61','11.14','DNF','12.22','11.80']);
  const d=resolveAo5('如果第2次也改成DNF，这组平均还有效吗？',[],'zh',c.scope);
  expect(d?.scope.inputs).toEqual(['13.61','DNF','DNF','12.22','11.80']);
  expect(d?.answer).toContain('DNF');
});
it('does not interpret a requested revision as a read just because it retains a mentioned field',()=>{
  const source='翻译成英文，只给译文。“周二下午我们在图书馆学习。”';
  const rows=[source,'把地点改为咖啡馆，还是英文','把时间改为周四上午，保留上一条提到的地点，继续用英文'];
  const result=executionRead([{role:'user',content:source},{role:'assistant',content:'We study in the library on Tuesday afternoon.'},
    {role:'user',content:rows[1]},{role:'assistant',content:'We study at the café on Tuesday afternoon.'}],rows[2],rows);
  expect(result?.publication?.context.operation).not.toBe('inspect');
});
it('maps an explicit destination followed by a link request to the general trainer',()=>{
  expect(assistantNavigationRequest('我想进入站内公式训练器，发我入口',[],'zh')).toMatchObject({
    navigation:'link',actions:[{href:'/alg-trainers'}]});
});
it('retains preceding purchases and distinguishes tender from another item',()=>{
  const items=['我今天买了15支笔，每支4元，结账是多少钱？','另加3本单价为9元的本子，按原价现在要付多少？'];
  expect(quantityProjection(items)?.value).toBe('87 元。');
  expect(quantityProjection([...items,'给店员一张百元钞票，应该找回多少元？'])?.value).toBe('13 元。');
  expect(quantityProjection([...items,'给店员50元，应找回多少元？'])).toBeUndefined();
  expect(quantityProjection([...items,'另加运费，找零多少？'])).toBeUndefined();
});
it('does not subtract a future random draw from a known balance',()=>{
  const history=[{role:'user' as const,content:'一个盒子里有4个白球和6个蓝球，随机取出一个是蓝球的概率是多少？'},
    {role:'assistant' as const,content:'60%'}];
  const q='第一次确实拿到了一个蓝球，不放回，再抽一个，抽到蓝球的概率用分数表示。';
  expect(replayReduction(history,q)?.answer).toBe('5/9');
  expect(replayReduction(history,q.replace('不放回','又放回'))).toBeUndefined();
});
import {glossaryTranslation,glossaryFieldAnswer} from '../src/utils/site_assistant_tools.js';
it('reads both directions of an explicit term only from a unique verified entry',()=>{
  const entry={headZh:'换手',headEn:'Regrip',sourceId:'wiki:2'};
  const source={id:'wiki:2',read:true,title:'换手',href:'/wiki'};
  const q='把“换手”这个魔方指法术语翻译为英语';
  const answer=(entries=[entry],read=true)=>glossaryFieldAnswer(q,'换手',{evidence:{entries},sources:[{...source,read}],artifacts:[]},'zh');
  expect(glossaryTranslation(q)).toEqual({term:'换手',english:true});
  expect(glossaryTranslation('把“换手”翻译成英语，并说明原因')).toBeUndefined();
  expect(answer()?.answer).toBe('Regrip [[wiki:2]]');
  expect(answer([entry,entry])).toBeUndefined();
  expect(answer([entry],false)).toBeUndefined();
  expect(glossaryFieldAnswer('将“Regrip”这个魔方术语翻译成中文','Regrip',
    {evidence:{entries:[entry]},sources:[source],artifacts:[]},'zh')?.answer).toBe('换手 [[wiki:2]]');
});
import {cumulativePractice} from '../src/utils/site_assistant_learning_frame.js';
it('keeps the original denominator of a cumulative comparison across consecutive edits only',()=>{
  const first='共做30次练习，其中6次失败，求成功比例。';
  const next='又练了10次，全部成功，合并后成功率多少？';
  const q='和第一阶段相比，整体成功率提高几个百分点？';
  expect(cumulativePractice([first,next],q)?.context.prior).toEqual([first,next]);
  expect(cumulativePractice([first,'新问题，请写一封信',next],q)).toBeUndefined();
  expect(cumulativePractice([first,next],'帮我查一下网站的成功率')).toBeUndefined();
  expect(cumulativePractice(['连续四天每天练20次','第二天少做6次','第五天做了16次'],'要让五天平均每天20次，还差几次？')?.context.prior).toHaveLength(3);
});
import {suppliedAverageAnswer} from '../src/utils/site_assistant_calculation.js';
it('counts surface stickers rather than physical parts and declines inconsistent totals',()=>{
  const count=(q:string)=>executionRead([],q,[q])?.proof?.answer;
  expect(count('三阶的十二个棱块一共有多少张贴纸？')).toContain('24');
  expect(count('普通三阶魔方六个面一共有几张贴纸，中心也算在内。')).toContain('54');
  expect(count('四阶的棱块一共多少张贴纸？')).toContain('48');
  expect(count('四阶的十二个棱块一共多少张贴纸？')).toBeUndefined();
  expect(count('普通三阶角块有多少张贴纸掉了？')).toBeUndefined();
  expect(suppliedAverageAnswer('三次成绩依次16.2、16.6、16.4秒，求普通算术平均。','zh')).toContain('16.4');
});
it('keeps sufficiency questions outside training plans and translates the selected draft',()=>{
  expect(assistantPlanShape('两个训练小组的学生水平差异很大，可以只凭结课成绩评价课程优劣吗？')).toBeUndefined();
  const request='现在把时间改为今天晚上，仍用英文，地点不变。';
  const answer='I will go running on the playground tonight.';
  const q='再翻译回中文，时间和运动项目都保留。';
  expect(executionRead([{role:'user',content:request},{role:'assistant',content:answer}],q,[request,q])?.publication?.context)
    .toMatchObject({operation:'transform',source:answer,target:'中文'});
});
import {timeAllowance} from '../src/utils/site_assistant_learning_frame.js';
it('retains an opening allowance across actual outlays and a prospective division',()=>{
  const rows=['我预留了1小时，先花20分钟。','又花10分钟整理。','如果把剩下时间均分为三段，每段多少分钟？'];
  expect(timeAllowance(rows.slice(0,2),rows[2])?.context.prior).toEqual(rows.slice(0,2));
  expect(timeAllowance(rows,'每一段少一分钟，合计占用多少时间？')?.context.prior).toEqual(rows);
  expect(timeAllowance([...rows,'换个话题'],'现在还剩几分钟？')).toBeUndefined();
});

it('retains corrected times across views and rejects unrelated samples or filters',()=>{
  const times=['今天这三次计时为12秒、19秒、29秒，请给出中位数。',
    '把29秒这条改成17秒，三次算术平均是多少秒？'];
  const range='以上三把修正后，这三条计时的最大值与最小值之差为几秒？';
  expect(quantityProjection([...times,range])?.value).toBe('7 秒。');
  expect(quantityProjection([...times,range,'依照刚改过的一组计时，三项用时的中位数是几秒？'])?.value).toBe('17 秒。');
  for(const scope of ['修改后的这组数据','更改完的该组记录','修正后的那组时间']){
    expect(quantityProjection([...times,'按'+scope+'，这组记录的极差值是多少秒？'])?.value).toBe('7 秒。');
  }
  for(const subject of ['以上四把修正后','仅看最快的两把','忽略刚才的修正','按原成绩','换成另一组计时'])
    expect(quantityProjection([...times,subject+'，三条成绩的极差为几秒？'])).toBeUndefined();
});
