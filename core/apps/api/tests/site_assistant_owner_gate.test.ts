import {describe,it,expect,vi} from 'vitest';
import {executeOwned,type TurnExecution} from '../src/utils/site_assistant_turn_execution.js';
import {invalidEquality,restoredPremises,factualBasis,factualIssues} from '../src/utils/site_assistant_factual_basis.js';

describe('execution ownership',()=>{
  const plan:TurnExecution={kind:'read',guide:'use the selected rows',label:'draft',
    rows:['一盒三件，七盒共多少件'],context:{units:3,count:7}};
  const runtime=()=>({deep:true,presentation:{},inspect:vi.fn(()=>[]),
    verify:vi.fn(async()=>true),read:vi.fn(async(_guide:string,_c:unknown)=>'3×7=10件')});
  it('checks both passes without feeding a failed draft back as evidence',async()=>{
    const r=runtime();
    expect(await executeOwned(plan,r)).toMatchObject({state:'rejected'});
    expect(r.read).toHaveBeenCalledTimes(2);
    expect(r.inspect).toHaveBeenCalledTimes(2);
    expect(r.read.mock.calls[1][1]).toBe(plan.context);
    expect(r.read.mock.calls[1][0]).not.toContain('10件');
  });
  it('only transfers discovery before candidate validation',async()=>{
    const r=runtime();
    r.read.mockResolvedValueOnce('NEED_TOOLS');
    expect(await executeOwned(plan,r)).toEqual({state:'lookup'});
    r.read.mockResolvedValueOnce('3×7=17件').mockResolvedValueOnce('NEED_TOOLS');
    expect(await executeOwned(plan,r)).toMatchObject({state:'rejected'});
    expect(r.read).toHaveBeenCalledTimes(3);
  });
  it('cannot replace a proof after negative reasoning',async()=>{
    const r=runtime();
    r.verify.mockResolvedValueOnce(false);
    expect(await executeOwned({...plan,kind:'proof',answer:'21件'},r)).toMatchObject({state:'rejected'});
    expect(r.read).not.toHaveBeenCalled();
    expect(r.verify).toHaveBeenCalledTimes(1);
  });
  it('checks equalities and units without inferring a conversion or rewriting a quotation',()=>{
    expect(invalidEquality('9÷12=70%')).toBe(true);
    expect(invalidEquality('9÷12=75%')).toBe(false);
    expect(invalidEquality('0.2+0.1=0.3')).toBe(false);
    expect(invalidEquality('约为 3÷8=38%')).toBe(false);
    expect(invalidEquality('“6×5=31”是错误算式。')).toBe(false);
  });
  it('restores the observed state even without numeric fields',()=>{
    const base='观众反馈音响有杂音，原因确定吗';
    const rows=[base,'假如这期间下雨了呢','撤回假设，能确定什么'];
    expect(restoredPremises(rows)).toEqual([base,rows[2]]);
    expect(restoredPremises([...rows.slice(0,2),'比较两种情况'])).toBeUndefined();
    expect(restoredPremises([base,'实际确认下雨了',rows[2]])).toBeUndefined();
  });
  it('binds independent mechanical evidence and avoids irrelevant geometry for prose',()=>{
    expect(factualBasis(['六阶有多少个色格'])?.join()).toContain('216');
    expect(factualBasis(['写通知介绍三阶十字'])).toBeUndefined();
    expect(factualIssues(['蓝色小花怎么摆'],'蓝色小花围在蓝色中心。')).not.toEqual([]);
    expect(factualIssues(['蓝色小花怎么摆'],'蓝色小花围在对色中心。')).toEqual([]);
  });
});

