import { describe, expect, it, vi } from 'vitest';
import { currentTimedRecord } from '../src/utils/site_assistant_public_queries.js';
import { sharedWinHistory } from '../src/utils/site_assistant_latest_win.js';
import { runDataTool } from '../src/utils/site_assistant_tools.js';
import { answerSiteQuestion } from '../src/utils/site_assistant.js';

describe('current timed world records', () => {
  const user = (content:string) => ({role:'user',content});
  const start = user('现在三阶速拧单次世界纪录是多少？');
  it('tracks event and metric independently over adjacent turns', () => {
    const history=[start,{role:'assistant',content:'三阶单次世界纪录'},user('那平均呢？'),user('换成金字塔')];
    expect(currentTimedRecord('再换到四阶魔方呢？',history)).toMatchObject({event:'444',metric:'average'});
    expect(currentTimedRecord('只看单次',history)).toMatchObject({event:'pyram',metric:'single'});
    expect(currentTimedRecord('请问 3×3 的平均 WR 是几秒？',[])).toMatchObject({event:'333',metric:'average'});
  });

  it.each(['去年三阶单次世界纪录','三阶平均中国纪录','复盘当前三阶单次世界纪录',
    '三阶单次世界纪录和平均呢','三阶最少步单次世界纪录','三阶单次世界纪录进步了多少秒','四阶单次世界纪录在什么比赛'])(
    'does not expand the scope of %s', q => {
      expect(currentTimedRecord(q,[start])).toBeUndefined();
      expect(currentTimedRecord('那平均呢？',[start,user(q)])).toBeUndefined();
    });
  it('requires a complete anchor',()=>{
    expect(currentTimedRecord('那平均呢？',[user('换成三阶')])).toBeUndefined();
  });
  it('starts the localized dictionary and the results together without requiring a translation', async()=>{
    let release!:()=>void;
    const wait=new Promise<void>(resolve=>{release=resolve;});
    const read=vi.fn(async (url:string)=>{
      if(url.endsWith('comp_names_zh.json')){await wait;throw Error('offline');}
      return {updated:'2026-12-08',rows:[{e:'444',t:'a',v:2001,l:'WR',p:'2010TEST01',pn:'Test',pc:'CN',
        c:'Test2026',cn:'Test Open 2026',cc:'CN',d:'2026-01-01'}]};
    });
    const task=runDataTool({tool:'records',event:'444',metric:'average',region:'world'},'zh',read);
    try { await vi.waitFor(()=>expect(read).toHaveBeenCalledTimes(2)); }
    finally { release(); }
    expect((await task).recordHolders).toMatchObject([{p:'2010TEST01',v:2001}]);
  });
});

describe('winning calendar latency',()=>{
  const dateRow=(id:string,date:string)=>({id,name:id,start_date:date,end_date:date});
  const old=dateRow('Old','2025-04-09'), recent=dateRow('New','2026-10-02');
  it.each([true,false])('uses the first complete set of official winning dates, calendar complete = %s',async complete=>{
    vi.useFakeTimers();
    try {
      const id=complete?'2011TEST96':'2011TEST97';
      const read=vi.fn(async (url:string)=>url.endsWith('/competitions')?(complete?[old,recent]:[old]):
        [old,recent].map(c=>({wca_id:id,name:'Test',competition_id:c.id,event_id:'444',
          round_type_id:'f',pos:1,format_id:'a',best:500,average:600})));
      const results=sharedWinHistory(id,read,'444',async()=>{
        await new Promise(resolve=>setTimeout(resolve,1400));
        return new Map([old,recent].map(c=>[c.id,c]));
      });
      await vi.advanceTimersByTimeAsync(240);
      expect(read).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(20);
      expect(read).toHaveBeenCalledTimes(2);
      const done=vi.fn();
      void results.then(done);
      await vi.advanceTimersByTimeAsync(1);
      expect(done).toHaveBeenCalledTimes(complete?1:0);
      await vi.advanceTimersByTimeAsync(1400);
      expect((await results).comps).toEqual([old,recent]);
    } finally {vi.useRealTimers();}
  });
});

it.each(['fast','auto','deep'] as const)('computes supplied rows without a model in %s mode',async mode=>{
  const question='按 AoXR 比两位选手，同场三轮的三阶平均分别是蓝 7、8、9秒，黄 12、10、11秒。两人的Ao3R怎么算，差几秒？';
  const page={lang:'zh',href:'/wca/about/wr_aoxr',title:'AoXR',text:'每轮都有有效平均'};
  const fetcher=vi.fn(async(url:RequestInfo | URL)=>Response.json({pages:[page]}));
  const config={key:'fixture',baseUrl:'https://model.invalid/v1',model:'qwen3.8-flash'};
  const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(5000),
    fetcher,[],undefined,undefined,'UTC',[],mode);
  expect(result.answer).toMatch(/8.*11.*3/);
  expect(fetcher.mock.calls.map(([url])=>String(url))).toEqual([expect.stringContaining('/assistant/pages.json')]);
});
