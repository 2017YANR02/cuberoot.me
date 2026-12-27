import {it,expect,vi} from 'vitest';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn,checkTurn,validatedReply} from '../src/utils/site_assistant_decision.js';
const past=[
  {role:'user' as const,content:'请写通知，原样保留“南门”，暂定12日集合。'},
  {role:'assistant' as const,content:'暂定12日南门集合。'},
  {role:'user' as const,content:'把“南门”改为“北门”。'},
  {role:'assistant' as const,content:'暂定12日北门集合。'}
];
function decide(q:string,history=past){return decideTurn(deriveContract(q,history),q);}
it('carries replacements, not previous output formats or unverified assertions',()=>{
  const q='再压缩一些。';
  const d=decide(q);
  expect(d.state.locked).toEqual([{value:'北门',keep:true}]);
  expect(checkTurn(d,q,'一定会在13日南门集合。',past)).toHaveLength(3);
  expect(checkTurn(d,q,'暂定12日北门集合。',past)).toEqual([]);
});
it('restores user constraints from the selected version only',()=>{
  expect(decide('恢复第一版').state.locked).toEqual([{value:'南门',keep:true}]);
  expect(decide('新问题，解释湿度').state.priorRequests).toEqual([]);
  expect(decide('再改',past.slice(0,3)).state.reference).toBeUndefined();
});
it('does not recirculate validated answers or trust a failed correction',async()=>{
  const check=(s:string)=>s==='done'?[]:['invalid'];
  const repair=vi.fn(async()=>'bad');
  expect(await validatedReply('done',check,repair)).toBe('done');
  expect(repair).not.toHaveBeenCalled();
  expect(await validatedReply('draft',check,repair)).toBeUndefined();
  expect(repair).toHaveBeenCalledTimes(1);
});

it('preserves an ordered change log without treating edits as text-only transformations',()=>{
  const history=[
    {role:'user' as const,content:'17个座位，已用5个，剩多少？'},
    {role:'assistant' as const,content:'12个。'},
    {role:'user' as const,content:'再来3人。'},
    {role:'assistant' as const,content:'9个。'},
  ];
  const q='人数更正为4人。';
  const d=decide(q,history);
  expect(d.state.ledger?.map(x=>x.kind)).toEqual(['source','accumulate','replace']);
  expect(d.closed).toBe(false);
  expect(checkTurn(d,q,'17-5-4=7个。',history)).not.toEqual([]);
  expect(checkTurn(d,q,'17-5-4=8个。',history)).toEqual([]);
});
it('keeps long-form writing, protected queries and fresh evidence off the short composition route',()=>{
  for(const q of ['写一篇一万字的招募文案。','帮我设计处方。','用今天的汇率算出20与30美元共多少元？']){
    expect(decide(q,[]).selfContained).toBe(false);
  }
});

import {auditReply} from '../src/utils/site_assistant_decision.js';

it('only accepts a complete revision passing the same validators',async()=>{
  const d=decide('假设有7台机器，每台做6件，一共多少件？',[]);
  expect(d.audit).toBe(true);
  const audit=(reply:string)=>auditReply(d,'原回答',async()=>reply,v=>v==='缺项'?['incomplete']:[],v=>!v.includes('http'));
  expect(await audit('FIX 42件')).toBe('42件');
  expect(await audit('FIX 缺项')).toBe('原回答');
  expect(await audit('FIX http://example.invalid')).toBe('原回答');
  expect(await audit('KEEP')).toBe('原回答');
  expect(await audit('possibly')).toBe('原回答');
});

