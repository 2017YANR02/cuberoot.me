import postgres from 'postgres';
import { assistantAnswerHistory, type AssistantMessage } from '@cuberoot/shared/site-assistant';
import { isPerformanceRequest, performanceAnswer } from '../src/utils/site_assistant_performance.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { QueryRunner } from '../src/db/connection.js';
import { findAssistantPeople } from '../src/utils/site_assistant_people.js';

describe('assistant name resolution',()=>{
  it.each(['马致远','马志远','马智远','ma zhi yuan','Mǎ Zhì Yuǎn','MAZHIYUAN'])('uses the same tone-free key for %s',async input=>{
    const run:QueryRunner=async(sql,params=[])=>{
      expect(sql).not.toContain(input);
      expect(params.slice(4,8)).toEqual([9,'mazhiyuanmazhiyuan','mazhiyuan','mazhiyuan']);
      expect(params.slice(-2)).toEqual(['mazhiyuan','mazhiyuan']);
      return [];
    };
    expect(await findAssistantPeople(input,run)).toEqual([]);
  });
  it('rejects a different spoken name even when the joined Latin letters coincide', async () => {
    const run: QueryRunner = async <T>() => [
      {wcaId:'2016LONG06',name:'Liyun Long (龙李昀)',matchRank:2},
      {wcaId:'2009LIYU01',name:'Yunlong Li (李云龙)',matchRank:1},
    ] as T[];
    expect((await findAssistantPeople('李云龙',run)).map(p=>p.wcaId)).toEqual(['2009LIYU01']);
  });
  it('preserves equally strong matches and excludes weaker substring candidates',async()=>{
    const run:QueryRunner=async <T>()=>[
      {wcaId:'2012MAZH01',name:'Zhiyuan Ma (马志远)',country:'China',matchRank:2},
      {wcaId:'2013MAZH01',name:'Zhiyuan Ma (马智远)',country:'China',matchRank:2},
      {wcaId:'2014MAZH01',name:'Longer name',country:'China',matchRank:3},
    ] as T[];
    expect((await findAssistantPeople('马致远',run)).map(row=>[row.wcaId,row.match])).toEqual([
      ['2012MAZH01','pinyin'],['2013MAZH01','pinyin'],
    ]);
  });
});

