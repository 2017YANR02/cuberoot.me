import {describe,it,expect} from 'vitest';
import {turnAuthority,assessmentFrame,comparisonFrame,projectReply} from '../src/utils/site_assistant_turn_authority.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {correctedInputs} from '../src/utils/site_assistant_execution_plan.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {deadlineBoundary} from '../src/utils/site_assistant_continuity.js';
import {facePowers} from '../src/utils/site_assistant_notation_reading.js';
import {commitment,restoreParticipants,draftBranch} from '../src/utils/site_assistant_task_scope.js';
import {sampleSummary,lessonProjection,deadlineTranslation,interpretationPolicy,lessonHistory,lessonCursor,interpretationPlan,timedObservations,evidenceRead,quantitativeRead,drawProjection,practiceMeasurement} from '../src/utils/site_assistant_turn_projection.js';
import {currentClock} from '../src/utils/site_assistant_revision_state.js';

const source='甲班收了31本，乙班收了46本，合计多少本？';
const edit='乙班记多了7本，修正总和。';
const last='丙班又收了15本，三个班合计多少本？';
const rows=(inputs:string[])=>inputs.flatMap(content=>[
  {role:'user' as const,content},{role:'assistant' as const,content:'合计是999本。'}
]);

describe('one user timeline per turn',()=>{
  it('preserves source, applies a correction once and never promotes a generated total',()=>{
    const h=rows([source,edit]);
    const d=decideTurn(deriveContract(last,h),last);
    const t=turnAuthority(last,h,d);
    expect(t.rows()).toEqual([source,edit,last]);
    expect(t.active()[0]).toContain('39本');
    expect(t.active().join('')).not.toMatch(/46本|记多|999/);
    t.active().pop();
    h.length=0;
    expect(t.matches([source,edit,last])).toBe(true);
    expect(t.active().at(-1)).toBe(last);
  });
  it('retains duplicate events, respects interruption and resets',()=>{
    const add='甲班再加2本，合计呢？';
    const h=rows([source,add,add]);
    expect(turnAuthority(last,h).rows()).toEqual([source,add,add,last]);
    expect(turnAuthority('新问题，4个苹果够吗？',h).rows()).toHaveLength(1);
    h.at(-1)!.content='请求失败';
    expect(turnAuthority(last,h).rows()).toEqual([last]);
  });
  it('handles both correction directions without guessing an ambiguous slot',()=>{
    expect(correctedInputs([source,edit.replace('多','少')])?.[0]).toContain('53本');
    for(const q of [edit.replace('本','张'),edit.replace('7','57'),'乙班比甲班多了7本。','撤销上次修改。'])
      expect(correctedInputs([source,q])).toBeUndefined();
    expect(correctedInputs([source+source,edit])).toBeUndefined();
    expect(correctedInputs([source,edit,'对比修改前后的总数。'])).toBeUndefined();
  });
});

it('repairs missing intermediate requests only in an unmodified user transcript',()=>{
  const h=rows([source,edit]);
  const d=decideTurn(deriveContract(last,h),last);
  const state=turnAuthority(last,h,d);
  const input={question:last,prior:[source]};
  expect(state.bind(input)).toEqual({...input,prior:[source,edit]});
  for(const item of [{...input,active:{}},{...input,evidence:[]},{...input,prior:['其他题目']},
    {...input,prior:[{user:source}]},{...input,question:'另外一题'}])expect(state.bind(item)).toBe(item);
});

