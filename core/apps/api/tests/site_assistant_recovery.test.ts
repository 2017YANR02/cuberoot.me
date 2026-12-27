import {describe,it,expect,vi} from 'vitest';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {dataTurn} from '../src/utils/site_assistant_data_turn.js';
import {resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';
import {bindExecution,executeOwned} from '../src/utils/site_assistant_turn_execution.js';
import {factualIssues} from '../src/utils/site_assistant_factual_basis.js';
import {taskBoundary} from '../src/utils/site_assistant_routing.js';
import {cornerDomain,cornerConflict} from '../src/utils/site_assistant_cube_evidence.js';
import {observedBound,boundProof} from '../src/utils/site_assistant_sample_state.js';
import {contradictsConclusion} from '../src/utils/site_assistant_operand_frame.js';
import {milestoneConflict} from '../src/utils/site_assistant_semantic_roles.js';
import {orderedSample} from '../src/utils/site_assistant_sample_ledger.js';
import {understandTurn} from '../src/utils/site_assistant_contract.js';

describe('complete typed requests',()=>{
  it('keeps cardinality separate from measured operands and owns only complete operations',()=>{
    for(const size of ['5把','五次'])for(const trim of ['剔除最好与最差','去两端','去头尾']){
      const query='计算'+trim+'的'+size+'平均：9.41、7.01、8.22、6.33、12.30秒';
      expect(resolveAo5(query,[],'zh')?.scope?.inputs).toEqual(['9.41','7.01','8.22','6.33','12.30']);
      expect(resolveAo5(query+'，加上第六次11.33秒',[],'zh')).toBeUndefined();
    }
  });
  it('separates a value inquiry from mutation and a proposed claim from a result lookup',()=>{
    const resolve=(question:string)=>dataTurn({question,history:[],year:2026});
    expect(resolve('请问我账号的隐私授权设置成了什么？')).toMatchObject({kind:'resource',plan:{detail:'授权状态'}});
    for(const q of ['请把我账号的隐私授权设成同意','请问别人账号的隐私授权设置成了什么','学校邀请赛没有公布名次，能说他是冠军吗'])expect(resolve(q)).toBeUndefined();
  });
});

it('one effective projection retires a probe even when a previous owner supplied stale hints',()=>{
  const prior=['仓库有32件，用掉7件，剩多少','假设再用掉9件呢'];
  const question='回到实际情况，改成用掉8件，剩多少';
  const {authority}=resolveDialogue(question,prior.flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'已计算'}]));
  const plan=bindExecution({rows:[...prior,question],kind:'read',label:'inference',guide:'',
    context:{advisory:true,prior,question,facts:['还要用掉9件']}},authority);
  expect(plan.rows).toContain(prior[1]);
  expect(plan.activeRows?.join()).toContain('8件');
  expect(plan.activeRows?.join()).not.toContain('9件');
  expect(JSON.stringify(plan.context)).not.toContain('9件');
});

it('checks individual numeric claims even when an arithmetic equality is not shown',()=>{
  for(let i=1;i<=12;i++){
    const rows=[i+'、5、5、17、21的均值和中位数','第一项改为3，现在的极差呢'];
    expect(factualIssues(rows,'原始均值为'+((i+48)/5)+'，当前均值是10.2，中位数为5，极差是18。')).toEqual([]);
    for(const s of ['当前平均值是9.1','总和是50','极差是19','中位数为7'])
      expect(factualIssues(rows,s)).not.toEqual([]);
    expect(factualIssues(rows,'均值为51/5，原话“平均值是8”不对。')).toEqual([]);
  }
});
it('does not amplify empty transports into speculative repair and discovery',async()=>{
  const read=vi.fn(async()=>undefined);
  const decision=await executeOwned({kind:'read',label:'draft',guide:'source',rows:['q'],context:{}},
    {deep:true,presentation:{},verify:async()=>true,inspect:()=>[],read});
  expect(decision.state).toBe('rejected');
  expect(read).toHaveBeenCalledTimes(1);
});