describe('annual WCA attempt counts', () => {
  it.each([
    '今年有多少个 sub3？', 'WCA 在今年中有多少个 sub-3 的成绩？',
    '请问今年三阶魔方单次成绩低于3秒的共有几把？', '2026年全球3×3单次有几把 SUB 3？',
  ])('routes the whole question to the same official count: %s', async question => {
    expect(isPerformanceRequest(question, [])).toBe(true);
    const run: QueryRunner = async <T>(_sql: string, params: unknown[] = []) => {
      expect(params).toEqual(['2026-01-01', '2027-01-01', 300, 300]);
      return [{n: 7}] as T[];
    };
    const result = await performanceAnswer(question, [], '2026-12-06', async () => [], run);
    expect(result?.answer).toContain('2026 年全球三阶有效单次严格低于 3 秒的共有 7 把');
  });

  it('uses the public round results when the mirror is missing, and requires proof of coverage', async () => {
    const unavailable: QueryRunner = async () => { throw Error('local mirror unavailable'); };
    const rows = Array.from({length:100}, (_, i) => ({
      rank:i + 1, value:i === 0 ? 275 : 300, compDate:'2026-12-01',
      attempts:i === 0 ? [275, 299, 300, -1, 0] : [300],
    }));
    const page = {event:'333', type:'single', year:2026, page:1, country:'', month:0, q:'',
      gender:'all', size:100, total:500, rows};
    const ask = (result: typeof page) => performanceAnswer('今年有多少个 sub3？', [], '2026-12-06',
      async () => [], unavailable, async () => result);
    expect((await ask(page))?.answer).toContain('共有 2 把');
    expect((await ask({...page, rows:rows.map(r => ({...r, value:300}))}))?.answer).toContain('共有 0 把');
    for (const partial of [
      {...page, year:2025}, {...page, total:0, rows:[]},
      {...page, rows:rows.slice(1)}, {...page, rows:[{...rows[0], attempts:[]}, ...rows.slice(1)]},
      {...page, rows:rows.map(r => ({...r, value:275, attempts:[275]}))},
    ]) expect((await ask(partial))?.answer).toContain('暂时无法统计');
  });

  it('clarifies one missing field at a time, preserving the supplied scope for clicks and typed replies', async () => {
    let queries = 0;
    const run: QueryRunner = async <T>(_sql: string, params: unknown[] = []) => {
      queries++;
      expect(params).toEqual(['2024-01-01', '2025-01-01', 425, 425]);
      return [{n: 6}] as T[];
    };
    const history: AssistantMessage[] = [];
    async function ask(input: string) {
      const reply = await performanceAnswer(input, history, '2026-12-06', async () => [], run);
      expect(reply).toBeDefined();
      history.push({role:'user',content:input},{role:'assistant',content:assistantAnswerHistory(reply!, 'https://cuberoot.me')});
      return reply!;
    }
    expect((await ask('三阶达标的有几把？')).clarificationOptions?.map(o=>o.label)).toEqual(['今年','去年']);
    expect((await ask('按2024年算')).clarificationOptions?.map(o=>o.label)).toEqual(['低于 3 秒','低于 5 秒','低于 10 秒']);
    expect((await ask('第四项')).clarificationOptions).toHaveLength(3);
    expect(queries).toBe(0);
    expect((await ask('4.25秒')).answer).toContain('共有 6 把');
    expect((await ask('有多少个 sub4.25？')).answer).toContain('2024 年');
  });

  it('binds each option and typed ordinal to the original threshold', async () => {
    const question = '有多少个 sub3？';
    const noQuery:QueryRunner = async () => { throw Error('Unexpected database lookup'); };
    const result = await performanceAnswer(question, [], '2026-12-06', async()=>[], noQuery);
    const history:AssistantMessage[] = [{role:'user',content:question},{role:'assistant',content:result!.answer}];
    for (const reply of ['第二项', result!.clarificationOptions![1].reply]) {
      const run:QueryRunner = async <T>(_sql:string, params:unknown[]=[]) => {
        expect(params).toEqual(['2025-01-01','2026-01-01',300,300]);
        return [{n:2}] as T[];
      };
      expect((await performanceAnswer(reply,history,'2026-12-06',async()=>[],run))?.answer).toContain('共有 2 把');
    }
    expect(await performanceAnswer('去年只看上海',history,'2026-12-06',async()=>[],noQuery)).toBeUndefined();
  });

  it.each(['我今年有多少个 sub3？', '今年四阶有多少个 sub3？', '今年有哪些人 sub3？',
    '今年中国有多少个 sub3？', '今年三阶平均有多少个 sub3？', '今年有多少个 sub3，分别是谁？',
    '今年有多少个 sub3 分钟？', '三阶2.99秒算不算sub3？', '今年有多少个低于3秒的视频？',
  ])('preserves other scopes: %s', question => {
    expect(isPerformanceRequest(question, [])).toBe(false);
  });
});

it('compares public round results after a missing import and distinguishes unavailable data from zero rounds', async () => {
  const ids = ['2023GENG02','2019WANY36'];
  const lookup = async (id:string) => [{wcaId:id,name:id,country:'CN',match:'id' as const}];
  const unavailable:QueryRunner = async () => {throw Error('missing local import');};
  const ask = async (returnedId:string) => performanceAnswer('对比今年'+ids.join('和')+'的三阶平均',[],'2026-12-07',lookup,unavailable,async url=>{
    const id = new URL(url).searchParams.get('wcaId')!;
    return {wcaId:id===ids[0]?id:returnedId,results:[
      {event_id:'333',average:id===ids[0]?432:-1,date:'2026-01-01'},
      {event_id:'333',average:320,date:'2025-12-31'},
      {event_id:'222',average:140,date:'2026-02-01'}]};
  });
  expect((await ask(ids[1]))?.artifacts?.[0]).toMatchObject({rows:[[ids[0],'4.32','1'],[ids[1],'—','0']]});
  expect((await ask(ids[0]))?.artifacts?.[0]).toMatchObject({rows:[[ids[0],'4.32','1'],[ids[1],'—','—']]});
});

