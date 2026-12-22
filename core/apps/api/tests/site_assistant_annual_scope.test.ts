import {describe,expect,it,vi} from 'vitest';
import {performanceAnswer} from '../src/utils/site_assistant_performance.js';
import {thresholdRequest,revisePair,type AnnualState,type AnnualAttempts} from '../src/utils/site_assistant_annual_scope.js';
import {missingAssistantRequirements} from '../src/utils/site_assistant_answer_check.js';
import type {QueryRunner} from '../src/db/connection.js';

const lookup=async(id:string)=>[{wcaId:id,name:id,country:'CN',match:'id' as const}];
const today='2026-12-15';
const previous:AnnualAttempts={kind:'annual-attempts',year:2025,cutoff:300,boundary:'inclusive'};

describe('annual statistics and private follow-up scope',()=>{
  it('uses an exact inclusive bound without counting missing attempts as zero',async()=>{
    const calls:unknown[][]=[];
    const run:QueryRunner=async<T>(_sql:string,params:unknown[]=[])=>{calls.push(params);return [{n:null}] as T[];};
    const state:AnnualState={previous};
    const reply=await performanceAnswer('只改门槛到3.10秒',[],today,lookup,run,undefined,state);
    expect(state.next).toEqual({...previous,cutoff:310});
    expect(calls).toEqual([['2025-01-01','2026-01-01',311,311]]);
    expect(reply?.answer).toContain('尚未取得');
    expect(reply?.answer).not.toContain('共有 0');
  });

  it('asks about the boundary before a query and accepts the option and a typed reply',async()=>{
    const run=vi.fn();
    const state:AnnualState={};
    const choice=await performanceAnswer('今年三阶单次3秒以内有多少把？',[],today,lookup,run,undefined,state);
    expect(run).not.toHaveBeenCalled();
    expect(choice?.clarificationOptions?.map(o=>o.label)).toEqual(['低于 3 秒','不超过 3 秒']);
    for(const [i,op] of ['strict','inclusive'].entries()){
      const answer=choice!.clarificationOptions![i].reply!;
      for(const q of [answer,i?'第二项':'第一项',i?'算上':'不含等号']){
        expect(thresholdRequest(q,[],state.next)).toMatchObject({seconds:'3',boundary:op});
      }
    }
  });

  it('changes one slot at a time across long conversations without parsing assistant prose',()=>{
    for(const boundary of ['inclusive','strict'] as const) {
      for(const cutoff of [1,99,100,299,300,301,305,420,999,1234]) {
        for(let year=2004;year<=2028;year++) {
          const scope={...previous,boundary,year,cutoff};
          expect(thresholdRequest('那去年呢？',[],scope)).toEqual({seconds:String(cutoff/100),period:'去年',boundary});
          expect(thresholdRequest('门槛调到'+(cutoff+1)/100+'秒，其他不变',[],scope)).toEqual({seconds:String((cutoff+1)/100),period:year+'年',boundary});
        }
      }
    }
  });
  it.each(['只看上海','那中国去年呢？','改为大于3秒','三阶平均呢？','上海有多少人？','看2024年和2025年',
    '我今年有多少个sub3','那去年四阶呢','今年不超过3秒还要列出名字','今年三阶比赛费用低于3元有几个','不要算上等号','再算一遍'])(
    'does not carry global scope into %s',q=>expect(thresholdRequest(q,[],previous)).toBeUndefined());

  it('retains identity, direction, year and requested columns independently',()=>{
    const pair={kind:'annual-pair' as const,year:2025,ids:['2011TEST91','2011TEST92'] as [string,string],view:'both' as const};
    expect(revisePair('交换两人的顺序',pair)).toEqual({request:'对比2025年2011TEST92和2011TEST91的三阶平均',view:'both'});
    expect(revisePair('谁更稳定？',pair)?.view).toBe('stability');
    expect(revisePair('换成去年，另外比一下三阶单次',pair)).toBeUndefined();
  });

  it('compares only the named year, keeps DNF out and declines a one-round stability verdict',async()=>{
    const ids=['2011TEST91','2011TEST92'];
    const ask=(last:number)=>performanceAnswer('对比今年'+ids.join('和')+'的三阶平均，谁更快、更稳定？',[],today,lookup,async()=>[],async url=>{
      const wcaId=new URL(url).searchParams.get('wcaId')!;
      return {wcaId,results:[...(wcaId===ids[0]?[400,600]:[450,last]),-1,0].map(average=>({average,date:'2026-01-01',event_id:'333'}))
        .concat([{average:300,date:'2025-01-01',event_id:'333'}])};
    });
    const result=await ask(460);
    expect(result?.answer).toContain(ids[0]+'的年度最佳平均快 0.50 秒');
    expect(result?.answer).toContain(ids[1]+'更稳定');
    expect(result?.artifacts?.[0]).toMatchObject({rows:[[ids[0],'4.00','2','1.000'],[ids[1],'4.50','2','0.050']]});
    expect((await ask(-2))?.answer).toContain('不足以比较稳定性');
  });
});

