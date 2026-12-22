import {expect,it} from 'vitest';
import {samplingClock,elapsedClock} from '../src/utils/site_assistant_temporal_state.js';
import {explanatoryContext,premiseLedger} from '../src/utils/site_assistant_turn_control.js';
it('retains the latest sampling rate independently of playback and frame labels',()=>{
  const turns=['每秒25帧，第11帧到第81帧相隔多久？','换成每秒50帧呢？','二倍速播放要多久？'];
  expect(samplingClock(turns)?.value).toContain('0.7秒');
  expect(samplingClock([...turns,'原动作实际耗时多少？'])?.value).toContain('1.4秒');
  expect(samplingClock([...turns,'换台电脑要多久？'])).toBeUndefined();
  expect(samplingClock(['120fps，36个帧间隔多少秒？'])?.value).toContain('0.3秒');
  expect(samplingClock(['120fps，掉帧后36个帧间隔多少秒？'])).toBeUndefined();
});
it('preserves hypotheses separately and excludes externally sourced questions',()=>{
  expect(premiseLedger(['地板湿了，是不是有漏水？'])[0].clauses.map(x=>x.kind)).toEqual(['input','query']);
  expect(explanatoryContext(['影子变长说明光源变暗吗？'],false)?.question).toContain('影子');
  expect(explanatoryContext(['为什么？'],true)).toBeUndefined();
  expect(explanatoryContext(['查证最新政策为什么变了？'],false)).toBeUndefined();
});

import {periodicClock} from '../src/utils/site_assistant_temporal_state.js';
import {projectTimedRows} from '../src/utils/site_assistant_timed_rows.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {shiftedWeekday} from '../src/utils/site_assistant_turn_brief.js';
it('recomputes the joint period when a participant changes',()=>{
  const seq=['两台灯一台6秒闪一次一台9秒闪一次，开始同时亮，下次同步要等多久？','开始后一分钟内一起闪几次，起点不计？','把第二盏换成每十秒闪，第一盏不变，一分钟内几次？'];
  expect(periodicClock(seq)?.value).toBe('2次');
  expect(periodicClock([...seq,'把零秒那下也算进去呢？'])?.value).toBe('3次');
  expect(periodicClock(['两班车分别每隔15和18分钟发车，8点一起开，下一次同时发是什么时候？'])?.value).toBe('9:30');
});
it('keeps rank and display order independent and defers ties',()=>{
  const seq=['按行，小兰16秒、小丁12秒、小江13秒，哪一位名次第二？','纠正小兰的成绩为10秒，现在第二名是谁？','小丁和小江交换显示行后，第二行和第二名分别是谁？'];
  expect(projectTimedRows(seq)?.value).toBe('小江、小丁');
  expect(projectTimedRows([seq[0].replace('13','12')])).toBeUndefined();
});
it('parses two-end trimming before handling indexed revisions',()=>{
  const q='8秒、10秒、7秒、11秒、12秒，去两端后三次平均是多少？';
  expect(resolveAo5(q,[],'zh')?.answer).toContain('9.67');
  expect(resolveAo5('第四把改记DNF，平均值更新下。',[{role:'user',content:q}],'zh')?.answer).toContain('10');
});
it('keeps typed boundaries separate from sequence edits',()=>{
  const sheet=practiceDialogueAnswer('计时序列4、7、DNF、5、6、7、8、6秒，不超过7秒的连续两把算一窗，允许重叠，报窗数。');
  expect(sheet?.answer).toBe('3');
  expect(practiceDialogueAnswer('把等于7秒的排除，段不够两把也得列。',sheet?.scope)?.answer).toBe('1-1:0,4-5:1,8-8:0');
});
it('does not mistake a shift for an ambiguous relative day',()=>{
  expect(shiftedWeekday(['周五到校','日期提前一天'])?.en).toBe('Thursday');
  expect(shiftedWeekday(['周五到校','前一天如何？'])).toBeUndefined();
});

