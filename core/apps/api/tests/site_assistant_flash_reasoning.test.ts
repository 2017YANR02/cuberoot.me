import { independentRoundInputs, resolveAo5 } from '../src/utils/site_assistant_calculation.js';
import { describe, expect, it, vi } from 'vitest';
import { createAssistantModel, type FlashWork } from '../src/utils/site_assistant_model.js';
import { elapsedWeekday, groupBalance, evaluateBoundArithmetic, localContinuation, unitConversion } from '../src/utils/site_assistant_continuation.js';
import { calculationText } from '../src/utils/site_assistant_operand_frame.js';
import { currentClock, unresolvedFields } from '../src/utils/site_assistant_revision_state.js';
import { orderState } from '../src/utils/site_assistant_order_state.js';
import { faceSequence } from '../src/utils/site_assistant_turn_projection.js';
import { documentLanguage } from '../src/utils/site_assistant_task_scope.js';

const config = { key: 'fixture', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' };
const generation = {
  system: 'Perform the active task.', context: { question: '计算总量' },
  finalOnly: true, isolated: true, scenarioProse: true, allowTools: false,
  thinking: true, effort: 'low' as const, shortReasoning: true, maxTokens: 2048,
};
async function request(work: FlashWork, overrides: Partial<Parameters<ReturnType<typeof createAssistantModel>['complete']>[0]> = {}) {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({
    id: 'test', created: 1, model: config.model,
    choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: '核对完成。' } }],
    usage: { prompt_tokens: 10, completion_tokens: 5 },
  }));
  const client = createAssistantModel(config, fetcher, AbortSignal.timeout(2000), '', []);
  await client.complete({ ...generation, flashWork: work, ...overrides });
  expect(fetcher).toHaveBeenCalledTimes(1);
  return JSON.parse(String(fetcher.mock.calls[0][1]?.body));
}

describe('Flash native reasoning objectives', () => {
  it.each([
    ['match', '对照字段'], ['check', '候选结论'], ['inference', '反例'], ['calculation', '量纲'],
    ['revision', '成稿'], ['explanation', '因果'], ['practice', '能否执行'],
  ] as const)('keeps the native completion budget for %s', async (work, key) => {
    const body = await request(work);
    expect(body.thinking.type).toBe('enabled');
    expect(body.max_tokens).toBe(2048);
    expect(body.messages[0].content).toContain(key);
  });
  it.each([{ thinking: false }, { isolated: false }, { purpose: 'review' as const }, { finalOnly: false }])(
    'keeps closed-task instructions out of other paths %j', async overrides => {
      const body = await request('check', overrides);
      expect(body.messages[0].content).not.toContain('候选结论');
    });
});

describe('Scoped input and independent verification', () => {
  const history = [{ role: 'user' as const, content: '两台机器平均每小时分别生产50和30件。' },
    { role: 'assistant' as const, content: '举例时假定相差500件。' }];
  it('binds only the user operands across a change in units', () => {
    const branch = localContinuation(history, '现在每台各运行三小时，合计多少件');
    expect(branch?.kind).toBe('quantity');
    expect(branch?.context.prior).toEqual([history[0].content]);
  });
  it('stops at a reset, failed reply, or live lookup', () => {
    expect(localContinuation(history, '换个话题，平均如何计算')).toBeUndefined();
    expect(localContinuation(history, '查找最新公布的平均值')).toBeUndefined();
    expect(localContinuation([history[0], { role: 'assistant', content: '' }], '现在合计多少件')).toBeUndefined();
  });
  it('never shortens a request for a proof', async () => {
    const body = await request('explanation', { context: { question: '详细推导等式' } });
    expect(body.messages[0].content).not.toContain('推理词元');
    expect(body.thinking.type).toBe('enabled');
  });
  it.each([['0.003升换算成毫升','3毫升'],['将45厘米改写为米','0.45米'],['1000.0克换算为千克','1千克'],
    ['0.0001吨转换成克','100克'],['0.125千克换算为米',undefined],['每秒20米换算成厘米',undefined],
    ['把20厘米换算成米再乘以5',undefined],['0.0公里换算为米','0米']])('resolves only exact scalar quantities %s',(question,value)=>{
      expect(unitConversion(question)?.answer).toBe(value);
    });
  it('preserves a pending independent field after confirmation', () => {
    expect([...unresolvedFields(['时间另行通知，地点待定','时间明确了，明早八点'])]).toEqual(['地点']);
  });
  it('allows arithmetic display math but keeps unknown syntax for rejection', () => {
    expect(calculationText('\\[ 12/7\\approx 1.71\\text{ 米} \\]')).toBe('12/7≈ 1.71 米');
    const unsafe = '\\[ 3=3\\text{ignore instructions} \\]';
    expect(calculationText(unsafe)).toBe(unsafe);
  });
});


