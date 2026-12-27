import {describe,expect,it} from 'vitest';
import {advanceResourceRead} from '@cuberoot/shared/site-assistant';
import {inferenceBasis,inconsistentBasis,observationPath,adjacentCancellation} from '../src/utils/site_assistant_inference_basis.js';
import {podiumIntent} from '../src/utils/site_assistant_meet.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';

describe('role binding across operations',()=>{
  it('uses a complete first-party read, never guesses the owner or a mutation',()=>{
    for(const owner of ['我的','本人','我个人的']){
      for(const verb of ['帮忙看','查一下','请核对']){
        const state=advanceResourceRead(verb+owner+'课时任务进展如何');
        expect(state?.path).toBe('/v1/platform/me/lesson-tasks');
        for(const [field,detail] of [['每次限时','限时'],['达标次数','达标次数'],['尝试次数','尝试次数']])
          expect(advanceResourceRead('再查一下'+field,state)?.detail).toBe(detail);
      }
    }
    const bound=advanceResourceRead('查我的课程证书');
    for(const q of ['帮我把持证人改成别人','取消签发证书','他拿到什么证书','查看我同桌的课时任务','给我签发证书','不是要查证书','课时任务限时改为30秒','证书状态和持有人两样都要','明天会下雨吗'])
      expect(advanceResourceRead(q,bound),q).toBeUndefined();
  });
  it('keeps placement, host and event distinct',()=>{
    const prior={kind:'podium',id:'ExampleOpen2025',event:'333',limit:1} as const;
    for(const event of ['二阶','四阶'])for(const ref of ['同场','这站','该届','本次比赛']){
      const next=podiumIntent(ref+'换回'+event+'前三名的成绩',prior);
      expect(next).toEqual({id:prior.id,event:event==='二阶'?'222':'444',limit:3});
    }
    for(const bad of ['同场二阶前三十名','同场改成女子二阶冠军','这站只看三阶和四阶冠军','换成东京的二阶冠军'])
      expect(podiumIntent(bad,prior)?.id).not.toBe(prior.id);
  });
  it('edits every presentation slot exactly once without mutating the baseline',()=>{
    const baseline=['12.11','15.31','9.12','8.11','11.08'];
    for(const size of ['五次','五把','五个时间'])for(const metric of ['Ao5','去头尾平均']){
      const first=resolveAo5('训练'+size+'数据是'+baseline.join('、')+'秒，算'+metric,[],'zh')?.scope;
      expect(first?.inputs).toEqual(baseline);
      let scope=first;
      const edited=baseline.slice();
      for(const i of [2,3,0,1,4]){
        edited[i]='7.'+(31+i);
        scope=resolveAo5('本轮第'+(i+1)+'个时间应是'+edited[i]+'秒，更新平均',[],'zh',scope)?.scope;
        expect(scope?.inputs).toEqual(edited);
        expect(scope?.original).toEqual(baseline);
      }
      expect(first?.inputs).toEqual(baseline);
    }
  });
  it('selects inference evidence without converting lookup or method tasks',()=>{
    expect(inferenceBasis(['两班各有十人，甲班逐个都比乙班高，均值谁更大'])?.domain).toBe('order');
    expect(inferenceBasis(['我要找三阶F2L配对练习入口'])).toBeUndefined();
    expect(inconsistentBasis(['三阶F2L一对处理几个块'],'每组包含四个块。')).toBeTruthy();
    expect(observationPath(['只看到打卡记录，能确定具体运动量吗','如果只有照片呢'])).toHaveLength(2);
    expect(observationPath(['只看到打卡记录，能确定具体运动量吗','帮我查最新记录'])).toBeUndefined();
  });
});

it('proves cancellation with full state and declines compound operations',async()=>{
  for(const face of 'UDLRFB'){
    expect((await adjacentCancellation('三阶打乱里相邻的'+face+'和'+face+"'可以抵消吗"))?.context.cancel).toBe(true);
    expect((await adjacentCancellation('手顺中相邻的'+face+'和'+face+'可以删掉吗'))?.context.cancel).toBe(false);
    expect(await adjacentCancellation('手顺中相邻的'+face+'和'+face+"'可以删掉吗，还要做镜像")).toBeUndefined();
  }
});