import {conditionFrame,methodIssues} from '../src/utils/site_assistant_condition_frame.js';
import {populationFlow} from '../src/utils/site_assistant_balances.js';
it('carries explicit field replacements and does not convert questions to assignments',()=>{
  const frame=conditionFrame(['物品是木板','换成涂了漆的板子','把角度改成直角，板子不变']);
  expect(frame?.current['板子']).toEqual({value:'涂了漆的板子',turn:1,retained:true});
  expect(frame?.current['角度'].value).toBe('直角');
  expect(conditionFrame(['是否把人数改为6？'])).toBeUndefined();
  expect(methodIssues('如何验证厚度的影响？','让两块样本保持厚度相同。')).toHaveLength(1);
  expect(methodIssues('如何验证厚度的影响？','用不同厚度的钢板，其他条件相同。')).toEqual([]);
});
it('distinguishes stock and outflows and rejects an incomplete reconciliation',()=>{
  const requests=['原有7人在场，带走8人，末尾剩5人。无人另行离开，新来多少人？','其实有3人先走了。','最后剩余更正为4人。'];
  expect(populationFlow(requests)?.value).toBe('8人');
  expect(populationFlow([...requests,'起初的也算上呢？'])?.value).toBe('15人');
  expect(populationFlow(['原有3人，最后还剩1人，共来过多少人？'])).toBeUndefined();
});
it('carries a revised deadline through a start change and a break',()=>{
  const seq=['会议从14:10开始持续1小时55分，几点结束？','开始推迟20分钟，时长不变。','截止固定，14:35开始，还能用多久？'];
  expect(elapsedClock(seq)?.value).toBe('110分钟');
  expect(elapsedClock([...seq,'扣除10分钟休息，可用时间？'])?.value).toBe('100分钟');
  expect(elapsedClock([...seq,'还有其他人吗？'])).toBeUndefined();
});
it('defers additional projections and maintains the latest subject change',()=>{
  const q='小红8秒、小梅7秒，第二名是谁';
  expect(projectTimedRows([q+'，成绩是多少？'])).toBeUndefined();
  expect(projectTimedRows([q+'？'])?.value).toBe('小红');
  expect(conditionFrame(['换成铝块','改用铜块','温度不变'])?.replacement).toEqual({turn:1,value:'铜块'});
  expect(conditionFrame(['换成铝块','换话题'])).toBeUndefined();
});
import {completePlainReply} from '../src/utils/site_assistant_model.js';
it('preserves the actual operands when a numerical task changes to an inference',()=>{
  const input=['今天样本120人，昨天100人，多多少？','只统计到访者会有偏差吗？'];
  const packet=explanatoryContext(input,true);
  expect(packet?.question).toBe(input[1]);
  expect(JSON.stringify(packet?.prior)).toContain('今天样本120人');
  expect(explanatoryContext([...input,'查官网能排除偏差吗？'],true)).toBeUndefined();
});
it('accepts finished emphasis without admitting truncated or sourced prose',()=>{
  expect(completePlainReply('**不能。**只知道样本变化。','stop')).toBe(true);
  expect(completePlainReply('**不能。**','length')).toBe(false);
  expect(completePlainReply('**原文**请看 [1]。','stop')).toBe(false);
});
import {observationThread} from '../src/utils/site_assistant_turn_control.js';
import {draftBranch,documentIssues} from '../src/utils/site_assistant_task_scope.js';
import {checkTurn} from '../src/utils/site_assistant_decision.js';
it('keeps source revisions on a language change and rejects leaked draft metadata',()=>{
  const history=['写个通知，周五在操场集合。','日期提前两天。'].flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'已修改。'}]);
  const f=draftBranch('帮我转英语。',history);
  expect(f).toBeDefined();
  expect(documentIssues(f!,'Meet on Friday.').length).toBeGreaterThan(0);
  expect(documentIssues(f!,'Meet on Wednesday.')).toEqual([]);
  expect(checkTurn(undefined,'原因呢？','结论一。\n修正思考：第二种。',[]).length).toBeGreaterThan(0);
});
it('restores the original sample when shifting from an estimate to an inference',()=>{
  const history=['抽样调查100人，有40人投票，比例呢？','更正为60人投票。'].flatMap(content=>[
    {role:'user',content},{role:'assistant',content:'收到。'}]);
  expect(observationThread('这能说明总体情况吗？',history)).toHaveLength(3);
  expect(observationThread('另一个问题，这能说明什么？',history)).toBeUndefined();
  expect(observationThread('查官网能说明吗？',history)).toBeUndefined();
});
import {replacementGoal} from '../src/utils/site_assistant_condition_frame.js';
it('separates a new setup from the inherited question and declines partial edits',()=>{
  const init=['物体在水平面上运动，速度会变小吗？','为什么？'];
  expect(replacementGoal([...init,'换成沿斜坡下滑呢？'])).toEqual({setup:'沿斜坡下滑',goal:'速度会变小吗？'});
  expect(replacementGoal([...init,'只改初速呢？'])).toBeUndefined();
  expect(replacementGoal([...init,'如果逆风呢？','改成顺风呢？'])).toBeUndefined();
});
it('recomputes overlaps across the two endpoint policies without rounding fractional periods',()=>{
  for(let a=2;a<=9;a++)for(let b=3;b<=10;b++){
    const start='两道信号每'+a+'秒和'+b+'秒同时发出，起点重合，下次同步等多久？';
    const expected=Array.from({length:60},(_,i)=>i+1).filter(x=>!(x%a || x%b)).length;
    expect(periodicClock([start,'一分钟内几次，不含起点？'])?.value).toBe(expected+'次');
    expect(periodicClock([start,'一分钟内几次，含起点？'])?.value).toBe((expected+1)+'次');
  }
  expect(periodicClock(['每1.5秒和3秒一起闪，多久同步？'])).toBeUndefined();
});
import {methodBrief} from '../src/utils/site_assistant_turn_control.js';
it('separates methods from external lookups and counts',()=>{
  expect(methodBrief(['抽样调查了50人，所有人都接受吗？'])?.policy).toContain('总体');
  expect(methodBrief(['我想练两种不同手法。','怎么判断有没有进步？'])?.prior).toHaveLength(1);
  expect(methodBrief(['调查问卷有多少人填写？'])).toBeUndefined();
  expect(methodBrief(['打开识别训练，我怎么判断对错？'])).toBeUndefined();
  expect(methodBrief(['按最新问卷能说明什么？'])).toBeUndefined();
});
it('separates a qualitative trend from an unsupported estimate of magnitude',()=>{
  expect(replacementGoal(['固定功率加热，温度会明显升高吗？','换成持续加热呢？'])).toMatchObject({
    direction:'温度会升高吗？',degree:'明显',goal:'温度会明显升高吗？'
  });
});
