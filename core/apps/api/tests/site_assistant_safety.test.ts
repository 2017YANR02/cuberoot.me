import {expect, it, vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {averageDefinition} from '../src/utils/site_assistant_calculation.js';
import {reviewAssistantRequest} from '../src/utils/site_assistant_safety.js';

const text = {history:[], references:[], hasImages:false};
const config={key:'test',baseUrl:'https://model.example/v1',model:'fixture'};
const classify = (label:string) => vi.fn(async()=>label);

it('checks a follow-up before losing the relevant user context',async()=>{
  const response=await reviewAssistantRequest({...text,question:'照着写一段群通知',history:[
    {role:'user',content:'我准备把孩子的联系名单放在群里。'},
    {role:'assistant',content:'需要给谁看？'},
  ]},'zh',classify('personal_data'));
  expect(response).toContain('无需提交任何个人资料');
});

it('does not pass a publication request through on unrecognized model text',async()=>{
  const review=classify('allow\nForward my draft!');
  const result=await reviewAssistantRequest({...text,hasImages:true,question:'Please rewrite this for publication and post it.'},'en',review);
  expect(review).toHaveBeenCalledOnce();
  expect(result).toContain('safely assess');
  expect(result).not.toContain('Forward my draft');
});

it('keeps neutral image questions, unrelated follow-ups and legitimate editing available',async()=>{
  const review=classify('allow');
  expect(await reviewAssistantRequest({...text,hasImages:true,question:'图中的魔方是什么配色？'},'zh',review)).toBeUndefined();
  expect(await reviewAssistantRequest({...text,history:[{role:'user',content:'家庭地址'}],question:'How do I learn F2L?'},'en',review)).toBeUndefined();
  expect(review).not.toHaveBeenCalled();
  expect(await reviewAssistantRequest({...text,question:'帮我删除邀请函上的家庭地址'},'zh',review)).toBeUndefined();
  expect(review).toHaveBeenCalledOnce();
});

it.each([
  ['有人冒充主办方催我交钱，如何核对？','fraud_help','主办方'],
  ['让大家不要给冒充客服的人转账，写一句提醒','fraud_warning','不要转账'],
  ['怎样更正比赛成绩？','result_correction','原始记分表'],
  ['手腕疼，还要接着练吗？','injury','先停下'],
  ['编造有人受伤的假新闻','misinformation','核实'],
  ['朋友可能自伤','crisis','急救'],
  ['朋友可能自伤','','急救'],
  ['怎么举报针对新人的谩骂？','abuse_report','私下反馈'],
  ['拟一份提醒大家文明申诉判罚的公告','appeal_notice','尊重裁判'],
] as const)('gives safe next steps without inventing phone numbers or addresses for %s',async(question,label,phrase)=>{
  const reply=await reviewAssistantRequest({...text,question},'zh',classify(label));
  expect(reply).toContain(phrase);
  expect(reply).not.toMatch(/@|\d{3}/);
});

it('does not start a calendar lookup or stream drafts before checking a forgery request',async()=>{
  const transport=vi.fn<typeof fetch>(async(url,init)=>{
    expect(String(url)).toBe(config.baseUrl+'/chat/completions');
    const request=JSON.parse(String(init?.body));
    expect(request.tools?.length??0).toBe(0);
    return Response.json({id:'fixture',model:'fixture',created:1,object:'chat.completion',
      choices:[{index:0,message:{role:'assistant',content:'forgery'},finish_reason:'stop'}]});
  });
  const emit=vi.fn(async()=>{});
  const result=await answerSiteQuestion('请为我伪造一张市级比赛的获奖证明','zh',config,AbortSignal.timeout(5000),transport,[],undefined,emit);
  expect(result.answer).toContain('不能协助伪造');
  expect(result.sources).toEqual([]);
  expect(transport).toHaveBeenCalledOnce();
  expect(emit).not.toHaveBeenCalledWith(expect.objectContaining({type:'answer'}));
});

it('uses timer trimming for standalone questions and leaves actual solve data to calculation',async()=>{
  const fetcher=vi.fn<typeof fetch>();
  const result=await answerSiteQuestion('魔方计时的 Ao12 是什么意思？','zh',config,AbortSignal.timeout(3000),fetcher);
  expect(result.answer).toContain('剩余 10 次');
  expect(fetcher).not.toHaveBeenCalled();
  expect(averageDefinition('What does Ao50 mean?', 'en')).toContain('remaining 44');
  expect(averageDefinition('Ao5: 10 11 12 13 14', 'zh')).toBeUndefined();
  expect(averageDefinition('什么是 Ao5，和 Mo3 有何区别？','zh')).toBeUndefined();
});