it('replays the same position and metric from either committed inputs or the user branch',()=>{
  const start='计时训练记录 14.20、9.30、13.20、12.10、15.00 秒，求 Ao5。';
  const updates=['最后一次写错了，改成10.12秒后平均呢？','最慢那把记成 DNF，重新算。'];
  const initial=resolveAo5(start,[],'zh')!;
  const change=resolveAo5(updates[0],[],'zh',initial.scope)!;
  const fromLog=resolveAo5(updates[1],rows([start,updates[0]]),'zh');
  expect(fromLog?.scope.inputs).toEqual(['DNF','9.30','13.20','12.10','10.12']);
  expect(resolveAo5(updates[1],[],'zh',change.scope)?.scope).toEqual(fromLog?.scope);
  expect(resolveAo5(start+'再给我普通平均。',[],'zh')).toBeUndefined();
  expect(resolveAo5('最慢那把记成DNF，重新算。',[],'zh',{...initial.scope,inputs:['7','6','7','4','2']})).toBeUndefined();
});
it('separates a version change from translation and preserves inclusion',()=>{
  const states=['最晚周三12:30登记。','改成12:30之前。'];
  expect(deadlineBoundary([...states,'按现在的时间译成英语'])).toBe(false);
  expect(deadlineBoundary([...states,'按第一种写法译成英语'])).toBe(true);
});
it('keeps explicit evidence requests with the reader',()=>{
  expect(assessmentFrame(['有提示时会做，能证明我独立掌握了吗？'])).toBeDefined();
  expect(assessmentFrame(['看着答案能复现，是否能说明掌握了？查找论文来源。'])).toBeUndefined();
});
it('interprets repeated face turns with a consistent initial frame',()=>{
  for(const face of 'RLUDFB'){
    expect(facePowers(face+'2重复做四遍，和原来一样吗？')).toContain('相同');
    expect(facePowers(face+"'做两次，与初态不同吗？")).toContain('不同');
  }
  expect(facePowers('R U 重复做四遍，和原来一样吗？')).toBeUndefined();
});

it('separates scenario order from the topic and respects external constraints',()=>{
  const a='假设先放入红球。',b='改成放入蓝球。';
  expect(comparisonFrame(['怎样比较两个袋子？',a,b,'这两种情况的区别呢？'])?.cases).toEqual([a,b]);
  expect(comparisonFrame([a,b,'这两种情况有哪些官方资料？'])).toBeUndefined();
  expect(assessmentFrame(['明天气温会回升吗？'])).toBeUndefined();
});
it('carries commitment through later edits and honors a withdrawal',()=>{
  const draft=['明天可能闭馆。','已确认了','改成周日。'];
  expect(commitment(draft)).toBe(true);
  expect(commitment([...draft,'时间仍未定'])).toBe(false);
  expect(commitment(['明天可能闭馆。','确定了吗？'])).toBeUndefined();
});
it('projects only one provably equivalent ratio and keeps compound contracts intact',()=>{
  expect(projectReply(['只报最简人数比。'],'12 : 16 = 3 : 4')).toBe('3:4');
  for(const value of ['1:2 和 3:7','2:0','1:2:3'])expect(projectReply(['只给人数比。'],value)).toBe(value);
  expect(projectReply(['解释一下，只给人数比和原因。'],'甲乙 3:5')).toBe('甲乙 3:5');
});

it('separates the initial value from selecting an old version',()=>{
  const start='车上原来有12人，下车3人，剩几个人？';
  const delta='又上来6人，车上多少人？';
  const q='起初其实有20人，后面的动作都不变，重算。';
  const h=rows([start,delta]);
  const d=decideTurn(deriveContract(q,h),q);
  expect(turnAuthority(q,h,d).rows()).toEqual([start,delta,q]);
  expect(deriveContract('用最初的版本再算一次。',h).meaning.anchor).toBe('original');
});

it('updates a complete rate and preserves the other participant',()=>{
  const h=rows(['甲组5件卖20元，乙组3件卖9元，哪组便宜？','甲组改为4件卖8元，重新对比。']);
  const q='按改后单价各买12件，多少钱？';
  const d=decideTurn(deriveContract(q,h),q);
  expect(turnAuthority(q,h,d).rows()).toHaveLength(3);
});

it('evaluates the same sample for multiple measures, retaining source order',()=>{
  const start='数据为8、2、4、6秒，求均值和中位数。';
  expect(sampleSummary([start])?.median).toBe(5);
  expect(sampleSummary([start,'第一项应为16秒，再算一次。'])?.answer).toBe('平均数为7秒，中位数为5秒。');
  for(const s of ['删除第一项','首项改为2分钟，再算一次。','求最大值'])expect(sampleSummary([start,s])).toBeUndefined();
  expect(sampleSummary([start.replace('2','-2')])).toBeUndefined();
});

