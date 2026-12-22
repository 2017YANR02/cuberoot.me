// A question can contain a new premise followed by a proposed outcome.
// Only its asserted part is eligible for inheritance. Keep the complete
// question separately for references and for presentation transformations.
export function assertedPart(request:string){
  const clauses=request.split(/(?<=[，,。；;？?])/).map(t=>t.trim()).filter(Boolean);
  const kept:string[]=[];
  for(const part of clauses){
    if(/^(?:这样|据此|那|现在|就|这时)?(?:能否|能不能|能说|能断定|可以说|是否|是不是|怎么|如何|为什么|可否|难道|请问|请解释|说说|只答|只给|只写|帮我|给我举|举个)/.test(part) ||
       /[？?]$|吗[，,；;。]|能证明|能否推出|能否断定|可不可以|谁最|哪一个/.test(part))break;
    kept.push(part);
  }
  return kept.join('');
}

import {presentationEdit} from './site_assistant_turn_state.js';

// Keep user facts and display edits separate. A projection can be the goal
// of a rewrite but is never a premise or an operation on a quantity.
export function taskFrame(requests:string[],reference?:string){
  const current=requests.at(-1)??'';
  const source=requests[0]??'';
  const prior=requests.slice(0,-1);
  const renderOnly=!!prior.length && presentationEdit(current);
  const target=renderOnly ? prior.slice().reverse().find(t=>!presentationEdit(t)):undefined;
  const conditions=prior.slice(1).filter(t=>!presentationEdit(t));
  const referents=/(?:这|那)(?:两|几)|二者|两者|前者|后者|两种|分别|对比|比较/.test(current) && prior.length>1
    ? conditions.slice(-3):undefined;
  return {source,conditions,target,current,referents,
    // Reference answer is data for a restatement only; never use it to
    // reconstruct facts after an assumption has changed.
    restyle:renderOnly?reference:undefined};
}

// Relational reasoning over a supplied set is bounded by the facts in
// the question. Do not mistake a request to look up a ranking for it.
export function relationTask(input:string){
  const pairs=input.match(/(?:比|排在|位于|早于|晚于|先于|高于|低于|大于|小于|重于|长于|短于)/g);
  return !!pairs && pairs.length>=2 && /[长短高低早晚大小轻重快慢]|前面|后面|前后|顺序|次序|排序|第[一二三四五六七八九]|最后/.test(input) &&
    !/比赛|排名|选手|WCA|查询|统计|成绩|证据|新闻|价格|资料|查找|网址|最新|网页|链接|官方|多少|占比|人数|时间表|日期|[0-9]/i.test(input);
}

export const relationGuide='仅用题设比较关系推理。以每一轮变化后的对象为准，某对象变化后撤销涉及它的过时关系，其他对象之间的关系仍有效。按传递性判断，区分确定的极值和无法确定的其余顺序。不假定未给出的关系。只答本轮，不重答前文。第一句与最终结论须一致。';

// Binary partition B = complement(A). A implies P, B implies not P.
// Require explicit exhaustive labels, a shared predicate and an explicit
// conclusion question. Never infer exclusivity from an ordinary example.
export function classifyPartition(premises:string[]|undefined,current:string){
  if(!premises || premises.length!==3 || !/能确定|能断定|能推出|能推断/.test(current) ||
    /举例|换|若|除非|假设|原来|取消|撤销|修改|只答|英文|分别|或|反例/.test(current))return;
  const [positive,negative,closed]=premises;
  const two=/^(?:且|并且)?只有([一-龥]{2})(?:两|2)类$/.exec(closed);
  const a=/^(?:凡是|所有)([一-龥]{1,10})都(?:有|带有|贴有|贴|带|配有)([一-龥]{1,8})$/.exec(positive);
  const b=/^([一-龥]{1,8})(?:全部|都|一律)(?:没有|不带|没贴|无)([一-龥]{1,8})$/.exec(negative);
  if(!two || !a || !b || a[2]!==b[2] || a[1]===b[1])return;
  const [x,y]=two[1];
  if(x===y || !b[1].startsWith(y) || !a[1].endsWith(x+b[1].slice(1)))return;
  const label=a[2];
  const [fact,target,...extra]=current.split(/能确定|能断定|能推出|能推断/);
  if(!target || extra.length || !target.replace(/[吗呢？?。！!]+$/,'').endsWith(b[1]) ||
     /不|非|没|无|未|并|也/.test(target) || /不是|并非|不一定|无法|未必|不可能|除外/.test(fact) ||
     !['没'+label,'没有'+label,'无'+label].some(value=>fact.includes(value)))return;
  return '能。'+a[1]+'都有'+label+'，没有'+label+'就排除了'+a[1]+'。按题设只有两类，因此是'+b[1]+'。';
}

