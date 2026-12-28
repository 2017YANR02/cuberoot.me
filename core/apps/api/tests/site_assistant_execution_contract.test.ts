import {describe,expect,it,vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {activeTranscript,completedTransition,taskJournal} from '../src/utils/site_assistant_semantic_state.js';
import {bindExecution,executeSelected,executionIssues,type TurnExecution} from '../src/utils/site_assistant_turn_execution.js';
import {observedRateCheck,outcomeRateProof} from '../src/utils/site_assistant_observed_rate.js';
import {unsupportedClaims} from '../src/utils/site_assistant_dialogue_frame.js';
import {semanticPolicy} from '../src/utils/site_assistant_semantic_plan.js';
import {understandTurn} from '../src/utils/site_assistant_contract.js';

const policy=semanticPolicy({intent:'unknown',level:'fallback',basis:'fallback'},understandTurn('再加两件呢'));
const pair=(q:string,a='已记录')=>[{role:'user' as const,content:q},{role:'assistant' as const,content:a}];
const history=(...requests:string[])=>requests.flatMap(q=>pair(q));
const config={key:'fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
const response=(content:string)=>Response.json({id:'fixture',created:1,model:config.model,
  choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content}}],
  usage:{prompt_tokens:100,completion_tokens:20}});
const runtime=()=>({read:vi.fn(async (_guide:string,_input:unknown)=> '6件'),deep:false,
  verify:vi.fn(async (_input:unknown)=>true),inspect:vi.fn((_s:string,_rows:string[]):string[]=>[]),presentation:{}});

describe('shared transcript and execution contract',()=>{
  it('retains parent links through rollback and a local continuation without restoring a discarded sibling',()=>{
    const a='货架有40件',b='减去7件',c='回到原始库存',d='再加两件呢',e='再多一件';
    const restore=taskJournal(history(a,b),c,[a,b,c],{...policy,anchor:'original'})!
      .proposal({op:'restore',base:1,answer:'40件'})!;
    const rows=history(a,b,c);
    expect(activeTranscript(rows,d,restore.entries)).toEqual(history(a,c));
    const next=completedTransition(rows,[a,c,d],policy,restore.entries)!;
    expect(next.map(x=>x.base)).toEqual([undefined,1,1,3]);
    expect(activeTranscript(history(a,b,c,d),e,next)).toEqual(history(a,c,d));
    expect(completedTransition(rows,[b,c,d],policy,restore.entries)).toBeUndefined();
    expect(activeTranscript(history(a,'不同的操作',c),d,restore.entries)).toEqual(history(a,'不同的操作',c));
    expect(activeTranscript([...history(a,b),...pair(c,'现有证据未能支持可靠结论，暂时无法确认。')],d,restore.entries)).toHaveLength(6);
  });
  it('uses whole numeric tokens and refuses ambiguous edits even if the resulting total could match',()=>{
    const q='把5改成8';
    for(const [source,expected] of [['50件，卖5件','50件，卖8件'],['50件，卖5件又卖5件',undefined],['50件，卖5.2件',undefined]]){
      const event=taskJournal(history(source!),q,[source!,q],policy)!.proposal({op:'edit',base:1,changes:[[1,'5','8']],answer:'ok'});
      expect(event?.active[0]).toBe(expected);
    }
  });
  it.each(['元','件','张'])('keeps simulations outside a corrected baseline in %s',unit=>{
    const rows=['开始有32'+unit+'，用掉7'+unit+'，还剩多少','假设再用掉9'+unit+'呢','回到实际情况，改成用掉8'+unit+'，还剩多少'];
    const plan=bindExecution({kind:'read',rows,label:'test',guide:'',context:{
      advisory:true,facts:['保留单位'],prior:rows.slice(0,-1),question:rows[2]}});
    expect(plan.context).toHaveProperty('events');
    expect(plan.context).toHaveProperty('facts');
    expect(JSON.stringify(plan.context)).not.toContain('9'+unit);
    expect(plan.rows).toEqual(rows);
    expect(plan.rows).not.toBe(rows);
  });
  it('rejects an invalid generation once, with no prompt cascade or stale draft in the diagnostic',async()=>{
    const calls=runtime(),reject=vi.fn();
    calls.inspect.mockReturnValue(['changed condition']);
    const rows=['先来四个','多两个呢'];
    const result=await executeSelected({kind:'read',label:'example',guide:'',rows,context:{}},{...calls,reject});
    expect(result).toBeUndefined();
    expect(calls.read).toHaveBeenCalledTimes(1);
    expect(calls.inspect).toHaveBeenCalledWith('6件',rows);
    expect(reject).toHaveBeenCalledWith(['changed condition'],'6件');
    expect(calls.verify).not.toHaveBeenCalled();
  });
  it('requires reasoning approval before publishing a deep result and never downgrades after refusal',async()=>{
    const calls=runtime();
    calls.verify.mockResolvedValue(false);
    const proof:TurnExecution={kind:'proof',rows:['剩下几张'],label:'example',answer:'23张',context:{state:[31,8]}};
    expect(await executeSelected(proof,{...calls,deep:true})).toBeUndefined();
    expect(calls.verify).toHaveBeenCalledExactlyOnceWith({state:[31,8],question:'剩下几张',answer:'23张'});
    expect(calls.read).not.toHaveBeenCalled();
    expect((await executeSelected(proof,calls))?.answer).toBe('23张');
  });
  it('applies the same checks to a replacement as to the first draft',()=>{
    const plan:TurnExecution={kind:'read',label:'example',rows:['还能用几件'],guide:'',context:{}};
    expect(executionIssues(plan,'剩下4件。12-5=7件。',runtime())).not.toEqual([]);
    expect(executionIssues(plan,'剩下7件。12-5=7件。',runtime())).toEqual([]);
  });
});

