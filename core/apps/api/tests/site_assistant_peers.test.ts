import {it,expect,vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant';
import {personDataAnswer,personDataRequest} from '../src/utils/site_assistant_person_data';
import {assistantAnswerContext} from '../src/utils/site_assistant_context';
import {validPersonMisc,peerAnswer} from '@cuberoot/shared/site-assistant';

const id='2019LIUZ14', signal=new AbortController().signal;
const data={wcaId:id,myComps:72,totalMet:3,closest:[
  {wcaId:'2023CAOQ01',name:'Qixian Cao (曹岂娴)',shared:68,iso2:'CN'},
  {wcaId:'2017YANR02',name:'Ruimin Yan (颜瑞民)',shared:62,iso2:'CN'},
  {wcaId:'2019WANY36',name:'Yiheng Wang (王艺衡)',shared:62,iso2:'CN'}],
  distribution:[{shared:62,cubers:2},{shared:68,cubers:1}],
  recordStreak:{current:[],longest:[{compId:'Open2026',name:'Open 2026',date:'2026-07-01'}]}};
const ask=(question:string,read:typeof fetch,ctx?:ReturnType<typeof assistantAnswerContext>)=>
  answerSiteQuestion(question,'zh',null,signal,read,[],id,undefined,'UTC',[],'auto',{viewerUserId:4},ctx);
for(const q of ['我最亲密的魔友是谁？','我最亲密魔友是谁？','我跟谁同场次数最多？','我和谁一起参加的比赛最多？',
 '谁和我一起参加的比赛最多？','我最常碰到的魔友是谁？','我的魔友排行榜','谁和我同场次数最多？','Who have I competed with the most?']){
 it('reads the page once for '+q,async()=>{
   const read=vi.fn(async()=>Response.json(data));
   const a=await ask(q,read);
   expect(a.answer).toContain('曹岂娴');
   expect(a.answer).toContain('68');
   expect(a.artifacts?.[0]).toMatchObject({rows:[['1','曹岂娴','68'],['2','颜瑞民','62'],['2','王艺衡','62']]});
   expect(a.sources[0]).toMatchObject({href:'/wca/persons/'+id+'?tab=misc',read:true});
   expect(read).toHaveBeenCalledTimes(1);
 });
}
it('preserves rank ties on follow-up and re-reads the scoped page',async()=>{
 const first=await ask('我最亲密的魔友是谁？',async()=>Response.json(data));
 const read=vi.fn(async(url:RequestInfo|URL)=>{
  expect(String(url)).toContain('rank=2');
  return Response.json({...data,rank:2,closest:data.closest.slice(1).map(p=>({...p,place:2}))});
 });
 const second=await ask('第二名呢？',read,assistantAnswerContext(first));
 expect(second.answer).toContain('颜瑞民、王艺衡');
 expect(second.answer).toContain('62');
});
it('distinguishes distributions, totals and a real zero streak',async()=>{
 for(const [q,s] of [['我见过多少位魔友？','3 位'],['和我同场62次的魔友有多少人','2 人'],['我连续多少场刷新了个人纪录？','当前连续 0 场']]){
  const a=await ask(q,async()=>Response.json(data));
  expect(a.answer).toContain(s);
 }
});
it('does not invent a zero, substitute other subjects, or return a career total for a year',async()=>{
 for(const broken of [{...data,wcaId:'2023CAOQ01'},{...data,totalMet:2},{...data,closest:[]},{...data,closest:[...data.closest].reverse()}]){
  expect(validPersonMisc(broken,id)).toBe(false);
 }
 const unavailable=await ask('我最亲密的魔友是谁？',async()=>new Response('',{status:403}));
 expect(unavailable.sources[0]?.read).toBe(false);
 expect(unavailable.miscSnapshot?.wcaId).toBe(id);
 expect(unavailable.answer).not.toContain('0');
 const q='我2026年跟谁同场次数最多？';
 const a=await personDataAnswer(q,'zh',id,undefined,async()=>data,signal);
 expect(a?.result.sources[0]?.read).toBe(false);
 expect(a?.result.miscSnapshot).toBeUndefined();
 const b=await personDataAnswer(q,'zh',id,undefined,async()=>({...data,year:2026}),signal);
 expect(b?.result.answer).toContain('2026 年');
});
it('separates personal relationships, binding and published competitors',async()=>{
 for(const q of ['我和谁关系最好？','我的好友列表','桌宠亲密度多少？','怎么认识魔友？'])expect(personDataRequest(q)).toBe(false);
 const read=vi.fn();
 const a=await personDataAnswer('我最亲密的魔友是谁？','zh',undefined,undefined,read,signal);
 expect(a?.result.answer).toContain('绑定');
 expect(read).not.toHaveBeenCalled();
 expect(peerAnswer(data,{metric:'closest'},'en').answer).toContain('Qixian Cao');
});
it('reuses profile region grouping',async()=>{
 const a=await ask('我去过的省份有哪些？',async()=>Response.json({wcaId:id,comps:[
 {id:'A',country_iso2:'CN',city:'Dongguan, Guangdong',start_date:'2025-01-01'},
 {id:'B',country_iso2:'CN',city:'Shenzhen, Guangdong',start_date:'2025-03-01'}]}));
 expect(a.artifacts?.[0]).toMatchObject({rows:[['中国广东','2']]});
});
it('resolves a peer by exact name, then keeps both identities through a year change and comparison',async()=>{
 const other='2019WANY36';
 const read=async(url:string)=>{
  const who=new URL(url).searchParams.get('wcaId')!;
  return {wcaId:who,profile:{person:{wca_id:who,name:who}},comps:[{id:'Meet',name:'Meet',start_date:'2026-03-01'}],
   results:[{event_id:'333',competition_id:'Meet',best:410,average:who===id?520:460}]};
 };
 const find=async()=>[{wcaId:other,name:'王艺衡',country:'China',match:'exact' as const,worldRank:1}];
 const first=await personDataAnswer('我和王艺衡一起参加过哪些比赛？','zh',id,undefined,read,signal,find,2026);
 expect(first?.result.answer).toContain('1 场');
 const second=await personDataAnswer('只看今年的。','zh',id,first?.scope,read,signal,find,2026);
 expect(second?.scope?.year).toBe(2026);
 const third=await personDataAnswer('这些比赛中谁的三阶平均更好？','zh',id,second?.scope,read,signal,find,2026);
 expect(third?.result.answer).toContain(other+' 领先 1 场');
});
it('keeps the metric out of a written name even when 的 is omitted',async()=>{
 const find=vi.fn(async()=>[{wcaId:id,name:'示例选手',country:'CN',match:'exact' as const,worldRank:10}]);
 for(const q of ['请问示例选手最亲密的魔友是谁？','示例选手的最亲密魔友是谁？']){
  const out=await personDataAnswer(q,'zh','2017YANR02',undefined,async()=>data,signal,find);
  expect(find).toHaveBeenLastCalledWith('示例选手');
  expect(out?.result.answer).toContain('曹岂娴');
 }
 const generic=await personDataAnswer('最亲密的魔友是谁？','zh',undefined,undefined,async()=>data,signal,find);
 expect(generic?.result.answer).toContain('哪位选手');
 expect(find).toHaveBeenCalledTimes(2);
});
it('lists the matching bucket, including ties, without naming the leader in a different bucket',async()=>{
  for(const q of ['和我同场62次的是谁？','哪些魔友和我同场参赛62场？']){
    const result=await ask(q,async()=>Response.json(data));
    expect(result.answer).toContain('颜瑞民、王艺衡');
    expect(result.answer).not.toContain('曹岂娴');
    expect(JSON.stringify(result.artifacts)).not.toContain('曹岂娴');
  }
});
it('uses a second ranked window for names outside the profile preview',async()=>{
  const closest=Array.from({length:20},(_,i)=>({wcaId:'2001TEST'+(10+i),name:'First '+i,shared:68}));
  const page={...data,totalMet:22,distribution:[{shared:68,cubers:20},{shared:62,cubers:2}],closest};
  const read=vi.fn(async(url:RequestInfo|URL)=>Response.json(String(url).includes('rank=21')?
    {...page,rank:21,closest:data.closest.slice(1).map(p=>({...p,place:21}))}:page));
  const result=await ask('和我同场62次的选手有哪些？',read);
  expect(result.answer).toContain('颜瑞民、王艺衡');
  expect(read).toHaveBeenCalledTimes(2);
  const partial=await ask('和我同场62次的选手有哪些？',async()=>Response.json(page));
  expect(partial.answer).toContain('2 人');
  expect(partial.answer).toContain('只显示 0 人');
  expect(partial.answer).not.toContain('First');
});
