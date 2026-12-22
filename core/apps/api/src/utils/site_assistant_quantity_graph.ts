// A derived value stays linked to its parent until explicitly replaced.
// Read-only projections (totals, shares and differences) never write back.
type Term={value:number}|{parent:string;factor:number;offset:number};
type View='amount'|'total'|'gap'|'change'|'ratio'|'part';
type Projection={view:View;name?:string;direction?:number};

function evaluate(terms:Map<string,Term>){
  const values=new Map<string,number>();
  for(const [key,term] of terms){
    const n='value'in term?term.value:Number(values.get(term.parent))*term.factor+term.offset;
    if(!Number.isSafeInteger(n) || n<0)return;
    values.set(key,n);
  }
  return values;
}
const sum=(values:Map<string,number>)=>[...values.values()].reduce((x,y)=>x+y,0);
function reduced(a:number,b:number,separator:string){
  if(!b)return;
  let x=a,y=b;
  while(y)[x,y]=[y,x%y];
  return a/x+separator+b/x;
}
const label='(?:星期[一二三四五六日天]|周[一二三四五六日天]|第[一二三四五六七八九十]天|[甲乙丙丁](?:[一-龥]{0,3}?))';
const unit='(?:千克|公斤|克|毫米|厘米|千米|米|元|页|台|件|张|本|个|人|枚|份|箱|支|册|只|名|升|毫升)';
const direct=new RegExp('^('+label+')(?:生产|打印|印刷|印|收|售出|有|产|读|写|做|完成|装|买|重|为|共)?了?(\\d{1,7})('+unit+')$');
const relative=new RegExp('^('+label+')比('+label+')(多|少)(\\d{1,7})('+unit+')$');
const multiple=new RegExp('^('+label+')(?:是|为)('+label+')的?([一二两三四五六七八九十]|\\d{1,3})倍$');
const ratio=new RegExp('^(?:[一-龥]{1,8}里)?('+label+')(?:与|和|跟|及)('+label+')(?:的)?(?:质量|数量|收入|重量)?(?:之)?比(?:为|是)?(\\d{1,5})(?::|比)(\\d{1,5})$');
const total=new RegExp('^(?:共|总共|合计|总计|总量|总重)(?:有|是|为)?(\\d{1,7})('+unit+')$');
const replacement=new RegExp('^(?:现在|再|只|若|将|把|只把|如果){0,4}('+label+')(?:的)?(?:数字|数量|产量|质量|重量)?(?:修为|修改为|更正为|改成|改为|改报|调整到|换成|变成)(\\d{1,7})('+unit+')?$');
const transfer=new RegExp('^(?:现在|再|又|再从|从){0,3}('+label+')(?:里)?(增加|补进|拿走|取走|移出|加进|减少|倒入|放进|放入)(?:了)?(\\d{1,7})('+unit+')$');
const addTo=new RegExp('^(?:现在|再|又){0,3}(增加|补进|拿走|取走|移出|加进|减少|倒入|放进|放入)(?:了)?(\\d{1,7})('+unit+')('+label+')$');
const times=(v:string)=>Number(v)||'零一二三四五六七八九十'.indexOf(v.replace('两','二'));

