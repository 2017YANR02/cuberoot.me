import {expect,it} from 'vitest';
import {answerAverages} from '../lib/assistant-average';

it('does not infer a trimmed mean from equal results for two methods',()=>{
  const series=['5','7','8','9','11'];
  const result={answer:'8秒',sources:[]};
  for(const method of ['不要去掉极值','没有去掉任何成绩的','普通的','算术']){
    const [details]=answerAverages(series.join('、')+'秒，'+method+'平均',result);
    expect(details?.trimmed).toBe(false);
    expect(details?.kept).toHaveLength(5);
  }
  const question=series.join('、')+'秒，算平均';
  expect(answerAverages(question,{...result,averages:[{inputs:series,trimmed:false}]})[0]?.kept).toHaveLength(5);
  expect(answerAverages(question,{...result,averages:[{inputs:series,trimmed:true}]})[0]?.kept).toHaveLength(3);
});