it('distinguishes a baseline comparison from undoing edits and rejects conflicting times',()=>{
  const q='与最初相比，现在一共多了几分钟？';
  const h=[
    {role:'user' as const,content:'12:30开课，持续40分钟，何时结束？'},
    {role:'assistant' as const,content:'13:10结束。'},
    {role:'user' as const,content:'再加5分钟。'},
    {role:'assistant' as const,content:'13:15结束。'}
  ];
  expect(decide(q,h).state.priorRequests).toHaveLength(2);
  expect(checkTurn(decide('何时结束？',h),'何时结束？','13:10结束，12:30+45分钟=13:15。',h)).not.toEqual([]);
  expect(decide('请解释云的成因。',h).quantitative).toBe(false);
});
it('rejects added claims even when the source has no numbers',()=>{
  const q='请润色“暂定周五集合”。';
  expect(checkTurn(decide(q,[]),q,'暂定周五上午10点集合。',[]).length).toBeGreaterThan(0);
});
it('does not expand the current calculation into several historical answers',async()=>{
  const d=decide('假设甲有16元，花了4元，还剩多少？',[]);
  expect(await auditReply(d,'12元',async()=> 'FIX 16元\n12元',()=>[],()=>true)).toBe('12元');
});
import {glossaryLesson} from '../src/utils/site_assistant_study.js';
it('loads stage prerequisites from the current drill catalog and leaves unrelated requests alone',async()=>{
  const writer=vi.fn(async(_s:string,_input:unknown)=>'先完成顶面定向，随后排列顶层。');
  const read=vi.fn();
  const h=[{role:'user' as const,content:'三阶 CFOP 中 OLL 和 PLL 的先后怎么理解？'}];
  expect(await glossaryLesson('上一步完成后顶面同色吗？',h,read,writer)).toBeDefined();
  expect(writer.mock.calls[0][1]).toMatchObject({stages:[{name:'oll',goal:expect.stringContaining('前两层')},{name:'pll',goal:expect.stringContaining('顶面已同色')}]});
  expect(await glossaryLesson('要完整公式。',h,read,writer)).toBeUndefined();
  expect(writer).toHaveBeenCalledTimes(1);
});
import {renderQuantity} from '../src/utils/site_assistant_decision.js';
it('evaluates source-limited expressions and keeps the requested sign',()=>{
  const d=decide('33减去17的差值，只要带符号数值。',[]);
  expect(renderQuantity(d,'{{33-17}}')).toBe('+16');
  expect(renderQuantity(d,'{{17-33}}')).toBe('-16');
  expect(renderQuantity(d,'{{33-18}}')).toBeUndefined();
  expect(renderQuantity(d,'{{33/0}}')).toBeUndefined();
  expect(renderQuantity(d,'{{foo()}}')).toBeUndefined();
  expect(renderQuantity(d,'16')).toBe('+16');
});
it('checks clock carries, including day boundaries',()=>{
  const q='23:50出发，行驶35分钟，何时到达？';
  const d=decide(q,[]);
  expect(checkTurn(d,q,'23:50 + 35分钟 = 00:25',[])).toEqual([]);
  expect(checkTurn(d,q,'23:50 + 35分钟 = 00:15',[])).not.toEqual([]);
});
it('rejects invented attribution or changed cancellation in closed-source writing',()=>{
  const q='把“周五排练取消”写成简讯。';
  expect(checkTurn(decide(q,[]),q,'相关人士称周五改为上课，请按时参加。',[])).toHaveLength(2);
});
it('requires verifiable arithmetic when a verifier wants to change a scalar answer',async()=>{
  const d=decide('假设有17人又来13人，共多少人？只报数字。',[]);
  const tryEdit=(s:string)=>auditReply(d,'31',async()=>s,()=>[],()=>true);
  expect(await tryEdit('FIX 30')).toBe('31');
  expect(await tryEdit('FIX {{19+11}}')).toBe('31');
  expect(await tryEdit('FIX {{17+13}}')).toBe('30');
  expect(await tryEdit('FIX {{17/0}}')).toBe('31');
  expect(renderQuantity(decide('32减18的差值，只要带符号数值。',[]),'14 小时。')).toBe('+14');
});

it('allows equivalent cube names in translations without authorizing extra quantities',()=>{
  const history=[{role:'user' as const,content:'写一个通知，周六练五阶。'},
    {role:'assistant' as const,content:'星期六练习五阶。'}];
  const q='再译成英文。';
  const check=(text:string)=>checkTurn(decide(q,history),q,text,history);
  for(const shape of ['5x5','5×5×5','5 X 5'])expect(check('We practice '+shape+' on Saturday.')).toEqual([]);
  for(const text of ['6x6','5x4','5x5x6','5x5 for 5 hours','15x5'])expect(check('We practice '+text+' on Saturday.').join()).toContain('原文的数字');
});
