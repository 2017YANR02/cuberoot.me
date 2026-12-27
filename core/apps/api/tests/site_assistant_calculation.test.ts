import {expect,it,vi} from 'vitest';
import {checkedRoundAnswer,resolveAo5,suppliedAverageAnswer,suppliedTrainingComparison,suppliedTargetMean} from '../src/utils/site_assistant_calculation.js';
import {answerSiteQuestion,canReadPublicResult} from '../src/utils/site_assistant.js';

it('applies an inline penalty before trimming a practice round and preserves attempt order for edits',async()=>{
  const q='我在练习中有 5 次成绩，分别为 10.00、12.00、DNF、13.00、14.00（+2）。我的平均成绩是多少？';
  const fetcher=vi.fn<typeof fetch>().mockRejectedValue(new Error('No reads expected'));
  const result=await answerSiteQuestion(q,'zh',{key:'test',baseUrl:'https://model.example/v1',model:'fixture'},AbortSignal.timeout(5000),fetcher);
  expect(result.averages).toEqual([{inputs:['10.00','12.00','DNF','13.00','16.00'],trimmed:true}]);
  expect(result.answer).toContain('13.67');
  expect(fetcher).not.toHaveBeenCalled();
  const initial=resolveAo5(q,[],'zh')!;
  for(const last of ['14.00','16.00']){
    expect(checkedRoundAnswer(initial.answer,initial.review!,'10,12,DNF,13,'+last,'zh')).toBe(initial.answer);
  }
  expect(checkedRoundAnswer(initial.answer,initial.review!,'10,DNF,12,13,14','zh')).toContain('按原始把序');
  const next=resolveAo5('第三把改为11秒，重算',[],'zh',initial.scope);
  expect(next?.scope.inputs).toEqual(['10.00','12.00','11','13.00','16.00']);
  expect(next?.answer).toContain('12.00');
});

it.each([
  ['Ao5: 9.00 (+2), 10.00, 11.00, 12.00, 13.00','11.33'],
  ['5 把成绩分别是 9.00（＋2 秒）、DNF、DNS、12.00、13.00，平均成绩是多少？','Ao5 = DNF'],
  ['我在训练中有五次成绩，分别是10.00、12.00、DNF、13.00、14.00。我的平均成绩是多少？','13.00'],
])('recognises complete timed practice lists: %s',(q,expected)=>{
  expect(resolveAo5(q,[],'zh')?.answer).toContain(expected);
});

it('adds each marked penalty once, including on non-trimmed and longer averages',()=>{
  expect(suppliedAverageAnswer('What is the Mo3 of 8.00 (+2), 9.00 and 10.00 (+2)?','en')).toBe('Mo3 = 10.33 s');
  expect(suppliedAverageAnswer('Ao12: 7.00, 8.00 (+2), 9, 10, 11, 12, 13, 14, 15, 16, 17, DNF','zh')).toBe('Ao12 = 12.70 秒');
});

it.each([
 ['五次成绩是12秒、13秒、14秒、15秒和DNF，ao5是多少？','ao5 = 14.00 秒'],
 ['成绩为9.23秒,9.24,9.25,9.26,DNS，ao5是多少？','ao5 = 9.25 秒'],
 ['成绩是12秒、13、14、DNF、DNS，ao5是多少？','ao5 = DNF'],
 ['成绩是12秒、13、14、15、16，ao5是多少？','ao5 = 14.00 秒'],
 ['三次成绩是1.24秒、1.25和1.26，mo3是多少？','mo3 = 1.25 秒'],
 ['成绩是12秒、13和DNF，mo3是多少？','mo3 = DNF'],
 ['成绩是600秒、601和602，mo3是多少？','mo3 = 601 秒'],
])('uses the shared timed-statistics engine: %s',(question,result)=>{
 expect(suppliedAverageAnswer(question,'zh')).toContain(result);
});
it('supports an explicit English seconds list',()=>{
 expect(suppliedAverageAnswer('What is the ao5 of 12 seconds, 13, 14, 15 and DNF?','en')).toContain('ao5 = 14.00 seconds');
});
it.each([
 '成绩是12、13、14、15和DNF，ao5是多少？',
 '成绩是12秒、13、14和DNF，ao5是多少？',
 '三次成绩是12秒、13、14、15和DNF，ao5是多少？',
 '成绩是12秒、13、14、15+2和DNF，ao5是多少？',
 '成绩是12步、13、14、15和DNF，ao5是多少？',
 '成绩是12秒、13、14、15和DNF，ao5是多少？再查我的PB。',
 '成绩是0秒、13、14、15和DNF，ao5是多少？',
 '统计2017YANR02在2025年的ao5。',
])('leaves ambiguous or compound requests to the planner: %s',question=>{
 expect(suppliedAverageAnswer(question,'zh')).toBeUndefined();
});
it('returns computed supplied-data results without model, embedding or database reads',async()=>{
 const fetcher=vi.fn<typeof fetch>().mockRejectedValue(new Error('No reads expected'));
 const result=await answerSiteQuestion('五次成绩是12秒、13秒、14秒、15秒和DNF，ao5是多少？','zh',{key:'test',baseUrl:'https://model.example/v1',model:'fixture'},AbortSignal.timeout(2000),fetcher);
 expect(result.answer).toContain('14.00 秒');expect(result.sources).toEqual([]);expect(fetcher).not.toHaveBeenCalled();
});

