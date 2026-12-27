import {describe,expect,it,vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {silentTransportTiming,turnInference} from '../src/utils/site_assistant_turn_inference.js';
import {turnAuthority} from '../src/utils/site_assistant_turn_authority.js';
import {readTransaction} from '../src/utils/site_assistant_turn_transaction.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {checkedMean,checkedPair,measuredPair,attemptSeries} from '../src/utils/site_assistant_branch_facts.js';
import {executeBranch} from '../src/utils/site_assistant_branch_execution.js';
import {modelResponse} from './fixtures/site_assistant_model.js';

const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
const settings={system:'read',context:{a:1,b:2},finalOnly:true,isolated:true,allowTools:false,
  maxTokens:500,thinking:false,effort:'low' as const};
const ok=()=>modelResponse({answerKind:'general',answer:'完整回复。'});
const raw=(content:string,finish_reason='stop')=>Response.json({id:'fixture',created:1,model:config.model,
  choices:[{index:0,finish_reason,message:{role:'assistant',content}}]});
const pair=(question:string,answer:string)=>[{role:'user' as const,content:question},{role:'assistant' as const,content:answer}];
const initial='五把平均 11、12、13、14、15';
const change='把最慢的一把写成 DNF，再算一次。';

describe('per-message inference ownership',()=>{
  it('coalesces concurrent reads, protects snapshots and keeps purpose, reasoning and cancellation separate',async()=>{
    const fetcher=vi.fn<typeof fetch>(async()=>ok());
    const {model}=turnInference();
    const signal=AbortSignal.timeout(3000);
    const reader=(s=signal)=>model(config,fetcher,s,'');
    const [first,second]=await Promise.all([reader().complete(settings),reader().complete({...settings,context:{b:2,a:1}})]);
    first.sourceIds.push('edited');
    expect(second.sourceIds).toEqual([]);
    expect((await reader().complete(settings)).sourceIds).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await reader().complete({...settings,purpose:'review'});
    await reader().complete({...settings,thinking:true});
    await reader(AbortSignal.timeout(3000)).complete(settings);
    await turnInference().model(config,fetcher,signal,'').complete(settings);
    for(let i=0;i<2;i++)await reader().complete({...settings,isolated:false});
    expect(fetcher).toHaveBeenCalledTimes(7);
  });
  it('evicts malformed output and rejects cancelled reads even on a cache hit',async()=>{
    const fetcher=vi.fn<typeof fetch>(async()=>ok()).mockResolvedValueOnce(raw('{"answer":'));
    const {model,budget}=turnInference();
    const controller=new AbortController();
    const read=()=>model(config,fetcher,controller.signal,'').complete(settings);
    await expect(read()).rejects.toThrow();
    expect((await read()).answer).toBe('完整回复。');
    budget.observeModel(6000);
    expect(budget.fits('extraReview')).toBe(false);
    controller.abort();
    await expect(read()).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('only repairs complete general envelopes, preserving commas in text',async()=>{
    const text='{"answerKind":"general","answer":"保留 ,} 原文。","sourceIds":[],}';
    const fetcher=vi.fn<typeof fetch>(async()=>raw(text))
      .mockResolvedValueOnce(raw(text,'length'))
      .mockResolvedValueOnce(raw(text.replace('[],}', '["S1"],}')))
      .mockResolvedValueOnce(raw(text.replace('[],}', '[],"calls":[],}')));
    const {model}=turnInference();
    const read=()=>model(config,fetcher,AbortSignal.timeout(3000),'').complete(settings);
    for(let i=0;i<3;i++)await expect(read()).rejects.toThrow();
    expect((await read()).answer).toBe('保留 ,} 原文。');
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
});

describe('committed user state and independent checks',()=>{
  it('keeps the same factual checks after a failed repair switches writers',async()=>{
    const rows=['一次观察能判断原因吗？'];
    const tx=readTransaction(async()=> '研究表明已经证明是光线。',()=>[],()=>true);
    expect(await tx.run({type:'inference',guide:'只用观察',rows,input:{prior:[]}})).toBeUndefined();
    expect(tx.repaired).toBe(true);
    expect(tx.recheck('调查显示光线是唯一原因。').length).toBeGreaterThan(0);
    expect(tx.recheck('不能确定，还缺少对照。')).toEqual([]);
  });
  it('prevents the planner from binding a failed edit even during rollback',()=>{
    const history=[...pair(initial,'13秒。'),...pair(change,'查询失败')];
    expect(deriveContract('改回最初的条件，再算一次',history).versions).toBeUndefined();
    expect(deriveContract('新话题，之前的数是多少？',history.slice(0,2)).versions).toBeUndefined();
  });
  it('cuts failed and reset history, preserves links only for navigation',()=>{
    const failed=pair('甲10秒，乙12秒','查询失败');
    const menu=pair('打开 PLL 识别入口','已找到 [[1]]');
    const history=[...failed,...menu];
    const state=turnAuthority('再打开刚才那个',history);
    expect(state.execution()).toEqual(['再打开刚才那个']);
    expect(state.navigation()).toEqual([menu[0].content,'再打开刚才那个']);
    expect(turnAuthority('新话题，下一题',history).navigation()).toEqual(['新话题，下一题']);
    expect(turnAuthority(change,[...pair(initial,'13秒。'),...failed]).execution()).toEqual([change]);
    state.navigation().pop();
    expect(state.navigation()).toHaveLength(2);
  });
  it('detects incorrect extrema, signs, rounding and invalidated attempts',async()=>{
    const data=measuredPair(['甲8.15秒，乙8.25秒，谁快？甲减乙','反转减法'])!;
    expect(data.subtraction?.seconds).toBe(0.1);
    expect(checkedPair(data)).toBe(true);
    expect(checkedPair({...data,subtraction:{...data.subtraction!,seconds:-0.1}})).toBe(false);
    expect(checkedPair({...data,faster:'乙'})).toBe(false);
    const one=attemptSeries([initial,change])!;
    expect(checkedMean(one)).toBe(true);
    expect(checkedMean({...one,trimmedSeconds:'12.99'})).toBe(false);
    const two=attemptSeries([initial,change,'第二把也记为 DNF，重算'])!;
    expect(checkedMean(two)).toBe(true);
    expect(two.trimmedSeconds).toBe('DNF');
    expect(await executeBranch([initial,change],async()=> '答案是 9.88 秒。',true)).toBeUndefined();
  });
  it.each(['fast','auto','deep'] as const)('uses the same verified value in %s and requests real reasoning in deep mode',async mode=>{
    const fetcher=vi.fn<typeof fetch>(async()=>raw('OK'));
    const result=await answerSiteQuestion(change,'zh',config,AbortSignal.timeout(4000),fetcher,
      pair(initial,'13秒。'),undefined,undefined,'UTC',[],mode);
    expect(result.answer).toContain('13.00');
    expect(fetcher).toHaveBeenCalledTimes(mode==='deep'?1:0);
    if(mode==='deep'){
      const body=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
      expect(body.enable_thinking).toBe(true);
      expect(body.messages.at(-1).content).toContain('DNF');
    }
  });
});

it('leaves enough time to restart a silent read even with deep reasoning',()=>{
  for(const tokens of [320,2048]){
    const policy=silentTransportTiming(true,tokens);
    // Include routing and UI delivery in the same five seconds.
    expect(policy.silenceMs+policy.reserveMs+350+350).toBeLessThan(5000);
    expect(policy.reserveMs).toBeGreaterThan(2000);
  }
});
