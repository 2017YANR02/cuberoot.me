import {it,expect} from 'vitest';
import {activeBranch,fieldRollback} from '../src/utils/site_assistant_branch.js';
import {deriveContract,understandTurn} from '../src/utils/site_assistant_contract.js';
import {hypotheticalInference} from '../src/utils/site_assistant_inference.js';
const seed='做9份每份32克，总量多少？';
const history=[seed,'改成13份。','每份增加6克。'].flatMap(content=>[
  {role:'user' as const,content},{role:'assistant' as const,content:'已算完。'}]);
it('retains intervening changes for a field restore but prunes a full rollback',()=>{
  const edit='恢复最初的份数，单份重量保持不变。';
  expect(fieldRollback(edit)).toBe(true);
  expect(deriveContract(edit,history).versions?.selectedRequests).toEqual([seed,'改成13份。','每份增加6克。']);
  const rows=[seed,'改成13份。','每份增加6克。',edit];
  expect(activeBranch(rows,x=>x)).toEqual(rows);
  expect(activeBranch([...rows,'恢复第一版'],x=>x)).toEqual([seed]);
});
it('separates the premise of a logical test from a live lookup',()=>{
  const q='仅凭草坪湿了能推断今天下雨吗？请举反例。';
  expect(hypotheticalInference(q)).toBe(true);
  expect(understandTurn(q).bounded).toBe(true);
  expect(understandTurn(q+'同时查一下今天的气象记录。').bounded).toBe(false);
});

import {revisionJournal} from '../src/utils/site_assistant_revision_state.js';
it('tracks replacements independently and does not guess between duplicate units',()=>{
  const edits=['每天7页读11天','天数改为15天','速度改成9页','天数换成8天'];
  expect(revisionJournal(edits).bindings).toEqual([
    {unit:'页',original:'7',current:'9',turn:3},{unit:'天',original:'11',current:'8',turn:4}]);
  expect(revisionJournal([...edits,'另外增加3天']).bindings).toEqual([]);
  expect(revisionJournal(['第一天7页第二天9页','改成21页']).bindings).toEqual([]);
});

import {repeatedDuration} from '../src/utils/site_assistant_operand_ledger.js';
it('recomputes gaps from the effective count and keeps the original time units separate',()=>{
  const source='共3节，每节2分钟，课间休息18秒，总共多少秒？';
  for(let n=1;n<32;n++){
    const edits=[source,'每节改成63秒','改为'+n+'节','间隔换成16秒'];
    let seconds=0;
    for(let i=0;i<n;i++)seconds+=(i?16:0)+63;
    expect(repeatedDuration(edits)?.value).toBe(seconds+'秒');
    expect(repeatedDuration([...edits,'用分秒表示'])?.value).toBe(Math.floor(seconds/60)+'分'+seconds%60+'秒');
  }
  expect(repeatedDuration([source,'最后也休息'])).toBeUndefined();
  expect(repeatedDuration([source,'改成14秒'])).toBeUndefined();
});

import {premiseBrief} from '../src/utils/site_assistant_response_plan.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
it('isolates the verified premise route from a live or unresolved request',()=>{
  const brief=(q:string,hasHistory=false)=>premiseBrief(decideTurn(deriveContract(q,[]),q),hasHistory);
  const q='仅凭草坪湿了能推断今天下雨吗？请举反例。';
  expect(brief(q)?.question).toBe(q);
  expect(brief(q,true)).toBeUndefined();
  expect(brief(q+'同时查一下今天的气象记录。')).toBeUndefined();
});

import {unequalChain} from '../src/utils/site_assistant_decision.js';
it('checks numeric chains with a label or trailing unit without stripping intermediate units',()=>{
  expect(unequalChain('合计 9×13=126份。')).toBe(true);
  expect(unequalChain('通过率36/50=80%。')).toBe(true);
  expect(unequalChain('通过率36/50=72%。')).toBe(false);
  expect(unequalChain('合计 2小时=120分钟。')).toBe(false);
  expect(unequalChain('约为 10/3=3.33元。')).toBe(false);
});

it('preserves the final display unit after changing a repeated activity',()=>{
  expect(repeatedDuration(['共8场，每场75秒，场间只休息20秒。','改成5场，给我分钟和秒。'])?.value).toBe('7分35秒');
});

