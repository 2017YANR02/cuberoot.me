import {describe, expect, it} from 'vitest';
import {catalogSuperlative} from '../src/utils/site_assistant_competition_count';

const events=[
  {id:'a',name:'A',country:'CN',start_date:'2026-01-01',end_date:'2026-01-03',competitors:50},
  {id:'b',name:'B',country:'CN',start_date:'2026-01-03',end_date:'2026-01-03',competitors:50},
  {id:'c',name:'C',country:'CN',start_date:'2026-01-03',end_date:'2026-01-04',competitor_limit:500},
  {id:'d',name:'D',country:'CN',start_date:'2026-01-04',end_date:'2026-01-05',competitors:90},
];

describe('published competition directory extrema',()=>{
  it('compares attendance only, retains ties and identifies missing values',async()=>{
    const r=await catalogSuperlative('今年中国规模最大的魔方比赛是哪个','2026-01-04',async()=>events);
    expect(r?.answer).toContain('50 人');
    expect(r?.answer).toContain('1 场缺少人数');
    expect(r?.sources.map(s=>s.id)).toEqual(['comp:a','comp:b','wca:past-competitions']);
  });
  it('counts both ends of multi-day events as competition days',async()=>{
    const r=await catalogSuperlative('WCA最多一天同时进行的比赛有多少场','2026-01-04',async()=>events);
    expect(r?.answer).toContain('3 场');
    expect(r?.answer).toContain('2026-01-03');
  });
});