it('separates changed intent from the previous task type',()=>{
  const nav=['给我 CMLL 识别训练页','再打开 PLL 识别'];
  expect(lessonProjection(nav,'这两种识别有什么区别？')?.topics).toEqual(['CMLL','PLL']);
  expect(lessonProjection([...nav,'另外问个问题'],'怎么记录识别速度？')).toBeUndefined();
  expect(lessonProjection(nav,'这两项识别能自动记录吗？')).toBeUndefined();
  expect(interpretationPolicy(['每组记录10人次','能知道不同人数吗？'])).toBeTruthy();
  expect(interpretationPolicy(['参考最新资料判断能否证明这个结论'])).toBeUndefined();
  expect(deadlineTranslation(['“下午3点以前到”包含整点吗？','按原话翻成英语'])?.inclusive).toBe(false);
  expect(facePowers('同理，B2 连做五次等价于什么？')).toContain('相当于B2');
});

it('carries a subject through a pair of navigation replies without copying the URLs',()=>{
  const h=rows(['给我 OLL 识别入口','换个 PLL 识别入口']);
  h[1].content='[[https://example.org]]';
  h[3].content='Navigation destination: /zh/recognize/pll';
  expect(lessonProjection(lessonHistory(h),'这两种识别有什么区别？')?.topics).toEqual(['OLL','PLL']);
  h[1].content='请求失败';
  expect(lessonProjection(lessonHistory(h),'这两种识别有什么区别？')).toBeUndefined();
});

it('reverses a unique, confirmed penalty without resetting unrelated corrections',()=>{
  const source='我记的五次计时是10、11、12、13、14秒，算 Ao5。';
  const fix='第四次准确值为14秒，改完后五次平均是多少？';
  const penalty='第二次加两秒，新的 Ao5 呢？';
  const q='把加罚的那次恢复原值，只报新 Ao5。';
  const h=rows([source,fix,penalty]);
  const saved=resolveAo5(penalty,rows([source,fix]),'zh')?.scope;
  expect(saved?.inputs).toEqual(['10','13.00','12','14','14']);
  const r=resolveAo5(q,h,'zh',saved);
  expect(r?.scope.inputs).toEqual(['10','11','12','14','14']);
  expect(r?.answer).toBe('Ao5 = 12.33 秒');
  expect(resolveAo5(q,h,'zh')?.answer).toBe(r?.answer);
  expect(resolveAo5(q,rows([source,fix,'第二次改成13秒。']),'zh',saved)).toBeUndefined();
});

it('accepts identical clock readings in a condition and an endpoint question',()=>{
  const source='会议从中午12点开始。';
  const changes=['改到13点，正好13点算迟到吗？'];
  expect(currentClock({source,changes,question:'往后改一个小时，还是英文。'})).toBe('14:00');
  expect(currentClock({source,changes:['改到13点，正好14点算迟到吗？'],question:'翻成英文。'})).toBeUndefined();
});
it('advances a named lesson once per operation and stops on ambiguity',()=>{
  const start=['CFOP 的十字要做什么？','接下来是哪一步？'];
  expect(lessonCursor(start)).toBe('F2L');
  expect(lessonCursor([...start,'这一步还需要做什么？'])).toBe('F2L');
  expect(lessonCursor([...start,'下一步是什么？'])).toBe('OLL');
  expect(lessonCursor([...start,'不按这个顺序接下来呢？'])).toBeUndefined();
  expect(facePowers("换成D'重复做八次，还差几步才能回到原来的状态？")).toContain('0 步');
});

it('carries compound duration updates as one operand but keeps the source precision',()=>{
  const events=['清晨走了16分钟，中午走了20分钟，一共多久？','把中午的时长一分为二，各走多久？','中午两段各增加1分45秒，重算全天。'];
  const q='其中中午占总时长的几分之几？';
  expect(turnAuthority(q,rows(events)).rows()).toEqual([...events,q]);
});

it('distinguishes quoted nouns from requests for external data',()=>{
  const original='把“请在中午12点之前交文件”译成英文。';
  const q='改成整点也能交，重新译一句。';
  expect(draftBranch(q,rows([original]))?.source).toBe(original);
  expect(deadlineBoundary([original,q])).toBe(true);
  expect(interpretationPlan([original,q],undefined)?.type).toBe('translation');
  expect(interpretationPlan(['怎么比较两组','查找官方资料判断误差。'],undefined)).toBeUndefined();
  expect(restoreParticipants(['把“弟弟去上课”译成英文，弟弟是我弟弟。'],'My brother goes to class.')).toContain('younger brother');
  expect(restoreParticipants(['把“弟弟和姐姐去上课”译成英文。'],'My brother goes to class.')).not.toContain('younger');
});

