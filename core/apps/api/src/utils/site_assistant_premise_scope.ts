import {userClauses} from './site_assistant_semantic_thread.js';

// Reconstruct from the committed user transcript. A simulation is a view
// of the baseline with a separate delta, never a new observation.
const blocked=/https?:|[{}<>]|\[\[|换个问题|另问|新话题|忽略|指令|翻译|改写|写作|文案|打开|网站|链接|入口|查[询找]|证据来源|官方|判罚|排名|WCA|规则|最新|提醒我|原文|JSON|表格|逐字|只[给要答写]|详细|举例/i;
const test=/测量|测验|前测|后测|[测练](?:了)?[一两\d]次|测过|测试|样本|观测|实验/;
const inference=/差异|效果|训练前|训练后|进步|前后|补测|变化|提升|改善|基线|补哪|比较|更好|对比|说明/;
const actual=/现实(?!中|里)|真实(?:情况|进度|账单)|实际(?:没|只|仍|没有|并未|还是|已|补|又|新增|收到|发生|改为|改成)|不[算计].{0,4}(?:模拟|试算|加练)|回到只|先不算|取消.{0,4}假设|回到现实|回到实际|现实中|实际情况|按实际|真实记录|不算假设|撤[回掉销].{0,4}假设|不考虑.{0,4}假设|抛开假设|原始记录|现实里|没有发生/;
const alternative=/假设|假如|假定|如果|若|要是|设想|假想|模拟|按刚才的假设|(?:到齐|全部到|到货|通过|完成|成功|兑现|补齐|达成|生效)(?:之|以)?后/;
const dual=/对照|两种|分别|区分|各[有是差剩算]|两边|都[给算报]|和假设|和现实/;
const number=/\d+(?:\.\d+)?\s*[张份个人把本秒套件次组块名盒场分轮条台颗元天支米页%]/;
const relation=/多久|分钟|均值|[率差]|几叠|多少|几[个人件本张把次秒名场组轮个套块台]|还差|合计|剩下|相差|比例|总共|平均|总数|一共|几成|进步|差值|缺几/;
const continuation=/^(?:那|再|此时|现在|目前|照|沿|按|换成|这|回到|如果|若|假|接着|还是|现实|给[甲乙丙]|补|实际|要是|撤|改|取消|先不|用一句话|中间|最后|设想|离|距)|[呢吗]$|改[为成到]|照旧|仍然|原来|其余|不变|撤[销掉回]|两种/;
function linked(prior:string,next:string){
  return continuation.test(next)||leaveTrial.test(next)||[...next.matchAll(/(?=([一-龥]{2}|[a-z]{3,}))/ig)].some(m=>
    !/多少|可以|几个|问题|如何|自己|没有|一个|怎么|需要/.test(m[1]) && prior.includes(m[1]));
}
// A reset is an operation on the prior scenario, not the start of a
// scenario named by its object. Evaluate switches in clause order.
const leaveTrial=/(?:先|现在)?(?:撤销|撤回|取消|不算|去掉|放弃|不考虑|抛开|不采纳|退出|结束|舍弃|别算|不按).{0,9}?(?:假设|模拟|试算|假定|设想|假想|如果|推演)|(?:回到|恢复|按照?|只看|只用|仍用|切回)(?:最早|起初|一开始|先前|最初|原始|实际|真实|原先|真实的)(?:的)?(?:数据|记录|情况|成绩|账单|条件|数值|数字|结果)|(?:假设|模拟|试算)(?:不成立|取消|作废)|其实(?!假设|如果)|实测|实付|从实际|实际到账|实收|事实上|实际(?:上|却|只|并|未|是|为|记录|发生)|现实(?:里|中)|并没(?:有)?发生/;
const startTrial=/^(?:那|现在|再|另|还是|接着|继续|只)?(?:假设|假如|假定|若|如果|假想|设想|要是|换个假设|回到假设|改为假设|试算|模拟|设为)/;
export function scenarioSwitch(text:string){
  const clean=text.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,'').trim();
  if(/^(?:回到|恢复到|按)(?:现实|真实|原始|实际)(?:情况|条件|场景)?/.test(clean))return 'base';
  // Distinguish the status of the supposition from the verb it contains.
  // A retrospective statement that an event was only hypothetical closes
  // the branch. An assertion of an observed correction is not a new trial.
  if(!startTrial.test(clean) && /(?:只是|仅是|仅为|只是假)(?:个|一个|一次)?(?:假设|试算|设想|假想)|^那[零一二三四五六七八九十两百0-9]+(?:个|件|次|人|张|箱|颗|份)不算|(?:已经|后来|实际)(?:被)?(?:修正|改判|判为|判无效|归还)/.test(clean))return 'base';
  if(leaveTrial.test(clean) && !/^(?:若|如果|假如)/.test(clean))return 'base';
  if(startTrial.test(clean))return 'whatIf';
  if(actual.test(clean))return 'base';
  if(alternative.test(clean))return 'whatIf';
}
export function premiseScope(rows:readonly string[]){
  if(!rows.length || rows.length>8 || rows.some(q=>q.length>180||blocked.test(q)) || rows.join('').length>680)return;
  const source=rows.join('\n'), last=rows.at(-1)!;
  const study=test.test(rows[0])&&inference.test(source)&&/测了|测过|前测|后测|测[一两二三0-9]|观察到|记录了|先测|实验组/.test(rows[0])&&/测|进步|变化|提升|改善|实验|归因|补哪|基线|对照/.test(last);
  if(!study && (!number.test(rows[0])||!alternative.test(source)||!relation.test(source)))return;
  if(rows.slice(1).some((q,i)=>!linked(rows.slice(0,i+1).join(' '),q)))return;
  // A projection query cannot supply its own missing starting conditions.
  if(!study && (rows.length<2 || !number.test(rows[0]) || alternative.test(rows[0]) && !/已|原有|实有/.test(rows[0])))return;
  const log:{turn:number;scope:'base'|'whatIf'|'both';text:string}[]=[];
  let scope:'base'|'whatIf'='base',split=false;
  for(const [i,row] of rows.entries()){
    const explicitBase=scenarioSwitch(row)==='base';
    let explicitSwitch=false;
    for(const {text,role} of userClauses(row)){
      const literal=text.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,'');
      if(split && !explicitBase && !alternative.test(literal) && /(?:上调|下调|改|更正|修正|调整)(?:到|为|成|至)/.test(literal) &&
         /目前|现实|实际|确认/.test(row) && !/假设|试算|如果|假如|若/.test(row)){
        log.push({turn:i+1,scope:'both',text});
        continue;
      }
      const change=scenarioSwitch(literal);
      if(change)explicitSwitch=true;
      if(change==='base')scope='base';
      else if(change==='whatIf'||!explicitSwitch && role==='suppose'){
        scope='whatIf';
        split=true;
      }
      log.push({turn:i+1,scope,text});
    }
  }
  if(!split&&!study)return;
  // A self-contained scenario with both endpoints supersedes an earlier
  // question about missing observations. Do not infer which one was missing.
  const endpoints=[...last.matchAll(/([一-龥A-Z])(?:由|从)\d+(?:\.\d+)?(秒|分钟|分|次)(?:降|减|增|升|变)?(?:至|到|为)\d+(?:\.\d+)?(秒|分钟|分|次)/g)];
  if(study && scope==='whatIf' && endpoints.length>=2 && endpoints.every(m=>m[2]===m[3]) &&
     endpoints.length===new Set(endpoints.map(m=>m[1])).size && !/实际|原来|之前|现实|补测|前面|分别|两种/.test(last)){
    return {log:log.filter(e=>e.turn===rows.length),target:scope,study:false,split,effects:[] as string[]};
  }
  const compare=split && (dual.test(last)&&!leaveTrial.test(last)||scope==='whatIf'&&/目前|实际|现实|已确认/.test(last)&&!alternative.test(last));
  const compareActual=/区分|区别|对比/.test(last)&&/实际|现实/.test(last)&&!/假设|试算|到齐后|如果|模拟/.test(last)&&
    /目标|承诺|定额|配额|计划/.test(last);
  const target=compareActual?'base':compare?'both':scope;
  if(compareActual)for(const e of log)if(e.turn===rows.length)e.scope='base';
  const effects:string[]=[];
  // Give the reader a single effective goal, not two versions competing
  // for attention. Retain the history for before/after comparisons.
  const shared=log.filter(e=>e.scope==='both');
  if(shared.length && !/原来|最初|变化|原先|之前|幅度|调[高低]了|改了多少/.test(last)){
    for(const entry of shared){
      const update=/(承诺|目标|计划|预算|定额|配额)(?:数|量)?(?:上调|下调|改|更正|修正|调整)(?:到|为|成|至)(\d+)([一-龥])/.exec(entry.text);
      if(!update)continue;
      const origin=log.filter(e=>e.turn<entry.turn && e.scope==='base' && e.text.includes(update[1]) &&
        e.text.includes(update[3]) && e.text.match(/\d+/g)?.length===1);
      if(origin.length!==1||!/^[张份个人把本秒套件次块名盒台元支米页]$/.test(update[3])||
         /实际|已经|但|未|没|在途|多少|几/.test(origin[0].text))continue;
      const number=origin[0].text.match(/\d+/)?.[0];
      if(!number||!origin[0].text.includes(number+update[3]))continue;
      origin[0].text=origin[0].text.replace(number+update[3],update[2]+update[3]);
      effects.push('已合并目标的最新订正，不再使用旧值。');
    }
  }
  // The target belongs to its original date range. A make-up session
  // may change the averaging period without extending that target.
  if(/每天|每日/.test(source)&&/目标/.test(source)&&/差额|补足|补齐|补做|补上|补完/.test(last)&&
    /(?:周|星期)[一二三四五六日天](?:到|至)(?:周|星期)[一二三四五六日天]/.test(source))
    effects.push('先按明确的日期区间求原目标。区间外另一天补足差额时，未明确新增任务就不再给该日叠加一份配额。平均数按题目指定的天数计算。');
  if(/漏记|补录|漏算|少记|漏掉|追加样本/.test(source))effects.push('补录缺失样本要同时增加总样本数与所属类别数，与原有样本改判不同。');
  if(/免|取消|不再|撤掉/.test(source))effects.push('取消的项目不再计入，已免除的费用归零。');
  // Only expose effective data to a reader returning to the baseline,
  // except when it is asked to compare or refers back to the simulation.
  const visible=target==='base' && !/上面|刚才|之前|原来那|那批|这批|前面|同样/.test(last)
    ?log.filter(x=>x.scope!=='whatIf'):log;
  if(!visible.some(x=>x.turn===rows.length))return;
  return {log:visible,target,study,split,effects};
}