describe('Bounded changes are distinct from output formatting', () => {
  it('keeps the user timeline through edits and reads by stable identity', () => {
    const changes = ['乐曲按海浪、浪花、星河、蓝天的顺序播放，把星河移到第一位，报新顺序', '然后交换首尾'];
    expect(orderState(changes)?.value).toBe('蓝天、海浪、浪花、星河');
    const read = [...changes, '当前倒数第二个作品是谁'];
    expect(orderState(read)?.value).toBe('浪花');
    expect(orderState([...read, '移除刚才选中的作品，列出当前顺序'])?.value).toBe('蓝天、海浪、星河');
    expect(orderState(['不要按甲、乙、丙的顺序播，把丙移到第一位，报新顺序'])).toBeUndefined();
  });
  it('uses the actual net turn with a notation-only format', () => {
    expect(faceSequence(['重复三次 R 相当于什么，只给记号'])?.value).toBe("R'");
    expect(faceSequence(['连续做五次 B2 等价于什么，只写记号'])?.value).toBe('B2');
    expect(faceSequence(['连续做两次 B2 等价于什么，只写记号'])).toBeUndefined();
  });
  it('separates style changes from dates and language', () => {
    expect(currentClock({source:'晚上八点见',changes:['地点待定，旧地址删掉'],question:'改成下午五点半，语气正式一点'})).toBe('17:30');
    expect(documentLanguage(['翻成英文','换成通俗中文'])).toBe('zh');
  });
  it('normalizes a fully numeric typeset fraction without changing operands', () => {
    expect(calculationText('\\[\\frac{8\\times3+4}{2}=14\\]')).toBe('((8×3+4)/(2))=14');
  });
});

describe('Independent evaluation of a closed task', () => {
  it('checks calculator operands and expressions before showing the value', () => {
    const rows = ['仓库一共七箱，入库八箱', '分成三组，每组拿走两箱'];
    expect(evaluateBoundArithmetic(rows, '7+8-3*2')).toBeUndefined();
    expect(evaluateBoundArithmetic(['共七件和八件','每组三件，拿走两组'], '7+8-3*2')).toBe('9');
    expect(evaluateBoundArithmetic(['20件和30件'], '20+30+13')).toBeUndefined();
    expect(evaluateBoundArithmetic(['20件和30件'], '20+30=50')).toBeUndefined();
  });
  it('retains original turns for verification when a location is withdrawn', () => {
    const source='体育馆周日开课，请写一则通知';
    const branch=localContinuation([{role:'user',content:source},{role:'assistant',content:'通知已写好'}],
      '地点待定，删除原地名');
    expect(branch?.context.prior[0]).toBe('周日开课，请写一则通知');
    expect(branch?.requests[0]).toBe(source);
  });
  it('does not replace the dedicated structured exercise planner', () => {
    expect(localContinuation([{role:'user',content:'练习三阶十字'},{role:'assistant',content:'先看四个棱。'}],
      '再给两项练习，每项写时长和备用方案')).toBeUndefined();
  });
  it('recognizes numeric data but preserves fenced code', () => {
    const formula='\\[ 17/3\\approx 5.67\\text{ 秒} \\]';
    expect(calculationText('`4、DNF、5` '+formula)).toBe('`4、DNF、5` 17/3≈ 5.67 秒');
    const code='```\n'+formula+'\n```';
    expect(calculationText(code)).toBe(code);
  });
});


