import {draftLanguage} from '../src/utils/site_assistant_continuity.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {noticeTimes} from '../src/utils/site_assistant_delivery.js';
import {comparisonGraph} from '../src/utils/site_assistant_task_frame.js';
import {describe,it,expect} from 'vitest';
import {progressProjection,splitDuration,readingProjection} from '../src/utils/site_assistant_operand_ledger.js';
import {catalogRequest} from '../src/utils/site_assistant_navigation.js';
import {measurementProtocol,measurementBrief} from '../src/utils/site_assistant_response_plan.js';
import {noticeSource,unsupportedDetails,suppliedScope,tableRequests,resumedHistory,replayUserScope} from '../src/utils/site_assistant_task_scope.js';
import {rankedRows,intervalProjection} from '../src/utils/site_assistant_measures.js';
import {correctedInputs,expressionInput,renderExecution} from '../src/utils/site_assistant_execution_plan.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';

const history=(...user:string[])=>user.flatMap(content=>[
  {role:'user' as const,content},{role:'assistant' as const,content:'不可信的数字 999'}]);
describe('bounded thread material',()=>{
  it('selects the active subject and keeps assistant guesses out',()=>{
    const prior='拟一份寻物启事，遗失蓝色背包。';
    const edited='背包改成黄色的。';
    const other='测试两种面料，如何对比耐磨性？';
    expect(suppliedScope('再提一下交给前台。',history(other,prior,edited))?.history).toEqual([prior,edited]);
    expect(suppliedScope('回到背包，写一份英文版本。',history(prior,edited,other))?.history).toEqual([prior,edited]);
    expect(suppliedScope(other,history(prior))?.history).toEqual([]);
    expect(suppliedScope('改为查询官方来源',history(prior))).toBeUndefined();
  });
  it('distinguishes presentation and rank even when the domain route changes',()=>{
    const h=history('展示顺序为林、方、郑，对应名次为3、1、2，第二行是谁？','按成绩第二名呢？');
    expect(rankedRows(tableRequests('对调首尾位置，第一行呢？',h)!)?.value).toBe('郑');
  });
  it('uses one corrected operand set for both generation and execution',()=>{
    const original='月初读数213.4，月末读数245.3，差多少？';
    const q='月末看错了，末位是7，重算。';
    const d=decideTurn(deriveContract(q,history(original)),q);
    const requests=[original,q];
    expect(expressionInput(requests).numbers).toContain('245.7');
    expect(renderExecution({...d,requests},'{{245.3-213.4}}')).toBeUndefined();
    expect(renderExecution({...d,requests},'{{245.7-213.4}}')).toBe('32.3');
    expect(correctedInputs([...requests,'与原来相比呢？'])).toBeUndefined();
    expect(correctedInputs(['成本20元，成本30元','成本改为40元'])).toBeUndefined();
  });
});

