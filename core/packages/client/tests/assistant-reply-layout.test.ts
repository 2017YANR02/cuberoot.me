import { expect, it } from 'vitest';
import type { AssistantChart, AssistantTable } from '@cuberoot/shared/site-assistant';
import { compactResultSummary, groupAssistantResults, profileUnit, repeatsProfileTable } from '@/lib/assistant-reply-layout';

const profile:AssistantTable = {
  kind:'table', title:'选手甲', titleHref:'/wca/persons/2017WANY29',
  columns:['项目','单次','世界排名','平均','世界排名'],
  rows:[['三阶','6.42','111','8.16','222']],
};
const single:AssistantChart = {
  kind:'progress',event:'333',metric:'single',title:'选手甲 单次',
  points:[{person:'选手甲',date:'2026-07-02',value:642,label:'6.42'}],
};
const average:AssistantChart = {...single,metric:'average',title:'选手甲 平均',
  points:[{...single.points[0],value:816,label:'8.16'}]};
const onlySingle:AssistantTable = {...profile,columns:profile.columns.slice(0,3),rows:[profile.rows[0].slice(0,3)]};
const onlyAverage:AssistantTable = {...profile,columns:['项目','平均','世界排名'],rows:[['三阶','8.16','222']]};

it('combines split requests and a repeated summary without losing source indices',()=>{
  const artifacts=[onlySingle,single,onlyAverage,average,profile];
  expect(groupAssistantResults(artifacts)).toEqual([
    {artifact:profile,index:0},{artifact:single,index:1,alternate:average},
  ]);
  expect(artifacts[0]).toBe(onlySingle);
  expect(onlySingle.columns).toHaveLength(3);
});

it('never combines unrelated identities, scopes, events, or conflicting results',()=>{
  for (const other of [
    {...profile,titleHref:'/wca/persons/2023GENG02'},
    {...profile,columns:['项目','单次','全国排名','平均','全国排名']},
    {...profile,rows:[['二阶','6.42','111','8.16','222']]},
    {...profile,rows:[['三阶','6.42','312','8.16','222']]},
    {...profile,links:['/wca/comp/WC2025']},
  ]) expect(groupAssistantResults([onlySingle,other])).toHaveLength(2);
  for (const other of [
    single, {...average,title:'年度趋势'}, {...average,event:'222'},
    {...average,points:[{...average.points[0],person:'选手乙'}]},
    {...average,points:[]},
  ]) expect(groupAssistantResults([single,other])).toHaveLength(2);
});

it('requires corresponding labels, units and identical values before omitting a Markdown table',()=>{
  const labels=['项目','单次最佳','单次世界排名','最好平均','平均世界排名'];
  const row=['三阶','6.42 秒','111','8.16 秒','222'];
  expect(repeatsProfileTable(labels,[row],[profile])).toBe(true);
  expect(repeatsProfileTable(['项目','个人最好单次','单次世界排名','个人最佳平均','平均世界排名'],[row],[profile])).toBe(true);
  expect(repeatsProfileTable(labels,[[...row.slice(0,4),'333']],[profile])).toBe(false);
  expect(repeatsProfileTable(labels,[['三阶','6.42 步',...row.slice(2)]],[profile])).toBe(false);
  expect(repeatsProfileTable(labels,[row],[{...profile,rows:[...profile.rows,...profile.rows]}])).toBe(false);
  expect(repeatsProfileTable([...labels.slice(0,4),'平均全国排名'],[row],[profile])).toBe(false);
  expect(profileUnit('最少步','30')?.en).toBe('moves');
  expect(profileUnit('三阶','1:02.11')).toBeUndefined();
  expect(profileUnit('三阶','—')).toBeUndefined();
  expect(profileUnit('多盲','10/11')).toBeUndefined();
});

it('recognizes absent results without hiding failures or qualification notes',()=>{
  const missing={...profile,rows:[['最少步','28','111','—','—']]};
  const repeated=(cell:string)=>repeatsProfileTable(profile.columns,[['最少步','28','111',cell,'—']],[missing]);
  expect(repeatsProfileTable(profile.columns,[['三阶最少步','28 步','111','—（无平均成绩）','—']],[missing])).toBe(true);
  expect(repeatsProfileTable(profile.columns,[['三阶单手','28 秒','111','—','—']],[missing])).toBe(false);
  for (const cell of ['—（无平均成绩）','暂无有效平均','无平均记录','N/A']) expect(repeated(cell)).toBe(true);
  for (const cell of ['DNF','DNS','未参赛','—（等待公布）','30.00']) expect(repeated(cell)).toBe(false);
});

it('compares events by identity while preserving missing, repeated or different scores',()=>{
  const first=profile.rows[0], second=['二阶','2.44','155','3.11','256'];
  const table={...profile,rows:[first,second]};
  expect(repeatsProfileTable(table.columns,[second,first],[table])).toBe(true);
  expect(repeatsProfileTable(table.columns,[first,first],[table])).toBe(false);
  expect(repeatsProfileTable(table.columns,[first,['单手',...second.slice(1)]],[table])).toBe(false);
});

it('compacts only an exact profile summary and preserves added context and changed numbers',()=>{
  const table:AssistantTable={...profile,standings:{initial:'world',ranks:{single:{world:111},average:{world:222}}}};
  const answer='三阶个人最佳成绩：单次 6.42（世界第 111 名），平均 8.16（世界第 222 名）。';
  const result={answer,artifacts:[table],sources:[{id:'profile',href:profile.titleHref!,read:true,title:profile.title}]};
  expect(compactResultSummary(result,answer)).toBe('');
  for(const text of [answer+'另有补充。',answer.replace('6.42','6.41')])expect(compactResultSummary(result,text)).toBe(text);
});
