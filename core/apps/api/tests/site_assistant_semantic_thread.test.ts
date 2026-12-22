import {it,expect} from 'vitest';
import {completeBranch,semanticThread,inferenceIssues} from '../src/utils/site_assistant_semantic_thread.js';
import {readTransaction} from '../src/utils/site_assistant_turn_transaction.js';
import {branchPlan,executeBranch,recognitionCursor,positionalSample} from '../src/utils/site_assistant_branch_execution.js';
import {departureState} from '../src/utils/site_assistant_revision_state.js';
import {finishProcedure} from '../src/utils/site_assistant_wca_faq.js';
import {orderBalance} from '../src/utils/site_assistant_quantity_state.js';
import {axisState} from '../src/utils/site_assistant_notation_reading.js';
import {documentBindings} from '../src/utils/site_assistant_task_scope.js';
import {attemptSeries,drawState,measuredPair} from '../src/utils/site_assistant_branch_facts.js';
import {calculationHistory} from '../src/utils/site_assistant_recovery.js';
import type {AssistantDurableInput} from '@cuberoot/shared/site-assistant';

it('assigns separate status to hypothetical changes and unconfirmed requests',()=>{
  const t=semanticThread(['实验开始时设定温度为23度。','温度改成29度可以吗？','如果改成26度，能说明什么？']);
  expect(t?.roles).toEqual([['given'],['check'],['suppose','check']]);
});
it('fills only missing events with both original anchors',()=>{
  const a='甲有16本书，还差多少本？', b='甲再增加4本', c='现在甲还缺多少？';
  const rows=[a,b,c];
  expect(completeBranch([a,c],rows)?.rows()).toEqual(rows);
  expect(completeBranch([b,c],rows)).toBeUndefined();
  expect(completeBranch([a,c],[a,'换个话题',c])).toBeUndefined();
  expect(completeBranch([a,c],[a,'请打开我的资料页',c])).toBeUndefined();
  expect(completeBranch([a,c],[a,'其他人都参加吗？',c])).toBeUndefined();
});
it('limits fact checks to assertions not denials, examples or given sources',()=>{
  const t=semanticThread(['一次观察能判断原因吗？']);
  expect(inferenceIssues(t,'研究表明是光线。')).toHaveLength(1);
  expect(inferenceIssues(t,'无法确认，不能说已足以证明。')).toEqual([]);
  expect(inferenceIssues(semanticThread(['调查显示数量增多，能判断原因吗？']),'调查显示数量增多。')).toEqual([]);
});
it('uses one scoped input for repair and does not introduce previous drafts as evidence',async()=>{
  const rows=['服务体验调查能说明什么？','这些结果能说明改版有效吗？'];
  const inputs:unknown[]=[];
  const tx=readTransaction(async(_,x)=>{inputs.push(x);return inputs.length===1?'研究表明已经证明效果。':'不能确定，还缺对照。';},()=>[],()=>true);
  const job={type:'inference',rows,input:{prior:rows.slice(0,-1)},guide:''};
  const answer=await tx.run(job);
  expect(answer).toContain('不能确定');
  expect(await tx.run(job)).toEqual(answer);
  expect(inputs).toHaveLength(2);
  for(const input of inputs)expect(input).toMatchObject({prior:rows.slice(0,-1),clauseRoles:semanticThread(rows)?.roles});
});