describe('replay only complete user transitions',()=>{
  it('restores the latest edited group after an explicit aside and preserves the deadline',()=>{
    const seed='讲座预计15:55开始，持续85分钟，几点结束？';
    const edit='开场推迟8分钟，几点结束？';
    const aside='题外话，给我一个拍照建议。';
    const back='回到讲座，开始又推迟3分钟，几点结束？';
    const h=history(seed,edit,aside);
    expect(resumedHistory(back,h)).toEqual(history(seed,edit));
    const projected=replayUserScope('维持原定结束时间，现在有多少分钟？',history(seed,edit,aside,back),intervalProjection);
    expect(projected?.projection.value).toBe('74分钟');
    expect(replayUserScope('开场推迟2分钟，几点结束？',h,intervalProjection)).toBeUndefined();
    const ambiguous=history(seed,'另一场讲座持续多久？',aside);
    expect(resumedHistory(back,ambiguous)).toBe(ambiguous);
  });
  it('rejects partially parsed histories and cross-subject changes',()=>{
    const h=history('三个人展示顺序为陈、郑、李，名次依次是2、3、1，第一行是谁？','李退赛了。');
    expect(replayUserScope('第二名是谁？',h,rankedRows)).toBeUndefined();
    expect(suppliedScope('新问题，研究两种浇水方式如何设计实验？',history('写通知，训练延期。'))?.history).toEqual([]);
  });
  it('binds comparisons to identity after display changes',()=>{
    const queries=['登记顺序是唐、姜、薛，名次依次为3、1、2，第一行是谁？','不问顺序了，第一名呢？','将展示顺序倒过来，再看第一行。'];
    expect(rankedRows([...queries,'最后一行的人是第几名？'])?.value).toBe('第3名');
    expect(rankedRows([...queries,'跟第二名是同一个吗？'])?.value).toBe('是，都是薛。');
    expect(rankedRows([...queries,'跟第一名是同一个吗？'])?.value).toContain('不同');
  });
  it('distinguishes an assigned endpoint from an additive sensor change',()=>{
    const q='水温从零下4度上升到11度，再下降5度，最后几度？';
    expect(readingProjection([q])?.value).toBe('6度');
    expect(readingProjection([q.replace('升到','升了')])?.value).toBe('2度');
    expect(readingProjection([q,'全程净变化，保留正负符号。','初温改成零下7，其他不变，净变化？'])?.value).toBe('+13');
    expect(readingProjection([q,'再来一次，净变化？'])).toBeUndefined();
  });
  it('repartitions trimmed durations before applying per-segment edits',()=>{
    const q='一段音频4分42秒，头尾分别裁去4秒和8秒，净长几秒？';
    expect(splitDuration([q,'均分为5段，每段几秒？','改成均分9段，每段呢？','每段缩短2秒，合计几分几秒？'])?.value).toBe('4分12秒');
    expect(splitDuration([q,'均分为7段，每段几秒？'])).toBeUndefined();
  });
  it('retains the experimental subject and uses only supplied premises',()=>{
    const x='塑料杯里面装了热水，杯壁发烫，靠什么传过去？';
    const y='同样体积换成纸杯会怎样？';
    expect(suppliedScope('要公平比较，怎么测量表面温度？',history(x,y))?.history).toEqual([x,y]);
    const p='到场的孩子都发了奖品。小郑没有，能确定他没到场吗？';
    expect(suppliedScope('小俞有奖品，就一定到场了吗？',history(p))?.history).toEqual([p]);
  });
  it('distinguishes a protocol from a catalog lookup',()=>{
    expect(measurementBrief('怎么测 OLL 识别，别混入执行时间？',[])?.operation).toBe('measure');
    expect(catalogRequest('那 PLL 呢？也要链接和用途。',[])).toMatchObject({definition:true,href:'/alg/3x3/pll'});
    expect(catalogRequest('只给 OLL 识别训练，别跳到公式库。',[])?.href).toBe('/recognize/oll');
    expect(catalogRequest('给我一个 PLL 和 OLL 的链接。',[])).toBeUndefined();
  });
});

describe('evidence and revision boundaries',()=>{
  it('removes a single assertion without clearing independent paths',()=>{
    const q=['四件物品重量互不相同，东重于西，南轻于东，西比北重，南比北轻。按从重到轻列出。',
      '排第二重和第二轻的各是哪件？','不再知道南和北的轻重，还能确定最重吗？'];
    expect(comparisonGraph(q.slice(0,2))?.value).toBe('西、北');
    expect(comparisonGraph(q)?.value).toBe('东');
    const answer=comparisonGraph([...q,'最轻能确定吗？'])?.value;
    expect(answer).toContain('南');
    expect(answer).toContain('北');
    expect(comparisonGraph([...q,'不再知道南和西的轻重，谁最轻？'])).toBeUndefined();
  });
  it('recovers only a single trusted displayed link after a comparison',()=>{
    const context=history('请给出识别入口。','上面的入口里哪个是训练识别的？');
    const q='请把刚才那个识别训练的链接发给我。';
    expect(catalogRequest(q,context)).toBeUndefined();
    context[1].content='[Previous displayed answer and results, scope]\nReferenced destinations:\nPLL (/recognize/pll)';
    expect(catalogRequest(q,context)?.href).toBe('/recognize/pll');
    context[1].content+='\nOLL (/recognize/oll)';
    expect(catalogRequest(q,context)).toBeUndefined();
  });
  it('keeps the measurement goal across brief refinements',()=>{
    const h=history('在练三阶十字预判，怎样区分观察与执行时间？','如果要完整预判，怎么检测？');
    expect(measurementBrief('速度和成功率先保证哪个？',h)?.context).toHaveLength(2);
    expect(measurementBrief('新问题，速度和成功率先保证哪个？',h)).toBeUndefined();
  });
});