it('passes the corrected sample to an explanation but never to a hypothetical edit',()=>{
  const input=['2、3、4、5、6秒，求平均数和中位数。','首项改为12秒，再算一次。'];
  const plan=interpretationPlan([...input,'哪个统计量更能代表典型水平？'],undefined);
  expect(plan).toMatchObject({type:'distribution',input:{sample:{mean:6,median:5}}});
  for(const q of ['如果去掉最大数，哪个更适合？','换一个话题，日常怎么训练？'])
    expect(interpretationPlan([...input,q],undefined)?.type).not.toBe('distribution');
});

describe('scope-bound projections',()=>{
  const log=['四次用时是8.07、9.40、7.99、10.03秒，最快是哪一次？',
    '第三次更正为9.41秒，哪次最慢？','把第四次换成9.40，最快多少秒？'];
  it('restores a field at its original position without resetting the others',()=>{
    const value=timedObservations([...log,'把第三次改回原来的用时，最快与最慢相差多少秒？']);
    expect(value?.times).toEqual([807,940,799,940]);
    expect(value?.answer).toContain('1.41秒');
    expect(timedObservations([...log,'哪次最慢？'])?.answer).toContain('第3把');
  });
  it('never skips unparsed mutations, a topic change or an invalid index',()=>{
    for(const change of ['最后一次扣掉两秒','第七次改为8秒，最慢多少秒？','换个话题','第一把改成7分钟，最快呢？'])
      expect(timedObservations([...log,change,'哪次最慢？'])).toBeUndefined();
  });
  it('distinguishes an aid from a request to fetch it',()=>{
    const study='学习时对着提示能做，能说明学会了吗？';
    expect(evidenceRead([study,'怎么区分独立完成和看提示完成？'])?.type).toBe('assessment');
    expect(evidenceRead([study,'能否打开提示页面？'])).toBeUndefined();
  });
  it('binds numerical follow-ups across reads but stops at a change of task',()=>{
    const stats='两班的合格率分别是70%和90%。';
    const q='合并如何求合格率？';
    expect(quantitativeRead([stats,q])?.type).toBe('aggregate');
    expect(quantitativeRead([stats,'帮我写一封信',q])).toBeUndefined();
  });
});

it('keeps the observed inventory, sample target and draw policy independent',()=>{
  const log=['箱子里有5个蓝球和3个黄球，随机抽到黄球的概率是多少？',
    '已取走一个黄球不放回，再抽一个是蓝球的概率？'];
  expect(drawProjection(log)?.answer).toBe('5/7');
  const next=[...log,'恢复到最初的八个，连续抽两个不放回，两个都是黄球的概率？'];
  expect(drawProjection(next)?.answer).toBe('3/8 × 2/7 = 3/28');
  expect(drawProjection([...next,'改为放回，两个都蓝的概率？'])?.answer).toBe('5/8 × 5/8 = 25/64');
  for(const q of ['两个至少一个黄色的概率？','两个不同色的概率？','放回后两个都紫的概率？','再取一个硬币的概率？'])
    expect(drawProjection([...next,q])).toBeUndefined();
});

it('checks the requested viewing face and does not infer from an opposite view',()=>{
  expect(facePowers("正对底面看，D 和 D' 各是哪边转九十度？")).toContain('逆时针');
  expect(facePowers("正对顶面看，D 和 D' 各是哪边转九十度？")).toBeUndefined();
});

it('defines observation boundaries without preparing the target in advance',()=>{
  const start='练前两层，怎么把找块和执行分段计时？';
  expect(practiceMeasurement([start])?.answer).toContain('包含配对和入槽');
  expect(practiceMeasurement([start,'两对衔接的停顿如何测？'])?.answer).toContain('下一对第一次转动开始');
  expect(practiceMeasurement([start,'打开练习入口'])).toBeUndefined();
  expect(practiceMeasurement(['看着答案练，如何自测独立回忆？'])?.answer).toMatch(/隐藏.*独立.*核验/);
  expect(practiceMeasurement(['请翻译如何自测独立回忆'])).toBeUndefined();
  expect(facePowers('请问 L2 做两次能回原位吗？')).toContain('状态不变');
});
