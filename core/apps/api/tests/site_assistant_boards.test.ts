import { expect, it, vi } from 'vitest';
import { FUN_STATS, funStatsPath } from '@cuberoot/shared/site-assistant';
import { answerSiteQuestion } from '../src/utils/site_assistant';
import { funBoardRequest } from '../src/utils/site_assistant_fun_board';
import { assistantAnswerContext } from '../src/utils/site_assistant_context';

it.each(FUN_STATS)('recognizes both published names for $id',stat=>{
  for(const name of [stat.zh,stat.en]){
    const req=funBoardRequest(name)!;
    expect(req?.id).toBe(stat.id);
    const path=funStatsPath(stat,{...req,selEvents:new Set(),availableEvents:new Set(),size:100});
    expect(path.split('?')[0]).toBe(stat.endpoint);
    const params=new URL(path,'http://localhost').searchParams;
    for(const [key,value] of Object.entries(stat.fixed??{}))expect(params.get(key)).toBe(value);
  }
});
it('retains board, event, limit, and metric across explicit region changes',async()=>{
  const read=vi.fn();
  const first=await answerSiteQuestion('中国四阶平均无冕之王前5名','zh',null,AbortSignal.timeout(5000),read);
  expect(first.funBoard).toMatchObject({region:'CN',event:'444',typeAvg:true,limit:5});
  const prior=assistantAnswerContext(first);
  expect(funBoardRequest('换成日本呢？',prior?.queryScope)).toMatchObject({region:'JP',event:'444',typeAvg:true,limit:5});
  expect(funBoardRequest('法国的奖牌榜')).toBeUndefined();
  expect(funBoardRequest('我有多少奖牌？',prior?.queryScope)).toBeUndefined();
  expect(read).not.toHaveBeenCalled();
});
it('asks which values to compare without presenting a data or page selector',async()=>{
  const read=vi.fn();
  const answer=await answerSiteQuestion('核对站内趣味统计表格','zh',null,AbortSignal.timeout(5000),read);
  expect(answer.inspectPage).toBe(true);
  expect(answer.answer).toContain('核对哪项数据');
  expect(answer.answer).not.toContain('选择');
  expect(answer.sources).toEqual([]);
  expect(read).not.toHaveBeenCalled();
});

it('routes scoped follow-ups to the same user read without sending private data to a provider',async()=>{
  const fetcher=vi.fn();
  const result=await answerSiteQuestion('那用的魔方呢？','zh',null,AbortSignal.timeout(5000),fetcher,
    [{role:'user',content:'复盘 126 的详情'},{role:'assistant',content:'Private response'}]);
  expect(result.inspectPage).toBe(true);
  expect(result.answer).not.toMatch(/126|Private|选择|字段/);
  expect(result.sources).toEqual([]);
  expect(fetcher).not.toHaveBeenCalled();
});

it('asks for a business subject without launching a field explorer',async()=>{
  const read=vi.fn();
  const result=await answerSiteQuestion('打开数据目录','zh',null,AbortSignal.timeout(5000),read);
  expect(result.inspectPage).toBeFalsy();
  expect(result.answer).toContain('课程进度');
  expect(read).not.toHaveBeenCalled();
});

it('carries query selectors across the queue without reading from a contradictory truncated transcript',async()=>{
  const fetcher=vi.fn();
  const previous={path:'/v1/recon/:id',params:{id:'850'}};
  const result=await answerSiteQuestion('器材呢？','zh',null,AbortSignal.timeout(5000),fetcher,
    [{role:'user',content:'复盘 772 的详情'}],undefined,undefined,'UTC',[],'auto',{resourceTask:previous});
  expect(result.resourceTask).toEqual({...previous,detail:'器材'});
  expect(result.answer).not.toContain('850');
  expect(fetcher).not.toHaveBeenCalled();
});