describe('independent population checks',()=>{
  const q='成功四次，DNF两次，DNS两次，实际尝试了几次';
  const first='只按实际尝试算成功率',next='如果DNS也计入分母呢';
  it('recomputes rather than accepting any plausible percentage',()=>{
    const rows=[q,first,next];
    expect(observedRateCheck(rows,'4/8=50%')).toBe(true);
    expect(observedRateCheck(rows,'4/6=50%')).toBe(false);
    expect(observedRateCheck(rows,'4/8=66.67%')).toBe(false);
    expect(unsupportedClaims(rows,'4/8=50%')).toEqual([]);
    expect(unsupportedClaims(rows,'4/8=50%，来自2025年。')).not.toEqual([]);
    expect(unsupportedClaims(['他表现如何'],'成功率50%')).not.toEqual([]);
  });
  it('keeps each denominator, numerals and rounding across a change and a restore',()=>{
    for(let n=1;n<=13;n++){
      const source='成功'+n+'次，DNF三次，DNS两次';
      const rows=[source,first,next,'改回最初的分母'];
      for(const [size,pop] of [[2,n+3],[3,n+5],[4,n+3]]){
        const selected=rows.slice(0,size);
        const proof=outcomeRateProof(selected)!;
        expect(proof.state.population).toEqual(pop);
        expect(observedRateCheck(selected,proof.answer)).toBe(true);
        expect(observedRateCheck(selected,n+'/'+(pop+1))).toBe(false);
      }
    }
  });
  it.each(['fast','auto','deep'] as const)('uses the source counts on the Agent path in %s',async mode=>{
    const fetcher=vi.fn<typeof fetch>(async()=>response('{"valid":true}'));
    const out=await answerSiteQuestion(next,'zh',config,AbortSignal.timeout(4500),fetcher,
      [...pair(q,'6次'),...pair(first,'4/6，约66.67%')],undefined,undefined,'UTC',[],mode);
    expect(out.answer).toContain('4/8');
    expect(out.answer).toContain('50%');
    expect(fetcher).toHaveBeenCalledTimes(mode==='deep'?1:0);
    if(mode==='deep'){
      const req=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
      expect(req.thinking.type).toBe('enabled');
      expect(JSON.stringify(req.messages)).toContain(q);
    }
  });
});

describe('evidence boundaries on open responses',()=>{
  const validate=(rows:string[],answer:string)=>executionIssues(
    {kind:'read',guide:'',context:{},label:'fixture',rows},answer,runtime());
  it('checks the active premise even if both branches give the same answer',()=>{
    const rows=['仓库有40个零件，卖出8个，还剩多少','假设再买4个呢','回到现实，实际补了4个，现在还剩多少'];
    expect(validate(rows,'按试算，剩余36个。')).not.toEqual([]);
    expect(validate(rows,'排除试算，实际为36个。')).toEqual([]);
  });
  it('checks independent headlines and allows distinct subjects, different units and rounding',()=>{
    expect(validate(['本次增加多少秒'],'用时增加0.43秒。复核后，增加0.18秒。')).not.toEqual([]);
    expect(validate(['两项各增加多少'],'甲增加3秒。乙增加5秒。')).toEqual([]);
    expect(validate(['变化如何'],'用时增加1分钟。增加60秒。')).toEqual([]);
    expect(validate(['结果如何'],'增加0.3秒。增加0.33秒。')).toEqual([]);
  });
  it('separates missing evidence from an explained negative answer',()=>{
    expect(validate(['这个推论成立吗'],'现有证据未能支持可靠结论，暂时无法确认。')).not.toEqual([]);
    expect(validate(['这个推论成立吗'],'无法确认，因为样本没有覆盖全部人群。')).toEqual([]);
  });
  it('rejects an observation contradicted by the specified viewing direction',()=>{
    expect(validate(['从后面看 F 是怎样的方向'],"从后面看 F：顺时针。")).not.toEqual([]);
    expect(validate(['从后面看 F 是怎样的方向'],"从后面看 F：逆时针。")).toEqual([]);
  });
  it('retains a comparison scope when both outcomes were requested',()=>{
    expect(validate(['有30张券，已用12张','如果额外使用2张呢','分别报现实和假设的剩余数'],
      '实际剩余18张，按假设剩余16张。')).toEqual([]);
  });
});

describe('recovery on the actual server path',()=>{
  const first='社团预算120元，已经花掉31元，剩多少';
  const trial='假设再买一套教程用16元，结余多少';
  const last='其实没买教程，实际花费改成35元，现在剩多少';
  const invalid='试算条件下，结余为85元。';
  const fixed='实际结余为85元。';
  it.each([true,false])('retains active evidence, never endorses an identical rejection (corrected=%s)',async corrected=>{
    const calls:any[]=[];
    const fetcher=vi.fn<typeof fetch>(async(_input,init)=>{
      const request=JSON.parse(String(init?.body));
      calls.push(request);
      return response(calls.length===1?invalid:JSON.stringify({answer:corrected?fixed:invalid,answerKind:'general',sourceIds:[]}));
    });
    const delivered=await answerSiteQuestion(last,'zh',config,AbortSignal.timeout(4500),fetcher,
      [...pair(first,'89元'),...pair(trial,'73元')],undefined,undefined,'UTC',[],'deep');
    expect(calls).toHaveLength(2);
    expect(calls[0].thinking.type).toBe('enabled');
    const second=JSON.stringify(calls[1].messages);
    expect(second).toContain('35元');
    expect(second).not.toContain(invalid);
    expect(second).not.toContain('16元');
    expect(delivered.answer).not.toBe(invalid);
    if(corrected)expect(delivered.answer).toBe(fixed);
  });
});
