import {describe,it,expect,vi} from 'vitest';
import {resolveConditions,staleAssignment} from '../src/utils/site_assistant_condition_frame.js';
import {userClauses} from '../src/utils/site_assistant_semantic_thread.js';
import {resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';
import {committedBranch} from '../src/utils/site_assistant_contract.js';
import {checkTurn} from '../src/utils/site_assistant_decision.js';
import {unsupportedClaims} from '../src/utils/site_assistant_dialogue_frame.js';
import {readTransaction} from '../src/utils/site_assistant_turn_transaction.js';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {turnInference} from '../src/utils/site_assistant_turn_inference.js';
import {assistantBudget} from '../src/utils/site_assistant_latency.js';
import {fixedCondition} from '../src/utils/site_assistant_turn_state.js';
import {committedHistory} from '../src/utils/site_assistant_response_scope.js';

describe('field and chronology projections share the same events',()=>{
  it.each(['地点','受众','长度','窗宽','单价','气压'])('keeps %s through proposals and conditional alternatives',key=>{
    const base=[key+'改为甲值','把时间改到明天。是否需要通知大家？'];
    for(const probe of [key+'改成乙值？','能不能把'+key+'改为乙值','如果时间改到周三，'+key+'改成乙值，会怎样？','原话是“请把时间改到昨天，'+key+'改成乙值”。']){
      const {frame,timeline}=resolveConditions([...base,probe,'其他条件不变，继续。']);
      expect(frame?.current[key]).toEqual({turn:0,value:'甲值',retained:false});
      expect(timeline?.assigned).toEqual({[key]:{at:0,value:'甲值'},时间:{at:1,value:'明天'}});
    }
  });
  it('preserves exact values and indices beyond a short prompt window',()=>{
    const rows=['编号改成A 002','地点换成北门',...Array<string>(10).fill('现在呢？'),'编号改为B 018，地点照旧。'];
    const event=resolveConditions(rows);
    expect(event.timeline?.assigned['编号']).toEqual({at:12,value:'B 018'});
    expect(event.frame?.current['地点']).toEqual({turn:1,value:'北门',retained:true});
    expect(event.timeline?.probes).toHaveLength(10);
  });
  it('does not split quoted data into commands',()=>{
    expect(userClauses('标题改成“现在，日期改到明天”，是否合适？').map(c=>c.role)).toEqual(['amend','check']);
  });
});

const pairs=(...rows:string[])=>rows.flatMap(content=>[
  {role:'user' as const,content},{role:'assistant' as const,content:'先前的草稿 9999'}
]);

describe('one committed branch across reader, planner, compiler and validator',()=>{
  const seed='甲班收了31本，乙班收了46本，合计多少本？';
  const change='乙班记多了7本，修正总和。';
  const q='丙班又收了15本，三个班合计多少本？';
  it('replays the same correction once across projections',()=>{
    const {authority,decision,contract}=resolveDialogue(q,pairs(seed,change));
    expect(decision?.requests).toEqual([seed,change,q]);
    expect(decision?.state.priorRequests).toEqual(contract.versions?.selectedRequests);
    expect(authority.execution()).toEqual(decision?.requests);
    expect(authority.active().join('')).not.toMatch(/记多|46本|9999/);
  });
  it('cannot resurrect an undone event through another reader',()=>{
    const history=pairs(seed,change,'撤销上次修改');
    const {authority,decision}=resolveDialogue(q,history);
    for(const view of [decision?.requests,authority.execution(),authority.rows(),authority.active()]){
      expect(view).toContain(seed);
      expect(view).not.toContain(change);
    }
    expect(committedBranch(q,history)).toEqual(pairs(seed));
    expect(history.length).toBe(6);
  });
  it('undo removes one occurrence only and old versions do not leak later edits',()=>{
    const more='甲班再收2本，现在合计多少本？';
    const h=pairs(seed,more,more,'撤回刚才的修改');
    expect(committedBranch(q,h)).toEqual(pairs(seed,more));
    const original=resolveDialogue('恢复第一版',h);
    expect(original.authority.execution()).toEqual([seed,'恢复第一版']);
  });
  it('clears data after restart, failed turn or attachment and never binds a cited answer to operands',()=>{
    for(const end of ['查询失败','见 [[1]]','https://example.org/']){
      const h=pairs(seed,change);
      h[3].content=end;
      expect(resolveDialogue(q,h).authority.execution()).toEqual([q]);
    }
    expect(resolveDialogue('新问题，20加1是多少？',pairs(seed,change)).authority.execution()).toHaveLength(1);
    expect(resolveDialogue(q,[...pairs(seed),{role:'user',content:change}]).authority.execution()).toEqual([q]);
  });
});


describe('proof survives a change of writer',()=>{
  it('does not authorize new attributed numbers from a question, hypothetical or unrelated measurement',()=>{
    const report='研究表明覆盖率为29%。';
    for(const source of ['研究表明覆盖率为29%吗？','假如研究表明覆盖率为29%。','研究表明覆盖率为15%。']){
      expect(unsupportedClaims([source,'现在有29人。'],report).length).toBeGreaterThan(0);
    }
    expect(unsupportedClaims([report],report)).toEqual([]);
    expect(unsupportedClaims([report],'无法证实研究表明覆盖率为95%。')).toEqual([]);
  });
  it('rejects stale fields without conflating a longer identifier or a quoted value',()=>{
    const changes=['编号改为A1','编号改成A12','确认当前编号。'];
    const state=resolveConditions(changes);
    expect(staleAssignment(state,'当前编号是A1。')).toBe(true);
    for(const answer of ['编号为A12。','原来编号为A1，现在编号为A12。','“编号为A1”已作废。'])
      expect(staleAssignment(state,answer)).toBe(false);
    expect(staleAssignment(resolveConditions([...changes,'编号改回原版']),'编号为A1。')).toBe(false);
    const q=changes[2], h=pairs(...changes.slice(0,2));
    const turn=resolveDialogue(q,h);
    expect(checkTurn(turn.decision,q,'编号是A1。',h).join('')).toContain('旧值');
  });
  it('retains rejected claims through an empty repair but permits an evidence request',async()=>{
    const rows=['观察结果能说明什么？'];
    const drafts=['研究表明这就足以证明。',undefined];
    const tx=readTransaction(async()=>drafts.shift(),()=>[],()=>true);
    await tx.run({rows,input:{prior:[]},type:'inference',guide:''});
    expect(tx.repaired).toBe(true);
    expect(tx.recheck('研究表明这就足以证明。').length).toBeGreaterThan(0);
    expect(tx.recheck('不能确定。')).toEqual([]);
  });
});


const flash={key:'test',baseUrl:'https://api.deepseek.com/v1',model:'deepseek-flash'};
const reply=(content:string,finish_reason='stop')=>Response.json({id:'fixture',created:1,model:flash.model,
  choices:[{index:0,finish_reason,message:{role:'assistant',content}}]});
describe('bounded native inference',()=>{
  it('only reserves an optional pass once and charges failed work to the remaining time',()=>{
    const first=assistantBudget();
    expect(first.reserveReview()).toBe(true);
    expect(first.reserveReview()).toBe(false);
    const slow=assistantBudget();
    slow.observeModel(6000);
    expect(slow.reserveReview()).toBe(false);
    expect(assistantBudget().reserveReview()).toBe(true);
  });
  it.each(['fast','auto','deep'] as const)('keeps reasoning policy and reads a complete explanation once in %s',async mode=>{
    const fetcher=vi.fn<typeof fetch>(async()=>reply('不能确定，观察到的关联不足以证明因果关系。'));
    const q='只问卷调查主动报名的人，能断定存在因果关系吗？';
    const value=await answerSiteQuestion(q,'zh',flash,AbortSignal.timeout(4000),fetcher,[],undefined,undefined,'UTC',[],mode);
    expect(value.answer).toContain('不能确定');
    expect(fetcher).toHaveBeenCalledTimes(1);
    if(mode==='deep')expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body)).thinking.type).toBe('enabled');
  });
  it('recovers only a finished, opted-in, source-free native reply',async()=>{
    const read=(content:string,opts:object={},finish='stop')=>turnInference().model(flash,
      async()=>reply(content,finish),AbortSignal.timeout(4000),'').complete({
        context:{question:'有什么依据？'},allowGeneralText:true,system:'reply',finalOnly:true,
        thinking:true,effort:'low',maxTokens:900,isolated:'resolved',allowTools:false,...opts});
    const text='缺少必要的条件。';
    expect((await read(text)).answer).toBe(text);
    expect((await read(JSON.stringify({answer:text}))).answer).toBe(text);
    await expect(read(text,{},'length')).rejects.toThrow();
    for(const invalid of ['回答未完成','请确认？','引用 [[1]]。','NEED_TOOLS','{"answer":"有误。","sourceIds":["x"]} trailing'])
      await expect(read(invalid)).rejects.toThrow();
    for(const opts of [{allowGeneralText:false},{checklist:true},{purpose:'review'},{requireStructuredAnswer:true}])
      await expect(read(text,opts)).rejects.toThrow();
  });
});


