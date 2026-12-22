import {it,expect} from 'vitest';
import {inferencePacket,turnOperands,reasoningPolicy} from '../src/utils/site_assistant_turn_brief.js';

it('keeps amounts and equivalent minor units bound to individual user turns',()=>{
 const rows=turnOperands(['每件一元九角五分','改到每件八毛钱','四角形面积']);
 expect(rows.map(r=>r.amounts?.[0].cents)).toEqual([195,80,undefined]);
 expect(rows[1].turn).toBe(2);
});
it('requires a complete local branch and excludes external or sourced requests',()=>{
 const q='能推出什么结论？';
 expect(inferencePacket([q],true)).toBeUndefined();
 for(const root of ['根据官网最新资料，为什么变了？','检验图片，是否成立？','查找文献，为什么？'])
   expect(inferencePacket([root,q],true)).toBeUndefined();
 expect(inferencePacket(['如果甲迟到，乙也迟到。','乙迟到了。',q],true)?.inputs.map(i=>i.turn)).toEqual([1,2]);
 expect(reasoningPolicy(['原有30支笔','换走一半后占比呢'])).toContain('存量');
});

import {thresholdDecision,unitProjection,ordinalProjection} from '../src/utils/site_assistant_dimension_projection.js';
import {comparisonError,shiftedWeekday,draftReference} from '../src/utils/site_assistant_turn_brief.js';
import {learningView} from '../src/utils/site_assistant_navigation.js';

it('combines rates with elapsed time in the correct dimension',()=>{
 const seed='每小时加工80件，运行1小时15分钟，总共多少件？';
 expect(unitProjection([seed])?.value).toBe('100件');
 expect(unitProjection([seed,'换成每小时40件，时长不变。'])?.value).toBe('50件');
 expect(unitProjection([seed,'加上10分钟休息'])?.value).toBeUndefined();
 const trip=['早上7:05出发，行驶50分钟，几点到达？','额外等15分钟。','出发时间改为8点整。'];
 expect(unitProjection(trip)?.value).toBe('09:05');
 expect(unitProjection([...trip,'最晚几点出发才能在9:30赶到？'])?.value).toBe('08:25');
});
it('edits a predicate and its observation independently',()=>{
 const q=['要求小于72公斤，正好72公斤符合吗？'];
 expect(thresholdDecision(q)?.state.valid).toBe(false);
 q.push('上限改为不超过72呢？');
 expect(thresholdDecision(q)?.state.valid).toBe(true);
 expect(thresholdDecision([...q,'73公斤呢？'])?.state.valid).toBe(false);
 expect(thresholdDecision([...q,'73斤呢？'])).toBeUndefined();
 expect(thresholdDecision(['要求小于72公斤或年满18岁，73公斤能参加吗？'])).toBeUndefined();
});
it('preserves tied values while changing rank method',()=>{
 const q=['从高到低成绩98、88、88、76分，按标准竞赛排名。'];
 expect(ordinalProjection(q)?.state.result).toEqual([1,2,2,4]);
 expect(ordinalProjection([...q,'换成稠密排名。','再增加88分，末位第几？'])?.value).toBe('第3名');
 expect(ordinalProjection([...q,'更正第一人的分数。'])).toBeUndefined();
});
it('binds document edits without promoting drafts to external facts',()=>{
 const h=[{role:'user',content:'写一句感谢。'},{role:'assistant',content:'谢谢你。'}];
 expect(draftReference('把这句话译成英文',h)).toBe('谢谢你。');
 expect(draftReference('联网查一下最后一句来源',h)).toBeUndefined();
 expect(shiftedWeekday(['周六开课','提前两天','改成英文'])?.en).toBe('Thursday');
 expect(comparisonError('80米，高于右侧的90米。')).toBe(true);
 expect(comparisonError('80米低于90厘米。')).toBe(false);
 expect(learningView('站内有虚拟魔方入口吗？',[])).toBe('/sim');
 expect(learningView('给我PLL公式目录，别去识别训练',[])).toBe('/alg/3x3/pll');
});

import {weekdayInterval} from '../src/utils/site_assistant_dimension_projection.js';
import {incompatibleConclusion} from '../src/utils/site_assistant_turn_brief.js';
it('keeps date-free intervals relative under a single-field rollback',()=>{
 const inputs=['周二开课，当天算第一天，为期5天，最后是周几？','缩到3天','改从周一算','恢复最初的天数'];
 expect(weekdayInterval(inputs)?.value).toBe('周五');
 expect(weekdayInterval([...inputs,'中间休息日要顺延'])).toBeUndefined();
});
it('detects opposing conclusions without conflating units or different scenarios',()=>{
 expect(incompatibleConclusion('现在总量是55克。合计30+30=60克。')).toBe(true);
 expect(incompatibleConclusion('总距离为30千米。用时1+2=3分钟。')).toBe(false);
 expect(incompatibleConclusion('不能复原。共转一圈，回到原状。')).toBe(true);
});
it('defers requests that need a different unit, order, negation or catalog lookup',()=>{
 expect(unitProjection(['每秒跑2米，持续1分30秒，共多少千米？'])).toBeUndefined();
 expect(thresholdDecision(['要求不小于30分，正好30分达标吗？'])).toBeUndefined();
 expect(ordinalProjection(['从低到高成绩90、80、70分，按标准竞赛排名。'])).toBeUndefined();
 expect(inferencePacket(['查看统计的可选条件，先说明有几种。'],false)).toBeUndefined();
});

import {conversionError} from '../src/utils/site_assistant_dimension_projection.js';
import {checkTurn} from '../src/utils/site_assistant_decision.js';
it('checks direct conversions without grading quoted or compound quantities',()=>{
 expect(checkTurn(undefined,'需要几分钟？','300秒，换算为分钟即 2分钟。',[]).join()).toContain('换算前后不等');
 expect(conversionError('距离2.5公里=250米。')).toBe(true);
 for(const valid of ['60秒等于1分钟。','120秒，换算为分钟即 2分钟。','90秒等于1分钟30秒。',
  '1.5升等于1500毫升。','“1米等于10厘米”','61秒约等于1分钟。','2小时=120分钟。','1小时30分钟=90分钟。'])
  expect(conversionError(valid),valid).toBe(false);
});
