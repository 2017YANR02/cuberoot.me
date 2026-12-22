import {expect,it} from 'vitest';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn,checkTurn} from '../src/utils/site_assistant_decision.js';
import {replayMeasures,orderProjection} from '../src/utils/site_assistant_measures.js';
import {materialEdits,sourceFrame} from '../src/utils/site_assistant_grounding.js';
import {balances} from '../src/utils/site_assistant_balances.js';

function frame(...qs:string[]){
  const current=qs.at(-1)!;
  const history=qs.slice(0,-1).flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'错误草稿，数量999个。'}]);
  return decideTurn(deriveContract(current,history),current);
}
it('keeps supplied targets separate from observations after corrections',()=>{
  const requests=['计划招10人，收到8份申请，写成简报。','8改成9。','9更正为15。'];
  expect(sourceFrame(requests)).toMatchObject({provisional:true,process:true,corrections:{8:'15',9:'15'}});
  expect(checkTurn(frame(...requests),requests[2],'收到8份申请，后续公布。',[]).length).toBeGreaterThan(0);
});
it('rolls replacements forward and rejects stale status or stale objects',()=>{
  const requests=['公告，周四放映延期，日期未定。','放映改为朗诵，其余不动。','将朗诵换成演讲。'];
  expect(materialEdits(requests).material).toBe('公告，周四演讲延期，日期未定。');
  expect(checkTurn(frame(...requests),requests[2],'周四朗诵照常举行。',[]).length).toBeGreaterThan(0);
});
it('attaches reasoning to supplied material and respects explicit restarts',()=>{
  const a='已知灯亮就开门，反过来能断定吗？';
  expect(frame(a,'若没开门，按此前提呢？').requests[0]).toBe(a);
  expect(frame(a,'新话题，海水为何有咸味？').requests).toHaveLength(1);
  expect(deriveContract('最新比赛结果在哪？',[]).meaning.requiresEvidence).toBe(true);
});
it('applies shared and specific inventory changes with correct signs and units',()=>{
  const turns=['仓库里有蓝笔92支,白笔112支,各发出14支,余量差多少?','白笔又发了32支,库存更高的是谁?'];
  expect(balances([...turns,'高出几支,只要数字?'])?.value).toBe('12');
  expect(balances([...turns,'补充白笔7支,两种按白笔在前列库存。'])?.value).toBe('白笔73支，蓝笔78支。');
  expect(balances([...turns,'补充白笔7杯,谁多?'])).toBeUndefined();
});
it('tracks revisions to intermediate legs without copying previous time',()=>{
  const d=frame('从08:40出发，骑行15分钟，等船8分钟，坐船32分钟，几点到？','等船实际只有5分钟，改一下到达时间。','下车还要多走12分钟，几点到？','比原估计晚几分钟？');
  expect(replayMeasures(d)?.value).toBe('晚9分钟');
});
it('keeps the last segment offset through interval changes and midnight',()=>{
  const d=frame('22:54开演，3幕各20分钟，幕间休息6分钟，几点结束？','最后一幕缩短3分钟，几点结束？','休息都延长1分钟，散场时间呢？');
  expect(replayMeasures(d)?.value).toBe('次日00:05');
});
it('uses the edited graph for alternative orders',()=>{
  expect(orderProjection(['红早于蓝，蓝早于黄，三人无并列，列出先后。','把后一个条件反转，谁一定最后？'])?.value).toContain('蓝');
});