function project(clause:string,values:Map<string,number>,measure:string):Projection|undefined{
  const names=[...values.keys()].filter(k=>clause.includes(k));
  const words=clause.replace(/^(?:问|求|报|只报|重算|重新算|此时|现在|当前|新的|那么|这时|按现在){0,4}/,'').replace(/(?:呢|了|是多少|多少|(?<!之)几)?[?]?$/,'');
  const tail=words.endsWith(measure)?words.slice(0,-measure.length):words;
  if(/^(?:总数|总量|合计|总计|总产量)(?:增加|减少|变动|变化)(?:了)?(?:多少|几)?$/.test(tail))
    return {view:'change',direction:tail.includes('减少')?-1:tail.includes('增加')?1:0};
  if(/^(?:两者|三者|这些|各自|三天|两天|四天|三条线|两条线)?(?:一共|加在一起|合起来|总共|总量|总和|总数|合计|总计|总产量)(?:有|为|是)?(?:多少|几)?$/.test(tail) && !tail.startsWith('各自'))return {view:'total'};
  if(values.size===2){
    const [left,right]=values.keys();
    // A symmetric gap may name both operands in either order. Never strip
    // arbitrary initials, which might match two unrelated subjects.
    const pairs=[[left,right]];
    // The same commodity suffix may be omitted from both labels.
    if(left[0]!==right[0] && left.length>1 && left.slice(1)===right.slice(1) && /^[甲乙丙丁]/.test(left) && /^[甲乙丙丁]/.test(right))
      pairs.push([left[0],right[0]]);
    const prefix=pairs.flatMap(([a,b])=>['和','与','跟','及',''].flatMap(join=>[a+join+b,b+join+a]))
      .find(pair=>tail.startsWith(pair));
    const bare=prefix?tail.slice(prefix.length):tail;
    if(/^(?:两者|二者)?(?:还差|差|相差|差距)(?:了|为|是)?(?:多少|几)?$/.test(bare))return {view:'gap'};
    if(/^(?:新|现在的|两者的|最简)?比(?:是|为|是多少|多少)?$/.test(words))return {view:'ratio'};
  }
  if(names.length===1){
    const name=names[0],rest=tail.replace(name,'');
    if(/^(?:还|现|现在)?(?:有|是|为|生产|打印|完成|产|读|写|做|剩)?(?:了)?(?:多少|几)?$/.test(rest))return {view:'amount',name};
    if(/^占(?:总量|总数|整体)(?:的)?几分之几$/.test(rest))return {view:'part',name};
  }
}

// No dropped clauses or inferred currencies. Unknown instructions fall
// through to the normal task planner. Only accept complete user histories.
export function quantityGraph(messages:string[]){
  if(!messages.length || messages.length>12 || messages.some(v=>!v || v.length>160 ||
    /贷款|股票|药|诊断|网站|联网|解释|怎么算|步骤|列式|平均|最新消息|字数|公示|约为|至少|大约|往年/.test(v)))return;
  const terms=new Map<string,Term>();
  let measure='',previous=0;
  let view:Projection|undefined;
  for(const [turn,message] of messages.entries()){
    const clauses=message.normalize('NFKC').replace(/\s/g,'').split(/[,;。?]/).filter(Boolean);
    const changed=new Set<string>();
    const before=evaluate(terms);
    if(!before || !clauses.length)return;
    let goal:Projection|undefined;
    for(let i=0;i<clauses.length;i++){
      const clause=clauses[i];
      if(goal){
        if(goal.view==='ratio' && clause==='报最简比')continue;
        return;
      }
      if(!turn){
        const pair=ratio.exec(clause);
        if(pair && !terms.size){
          const t=total.exec(clauses[++i]??'');
          if(!t || pair[1]===pair[2] || !+pair[3] || !+pair[4])return;
          const first=Number(t[1])*Number(pair[3])/(Number(pair[3])+Number(pair[4]));
          if(!Number.isSafeInteger(first))return;
          measure=t[2];
          terms.set(pair[1],{value:first});terms.set(pair[2],{value:+t[1]-first});
          continue;
        }
        const diff=relative.exec(clause),scale=multiple.exec(clause);
        const fixed=diff||scale?null:direct.exec(clause);
        const match=fixed??diff??scale;
        if(match){
          const key=match[1];
          if(terms.has(key)||terms.size>=10 || /比|不|没|约|至少|大于|小于|至多|少于|多于|超|差|倍|均|各|共|总|增|减|或|少|多|借|负/.test(key))return;
          if(fixed){
            if(measure && measure!==fixed[3])return;
            measure=fixed[3];terms.set(key,{value:+fixed[2]});
          }else{
            if(!terms.has(match[2]) || diff && diff[5]!==measure || scale && times(scale[3])<1)return;
            terms.set(key,{parent:match[2],offset:diff?+diff[4]*(diff[3]==='多'?1:-1):0,factor:scale?times(scale[3]):1});
          }
          continue;
        }
      }else{
        if(/^(?:差额和倍数|差和倍数|差额|倍数|其余|其他|剩下的)(?:都)?(?:照旧|不变)$/.test(clause))continue;
        const alt=addTo.exec(clause),set=replacement.exec(clause),update=transfer.exec(clause);
        if(alt||set||update){
          const name=alt?.[4]??set?.[1]??update![1];
          const u=alt?.[3]??set?.[3]??update?.[4];
          if(!terms.has(name) || changed.has(name) || u && u!==measure)return;
          const term=terms.get(name)!;
          if(set)terms.set(name,{value:+set[2]});
          else{
            const delta=Number(alt?.[2]??update![3])*(/取走|拿走|减少|移出/.test(alt?.[1]??update![2])?-1:1);
            if('value' in term)term.value+=delta;
            else term.offset+=delta;
          }
          changed.add(name);
          continue;
        }
      }
      goal=project(clause,before.size?before:new Map([...terms.keys()].map(k=>[k,0])),measure);
      if(!goal || turn===0 && goal.view==='change')return;
    }
    if(!turn && (terms.size<2 || !goal) || !goal && !changed.size)return;
    // Don't infer a direction for a new edit from a previous change report.
    if(!goal && view?.view==='change')return;
    if(changed.size)previous=sum(before);
    if(goal?.view==='change' && !changed.size)return;
    view=goal??view;
    if(!evaluate(terms))return;
  }
  const values=evaluate(terms);
  if(!values || !view)return;
  const [a,b]=values.values(),totalNow=sum(values),delta=totalNow-previous;
  if(!Number.isSafeInteger(totalNow))return;
  let value:string|undefined;
  switch(view.view){
    case 'amount':value=values.get(view.name!)+measure;break;
    case 'part':value=reduced(values.get(view.name!)!,totalNow,'/');break;
    case 'ratio':value=reduced(a,b,':');break;
    case 'total':value=totalNow+measure;break;
    case 'gap':value=Math.abs(a-b)+measure;break;
    case 'change':
      if(view.direction && view.direction*delta<0)return;
      value=(view.direction?'':delta<0?'减少':delta>0?'增加':'')+Math.abs(delta)+measure;
  }
  if(value===undefined)return;
  return {value,state:{terms:Object.fromEntries(terms),values:Object.fromEntries(values),view,measure,previous,totalNow}};
}