// Opt-in PostgreSQL check uses only a connection-local temporary table; it
// neither needs WCA data nor changes application tables or schemas.
const enabled=process.env.ASSISTANT_PEOPLE_PG_TEST==='1';
const db=postgres({host:'127.0.0.1',port:Number(process.env.ASSISTANT_PEOPLE_PG_PORT ?? 5433),username:'postgres',password:process.env.ASSISTANT_PEOPLE_PG_PASSWORD ?? 'dev',database:'postgres',max:1});
const run:QueryRunner=async<T>(text:string,params:unknown[]=[])=>{
  let index=0;
  return await db.unsafe(text.replace(/\?/g,()=>`$${++index}`),params as never[]) as unknown as T[];
};
afterAll(()=>db.end());
describe.skipIf(!enabled)('assistant name search PostgreSQL semantics',()=>{
  beforeAll(async()=>{
    await db`CREATE TEMP TABLE wca_person_ranks (wca_id text, is_avg boolean, ranks_world integer[])`;
    await db`INSERT INTO wca_person_ranks VALUES ('2013MAZH01', true, ARRAY[2]), ('2012MAZH01', true, ARRAY[35])`;
    await db`CREATE TEMP TABLE wca_persons (wca_id text, name text, country_id text)`;
    await db`INSERT INTO wca_persons VALUES
      ('2012MAZH01','Zhiyuan Ma (马志远)','China'),
      ('2013MAZH01','Zhiyuan Ma (马智远)','China'),
      ('2014MAZH01','Zhiyuanming Ma (马志远明)','China'),
      ('2015WANY01','Yiheng Wang (王艺衡)','China'),
      ('2016OUYA01','Yiming Ouyang (欧阳一鸣)','China'),
      ('2012PARK03','Max Park','USA'),
      ('2017PARK01','Max Parker','USA')`;
  });
  it('counts each qualifying attempt and compares only the selected competitors and year', async () => {
    await db`CREATE TEMP TABLE wca_person_results (wca_id text, event_id text, comp_date date, best int, average int, attempts int[])`;
    await db`INSERT INTO wca_person_results VALUES
      ('2013MAZH01','333','2026-02-01',280,520,ARRAY[280,299,300,-1,0]),
      ('2015WANY01','333','2026-03-01',300,510,ARRAY[300,540,600]),
      ('2013MAZH01','333','2025-02-01',270,490,ARRAY[270,280,290])`;
    const lookup = (name:string) => findAssistantPeople(name,run);
    await db`CREATE TEMP TABLE wca_results_flat AS SELECT event_id, comp_date, false AS is_avg, best AS value, attempts, wca_id, 'SameEvent' AS comp_id FROM wca_person_results`;
    await db`INSERT INTO wca_results_flat(event_id,comp_date,is_avg,value,attempts) VALUES
      ('333','2026-02-01',true,270,ARRAY[280,299,300,-1,0]),
      ('222','2026-02-01',false,150,ARRAY[150,-2])`;
    const count = await performanceAnswer('今年三阶单次有多少把低于3秒？',[],'2026-06-01',lookup,run);
    expect(count?.answer).toContain('共有 2 把');
    expect((await performanceAnswer('今年有多少人 sub3？',[],'2026-06-01',lookup,run))?.answer).toContain('共有 1 名选手');
    const all=await performanceAnswer('今年三阶不超过3秒的有几把、多少人、多少场比赛？',[],'2026-06-01',lookup,run);
    expect(all?.answer).toContain('共有 4 把、2 名选手、1 场比赛');
    for (const [question, expected] of [
      ['今年有多少个 sub3？', '共有 2 把'], ['去年有多少个 sub3？', '共有 3 把'],
      ['今年有多少个 sub2.80？', '共有 0 把'], ['2024年有多少个 sub3？', '暂时无法统计'],
    ]) {
      expect((await performanceAnswer(question, [], '2026-06-01', lookup, run))?.answer).toContain(expected);
    }
    const pair = '对比今年2013MAZH01和2015WANY01的三阶平均';
    const comparison = await performanceAnswer(pair,[],'2026-06-01',lookup,run);
    expect(comparison?.answer).toBe('王艺衡的年度最佳平均快 0.10 秒。');
    expect(comparison?.artifacts?.[0]).toMatchObject({
      rows:[['马智远','5.20','1'],['王艺衡','5.10','1']],
      links:['/wca/persons/2013MAZH01','/wca/persons/2015WANY01'],
    });
    const chosen = [{role:'assistant' as const, content:'Referenced destinations:\n王艺衡 (/wca/persons/2015WANY01)\n\n选定的选手'}];
    const prompt = '他跟马志远比，2026年三阶平均谁快多少？各自有效轮数也给我。';
    const disambiguation = await performanceAnswer(prompt, chosen, '2026-06-01', lookup, run);
    const reply = disambiguation?.clarificationOptions?.find(option => option.label.includes('2013MAZH01'))?.reply;
    expect(reply).toBe('对比2026年2015WANY01和2013MAZH01的三阶平均');
    const confirmed = await performanceAnswer(reply!, [], '2026-06-01', lookup, run);
    expect(confirmed?.answer).toBe(comparison?.answer);
    const history = [{role:'assistant' as const, content:'Referenced destinations:\n王艺衡 (/wca/persons/2015WANY01)\n马智远 (/wca/persons/2013MAZH01)\n\n2026 年三阶比赛平均成绩'}];
    const switched = await performanceAnswer('还是他俩，换成2025年的数据。', history, '2026-06-01', lookup, run);
    expect(switched?.artifacts?.[0]).toMatchObject({rows:[['王艺衡','—','0'],['马智远','4.90','1']]});
    expect(switched?.answer).toContain('不足以比较');

  });
  it.each(['马致远','ma zhi yuan','MAZHIYUAN','Zhiyuan Ma','Mǎ Zhì Yuǎn'])('finds every phonetic candidate for %s',async input=>{
    expect((await findAssistantPeople(input,run)).map(row=>row.wcaId)).toEqual(['2013MAZH01','2012MAZH01']);
  });
  it('ranks namesakes and homophones together while resolving explicit IDs exactly',async()=>{
    expect((await findAssistantPeople('马志远',run)).map(row=>[row.wcaId,row.match])).toEqual([['2013MAZH01','pinyin'],['2012MAZH01','exact']]);
    expect((await findAssistantPeople('max park',run)).map(row=>[row.wcaId,row.match])).toEqual([['2012PARK03','exact']]);
    expect((await findAssistantPeople('2013mazh01',run)).map(row=>[row.wcaId,row.match])).toEqual([['2013MAZH01','id']]);
  });
  it('matches different Chinese characters and compound surnames through WCA romanization',async()=>{
    expect((await findAssistantPeople('王一恒',run)).map(row=>row.wcaId)).toEqual(['2015WANY01']);
    expect((await findAssistantPeople('欧阳一明',run)).map(row=>row.wcaId)).toEqual(['2016OUYA01']);
  });
  it('preserves partial search and treats SQL/wildcard input literally',async()=>{
    expect((await findAssistantPeople('Max',run)).map(row=>row.wcaId)).toEqual(['2012PARK03','2017PARK01']);
    for(const input of ['不存在的名字',"%' OR 1=1 --",'___',''])expect(await findAssistantPeople(input,run)).toEqual([]);
  });
});

