import {visibleAssistantTable} from '@cuberoot/shared/site-assistant-competition-table';
import {describe, expect, it} from 'vitest';
import {assistantTableProse, SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH, type AssistantAnswer} from '@cuberoot/shared/site-assistant';
import {assistantAnswerHistory, assistantAnswerText} from '@/lib/assistant-answer-export';

const origin = 'https://www.cuberoot.me';
const answer: AssistantAnswer = {
  answer: '现场计算结果见下表。',
  sources: [{id:'analysis:winners', title:'周末冠军', href:'/wca/results', read:true}],
  actions: [{id:'person:2017YANR02', title:'颜瑞民', href:'/wca/persons/2017YANR02'}],
  artifacts: [{kind:'table', title:'周末冠军', columns:['比赛', '选手', '平均'],
    rows:[['比赛一', '选手一', '7.12'], ['比赛二', '颜瑞民', '8.53']],
    links:['/wca/comp/First2026', '/wca/comp/Second2026'],
    cellLinks:[[null, '/wca/persons/2020TEST01', null], [null, '/wca/persons/2017YANR02', null]],
  }],
};

describe('assistant follow-up context', () => {
  it('retains the displayed row order, people, results and selected destinations', () => {
    const history = assistantAnswerHistory(answer, origin);
    expect(history).toContain('比赛\t选手\t平均');
    expect(history).toContain('UI row\t比赛\t选手\t平均');
    expect(history).toContain('\n2\t比赛二 (/wca/comp/Second2026)\t颜瑞民 (/wca/persons/2017YANR02)\t8.53');
    expect(history.indexOf('比赛一')).toBeLessThan(history.indexOf('比赛二'));
    expect(history).toContain('周末冠军 (/wca/results)');
    expect(history).toContain('reverify facts with tools');
    const copied = assistantAnswerText(answer, origin);
    expect(copied).toContain('| [比赛二](<https://www.cuberoot.me/wca/comp/Second2026>) | [颜瑞民](<https://www.cuberoot.me/wca/persons/2017YANR02>) | 8.53 |');
    expect(copied).not.toContain('UI row');
  });
  it('removes an identical Markdown table and keeps extra conclusions, sources and different rows', () => {
    const table = {kind:'table' as const, title:'积分', columns:['选手','分数'], rows:[['甲','8']], links:['/wca/results']};
    const markdown = '| 选手 | 分数 |\n| --- | --- |\n| 甲 | 8 |';
    const result = {answer:markdown+'\n分数按决赛计算。 [[row]] [[rules]]', sources:[
      {id:'row', title:'选手积分', href:'/wca/results', read:true},
      {id:'rules', title:'规则', href:'/wca/regulations', read:true},
    ], artifacts:[table]};
    expect(assistantTableProse(result).trim()).toMatch(/^分数按决赛计算。\s*\[\[rules\]\]$/);
    expect(assistantTableProse({...result,answer:markdown.replace('甲 | 8','甲 | 9')})).toContain('甲 | 9');
  });
  it('keeps scope, citations and comparisons while dropping only the matching record row',()=>{
    const table={kind:'table' as const,title:'历史纪录',columns:['类型','成绩','选手','WCA ID','比赛','日期'],
      rows:[['单次','7.52','First Person','2020TEST01','Spring Open','2025-04-05']],
      cellLinks:[[null,null,'/wca/persons/2020TEST01',null,'/wca/comp/Spring2025',null]]};
    const row='单次：7.52 秒，First Person，Spring Open（2025-04-05）。';
    const prose='按比赛开始日期统计。';
    const note='这次比上一次快 0.30 秒。';
    const result={answer:[prose,row+' [[export]]',note].join('\n'),sources:[{id:'export',title:'WCA',href:'/wca/results',read:true}],artifacts:[table]};
    expect(assistantTableProse(result)).toBe(prose+'\n'+note+' [[export]]');
    expect(assistantTableProse({...result,answer:row.replace('7.52','17.52')})).toContain('17.52');
    expect(assistantTableProse({...result,answer:row.replace('单次','平均')})).toContain('平均');
  });
  it('makes displayed row positions explicit when prose mentions a different order', () => {
    const result: AssistantAnswer = {answer:'最快的是耿暄一，其次是连允之。',sources:[],artifacts:[{
      kind:'table',title:'冠军名单',columns:['比赛','选手'],rows:[['Aigle Noir','Chenlai Zhao'],['Alella Open','Biel Salmons Gonzalez'],['Zhongshan City Open','连允之'],['Jiangmen Open','耿暄一']],
    }]};
    const history=assistantAnswerHistory(result,origin);
    expect(history).toContain('\n2\tAlella Open\tBiel Salmons Gonzalez');
    expect(history).toContain('\n3\tZhongshan City Open\t连允之');
    expect(history).toContain('not a performance rank');
    expect(history).toContain('unless the user explicitly refers to a ranking in the prose');
    expect(assistantAnswerText(result,origin)).not.toContain('UI row');
    expect(assistantAnswerText(result,origin)).toContain('\nAlella Open\tBiel Salmons Gonzalez');
  });
  it('numbers each displayed table independently without changing its row order', () => {
    const result: AssistantAnswer = {answer:'两项名单如下。',sources:[],artifacts:[
      {kind:'table',title:'三阶',columns:['选手'],rows:[['甲'],['乙']]},
      {kind:'table',title:'二阶',columns:['选手'],rows:[['丙'],['丁']]},
    ]};
    const history=assistantAnswerHistory(result,origin);
    expect(history).toContain('UI row\t选手\n1\t甲\n2\t乙');
    expect(history).toContain('UI row\t选手\n1\t丙\n2\t丁');
  });
  it('reserves room for actual results when the previous prose is already long', () => {
    const history = assistantAnswerHistory({...answer, answer:'说明'.repeat(6000)}, origin);
    expect(history.length).toBeLessThanOrEqual(SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH);
    expect(history).toContain('颜瑞民 (/wca/persons/2017YANR02)\t8.53');
    expect(history).toContain('truncated');
  });
  it('bounds oversized tables and marks missing rows instead of implying completeness', () => {
    const table = answer.artifacts![0];
    if (table.kind !== 'table') throw new Error('Expected table fixture');
    const history = assistantAnswerHistory({...answer, artifacts:[{...table, rows:Array.from({length:100}, (_,i)=>[String(i), '长名称'.repeat(100), '7.12'])}]}, origin);
    expect(history.length).toBe(SITE_ASSISTANT_HISTORY_MESSAGE_MAX_LENGTH);
    expect(history).toMatch(/\[Earlier answer context truncated; omitted rows are unavailable\.\]$/);
  });
  it('does not shorten a long written answer merely because it has a source', () => {
    const prose = '解释'.repeat(4500) + '保留结尾';
    expect(assistantAnswerHistory({...answer, answer:prose, artifacts:[]}, origin)).toContain(prose);
  });
  it('preserves chart identities and excludes unsafe destination metadata', () => {
    const history = assistantAnswerHistory({answer:'成绩变化如下。', sources:[], actions:[{id:'unsafe', title:'Unsafe', href:'javascript:alert(1)'}], artifacts:[{
      kind:'progress', title:'平均成绩', event:'333', metric:'average', points:[{date:'2026-11-01',value:853,label:'比赛二',person:'颜瑞民'}],
    }]}, origin);
    expect(history).toContain('2026-11-01\t8.53\t颜瑞民\t比赛二');
    expect(history).not.toContain('javascript:');
  });
});

