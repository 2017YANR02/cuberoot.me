import {restoredField} from './site_assistant_branch.js';
import {semanticThread,userClauses} from './site_assistant_semantic_thread.js';

// One reducer owns both the current values and their source indices. It
// never turns a proposed change into a fact or takes values from answers.
export function analyzeScope(turns:readonly string[]){
  const clauses=turns.map(userClauses);
  return {conditions:resolveConditions(turns,clauses),semantic:semanticThread(turns,clauses)};
}

export function resolveConditions(turns:readonly string[],clauses?:readonly ReturnType<typeof userClauses>[]){
  const fields=new Map<string,{value:string;turn:number}>();
  // Index explicit baselines separately. Promote one only when a later
  // operation actually mutates that key. A variable in a problem statement
  // must not change the classification of a standalone request.
  const initial=new Map<string,{value:string;turn:number}>();
  const keep=new Set<string>();
  const priorValues=new Map<string,{value:string;turn:number}[]>();
  // Keep a version cursor independent of interrogative turns. When the
  // previous revision only changed a sibling field, this slot is unchanged.
  let revision=-1;
  const instruction=(text:string)=>text.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,'_');
  function assign(key:string,value:string,turn:number){
    const previous=fields.get(key)??initial.get(key);
    initial.delete(key);
    if(previous && previous.turn!==turn){
      if(!priorValues.has(key))priorValues.set(key,[]);
      priorValues.get(key)!.push(previous);
    }
    fields.set(key,{value,turn});
    keep.delete(key);
  }
  const probes:number[]=[];
  let replacement:{turn:number;value:string}|undefined;
  let indexed=turns.length>=2 && turns.length<=24 && turns.join('').length<=2400;
  const last=turns.at(-1)??'';
  for(const [turn,row] of turns.entries()){
    const compact=instruction(row).normalize('NFKC').replace(/\s/g,'');
    if(/换个(?:问题|话题)|换话题|新话题|新问题|重新开始|另(?:问|一道)|[{}<>]|https?:/.test(compact)){
      indexed=false;
      fields.clear();initial.clear();
      priorValues.clear();
      keep.clear();
      replacement=undefined;
      continue;
    }
    let changed=false;
    for(const {text,role} of clauses?.[turn]??userClauses(row)){
      if(role==='check'||role==='suppose')continue;
      const rollback=restoredField(text);
      if(rollback){
        const {key,previous}=rollback;
        const versions=priorValues.get(key)??[];
        const current=fields.get(key);
        const target=previous ? [...versions,...(current?[current]:[])].reverse().find(v=>v.turn<revision)
          : versions[0]??current;
        // If the original value was implicit, leave this slot unresolved.
        // A sibling field must never be rolled back with it.
        if(target && (previous || target.turn===0))assign(key,target.value,turn);
        else {
          fields.delete(key);
          priorValues.delete(key);
          keep.delete(key);
        }
        changed=true;
        continue;
      }
      if(role==='restore'||/撤回|还原|作废|改回原版/.test(instruction(text))){
        // Bare restores need the branch resolver, never guess the target.
        // When the selector already supplied just the root, keep its fields.
        if(turn!==1 || !/^(?:请)?(?:恢复|还原|回到|换回|切回)(?:到)?(?:最初|第一版|原稿)$/.test(text)){
          indexed=false;
          fields.clear();initial.clear();
          priorValues.clear();
          keep.clear();
          replacement=undefined;
        }
        continue;
      }
      const clause=text.replace(/^(?:(?:现在|这次|然后|接下来|另外|请|只|再|把|将|其中|仅|的确)\s*)+/,'');
      if(/如果|是否|假如|若|要是|能否|可以|还是|或者|不要|不再|不是|^别|不能|不改|哪|什么|多少|几[点个时分]|吗|呢|用不用|要不要|行不行|会不会/.test(instruction(clause)))continue;
      const edit=/^([一-龥A-Za-z]{1,10}?)\s*(?:改为|改成|换成|替换为|更正为|调整为|更新为|变更为|修正为|改到|移至|定为|挪到|实际是)\s*(.{1,40})$/.exec(clause);
      const same=/^([一-龥A-Za-z]{1,10}?)(?:不变|保持原样|照旧)$/.exec(clause);
      const implicit=/^(?:换成|改用|换用|改成)(.{1,42})$/.exec(clause);
      const declaration=role==='given' && /^([一-龥A-Za-z]{1,10}?)\s*(?:为|是|[:：=])\s*([^，。<>“”「」"=]{1,32})$/.exec(clause);
      if(declaration && !edit && !/[和与及或]|不$/.test(declaration[1]) && !/可能|预计|也许|暂定|大约|尚未|待定|不确定/.test(clause)){
        const [,key,value]=declaration;
        if(fields.has(key)){assign(key,value,turn);changed=true;}
        else initial.set(key,{value,turn});
      }else if(edit){
        const key=edit[1].replace(/^(?:其他|其余|原来的|原有的)/,'');
        if(!key || /[和与及或]|不$|[“”「」"]/.test(key))continue;
        assign(key,edit[2],turn);
        changed=true;
      }else if(same){
        keep.add(same[1]);
      }else if(implicit){
        replacement={value:implicit[1],turn};
        const noun=/的([一-龥]{1,5})$/.exec(implicit[1])?.[1];
        if(noun)assign(noun,replacement.value,turn);
        changed=true;
      }
    }
    if(changed)revision=turn;
    if(turn>0 && turn<turns.length-1 && !changed && !/[0-9]|若|改|变|更正|假|如果|要是|增加|减少|换|补|加|减|撤|取消|反转|改用|转为|翻译|另|挪|推迟|提前/.test(compact) &&
       /^(?:能否|是否|为什|怎样|如何|那|这样|谁|现在|还|怎么|具体|哪个|到底|这|刚才|因此|可以|所以|有没|应|算|需要|只问|几|多少|是不是)/.test(compact) && /[?？吗呢]$/.test(compact))
      probes.push(turn);
  }
  const current=Object.fromEntries([...fields].map(([key,item])=>[key,{...item,retained:keep.has(key)}]));
  const variable=/(?:检查|考察|探究|验证|检验|研究|测试|观察|比较|只看)([一-龥]{1,8})的(?:影响|作用|效果)/.exec(last)?.[1];
  const assigned=Object.fromEntries([...fields].map(([key,{value,turn}])=>[key,{at:turn,value}]));
  const superseded=[...priorValues].flatMap(([key,values])=>
    [...new Set(values.map(x=>x.value))].filter(value=>value!==current[key].value).map(value=>({key,value})));
  return {
    superseded,
    frame:fields.size || variable || replacement ? {current,variable,replacement} : undefined,
    timeline:indexed && (probes.length || fields.size) ? {assigned,probes} : undefined
  };
}

export function conditionFrame(turns:readonly string[]){
  return resolveConditions(turns).frame;
}
export function bindingHistory(turns:readonly string[]){
  return resolveConditions(turns).timeline;
}

// A historical value can appear in a comparison. Reject only an explicit
// assertion about the live field, never a substring of a longer value.
export function staleAssignment(conditions:ReturnType<typeof resolveConditions>,answer:string){
  if(!conditions.superseded.length)return false;
  const claims=userClauses(answer).filter(c=>c.role!=='suppose' && c.role!=='check');
  return conditions.superseded.some(({key,value})=>claims.some(({text})=>{
    const claim=text.replace(/^(?:当前|现在|最新|目前|确认|最终|新的|本次|调整后|更正后)+/,'');
    if(!claim.startsWith(key))return false;
    const asserted=claim.slice(key.length).trim().replace(/^(?:仍然|仍|已|现在|最终)?(?:为|是|改为|改成|定为|确定为|[:：=])/,'').trim();
    return asserted===value;
  }));
}

// Check only current, unqualified dimensional assertions. A result in
// another unit, a historical comparison and a hypothesis need separate proof.
export function conflictingBinding(conditions:ReturnType<typeof resolveConditions>,answer:string){
  const slots=conditions.frame?.current;
  if(!slots)return false;
  const scalar=(v:string)=>/^([+-]?\d{1,10}(?:\.\d{1,6})?)\s*([a-zA-Z一-龥%]{1,4})$/.exec(v.normalize('NFKC').trim());
  return userClauses(answer).some(({text,role})=>{
    if(role==='suppose'||role==='check')return false;
    const claim=/^(?:当前|现在|最新|目前|确认|最终|新的|本次|调整后|更正后)*([一-龥A-Za-z]{1,10}?)\s*(?:仍然|仍|已)?(?:为|是|改为|改成|定为|确定为|[:：=])\s*(.+)$/.exec(text);
    if(!claim || !Object.hasOwn(slots,claim[1]))return false;
    const a=scalar(slots[claim[1]].value),b=scalar(claim[2]);
    return !!(a && b && a[2]===b[2] && Number(a[1])!==Number(b[1]));
  });
}

export function replacementGoal(requests:readonly string[]){
  const last=requests.at(-1);
  if(requests.length<2 || !last || !/^(?:换成|改用|改成|换用)[^，,。]{3,42}呢[？?]?$/.test(last) ||
     /不变|其他|原先|原来|比较|之前|还原|改回|仍|只改|其他条件|翻译|引用|保留|除了/.test(requests.join('')))return;
  const clauses=requests[0].split(/[，,；;。]/);
  const goal=clauses.pop();
  if(!goal || !clauses.length || !/(?:会|是否|能否|怎样|如何).+[吗呢？?]$/.test(goal))return;
  if(!requests.slice(1,-1).every(q=>/^(?:说一下|解释|为什么|为何|请解释|说说)/.test(q) && !/若|换|改|假如|设|如果/.test(q)))return;
  // A direction and a magnitude are two claims. A setup can determine
  // the former without supplying a scale for the latter.
  const setup=last.replace(/^(?:换成|改用|改成|换用)|呢[？?]?$/g,'');
  const effect=/(明显|显著|大幅|大大)(上升|下降|升高|降低|变大|变小|增加|减少|改善|提高|加快|变慢|变快|缩短|延长)/.exec(goal);
  return effect ? {setup,goal,direction:goal.replace(effect[0],effect[2]),degree:effect[1]}:{setup,goal};
}

export function methodIssues(question:string,answer:string){
  const variable=conditionFrame([question])?.variable;
  if(!variable || !/怎样|怎么|如何|设计|实验/.test(question))return [];
  const fixed=new RegExp('(?:保持|固定|控制|保证|确保)'+variable+'(?:相同|不变|一致)|(?:相同|一样)的'+variable);
  if(fixed.test(answer) && !answer.includes('不同'+variable) && !answer.includes(variable+'不同'))
    return ['本轮检验的变量是'+variable+'，应改变它并控制其他条件，不能将它保持不变。'];
  if(!answer.includes(variable) && !/无法|不能|不宜|不足/.test(answer))
    return ['实验没有交代如何改变目标变量“'+variable+'”。说明对照、保持不变的条件及共同观测量。'];
  return [];
}