// Only accept a single strict dimension. When a value changes, remove its
// old incident edges; do not turn an unknown relation into a tie. For a
// partial order a unique source/sink is sufficient for an extremum.
export function comparisonGraph(turns:string[]){
  // A scenario introduction can describe a common setting. Only a
  // relation among the operands is a tie.
  turns=turns.map((t,i)=>i?t:t.replace(/^同[^，,。；;比高矮早晚轻重快慢]{1,14}[，,](?=[一-龥]{1,4}比)/,''));
  const preamble=/^([三四五六七八九十])[^，,。；;比]{1,7}互不相同[，,]/.exec(turns[0]??'');
  if(preamble)turns=[turns[0].slice(preamble[0].length),...turns.slice(1)];
  if(!turns.length || turns.length>24 || turns.some(t=>t.length>90 ||
     /并列|相同|一样|不比|没有比|更正|撤销|假设|英文|解释|原因|证明|为什么|数字|[0-9]|除了|之前|原来|大概|可能比/.test(t)))return;
  const edges=new Map<string,Set<string>>();
  const opposites:Record<string,string>={高:'矮',长:'短',重:'轻',快:'慢',早:'晚',大:'小'};
  let dimension='',goal='',direction='';
  let ordinals:{rank:number;axis:string}[]=[];
  const ordinalChars='一二三四五六七八九十';
  for(const [index,text] of turns.entries()){
    const parts=text.split(/[，,。；;？?！!]/).map(s=>s.trim()).filter(Boolean);
    goal='';
    ordinals=[];
    for(const [pos,clause] of parts.entries()){
      // Normalize time-of-arrival comparisons before parsing names.
      let part=clause
        .replace(/^(?:再加|新增|追加|补充|再补充|加上)(?:一条|一个)?(?:条件|关系|前提)(?=[一-龥]{1,4}(?:比|在))/,'')
        .replace(/^(?:改由|由|改为)(?=[高矮长短重轻快慢早晚大小]到)/,'从')
        .replace(/(?:单列|单独列出)$/,'')
        .replace(/^([一-龥]{1,4}?)(?:也|还|又)比/,'$1比')
        .replace(/^([一-龥]{1,4})比([一-龥]{1,4})(先|后)到$/,(_,a,b,when)=>a+'比'+b+(when==='先'?'早':'晚'))
        .replace(/^([一-龥]{1,4})在([一-龥]{1,4})之([前后])$/,(_,a,b,when)=>dimension==='早'?a+'比'+b+(when==='前'?'早':'晚'):clause)
        .replace(/^(?:仅列|列出|按照|按|从)?最?早到最?晚(?:的)?顺序$/,'按早到晚')
        .replace(/^(?:谁|哪位)(?:最)?先到$/,'谁最早')
        .replace(/^(?:谁|哪位)(?:最)?后到$/,'谁最晚')
        .replace(/^(?:现在)?(?:再|只)?补充(?=[一-龥]{1,4}(?:到得)?比)/,'')
        .replace(/^([一-龥]{1,4})到得比/,'$1比')
        .replace(/([早晚])到$/,'$1').replace(/^反过来问$/,'')
        .replace(/(?:最先|最早)到/g,'最早').replace(/最迟到|最迟/g,'最晚')
        .replace(/^按到达顺序(?:排列|列出|列)(?:所有人|全员)?$/,'按早到晚');
      if(!part)continue;
      if(!index && !pos && /^(?:已知|假设|按题设)$/.test(part) && !/比|早|晚|快|慢|先|后|高|矮/.test(part) && parts.length>=4)continue;
      if(dimension && /^(?:现在|那)?第一(?:名|位)?(?:还)?(?:有唯一答案|能确定|唯一)吗?$/.test(part))
        part='最'+dimension+'的能唯一确定吗';
      if(index && /^(?:如果|若)/.test(part) && /比/.test(part) && parts.length>1)
        part=part.replace(/^(?:如果|若)/,'').replace(/呢$/,'').replace(/还比/,'比');
      if(index && /^(?:其余|另外|其他)(?:[二两]个?人)?(?:没变|不变|照旧)$/.test(part))continue;
      if(index && /^(?:补充|加上|又来了?|加入了?|新增了?)(?:一人|一位|一个人)?[一-龥]{1,4}$/.test(part)){
        // A pronoun in the next clause binds only to this introduction.
        const name=part.replace(/^(?:补充|加上|又来了?|加入了?|新增了?)(?:一人|一位|一个人)?/,'');
        if(!name || edges.has(name) || !/^(?:只知道)?[他她]比/.test(parts[pos+1]??''))return;
        parts[pos+1]=parts[pos+1].replace(/^(?:只知道)?[他她]/,name);
        continue;
      }
      // Withdraw exactly one assertion. No other edge incident on either
      // subject is invalidated. A path through a third node can still imply it.
      const retract=index && /^(?:不再知道|撤回|去掉|取消)([一-龥]{1,4})(?:和|与)([一-龥]{1,4})的(高矮|长短|轻重|快慢|早晚|大小)(?:关系|比较)?$/.exec(part);
      if(retract){
        const [,a,b,axis]=retract;
        if(goal || !axis.includes(dimension) || !(edges.get(a)?.delete(b)||edges.get(b)?.delete(a)))return;
        continue;
      }
      if(index && /^(?:排)?第[一二三四五六七八九十][高矮长短重轻快慢早晚大小](?:和|与|、)第[一二三四五六七八九十][高矮长短重轻快慢早晚大小]的?各?是(?:谁|哪[一-龥])$/.test(part)){
        if(goal)return;
        ordinals=Array.from(part.matchAll(/第(.)(.)/g),m=>({rank:ordinalChars.indexOf(m[1]),axis:m[2]}));
        if(ordinals.some(x=>x.rank<0 || x.axis!==dimension && x.axis!==opposites[dimension]))return;
        goal=part;
        continue;
      }
      part=part.replace(/^([一-龥]{1,4})([高矮长短重轻快慢早晚大小])于([一-龥]{1,4})$/,'$1比$3$2')
        .replace(/^(?:现在|此时)?(?:还)?能(?:否)?确定(最.)吗?$/,'$1能确定吗')
        .replace(/^(?:现在|此时)?(最.)能锁定吗?$/,'$1能确定吗');
      const pair=/^([一-龥]{1,4})比([一-龥]{1,4})([高矮低长短轻重快慢早晚大小])$/.exec(part);
      const change=index && /^(?:现在|后来|这时)([一-龥]{1,4})超过了?([一-龥]{1,4})$/.exec(part);
      if(!pair && !change){
        if(/只给名字|仅报姓名|只说名字/.test(part))continue;
        // An elliptical superlative projects the same relation graph.
        const ordinal=index && direction && /^(?:只给|只报|只要|仅写|请给)?(?:排在)?第[一二三四五六七八九十](?:名|位|个)?(?:的)?(?:那个人|那位|选手)?(?:的)?(?:姓名|名字|是谁|呢)?$/.test(part);
        if(ordinal){goal=part;continue;}
        const elliptical=index && /^(?:那|现在|再看)?最[高低矮长短重轻快慢早晚大小]的?(?:呢|是哪个)?$/.test(part);
        if(goal && /^(?:给出|给|列出|列|写出)?(?:顺序|次序)$/.test(part) && direction)continue;
        if(goal || !elliptical && !/^最[早晚高矮轻重大快慢长短]的?(?:人|那位)?(?:还)?能(?:否)?(?:唯一)?确定吗?$/.test(part) && !/谁|哪位|从.+到|按.+到/.test(part) || /比|同时|以及|或|并|最.{1,3}最/.test(part))return;
        goal=part.replace(/低/g,'矮');
        const sort=/(?:从|按)([高矮长短重轻快慢早晚大小])到([高矮长短重轻快慢早晚大小])/.exec(goal);
        direction=sort && (opposites[sort[1]]===sort[2] || opposites[sort[2]]===sort[1])?sort[1]:'';
        continue;
      }
      const match=pair||change;
      if(!match || goal)return;
      const [,a,b]=match;
      if(a===b || /谁|都|更|或|[他她]|如果/.test(a+b))return;
      if(change){
        if(!edges.has(a)||!edges.has(b)||!['高','长','重','大'].includes(dimension))return;
        for(const targets of edges.values())targets.delete(a);
        edges.get(a)!.clear();
      }
      const label=pair?.[3]==='低'?'矮':pair?.[3]??dimension;
      dimension ||= Object.keys(opposites).find(key=>label===key || label===opposites[key])??'';
      if(!dimension || label!==dimension && label!==opposites[dimension])return;
      for(const name of [a,b])if(!edges.has(name))edges.set(name,new Set());
      edges.get(label===dimension?a:b)!.add(label===dimension?b:a);
    }
  }
  if(edges.size<3 || !goal || preamble && ordinalChars.indexOf(preamble[1])+1!==edges.size)return;
  const nodes=[...edges.keys()];
  const sources=nodes.filter(n=>nodes.every(k=>!edges.get(k)!.has(n)));
  const sinks=nodes.filter(n=>!edges.get(n)!.size);
  const order:string[]=[];
  let unique=true;
  while(order.length<nodes.length){
    const options=nodes.filter(n=>!order.includes(n) && nodes.every(k=>order.includes(k)||!edges.get(k)!.has(n)));
    if(!options.length)return;
    if(options.length!==1)unique=false;
    order.push(options[0]);
  }
  const state={dimension,relations:nodes.map(k=>[k,...edges.get(k)!]),sources,sinks};
  const opposite=opposites[dimension];
  if(ordinals.length){
    if(!unique || ordinals.some(x=>x.rank>=order.length))return;
    return {state,value:ordinals.map(x=>order[x.axis===dimension?x.rank:order.length-x.rank-1]).join('、')};
  }
  if(unique && (direction===dimension || direction===opposite)){
    const sorted=direction===dimension?order:[...order].reverse();
    const rank=/第([一二三四五六七八九十])/.exec(goal);
    if(!rank)return {state,value:sorted.join('、')};
    const value=sorted['一二三四五六七八九十'.indexOf(rank[1])];
    if(value)return {state,value};
    return;
  }
  const first=goal.includes('最'+dimension);
  if(!first && !goal.includes('最'+opposite))return;
  const candidates=first?sources:sinks;
  if(candidates.length===1)return {state,value:candidates[0]};
  if(!/只给|仅报|只说/.test(turns.at(-1)!))return {state,value:'不能确定。'+candidates.join('、')+'之间的相对顺序未知。'};
}
