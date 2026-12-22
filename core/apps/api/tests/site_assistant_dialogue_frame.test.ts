import {resumedHistory} from '../src/utils/site_assistant_task_scope.js';
import {expect,it} from 'vitest';
import {operandHistory,dialogueFrame,termReferencePath,unsupportedClaims} from '../src/utils/site_assistant_dialogue_frame.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {pairedPriceGuide,priceComparison,expressionInput,renderExecution} from '../src/utils/site_assistant_execution_plan.js';
import {seriesProjection} from '../src/utils/site_assistant_series.js';
import {resolveTrainingLinks,trainingObjective} from '../src/utils/site_assistant_navigation.js';
import {stageExercise} from '../src/utils/site_assistant_response_plan.js';

const conversation=(...requests:string[])=>requests.flatMap(content=>[
  {role:'user' as const,content},{role:'assistant' as const,content:'旧稿中未经验证的金额 829 元。'}
]);

it('retains revisions across an aside but excludes generated facts',()=>{
  const initial='春游大巴可坐22人，要运送84人。';
  const edit='新增七位，安排几趟？';
  const past=conversation(initial,edit,'题外话，如何鼓励朋友？');
  const frame=dialogueFrame('切回大巴，末班余几个座？',past);
  expect(frame?.conditions).toEqual([initial,edit]);
  expect(JSON.stringify(frame)).not.toContain('829');
  expect(dialogueFrame('新问题，什么是分母？',past)?.conditions).toEqual([]);
});

it('keeps a user-requested rewrite separate from the premise list',()=>{
  const h=conversation('准备一则失物招领。');
  expect(dialogueFrame('把上句翻成葡萄牙语。',h)).toEqual({
    conditions:[h[0].content],material:h[1].content,question:'把上句翻成葡萄牙语。'
  });
  expect(dialogueFrame('这周的天气怎样？',h)).toBeUndefined();
  expect(dialogueFrame('那前者呢？',conversation('请访问 https://example.org'))).toBeUndefined();
  expect(dialogueFrame('继续讲。',[h[0],{...h[1],content:''}])).toBeUndefined();
});

it('checks unsupported precision and attribution separately',()=>{
  expect(unsupportedClaims(['这样做一定好吗？'],'研究表明，成功率为92%。')).toHaveLength(2);
  expect(unsupportedClaims(['举例说明概率'],'假设成功率为92%。')).toEqual([]);
});

it('evaluates fractions using original operands, including nonterminating ratios',()=>{
  const q='共有22位参与，17位同意，求同意所占的最简分数。';
  const d=decideTurn(deriveContract(q,[]),q);
  expect(renderExecution(d,'{{fraction(17,22)}}')).toBe('17/22');
  expect(renderExecution(d,'{{fraction(22-1,17+1)}}')).toBe('7/6');
  for(const bad of ['fraction(8,22)','fraction(17,0)','fraction(17,22,1)','fraction(17,22);#1+1'])
    expect(renderExecution(d,'{{'+bad+'}}')).toBeUndefined();
});


it('separates time order, input order and persistent corrections',()=>{
  const start='签到时间为青队09:48、黄队08:52、白队09:21，按到达排序。';
  expect(seriesProjection([start])?.answer).toBe('黄队、白队、青队');
  expect(seriesProjection([start,'原表第二位是谁？'])?.answer).toBe('黄队');
  const revised='青队时间改为08:48，谁第二个到？';
  expect(seriesProjection([start,revised])?.answer).toBe('黄队');
  expect(seriesProjection([start,revised,'首尾差几分钟？'])?.answer).toBe('33分钟');
  expect(seriesProjection([start,'去掉黄队。','首尾差几分钟？'])).toBeUndefined();
  const race='用时为南9秒、北7秒、西4秒，第二名是谁？';
  expect(seriesProjection([race])?.answer).toBe('北');
  expect(seriesProjection([race,'把北更正为4秒，第二名是谁？'])).toBeUndefined();
});

it('checks provenance and updates before aggregating',()=>{
  const sample='数据为12、3、5、17，中位数是多少？';
  expect(seriesProjection([sample])?.answer).toBe('8.5');
  expect(seriesProjection([sample,'把17改为2，求极差？'])?.answer).toBe('10');
  const q='37本书每包放6本，每包另收4元。求打包费。';
  const d=decideTurn(deriveContract(q,[]),q);
  expect(renderExecution(d,'{{ceil(37,6)*4}}元')).toBe('28元');
  expect(renderExecution(d,'{{ceil(37,6)*7}}元')).toBeUndefined();
});

it('requires a unique referenced topic when restoring a prior stage',()=>{
  const turns=['PLL负责什么？','插问，什么是换手？','切回最初那个步骤。'];
  expect(termReferencePath(turns)).toEqual([turns[0],turns[2]]);
  const multi=['PLL 和 OLL 都是什么？',...turns.slice(1)];
  expect(termReferencePath(multi)).toEqual(multi);
});