it('hides the ID column after linking each namesake and keeps other cells aligned', () => {
  const table = { kind:'table' as const, title:'候选选手', columns:['WCA_ID','姓名','赛事','成绩'],
    rows:[['2019WANY36','同名','甲','7.00'],['2025WANY02','同名','乙','6.00']],
    cellLinks:[[null,null,'/wca/comp/First',null],[null,null,'/wca/comp/Second',null]] };
  const shown = visibleAssistantTable(table);
  expect(shown.columns).toEqual(['姓名','赛事','成绩']);
  expect(shown.rows).toEqual([['同名','甲','7.00'],['同名','乙','6.00']]);
  expect(shown.cellLinks).toEqual([
    ['/wca/persons/2019WANY36','/wca/comp/First',null],
    ['/wca/persons/2025WANY02','/wca/comp/Second',null],
  ]);
  expect(visibleAssistantTable({...table,columns:['赛事 ID','姓名','赛事','成绩']}).columns[0]).toBe('赛事 ID');
  const copied = assistantAnswerText({answer:'',sources:[],artifacts:[table]},origin);
  expect(copied).not.toContain('WCA_ID');
  expect(copied).toContain('[同名](<https://www.cuberoot.me/wca/persons/2025WANY02>)');
});

it('links raw IDs in a competitor column and removes only redundant identity annotations', () => {
  const table = {kind:'table' as const,title:'年度比较',columns:['年份','选手','平均'],
    rows:[['2026','2019WANY36','3.51'],['2026','2023GENG02','3.67']]};
  expect(visibleAssistantTable(table).cellLinks).toEqual([
    [null,'/wca/persons/2019WANY36',null],[null,'/wca/persons/2023GENG02',null]]);
  const answer = '按确认的对象（王艺衡，WCA ID 2019WANY36）对比，年度最佳平均快 0.16 秒。';
  expect(assistantAnswerText({answer,artifacts:[table],sources:[]},origin)).toContain('（王艺衡）对比，年度最佳平均快 0.16 秒');
  expect(assistantAnswerText({answer,sources:[]},origin)).toContain('WCA ID 2019WANY36');
});
