import {describe,expect,it,vi} from 'vitest';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {assistantAnswerContext} from '../src/utils/site_assistant_context.js';
import {completeAllocation,renderAllocation,retimeOrderedPractice,sessionRevisionBudget} from '../src/utils/site_assistant_plan.js';
import {compareMeasures,spreadSelection} from '../src/utils/site_assistant_training_metrics.js';
import {coachingMethod} from '../src/utils/site_assistant_turn_execution.js';

const config={key:'local-fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
function fixture(content:string){
  return vi.fn<typeof fetch>(async()=>Response.json({
    id:'fixture',created:1,model:config.model,
    choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content}}],
    usage:{prompt_tokens:90,completion_tokens:30}
  }));
}

describe('training execution contract',()=>{
  it('preserves a full action budget for unequal workloads and uneven rounding',()=>{
    for(const budget of [31,60,90,125,300,600,3600]){
      for(const a of [1,2,3,7]){
        const rendered=renderAllocation(a+'|观察目标位置\n3|慢拧检查\n1|记录失误',budget);
        expect(rendered).toBeDefined();
        expect(completeAllocation(rendered!,budget)).toBe(true);
        expect(rendered).not.toContain('|');
      }
    }
  });
  it('rejects a headline, missing allocations, competing durations and prose edits',()=>{
    for(const s of ['六分钟内可以练，不能确定如何分配。','总计6分钟\n重新复核',
      '2分钟观察，4分钟练习','记录3分钟\n总结4分钟','1|先用1分钟检查\n3|练习','2|慢拧\n1|慢拧']){
      expect(completeAllocation(s,360)).toBe(false);
      expect(renderAllocation(s,360)).toBeUndefined();
    }
    expect(sessionRevisionBudget('训练总时间缩短到三分半钟')).toBe(210);
    expect(sessionRevisionBudget('训练总时间缩短到三分钟三十秒')).toBe(210);
    for(const q of ['把训练时间减少两分钟','改成每轮三分钟','延长到最多三分钟','压缩到三至四分钟','改为一分钟或两分钟']){
      expect(sessionRevisionBudget(q,true)).toBeUndefined();
    }
    for(const text of ['1|3分钟观察\n2|3分钟慢拧','2分钟热身\n4分钟热身','3分钟慢拧一秒\n3分钟检查']){
      expect(completeAllocation(text,360)).toBe(false);
    }
    expect(sessionRevisionBudget('把训练时长压缩至七分钟')).toBe(420);
    expect(sessionRevisionBudget('将训练通知压缩到一分钟，保留原文数据')).toBeUndefined();
    expect(retimeOrderedPractice('先观察，或者再执行。','把训练压缩为四分钟，分段安排',240)).toBeUndefined();
  });
  it('preserves the same steps in stored text and in rendered paragraphs',()=>{
    const edit='训练时间缩到五分钟，分段安排';
    const answer='先标出两枚棱块；再慢转复核。';
    const plan=retimeOrderedPractice(answer,edit,300);
    expect(plan).toBe('150 秒，先标出两枚棱块\n150 秒，再慢转复核。');
    for(const separator of ['', '\n','\n\n']){
      expect(retimeOrderedPractice(answer+separator+'若两次都能找对，说明已掌握。',edit,300)).toBe(plan);
      expect(retimeOrderedPractice(answer+separator+'若失败则再练一组。',edit,300)).toBeUndefined();
    }
  });
  it('keeps an ordered exercise under a time adjustment across the complete answer path',async()=>{
    const fetcher=fixture('没有时间安排。');
    const history:AssistantMessage[]=[
      {role:'user',content:'慢拧时怎么训练观察？'},
      {role:'assistant',content:'先找出目标棱块；然后慢转核对；最后记录偏差。'}
    ];
    const reply=await answerSiteQuestion('把这项训练压缩到六分钟，分段安排','zh',config,AbortSignal.timeout(5000),fetcher,history);
    expect(completeAllocation(reply.answer,360)).toBe(true);
    expect(reply.answer).toMatch(/目标棱块[\s\S]+慢转[\s\S]+偏差/);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('renders model-authored actions without exposing internal weights',async()=>{
    const fetcher=fixture('1|音阶热身\n2|视奏短句');
    const reply=await answerSiteQuestion('缩短到九分钟，两项保留。','zh',config,AbortSignal.timeout(5000),fetcher,[
      {role:'user',content:'练琴时如何分配音阶和视奏？'},
      {role:'assistant',content:'音阶练习 5 分钟，视奏练习 10 分钟。'}
    ]);
    expect(reply.answer).toMatch(/3 分钟，音阶热身\n6 分钟，视奏短句/);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('keeps the same budget when a malformed draft needs a final-text repair',async()=>{
    const fetcher=fixture(JSON.stringify({answerKind:'general',answer:'1 分钟，音阶热身\n3 分钟，视奏短句',sourceIds:[]}));
    fetcher.mockImplementationOnce(fixture('4分钟内完成即可。'));
    const reply=await answerSiteQuestion('改成四分钟，两项保留。','zh',config,AbortSignal.timeout(5000),fetcher,[
      {role:'user',content:'练琴时如何分配音阶和视奏？'},
      {role:'assistant',content:'音阶练习 5 分钟，视奏练习 10 分钟。'}
    ]);
    expect(completeAllocation(reply.answer,240)).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const retry=JSON.parse(String(fetcher.mock.calls[1][1]?.body));
    expect(JSON.stringify(retry.messages)).toContain('明确时长和具体动作');
    expect(JSON.stringify(retry.messages)).not.toContain('相对权重');
  });
  it('separates spread from location without ignoring named or private data',()=>{
    expect(spreadSelection('用时波动看哪三个指标？',[])?.names).toEqual(['极差','标准差','四分位距']);
    for(const q of ['请计算这两项训练成绩的波动','查询我的训练记录，给出两个稳定性指标',
      '看设备运行稳定性，参考两个数据','给出两个指标衡量训练平均值的稳定性','给出两项训练计划','练习用时的稳定性该看哪两个方面的原因','要衡量成绩的波动给两项练习建议']){
      expect(spreadSelection(q,[])).toBeUndefined();
    }
    const corrected=compareMeasures('不同任务可以直接比较这两项吗？','成绩的波动看哪两个指标？','极差和中位数。');
    expect(corrected?.answer).toContain('中位数衡量典型水平');
    expect(compareMeasures('换项目后这三个可以比较吗','成绩的波动看哪两个指标？','极差和中位数。')).toBeUndefined();
  });
  it.each(['fast','auto','deep'] as const)('uses the two displayed measures on the next %s turn',async mode=>{
    const fetcher=fixture('{"valid":true}');
    const q='要衡量用时的波动，推荐两个指标。';
    const first=await answerSiteQuestion(q,'zh',config,AbortSignal.timeout(5000),fetcher,[],undefined,undefined,'UTC',[],mode);
    expect(first.answer).toContain('标准差');
    const second=await answerSiteQuestion('这两个指标能跨项目直接比较吗？','zh',config,AbortSignal.timeout(5000),fetcher,
      [{role:'user',content:q},{role:'assistant',content:first.answer}],undefined,undefined,'UTC',[],mode,{},assistantAnswerContext(first));
    expect(second.answer).toMatch(/不能.*极差.*标准差/);
    expect(second.answer).not.toContain('完成率');
    expect(fetcher).toHaveBeenCalledTimes(mode==='deep'?2:0);
    for(const [,init] of fetcher.mock.calls)expect(JSON.parse(String(init?.body)).thinking.type).toBe('enabled');
  });
  it('retains real reasoning settings and makes one request for a bounded contrast',async()=>{
    const fetcher=fixture('观察相邻动作间的停顿和转动中的中断，单靠画面不能确认原因。');
    const answer=await answerSiteQuestion('怎么区分动作中断和观察停顿？','zh',config,AbortSignal.timeout(5000),fetcher,
      [{role:'user',content:'慢拧时如何记录停顿的次数？'},{role:'assistant',content:'先固定镜头，逐帧记录。'}],undefined,undefined,'UTC',[],'deep');
    expect(answer.answer).toContain('不能确认原因');
    expect(fetcher).toHaveBeenCalledTimes(1);
    const request=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(request.thinking.type).toBe('enabled');
    expect(request.messages[0].content).not.toContain('重复累加');
    expect(request.messages[0].content).toContain('保留不确定性');
    expect(request.max_tokens).toBeGreaterThan(2048);
    expect(JSON.parse(request.messages.at(-1).content)).toMatchObject({operation:'contrast',prior:['慢拧时如何记录停顿的次数？']});
  });
  it('scopes evidence to the method and retains the previous draft only for an actual reference',()=>{
    const previous:AssistantMessage[]=[{role:'user',content:'慢拧时如何记录停顿的次数？'},{role:'assistant',content:'先固定镜头，逐帧记录。'}];
    expect(coachingMethod('怎么区分动作中断和观察停顿？',previous)?.context).toMatchObject({operation:'contrast',previous:undefined,prior:[previous[0].content]});
    expect(coachingMethod('请把上轮结论概括一下',previous)?.context).toMatchObject({operation:'summary',previous:previous[1].content});
  });
});

it('projects removal through a reasoning check without relaunching a document search',async()=>{
  const fetcher=fixture('{"valid":true}');
  const history:AssistantMessage[]=[
    {role:'user',content:'请拟一条社团通知，周二练五魔，教室还未定'},
    {role:'assistant',content:'周二练习五魔，教室还未定。'},
    {role:'user',content:'改为周四下午，器材自备'},
    {role:'assistant',content:'周四下午练习五魔，器材自备。教室尚未确定。'},
  ];
  const result=await answerSiteQuestion('不提任何地点信息，压成一句中文','zh',config,
    AbortSignal.timeout(5000),fetcher,history,undefined,undefined,'UTC',[],'deep');
  expect(result.answer).toBe('周四下午练习五魔，器材自备。');
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body)).thinking.type).toBe('enabled');
});

it('tracks the visibility of unresolved fields without inventing a resolution',async()=>{
  const {unresolvedFields}=await import('../src/utils/site_assistant_revision_state.js');
  const edit=['请写公告，教室还未定，时间待定','别提地点','译成英文'];
  expect(unresolvedFields(edit)).toEqual(new Set(['时间']));
  expect(unresolvedFields([...edit,'恢复地点'])).toEqual(new Set(['教室','时间']));
  expect(unresolvedFields([...edit,'教室定在二楼','恢复地点'])).toEqual(new Set(['时间']));
  expect(unresolvedFields(['楼层待定，教室待定','不要写教室'])).toEqual(new Set(['楼层']));
});