import {scenarioBrief} from '../src/utils/site_assistant_response_plan.js';
it('does not need an explicit topic matcher for supplied scenarios and rejects external anchors',()=>{
  const q='圆盘上有六个孔，封住其中一半后还有多少个？';
  const d=decideTurn(deriveContract(q,[]),q);
  expect(scenarioBrief(d,[q],false)?.question).toBe(q);
  expect(scenarioBrief(d,['联网查询当地天气。',q],true)).toBeUndefined();
  expect(scenarioBrief(d,[q],true)).toBeUndefined();
});
import {thresholdDecision} from '../src/utils/site_assistant_dimension_projection.js';
import {comparisonError,incompatibleConclusion} from '../src/utils/site_assistant_turn_brief.js';
it('updates the bound or the measurement separately without rounding',()=>{
  const turns=['要求少于14秒，刚好14秒合格吗？','改为不超过14秒再判。','14.05秒能过吗？'];
  expect(thresholdDecision(turns)?.state.valid).toBe(false);
  expect(thresholdDecision([...turns,'门槛改为14.05秒，沿用等号。'])?.state.valid).toBe(true);
  expect(thresholdDecision([...turns,'门槛改为14.05分钟，沿用等号。'])).toBeUndefined();
  expect(thresholdDecision([...turns,'门槛改为14.05秒，去掉等号。'])).toBeUndefined();
});
it('validates signed relations and scalar summaries',()=>{
  expect(comparisonError('8.6米超过了9米。')).toBe(true);
  expect(comparisonError('8.6米不超过8.6米。')).toBe(false);
  expect(comparisonError('8.6米不低于9米。')).toBe(true);
  expect(incompatibleConclusion('7毫升。剩余量为20−6=14毫升。')).toBe(true);
  expect(incompatibleConclusion('7毫升。验算 7+5=12毫升。')).toBe(false);
});
import {faceMetric} from '../src/utils/site_assistant_moves.js';
it('reuses invariant metrics only across known transformations',()=>{
  const q=["给 F2 B U' R2 D2 求逆","逆公式再求逆","按 HTM 数几步？"];
  expect(faceMetric(q)?.state.count).toBe(5);
  expect(faceMetric([...q,'QTM 呢？'])?.state.count).toBe(8);
  expect(faceMetric([...q,'合并相邻步骤','QTM 呢？'])).toBeUndefined();
  expect(faceMetric(['R M U 按 HTM 数几步？'])).toBeUndefined();
  expect(faceMetric(['R R 按 HTM 和 QTM 分别算几步？'])).toBeUndefined();
});
import {facePowers,faceSequence} from '../src/utils/site_assistant_notation_reading.js';
import {learningView} from '../src/utils/site_assistant_navigation.js';
it('separates a playback destination from a solver and replays only the requested face',()=>{
  expect(learningView('打开能逐步播放手顺的入口',[])).toBe('/sim');
  expect(learningView('打开自动求解公式和逐步演示的入口',[])).not.toBe('/sim');
  expect(facePowers("F 和 F' 分别从哪面看方向？")).toContain('逆时针');
  const ops=["正对前面时连做三次 F' 等于哪一步？"];
  expect(faceSequence(ops)).toBe('F');
  expect(faceSequence([...ops,"再转一次 F' 的最终效果？"])).toContain('空序列');
  expect(faceSequence([...ops,"再转一次 B 的最终效果？"])).toBeUndefined();
});
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
it('keeps the last result shape separate from eligibility and width',()=>{
  const a=practiceDialogueAnswer('连续成绩7、8、7、DNF、6、6、7秒，低于8秒连续两把算一窗，允许重叠，总共有几窗？');
  expect(a?.answer).toBe('2');
  const b=practiceDialogueAnswer('加回等号，宽度不变。',a?.scope);
  expect(b?.answer).toBe('4');
  const c=practiceDialogueAnswer('每三把就算一窗，按段列出起止和窗数。',b?.scope);
  expect(c?.answer).toBe('1-3:1,5-7:1');
  expect(practiceDialogueAnswer('改成不含八秒，所有段都列上。',c?.scope)?.answer).toBe('1-1:0,3-3:0,5-7:1');
});
it('models separately paid breaks and final handoff',()=>{
  const root='每组练习50秒，组间换人12秒，练习5组，共多久？';
  expect(repeatedDuration([root])?.value).toBe('298秒');
  expect(repeatedDuration([root,'最后也留一次换人。'])?.value).toBe('310秒');
});
it('does not destroy the tie policy when temporarily displaying a different metric',()=>{
  const a=practiceDialogueAnswer('小蓝为5、6、5、7，小绿为6、6、7、6，平局打断，小蓝最长连胜几把？');
  expect(a?.answer).toBe('1');
  const b=practiceDialogueAnswer('平局跳过，小蓝呢？',a?.scope);
  expect(b?.answer).toBe('2');
  const c=practiceDialogueAnswer('小绿总耗时减小蓝总耗时',b?.scope);
  expect(c?.answer).toBe('2');
  expect(practiceDialogueAnswer('回到连胜，只看小蓝。',c?.scope)?.answer).toBe('2');
});
import {quantityEdits} from '../src/utils/site_assistant_revision_state.js';
import {impossibleCount} from '../src/utils/site_assistant_response_plan.js';
import {assistantNavigationRequest} from '../src/utils/site_assistant_navigation.js';
it('annotates independent operators rather than labelling the whole turn as replacement',()=>{
  expect(quantityEdits('备料缩到18分钟，烹饪延长9分钟，开工顺延一刻钟。')).toEqual([
    {subject:'备料',action:'set',amount:'18分钟'},{subject:'烹饪',action:'add',amount:'9分钟'},
    {subject:'开工',action:'add',amount:'15分钟'}]);
  expect(quantityEdits('不要把时间改为20分钟。')).toEqual([]);
  expect(impossibleCount('总共几件？','3.51件')).toBe(true);
  expect(impossibleCount('平均几件？','3.51件')).toBe(false);
  expect(assistantNavigationRequest('本站词典链接在哪儿？',[],'zh')?.actions?.[0].href).toBe('/wiki');
});
import {scheduleProjection} from '../src/utils/site_assistant_revision_state.js';
it('applies multiple edits atomically to ordered named durations and anchored start times',()=>{
  const base='参观从9点05开始，先介绍15分钟再体验40分钟再提问10分钟，几点结束？';
  const edits=['体验缩到24分钟，提问延长6分钟，重报结束时间。','开场顺延半小时。'];
  expect(scheduleProjection([base])?.value).toBe('10:10');
  expect(scheduleProjection([base,...edits])?.value).toBe('10:30');
  expect(scheduleProjection([base,...edits,'现在比最初的安排晚结束几分钟？'])?.value).toBe('晚20分钟。');
  expect(scheduleProjection([base,'介绍缩短6分钟，保洁延长4分钟。'])).toBeUndefined();
  expect(scheduleProjection([base,'提问缩短20分钟。'])).toBeUndefined();
  expect(scheduleProjection([base,'体验增加3分钟，体验减少6分钟'])).toBeUndefined();
  expect(scheduleProjection([base.replace('9点','23点')])).toBeUndefined();
});
it('tracks window length independently of operand order with exclusive limits',()=>{
  const first=practiceDialogueAnswer('顺序为6、7、DNF、7、8、6，最多7秒就算达标。三把连续达标一窗，可重叠，只要窗数。');
  expect(first?.answer).toBe('0');
  const second=practiceDialogueAnswer('只把上限放到8秒，仍含边界，报窗数。',first?.scope);
  expect(second?.answer).toBe('1');
  const third=practiceDialogueAnswer('每两把就算一窗，这次把每段起止和各段窗数写清。',second?.scope);
  expect(third?.answer).toBe('1-2:1,4-6:2');
  expect(practiceDialogueAnswer('门槛改成严格不到8秒，还是两把，所有段都列上。',third?.scope)?.answer).toBe('1-2:1,4-4:0,6-6:0');
});
import {draftBranch,documentIssues} from '../src/utils/site_assistant_task_scope.js';
it('checks calendar edits independently of clock and language',()=>{
  const prior=['替我写个提醒，周日14点前来活动室拿书。','地点搬到前台，期限顺延两天，重新写。'].flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'周日15点到。'}]);
  const frame=draftBranch('回到中文，恢复最初地点，截止时间仍按改后。',prior)!;
  expect(frame.changes).toHaveLength(1);
  expect(documentIssues(frame,'请在周二14点前来活动室拿书。')).toEqual([]);
  expect(documentIssues(frame,'请在周日16点前来活动室拿书。').length).toBeGreaterThanOrEqual(2);
});
it('interprets a repeated cardinality as a constraint on a duration amendment',()=>{
  const root='每组练习50秒，组间休息12秒，练习5组，共多久？';
  expect(repeatedDuration([root,'练习改为每组30秒，仍五组。','最后也留一次休息。'])?.value).toBe('210秒');
  expect(repeatedDuration([root,'练习改为每组30秒，仍四组。'])).toBeUndefined();
});
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
it('does not let a concept writer consume a worksheet after the parser has bound the input',async()=>{
  const config={key:'fixture',baseUrl:'https://model.example/v1',model:'test'};
  const list='顺序为 6、7、DNF、7、8、6，最多7秒就算达标。三把连续达标一窗，可重叠，只要窗数。';
  const fetcher:typeof fetch=async()=>{throw new Error('Unexpected provider request');};
  const answer=await answerSiteQuestion(list,'zh',config,AbortSignal.timeout(3000),fetcher);
  expect(answer.answer).toBe('0');
  const next=await answerSiteQuestion('只把上限放到8秒，仍含边界，报窗数。','zh',config,AbortSignal.timeout(3000),fetcher,
    [{role:'user',content:list},{role:'assistant',content:'0'}]);
  expect(next.answer).toBe('1');
});