it('preserves corrected arrivals and distinguishes count from spare places',()=>{
  const qs=['礼堂可进110人，签到有53人，又来了19人，还能进几人？','刚来的其实是16人。','其中4位离开，再进9位，如今在场有多少？'];
  expect(replayMeasures(frame(...qs))?.value).toBe('74');
  expect(replayMeasures(frame(...qs,'按刚才最新人数，只写空位数。'))?.value).toBe('36');
});
it('keeps a transfer reversible without changing the combined quantity',()=>{
  const d=frame('两杯水，第一杯290毫升第二杯245毫升，从第一杯倒25毫升给第二杯，哪杯多多少？');
  expect(replayMeasures(d)?.value).toBe('第二杯多5毫升。');
});
it('does not issue both a rejection and a positive logical conclusion',()=>{
  const d=frame('假设开门就亮灯，现在没亮灯能否推出没开门？');
  expect(checkTurn(d,d.requests[0],'不能。根据逆否命题，因此可以推出没有开门。',[]).length).toBeGreaterThan(0);
});
it('does not turn link-only requests into automatic navigation',async()=>{
  const {checkedDelivery}=await import('../src/utils/site_assistant_delivery.js');
  const action={href:'/alg/3x3/f2l',title:'F2L',id:'f2l'};
  const answer=checkedDelivery('发链接，别直接打开。',{navigation:'open',answer:'F2L',actions:[action],sources:[{...action,read:false}]},()=>{});
  expect(answer.navigation).toBe('link');
  expect(answer.actions).toEqual([action]);
});
it('recomputes successive percentage changes after a role edit',()=>{
  const d=frame('初价150元，先涨12%再降20%，请算最后价格。','如果交换涨跌顺序，结果会变吗？','第二种方案里涨幅改成30%，最后是多少？','按现方案和原价比，净变化比例带正负号。');
  expect(replayMeasures(d)?.value).toBe('+4%');
  expect(replayMeasures(frame('股票原价150元，先涨12%再降20%，请算最后价格。'))).toBeUndefined();
});
it('binds an implicit correction only to an unambiguous count',()=>{
  expect(materialEdits(['给志愿者写个交接说明，只知道已发出16张邀请函，到场数待核实。','修正为12张，压成一句。']).material).toContain('发出12张');
  expect(materialEdits(['收到18封，发出16封。','修正为12封。']).material).toContain('发出16封');
});
it('keeps evidence requirements except when a prior premise supplies the rule',()=>{
  const q='按该规则判断是否成立。';
  expect(deriveContract(q,[]).meaning.requiresEvidence).toBe(true);
  expect(frame('假设只要缺纸就会亮灯，现在灯亮能说明缺纸吗？',q).requests).toHaveLength(2);
  expect(deriveContract('今天每张票多少钱？',[]).meaning.requiresEvidence).toBe(true);
});
it('keeps a confirmed destination distinct from the original slot',()=>{
  const d=frame('周四的茶会延期，新时间待定，拟短公告。','茶会改为讲座，周四不动。','时间现确定为周日上午，重写公告。');
  const validate=(v:string)=>checkTurn(d,d.requests.at(-1)!,v,[]);
  expect(validate('周四讲座照旧，周日上午加开一场。').length).toBeGreaterThan(0);
  expect(validate('原定周四的讲座延期至周日上午。')).toEqual([]);
});
it('requires a real negated consequent before using contraposition',async()=>{
  const {implicationProof}=await import('../src/utils/site_assistant_grounding.js');
  const seed='已知只要电量耗尽，就亮红灯。红灯亮能确定电量耗尽吗？';
  expect(implicationProof([seed,'红灯没亮，按该规则判断电量。'])?.premise).toBe('电量耗尽');
  expect(implicationProof([seed,'现在亮红灯，按该规则判断电量。'])).toBeUndefined();
});
it('separates recognition links from requests to open a trainer or compare options',async()=>{
  const {recognitionLink}=await import('../src/utils/site_assistant_navigation.js');
  const page=recognitionLink('请给个 OLL 识别练习入口，不用跳转。','zh');
  expect(page?.actions.map(x=>x.href)).toEqual(['/recognize/oll']);
  expect(page?.navigation).toBe('link');
  expect(recognitionLink('请打开 PLL 识别入口','zh')).toBeUndefined();
  expect(recognitionLink('给我 PLL 和 OLL 识别入口','zh')).toBeUndefined();
});
it('tracks what to show separately from the order of result codes',async()=>{
  const {resultWordCard}=await import('../src/utils/site_assistant_grounding.js');
  const turns=['请逐字母拆解 DNS，给中英文说明。','同样格式来个 DNF。'];
  expect(resultWordCard(turns)).toContain('F = Finish');
  expect(resultWordCard([...turns,'仅列前者英文全称。'])).toBe('Did Not Start');
  expect(resultWordCard([...turns,'DNF 计入平均吗？'])).toBeUndefined();
});
