import { describe, expect, it, vi } from 'vitest';
import { correctedAo5 } from '../src/utils/site_assistant_calculation.js';
import { catalogSuperlative } from '../src/utils/site_assistant_competition_count.js';
import { upcomingDirectoryRequest, withDirectoryEvents } from '../src/utils/site_assistant_competition_lookup.js';
import { formulaGuidance } from '../src/utils/site_assistant_formula_guidance.js';
import { currentTimedRecord, publicLeaderboard } from '../src/utils/site_assistant_public_queries.js';
import { personalCityRequest } from '../src/utils/site_assistant_city.js';

describe('corrections and archived multi-part requests',()=>{
  it('recognizes a bilingual leaderboard title without dropping country and time filters',()=>{
    const title='请直接读本站统计榜「最多第四名」（Most 4th places），告诉我前三位选手的英文姓名和次数。';
    expect(publicLeaderboard(title)).toBe('fourths');
    expect(publicLeaderboard('今年'+title)).toBeUndefined();
    expect(publicLeaderboard('法国'+title)).toBeUndefined();
  });
  it('retains the event across adjacent record questions only',()=>{
    const first={role:'user',content:'四阶单次世界记录是多少'};
    expect(currentTimedRecord('平均呢？',[first])).toMatchObject({event:'444',metric:'average'});
    expect(currentTimedRecord('平均呢？',[first,{role:'user',content:'今年江苏的比赛呢'}])).toBeUndefined();
    expect(currentTimedRecord('平均呢？',[{...first,content:'2020年'+first.content}])).toBeUndefined();
  });
  const first='五次成绩 7.31、11、13、14、DNF，按 WCA 规则平均是多少？列出被去掉的成绩。';
  it('uses unique previous solves and disallows ambiguous replacements',()=>{
    expect(correctedAo5(first,[],'zh')).toContain('去掉 7.31 和 DNF');
    expect(correctedAo5('把 13.00 改为 DNS，平均是多少？',[{role:'user',content:first}],'zh')).toContain('Ao5 = DNF');
    expect(correctedAo5('把 13 改为 DNS，平均是多少？',[{role:'user',content:first.replace('11','13')}],'zh')).toBeUndefined();
  });
  it('counts overlapping days, not only competitions starting on that day',async()=>{
    const read=vi.fn(async()=>['01','02'].map(day=>({country:'CN',id:'A'+day,start_date:'2026-01-'+day,end_date:'2026-01-02'})));
    expect((await catalogSuperlative('哪一天同时举行的比赛场数最多？','2026-02-01',read))?.answer).toMatch(/2 场.*2026-01-02/);
    for(const q of ['中国同一天最多有几场比赛','哪天开赛的比赛最多','2024年比赛最多的一天'])expect(await catalogSuperlative(q,'2026-02-01',read)).toBeUndefined();
    expect(read).toHaveBeenCalledTimes(1);
  });
  it('attaches events by competition ID and keeps missing lists distinct from no',()=>{
    const q='接下来中国有哪些比赛，按时间列前三场，标出哪场有斜转和五魔方。';
    expect(upcomingDirectoryRequest(q,[])).toMatchObject({limit:3,country:'CN'});
    const table=withDirectoryEvents({kind:'table',title:'比赛',columns:['赛事'],rows:[['B'],['A'],['C']],links:['/wca/comp/B','/wca/comp/A','/wca/comp/C']},q,
      {competitions:[{id:'A',events:['minx']},{id:'B',events:['sk']}]});
    expect(table.rows).toEqual([['B','有','无'],['A','无','有'],['C','未公布','未公布']]);
    expect(personalCityRequest('我去泉州多少次比赛了',[])).toMatchObject({city:'泉州'});
  });
  it('requires both the selected competitor and the annotated move line',async()=>{
    const history=[{role:'assistant' as const,content:'puzzle=3x3; set=pll; offset=0; total=1; display=both\n1. Ga [caseId=4; alternative=0/1] (/alg/3x3/pll#Ga)\nR U'}];
    const row={personId:'2018ABCD01',id:123,visibility:'public',pll:'PLL-Ga',event:'3x3',solution:'R U // PLL-Ga'};
    const run=(details:object)=>formulaGuidance('其中2018ABCD01用的是哪个',history,async url=>url.includes('/list?')?[row]:{...row,...details});
    expect((await run({}))?.answer).toContain('与卡片一致');
    for(const data of [{personId:'2018ABCD02'},{visibility:'private'},{solution:'R U // PLL-Gb'},{solution:'R ... U // PLL-Ga'}])
      expect((await run(data))?.sources).toHaveLength(0);
  });
  it('clarifies an unmatched Square-1 method and avoids unrelated formulas',async()=>{
    const read=vi.fn();
    const choice=await formulaGuidance('Square-1 的 Lars 公式',[],read);
    expect(choice?.clarificationOptions?.some(o=>o.compose)).toBe(true);
    expect(choice?.artifacts).toBeUndefined();
    expect(await formulaGuidance('这是避免转体用的吗',[],read)).toBeUndefined();
    expect(read).not.toHaveBeenCalled();
  });
});