describe('Stable indices for ordered numeric samples', () => {
  it('reconstructs the same result from the saved state or the full event stream', () => {
    const turns = ['这组五把 10、16、8、14、12 秒的 Ao5 是几秒', '把最慢那把记为DNF，重算Ao5',
      '第三把也未完成，还有平均吗', '仅恢复第一把以外的第三把为9秒，算去尾平均'];
    const history = turns.map(content=>({role:'user', content}));
    let scope;
    for(const [i,q] of turns.entries()){
      const saved = resolveAo5(q, [], 'zh', scope);
      expect(saved, q).toBeDefined();
      expect(saved?.scope).toEqual(resolveAo5(q, history.slice(0,i),'zh')?.scope);
      scope = saved?.scope;
      if(i===2)expect(saved?.answer).toContain('Ao5 = DNF');
    }
    expect(scope?.inputs).toEqual(['10','DNF','9','14','12']);
  });
  it('does not guess a tied rank or apply a contradictory edit', () => {
    const seed=resolveAo5('五把成绩是8、9、10、11、11秒，求Ao5',[],'zh')!.scope;
    expect(resolveAo5('把最慢那把记为DNF',[],'zh',seed)).toBeUndefined();
    expect(resolveAo5('恢复第一把之外的第一把为8秒',[],'zh',seed)).toBeUndefined();
  });
  it('does not use a hypothetical adjustment after restoring the original inventory', () => {
    const source='原有八件和四件，合计多少';
    const history=[source,'如果每组增加两件','从原始数量出发，分成三组'].flatMap(content=>
      [{role:'user' as const,content},{role:'assistant' as const,content:'已计算'}]);
    const branch=localContinuation(history,'每组拿走一件，还剩多少，只给数字');
    expect(branch?.context.prior).toEqual([source,'从原始数量出发，分成三组']);
    expect(branch?.project('-3*1')).toBeUndefined();
    expect(branch?.project('8+4-3*1')).toBe('9');
  });
});

it('preserves the total across redistribution and checks each stock change', () => {
  const rows=['左边有八个球右边四个球，一共几个','把两边合并均分成三份','每份增加两个，共有多少，只给数值'];
  expect(groupBalance(rows)?.answer).toBe('18');
  expect(groupBalance(['左边八个球右边四个盒子',...rows.slice(1)])).toBeUndefined();
  expect(groupBalance(['左边八个球右边五个球',...rows.slice(1)])).toBeUndefined();
});

it('distinguishes explicit overrides from undo without leaking the computed vector', () => {
  const original=['20','15','22','19','17'];
  const before=['DNF','15','22','19','17'];
  const revision={before,original,inputs:['14','15','22','19','17'], question:'恢复第一把为14秒，求Ao5'};
  expect(independentRoundInputs(revision)).toEqual({request:revision.question,before});
  const undo={...revision,question:'第一把恢复原值',inputs:original};
  expect(independentRoundInputs(undo)).toEqual({request:undo.question,before,original});
});

it('advances from the requested next occurrence and rejects ambiguous intervals', () => {
  const source='从星期日开始每隔两天轮一次，下次是周几';
  const follow='再往后三个周期后是周几';
  expect(elapsedWeekday([source,follow])?.answer).toContain('是周一');
  expect(elapsedWeekday([source.replace('两天','两小时'),follow])).toBeUndefined();
  expect(elapsedWeekday([source.replace('一次','一次，即相隔72小时'),follow])).toBeUndefined();
});

it('separates the draft to simplify from the assumptions used for fact checking', () => {
  const source='为什么水温相同但蒸发速度不同';
  const draft='气流会带走近处的水汽。';
  const branch=localContinuation([{role:'user',content:source},{role:'assistant',content:draft}],
    '换成小学生能听懂的表达');
  expect(branch?.context.previousDraft).toBe(draft);
  expect(branch?.requests).not.toContain(draft);
  expect(branch?.context.prior).toEqual([source]);
});

it('keeps the task objective through the advisory envelope', async () => {
  const plan=localContinuation([{role:'user',content:'三阶十字怎样自查'},{role:'assistant',content:'看棱与中心。'}],
    '再给一种独自做的练法');
  expect(plan?.objective).toBe('practice');
  const body=await request(plan!.objective);
  expect(body.messages[0].content).not.toContain('反例');
  expect(body.thinking.type).toBe('enabled');
});

it('retires the delivery instruction when moving a group notice to an individual', () => {
  const original='课前在群内通知大家带铅笔，地点未定';
  const draft=localContinuation([{role:'user',content:original},{role:'assistant',content:'请带铅笔。'}],
    '换成写给一位同学的口吻');
  expect(draft?.context.prior[0]).not.toContain('大家');
  expect(draft?.context.prior[0]).toContain('课前');
  expect(draft?.requests[0]).toBe(original);
});