const comparison='甲组尝试12次，成功3次；乙组共8次，其中成功6次。两组的成功率分别是多少？相差多少个百分点？说明为什么这些数据不能证明因果关系，并设计一次公平的复测。';

it('answers the complete comparison from supplied counts, including the direction and retest',async()=>{
  const fetcher=vi.fn<typeof fetch>();
  expect(canReadPublicResult({question:comparison,history:[]})).toBe(true);
  const result=await answerSiteQuestion(comparison,'zh',null,AbortSignal.timeout(1000),fetcher,[],undefined,undefined,'UTC',[],'deep');
  expect(result.answer).toContain('3/12 = 25%');
  expect(result.answer).toContain('6/8 = 75%');
  expect(result.answer).toMatch(/甲组比 乙组低 50 个百分点/);
  expect(result.answer).toMatch(/归因/);
  expect(result.answer).toMatch(/随机.*顺序/);
  expect(fetcher).not.toHaveBeenCalled();
});
it('reports equal rates with unequal denominators and rounds fractional percentages',()=>{
  const text=suppliedTrainingComparison('Group C: 1 success in 3 trials; group D: 2 successes in 6 attempts. Calculate both success rates and the percentage-point difference.','en');
  expect(text).toContain('1/3 ≈ 33.3333%');
  expect(text).toContain('0 percentage points apart');
  expect(text).not.toContain('random');
});
it.each([
  comparison.replace('成功3次','成功13次'),
  comparison.replace('共8次','共0次'),
  comparison.replace('乙组','甲组'),
  comparison+'并给出置信区间。',
  comparison.replace('说明为什么','不要说明为什么'),
  comparison.replace('两组的成功率','仅用决赛成绩计算两组的成功率'),
])('preserves invalid counts and additional instructions for the planner: %s',q=>{
  expect(suppliedTrainingComparison(q,'zh')).toBeUndefined();
});

it('derives a remaining target from supplied counts, and declines inconsistent or mixed requests',()=>{
  const q='我前2次均值3.00秒，后1次均值4.00秒。前3次合并的平均是多少？要让总共5次平均3秒，最后2次该平均多少？写出算式。';
  expect(suppliedTargetMean(q,'zh')).toBe('(2 × 3.00 + 1 × 4.00) ÷ 3 ≈ 3.33 秒\n\n(5 × 3 − 10.00) ÷ 2 = 2.50 秒');
  expect(suppliedTargetMean(q.replace('总共5次','总共6次'),'zh')).toBeUndefined();
  expect(suppliedTargetMean(q+'再算我的 Ao5。','zh')).toBeUndefined();
  expect(suppliedTargetMean(q.replace('5次平均3秒','5次平均1秒'),'zh')).toContain('无法达到');
});

it('computes both Ao5 values when a second attempt is changed to DNF',async()=>{
  const q='计算 9.00、10.00、11.00、12.00、DNF 的 ao5。如果再把 12.00 换成 DNF 呢？';
  const fetcher=vi.fn<typeof fetch>();
  const result=await answerSiteQuestion(q,'zh',null,AbortSignal.timeout(2000),fetcher);
  expect(result.answer).toContain('11.00 秒');
  expect(result.answer).toMatch(/改为 DNF 后，ao5 = DNF/i);
  expect(fetcher).not.toHaveBeenCalled();
});

it('counts only visible user turns and distinguishes the current question',async()=>{
  const history=[{role:'user' as const,content:'PLL 是什么？'},{role:'assistant' as const,content:'顶层排列。'}];
  const result=await answerSiteQuestion('我刚刚问了你多少个问题？','zh',null,AbortSignal.timeout(2000),vi.fn(),history);
  expect(result.answer).toMatch(/这条之前问了 1 次，算上这条是 2 次/);
});

it('explains exactly which two supplied timed attempts are trimmed',()=>{
  const answer=suppliedAverageAnswer('帮我计算这五次三阶成绩的 ao5：9.00、10.00、11.00、12.00、DNF。请说明去掉哪两次以及计算结果。','zh');
  expect(answer).toMatch(/最快的 9.00 秒 和最慢的 DNF/);
  expect(answer).toMatch(/10.00 秒、11.00 秒、12.00 秒，Ao5 为 11.00 秒/);
});

