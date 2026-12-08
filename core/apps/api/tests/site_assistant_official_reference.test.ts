import {describe,expect,it,vi} from 'vitest';
import {officialReference} from '../src/utils/site_assistant_official_reference';

describe('official WCA destinations',()=>{
  const previous={role:'user' as const,content:'请给我选手 2001TEST01 的 WCA 主页'};
  it('keeps the identified competitor for single and average and checks the response identity',async()=>{
    const person={wca_id:'2001TEST01',name:'Example'};
    const read=vi.fn().mockResolvedValue({person,personal_records:{333:{single:{best:421},average:{best:575}}}});
    const q='刚刚那位选手的三阶最佳单次和平均分别是多少？';
    const answer=await officialReference(q,[previous],read);
    expect(answer?.answer).toContain('4.21 秒');
    expect(answer?.answer).toContain('5.75 秒');
    expect(answer?.sources[0].href).toBe('https://www.worldcubeassociation.org/persons/2001TEST01');
    person.wca_id='2001TEST02';
    expect(await officialReference(q,[previous],read)).toBeUndefined();
  });
  it('uses the correct event, metric and represented country for two rank scopes',async()=>{
    const read=vi.fn().mockResolvedValue({person:{name:'Example',wca_id:'2001TEST01',country_iso2:'JP'},personal_records:{222:{average:{country_rank:8,world_rank:97}}}});
    const q='2001TEST01二阶平均的日本排名和世界排名';
    expect((await officialReference(q,[],read))?.answer).toContain('日本排第 8，世界排第 97');
    expect(await officialReference(q.replace('日本','中国'),[],read)).toBeUndefined();
  });
  it('leaves competing identities and additional requests to the planner',async()=>{
    const read=vi.fn();
    expect(await officialReference('他三阶最好单次和平均各多少秒？',[{...previous,content:'2001TEST01 跟 2001TEST02'}],read)).toBeUndefined();
    expect(await officialReference('给我选手2001TEST01的WCA主页和三阶成绩',[],read)).toBeUndefined();
    expect(read).not.toHaveBeenCalled();
  });
});