it('keeps numeric references and clears a closed sample on a new explanatory subject',()=>{
  const priorContext={queryScope:{kind:'ao5'},sources:[],observations:[]} as unknown as Parameters<typeof taskBoundary>[0]['priorContext'];
  const turn=(question:string)=>taskBoundary({question,history:[],priorContext},true);
  expect(turn('学习魔方为什么用节拍器')).not.toHaveProperty('priorContext',priorContext);
  for(const q of ['为什么这组训练平均有变化','结合刚才训练解释原因','为什么练习后还是慢','为什么要去掉DNF'])
    expect(turn(q).priorContext).toBe(priorContext);
});

describe('independent evidence constraints',()=>{
  it('derives the remaining colour axis for every adjacent pair, independent of order',()=>{
    const axes=['蓝绿','白黄','红橙'];
    for(const a of axes)for(const b of axes)for(const x of a)for(const y of b){
      if(x===y)continue;
      const rows=['标准角块看到'+x+'色与'+y+'色，能推第三色吗'];
      const remaining=axes.find(k=>k!==a && k!==b);
      expect(cornerDomain(rows)?.possible).toEqual(a===b?[]:[...remaining!]);
      expect(cornerConflict(rows,'第三色可能是'+x)).toBe(true);
      expect(cornerConflict(rows,'不能仅凭两个色面唯一确定')).toBe(false);
    }
    expect(cornerDomain(['自定义角块看到黄绿'])).toBeUndefined();
  });
  it('keeps extremum constraints even when the mean is underdetermined',()=>{
    for(const min of [true,false]){
      const rows=['计时7次，最'+(min?'快':'慢')+'是12秒，求均值'];
      expect(observedBound(rows)).toMatchObject({min,strict:false});
      expect(observedBound([...rows,'还有一次是12秒'])).toMatchObject({strict:false});
      const observation='另有一次为'+(min?14:9)+'秒';
      expect(observedBound([...rows,observation])).toMatchObject({strict:true});
      expect(observedBound([...rows,'如果'+observation])).toBeUndefined();
    }
  });
  it('does not substitute an upstream event for a result',()=>{
    for(const [q,source] of [['报名后怎么知道谁出席','分组名单'],['寄出后能确定已经签收吗','揽收记录'],['申请退款能证明实际到账吗','审批记录']]){
      expect(milestoneConflict([q],'以'+source+'为准。')).toBe(true);
      expect(milestoneConflict([q],source+'不能证明已经完成。')).toBe(false);
    }
    expect(contradictsConclusion('不一样。两个比例都是75%，所以两者相同。')).toBe(true);
    expect(contradictsConclusion('不一样。原先不同，现在两者相同。')).toBe(false);
  });
  it('binds a placement and event in either order but does not drop additional filters',()=>{
    for(const stem of ['这一场','同一届','该赛事','这一次比赛']){
      const prior={kind:'podium' as const,id:'TestOpen2026',event:'333',limit:3 as const};
      for(const body of ['二阶谁是冠军','冠军换成二阶']){
        const request={question:stem+body,prior,history:[],year:2026};
        expect(dataTurn(request)).toMatchObject({kind:'podium',intent:{id:prior.id,event:'222',limit:1}});
        expect(dataTurn({...request,question:request.question+'，只看成年人'})).not.toMatchObject({kind:'podium',intent:{id:prior.id}});
      }
    }
  });
});