it('retains only user-provided facts in an edited notice',()=>{
  const root='写一条中文招领启事，门口发现红色围巾，请到办公室认领。';
  const h=history(root,'颜色改成紫色。','领取地点换成服务区。');
  const source=noticeSource('翻译最新版本为英文。',h)!;
  expect(source.history).toEqual([root,'颜色改成紫色。','领取地点换成服务区。']);
  expect(unsupportedDetails(source,'Yesterday I found one purple scarf. Call me.')).toHaveLength(3);
  expect(unsupportedDetails(source,'Found near the entrance: purple scarf. Collect from the service area.')).toEqual([]);
  expect(noticeSource('新问题，查询天气。',h)).toBeUndefined();
});

it('hides an equivalent internal timestamp only in notices without requested conversions',()=>{
  const s='通知，08:20（零时起第500分钟）集合。';
  expect(noticeTimes(s,['写通知','时间改到08:20'])).toBe('通知，08:20集合。');
  expect(noticeTimes(s,['通知，补上零时起的换算'])).toBe(s);
  expect(noticeTimes(s,['请照抄通知'])).toBe(s);
  expect(comparisonGraph(['五人身高互不相同，东比南高，南比西高，谁最高？'])).toBeUndefined();
});

it('keeps completed units when the target changes and computes half the new balance',()=>{
  const turns=['每天做14题，做满4天后距90题还差几题？','第五天再做6题，余量？','目标改到80题，还差几题？'];
  expect(progressProjection(turns)?.value).toBe('18题');
  expect(progressProjection([...turns,'今天把剩下的一半做了，累计题数是多少？'])?.value).toBe('71题');
  expect(progressProjection([...turns,'撤销最后一天，余量？'])).toBeUndefined();
});

it('keeps metric boundaries separate from the inherited training subject',()=>{
  const q='怎么测 F2L 识别速度，排除手速？';
  const b=measurementBrief(q,[])!;
  expect(measurementProtocol(b)?.metric).toBe('recognition');
  expect(measurementProtocol({...b,question:'只测执行手速怎么计时？',context:[q]})?.metric).toBe('execution');
  expect(measurementProtocol({...b,question:'只测执行手速并给训练计划',context:[q]})).toBeUndefined();
});

it('resolves a language request independently from time formatting',()=>{
  expect(draftLanguage('发给英语班，保持24小时制。')).toBe('en');
  expect(draftLanguage('发给中文组，格式不变。')).toBe('zh');
  expect(draftLanguage('发给英文组，改成12:30。')).toBeUndefined();
});
it('replays the same row identity under a policy change',()=>{
  const q='甲用时8、8、9、11秒，乙用时10、8、10、12秒，逐局用时少胜，平局打断，甲最长连胜几局？';
  const a=practiceDialogueAnswer(q);
  expect(a?.answer).toContain('2');
  expect(practiceDialogueAnswer('平局忽略，继续算甲。',a?.scope)?.answer).toContain('3');
});

it('recomputes cardinality when width is fixed, applying deltas only to selected intervals',()=>{
  const requests=['视频时长6分15秒，剪去15秒片尾，剩余多少秒？','均分为4段，每段长多少秒？','总长不变换成每段45秒，分成几段？'];
  expect(splitDuration(requests)?.value).toBe('8段');
  const first=[...requests,'前3段各延长4秒，合计几秒？'];
  expect(splitDuration(first)?.value).toBe('372秒');
  expect(splitDuration([...first,'最后6段各缩短1秒，合计几秒？'])?.value).toBe('366秒');
  expect(splitDuration([...first,'最后6段各缩短45秒，合计几秒？'])).toBeUndefined();
  expect(splitDuration([...first,'每段几秒？'])).toBeUndefined();
});

it('authorizes a computed parts sum from a real ratio but never from a clock or score',()=>{
  const params=expressionInput(['两种颜色按5比8混合。','比例改为2:7。']);
  expect(params.ratios?.map(x=>x.sum)).toEqual([13,9]);
  expect(params.numbers).toContain('9');
  expect(expressionInput(['比赛比分为2:7']).numbers).not.toContain('9');
  expect(expressionInput(['混合后在时间12:15记录颜色']).numbers).not.toContain('27');
  expect(expressionInput(['混合比例5:3:4']).ratios).toBeUndefined();
  expect(splitDuration(['录音长9分30秒，剪掉片头30秒，剩余多少秒？','均分为六段，每段长多少秒？','总长不变改成每段45秒，需要几段？','现在头两段各去3秒，合起来还剩几秒？'])?.value).toBe('534秒');
});
