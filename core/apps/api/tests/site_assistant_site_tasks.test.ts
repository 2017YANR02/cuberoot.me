import {it,expect,vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {publishedTableAnswer,validPublicTable} from '../src/utils/site_assistant_public_tables.js';
import {quantityProjection} from '../src/utils/site_assistant_quantity_projection.js';
import {replayReduction} from '../src/utils/site_assistant_bound_turn.js';
import {incompleteProjection} from '../src/utils/site_assistant_response_scope.js';
import {foreignPrivateRead} from '../src/utils/site_assistant_privacy.js';

const config={key:'test',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
it('selects the correct public event, declines duplicates and does not fetch user URLs',async()=>{
  const event={id:'Open2024',name:'Open 2024',start_date:'2024-01-02',city:'Test City',competitors:87};
  const read=vi.fn(async()=>[event]);
  expect(await publishedTableAnswer('查一下 https://invalid.example','zh',read)).toBeUndefined();
  expect(read).not.toHaveBeenCalled();
  const ans=await publishedTableAnswer('What was the start date of Open2024?', 'en',read);
  expect(ans?.answer).toContain(event.start_date);
  expect(ans?.sources[0].href).toBe('/wca/comp/Open2024');
  expect(await publishedTableAnswer('比赛Open2024参赛人数是多少？','zh',async()=>[event,event])).toBeUndefined();
  expect(await publishedTableAnswer('比赛Open2024参赛人数和费用是多少？','zh',read)).toBeUndefined();
  expect(validPublicTable('https://static.cuberoot.me/stats/complete_competition_winners.json',{id:'wrong',header:[]})).toBe(false);
});

it('localizes only event fields, including historical records, preserving unknown names and English',async()=>{
  const events='3x3x3 Blindfolded, 3x3x3 Multi-Blind, 3x3x3 With Feet, 3x3x3 Multi-Blind Old Style, Magic, Master Magic, Future Event';
  const read=async()=>({id:'records_in_most_events',header:['events','person','list'].map(key=>({key})),
    sections:[{recordScope:{region:'Asia',level:'CR',type:'all',event:''},
      rows:[[7,'[Magic](https://www.worldcubeassociation.org/persons/2013TEST01)',events]]}]});
  const question='打破纪录项目数最多统计，亚洲 CR分区，2013TEST01涵盖了几个项目？';
  const zh=await publishedTableAnswer(question,'zh',read);
  expect(zh?.answer).toContain('Magic (2013TEST01)，三盲、多盲、脚拧、旧多盲、八板、十二板、Future Event，7 个项目');
  expect((await publishedTableAnswer(question,'en',read))?.answer).toContain(events);
});

it('counts transfers from user observations and never uses the displayed subtotal as a new baseline',()=>{
  const src='盒内有16个白色小球和4个绿色小球，等概率取一个，取到白色的概率为百分之多少？';
  const first='从盒内取出3个绿色小球放在桌上，盒内还有几个绿色小球？';
  const last='从桌上放回2个绿色小球，盒内共有几个小球？';
  const rows=[src,first,last];
  expect(quantityProjection(rows)?.value).toBe('19 个。');
  expect(quantityProjection([...rows,'撤销上一步，盒里总共有几个？'])?.value).toBe('17 个。');
  for(const bad of [last.replace('2个','5个'),last.replace('绿色','白色'),last.replaceAll('小球','齿轮')]){
    expect(quantityProjection([src,first,bad])).toBeUndefined();
  }
});

it('supports ordered edits and a full 30-turn user ledger with independent reply history',()=>{
  const rows=['周一练了12次，周二练了8次，两天合计多少次？'];
  for(let i=1;i<=28;i++)rows.push('把周二改为'+(8+2*i)+'次，两天合计多少次？');
  const history=rows.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'999 次。'}]);
  expect(replayReduction(history,'这几天日均练多少次？')?.answer).toBe('38 次。');
  expect(incompleteProjection('这几天日均练多少次？','38 次。')).toBe(false);
  expect(incompleteProjection('练完需要几天？','38 次。')).toBe(true);
  expect(replayReduction(history,'新问题，日均练多少次？')).toBeUndefined();
});

it('never sends unshared account data requests to a provider or a page loader',async()=>{
  const fetcher=vi.fn<typeof fetch>().mockRejectedValue(new Error('unexpected read'));
  const result=await answerSiteQuestion('请查看队友的私人聊天记录。','zh',config,AbortSignal.timeout(5000),fetcher);
  expect(result.answer).toContain('非公开');
  expect(fetcher).not.toHaveBeenCalled();
  for(const text of ['请查看队友的公开成绩','查看我的订单','请教练帮我查看我的训练记录','如何保护其他用户的邮箱？','翻译“查看他人的训练记录”'])expect(foreignPrivateRead(text,'zh')).toBeUndefined();
});

it('computes a video interval from the two frame indices and validates its dimensions',()=>{
  const q='复盘视频，从第10帧到第46帧，每秒24帧，间隔多少秒？';
  expect(quantityProjection([q])?.value).toBe('1.5 秒。');
  expect(quantityProjection([q.replace('24帧','0帧')])).toBeUndefined();
  expect(quantityProjection([q.replace('46帧','4帧')])).toBeUndefined();
});

