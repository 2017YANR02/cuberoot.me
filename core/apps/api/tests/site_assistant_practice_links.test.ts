import {expect,it} from 'vitest';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {attachPracticeLinks} from '../src/utils/site_assistant_practice_links.js';
import {beginnerLessonAnswer} from '../src/utils/site_assistant_cubing_help.js';

it('starts a first-ever solve with the daisy in the tutorial',()=>{
  const result=beginnerLessonAnswer('我从零开始学三阶魔方，应该先练什么？','zh',false);
  expect(result?.answer).toContain('小花');
  expect(result?.actions?.[0].href).toMatch(/^\/tutorial\/lbl\?/);
  expect(beginnerLessonAnswer('从零开始学三阶魔方，怎么练盲拧？','zh',false)).toBeUndefined();
});

it.each([
  ['我从零开始学三阶魔方，应该先练什么？',['/tutorial/lbl']],
  ['二阶魔方零基础如何入门？',['/tutorial/2x2-lbl']],
  ['四阶怎么入门？',['/tutorial/4x4-beginner']],
  ['F2L 时不知道放入哪个空槽怎么办',['/tutorial/f2l','/alg/3x3/f2l/select']],
  ['我想练十字规划',['/cross_trainer']],
  ['为什么 PLL 不会破坏 F2L？',['/alg/3x3/pll/select','/alg/3x3/pll']],
  ['二阶 CLL 记不住怎么练？',['/alg/2x2/cll/select']],
  ['练 OLL 时看图认不出怎么办？',['/recognize/oll']],
  ['How should I practise COLL recognition?',['/recognize/coll']],
  ['我想练桥式 CMLL 的手顺',['/alg/3x3/cmll/select']],
  ['OLL 怎么练？不用推荐页面',[]],
  ['只给我 PLL 的公式',[]],
  ['帮我写一份零基础魔方教学招新文案',[]],
  ['怎样学习英语',[]],
] as const)('keeps a lesson and appends only matching, opt-in destinations for %s',(question,hrefs)=>{
  const answer:AssistantAnswer={answer:'First compare the stickers.',sources:[]};
  attachPracticeLinks(answer,question,[],'zh');
  expect(answer.actions?.map(a=>a.href)??[]).toEqual(hrefs);
  expect(answer.answer).toBe('First compare the stickers.');
  expect(answer.sources).toEqual([]);
  expect(answer.navigation).toBeUndefined();
});

it('keeps explicit actions, questions and citations free of duplicate suggestions',()=>{
  const link={id:'verified',title:'OLL',href:'/recognize/oll'};
  for(const result of [{actions:[link]},{sources:[{...link,read:true}]},{clarificationOptions:[{label:'A',reply:'A'}]}]){
    const answer:AssistantAnswer={answer:'Learn to identify the case.',sources:[],...result};
    const original=structuredClone(answer);
    attachPracticeLinks(answer,'OLL 识别怎么练',[],'en');
    expect(answer).toEqual(original);
  }
});