it('keeps typed edits through read-only projections and rejects new tasks',()=>{
  const base=['数列12、9、8、27，中位数是多少？','平均数呢？','把27改为7，中位数变为多少？'];
  expect(seriesProjection([...base,'修正后的极差呢？'])?.answer).toBe('5');
  expect(seriesProjection([...base,'看另一张表。','求极差？'])).toBeUndefined();
});

it('normalizes derived units without authorizing unrelated constants',()=>{
  const q='从21:19到翌日00:21，按2倍速，需多少分钟？';
  const d=decideTurn(deriveContract(q,[]),q);
  expect(renderExecution(d,'{{182/2}}分钟')).toBe('91分钟');
  expect(renderExecution(d,'{{181/2}}分钟')).toBeUndefined();
  const item='15件蓝色和9件白色，求最简比。';
  expect(renderExecution(decideTurn(deriveContract(item,[]),item),'{{ratio(15,9)}}')).toBe('5:3');
});

it('does not assert an unobserved cause or a guarantee of robustness',()=>{
  expect(unsupportedClaims(['两组收入一起上升。','有哪些共同因素？'],'天气变暖导致收入提高。')).toHaveLength(1);
  expect(unsupportedClaims(['为什么稳健？'],'它不受极端值影响。')).toHaveLength(1);
  expect(unsupportedClaims(['能否证明？'],'不能，只能说明存在单一原因。')).toHaveLength(1);
});

it('recovers a typed destination through other drills and compares its purpose',async()=>{
  const menu={kind:'training-menu' as const,entries:['/alg/3x3/oll','/recognize/oll'].map(path=>({paths:[path],menuNumber:0}))};
  const reply=await resolveTrainingLinks('回到最早的公式库。',[],'zh',async()=>{throw Error('unnecessary lookup');},menu,'link');
  expect(reply?.actions[0].href).toBe('/alg/3x3/oll');
  expect(trainingObjective('第二个训练和看公式有何不同？',menu)).toContain('朝向');
  expect(trainingObjective('第一个训练和看公式有何不同？',menu)).toBeUndefined();
});

it('refuses ambiguous edits and ungrounded clock intervals',()=>{
  const q='早上8:00到下午2:00，有几分钟？';
  const d=decideTurn(deriveContract(q,[]),q);
  expect(renderExecution(d,'{{360/1}}分钟')).toBeUndefined();
  expect(seriesProjection(['数列7、7、5、12，中位数是多少？','把7改为6，中位数是多少？'])).toBeUndefined();
});

it('restores the parent of an abbreviated update without borrowing an unrelated calculation',()=>{
  const past=['六个摊位各有40箱。','只发出一半。','又进货的时间不变，再加25箱。'];
  const current='现在还剩多少？';
  expect(operandHistory([past[2],current],past)).toEqual([...past,current]);
  expect(operandHistory(['书架有25本。',current],[...past,'书架有25本。'])).toEqual(['书架有25本。',current]);
  expect(operandHistory([past[0],current],[...past,'撤销最近一次。'])).toEqual([past[0],current]);
});

it('invalidates superseded operands without losing the baseline on comparisons',()=>{
  const initial='甲每小时行45千米，乙48，乙落后9千米。';
  const log=[initial,'乙提速到54。','按现条件求两车速度差。'];
  const d=decideTurn(deriveContract(log[2],conversation(...log.slice(0,-1))),log[2]);
  expect(expressionInput(log).numbers).not.toContain('48');
  expect(renderExecution({...d,requests:log},'{{48-45}}')).toBeUndefined();
  expect(renderExecution({...d,requests:log},'{{54-45}}')).toBe('9');
  expect(expressionInput([...log,'比起初增加多少？']).numbers).toContain('48');
});

it('uses a single registered training goal with an exact duration and no arbitrary target',()=>{
  const brief={operation:'drill' as const,context:[],question:'想专练 F2L 观察，给个13分钟的练法。'};
  const plan=stageExercise(brief);
  expect(plan?.answer).toContain('下一对');
  expect([...plan!.answer.matchAll(/(\d+) 分钟/g)].reduce((n,m)=>n+Number(m[1]),0)).toBe(13);
  expect(stageExercise({...brief,question:'F2L 和十字观察训练分别怎么做？'})).toBeUndefined();
  const recognition=stageExercise({...brief,context:['怎样改善 OLL 识别？'],question:'只看图不转动怎么练？'});
  expect(recognition?.answer).toContain('朝向');
});

