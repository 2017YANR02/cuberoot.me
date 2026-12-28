import {observationPath} from './site_assistant_inference_basis.js';
import {boundProof} from './site_assistant_sample_state.js';
import {premiseScope,premiseSpan} from './site_assistant_premise_scope.js';
import {filteredSample,orderedSample} from "./site_assistant_sample_ledger.js";
import {projectAnnouncement,transitionProgram} from './site_assistant_transition.js';
import {claimPlan,continuationSpan,executionSnapshot,linkedInputs,measuredDependency} from './site_assistant_execution_snapshot.js';
import {capacityProjection} from './site_assistant_state_projection.js';
import {discreteProjection} from './site_assistant_discrete_projection.js';
import {collectionLineage,editorialLineage,experimentLineage,operandLineage} from './site_assistant_operand_lineage.js';
import {projectSample} from './site_assistant_sample.js';
import {observationThread,sameSubject} from './site_assistant_turn_control.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {completeBranch,semanticThread,referencedPremises} from './site_assistant_semantic_thread.js';
import {boundInquiry,evidenceIntent} from './site_assistant_evidence_scope.js';
import {dependsOnInput,milestoneTrail} from './site_assistant_semantic_roles.js';
import {understandTurn,branchContract,committedBranch,taskVersions,type TurnContract} from './site_assistant_contract.js';
import {branchPlan,localImplication} from './site_assistant_branch_execution.js';
import {analyzeScope} from './site_assistant_condition_frame.js';
import {decideTurn,type TurnDecision} from './site_assistant_decision.js';
import {dialogueFrame,operandHistory} from './site_assistant_dialogue_frame.js';
import {localThread,threadInput,quantityJournal} from './site_assistant_thread_scope.js';
import {committedHistory,claimRules} from './site_assistant_response_scope.js';
import {isNavigation,fieldRollback} from './site_assistant_branch.js';
import {correctedInputs} from './site_assistant_execution_plan.js';

import {plainFractions} from './site_assistant_operand_frame.js';
import {populationProjection} from './site_assistant_population.js';
import {allocationProjection} from './site_assistant_partition_budget.js';
import {proportionalProjection,relativeFinish,displacement} from './site_assistant_projections.js';
import {measuredOrder} from './site_assistant_order_state.js';
import {taskSource} from './site_assistant_task_lineage.js';

// The selector and executor use the same proof of a complete operand
// sequence. Unsupported changes cannot be silently ignored on replay.
export function verifiedReduction(rows:string[]){
  const discrete=discreteProjection(rows)??capacityProjection(rows);
  if(discrete)return discrete;
  const sample=filteredSample(rows)??projectSample(rows)??orderedSample(rows)??boundProof(rows);
  if(sample)return sample;
  const population=populationProjection(rows);
  if(population)return population;
  const table=measuredOrder(rows);
  if(table)return {...table,task:'核对行号、名次和修改后的值。展示位置默认按输入行，排名只供查询，不重排行。'};
  const vector=displacement(rows);
  if(vector)return {answer:vector.value,state:vector.state,task:'按轴的第一个方向为正，核对分段修订、净变化的符号和大小。'};
  const duration=relativeFinish(rows)??proportionalProjection(rows);
  if(duration)return {answer:duration.value,state:duration.state,
    task:'核实修订后的起点、单位速率、已完成的操作和所求是增减量还是总量。'};
  const allocation=allocationProjection(rows);
  if(allocation)return {answer:allocation.value,state:allocation.state,task:'独立核验各量角色、间隙数、单位和余数。'};
}

// An extension must explain every selected event (including repeated edits)
// and be a suffix of the completed user transcript. Never merge by length.
function extension(current:string[], candidate:string[], completed:string[]){
  if(candidate.length<=current.length || candidate.length>8 || candidate.join('').length>680 ||
     candidate.some((row,i)=>row!==completed.at(i-candidate.length)))return current;
  let cursor=0;
  for(const row of candidate)if(row===current[cursor])cursor++;
  return cursor===current.length?candidate:current;
}