it('does not accept placeholders or citation numbers as answers',()=>{
  const items=['谁更快？','差几秒？'];
  expect(missingAssistantRequirements(items,'1. 甲更快。\n2. 正在查询。 [[result:333]]')).toEqual([2]);
  expect(missingAssistantRequirements(items,'1. 甲更快。\n2. 差距见资料。 [[result:333]]')).toEqual([2]);
  expect(missingAssistantRequirements(items,'1. 甲更快。\n2. 差 0.25 秒。')).toEqual([]);
});

it('supports Chinese second units without splitting multi-digit numerals',()=>{
  expect(thresholdRequest('今年三阶单次三秒以内有多少把？',[])).toEqual({period:'今年',seconds:'3',boundary:'ask'});
  expect(thresholdRequest('去年3×3×3低于两秒有几次？',[])).toEqual({period:'去年',seconds:'2',boundary:'strict'});
  expect(thresholdRequest('今年三阶单次低于三十秒有几次？',[])).toBeUndefined();
});

it('switches from attempts to distinct people without losing the exact cutoff',()=>{
  expect(thresholdRequest('有多少人？',[],previous)).toEqual({
    period:'2025年',seconds:'3',boundary:'inclusive',measures:['people'],
  });
  for(const extra of ['还要列出名字','外国选手有几位','男选手有几位','分项目统计','在南京的有几场'])
    expect(thresholdRequest('今年三阶sub3有多少人，'+extra,[],previous)).toBeUndefined();
});

it('keeps the requested units across clarification and rejects incomplete published identities',async()=>{
  const noLocal:QueryRunner=async()=>[];
  const page={event:'333',type:'single',year:2025,page:1,country:'',month:0,q:'',gender:'all',size:100,total:2,
    rows:[1,2].map(rank=>({rank,value:270,attempts:[270,300,-1],compDate:'2025-06-01',wcaId:'2011TEST91',compId:'Open'+rank}))};
  const prompt=await performanceAnswer('三阶3秒以内有多少人、几场比赛？',[],today,lookup,noLocal);
  const state:AnnualState={};
  const second=await performanceAnswer('去年',[{role:'assistant',content:prompt!.answer}],today,lookup,noLocal,undefined,state);
  expect(second?.clarificationOptions).toHaveLength(2);
  for(const q of ['第二项',second!.clarificationOptions![1].reply!]){
    const result=await performanceAnswer(q,[],today,lookup,noLocal,async()=>page,{previous:state.next});
    expect(result?.answer).toContain('不超过 3 秒的共有 1 名选手、2 场比赛');
  }
  for(const key of ['compId','wcaId']){
    const result=await performanceAnswer('第二项',[],today,lookup,noLocal,async()=>({
      ...page,rows:page.rows.map(r=>({...r,[key]:''})),
    }),{previous:state.next});
    expect(result?.answer).toContain('暂时无法统计');
  }
});