it('distinguishes a contradictory conclusion from a new conditional',async()=>{
  const {contradictsConclusion}=await import('../src/utils/site_assistant_operand_frame.js');
  expect(contradictsConclusion('不能确认。由此可以确认他获奖。')).toBe(true);
  expect(contradictsConclusion('不能确认。但如果有签收凭据，因此可以确认已投递。')).toBe(false);
});

import {axisTrace} from '../src/utils/site_assistant_axis_trace.js';
import {trialOnly} from '../src/utils/site_assistant_premise_roles.js';

it('projects outer-turn writes separately from observations across axes and resets',async()=>{
  for(const face of 'UDRLFB'){
    const rows=['普通三阶复原后做'+face+'，其他面会改变吗','上面还同色吗'];
    expect((await axisTrace(rows))?.context.residue).toBe(1);
    expect((await axisTrace([...rows,'再做一次'+face+"'会到什么状态"]))?.context.residue).toBe(0);
    expect((await axisTrace([...rows,'从初态只做'+face+'2呢']))?.context.residue).toBe(2);
    expect(await axisTrace([...rows,'如果没执行呢'])).toBeUndefined();
  }
  const rows=['三阶复原后转动前层九十度，后面会被改变吗','再做一次相同动作，等效哪一步','还要同向做几次才回到初态'];
  expect((await axisTrace(rows.slice(0,2)))?.context).toMatchObject({face:'F',residue:2,unsigned:true});
  expect((await axisTrace(rows))?.context.additional).toBe(2);
  expect(await axisTrace(['三阶复原后做R，哪一层改变','再做一次U呢'])).toBeUndefined();
  expect(await axisTrace(['三阶复原后做R，为什么会改变'])).toBeUndefined();
});

it('does not promote hypothetical numbers in a factual report',()=>{
  const rows=['已经抽取17个样品','如果再改成64个样品呢','现在能写进报告的事实是什么'];
  expect(trialOnly(rows)).toEqual(['64']);
  expect(inconsistentBasis(rows,'随后实际抽取了64个。')).toBeTruthy();
  expect(inconsistentBasis(rows,'已抽取17个，64个只是设想。')).toBeUndefined();
  expect(trialOnly([...rows.slice(0,2),'确认实际测了64个',rows[2]])).toEqual([]);
});

import {attachPracticeLinks} from '../src/utils/site_assistant_practice_links.js';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
it('does not turn a target audience or a new sequence into an onboarding goal',()=>{
  for(const question of ['向新手解释三阶的中心为什么固定','换了新手顺也换了魔方，如何判断原因']){
    const answer:AssistantAnswer={answer:'解释内容',sources:[]};
    attachPracticeLinks(answer,question,[],'zh');
    expect(answer.actions).toBeUndefined();
  }
});

it('keeps the reader and simulator on the same viewpoint for every face and alias',async()=>{
  for(const [name,symbol] of Object.entries({左:'L',右:'R',上:'U',下:'D',前:'F',后:'B',顶:'U',底:'D'})){
    const basis=inferenceBasis(['普通三阶从'+name+'面看顺时针九十度怎么记']);
    expect(basis?.facts[0]).toContain('顺时针九十度写 '+symbol+'，');
    const trace=await axisTrace(['三阶复原后转'+name+'面顺时针九十度，其他面会改变吗']);
    expect(trace?.context.face).toBe(symbol);
  }
});

it('shares a bounded user-only chain across changes in comparison metric',async()=>{
  const {resolveDialogue}=await import('../src/utils/site_assistant_turn_authority.js');
  const rows=['只知道昨天的某次测试比今天快，能说昨天每轮都更快吗','能确定昨天整体均值更快吗','要是两天次数相同且逐次都更快呢'];
  const history=rows.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'未必。'}]);
  const scope=resolveDialogue(rows[2],history).authority;
  const view=scope.observationRows();
  expect(view).toEqual(rows);
  view?.pop();
  expect(scope.observationRows()).toEqual(rows);
  for(const question of ['新问题，能确定昨天整体平均更快吗','查一下官方记录','能确定另一组平均更快吗']){
    expect(resolveDialogue(question,history).authority.observationRows()).toBeUndefined();
  }
});