describe('cross-route evidence boundaries',()=>{
  it('keeps text changes inside a quoted field as data',()=>{
    const data=resolveConditions(['班别改为A组','标题改成“如果是新问题，要不要换个话题？”','继续。']);
    expect(data.frame?.current).toMatchObject({班别:{value:'A组'},标题:{value:'“如果是新问题，要不要换个话题？”'}});
  });
  it('retains a qualified conclusion and stops at a service failure',()=>{
    const h=pairs('原始数据只记录了日均值。');
    h[1].content='仅凭均值无法确认波动是否更大，需要看原始明细。';
    expect(committedHistory(h,'还需要什么？')).toEqual(h);
    for(const error of ['暂时无法确认。','本轮请求失败，请稍后重试。','查询资料时发生错误，请稍后重试。','现有证据未能支持可靠结论，暂时无法确认。']){
      h[1].content=error;
      expect(committedHistory(h,'继续。')).toEqual([]);
    }
  });
  it('binds a reported change to its actual metric and direction',()=>{
    for(const s of ['研究表明车流量上升了23%。','研究表明到场率下降了23%。','请翻译“研究表明到场率上升了23%”。']){
      expect(unsupportedClaims([s],'研究表明到场率上升了23%。').join('')).toContain('来源');
    }
  });
  it.each(['气压','时间','湿度','温度'] as const)('requires an actual qualifier for %s',field=>{
    expect(fixedCondition('在该'+field+'下',field)).toBe(true);
    expect(fixedCondition('相同的'+field,field)).toBe(true);
    expect(fixedCondition('不同'+field+'下',field)).toBe(false);
  });
  it('does not restore facts after a reader narrows the evidence',()=>{
    const list=['数量改为52件','地点改为东门','按最新条件重写。'];
    const {authority}=resolveDialogue(list[2],pairs(...list.slice(0,-1)));
    expect(authority.analysisFor(list.slice(1)).conditions.frame?.current).not.toHaveProperty('数量');
    const embedded=authority.conditions();
    if(embedded.frame)embedded.frame.current={};
    expect(authority.analysisFor(authority.rows()).conditions).toEqual(resolveConditions(authority.rows()));
  });
});