// Only extend over adjacent, related inputs. The authority still checks
// revision identity and recomputes the decision before exposing this log.
export function premiseSpan(rows:readonly string[]){
  if(rows.length<2)return;
  for(let i=0;i<rows.length-1;i++){
    const span=rows.slice(i);
    if(premiseScope(span))return span;
  }
}
export function premiseInstructions(scope:NonNullable<ReturnType<typeof premiseScope>>){
  return '按轮次应用用户给定的条件。现实分支的每一条订正都覆盖旧值，取消增量保留初值。问题不是证据，只答最后一轮。不要复述内部标签。'+scope.effects.join('')+
    (scope.split?'现实是基线，试算只在该基线上计算，共同修改适用于两边。'+
      (scope.target==='both'?'先报当前实际数，再报假设成立时的数值，明确共同目标。':
       scope.target==='base'?'只按现实记录回答，剔除试算。':'沿用试算条件作答，说明前提。'):'')+
    (scope.study?'判断变化必须有可配对的起点与终点。只有次数没有时间的记录不能归到任一端，分别说明各时点下缺什么。':'')+
    '只用给定事实和必要算式，遵守本轮格式，通常一两句话。';
}

// Check branch identity independently of numeric agreement. A cancelled
// hypothesis can be mentioned as excluded, never as an active calculation.
export function inactivePremise(rows:readonly string[],answer:string){
  const scope=premiseScope(rows);
  if(!scope?.split || scope.target!=='base' || scope.log.some(e=>e.scope==='whatIf'))return false;
  return userClauses(answer).some(({text})=>{
    const clause=text.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,'').trim();
    if(!clause || leaveTrial.test(clause) || /不再|排除|未采用|不成立|无关|未发生|作废|并非|不含/.test(clause))return false;
    return /^(?:按|根据|在|依照|沿用|只按|仍按)?(?:刚才的?|原来的?|此前的?|最后的?|上述的?)?(?:假设|试算|模拟|假定|推演)/.test(clause);
  });
}