import {observationBasis,outerFaceRelation} from '../src/utils/site_assistant_cube_evidence.js';
import {resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {podiumIntent} from '../src/utils/site_assistant_meet.js';
import {advanceResourceRead} from '@cuberoot/shared/site-assistant';

describe('one read or calculation branch across presentation changes',()=>{
  it('checks relative face membership against all oriented pairs',()=>{
    const opposites=['RL','UD','FB'];
    for(const a of 'UDRLFB')for(const b of 'UDRLFB'){
      const result=outerFaceRelation(['持方不变时'+a+'和'+b+'面有共同块吗']);
      if(a===b)expect(result).toBeUndefined();
      else expect(result?.adjacent).toBe(!opposites.some(x=>x.includes(a)&&x.includes(b)));
    }
    expect(outerFaceRelation(['两个面R和L能交换吗','换成D和R，先后有影响吗','有共同块吗'])?.pair).toBe('DR');
    expect(outerFaceRelation(['两个面R和L能交换吗','改做F呢'])).toBeUndefined();
    expect(observationBasis(['正对左面观察L','动作加一个撇'])?.front).toBe('逆时针');
  });
  it('keeps a complete measurement dependency but rejects a change of domain',()=>{
    const history=[{role:'user' as const,content:'魔方社有36箱，发出8箱，还剩多少箱？'},
      {role:'assistant' as const,content:'28箱。'}];
    expect(resolveDialogue('若又调入4箱呢',history).authority.rows()).toHaveLength(2);
    expect(resolveDialogue('换个话题，四阶冠军是谁',history).authority.rows()).toHaveLength(1);
  });
  it('reconstructs ordered decimal operands and checks the change',()=>{
    const a=resolveAo5('训练计时是8.21、8.34、9.19、7.15、8.93，计算去头尾平均',[],'zh');
    expect(a?.scope.inputs).toHaveLength(5);
    const b=resolveAo5('将第4项修改为8.00秒，平均变了吗',[],'zh',a?.scope);
    expect(b?.scope.inputs[3]).toBe('8.00');
    expect(b?.answer).toContain('平均不变');
    expect(a?.scope.inputs[3]).toBe('7.15');
    expect(resolveAo5('修改第3把和第2把为5秒',[],'zh',a?.scope)).toBeUndefined();
  });
  it('does not authorize a read based on unknown owner or a mutation',()=>{
    const selection=advanceResourceRead('查一下本人领到的证书');
    expect(selection?.path).toBe('/v1/platform/me/certificates');
    expect(advanceResourceRead('这份证书上持证人的姓名',selection)?.detail).toBe('持有人');
    for(const input of ['查另一位同学的证书','取消证书','帮我修改签发状态','删除我的证书'])
      expect(advanceResourceRead(input,selection)).toBeUndefined();
  });
  it('accepts reordered projections without accepting additional filters',()=>{
    const prior={kind:'podium',id:'Example2022',event:'333',limit:3} as const;
    expect(podiumIntent('该届比赛的五阶第一名和成绩',prior)).toMatchObject({id:prior.id,event:'555',limit:1});
    expect(podiumIntent('二阶决赛只看冠军成绩',prior)).toMatchObject({id:prior.id,event:'222',limit:1});
    expect(podiumIntent('苏州春季公开赛三阶冠军',prior)).toMatchObject({named:{name:'苏州春季公开赛'}});
    expect(podiumIntent('该届比赛女子五阶第一名和成绩',prior)).toBeUndefined();
  });
  it('rejects an inconsistent verdict without confusing two metrics',()=>{
    const rows=['两次平均值相同吗'];
    expect(factualIssues(rows,'不同。两次平均值都为7，平均值没变。')).not.toEqual([]);
    expect(factualIssues(rows,'相同。平均值不变，但极差变了。')).toEqual([]);
  });
});

describe('scope-safe independent validation',()=>{
  it('checks a bare verdict against original and edited samples, including tied values',()=>{
    const base='数据为2、4、4、8、12，平均数是多少';
    const same=[base,'把第5项改成18','中位数和原始值相同吗'];
    expect(factualIssues(same,'不相同。')).not.toEqual([]);
    expect(factualIssues(same,'相同。')).toEqual([]);
    expect(factualIssues([...same.slice(0,2),'平均数和原来一样吗'],'一样。')).not.toEqual([]);
    expect(factualIssues([base,'不要改变第二项，假如重新排序','平均数和原来一样吗'],'不一样。')).toEqual([]);
    expect(factualBasis(same)?.join()).toContain('2、4、4、8、18');
  });
  it('does not attach an unrelated scene to a mechanical comparison',()=>{
    expect(outerFaceRelation(['帮我分析数据','保持持方，R和B面是否相邻'])).toBeUndefined();
    expect(outerFaceRelation(['保持持方，R和B面是否相邻','另问，交换的顺序重要吗'])).toBeUndefined();
  });
});

import {conceptualEvidence} from '../src/utils/site_assistant_cube_facts.js';
it('shares a closed mechanical reference without stealing lookups or concrete move requests',()=>{
  const first='魔方中怎样理解逆操作';
  const next='两个外层不相交呢';
  expect(conceptualEvidence(['前面在谈天气',first,next])?.rows).toEqual([first,next]);
  expect(conceptualEvidence([first,'魔方逆操作的官方资料链接'])).toBeUndefined();
  expect(conceptualEvidence([first,'请把手顺 R U 求逆'])).toBeUndefined();
  expect(conceptualEvidence([first,'切换到数学',next])).toBeUndefined();
});

import {singleExercise,executionIssues} from '../src/utils/site_assistant_turn_execution.js';
it('uses a single bounded exercise without treating a multi-day plan or an account lookup as a drill',()=>{
  const root='想练习慢拧，给个两分钟的练法';
  const history=[{role:'user' as const,content:root},{role:'assistant' as const,content:'缓慢转动一层，检查每次有没有对齐。'}];
  expect(singleExercise([root],[])?.kind).toBe('read');
  expect(singleExercise([root,'改成不用计时呢'],history)?.context).toMatchObject({previous:history[1].content});
  expect(singleExercise([root,'改成不用计时呢'],[])).toBeUndefined();
  expect(singleExercise([root,'我上次练习的成绩呢'],history)).toBeUndefined();
  expect(singleExercise([root+'，每天增加一组'],[])).toBeUndefined();
});
it('rejects answering only about superseded operands while allowing a correct contrast',()=>{
  const plan:TurnExecution={kind:'read',guide:'',context:{},label:'outerFaceRelation',
    rows:['固定持方，R和L是否相邻','改成R和D还满足吗','两个面有共同块吗']};
  const checks={inspect:()=>[],presentation:{}};
  expect(executionIssues(plan,'R和L没有共同块。',checks)).not.toEqual([]);
  expect(executionIssues(plan,'R和D有共同块。R和L没有共同块。',checks)).toEqual([]);
});

import {activePremiseRead} from '../src/utils/site_assistant_factual_basis.js';
it('consumes a rollback once and preserves the application question and audit trail',()=>{
  const base='样本共20次，能说明每次都成功吗';
  const rows=[base,'假设最快那次成功了','撤回最快那条，能确认什么'];
  expect(activePremiseRead(rows)).toEqual({rows:[base,rows[2]],prior:[base],question:'能确认什么'});
  expect(activePremiseRead([...rows,'举一个例子'])?.prior).toEqual([base,'能确认什么']);
  expect(activePremiseRead([...rows,'换个话题，写个通知'])).toBeUndefined();
  expect(singleExercise(['我在游戏里转动视角有卡顿，给个训练动作'],[])).toBeUndefined();
});

import {learningFrame} from '../src/utils/site_assistant_learning_frame.js';
it('keeps operational sequencing independent of measurement design',()=>{
  expect(learningFrame(['比较这两段手顺的先后顺序']).guide).not.toMatch(/实验变量|热身/);
  expect(learningFrame(['先用甲再用乙，比较两种方案的用时']).guide).toContain('顺序效应');
});

import {cubeFacts} from '../src/utils/site_assistant_cube_facts.js';
it('limits method evidence to the resolved stage unless the task asks about the whole method',()=>{
  const frame=cubeFacts('三阶十字怎么检查侧色？',[]);
  expect(frame?.facts.join()).toContain('中心');
  expect(frame?.facts.join()).not.toMatch(/PLL|OLL/);
});

import {outerLayerProof} from '../src/utils/site_assistant_cube_evidence.js';
it('binds verified incidence and order across all face permutations without swallowing extra objectives',async()=>{
  for(const a of 'UDRLFB')for(const b of 'UDRLFB'){
    if(a===b)continue;
    const question='固定持方，'+a+'与'+b+'面有共同块吗';
    const rows=[question];
    const relation=outerFaceRelation(rows)!;
    const proof=await outerLayerProof(rows,relation);
    expect(proof?.state.commutes).toBe(!relation.adjacent);
    expect(proof?.state.corners.length).toBe(relation.adjacent?2:0);
    expect(proof?.state.edge?.includes(a)??false).toBe(relation.adjacent);
    expect(await outerLayerProof([question+'，再举三个例子'],relation)).toBeUndefined();
  }
});
