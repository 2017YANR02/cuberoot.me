import { describe,expect,it,vi } from 'vitest';
import { answerSiteQuestion,canReadPublicResult } from '../src/utils/site_assistant.js';
import { rankSumRequest } from '../src/utils/site_assistant_rank_sum.js';
import { withTransaction } from '../src/db/connection.js';
import type { AssistantMessage } from '@cuberoot/shared/site-assistant';

vi.mock('../src/db/connection.js',async importOriginal=>({...await importOriginal<typeof import('../src/db/connection.js')>(),withTransaction:vi.fn()}));
const thread:AssistantMessage[]=[
  {role:'user',content:'所有项目综合排名第一的选手是谁'},
  {role:'assistant',content:'你想怎么综合，例如把各项目名次相加，还是按成绩积分汇总？'},
  {role:'user',content:'按名次相加'},
  {role:'assistant',content:'按单次、平均还是两者都计入？'},
  {role:'user',content:'平均'},
];
const skipPrompt:AssistantMessage={role:'assistant',content:'选手在某个项目没有平均成绩时，要跳过该项目还是加罚分？'};
describe('all-event rank sum follow-ups',()=>{
  it.each([
    ['不计入排名内',skipPrompt.content,'skip'],
    ['不计入排名内','缺项的选手要不要计入排名？','complete'],
    ['不计入排名内','要排除缺项的选手，还是跳过没有成绩的项目？','clarify'],
    ['不计入排名内','你说的是哪一个？','clarify'],
    ['跳过没有成绩的项目','','skip'],
    ['只看全项都有成绩的选手','','complete'],
    ['按参赛人数加一','','penalty'],
  ])('resolves %s using the preceding question (%s)',(q,reply,missing)=>{
    expect(rankSumRequest(q,[...thread,{role:'assistant',content:reply}])).toMatchObject({sum:true,metric:'average',missing});
  });
  it('does not take over personal, national, historical, or unrelated follow-ups',()=>{
    for(const q of ['中国所有项目综合排名第一的选手是谁','去年所有项目综合排名第一的选手是谁','我的平均排名','如何解释综合排名第一']) expect(rankSumRequest(q,[])).toBeUndefined();
    expect(rankSumRequest('平均',[...thread,skipPrompt,{role:'user',content:'帮我分析训练成绩'}])).toBeUndefined();
    expect(rankSumRequest('不计入排名内',[])).toBe('missing-ranking-context');
    expect(rankSumRequest('平均',[])).toBeUndefined();
  });
  it('answers the original exchange with no model or network lookup and returns all first-place ties',async()=>{
    const fetcher=vi.fn<typeof fetch>(),run=vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([])
      .mockResolvedValueOnce([{wca_id:'A',name:'Alice',total:4,events_done:1,tied:2},{wca_id:'B',name:'Bob',total:4,events_done:2,tied:2}]);
    vi.mocked(withTransaction).mockImplementationOnce(callback=>callback(run));
    const history:AssistantMessage[]=[];
    for(const q of ['所有项目综合排名第一的选手是谁','按名次相加','平均','不计入排名内']) {
      expect(canReadPublicResult({question:q,history,provider:'bailian'})).toBeTruthy();
      const result=await answerSiteQuestion(q,'zh',null,AbortSignal.timeout(3000),fetcher,history);
      history.push({role:'user',content:q},{role:'assistant',content:result.answer});
      if(q==='平均') expect(result.answer).toContain('没有成绩的项目');
      if(q==='不计入排名内') {
        expect(result.answer).toMatch(/2 人并列第一.*4.*Alice、Bob/);
        expect(result.sources[0].href).toBe('https://www.worldcubeassociation.org/export/results');
      }
    }
    expect(fetcher).not.toHaveBeenCalled();
    expect(withTransaction).toHaveBeenCalledTimes(1);
    expect(run.mock.lastCall?.[1]).toEqual([true]);
  });
});