it('derives the price recommendation from displayed amounts and respects mixed objectives',()=>{
  const records='方案甲：23.80元\n方案乙：23.40元\n差额：0.4\n方案甲更省';
  expect(priceComparison('比较哪个更省，差多少元？',records)).toContain('方案乙更省，相差 0.4 元');
  expect(priceComparison('哪种单价便宜，差多少元？',records)).toBeUndefined();
  expect(priceComparison('哪个更省，差多少元？',records+'，但不含运费')).toBeUndefined();
  const menu={kind:'training-menu' as const,entries:[{paths:['/alg/3x3/cmll'],menuNumber:0}]};
  expect(trainingObjective('这一步主要解决什么？',menu)).toContain('角块');
  expect(trainingObjective('CFOP里这一步主要解决什么？',menu)).toBeUndefined();
});

it('requests separate executable costs only for binary comparable totals',()=>{
  const q='两家店哪个更便宜，差几元？';
  expect(pairedPriceGuide(['两家分别报价50和80元',q])).toContain('两行');
  expect(pairedPriceGuide(['服务费20美元',q])).toBeUndefined();
  expect(pairedPriceGuide(['两家店哪个单价便宜，差几元？'])).toBeUndefined();
  const context=['一次练习后如何验收？'];
  expect(unsupportedClaims(context,'提高就说明练习有提升效果。')).not.toHaveLength(0);
  expect(unsupportedClaims(context,'这不能说明练习一定有效。')).toHaveLength(0);
});

it('resumes a unique resource constraint with its parent task and excludes the interlude',()=>{
  const lesson='想练习速记，能给个办法吗？';
  const limit='手边只有白板和笔。';
  const other='中途问一下，怎么把字体放大？';
  const q='切回白板那套方法，怎样验收？';
  expect(resumedHistory(q,conversation(lesson,limit,other))).toEqual(conversation(lesson,limit));
  const ambiguous=conversation('白板擦不干净怎么办？',limit,other);
  expect(resumedHistory(q,ambiguous)).toEqual(ambiguous);
  expect(resumedHistory('回到白板那套，怎么改？',conversation(lesson,limit,'另一个条件是每轮五分钟。'))).toHaveLength(6);
});

it('follows successive named returns without carrying the intervening subjects',()=>{
  const root='礼堂有12排，每排15座，能坐几人？';
  const edit='预留两排作机动。';
  const first='回到礼堂，改成每排16座。';
  const h=conversation(root,edit,'插问，如何判断纸张吸水快慢？',first,'中间问一下，什么叫光年？');
  expect(resumedHistory('说回礼堂，实际可用多少座？',h)).toEqual(conversation(root,edit,first));
  expect(dialogueFrame('中途问下，什么是平移？',h)?.conditions).toEqual([]);
  const stop=h.map((m,i)=>i===7?{...m,content:'问答服务暂时不可用。'}:m);
  expect(resumedHistory('切回礼堂，还剩多少？',stop)).toBe(stop);
  const conflict=conversation(root,'插问，什么是比例？',first,'新话题，礼堂有新音箱。','插问，什么是声音？');
  expect(resumedHistory('切回礼堂，要几套？',conflict)).toBe(conflict);
});

it('retains the observation across a change from inference to experiment and checks concrete grounding',()=>{
  const prior=['记录显示光照时长越长，植株越高，能证明前者引起后者吗？','多测一倍样本就能证明因果吗？'];
  const q='进一步验证，如何设计对照实验？';
  const decision=decideTurn(deriveContract(q,conversation(...prior)),q);
  expect(decision.requests).toEqual([...prior,q]);
  expect(unsupportedClaims(decision.requests,'设实验组和对照组，只改变自变量，比较结果。')).not.toEqual([]);
  expect(unsupportedClaims(decision.requests,'随机分组，除光照时长外其他条件一致，多次比较植株高度。')).toEqual([]);
});
it('keeps uncertainty with the assertion it qualifies',()=>{
  const q=['两项销量同时上升，能说明因果吗？'];
  expect(unsupportedClaims(q,'天气变暖导致了增长。可能还有别的原因。')).not.toEqual([]);
  expect(unsupportedClaims(q,'不能断定天气变暖导致增长。还有其他可能的原因。')).toEqual([]);
  expect(unsupportedClaims(['哪种指标稳健？'],'并非总能判断。它完全不受极端值影响。')).not.toEqual([]);
  expect(unsupportedClaims(['没收到确认能排除失败吗？'],'不能。记录足以排除失败。')).not.toEqual([]);
  expect(unsupportedClaims(['没收到确认能排除失败吗？'],'不能。记录足以排除超时。')).toEqual([]);
});
it('distinguishes keeping a revised count from requesting live data',()=>{
  const h=conversation('成人7人，学生3人，票价各20元和10元，共多少元？','成人再多2位，学生不变。');
  const q='学生改成4位，成人维持最新人数。';
  expect(deriveContract(q,h).meaning.bounded).toBe(true);
  expect(deriveContract('查官网，成人维持最新人数。',h).meaning.bounded).toBe(false);
  expect(deriveContract('成人维持最新人数。',[]).meaning.bounded).toBe(false);
});
