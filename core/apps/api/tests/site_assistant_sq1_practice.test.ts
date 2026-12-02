import {describe,expect,it,vi} from 'vitest';
import {assistantAnswerHistory} from '@cuberoot/shared/site-assistant';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {squareOnePractice} from '../src/utils/site_assistant_cubing_help.js';

describe('Square-1 practice advice',()=>{
  it.each(['auto','fast','deep'] as const)('answers the original question without the model or page index in %s mode', async mode=>{
    const fetcher=vi.fn<typeof fetch>();
    const answer=await answerSiteQuestion('SQ1 怎么练习','zh',null,AbortSignal.timeout(3000),fetcher,[],undefined,undefined,'UTC',[],mode);
    expect(fetcher).not.toHaveBeenCalled();
    expect(answer.answer).toContain('30°');
    expect(answer.answer).toContain('复形');
    expect(answer.answer).toContain('排列');
    expect(answer.sources.map(s=>s.href)).toEqual(['/alg/sq1/train','/alg/sq1/algorithm-trainer']);
    expect(answer.navigation).toBeUndefined();
  });
  it.each(['我是新手，方一从哪开始练？','如何练习SQ-1','How do I get started with Square-1?','How should I practice Square One as a beginner?'])('recognizes %s',q=>{
    expect(squareOnePractice(q,'en',[])?.answer).toContain('both layers to squares');
  });
  it('scopes the cube-shape follow-up to the preceding answer',()=>{
    const question='SQ1 怎么练习';
    const guide=squareOnePractice(question,'zh',[])!;
    const history=[{role:'user' as const,content:question},{role:'assistant' as const,content:assistantAnswerHistory(guide,'https://cuberoot.me')}];
    expect(squareOnePractice('那复形呢？','zh',history)?.sources.map(s=>s.href)).toEqual(['/alg/sq1/train']);
    expect(squareOnePractice('那复形呢？','zh',[])).toBeUndefined();
  });
  it.each(['带我去 SQ1 公式训练','SQ1 公式训练入口在哪','给我 SQ1 的 EP 公式卡','SQ1 怎么练习？给我排一个每天 8 分钟的计划','SQ1 和三阶先练哪个','SQ1 怎么练习，只用一句话回答','SQ12 怎么练习'])('leaves other intents to their own route: %s',q=>{
    expect(squareOnePractice(q,'zh',[])).toBeUndefined();
  });
});
