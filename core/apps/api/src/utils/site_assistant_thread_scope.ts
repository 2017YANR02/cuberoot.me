import {unavailableReply} from './site_assistant_response_scope.js';
import {sameSubject} from './site_assistant_turn_control.js';
import {fieldRollback,isNavigation} from './site_assistant_branch.js';
import type {AssistantMessage} from '@cuberoot/shared/site-assistant';
import {resumedHistory} from './site_assistant_task_scope.js';
import {turnOperands} from './site_assistant_turn_brief.js';

// Reconcile sparse branch selection with the actual user event stream.
// Never take a generated value as a fact. Keep only contiguous, compatible
// revisions, stopping on a reset, failed delivery or a different domain.
const boundary=/统计|可选条件|选项|角度怎么选|新话题|新问题|另一个问题|从头开始|从头再来|重来|不相关|换个话题|换道题|忽略之前|http|\[\[|[<>{}]|系统提示|指令|附件|图片|表格|隐私|密码|账号|查找|搜索|官网|官方|最新(?!版)|站内|网页|入口|资料|联网|链接|来源|引用|比赛|选手|纪录|WCA|医疗|治疗|药物|诊断|投资|法律|新闻|气象|天气预报|今天|股票|实时|政策|支付接口|日历|时区|报名|上图|文件|翻译|润色|照抄|第.{0,2}版|撤回|撤销|回到第|回退到/i;
const revision=/延长|缩短|提前|推迟|延后|再扣|再减|再加|改|更正|替换|延至|延到|换成|变化|沿用|不变|互换|对调|原来|最初|最早|起初|恢复|纠正|调整|仍|保持|其余|保留|取消|算上|增加|减少|多了|少了|添加|拿走|拿出|再来|又|倒掉|加入|加上|去掉|补上|补到|上一步|刚才|同样|上一|这时|此时|接着|继续/;
const query=/^(?:那|再|如果|若|还|仅|只|从此|如今|最后|目前|现在|同一|此刻|当时|按|在此|它|他|她|其中|这|算|分别|总|相差|一共|合计|为什么|怎样|如何|能否|可以|需要|要|用|给|能|什么|怎么|是不是|是否|假如|对比|比较)|呢[？?。]*$/;
// A unit can precede the series, so no single value needs a suffix.
const quantified=/(?:按秒|秒数|单位[是为]?秒|用时|成绩)[是为:：\s]*(?:\d+(?:\.\d+)?[、，,]\s*){2,}\d+|\d+(?:\.\d+)?(?:%|元|角|块|毛|千瓦|瓦|升|克|秒|分钟|分|小时|米|厘米|千米|公里|人|位|张|份|件|个|箱|盒|辆|天|周|圈|页|次|岁|根|枚|台|趟|拍|排|杯|本|支|票|组|种|把)/;
const inference=/结论|推出|反例|推断|可以说|能说|能否|能确定|断定|一定|只要|只有|解释|说明|实验|对照|比较|偏差|样本|判断|影响|公平|验证|观察|可靠|为什么|误差/;
// "Latest" can select a revision of values provided in this very
// conversation. Require both a pointer to that version and a local edit.
export function localVersion(s:string){
  return /最新/.test(s) && /原表|原先|最初|刚才|上轮|前面|更正后|调整后|改后|改过|这行|这组/.test(s)
    && !/查|联网|外部|官方|现在的|实时|消息|实际|真实|公布|网站|全[国球]|世界|新闻|价格|政策/.test(s);
}
// Distinguish anonymous operands from a named athlete lookup. Only the
// boundary check sees this view. The original rows are retained as evidence.
const compact=(s:string)=>{
  if(s.length>185 || !s.trim())return false;
  const local=localVersion(s)?s.replace(/最新/g,''):s;
  const operands=local.replace(/(^|[，,、；;和与])([甲乙丙丁ABCD])选手(?=(?:出战|参加了?|赢了?|打了?|得了?|用时|耗时|完成了?)?\d)/g,'$1$2');
  const localData=/(?:\d+(?:\.\d+)?[、,，]){2,}\d+/.test(operands) && /平均|中位数/.test(operands);
  return !boundary.test(localData?operands.replace(/不(?:要)?按比赛(?:规则)?去头去?尾/g,''):operands);
};
// A task can switch from measuring to interpreting or revising a result.
// Preserve intervening requests, but don't join an independent data set.
const operation=/^(?:若|假如|如果|假设|这里|接下来|之后|随后|把|将|刚|只|仅|另|那|仍|先|再|又|现在|此时|这时|目前|这样|后来|接着|按|按此|原|剩下|最多|至少|还|其中|但是|那么|所以|这种|这个|从头看|最后)/;
const editVerb=/[增减扣加取补退放挪调换改撤]|多[出用来花]|少[掉收]|移[到除]|推[后迟]|提前|保留|恢复|取消|剩[下余]|不[动变]|去掉|保持|继续|不再|变[成为]/;
const newInputs=/\d+(?:\.\d+)?/g;
// New numerators can arrive after the denominators. Require multiple
// matching group identities, distinct counts and the same measurement
// unit before joining two turns with otherwise independent operands.
function groupResults(previous:string,edit:string){
  if(!/正确率|成功率|及格率|通过率|合格率/.test(edit) || /改|新一|换成|其他|另外|原来|之前|答对|通过|成功|及格|合格/.test(previous))return false;
  const counts=(s:string)=>[...s.matchAll(/([甲乙丙丁ABCD][组班队])(?:(?![甲乙丙丁]|改|少于|多于|至少|至多|差|超过|大约|减少|增加|不到|不超过)[一-龥\s]){0,9}(\d{1,6})(人|份|名|次|把)/g)];
  const base=counts(previous),part=counts(edit);
  if(base.length<2||base.length!==part.length||new Set(base.map(m=>m[1])).size!==base.length||
     new Set(part.map(m=>m[1])).size!==part.length)return false;
  return part.every(m=>/答对|通过|成功|及格|合格/.test(m[0])&&base.some(n=>n[1]===m[1]&&n[3]===m[3]&&Number(m[2])<=Number(n[2])));
}

function linked(previous:string,edit:string){
  if(/^(?:另有一题|换个问题|另问|另外问|再问一道|换个例子|再来一道|新场景|重新设定)/.test(edit))return false;
  if(/^(?:换个|换道|另一个|新一组|下面|请问|再来一|再算一|忽略|重新开始|重新设定)/.test(edit) ||
     /(?:一组新|另一组|另一个|另外一)(?:数据|例子|问题|场景|题目|情况)/.test(edit))return false;
  // A mixed unit duration is a single operand. Count it once for
  // continuity, keeping the original digits for the actual computation.
  const scalarView=edit.replace(/(\d+)\s*(小时|分(?:钟)?|米)\s*\d+\s*(分钟?|秒|厘米)/g,
    (whole,h,u,v)=>u==='小时' && v.startsWith('分') || u.startsWith('分') && v==='秒' || u==='米' && v==='厘米'?h+u:whole);
  const count=scalarView.match(newInputs)?.length??0;
  // Multiple numbers may replace one participant's complete record.
  // Require a common named participant and a revision, not just shared units.
  if(/(?:平均|平分|均分|每天|各练)/.test(previous) &&
    /^(?:[周星期一二三四五六日天末0-9]+)(?:里|内)?每天/.test(edit) && /[次把]/.test(edit) && /[次把]/.test(previous))return true;
  if(count>=2 && groupResults(previous,edit))return true;
  if(count>=2 && /换成|改成|改为|更新为|修正为/.test(edit)){
    const subject=edit.match(/^(?:把|将)?([甲乙丙丁ABCD](?:店|组|队|班|方|款|车|厂|站)?)(?=换成|改成|改为|更新为|修正为)/)?.[1];
    if(subject && previous.includes(subject) && /[甲乙丙丁ABCD]/.test(previous.replace(subject,'')) &&
       [...edit.matchAll(/\d+([\u4e00-\u9fa5])/g)].some(m=>previous.includes(m[1])))return true;
  }
  if(count>=2 && !/原|其[他余]|照旧|刚才|上[次轮一步]|不变|更正|改成|替换|仍|纠正|前述|保持/.test(edit))return false;
  if(/(?:折|优惠|打折|售价|涨价|降价|原价)/.test(previous) &&
     /(?:折后|原价|优惠后|现价|在此基础上|涨后|降后)/.test(edit) && /涨|降|补|还差|折|减|加/.test(edit))return true;
  if(!count && edit.length<48 && /中位数|均值|平均|极差|众数/.test(previous) &&
     /哪[个一项种]|两[个者项]|这[几两]/.test(edit) && /更|代表|大多数|差|适合|合理|没变/.test(edit))return true;
  if(/一分为|各自?|平分|分成/.test(edit) && /时长|小时|分钟|秒/.test(previous) && /段|时长/.test(edit))return true;
  if(revision.test(edit) || localVersion(edit) && revision.test(previous))return true;
  if(edit.length<=64 && (quantified.test(previous) || revision.test(previous) || /几[个点]|怎么算|此时|现在|多少|比例|概率|算式|重算/.test(previous)) &&
    (operation.test(edit) && editVerb.test(edit) || /[呢吗][？?。]*$/.test(edit) && count<=1 && editVerb.test(edit)))return true;
  // A projection can immediately follow another projection. Only bridge
  // dependent fragments, never an independent set of measurements.
  if(edit.length<=48 && !/\d/.test(edit) &&
     /^(?:完成这|照此|这时|这样|这么|据此|由此|照刚才|还算|那样|接下来|按现在|按刚才|按新|这样算|哪一|各自|总共|沿用)/.test(edit))return true;
  if(quantified.test(previous) && /(?:多少|几|一共|总共|还有|相差|合计|比例|人均|占比)/.test(edit) &&
    /(?:上次|上一|两|合并|都|现在|新的|加起来|每|这些|此时|当时|一共)/.test(edit) &&
    !/^(?:另|有个|假设有|某)/.test(edit) && !/\d.*\d/.test(edit))return true;
  // A repeated subject can carry a new projection without an explicit
  // pronoun. A fresh set of operands is still a scenario boundary.
  if(edit.length<=46 && !/\d/.test(edit) &&
     (sameSubject(previous,edit) || inference.test(previous) && inference.test(edit) && /^(?:缺|还|那|应|要|如何|怎么)/.test(edit)))return true;
  if(!query.test(edit))return false;
  // A fresh scenario with multiple operands is not an elliptical query.
  if((edit.match(/\d+(?:\.\d+)?/g)??[]).length>=2 && !/刚才|这时|此时|一样|它|两者/.test(edit))return false;
  return edit.length<=48 && (quantified.test(previous)||inference.test(previous)||revision.test(previous));
}

export function localThread(question:string,history:AssistantMessage[],selected:string[]){
  if(isNavigation(question) || fieldRollback(question) || !compact(question) || !history.length || selected.at(-1)!==question)return selected;
  const messages=resumedHistory(question,history);
  const chain=[question];
  for(let i=messages.length-1;i>0 && chain.length<8;i-=2){
    const a=messages[i],u=messages[i-1];
    if(a.role!=='assistant'||u.role!=='user'||u.images?.length||a.images?.length||!compact(u.content)||
      unavailableReply(a.content)||/\[\[|https?:/.test(a.content))break;
    if(isNavigation(u.content) || fieldRollback(u.content) || !linked(u.content,chain[0]))break;
    chain.unshift(u.content);
    if(i>=3&&groupResults(messages[i-3].content,u.content))continue;
    if(i>=5&&/比例|正确率|通过率|成功率|合格率|及格率/.test(u.content)&&
       groupResults(messages[i-5].content,messages[i-3].content))continue;
    if(!revision.test(u.content) && !query.test(u.content) && !/每天.{0,10}(?:失败|没复原|没完成|无效)/.test(u.content) && !(operation.test(u.content) && editVerb.test(u.content)) &&
       (quantified.test(u.content)||inference.test(u.content)))break;
  }
  if(chain.length<=selected.length || chain.join('').length>680 ||
    !quantified.test(chain[0]) && !inference.test(chain[0]) && !sameSubject(chain[0],chain[1]))return selected;
  let index=0;
  for(const item of chain)if(item===selected[index])index++;
  return index===selected.length?chain:selected;
}

// A view of the current request, separate from the event history. The
// attached unit must be the unit being asked for, never a mentioned operand.
export function requestedUnit(question:string){
  const targets=[...question.matchAll(/(?:多少|几)(千米|公里|厘米|毫米|分钟|小时|毫升|千克|公斤|克|升|拍|页|米|秒|元|角|人|件|张|圈|天|次|度电)(?![一-龥]*每)/g)];
  if(targets.length!==1 || /分别|每[一]?\w*多少|几个人一组|几分钟一次|几秒一次|折合|同时|解释|为什么/.test(question))return;
  return targets[0][1];
}
export function quantityConflict(question:string,value:string){
  const target=requestedUnit(question);
  if(!target)return false;
  const scalar=/^[+-]?\d+(?:\.\d+)?\s*(千米|公里|厘米|毫米|分钟|小时|毫升|千克|公斤|克|升|拍|页|米|秒|元|角|人|件|张|圈|天|次|度电|%)。?$/.exec(value.trim());
  const canonical=(u:string)=>u.replace('公里','千米').replace('公斤','千克');
  return !!scalar && canonical(scalar[1])!==canonical(target);
}
export function threadInput(rows:string[]){
  if(!rows.length || rows.length>8 || !rows.every(compact) || rows.join('').length>680)return;
  const task=rows.at(-1)!;
  const quantitative=quantified.test(rows[0]) && /多少|几|相差|平均|比率|比值|比例|总共|合计|变化|重算|算|价格|占比|剩|需要|净增|最[多少]/.test(rows.join(''));
  if(!quantitative && !inference.test(rows.join('')))return;
  if(/算法|公式|规则|教程|代码|历史|详细|列举|手顺|使用方法|请推荐|哪个国家|谁是|定理|年份|逐步|你说|上次答|你刚|价格查询/.test(rows.join('')))return;
  if(rows.length===1 && !quantitative && !/[，。；,]|为什么|为何|实验|检验|测量|推断|验证/.test(task))return;
  if(rows.length===1 && /^(?:这|那|它|其余|继续|再|他|她|接着|按刚|刚才|上一|上述|原先|此时|换成|改成)/.test(task))return;
  return {conditions:turnOperands(rows.slice(0,-1)),question:task,requestedUnit:requestedUnit(task),quantitative};
}

// Distinguish an assertion about the observed sample from an extrapolation.
// Explicit examples, quotes and sourced numbers have separate validation.
export function unsupportedCertainty(requests:string[],answer:string){
  const premise=requests.join(' ');
  if(!inference.test(premise) || /翻译|引用|原文|逐字|改写|反例|找错/.test(premise))return false;
  return answer.split(/[。！？\n]/).some(s=>{
    if(/假如|例如|比如|假设|不能|并非|不代表|不等于|不意味着|并不|没有证据|并不能|无法/.test(s))return false;
    if(/实验|比较|测量|调查|观察|检验/.test(premise) &&
      /(?:至少|起码|必须|不得少于)\s*[0-9]+\s*(?:次|组|对|个|人|份|天|轮)/.test(s) && !/\d|最低|多少|几次|样本量/.test(premise))return true;
    if(/对照|样本|实验|调查/.test(premise) &&
       /(?:起点|初始|偏差|混杂|干扰|差异).{0,10}(?:完全消除|不影响结论|没有影响|彻底排除)/.test(s) &&
       !/未必|不一定|可能|不保证|不表示|并不/.test(s))return true;
    return /(?:差异不显著|没有显著差异|置信区间包含\s*0|分不出快慢).{0,22}(?:等价|完全相同|没有区别)/.test(s) ||
      /(?:你之所以|你之前|你.{1,12}的根因).{0,32}(?:是因为|就在于|必定是)/.test(s);
  });
}

// Responsibilities are keyed by work item. A change of assignee is a
// permutation and a schedule edit only affects its named work item.
export function assignmentState(requests:string[]){
  const [source,...edits]=requests;
  if(!source || source.length>130 || !edits.length || edits.length>6 ||
    !/分工|任务|安排|通知|消息|公告|便签|群里/.test(source))return;
  const day=/(?:本|下|这)?(?:周|星期)[一二三四五六日天](?:上午|下午|早上|晚上|中午|午后)?/g;
  const days=source.match(day)??[];
  if(days.length>2 || /不负责|改为|不是|取消|分别|待定|地点|\d/.test(source))return;
  const rows=source.split(/[，。；,;：:]/).flatMap(s=>{
    const localDays=s.match(day)??[];
    if(days.length===2 && (localDays.length!==1 || !s.trim().startsWith(localDays[0])))return [];
    const part=s.trim().replace(day,'').replace(/^(?:支援|工作|任务|人员)?(?:安排|分工)(?:里|中|如下)/,'');
    const match=/^([一-龥]{2,4}?)(负责|整理|分发|收取|带|管|交|收|发|教)([一-龥]{2,7})$/.exec(part);
    if(!match || /帮我|安排|他们|两位|大家|日期|通知|^周[一二三四五六日天]|星期|时间|消息|写|便签/.test(match[1]))return [];
    return [{person:match[1],verb:match[2],item:match[3],when:localDays[0]??days[0]??''}];
  });
  if(rows.length<2 || rows.length>8 || rows.length>2 && days.length ||
     new Set(rows.map(r=>r.item)).size!==rows.length ||
     new Set(rows.map(r=>r.person)).size!==rows.length)return;
  for(const edit of edits){
    if(!/换|对调|周|星期|任务|分工|责任|谁|哪位|安排|时间|日期|岗位|负责|哪天|什么|重写|再发|译成|英文|中文/.test(edit))return;
    if(edit.length>86 || /撤回|恢复|不再|不要换|别换|不换|原来|取消|如果|假如|改回|另加|新增|改由|接替|换人|不对调|推迟\d|提前\d/.test(edit))return;
    const swap=/交换|对调|互换|对换|换一下|换一换/.test(edit);
    if(swap){
      if(/日期对调|交换时间|交换日期|不互换|不交换|不对换|位置|顺序|座位|换回/.test(edit))return;
      // Resolve named endpoints against the bindings *after* earlier edits.
      // A date stays attached to its duty, never to the person.
      const people=rows.filter(r=>edit.includes(r.person));
      const duties=rows.filter(r=>edit.includes(r.item));
      const pair=people.length?people:duties;
      if(people.length && duties.length && duties.some(r=>!people.includes(r)))return;
      if(!pair.length && rows.length===2 && /任务|工作|分工|负责|职责|东西|他俩|两人|两个人|他们/.test(edit))pair.push(...rows);
      if(pair.length!==2)return;
      const [a,b]=pair;
      [a.person,b.person]=[b.person,a.person];
    }
    const dates=edit.match(day)??[];
    // A change to an orthogonal field leaves the current bindings intact.
    // Do not infer this for an edit to a person, item or date.
    if(!swap && !dates.length && /(?:工作|任务|分工|职责)(?:照旧|不变|保留)/.test(edit) &&
      !rows.some(r=>edit.includes(r.person)||edit.includes(r.item)))continue;
    if(!dates.length && !swap && /替|代|换|交给|改|挪|调整|另|取消|增加|延期|延后|提早|不由/.test(edit))return;
    if(!dates.length || /谁|哪位|什么|几时/.test(edit))continue;
    if(dates.length!==1 || !/换到|改|延至|延(?:期|后)?到|延到|调整|挪到|定在/.test(edit))return;
    const named=rows.filter(row=>edit.includes(row.item)||edit.includes(row.person));
    if(!named.length && /仅|只|其中/.test(edit))return;
    for(const row of named.length?named:rows)row.when=dates[0];
  }
  return rows;
}

// Read one unambiguous assignment from the replayed state. A request to
// amend, translate or summarize several assignments stays with the writer.
export function assignmentProjection(turns:string[]){
  const raw=turns.at(-1)??'';
  const q=raw.replace(/^只(?:告诉我|报|说|给我|给)/,'');
  if(!/谁|哪位/.test(q) || /改|交换|换到|为什么|解释|英文|分别|如果|原先|原来|不|只|前|后|还是|或者|[0-9]/.test(q))return;
  const rows=assignmentState(turns);
  if(!rows)return;
  const byItem=rows.filter(r=>q.includes(r.item));
  const byTime=rows.filter(r=>r.when && q.includes(r.when));
  if(/周|星期/.test(q) && !byTime.length)return;
  const hits=rows.filter(r=>(!byItem.length || byItem.includes(r)) && (!byTime.length || byTime.includes(r)));
  if(hits.length!==1)return;
  const hit=hits[0];
  const left=q.replace(hit.when,'').replace(hit.item,'').replace(hit.verb,'').replace(/现在|那么|这次|轮到|由|谁|哪位|负责|带|做|什么|交|管|的|是|要|呢|[，,？?。\s]/g,'');
  if(left)return;
  return {state:{rows},value:raw!==q?hit.person:hit.when+hit.person+hit.verb+hit.item+'。'};
}

// The last turn may be just a projection ("what is left?"). Recover a
// contiguous series only when the original data and every intervening
// edit/read are accounted for. Never search for numbers in assistant prose.
export function quantityJournal(completed:string[]){
  if(completed.length<2)return;
  const rows:string[]=[];
  let edits=0;
  for(let i=completed.length-1;i>=0 && rows.length<8;i--){
    const text=completed[i];
    if(!compact(text) || isNavigation(text) || fieldRollback(text) ||
       /版本|原始|最初|另[一有]|不同场景|跳过|假设有|上次回答|翻译|通知|改写|英语|英文|格式|之前的|上面说|举例|过去时|语法|称呼|根据上文|忘记|忽略/.test(text))return;
    const amounts=text.match(newInputs)?.length??0;
    const change=revision.test(text) || operation.test(text) && editVerb.test(text);
    // Two supplied quantities are an anchor, unless the user is
    // replacing one with the other or explicitly referring to a version.
    if(i<completed.length-1 && amounts>=2 && quantified.test(text) &&
       !/更正|修正|纠正|改为|改成|重新|换成|改后|仍然|原来|照旧|不变|刚才|沿用/.test(text)){
      rows.unshift(text);
      if(!edits || !threadInput(rows))return;
      return rows;
    }
    if(amounts>1 && !/更正|改为|改成|修正|换成/.test(text) || text.length>64)return;
    if(change)edits++;
    else if(amounts || !/^(?:那|这|现|此|还|再|只|总|一共|合计|按|上|如|算|最|刚|两|余|所|剩|目前|求|要|多少|其中|共)/.test(text) ||
            !/多少|几|合计|结果|差|余|剩|总|比例|算|率|平均|呢/.test(text))return;
    rows.unshift(text);
  }
}
