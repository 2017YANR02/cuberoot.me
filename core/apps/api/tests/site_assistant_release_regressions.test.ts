import {expect,it,vi} from 'vitest';
import {importedWinner} from '../src/utils/site_assistant_round.js';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {pllCornerRecognition} from '../src/utils/site_assistant_branch_execution.js';
import {validateCalendar,feeds} from '../src/utils/site_assistant_calendar.js';
import {publicCountAnswer} from '../src/utils/site_assistant_competition_count.js';
import {publicCountRequest} from '../src/utils/site_assistant_competition_scope.js';

it('keeps a local penalty on the supplied solve and shows the trim before averaging',async()=>{
  const question='三阶五次成绩为 10、12、DNF、13、14（未加罚，需 +2），请计算这组 Ao5，列出计算过程。';
  const fetcher=vi.fn<typeof fetch>().mockRejectedValue(Error('Unexpected network read'));
  const reply=await answerSiteQuestion(question,'zh',null,AbortSignal.timeout(3000),fetcher);
  expect(reply.answer).toContain('13.67');
  expect(reply.answer).toContain('去掉 10 和 DNF');
  expect(reply.averages?.[0].inputs).toEqual(['10','12','DNF','13','16.00']);
  expect(fetcher).not.toHaveBeenCalled();
  expect(resolveAo5(question.replace('未加罚','已加罚'),[],'zh')).toBeUndefined();
  expect(resolveAo5(question.replace('12、','12（+2）、'),[],'zh')?.scope.inputs).toEqual(['10','14.00','DNF','13','16.00']);
});
it('separates edge-only and adjacent-corner cases without inventing a swap',async()=>{
  const question='我练三阶 PLL 时，Ub 和 Jb 总是看错。请用两句话说明应该优先观察哪里，并给一个具体练习方法。';
  const result=await answerSiteQuestion(question,'zh',null,AbortSignal.timeout(3000),vi.fn<typeof fetch>());
  expect(result.answer).toContain('四个侧面');
  expect(result.answer).toContain('只有一个侧面');
  expect(pllCornerRecognition('PLL Ja 和 Jb 怎么区分？','zh')).toBeUndefined();
  expect(pllCornerRecognition('翻译 PLL Ua 和 T 怎么区分？','zh')).toBeUndefined();
});
it('uses ordered official finals, preserves ties and rejects ambiguous rounds',async()=>{
  const first={pos:1,wca_id:'2022TEST01',name:'Test One',average:1222,best:1040,format_id:'a',round_type_id:'f'};
  const second={...first,wca_id:'2022TEST02',name:'Test Two'};
  const load=vi.fn(async()=>[first,second]);
  const answer=await importedWinner('TestOpen2026','333','测试赛','zh',load);
  expect(load).toHaveBeenCalledWith(expect.objectContaining({round:'final',event:'333',compId:'TestOpen2026'}));
  expect(answer?.artifacts?.[0]).toMatchObject({rows:[['1','Test One','10.40','12.22'],['1','Test Two','10.40','12.22']]});
  expect(await importedWinner('TestOpen2026','333','测试赛','zh',async()=>[first,{...second,round_type_id:'c'}])).toBeUndefined();
});
it.each([0,2000])('uses the verified catalog on warm and cold reads (%i ms)',async(delay)=>{
  const row={id:'TestOpen2026',name:'Test Open 2026',country:'CA',start_date:'2026-03-12',end_date:'2026-03-12',events:['333']};
  const bundle={past:[row],upcoming:[row,{...row,id:'OtherOpen2026'}],names:{Test:'测试'},countries:[{iso2:'CA',continent_id:'_North America'}]};
  validateCalendar(bundle,new Date().toISOString().slice(0,10));
  const question='2026 年北美洲有多少场 WCA 比赛？';
  const ready=new Promise<void>(resolve=>setTimeout(resolve,delay));
  const answer=await publicCountAnswer(publicCountRequest(question,[])!,'zh',AbortSignal.timeout(4500),
    {question,normalizedQuestion:question},async url=>{
      await ready;
      return url===feeds.countries?bundle.countries:url===feeds.past?bundle.past:bundle.upcoming;
    },true);
  expect(answer.sources[0].statistics?.competitionCount).toMatchObject({total:2,byEvent:{333:2}});
});