it('keeps separate attempts from a round when ranking annual single results',async()=>{
  const round={rank:1,value:251,compDate:'2026-09-01',attempts:[251,269,-1],wcaId:'2023GENG02',name:'Xuanyi Geng (耿暄一)',compId:'Example2026',compName:'Example'};
  const page={event:'333',type:'single',year:2026,month:0,country:'',gender:'all',q:'',size:100,page:1,total:2,
    rows:[round,{...round,rank:2,value:275,attempts:[275]}]};
  const ask=(data:typeof page)=>performanceAnswer('今年三阶魔方单次最快的2个成绩',[],'2026-12-07',async()=>[],undefined,async()=>data);
  const table=(await ask(page))?.artifacts?.[0];
  expect(table?.kind==='table' && table.rows.map(row=>row[0])).toEqual(['2.51','2.69']);
  expect((await ask({...page,year:2025}))?.artifacts).toBeUndefined();
  expect((await ask({...page,rows:[round]}))?.artifacts).toBeUndefined();
});

it('reads the tail of the annual average ranking when the last page holds too few rows',async()=>{
  const ask='去年三阶平均最慢的3个成绩';
  const read=async(url:string)=>{
    const page=Number(new URL(url).searchParams.get('page')??1);
    expect(new URL(url).searchParams.get('year')).toBe('2025');
    return {event:'333',type:'average',year:2025,month:0,country:'',gender:'all',q:'',size:100,page,total:101,
      rows:Array.from({length:page===1?100:1},(_,i)=>{const rank=(page-1)*100+i+1;return {rank,value:rank*100,compDate:'2025-03-01',attempts:[],wcaId:'2019WANY36',name:'Wang',compId:'Example2025',compName:'Example'};})};
  };
  const table=(await performanceAnswer(ask,[],'2026-12-07',async()=>[],undefined,read))?.artifacts?.[0];
  expect(table?.kind==='table' && table.rows.map(r=>r[0])).toEqual(['1:41.00','1:40.00','1:39.00']);
});
