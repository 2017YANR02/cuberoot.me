import {localImplication} from '../src/utils/site_assistant_branch_execution.js';
import {expect,it} from 'vitest';
import {resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';
import {bindExecution} from '../src/utils/site_assistant_turn_execution.js';
import {activeTranscript,completedTransition,taskJournal} from '../src/utils/site_assistant_semantic_state.js';
import {semanticPolicy} from '../src/utils/site_assistant_semantic_plan.js';
import {understandTurn} from '../src/utils/site_assistant_contract.js';
import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {invalidMoveRelation} from '../src/utils/site_assistant_cube_evidence.js';
import {inverseMoveAnswer} from '../src/utils/site_assistant_moves.js';
import {executionSnapshot,claimPlan} from '../src/utils/site_assistant_execution_snapshot.js';
import {cubeFacts,methodEvidence,motionProjection} from '../src/utils/site_assistant_cube_facts.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {advanceResourceRead} from '@cuberoot/shared/site-assistant';
import {axisState} from '../src/utils/site_assistant_notation_reading.js';

const pair=(content:string)=>[{role:'user' as const,content},{role:'assistant' as const,content:'已记录'}];
it('selects one scope for a writer and its retry without rebuilding a wider parent',()=>{
  const prior=['仓库有32件，用掉7件，剩多少','假设再用掉9件呢'];
  const question='回到实际情况，改成用掉8件，剩多少';
  const {authority}=resolveDialogue(question,prior.flatMap(pair));
  const rows=[...prior,question];
  const view=authority.scopeFor(rows);
  expect(authority.scopeFor([...rows])).toBe(view);
  expect(authority.scopeFor([question]).history).toEqual([]);
  expect(authority.scopeFor([question]).snapshot.events).toHaveLength(1);
  const result=bindExecution({rows,kind:'read',guide:'',label:'inference',
    context:{advisory:true,prior,question}},authority);
  expect(result.context).toHaveProperty('events');
  expect(JSON.stringify(result.context)).not.toContain('9件');
  expect(result.rows).toEqual(rows);
});

it('retains a checked branch when the owner changes but does not delegate executor edits',()=>{
  const history=[...pair('已结束的另一项任务'),...pair('甲组有14人')];
  const question='又来了6人呢';
  const rows=['甲组有14人',question];
  const policy=semanticPolicy({intent:'unknown',level:'fallback',basis:'fallback'},understandTurn(question),true);
  expect(policy.owner).toBe('executor');
  expect(taskJournal(history,question,rows,policy)).toBeUndefined();
  const journal=completedTransition(history,rows,policy);
  expect(journal).toHaveLength(2);
  expect(activeTranscript([...history,...pair(question)],'其中一半呢',journal)).toEqual([...history.slice(2),...pair(question)]);
  expect(completedTransition(history,rows,{...policy,owner:'grounded'})).toBeUndefined();
  expect(completedTransition(history,rows,{...policy,owner:'clarify'})).toBeUndefined();
});

it('binds page data only inside the current request and preserves evidence boundaries',()=>{
  const question='我的课时任务';
  const input={question,lang:'zh' as const,history:[],timeZone:'Asia/Shanghai',dataRequest:{question}};
  expect(interpretAssistantTask(input).data?.kind).toBe('resource');
  for(const extra of [{hasImages:true},{explicitContext:true},{instructions:[question,'其他任务']}]){
    expect(interpretAssistantTask({...input,...extra}).data).toBeUndefined();
  }
});

it('independently checks the entire permutation for equivalent and inequivalent sequences',async()=>{
  const task=['对比普通三阶魔方的手顺'];
  for(const [left,right,same] of [["U D","D U",true],["R U","U R",false],["RF2F2","R",true],["B L2","L2 B",false]] as const){
    expect(await invalidMoveRelation(task,left+' = '+right)).toBe(!same);
    expect(await invalidMoveRelation(task,left+' ≠ '+right)).toBe(same);
  }
  expect(await invalidMoveRelation(task,'假设 R U = U R')).toBe(false);
  expect(await invalidMoveRelation(['代数公式'],'F = U')).toBe(false);
});

it('gives independent checks a defensive copy without cloning the semantic reader function',()=>{
  const question='写一段通知，周六上午在体育馆集合，限十名。';
  const {authority}=resolveDialogue(question,[]);
  const frame=authority.analysisFor([question]);
  expect(frame.semantic?.rows()).toEqual([question]);
  frame.semantic?.roles.splice(0);
  expect(authority.analysisFor([question]).semantic?.roles).toHaveLength(1);
});

it('binds inversion to the complete operand independently of the noun, number of turns and order',async()=>{
  const signal=new AbortController().signal;
  for(const noun of ['公式','手顺','序列','算法','转法','动作']){
    for(const request of ['给我这段'+noun+'的逆','求逆'+noun,'这套'+noun+'的逆手顺是什么','给下面这串'+noun+'取逆']){
      const result=await inverseMoveAnswer(request+"：D2 F B' U R2 L'",'zh',signal);
      expect(result?.answer,request).toContain("L R2 U' B F' D2");
    }
  }
  for(const request of ['别取逆','比较两条手顺','判断逆手顺是否正确','求逆和左右镜像','求逆序列的复原周期','逆公式加上手法讲解']){
    expect(await inverseMoveAnswer(request+"：R U D F2",'zh',signal),request).toBeUndefined();
  }
});

it('does not promote an earlier supposition when the delivery medium changes',()=>{
  const frame=claimPlan(executionSnapshot(['原本有十五个空位','假如又增加五个位置呢','写一封信，只陈述已经发生的事']));
  expect(frame.guide).toContain('第2轮包含假设');
  expect(frame.guide).not.toContain('五个位置');
});
it('does not mix inventories when selecting the support of a layer permutation',()=>{
  const frame=cubeFacts('转动三阶魔方的右面，有多少个角块换位？',[]);
  expect(frame?.facts.join('')).toContain('4、4、0');
  expect(frame?.facts.join('')).not.toContain('二阶');
});

it('keeps exact attempt indices and untouched samples invariant across successive edits',()=>{
  for(const prefix of ['求Ao5','练了五次，求去头尾平均','五把，算Ao5']){
    const first=resolveAo5(prefix+'：10.72、12.55、9.65、8.22、11.21',[],'zh');
    expect(first?.scope.original).toEqual(['10.72','12.55','9.65','8.22','11.21']);
    let scope=first?.scope;
    for(let i=1;i<=5;i++){
      const old=scope;
      const next=resolveAo5('更正第'+i+'次到9.1'+i+'秒，其余不变，重算',[],'zh',old);
      scope=next?.scope;
      expect(scope?.original).toEqual(first?.scope.inputs);
      expect(scope?.inputs).toEqual(old?.inputs.map((x,p)=>p===i-1?'9.1'+i:x));
    }
  }
});
it('does not consume partial series, extra metrics, filters or penalties as a complete unpenalized round',()=>{
  for(const q of ['不算Ao5，1、2、3、4、5','求Ao5：1、2、3、4、5、6','求Ao5：1、2、3、4、5，第三把+2，解释判罚和排名'])
    expect(resolveAo5(q,[],'zh')?.scope.inputs).not.toEqual(['1','2','3','4','5']);
});
it('scopes properties to compatible personal subjects only, preserving unknown filters',()=>{
  for(const [subject,detail,expected] of [['证书','持证人','持有人'],['课时任务','达标次数','达标次数'],['隐私授权','授权用途','授权用途']]){
    const plan=advanceResourceRead('帮忙查看我的'+subject);
    expect(plan?.path).toMatch(/^\/v1\/platform\/me\//);
    expect(advanceResourceRead('上面写的'+detail+'呢',plan)?.detail).toBe(expected);
    for(const extra of ['别查','前年','别人','删除','老师','上个月','假如','帮我翻译']){
      expect(advanceResourceRead(extra+'的'+subject+'有多少')).toBeUndefined();
    }
  }
});

it('resolves a vertical observer independently of the physical turn',()=>{
  for(const move of ['U','D',"U'","D'"]){
    const fromAbove=axisState([move,'从顶面向下看']);
    const fromBelow=axisState([move,'在底下仰视']);
    expect(fromAbove?.net).toEqual(move);
    expect(fromBelow?.net).toEqual(move);
    expect(fromBelow?.apparent).not.toBe(fromAbove?.apparent);
  }
});

it('uses shared stage references without treating method names as claims or inheriting unrelated objects',()=>{
  expect(methodEvidence(['讲一下 ZBLL'])?.join('')).toContain('棱块已经定向');
  expect(methodEvidence(['桥式','第一块多大','第二块怎么摆'])?.join('')).toMatch(/2个底角、3条棱及1个侧中心/);
  expect(methodEvidence(['层先法的小花和十字有何区别'])?.join('')).toContain('对色中心');
  for(const next of ['新问题，第二块是什么','改写这封邮件','如何选择涂料底色','求平均','打开训练链接','二阶角块有几个']){
    expect(methodEvidence(['桥式',next])).toBeUndefined();
  }
  expect(methodEvidence(['F2L','第二天的训练','入槽是什么意思'])).toBeUndefined();
  expect(methodEvidence(['桥式','PLL 做什么'])?.join('')).not.toContain('桥式');
});

it('reduces a repeated single permutation modulo four without assuming an initial solved state',()=>{
  for(const f of 'URFDLB')for(const suffix of ['',"'","2","2'"])for(let power=1;power<=9;power++){
    const plan=motionProjection('连续做'+power+'次'+f+suffix+'等价于什么',[]);
    const delta=suffix.includes('2')?2:suffix?-1:1;
    expect(plan?.context.state.offset).toBe((power*delta+12)%4);
  }
  for(const q of ['再做四次R相当于什么','比较四次R和两次U','做两次R还要什么手法','不做两次U相当于什么'])
    expect(motionProjection(q,[])).toBeUndefined();
});

it('does not assume an implication that the user is asking to verify',()=>{
  expect(localImplication(['是否只要提交就能通过吗'])).toBe(false);
  expect(localImplication(['已知只要提交就通过，能推出逆命题吗'])).toBe(true);
});

it('preserves the committed power in follow-up explanations without a second solver',async()=>{
  const {answerSiteQuestion}=await import('../src/utils/site_assistant.js');
  const config={key:'local-fixture',baseUrl:'https://api.deepseek.com',model:'deepseek-flash'};
  const history=[{role:'user',content:"把B连做三次和只做一次B'的最终状态比较一下"},{role:'assistant',content:'两者净效果相同。'},{role:'user',content:'反过来连做三次B等价哪步'},{role:'assistant',content:"相当于 B'。"},
    {role:'user',content:"要是换成做四次B'呢"},{role:'assistant',content:'净转角为零。'}];
  let calls=0;
  const fetcher:typeof fetch=async()=>{
    calls++;
    return Response.json({id:'fixture',created:1,model:config.model,
      choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content:'不确定'}}],
      usage:{prompt_tokens:90,completion_tokens:10}});
  };
  const q='只讲最后这个为什么';
  expect(motionProjection(q,history)?.context.state.offset).toBe(0);
  const {assistantAnswerContext}=await import('../src/utils/site_assistant_context.js');
  const first=await answerSiteQuestion(history[4].content,'zh',config,AbortSignal.timeout(4500),fetcher,
    history.slice(0,4),undefined,undefined,'UTC',[],'fast');
  history[5].content=first.answer;
  const answer=await answerSiteQuestion(q,'zh',config,AbortSignal.timeout(4500),fetcher,history,undefined,undefined,'UTC',[],'fast',{},assistantAnswerContext(first));
  expect(answer.answer).toContain('-360°');
  expect(calls).toBe(0);
});