describe('closed-scope handoff',()=>{
  it('round-trips scalar projections through the dialogue owner without treating them as public records',()=>{
    for(const metric of ['算术平均','普通平均','没去掉任何成绩的平均','均值']){
      const rows=['用时8、12、10秒，算'+metric,'第一把实际是14秒，算一下修正后的均值','改后中位数也告诉我','把末尾改为4秒，求总和'];
      const history:{role:'user'|'assistant';content:string}[]=[];
      for(const [i,q] of rows.entries()){
        const {authority}=resolveDialogue(q,history);
        expect(authority.rows()).toEqual(rows.slice(0,i+1));
        const result=orderedSample(authority.rows());
        expect(result?.answer).toBe([10,12,12,30][i]+'秒');
        history.push({role:'user',content:q},{role:'assistant',content:result!.answer});
      }
      expect(understandTurn(rows[0]+'，还要查官方排名').requiresEvidence).toBe(true);
      for(const extra of ['，不含第2项','，换算到分钟','，只算第一次','，再加上比赛成绩'])
        expect(orderedSample([rows[0]+extra])).toBeUndefined();
    }
  });
  it('does not misread event anchors as standalone discourse markers',()=>{
    for(const a of ['这次比赛','这一场','同一届比赛','在该赛事中']){
      const prior={kind:'podium' as const,id:'Example2026',event:'444',limit:1 as const};
      const question=a+'二阶前三成绩也列出来';
      expect(dataTurn({question,history:[],year:2026,prior})).toMatchObject({kind:'podium',intent:{id:prior.id,event:'222',limit:3}});
    }
  });
});
it('retains exact method, cardinality and signed changes on an edited sample',()=>{
  const q='计时7、10、10、12、16秒，算术平均';
  expect(orderedSample([q])?.averages).toEqual([{inputs:['7','10','10','12','16'],trimmed:false}]);
  expect(orderedSample([q,'第一把改为12秒','均值比最初的少几秒'])?.answer).toEqual('增加1秒');
  expect(orderedSample([q,'第一把改为12秒','均值比最初的中位数少几秒'])).toBeUndefined();
  expect(orderedSample([q,'第一把改为12秒','均值比最初的少几米'])).toBeUndefined();
  expect(orderedSample(['四次普通训练记录10、15、17，普通均值'])).toBeUndefined();
  expect(orderedSample(['成绩10、15、17、19、23秒，算平均'])).toBeUndefined();
});
it('keeps possible ties distinct from observed strict inequalities',()=>{
  const rows=['测了7把，最快是12秒，能得出平均值吗'];
  expect(factualIssues(rows,'只有一把12秒，均值一定大于12秒。')).not.toEqual([]);
  expect(factualIssues(rows,'不能断定均值一定大于12秒。')).toEqual([]);
  expect(observedBound([...rows,'可能还有一次是14秒吗'])?.strict).toBe(false);
  expect(observedBound([...rows,'另有一次是14秒'])?.strict).toBe(true);
  expect(observedBound([...rows,'另有一次是11秒'])).toBeUndefined();
});
it('retains the lifecycle when verifying a status, without swallowing an actual lookup',()=>{
  for(const [initial,reported,goal] of [
    ['预计参赛45人就代表实际出席人数吗','分组名单也有45人呢','实际出席'],
    ['寄出后能确定全部签收吗','快递已有揽收记录呢','签收'],
  ]){
    const history:{role:'user'|'assistant';content:string}[]=[];
    const questions=[initial,reported,'还需要什么证据才可以确认'+goal,'概括目前已知的信息'];
    for(const q of questions){
      const {authority}=resolveDialogue(q,history);
      expect(authority.rows()).toEqual(questions.slice(0,history.length/2+1));
      history.push({role:'user',content:q},{role:'assistant',content:'材料不足以确定。'});
    }
    expect(understandTurn('查询官方来源，提供证据',reported).requiresEvidence).toBe(true);
    expect(resolveDialogue('换个问题，查询我的课程',history).authority.rows()).toHaveLength(1);
  }
});
it('proves strict inequalities from a witness without assuming a unique extremum',()=>{
  for(const min of [true,false]){
    const root='测了7把，最'+(min?'快':'慢')+'是12秒，均值会是多少';
    const q='另有一次是'+(min?16:9)+'秒，均值和12相比如何';
    expect(boundProof([root,q])?.answer).toContain(min?'严格大于12秒':'严格小于12秒');
    for(const other of [q+'，列出其他可能值',q.replace('12','13'),q.replace('另有','假设有'),'平均值与12秒相比如何'])
      expect(boundProof([root,other])).toBeUndefined();
  }
});