it('binds a destination separately from what to do with it',()=>{
  const log=['发我 PLL 识别训练链接','换成 OLL 的网址','前者是什么意思？'];
  expect(recognitionCursor(log)).toMatchObject({answer:expect.stringContaining('排列')});
  expect(recognitionCursor([...log,'这一项的地址'])?.actions?.[0].href).toBe('/recognize/pll');
  expect(recognitionCursor([...log,'另一套的链接'])?.actions?.[0].href).toBe('/recognize/oll');
  expect(recognitionCursor([...log,'换个问题，打开刚才那个'])).toBeUndefined();
});
it('preserves independently revised offsets when returning to an older deadline',()=>{
  const rows=['下午三点二十分开课，路程25分钟，几点动身？','提前10分钟到','改到17:20','路上要40分钟','恢复原定时间'];
  expect(departureState(rows)).toEqual({deadline:'15:20',travelMinutes:40,earlyMinutes:10,latestDeparture:'14:30'});
  expect(departureState([...rows,'还要换乘一次'])).toBeUndefined();
});
it('indexes original positions and declines ambiguous rollback or a new source',()=>{
  const rows=['中位数是多少，8、3、6、3','第二次实际为12','排序呢？'];
  expect(positionalSample(rows)).toMatchObject({median:7,range:9,values:[8,12,6,3]});
  expect(positionalSample([...rows,'把12改回原始值'])).toMatchObject({median:4.5});
  expect(positionalSample([rows[0],'把3改回原始值'])).toBeUndefined();
  expect(branchPlan([...rows,'换个问题，帮我算路程'])).toBeUndefined();
});
it('routes a single grounded request and declines navigation or unverified claims',async()=>{
  const calls:unknown[]=[];
  const q='增加休息后成绩提高了，能证明因果吗？';
  expect(await executeBranch([q],async(_,payload)=>{calls.push(payload);return '研究表明有效。';})).toBeUndefined();
  expect(calls).toHaveLength(1);
  expect(branchPlan(['我想练习 OLL 识别'])).toBeUndefined();
  expect(branchPlan(['白十字完成后下一步？'])).toBeUndefined();
  expect(finishProcedure(['模拟比赛要怎么停表','能拿起来吗？'])).toBe(true);
  expect(finishProcedure(['模拟比赛要怎么停表','拿起来怎么罚？'])).toBe(false);
});
it('retains ordered quantities when querying the initial balance',()=>{
  const rows=['每盒6元，订5盒，运费3元，预算70元够吗','改成十二盒','只对货款打八折','原预算还剩多少'];
  expect(orderBalance(rows)).toMatchObject({quantity:12,fee:3,total:60.6,balance:9.4});
  expect(orderBalance([...rows,'又加订3盒'])).toBeUndefined();
});
it('does not turn a framing pronoun into a document participant',()=>{
  expect(documentBindings(['帮我翻译“哥哥把书交给妹妹”','双方互换','改用中文'])).toMatchObject({
    roles:{actor:'妹妹',recipient:'哥哥'},language:'zh'});
});
it('keeps observer changes out of same-axis composition',()=>{
  expect(axisState(["R' 方向",'从左面看呢'])).toMatchObject({net:"R'",apparent:'顺时针'});
  expect(axisState(['B2','重复三次','只做第一次接 B'])).toMatchObject({net:"B'"});
  expect(axisState(['B2','接 U'])).toBeUndefined();
});
it('keeps left and right operands independent from presentation order',()=>{
  const series=['甲用时8.20秒，乙用时8.50秒，哪位快？','按乙减甲','书写行序换一下','把减法颠倒'];
  expect(measuredPair(series)).toMatchObject({faster:'甲',subtraction:{left:'甲',seconds:-0.3}});
  expect(measuredPair([...series,'丙改为6秒'])).toBeUndefined();
});
it('changes only the original attempt and refuses a tie or a competing edit',()=>{
  const rows=['五把平均 11、12、13、14、15','最慢的换成 DNF'];
  expect(attemptSeries(rows)).toMatchObject({trimmedSeconds:'13.00'});
  expect(attemptSeries([...rows,'第二次也 DNF'])).toMatchObject({trimmedSeconds:'DNF'});
  expect(attemptSeries(['五把平均 11、12、13、15、15',rows[1]])).toBeUndefined();
});
it('replaces a corrected observation without applying two withdrawals',()=>{
  const events=['3张黄卡7张紫卡随机抽','取了一张黄卡未放回，下一张呢？','第一张改成紫卡，不放回'];
  expect(drawState(events)).toMatchObject({left:{黄:3,紫:6},total:9});
  expect(drawState([...events,'第二次放回'])).toBeUndefined();
});
it('carries a bound edit through an outage but never restores a stopped operation',()=>{
  const input=(question:string):AssistantDurableInput=>({question,lang:'zh',history:[],timeZone:'UTC',provider:'bailian',thinking:'auto'});
  const root={state:'completed',payload:input('下午五点开场，路程40分钟，最晚几点出门？'),updates:[]};
  const edit={state:'error',error:'model_unavailable',payload:input('车程缩短为二十五分钟'),updates:[]};
  const next=input('开场调整到18:00，最晚几点出发？');
  const result=calculationHistory([root,edit],next);
  expect(departureState([root.payload.question,result.question])?.latestDeparture).toBe('17:35');
  expect(calculationHistory([root,{...edit,state:'stopped'}],next).question).toBe(next.question);
  expect(calculationHistory([root,edit],input('换个问题，明天几点出门？')).question).toBe('换个问题，明天几点出门？');
});
it('inherits a missing unit only within a compatible pair',()=>{
  const seed='丙用时11秒，丁用时9秒，谁快？';
  const rows=[seed,'丙改成8.75，按丙减丁'];
  expect(measuredPair(rows)?.subtraction?.seconds).toBe(-0.25);
  expect(measuredPair([seed,'丙改成8.75分，按丙减丁'])).toBeUndefined();
  expect(branchPlan([...rows,'先后顺序反过来，相减也反过来'])?.scalar).toContain('+0.25');
});
it('distinguishes revised local measurements from external recency',()=>{
  const rows=['视频中两段时间是2秒和6秒','最新的间隔呢？','能确定原因吗？'];
  expect(branchPlan(rows)).toBeDefined();
  expect(branchPlan([rows[0],'最新比赛结果呢？',rows[2]])).toBeUndefined();
  expect(axisState(['D2','连续做三次','再接 D'])?.net).toBe("D'");
});
it('keeps actual deep reasoning for a projected result and does not request a second draft',async()=>{
  const rows=['丙用时11秒，丁用时9秒，谁快？','丙改成8.75，按丙减丁'];
  let calls=0;
  const reason=async(_s:string,context:unknown,verify?:boolean)=>{
    expect(verify).toBeFalsy();
    expect(context).toMatchObject({active:{proposal:expect.stringContaining('-0.25')}});
    calls++;
    return 'OK';
  };
  expect(await executeBranch(rows,reason)).toContain('-0.25');
  expect(calls).toBe(0);
  expect(await executeBranch(rows,reason,true)).toContain('-0.25');
  expect(calls).toBe(1);
});
it('requires observation boundaries and rejects contradictory arithmetic before delivery',async()=>{
  const rows=['录像时长是30秒，第一段占10秒。','如何测量两段间隔，能确定原因吗？'];
  expect(branchPlan(rows)?.policy).toContain('起点和终点');
  expect(await executeBranch(rows,async()=> '30 - 10 = 22')).toBeUndefined();
});