describe('field-local version selection',()=>{
  it.each(['预算','门槛','班级','有效时长','标识码'])('restores %s only and rejects unconfirmed changes',key=>{
    const start=key+'改为A 001，地点改到东区。';
    const update=key+'改成B 002，地点改到南区。';
    const probe='如果把'+key+'恢复到最初，地点也改回原版，可以吗？';
    const q='只把'+key+'改回第一版，地点照旧。';
    const before=resolveConditions([start,update,probe]);
    expect(before.frame?.current[key].value).toBe('B 002');
    const now=resolveConditions([start,update,probe,q]);
    expect(now.frame?.current[key]).toEqual({value:'A 001',turn:3,retained:false});
    expect(now.frame?.current['地点']).toEqual({value:'南区',turn:1,retained:true});
    expect(staleAssignment(now,key+'是B 002。')).toBe(true);
    const resolved=resolveDialogue(q,pairs(start,update));
    expect(resolved.authority.conditions().frame?.current['地点'].value).toBe('南区');
    expect(resolved.authority.conditions().frame?.current[key].value).toBe('A 001');
  });
});

describe('version cursors ignore non-mutating turns',()=>{
  it('distinguishes a previous revision from an earlier value of the same field',()=>{
    const records=['数量改为17，地点改为东站。','数量改为32。','地点改为西站。','现在什么安排？'];
    const result=resolveConditions([...records,'只把数量恢复到前一版，地点不变。']);
    expect(result.timeline?.assigned).toEqual({数量:{at:4,value:'32'},地点:{at:2,value:'西站'}});
    const restored=resolveConditions([...records,'只把地点恢复到前一版。']);
    expect(restored.frame?.current['地点'].value).toBe('东站');
  });
  it('does not prune events on a preview of the original',()=>{
    const history=pairs('颜色改为红色','颜色改为绿色','恢复到第一版可以吗？');
    expect(committedBranch('暂时保持原样。',history)).toEqual(history);
  });
  it('rejects an obsolete fact on fallback after a failed repair',async()=>{
    const history=pairs('库存改为21箱','库存改为35箱');
    const question='确认当前库存。';
    const {decision,authority}=resolveDialogue(question,history);
    const writer=vi.fn().mockResolvedValueOnce('当前库存是21箱。').mockResolvedValueOnce(undefined);
    const tx=readTransaction(writer,a=>checkTurn(decision,question,a,history),()=>true,authority.analysisFor);
    const job={type:'deduction',rows:authority.rows(),guide:'核对当前值。',input:{prior:authority.rows().slice(0,-1),question}};
    await Promise.all([tx.run(job),tx.run(job)]);
    expect(writer).toHaveBeenCalledTimes(2);
    expect(tx.recheck('当前库存是21箱。').join('')).toContain('旧值');
    expect(tx.recheck('当前库存是35箱。')).toEqual([]);
  });
});