// Store ambiguity in the user turn sequence, not in generated prose. A
// choice is converted to the same explicit edit a user may type by hand.
// After a selection replay normal projections against the amended sequence.
export function resolveQuantityEdits(messages:string[]){
  if(!messages.length || messages.length>12)return;
  const edit=/^(?:请|那|只|再|现在|把它|把这个){0,3}(?:改为|改成|修正为|调整为|换成)(\d{1,7})([一-龥]{0,3})[。?？]?$/;
  const input:string[]=[];
  let pending:{names:string[];measure:string;value:string}|undefined;
  for(const raw of messages){
    const current=raw.normalize('NFKC').replace(/\s/g,'');
    if(current.length>160)return;
    const action=edit.exec(current);
    if(action){
      const prev=quantityGraph(input);
      if(!prev || action[2] && action[2]!==prev.state.measure)return;
      const names=Object.keys(prev.state.terms);
      if(names.length<2 || names.length>5)return;
      pending={names,measure:prev.state.measure,value:action[1]};
      continue;
    }
    if(pending){
      const {names,value,measure}=pending;
      const chosen=current.replace(/^(?:我选|选|是指|说的是|我指的是)/,'').replace(/[。?]$/,'');
      const ordinal=/^第?([一二两三四五1-5])(?:项|个|条)?$/.exec(chosen);
      const choice=ordinal?names[times(ordinal[1])-1]:names.find(name=>name===chosen);
      if(choice)input.push(choice+'改为'+value+measure);
      else if(replacement.test(chosen))input.push(chosen);
      else return;
      pending=undefined;
    }else input.push(raw);
  }
  if(pending){
    const {names,value,measure}=pending;
    return {kind:'ask' as const,quantity:value+measure,
      options:names.map(label=>({label,reply:label+'改为'+value+measure}))};
  }
  const projection=quantityGraph(input);
  return projection && {kind:'computed' as const,...projection};
}