it('uses both visible scoreboard values in the requested order, including ties and deficits', async () => {
  const {scoreboardRequest,scoreboardAnswer}=await import('../src/utils/site_assistant_calculation.js');
  const diff=scoreboardRequest('图片里红队比蓝队多多少分，只给数字？')!;
  expect(diff.teams).toEqual(['红队','蓝队']);
  expect(scoreboardAnswer('[13, 17]',diff)).toBe('-4');
  expect(scoreboardAnswer('[9, 9]',diff)).toBe('0');
  expect(scoreboardAnswer('[null, 17]',diff)).toBeUndefined();
  const scores=scoreboardRequest('读附件：红队与蓝队各得几分？')!;
  expect(scoreboardAnswer('[6, 11]',scores)).toBe('红队 6 分，蓝队 11 分。');
  expect(scoreboardRequest('附件里红队领先蓝队几分，还能晋级吗？')).toBeUndefined();
});

it('uses both observations for an even median, including repeats',async()=>{
 const res=await answerSiteQuestion('给小学生解释中位数，用9、7、7、1举例。','zh',null,AbortSignal.timeout(3000));
 expect(res.answer).toContain('1、7、7、9');
 expect(res.answer).toContain('平均数 7');
});
it('counts the requested colour and keeps the original denominator',async()=>{
 const res=await answerSiteQuestion('一个袋子只有8枚绿筹码和2枚白筹码，闭眼摸一枚，给小学生讲讲摸到白的机会。','zh',null,AbortSignal.timeout(3000));
 expect(res.answer).toContain('2/10');
});

import {suppliedAverage} from '../src/utils/site_assistant_calculation.js';
it('checks complete timer inputs and verifies exclusions and precision at the ten minute boundary',()=>{
  expect(suppliedAverage(['6','7','8','9'],3)).toBeUndefined();
  expect(suppliedAverage(['8秒','9s','10.11x'],3)).toBeUndefined();
  expect(suppliedAverage(['8秒','9s','10.11 seconds'],3)).toBe(9040);
  expect(suppliedAverage(['11','11','12','13','DNS'],5)).toBe(12000);
  expect(suppliedAverage(['11','DNF','12','13','DNS'],5)).toBe(Infinity);
  expect(suppliedAverage(['600.5','600.5','600.5'],3)).toBe(601000);
  expect(suppliedAverage(['599.995','599.995','599.995'],3)).toBe(600000);
});

it('binds ordered samples independently of speaker position without dropping quantities or side conditions',()=>{
  for(const activity of ['计时','练习','训练']){
    for(const prefix of ['我'+activity+'时',activity+'中我']){
      const round=resolveAo5(prefix+'记录了五把，依次为8.37、12.53、9.18、9.13、9.81秒，计算 Ao5。',[],'zh');
      expect(round?.scope.inputs).toEqual(['8.37','12.53','9.18','9.13','9.81']);
      const next=resolveAo5('第四把改为8.05秒，重算Ao5。',[],'zh',round?.scope);
      expect(next?.scope.inputs).toEqual(['8.37','12.53','9.18','8.05','9.81']);
    }
  }
  expect(resolveAo5('计时中我记录了三把，依次为8.37、12.53、9.18、9.13、9.81秒，计算 Ao5。',[],'zh')).toBeUndefined();
  expect(resolveAo5('练习时我测了五把，8.37、12.53、9.18、9.13、9.81秒，算 Ao5 并求极差。',[],'zh')).toBeUndefined();
});

it('uses the ordered raw times under a recording label, including a later edit',()=>{
  const q='日志中记录了五次原始成绩21.20、11.00、12.00、17.00、15.00秒，Ao5是多少？';
  const round=resolveAo5(q,[],'zh');
  expect(round?.scope.inputs).toEqual(['21.20','11.00','12.00','17.00','15.00']);
  expect(round?.answer).toContain('14.67');
  expect(resolveAo5('第二把改为16秒，重算',[],'zh',round?.scope)?.answer).toContain('16.00');
  expect(resolveAo5(q.replace('五次','三次'),[],'zh')).toBeUndefined();
  expect(resolveAo5(q.replace('五次','去掉失误后五次'),[],'zh')).toBeUndefined();
});

it('bounds the independent literal transcription and retains the timer result on truncation',async()=>{
  const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({
    id:'test',created:1,model:'deepseek-flash',
    choices:[{index:0,finish_reason:'length',message:{role:'assistant',content:'10.45,10.00'}}],
    usage:{prompt_tokens:80,completion_tokens:256},
  }));
  const q='这一组计时依次是10.45、10.00、12.25、11.35、11.80秒，请算去掉最好最差的Ao5。';
  const result=await answerSiteQuestion(q,'zh',{key:'test',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'},
    AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],'deep');
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toMatchObject({max_tokens:256,thinking:{type:'enabled'}});
  expect(result.answer).toContain('11.20');
  expect(result.averages?.[0].inputs).toEqual(['10.45','10.00','12.25','11.35','11.80']);
});