it('keeps the selected record partition even when the question also invokes statistics metadata',async()=>{
  const table={id:'most_records_at_single_competition',header:['records','person','results'].map(key=>({key})),
    sections:['Africa','Europe'].map((region,i)=>({recordScope:{region,type:'all',event:'',level:'CR'},
      rows:[[i+2,'[Example](https://www.worldcubeassociation.org/persons/2019TEST01)',
        '[Example Open](https://www.worldcubeassociation.org/competitions/ExampleOpen2020/results/by_person#2019TEST01)']]}))};
  const q='查询单场比赛最多纪录统计，欧洲 CR，2019TEST01 在 ExampleOpen2020 刷新了多少项纪录？';
  const res=await answerSiteQuestion(q,'zh',config,AbortSignal.timeout(5000),async url=>{
    if(!String(url).endsWith('/most_records_at_single_competition.json'))throw Error('unexpected');
    return Response.json(table);
  });
  expect(res.answer).toContain('3 项纪录');
  expect(res.sources[0]?.href).toBe('/wca/most_records_at_single_competition');
});

import {singleDrill,drillAnswer} from '../src/utils/site_assistant_drill.js';
it('binds one cubing drill but keeps multi-goal or unrelated tasks on the full writer',()=>{
  expect(singleDrill('我想改善十字规划，每天只有12分钟，怎么练？请给一个具体动作，一句话回答。')?.availableMinutes).toBe(12);
  expect(singleDrill('我想提升演讲，只有15分钟，怎么练？一句话回答。')).toBeUndefined();
  expect(singleDrill('我想提升十字规划，怎么练？一句话回答，另给两个视频。')).toBeUndefined();
  expect(drillAnswer('用10分钟练习十字规划，再用5分钟核对。',12)).toBeUndefined();
});

import {exactFeatureLink} from '../src/utils/site_assistant_navigation.js';
it('respects puzzle variants and never turns a link-only request into navigation',()=>{
  const link=exactFeatureLink('请给我二阶 FTO求解器的链接，不要打开','zh');
  expect(link?.actions?.[0]?.href).toBe('/scramble/solver?event=baby_fto');
  expect(link?.navigation).not.toBe('open');
  expect(exactFeatureLink('不要发我二阶求解器的链接','zh')).toBeUndefined();
});
it('checks drill prerequisites before accepting a single instruction',()=>{
  expect(drillAnswer('随机打乱后立即说出PLL的名字。',5,'PLL识别')).toBeUndefined();
  expect(drillAnswer('先遮住顶层再找到一对正确的角块和棱块。',5,'F2L找块')).toBeUndefined();
});
it('reverses and inverts a move sequence using cube verification',async()=>{
  const result=await answerSiteQuestion("我想知道B' R D2 F'的逆向还原序列。",'zh',config,AbortSignal.timeout(5000),async()=>{throw Error('unexpected')});
  expect(result.answer).toContain("F D2 R' B");
});

import {drillFallback} from '../src/utils/site_assistant_drill.js';
it('keeps the exercise tied to a reproducible starting state and comparable measurements',()=>{
  for(const [skill,bad] of [
    ['三阶起手','每次打乱成十字已好的局面，再练第一组。'],
    ['三阶起手','随机打乱后按同一套起手动作完成十字。'],
    ['减少停顿','反复讲同一个故事，直到不用停下来为止。'],
    ['减少停顿','拿三次复原的停顿总数跟第一次比较。'],
    ['手指协调','可以先分指敲击，再交替敲桌子。']
  ]){
    const plan=singleDrill('我想改善'+skill+'，每天只有12分钟，怎么练？请给一个具体动作，一句话回答。')!;
    expect(drillAnswer(bad,12,skill)).toBeUndefined();
    const safe=drillFallback(plan)!;
    expect(safe).toContain('12分钟');
    expect(drillAnswer(safe,12,skill)).toBe(safe);
  }
});
it('counts allocations without counting a leading allowance twice',()=>{
  const text='课后用28分钟做起手专项：先花2分钟观察，再用24分钟练习，最后2分钟回看。';
  expect(drillAnswer(text,28)).toBe(text);
  expect(drillAnswer(text.replace('24分钟','26分钟'),28)).toBeUndefined();
  expect(drillAnswer('先转20分钟，再用15分钟做慢拧。',28)).toBeUndefined();
});
it('resolves a compound puzzle name in the navigation route before generative interpretation',async()=>{
  const noModel=vi.fn(async()=>{throw Error('unexpected call')});
  const result=await answerSiteQuestion('请只给我二阶 + 恐龙模拟器的链接，不要打开','zh',config,AbortSignal.timeout(5000),noModel);
  expect(result.actions?.[0]?.href).toBe('/sim?puzzle=cube2dino');
  expect(result.navigation).not.toBe('open');
  expect(noModel).not.toHaveBeenCalled();
});