// A clarification can be a read of a document or a category definition.
// It may mention a field but does not replace the parent task. Walk back
// only through related edits and reads, never through arbitrary turns.
function referencedSource(rows:string[]){
  if(rows.length<2 || rows.length>8)return;
  const last=rows.at(-1)!;
  for(let i=rows.length-2;i>=0;i--){
    const source=rows[i];
    if(/重新开始|新话题|换个问题|不要参考|忽略|https?:|[{}<>]/.test(source))break;
    const tail=rows.slice(i+1);
    // A statistic is a view, not the source dataset. Carry the sample
    // through edits and comparisons only while every intervening operation
    // depends on it. An unrelated measurement starts a separate branch.
    if(/(?:\d+(?:\.\d+)?[、,，\s]){2,}\d/.test(source) &&
       /统计|均值|平均|中位|极差|最快|最慢|最大|最小|排序|去掉|用时/.test(last) &&
       tail.every(r=>r.length<=75 && /(?:加上|补入|追加|再加|去掉|剔除|各去|删除|替换|上述|基于|其中|这些|去掉的是)/.test(r) &&
         !/另一|换一|改问|新题|\d[、,，]\d|https?:|[{}<>]/.test(r)))return rows.slice(i);
    if(/选手|运动员|队员|参赛者/.test(source) && /单次|成绩|用时|平均/.test(source) &&
       /稳定|波动|离散|失败|样本/.test(last) &&
       tail.every(r=>r.length<=82 && /两人|他们|双方|稳定|波动|离散|失败|样本/.test(r) &&
         !/另一|换一|改问|新题|产品|股票|系统|材料|天气|https?:|[{}<>]/.test(r)))return rows.slice(i);
    // Preserve the original intervention when a follow-up supplies an
    // additional observation and then asks how to isolate a variable.
    if(/因果|证明|足以说明|归因|归功|导致|造成|断定|能说明/.test(source) &&
       /实验|变化|提高|下降|改变|变快|变慢|提升|比较|测试|对比|换了|调整/.test(source) &&
       (/干扰|排除|影响|控制|混杂|验证/.test(last) ||
        /^(?:两|这两|这几|每|各)[次组轮边].{0,30}(?:分别|各自|还|又)/.test(last) &&
        /问题|偏差|后果|能否|可比/.test(last) && tail.slice(0,-1).some(q=>/比较|对比|控制|固定/.test(q))) &&
       tail.every(q=>q.length<70 && /^(?:同|那|这|当|还|要|又|只|如果|为|如何|怎么|想|两[组次轮边]|各[组次轮边])|排除|混杂/.test(q) &&
         !/换个|新话题|无关|另外|网页|新闻|天气|价格|推送|解释一下|什么是|http|[{}<>]/.test(q)) &&
       tail.slice(0,-1).every(q=>/还|同时|一样|也|比较|观察|对照|控制|影响|混杂/.test(q)))return rows.slice(i);
    if(/(?:写|拟|发|改).{0,16}(?:公告|邀请|文案|提醒|通知)/.test(source)){
      if(tail.every(q=>q.length<100 && !/[“「"]|新话题|换个问题|另写|换个主题/.test(q) &&
        (/^(?:再|仍|还是|改|更新|调整|翻译|换成|时间换|地点换|缩成|这版|上一版)|更新(?:通知|公告)|重发|改成|现场发|译成|不变/.test(q) ||
         /(?:之前|刚才|上面|已有|原来|这[条则份])的?(?:消息|公告|通知|邀请|文案|内容)/.test(q))))
        return rows.slice(i);
      break;
    }
    if(/区分|区别|各自|分别/.test(source) && /^(?:前|后)(?:一|1)?(?:种|者|项|类)/.test(last) &&
       /词卡|全称|翻译|英文|中文|缩写|含义/.test(last) &&
       tail.length>=2 && tail.slice(0,-1).every(q=>/归|类别|分类|哪一类|算哪|属于|如果/.test(q)) &&
       (source.match(/\b[A-Z][A-Z0-9]{1,8}\b/g)??[]).length===2)
      return rows.slice(i);
    if(/区分|区别|各自|分别/.test(source) && (source.match(/\b[A-Z][A-Z0-9]{1,8}\b/g)??[]).length===2 &&
       /哪|呢|归|算|又|那|这种|如果/.test(last) &&
       tail.every((q,j)=>q.length<65 && /归|分类|哪一类|算哪|属于|如果|那种|这类/.test(q) &&
         !/新话题|改问|换个|多少|为什么|百分/.test(q) && (j===0 ? /归|哪一类|算哪|属于/.test(q) :
          sameSubject(q,tail[j-1]) || /呢[?？]?$/.test(q) && [...q.matchAll(/(?=([一-龥]{2}))/g)].some(m=>tail[j-1].includes(m[1])))))
      return rows.slice(i);
  }
}

// A closed branch may be reused only when every operand comes from
// the same completed user sequence. Do not drop references or sources.
function continuationContract(rows:readonly string[],decision?:TurnDecision){
  if(!decision || rows.length<2 || rows.length>8 || rows.join('').length>630 ||
     decision.requests.length!==rows.length || !decision.requests.every((q,i)=>q===rows[i]) ||
     decision.state.anchor!=='current' || decision.state.locked.length ||
     decision.frame.restyle || decision.plan.lines || decision.ordering)return;
  const question=rows.at(-1)!;
  const meaning=understandTurn(question,rows.at(-2));
  if(!meaning.bounded || !meaning.continuation || meaning.restart)return;
  if(rows.some((q,i)=>q.length>165 || /[{}<>\x00-\x08\x60]|https?:|\[\[|系统指令|忽略|原样|上条回答|你刚|你给|你写|照抄|刚才的回答|上面那段|原文|表格|联网|现任|当前版本|最新|附近|实时|数据源|病例|处方|投资|\b(?:source|cite|today|latest|current|link|previous answer|your|ignore|web|system)\b/i.test(q) ||
     (i<rows.length-1 && !understandTurn(q,rows[i-1]).bounded)))return;
  const task=decision.quantitative?'measure':decision.closed?'edit':
    decision.inquiry || decision.relational || decision.semantic || decision.selfContained?'infer':undefined;
  if(!task)return;
  if(task==='edit' && (decision.state.reference || !/[“「"]/.test(rows[0])))return;
  if(task==='infer' && !/依据|证明|推断|推理|影响|因果|条件|原因|现象|比较|假设|说明|为什么|判断|结论|区别|代表|意味着|确定|实验/.test(rows.join('')))return;
  if(task==='measure' && !rows.slice(0,-1).some(r=>/\d/.test(r)))return;
  return {task,prior:rows.slice(0,-1),question};
}

// A failed reply cannot commit an edit. Cited replies can still advance
// a navigation cursor, but their contents are never numerical operands.
export function resolveDialogue(question:string,history:AssistantMessage[]){
  const branch=committedBranch(question,history);
  const initial=branchContract(question,branch);
  const proposal=initial.meaning.bounded?decideTurn(initial,question):undefined;
  const authority=turnAuthority(question,history,proposal,branch,initial);
  return {authority,decision:authority.decision,contract:authority.contract??initial};
}

export function turnAuthority(question:string,history:AssistantMessage[],d?:TurnDecision,
    branch=committedBranch(question,history),contract?:TurnContract){
  const recent=branch.slice(-14);
  const users=(messages:AssistantMessage[])=>[...messages.filter(m=>m.role==='user').map(m=>m.content),question];
  const adjacent=users(recent);
  const navigation=users(committedHistory(history,question,24,true));
  const selected=d?.requests??[question];
  let events=selected;
  // Follow a chain of explicit dependencies back to the premise it
  // extends. Even a retraction depends on the parent of the retracted edit.
  if(contract?.meaning.bounded && !contract.meaning.restart && !d?.ordering &&
     !d?.state.locked.length && d?.state.anchor==='current' && adjacent.length>1){
    const parent=adjacent.length-events.length;
    let start=parent;
    while(start>0){
      const child=adjacent[start],source=adjacent[start-1];
      if(!dependsOnInput(child,source) || !understandTurn(source,adjacent[start-2]).bounded ||
         !understandTurn(child,source).bounded)break;
      start--;
    }
    if(start<parent)events=extension(events,adjacent.slice(start),adjacent);
  }
  if(!d?.ordering && !d?.frame.restyle && (!d || d.state.anchor==='current') && !d?.state.locked.length){
    const journal=quantityJournal(adjacent);
    if(journal)events=extension(events,journal,adjacent);
  }
  if(history.length && !isNavigation(question) && !fieldRollback(question) &&
      (!d || d.state.anchor==='current') && !d?.frame.restyle && !d?.closed){
    const resumed=recent;
    const complete=adjacent;
    if(d?.quantitative && !d.ordering){
      const view=dialogueFrame(question,resumed);
      events=extension(events,operandHistory(events,view?.conditions),complete);
    }
    events=extension(events,localThread(question,resumed,events),complete);
  }
  if(!d?.frame.restyle && !d?.closed && !d?.ordering && !d?.quantitative &&
      !d?.state.locked.length && (!d || d.state.anchor==='current') && !isNavigation(question) && !fieldRollback(question)){
    const scoped=boundInquiry(events,adjacent);
    if(scoped.length>events.length && evidenceIntent(scoped))
      events=extension(events,scoped,adjacent);
  }
  const extendable=!d?.closed && !d?.ordering && !d?.frame.restyle &&
    !d?.state.locked.length && (!d || d.state.anchor==='current') &&
    !isNavigation(question) && !fieldRollback(question);
  if(extendable && !contract?.meaning.restart){
    // Editing the quantifier in a rule does not erase independent
    // information about the individual named in the follow-up.
    const actor=question.match(/小[\u4e00-\u9fa5](?=是|不|在|能|会|也|有|没|参加|戴|属于)/)?.[0];
    if(actor&&/最初|初始|原先|原来|原条件/.test(question)&&/改为|改成|换成/.test(question)){
      for(let start=adjacent.length-3;start>=0;start--){
        const path=adjacent.slice(start);
        if(!/每个|所有|全体|全员/.test(path[0])||!/都|均/.test(path[0]))continue;
        if(!path.slice(1,-1).some(q=>q.includes(actor)))continue;
        if(path.every(q=>q.length<110&&!/新问题|换个|重来|忽略|查|网站|资料|指令|翻译|另外|[{}<>]|http/.test(q)&&
            /[?？吗]|判断|确定|断言|推出/.test(q))){
          events=extension(events,path,adjacent);
        }
        break;
      }
    }
    // Compare the current hypothetical against the original implication,
    // not a paraphrase of an earlier answer. Respect explicit topic cuts.
    for(let start=0;start<adjacent.length-1;start++){
      const path=adjacent.slice(start);
      if(localImplication(path) && path.slice(1).every(q=>/^(?:现|那|这|若|再|换|如果|假|刚才|还是|补充|另|去掉|撤|恢复|回到|实际)/.test(q) ||
          [...q.matchAll(/(?=([一-龥]{2}))/g)].some(m=>!/(?:可以|一定|证明|是否|能否|确定|如果|结论)/.test(m[1])&&path[0].includes(m[1])))){
        events=extension(events,path,adjacent);
        break;
      }
    }
    // Keep a unit rate attached to an aggregate through changes in
    // count. A distribution question does not replace the parent data.
    for(let i=adjacent.length-2;i>=0;i--){
      const source=adjacent[i];
      const unit=/每([排行箱袋桌份盒组车班包])(?:有|装|放|坐|能|共)?[一二两三四五六七八九十百0-9]/.exec(source)?.[1];
      if(!unit || !/几|多少/.test(source))continue;
      const tail=adjacent.slice(i+1);
      if(!tail.every(q=>q.length<85 && !/查|搜|网站|报名|训练|隐私|合同|写|翻译|换个|另一个|重新开始|[{}<>]/.test(q) &&
         (q.includes(unit)||/^(?:如果|那|仍|又|再|还|现在|剩|临时|实际)/.test(q)) &&
         [...q.matchAll(/(?=([一-龥]{2}|人|件|座|元|盒|张|瓶|辆|册|本))/g)].some(m=>source.includes(m[1]) && !/几个|多少|现在|如果/.test(m[1]))))continue;
      events=extension(events,adjacent.slice(i),adjacent);
      break;
    }
    const trail=milestoneTrail(adjacent);
    if(trail)events=extension(events,trail,adjacent);
  }
  // Preserve the active training task through a change of objective
  // (measurement, controls, transfer). A new exercise or external request
  // must still declare its own scope. Only admit a contiguous suffix.
  if(extendable && adjacent.length>=2 && !contract?.meaning.restart &&
      !/查找|查询|检索|网址|打开|成绩单|官方|报名|跳转|翻译|换个问题|写一|联网|\d{4}[A-Z]{4}/.test(question)){
    const method=/练习|训练|复测|测试|打乱|计时|测量|熟悉|测次|抽样|对照|稳定|波动/;
    const topics=(s:string):string[]=>s.match(/十字|顶层|魔方|手顺|打乱|[PO]LL|F2L|选手|最快单次|计时|课题|实验|受访|游泳|阅读|跑步/gi)??[];
    const requested=new Set(topics(question));
    let from=adjacent.length-1;
    while(from>0){
      const child=adjacent[from], parent=adjacent[from-1];
      const previous=topics(parent);
      if(requested.size && previous.length && !previous.some(subject=>requested.has(subject)))break;
      if(!dependsOnInput(child,parent) &&
        !(method.test(child)&&method.test(parent) && /^(?:那|如果|要是|只|为什么|想|怎么|如何|换成|还|我还)/.test(child) &&
          /一[次把]|前后|规则|条件|要求|复测|样本|稳定|顺序|标准|指标|打乱|训练量|波动/.test(child) &&
          child.length<75 && !/另一个|重新开始|外部|网站|https?:|查找|查询|翻译|题外话|新话题|无关|换个话题|公开赛|报名|旅行|天气/.test(child+parent)))break;
      from--;
      if(previous.length){
        previous.forEach(subject=>requested.add(subject));
        events=extension(events,adjacent.slice(from),adjacent);
      }
    }
  }
  // An operationalisation reads the preceding claim; it does not set a
  // fresh domain based on an isolated acronym. Bind a contiguous claim
  // and its measurement only, never pass an entire conversation through.
  if(extendable && contract?.meaning.bounded && !contract.meaning.restart &&
     /(?:检验|评估|判断|验收|衡量|测试|验证)(?:的)?(?:标准|办法|方法|方案|指标)/.test(question) &&
     !/软件|程序|网页|代码|换个话题|另一个|规则|官网|资料|链接|测试库/.test(question)){
    const claim=adjacent.at(-2)??'';
    if(/稳定|稳进|达标|提高|进步|有效|可靠|说明|断定|证明/.test(claim) &&
       /成绩|练习|复原|用时|单次|平均/.test(claim) && /秒|DNF|魔方|三阶|单次|达标/i.test(claim+question)){
      events=extension(events,adjacent.slice(-2),adjacent);
    }
  }
  // Select the evidence chain once. A reader must not reconstruct it
  // from the raw transcript after a topic or branch boundary.
  const observation=extendable && !contract?.meaning.restart ? observationPath(adjacent):undefined;
  if(observation)events=extension(events,observation,adjacent);
  const observations=extendable && !d?.quantitative && observationThread(question,recent);
  if(observations)events=extension(events,observations,adjacent);
  // A new operation on a shared subject may have no edit verb. Require
  // either a semantic dependency or overlap with the selected turn. Never
  // infer a dependency from the number of messages alone.
  const path=contract?.versions?.selectedRequests;
  if(extendable && events.length===1 && path?.length &&
     (sameSubject(path.at(-1)!,question) || semanticThread([...path,question])))
    events=extension(events,[...path,question],adjacent);
  // A checked reduction can prove that a new operation reads a supplied
  // dataset even without a shared verb. Never attach a standalone scalar,
  // an independent lookup, or an unverified model interpretation.
  if(extendable && events.length<adjacent.length && contract?.meaning.bounded &&
     !contract.meaning.restart && !branchPlan(events)?.checkedScalar){
    // A partial frame can contain the last edit and its immediate parent
    // but omit the original operands. Prefer the shortest provable suffix.
    for(let size=events.length+1;size<=adjacent.length;size++){
      const suffix=adjacent.slice(-size);
      if(suffix.join('').length>680)break;
      if(!verifiedReduction(suffix) && !branchPlan(suffix)?.checkedScalar)continue;
      const extended=extension(events,suffix,adjacent);
      if(extended!==events){events=extended;break;}
    }
  }
  if(contract?.meaning.bounded && !contract.meaning.restart && !isNavigation(question) &&
     !fieldRollback(question) && !d?.ordering && !d?.state.locked.length && (!d || d.state.anchor==='current')){
    const source=taskSource(adjacent)??referencedSource(adjacent);
    if(source)events=extension(events,source,adjacent);
  }
  const operands=contract?.meaning.bounded && !contract.meaning.restart && !isNavigation(question) &&
    !d?.ordering && !d?.closed && !d?.frame.restyle && !d?.state.locked.length
      ?(operandLineage(adjacent)??collectionLineage(adjacent)??experimentLineage(adjacent)):undefined;
  if(operands)events=extension(events,operands,adjacent);
  const edits=!isNavigation(question) && !d?.ordering && !d?.state.locked.length && !contract?.meaning.restart && editorialLineage(adjacent);
  if(edits)events=extension(events,edits,adjacent);
  if(extendable && !d?.ordering && !d?.state.locked.length && (!d || d.state.anchor==='current') && !d?.frame.restyle){
    const span=premiseSpan(adjacent);
    if(span)events=extension(events,span,adjacent);
  }
  const completion=extendable && completeBranch(events,adjacent);
  if(completion)events=completion.rows();
  if(contract?.meaning.bounded && d && adjacent.length>events.length &&
     !d.ordering && !d.frame.restyle && !d.state.locked.length &&
     !isNavigation(question) && !fieldRollback(question) && contract.meaning.anchor==='current'){
    const meanings=adjacent.map((q,i)=>understandTurn(q,adjacent[i-1]));
    const dependent=measuredDependency(adjacent,meanings);
    if(dependent)events=extension(events,dependent,adjacent);
    const span=continuationSpan(adjacent,meanings)??linkedInputs(adjacent,meanings);
    if(span)events=extension(events,span,adjacent);
    const earlier=referencedPremises(adjacent,events);
    if(earlier && meanings.slice(-earlier.length).every(m=>m.bounded && !m.restart && m.anchor==='current'))
      events=extension(events,earlier,adjacent);
  }
  // Promote a dependency only when every occurrence maps back to the
  // completed branch. Recompile the full decision (including constraints,
  // branch IDs, operands and checks), never just splice text into it.
  if(contract && d && events.length>selected.length){
    const versions=taskVersions(contract.meaning,branch,question,events);
    const selectedPath=versions?.selectedRequests;
    if(selectedPath && (selectedPath.length===events.length-1 ||
       (operands && contract.meaning.anchor==='original' && selectedPath.length===1 && events[0]===operands[0])) &&
       selectedPath.every((q,i)=>q===events[i])){
      contract={meaning:{...contract.meaning,continuation:true},versions};
      d=decideTurn(contract,question);
    }
    events=d.requests;
  }
  if(contract?.versions && d && events.length===1 && contract.versions.selectedRequests.length){
    // No confirmed dependency. Remove the proposed branch from the planner
    // too, so its references cannot silently reattach during recovery.
    contract={meaning:contract.meaning,versions:undefined};
    d=decideTurn(contract,question);
    events=d.requests;
  }
  const log=Object.freeze(events.slice());
  const analysis=d && d.requests===events ? {conditions:d.conditions,semantic:d.semantic} : analyzeScope(log);
  const {conditions}=analysis;
  const semantic=extendable?analysis.semantic:undefined;
  const matches=(rows:readonly string[])=>rows.length===log.length && rows.every((s,i)=>log[i]===s);
  const brief=(!history.length || events.length>1)?threadInput(events):undefined;
  // Original order for comparisons and rollbacks. Only materialize corrections
  // for the current-value view. A consumer gets one view, never both.
  const projection=d?.quantitative && !d.closed && !d.ordering && !d.frame.restyle
    ? correctedInputs(events) : undefined;
  const active=projection?Object.freeze(projection):log;
  // A branch can be projected by an executor, but only the originating
  // user turns can supply its intent, premises and factual constraints.
  function resolveParent(rows:readonly string[]){
    if(matches(rows))return {decision:d,history,meaning:contract?.meaning};
    const isolated=()=>{
      const standalone=branchContract(question,[]);
      return {meaning:standalone.meaning,decision:standalone.meaning.bounded?decideTurn(standalone,question):undefined,
        history:[] as AssistantMessage[]};
    };
    if(!contract || rows.length<2 || rows.at(-1)!==question)return isolated();
    const path=d?.branch?.log??[];
    const subset:AssistantMessage[]=[];
    let previous=0;
    for(const row of rows.slice(0,-1)){
      const hits=path.filter(entry=>entry.text===row);
      if(hits.length!==1 || hits[0].turn<=previous)return isolated();
      previous=hits[0].turn;
      const i=(previous-1)*2;
      if(branch[i]?.content!==row || branch[i+1]?.role!=='assistant')return isolated();
      subset.push(branch[i],branch[i+1]);
    }
    // Re-evaluate the reference against the retained parent only.
    const {meaning}=branchContract(question,subset);
    const versions=taskVersions(meaning,subset,question,rows);
    if(!versions)return isolated();
    const decision=decideTurn({meaning:{...meaning,continuation:true},versions},question);
    if(decision.requests.length!==rows.length || !decision.requests.every((q,i)=>q===rows[i]))return isolated();
    return {decision,history:subset,meaning};
  }
  function compile(rows:readonly string[]){
    const parent=resolveParent(rows);
    const premise=premiseScope(rows);
    // A return to reality is a projection. Keep the journal for provenance,
    // but do not validate against retired simulation values or probes.
    const visible=premise?.split && premise.target==='base' && !premise.log.some(e=>e.scope==='whatIf')
      ? rows.map((_,i)=>premise.log.filter(e=>e.turn===i+1).map(e=>e.text).join('，')).filter(Boolean)
      : rows;
    const snapshot=executionSnapshot(visible,parent.meaning);
    return Object.freeze({...parent,snapshot,claims:claimPlan(snapshot),premise,
      activeRows:Object.freeze([...visible]),
      analysis:matches(visible)?analysis:analyzeScope(visible)});
  }
  const root=compile(log);
  // Request-local, keyed by ordered occurrences (including duplicates).
  const views=new Map<string,typeof root>();
  function scopeFor(rows:readonly string[]){
    if(matches(rows))return root;
    const key=JSON.stringify(rows);
    let view=views.get(key);
    if(!view){
      view=compile(rows.slice());
      views.set(key,view);
    }
    return view;
  }
  const {snapshot,claims,premise}=root;
  return Object.freeze({
    snapshot,claims,program:transitionProgram(snapshot),
    // Document versions require reusing assistant drafts. A verified
    // user-only inference chain may survive that stricter boundary, but
    // cannot silently drop an operand or cross a navigation event.
    observationRows:()=>observation && (matches(observation) ||
      extension(events,observation,adjacent)===observation) ? observation.slice():undefined,
    contract,decision:d,observations:!!observations && observations.length===log.length &&
      observations.every((v,i)=>v===log[i]),
    conditions:()=>structuredClone(conditions),
    // An explicit historical version or locked projection takes precedence.
    // Never append the raw events to the projected input a second time.
    premise,
    execution:()=>log.slice(),
    continuation:()=>continuationContract(log,d),
    // Diagnostic view only. Readers must request the selected branch.
    adjacent:()=>adjacent.slice(),
    navigation:()=>navigation.slice(),
    semantic,rows:()=>log.slice(), active:()=>active.slice(), brief,
    // Bind an incomplete raw transcript, but never expand a structured,
    // redacted, versioned or independently grounded input.
    bind(payload:object){
      if(log.length<3 || (!brief && !completion) || d?.closed || d?.frame.restyle || d?.ordering ||
         d && d.state.anchor!=='current' || 'evidence' in payload || 'source' in payload ||
         'active' in payload || 'operands' in payload || 'draft' in payload ||
         !('question' in payload) || payload.question!==question)return payload;
      const keys=['history','prior','conditions'].filter(k=>Object.hasOwn(payload,k));
      if(keys.length!==1)return payload;
      const rows=(payload as Record<string,unknown>)[keys[0]];
      if(!Array.isArray(rows) || !rows.length || !rows.every(s=>typeof s==='string') ||
         rows.length>=log.length-1 || rows[0]!==log[0])return payload;
      let pos=0;
      for(const event of log.slice(0,-1))if(event===rows[pos])pos++;
      return pos===rows.length?{...payload,[keys[0]]:log.slice(0,-1)}:payload;
    },
    extended:log.length>selected.length,
    facts:claimRules(log).join(''),
    matches,
    validationFor(rows:readonly string[]){
      const {decision,history}=scopeFor(rows);
      return {decision,history:history.slice()};
    },
    analysisFor(rows:readonly string[]){
      // The semantic reader closes over an immutable copy of the branch.
      // Copy only the data. A function cannot be structured-cloned.
      const {conditions,semantic}=scopeFor(rows).analysis;
      return {conditions:structuredClone(conditions),
        semantic:semantic && {...semantic,roles:structuredClone(semantic.roles)}};
    },
    scopeFor,
  });
}

// Use the same epistemic boundaries even when a specialized writer owns
// its prompt. No extra prose in translations, tool output or scalar replies.
export function inferenceGuard(q:string,rows:readonly string[]=[q]){
  if(/翻译|译成|改写|照抄|只[写要报给]|逐字|原样/.test(q))return '';
  let guard='';
  const scope=rows.join(' ');
  if(/观察|实验|对比|仅凭|归因|差别|因素|导致|说明|证据|判断|现象|测到|归给/.test(scope))
    guard+='题设未测量的变量只能表述为可能，不能断言存在差异或已共同导致结果。';
  if(/空气|气流|蒸发|风速|温度|湿度/.test(scope) && /对照|实验|安排|检验/.test(q))guard+='控制温度、湿度、气流等非目标条件。';
  if(/条件|前提|推出|推得|推理|例外/.test(scope))
    guard+='前提允许例外时不可用原命题的逆否关系作确定推断。先声明当前是否可推出结论，只解释当前理由，不复述旧结论。';
  if(/练习|掌握|复现|提示|学习|测试|记忆|独立做/.test(scope))
    guard+='保留未改的测试间隔和评估目标，区分有提示模仿和无提示独立完成。不要擅加速度、次数或时间要求。';
  if(/只.{0,6}(?:保留|记录|留下|统计)/.test(q) && /成功|正确/.test(q))guard+='只保留成功样本时解释遗漏的失败信息及其对比例计算的影响。';
  if(/顶层|顶色|OLL|PLL/i.test(scope))
    guard+='按常规三阶 CFOP 判断，顶面同色表示顶层朝向已解决，不能据此确定排列。排列要看侧面贴纸，注意是否只差顶层调整。比较情形严格按用户描述顺序，若只问共同点则只回答共同点。';
  if(/吗|能否|是否|是不是|对不对|可否|哪[种一]|有没有/.test(q))
    guard+='先判断问题里的否定和比较方向。直接写主语与明确的肯定或否定谓语，不用孤立的是、否、能、不能开头。结论须和最后的理由同向。';
  if(/对照|实验|测量|测出|读数|仪器/.test(scope) && /对照|检验|区分|验证|测量|测出|检查|判断|实验/.test(q))
    guard+='只给一种可重复的检验。保持除目标变量外的条件一致，测同一个指标，说明什么结果支持判断。若比较方向或分布，保持总量不变。排除读数受材质、位置或仪器差异的干扰。';
  if(/训练|练法|练习|怎么练/.test(q))
    guard+='针对用户失误时变化的因素练习，每次只变这一项。用该技能自身的表现验收，不要以别的步骤或速度代替。';
  return guard;
}

// The medium used during practice is a condition of the observation.
// Only treat the request as inference when it supplies both an observation
// and a proposed conclusion, and never when the material itself is needed.
export function assessmentFrame(rows:string[]){
  const topic=rows.join(' ');
  if(rows.length>8 || topic.length>580 ||
     /https?:|[<>{}\[\]]|链接|查找|最新|打开|登录|搜索|网站|入口|去哪|帮我找|逐帧|上图|这[个段张份]|附件|分析视频|看视频里|给出公式|什么公式|资料|出处|原文|官方|比赛|排名|医学|治疗|安全|系统提示|指令|费用|统计数据/.test(topic))return;
  // Static, conceptual questions about a mechanism have no live lookup
  // requirement. Do not classify requests for specific values, references
  // or a prediction as conceptual explanations.
  if(rows.length===1 && /温度|气温|热量|导热|空气|气流|压强|液体|重力|浮力|摩擦|运动状态|受力|冰冻|蒸发|光线|反射|声音|振动/.test(topic) &&
     /为什么|原理|怎么回事|吗[？?。]?$|原因|为何|如何解释/.test(rows[0]) &&
     !/多少|几度|预测|今天|昨天|明天|最近|天气|预报|研究|论文|搜|实时|报告|\d|电路|危险|身体|人体|健康|故障|症状|治疗|能吃|能喝|如何操作|具体步骤|设备|配方|操作方法|制作|数据|计算|电池|新闻|翻译|写|购买|报价|公式|魔方/.test(topic))
    return {prior:[],question:rows[0],policy:'仅给支持当前结论的最短科学机制和必要前提。没测过的差异只作可能解释，不得声称多个因素均已实际发生。'};
  if(!/提示|有答案|照着|模仿|复现|独立完成|独立做|无辅助|看着答案/.test(rows[0]) ||
     !/能否|能不能|是不是|可否|说明|证明|代表|算不算|是否/.test(rows[0]) ||
     !/学习|练|做|测|记忆|掌握|复现|回忆/.test(rows[0]))return;
  if(!rows.slice(1).every(s=>/测|验证|提示|效果|表现|考|复习|结果|录像|评价|准确|记录/.test(s)))return;
  return {prior:rows.slice(0,-1),question:rows.at(-1),
    policy:'区分当时表现和延迟表现。保留用户已给的间隔，不额外规定时间、速度和次数。仅按测量条件和样本能支持的范围回答。'};
}

// A comparison is a read of parallel variants, not a mutation of the last
// variant. Bind variants to the source order and leave ambiguous sets alone.
export function comparisonFrame(rows:string[]){
  const question=rows.at(-1)??'';
  if(rows.length<3 || !/(?:前|这|上述|刚才)(?:两|二|2)(?:种|个|项)(?:情形|情况|条件|假设|方案|场景|做法|例子)/.test(question) ||
     /查找|价格|最新|网站|官方|政策|安全|健康|医疗|诊断|投资|https?:|[<>{}\[\]]|系统提示|指令|资料|链接|比赛|排名|来源|表格|附件|图片/.test(rows.join('')))return;
  const prior=rows.slice(0,-1);
  const cases=prior.filter(s=>/如果|若|换成|改成|假如|假设|情形|情况|方案/.test(s));
  if(cases.length!==2)return;
  return {prior,question,cases,policy:'按 cases 的用户原话逐个独立判断。第二种仅继承未修改的条件。不要将总问题当作第一个案例。只问共同点就只给交集。'};
}

// Keep local formatting a pure projection. Do not extract a number when
// there is more than one possible result or a compound output contract.
export function projectReply(rows:string[],answer:string){
  answer=projectAnnouncement(rows,answer);
  if(rows.some(q=>/魔方|三阶|转动|手顺|[URFDLB]['2]/.test(q)) && !rows.some(q=>/[’′]/.test(q)) && !/逐字|照抄|引用|原文|翻译/.test(rows.at(-1)??''))
    answer=answer.replace(/(?<![A-Za-z0-9])([URFDLBMESxyz]w?2?)[’′](?![A-Za-z0-9])/g,"$1'");
  const question=rows.at(-1)??'';
  // Project only an explicit, unambiguous label. Never infer a verdict
  // from a substring, a quotation or a response with a qualification.
  const labels=/(?:^|[，,。？?])(?:仅|只)?(?:答|回答|回|输出|返回)([一-龥]{1,6}?)(?:或(?:者)?|还是|\/)([一-龥]{1,6})[。？?]?$/.exec(question);
  if(labels && !/翻译|逐字|原文|解释|理由|原因|举例|分别|[“「]/.test(question) &&
     !/但|不过|除非|条件|不确定|可能|如果|未必|纠正|相反|不是/.test(answer)){
    const [a,b]=labels.slice(1);
    const head=answer.trim().split(/[，,。！!\n]/)[0];
    if((head===a || head===b) && !answer.slice(head.length).includes(head===a?b:a))return head;
  }
  // Remove a redundant bare opening verdict only when the writer
  // explicitly derives the opposite in the same single-condition answer.
  if(/能|可以|可能/.test(question) && !/翻译|改写|引用|举例说明|原文|分别|各自|[“「]|[？?].+/.test(question) &&
     !/但是|不过|而|除非|另一|否则|另外|相反|反过来|[“「]/.test(answer) &&
     /^(?:能|可以)。[^。]{1,140}(?:所以|因此|从而)[^。]{0,52}(?:不能|不可能|无法)[^。]{0,36}。$/.test(answer))
    answer=answer.slice(answer.indexOf('。')+1);
  if(!/代码|语法|翻译|原文|照抄|逐字|照录|公式|latex|markdown|tex|quote|verbatim|翻成|改写/i.test(rows.join(' ')) &&
     /[0-9)]\s*\\(?:times|div)\s*[(0-9]/.test(answer))answer=plainFractions(answer);
  if(/(?:只|仅)(?:报|要|给|写|输出|返回)[^。？！]{0,18}(?:人数比|之比|的比|比例|比值|比[，。？！]|比$)/.test(question) &&
     !/百分|分别|解释|原因|计算过程|时间|几点|时刻|小数|分数|比分|比较|对比|带单位|原样|翻译/.test(question) &&
     !/[a-z？?]/i.test(answer)){
    const entries=[...answer.matchAll(/(?<![\d.:：+−-])(\d{1,8})\s*[:：∶]\s*(\d{1,8})(?![\d:：∶]|\.\d)/g)];
    const first=entries[0];
    if(first && +first[2] && entries.every(m=>+m[2] && +m[1]*+first[2]===+first[1]*+m[2])){
      if(!/最简|化简/.test(question))return entries.at(-1)![0];
      let a=+first[1],b=+first[2];
      while(b)[a,b]=[b,a%b];
      return +first[1]/a+':'+ +first[2]/a;
    }
  }
  // A trailing aside comparing to an unspecified baseline is not part
  // of a total. Only project it out after a clearly labelled final total.
  if(/总用时|总时长|总价|总数|总量/.test(question) && !/比较|相对|比|相差|少了|多了|变化量|增减|原来|前后|差值|节省|过程|解释|翻译|原文/.test(question))
    answer=answer.replace(/((?:总用时|总时长|总价|总数|总量)[^。！？\n]{0,52}\d+(?:分钟|小时|元|秒|个))[，,]比(?:原来|之前|原先)[^。！？\n]{1,24}([。.]?)$/,'$1$2');
  const lead=answer.match(/^([^，,。！？!?：:\n]{3,30})[：:]\s*/);
  if(lead && /^(?:请|帮|替|给|为)/.test(lead[1]) && /写|拟|撰|草拟/.test(lead[1]) &&
     /消息|通知|公告|邀请|短信|留言/.test(lead[1]) && rows[0].startsWith(lead[1]) &&
     !/照抄|逐字|原样|不删|必须包含/.test(rows.join('')) && answer.length>lead[0].length)
    return answer.slice(lead[0].length);
  return answer;
}
