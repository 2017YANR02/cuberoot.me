import { describe, expect, it, vi } from 'vitest';
import { assistantAnswerHistory, assistantTrainingLinkMode } from '@cuberoot/shared/site-assistant';
import { resolveTrainingLinks } from '../src/utils/site_assistant_navigation.js';
import { interpretPersonalSeason } from '../src/utils/site_assistant_tools.js';
import { findCardMove, requestedResultRow, findResultRow } from '../src/utils/site_assistant_calculation.js';

describe('conversation references', () => {
  it('keeps the original order when a visitor opens a menu item and then asks for another address', async () => {
    const paths = ['/recognize/oll', '/recognize/zbll', '/recognize/pll'];
    const actions = paths.map(href => ({id: 'nav:' + href, href, title: href}));
    const menu = assistantAnswerHistory({answer: 'Pick one', actions, navigation: 'choose', sources: actions}, 'https://cuberoot.me');
    const read = vi.fn();
    const history = [{role: 'assistant' as const, content: menu}];
    const opened = await resolveTrainingLinks('Jump into item three from that menu.', history, 'en', read);
    expect(opened?.actions?.map(action => action.href)).toEqual([paths[2]]);
    expect(opened?.navigation).toBe('open');
    const linked = await resolveTrainingLinks("Paste the first URL; don't open anything.", [
      ...history, {role: 'user', content: 'Jump into item three from that menu.'},
      {role: 'assistant', content: assistantAnswerHistory(opened!, 'https://cuberoot.me')},
    ], 'en', read);
    expect(linked?.navigation).toBe('link');
    expect(linked?.actions?.map(action => action.href)).toEqual([paths[0]]);
    expect(read).not.toHaveBeenCalled();
  });

  it('selects the item inside the referenced menu even when a later menu has the same ordinal', async () => {
    const read = vi.fn();
    const history: {role: 'user' | 'assistant';content: string}[] = [];
    for (const question of ['先列学习用的两个公式库，次序是 F2L、PLL。', '再列识别工具，先 OLL，后 ZBLL。']) {
      const menu = await resolveTrainingLinks(question, history, 'zh', read);
      expect(menu?.actions).toHaveLength(2);
      history.push({role:'user' as const,content:question}, {role:'assistant' as const,content:assistantAnswerHistory(menu!, 'https://cuberoot.me')});
    }
    const chosen = await resolveTrainingLinks('换回第一份菜单的第 1 项，只要链接。', history, 'zh', read);
    expect(chosen?.navigation).toBe('link');
    expect(chosen?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/f2l']);
    expect(read).not.toHaveBeenCalled();
  });

  it('ignores hypothetical navigation and rejects invalid catalog indices', async () => {
    expect(assistantTrainingLinkMode('如果打开第二个，会发生什么？')).toBeUndefined();
    const invalid = vi.fn(async () => ({indexes: [550]}));
    expect(await resolveTrainingLinks('给我 PLL 的书签地址呗。', [], 'zh', invalid)).toBeUndefined();
    expect(invalid).toHaveBeenCalled();
    expect((await resolveTrainingLinks('给我 PLL 识别的书签地址呗。', [], 'zh', invalid))?.actions[0].href).toBe('/recognize/pll');
  });

  it('keeps the active year and metric when shifting to the preceding year', async () => {
    const previous = {kind:'attendance' as const,subject:'2019LIUZ14',years:[2020],recent:[2019,2020],
      measure:'dnf' as const,activeMonths:false};
    const read = vi.fn();
    expect(await interpretPersonalSeason('Repeat that for the preceding calendar year.', '2026-12-02', previous, read))
      .toMatchObject({years:[2019],kind:'dnf'});
    expect(read).not.toHaveBeenCalled();
  });

  it('reads only the requested event and column regardless of row order', () => {
    const request=requestedResultRow('Read just the regular 3x3 average.');
    expect(request).toBeDefined();
    const sheet=JSON.stringify([['3x3 OH','13.10','14.90'],['3x3','6.88','8.50']]);
    expect(findResultRow(sheet,request!,'en')).toBe('8.50');
  });

  it('counts a half turn once and identifies the longer of the actually printed rows', () => {
    const card = JSON.stringify([['A', "B2 U' L D"], ['C', 'R2 F D']]);
    expect(findCardMove(card, 'count-row:C', 'en')).toContain('R2 F D (3 moves)');
    expect(findCardMove(card, 'compare-longer', 'en')).toContain('Row A is longer by 1 move');
  });
});

it('uses the saved inspection time after the original question leaves recent history', async () => {
  const {conversationRuling}=await import('../src/utils/site_assistant_regulations.js');
  const result=conversationRuling('换回正好 15.00 秒，还是刚才那档吗？',[],{unit:'seconds',value:17.23});
  expect(result).toEqual({current:{kind:'standard',times:[15]},prior:{kind:'standard',times:[17.23]}});
  expect(conversationRuling('改成三盲，观察时间还一样吗？',[],{unit:'seconds',value:17.23}).current).toBeUndefined();
});

it('computes a gap from the named sheet and event, in hundredths', async () => {
  const {sheetNumber}=await import('../src/utils/site_assistant_calculation.js');
  const sheets=[{regular:[700,850],oh:[1500,1680]},{regular:[800,820],oh:[1420,1630]}] as const;
  const data=sheets.map(s=>({regular:[...s.regular] as [number,number],oh:[...s.oh] as [number,number]}));
  expect(sheetNumber('第一张表的单手单次和平均差多少？只给数字。',data,'regular')?.answer).toBe('1.80');
  expect(sheetNumber('What is the gap between the two OH times?',data)?.answer).toBe('2.10');
  expect(sheetNumber('我的世界排名是多少？只给数字。',data,'oh')).toBeUndefined();
});

it('can select a named destination by its position in a stored older menu', async () => {
  const saved={kind:'training-menu' as const,entries:[
    {menuNumber:1,paths:['/recognize/oll','/recognize/pll']},
    {menuNumber:2,paths:['/alg/3x3/f2l','/alg/3x3/cmll']},
  ]};
  const answer=await resolveTrainingLinks('打开第一张清单的第二项，我想练 PLL。',[],'zh',vi.fn(),saved);
  expect(answer?.actions.map(a=>a.href)).toEqual(['/recognize/pll']);
  expect(answer?.navigation).toBe('open');
});

it('separates the menu number from the entry number after many intervening selections', async () => {
  const {trainingMenuScope}=await import('../src/utils/site_assistant_navigation.js');
  const menus=[['/alg/3x3/oll','/alg/3x3/f2l'],['/recognize/oll','/recognize/pll']];
  const read=vi.fn();
  let scope;
  for(const paths of [...menus,...Array.from({length:20},()=>['/recognize/pll'])]) {
    scope=trainingMenuScope(paths.map(href=>({href,id:href,title:href})),scope);
  }
  const reply=await resolveTrainingLinks('From menu number 1, only the address of option two.',[],'en',read,scope);
  expect(reply?.actions.map(a=>a.href)).toEqual(['/alg/3x3/f2l']);
  expect(reply?.navigation).toBe('link');
  expect(read).not.toHaveBeenCalled();
});

it('carries the selected sheet and the event separately',async()=>{
  const {sheetNumber}=await import('../src/utils/site_assistant_calculation.js');
  const sheets=[{regular:[710,860],oh:[1380,1550]},{regular:[725,852],oh:[1420,1570]}]
    .map(s=>({regular:s.regular as [number,number],oh:s.oh as [number,number]}));
  const old=sheetNumber('Read the OH single from the original sheet.',sheets);
  expect(old).toEqual({event:'oh',answer:'13.80',selected:0});
  expect(sheetNumber('Give me its average.',sheets,old?.event,old?.selected)?.answer).toBe('15.50');
});

it('grounds a paraphrased ruling edit in the literal measurement and rejects incompatible edits',async()=>{
  const {interpretRulingEdit}=await import('../src/utils/site_assistant_regulations.js');
  const scope={unit:'degrees' as const,value:45};
  const read=vi.fn(async()=>({edit:'measurement'}));
  expect(await interpretRulingEdit('I measured 45.23 degrees instead, still okay?',scope,read)).toEqual({kind:'alignment',angle:45.23});
  expect(await interpretRulingEdit('Now 15.11 seconds?',scope,read)).toBeUndefined();
  expect(await interpretRulingEdit('What if it was 44 degrees or 50 degrees?',scope,read)).toBeUndefined();
  expect(read).toHaveBeenCalledTimes(1);
  expect(await interpretRulingEdit('What happens at 32 degrees?',scope,async()=>({edit:'measurement',value:16}))).toBeUndefined();
});

it('compares one absolute measurement without querying a model or accepting changed incidents',async()=>{
  const {interpretRulingEdit}=await import('../src/utils/site_assistant_regulations.js');
  const read=vi.fn();
  const saved={unit:'degrees' as const,value:44.8};
  expect(await interpretRulingEdit('Use 45.12 degrees for that face. Is the call identical?',saved,read))
    .toEqual({kind:'alignment',angle:45.12});
  expect(await interpretRulingEdit('Correction to 45.12 degrees; is the call different now?',saved,read))
    .toEqual({kind:'alignment',angle:45.12});
  expect(await interpretRulingEdit('At 45.12 degrees another face is also off. Same ruling?',saved,read)).toBeUndefined();
  expect(await interpretRulingEdit('再多 2 秒，判罚相同吗？',{unit:'seconds',value:15},read)).toBeUndefined();
  expect(read).not.toHaveBeenCalled();
});

it('preserves operand order for signed sheet differences',async()=>{
  const {sheetNumber}=await import('../src/utils/site_assistant_calculation.js');
  const sheets=[{regular:[701,819] as [number,number],oh:[1500,1740] as [number,number]}];
  expect(sheetNumber('Regular single minus regular average. Number only.',sheets)?.answer).toBe('-1.18');
  expect(sheetNumber('Regular average minus regular single. Number only.',sheets)?.answer).toBe('1.18');
});

it('binds a repeated measurement to the previous ruling and rejects a stale replacement',async()=>{
  const {interpretRulingEdit}=await import('../src/utils/site_assistant_regulations.js');
  const previous={unit:'seconds' as const,value:16.25};
  const read=vi.fn();
  expect(await interpretRulingEdit('把16.25秒更正为17.15秒，是否改判？',previous,read))
    .toEqual({kind:'standard',times:[17.15]});
  expect(await interpretRulingEdit('把14.25秒更正为17.15秒，是否改判？',previous,read)).toBeUndefined();
  expect(read).not.toHaveBeenCalled();
});

it('uses the requested sign format after selecting both operands from their own uploads', async()=>{
  const {sheetNumber}=await import('../src/utils/site_assistant_calculation.js');
  const sheets=[{regular:[701,819] as [number,number],oh:[1500,1740] as [number,number]},
    {regular:[735,850] as [number,number],oh:[1465,1680] as [number,number]}];
  expect(sheetNumber('Original OH single less the latest OH single. Include a leading plus.',sheets)?.answer).toBe('+0.35');
  expect(sheetNumber('后传的表，普通三阶单次减平均，只要差的数字。',sheets)?.answer).toBe('-1.15');
  expect(assistantTrainingLinkMode("Send its URL; I’ll open it myself.")).toBe('link');
  expect(assistantTrainingLinkMode('I dislike algorithm libraries.')).toBeUndefined();
});
