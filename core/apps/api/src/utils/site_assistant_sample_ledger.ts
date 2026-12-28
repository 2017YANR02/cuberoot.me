import {positionalSample} from './site_assistant_sample_state.js';
// Exact decimal aggregates over an ordered multiset. Reject the whole
// reduction if an event, scope, output unit or precision is unresolved.
const number='(?:0|[1-9]\\d{0,5})(?:\\.\\d{1,4})?';
const list=new RegExp('^(?:给定|已知|有|用|算一下|请计算)?(?:这组|一组)?(?:数值|数据|数字|样本|用时|计时|记录|成绩)?(?:为|是|:)?('+number+'(?:[,、]'+number+'){1,39})(秒|米|元|个|分|克)?[,;]?(.*)$');
const update=new RegExp('^(?:请)?(?:把|将)?第(\\d{1,2})(?:项|个数|个|次|把)(?:实际是|实际为|改为|更正为|改成|换为)('+number+')(?![.\\d])');
const append=new RegExp('^(?:再|又)?(?:加入|增加|追加|补入)('+number+')(?![.\\d])');
const remove=/^(?:删掉|删除|去掉)第(\d{1,2})(?:项|个数|个|次)/;
const fields=/算术平均值?|平均数|平均值|均值|中位数|极差|总和|最大值|最小值|众数/g;
function scaled(value:string){
  const [whole,part='']=value.split('.');
  return Number(whole)*10000+Number(part.padEnd(4,'0'));
}
function render(n:number,d=1){
  // No rounding without an explicit convention. All intermediate
  // integers fit below 4e13 under the input limits.
  if((n*100)%d!==0)return;
  return String((n*100/d)/1e6);
}
export function orderedSample(rows:readonly string[]){
  if(!rows.length || rows.length>16 || rows.some(r=>r.length>184))return;
  const inputs=rows.map(r=>r.normalize('NFKC').replace(/[ \t]/g,'').replace(/[。?！!]$/,''));
  // Normalize positional numerals only in an indexed update. A single
  // scalar aggregate is closed only when every other instruction binds.
  const declared=/^([一二两三四五六七八九十]|\d{1,2})(?:把|次|项)(?:普通)?(?:训练|计时)?(?=记录|用时|数据|成绩)/.exec(inputs[0]);
  if(declared && !/普通|算术|均值|中位数|极差|总和|不去|全部计入/.test(inputs[0]))return;
  const match=list.exec(inputs[0].slice(declared?.[0].length??0));
  if(!match)return;
  const unit=match[2]??'';
  const samples=match[1].split(/[、,]/).map(scaled);
  const original=samples.slice();
  if(declared){
    const count=Number(declared[1])||'零一二三四五六七八九十'.indexOf(declared[1].replace('两','二'));
    if(count!==samples.length)return;
  }
  // A bare average of five timed solves has a separate trimming policy.
  // Only own it when the method was explicitly disambiguated.
  if(samples.length===5 && /平均/.test(match[3]) && !/普通|算术|不去|没有?去掉任何|全部计入/.test(inputs[0]) &&
    (unit==='秒'||/用时|计时|成绩/.test(inputs[0])))return;
  let metric='',bare=false;
  for(const [i,line] of inputs.entries()){
    let q=i?line.replace(/第([一二三四五六七八九])(?=把|项|次|个)/,(_,n:string)=>'第'+'零一二三四五六七八九'.indexOf(n)):match[3];
    q=q.replace(/(?:没有?去掉任何成绩的|普通的?|不去头尾的?)(?=平均|均值|中位数)/g,'')
      .replace(/(?<!算术)平均(?!数|值|速度|分配)/g,'均值')
      .replace(/^(?:把|将)?(?:末尾|最后一[次把项])(?=改为|改成|更正为)/,'第'+samples.length+'项')
      .replace(/(?:也)?告诉我(?:吧)?$/,'')
      .replace(/(?:改成|变成|会是)(?=多少[呢?。]?$)/,'')
      .replace(/^(?:现在|当前)?取(?=均值|中位数|平均|极差|总和)/,'');
    const change=i?update.exec(q):null,add=i?append.exec(q):null,drop=i?remove.exec(q):null;
    const op=change??add??drop;
    if(op){
      q=q.slice(op[0].length);
      if(unit && q.startsWith(unit))q=q.slice(unit.length);
      if(add)samples.push(scaled(add[1]));
      else{
        const at=Number(op[1])-1;
        if(at<0 || at>=samples.length)return;
        if(change)samples[at]=scaled(change[2]);else samples.splice(at,1);
      }
      if(!samples.length || samples.length>40)return;
    }
    if(i)q=q.replace(/^[,;]?(?:再)?(?:算(?:一下)?|计算|求)?(?:改后|更正后|修改后|修正后)的?(?=均值|中位数|平均|算术平均|总和|极差|最[大小]值)/,'');
    // A comparison reads both versions. Compute on unrounded samples and
    // never use a former assistant result as the reference value.
    if(i && !op && i===inputs.length-1 && original.length===samples.length){
      const comparison=/^(?:这次(?:修改|更正|调整)让)?(均值|平均值?|中位数|总和|极差)?比(?:最初|原始|原来)的?(均值|平均值?|中位数|总和|极差)?(?:增加|减少|多|少)(?:了)?(?:多少|几)(秒|米|元|个|分|克)?(?:,只问(均值|平均值?|中位数|总和|极差))?$/.exec(q);
      if(comparison){
        const names=[...new Set([comparison[1],comparison[2],comparison[4]].filter(Boolean).map(k=>k.replace(/^平均值?$/,'均值')))];
        if(names.length!==1 || comparison[3] && comparison[3]!==unit)return;
        const key=names[0],size=samples.length;
        const numerator=(s:number[])=>{
          const a=s.slice().sort((x,y)=>x-y);
          if(key==='中位数')return a[Math.floor(size/2)]+a[Math.floor((size-1)/2)];
          if(key==='极差')return a[size-1]-a[0];
          return a.reduce((x,y)=>x+y,0);
        };
        const diff=numerator(samples)-numerator(original);
        const value=render(Math.abs(diff),key==='均值'?size:key==='中位数'?2:1);
        if(!value)return;
        const answer=diff===0?'没有变化，差值为0'+unit:(diff>0?'增加':'减少')+value+unit;
        return {answer,state:{metric:key,original:original.map(x=>render(x)),current:samples.map(x=>render(x)),unit},
          task:'分别核对原始和当前两组的同一指标，使用未舍入数值相减，并说明变化方向。'};
      }
    }
    const names=q.match(fields)??[];
    if(names.length>1 || (!names.length && !op && i && !/重算|重新计算|只给数字/.test(q)))return;
    if(names[0])metric=names[0];
    bare=/(?:只|仅)(?:给|写|报|输出)数字/.test(q);
    if(q.replace(fields,'').replace(/(?:只|仅)(?:给|写|报|输出)数字|计算|重算|重新|求|请|多少|给出|当前|现在|[是为的呢再算,;:]/g,''))return;
  }
  // Bare timed position edits already have a solver with its own reasoning
  // and reconciliation contract. Keep exactly one owner for these edits.
  if(bare && unit==="秒" && rows.length>1 && positionalSample(rows))return;
  const sorted=samples.slice().sort((a,b)=>a-b),size=sorted.length,mid=Math.floor(size/2);
  let answer:string|undefined;
  if(metric==='众数'){
    const counts=new Map<number,number>();
    for(const x of sorted)counts.set(x,(counts.get(x)??0)+1);
    const top=Math.max(...counts.values());
    if(top===1)return;
    const modes=[...counts].filter(([,n])=>n===top);
    if(modes.length>1 && (bare||unit))return;
    answer=modes.map(([x])=>render(x)).join('、');
  }else if(metric==='中位数')answer=render(sorted[mid]+sorted[Math.floor((size-1)/2)],2);
  else if(metric==='极差')answer=render(sorted[size-1]-sorted[0]);
  else if(metric==='最大值')answer=render(sorted[size-1]);
  else if(metric==='最小值')answer=render(sorted[0]);
  else if(metric)answer=render(samples.reduce((a,b)=>a+b,0),metric==='总和'?1:size);
  if(!answer)return;
  // Preserve the same ordered data and metric in the chat card. Do not
  // reconstruct trimming from a coincidentally equal rounded result.
  const timed=!bare && unit==='秒' && /均值|平均/.test(metric) && size>=3 &&
    samples.every(x=>x>0 && x%10===0 && x<=864000000) && /^\d+(?:\.\d{1,2})?$/.test(answer);
  const values=samples.map(x=>render(x)!);
  return {answer:answer+(bare?'':unit),state:{values,metric,unit},
    ...(timed?{averages:[{inputs:values,trimmed:false}]}:{}),
    task:'按原顺序执行修改，保留重复项，独立核算最终统计量。'};
}

// An independent scalar check is safe only for a fully consumed numeric
// request and a single result, not an explanation with intermediate values.
export function conflictsWithSample(rows:readonly string[],answer:string){
  if(!/^[+-]?\d+(?:\.\d+)?(?:秒|米|元|个|分|克)?[。.]?$/.test(answer.trim()))return false;
  const target=orderedSample(rows)?.answer;
  if(!target || target.includes('、'))return false;
  const value=(s:string)=>Number.parseFloat(s);
  return value(target)!==value(answer);
}

// A population and its predicate are separate state. Replay each accepted
// event once. Any unconsumed clause makes the whole projection ineligible.
export function filteredSample(rows:readonly string[]){
  if(!rows.length||rows.length>8||rows.some(r=>r.length>180))return;
  const input=rows.map(r=>r.normalize('NFKC').replace(/[ \t]/g,'').replace(/[。?！!]$/,''));
  const first=/^(?:(?:我|我们)?(?:做了|测了|有|记录了)?([一二两三四五六七八九十]|\d+)?(?:次|把|个|项)?(?:成绩|数据|数值|样本)?(?:为|是|:)?)((?:\d{1,5}(?:\.\d{1,4})?[,、]){1,39}\d{1,5}(?:\.\d{1,4})?)(秒|米|元|克|分)?,(.*)$/.exec(input[0]);
  if(!first)return;
  const count=(v:string)=>Number(v)||'零一二三四五六七八九十'.indexOf(v.replace('两','二'));
  const values=first[2].split(/[、,]/).map(scaled),unit=first[3];
  if(first[1]&&count(first[1])!==values.length)return;
  let threshold:number|undefined, inclusive=false, above=false, metric='count';
  for(const [i,line] of input.entries()){
    let q=i?line:first[4];
    const insert=/^(?:再|又)?(?:增加|补入|新增|追加|加入)([一二两三四五六七八九十]|\d{1,2})(?:把|项|个|次)(?:都|均|全)?(?:是|为)(\d{1,5}(?:\.\d{1,4})?)(秒|米|元|克|分)?/.exec(q);
    if(insert){
      const n=count(insert[1]);
      if(!i||n<=0||n+values.length>64||insert[3]&&insert[3]!==unit)return;
      values.push(...Array(n).fill(scaled(insert[2])));
      q=q.slice(insert[0].length);
    }
    const cond=/^(?:若|如果|把|改为|改成)?(不超过|不高于|至多|不低于|至少|低于|小于|大于|超过|高于|刚好|正好|门槛改为|门槛改成)(\d{1,5}(?:\.\d{1,4})?)(秒|米|元|克|分)?/.exec(q);
    if(cond){
      if(cond[3]&&cond[3]!==unit)return;
      const next=scaled(cond[2]);
      q=q.slice(cond[0].length);
      if(/刚好|正好/.test(cond[1])){
        if(next!==threshold||!/^也(?:算|合格|达标)/.test(q))return;
        inclusive=true;
        q=q.replace(/^也(?:算|合格|达标)/,'');
      }else if(!cond[1].includes('门槛')){
        above=/至少|不低于|高于$|大于|超过$/.test(cond[1])&&!/^不[高超]/.test(cond[1]);
        inclusive=/^不|^至/.test(cond[1]);
      }
      threshold=next;
    }
    if(threshold===undefined)return;
    const size=/(?:还是|沿用|仍是|仍用)这([一二两三四五六七八九十]|\d+)(?:把|项|个|次)/.exec(q);
    if(size){
      if(count(size[1])!==values.length)return;
      q=q.replace(size[0],'');
    }
    const eq=/^(?:把)?(含等号去掉|去掉等号|不含等号|包含等号|含等号|加上等号)/.exec(q);
    if(eq){inclusive=!/去掉|不含/.test(eq[1]);q=q.slice(eq[0].length);}
    const views=q.match(/分数|占比|比例|几把|几个|几项|几次|多少把|多少个|多少次/g)??[];
    if(views.length>1)return;
    if(views[0])metric=/分数|比例|占比/.test(views[0])?'ratio':'count';
    if(!views[0]&&!eq&&!cond&&!insert)return;
    if(q.replace(views[0]??'','').replace(/按(?:刚才|原来|上次)(?:的)?口径|达标|合格|有|的|共|为|了|直接|只|写|报|给|改成|多少|重算|请|呢|,/g,''))return;
  }
  if(threshold===undefined)return;
  const target=threshold;
  const hits=values.filter(v=>v===target?inclusive:above?v>target:v<target).length;
  let a=values.length,b=hits;
  while(b)[a,b]=[b,a%b];
  const answer=metric==='ratio'?(hits/a)+'/'+(values.length/a):String(hits);
  return {answer,state:{values:values.map(n=>n/10000),target:target/10000,inclusive,above,metric,hits,unit},
    task:'核对全部观测值、重复次数和达标条件。计数与比例使用同一份样本。'};
}

// Keep stable attempt indices separately from the sorted view used for
// statistics. A read may change the statistic without modifying the sample.
// Fail closed on unconsumed operations, ambiguous ties and output formats.
export function attemptReduction(requests:readonly string[]){
  if(requests.length<2 || requests.length>10 || requests.some(t=>t.length>120))return;
  const lines=requests.map(t=>t.normalize('NFKC').replace(/\s/g,'').replace(/[。?！!]$/,''));
  const seed=/^(?:我|我的|记录了|给定)?(?:连续)?([三四五六七八九十]|\d{1,2})(?:把|次)(?:用时|成绩|耗时)?(?:为|是|:)?((?:\d{1,5}(?:\.\d{1,2})?秒?[、,]){2,19}\d{1,5}(?:\.\d{1,2})?)秒[,。](.+)$/.exec(lines[0]);
  if(!seed)return;
  const n=(s:string)=>Number(s)||'零一二三四五六七八九十'.indexOf(s);
  const values=seed[2].split(/[、,]/).map(t=>Math.round(parseFloat(t)*100));
  if(values.length!==n(seed[1]) || values.some(t=>t<=0))return;
  let metric='',edited=false;
  for(const [i,row] of lines.entries()){
    let q=i?row:seed[3];
    const edit=/^(?:如果|若)?(?:把|将)?(第[一二三四五六七八九十0-9]{1,2}|最[快慢]一?)(?:把|次)(?:若是|若为|改成|改为|更正为|换成|变成)(DNF|\d{1,5}(?:\.\d{1,2})?秒?)[,。]?(.*)$/i.exec(q);
    if(edit && i){
      const target=edit[1],value=edit[2];
      let at=n(target.slice(1))-1;
      if(target.startsWith('最')){
        const extremum=target.includes('慢')?Math.max(...values):Math.min(...values);
        at=values.indexOf(extremum);
        if(values.lastIndexOf(extremum)!==at)return;
      }
      if(at<0 || at>=values.length)return;
      values[at]=/^dnf$/i.test(value)?Infinity:Math.round(parseFloat(value)*100);
      if(!values[at])return;
      edited=true;
      q=edit[3];
    }
    q=q.replace(/^(?:改为|改按|按|换成|再|重新|请|求|算(?!术)|计算)+/,'').replace(/(?:的规则|多少秒|是多少|多少|呢|一下)+$/,'');
    if(/^(?:普通(?:算术)?平均|算术平均)[数值]?$/.test(q))metric='mean';
    else if(/^(?:去掉|去除|剔除)(?:一个|一把)?(?:最快(?:和|与)?(?:一个|一把)?最慢|最慢(?:和|与)?(?:一个|一把)?最快)(?:的?平均[数值]?)?$/.test(q))metric='trim';
    else if(q==='中位数')metric='median';
    else if(q==='极差')metric='range';
    else if(!edit || !metric || !/^(?:(?:原|同一|上|后一)种?(?:规则|方法|算法))?(?:重新算|重算|再算|重新计算)?$/.test(q))return;
  }
  if(!edited && metric!=='trim')return;
  const sorted=values.slice().sort((a,b)=>a-b);
  const middle=Math.floor(sorted.length/2);
  const used=metric==='trim'?sorted.slice(1,-1):metric==='median'?sorted.slice((sorted.length-1)>>1,middle+1):sorted;
  if(metric!=='trim' && sorted.includes(Infinity))return;
  const result=metric==='range'?sorted[sorted.length-1]-sorted[0]:Math.round(used.reduce((a,b)=>a+b,0)/used.length);
  const answer=Number.isFinite(result)?(result/100).toFixed(2)+' 秒':'DNF';
  return {answer,state:{centiseconds:values.map(x=>Number.isFinite(x)?x:'DNF'),metric}};
}

// Replay homogeneous quantities from the initial unit, never from rounded
// prose. Only project an exact share when every intervening edit is known.
export function portionReduction(requests:string[]){
  if(requests.length<2 || !/平均分|均分|平分/.test(requests.at(-1)!))return;
  const clean=requests.map(t=>t.replace(/[，,？?。\s]/g,''));
  const number=(t:string)=>Number(t)||'零一二三四五六七八九十'.indexOf(t.replace('两','二'));
  const share=/^(?:再|要|把余下的|把剩下的)?(?:平均分|均分|平分)(?:给|成)([1-9]\d?|[一二两三四五六七八九十])(?:个人|人|份)(?:只给|只报|只要)?每(?:人|份)(?:多少|几)?(毫升|升|克|千克)(数)?$/.exec(clean.at(-1)!);
  if(!share)return;
  const origin=/^(?:每个?|一个|一)?(?:[\u4e00-\u9fa5]{0,3}(?:杯|瓶|桶|罐|袋|盒|壶))(?:上标有|标称|容量为?|能装|装满|装有|有)?([1-9]\d{0,5})(毫升|升|克|千克)(?:把)?([1-9]\d?|[一二两三四五六七八九十])(?:个|杯|瓶|桶|罐|袋|盒|壶)(?:都|全部)?(?:装满)?(?:一共|共|合计|总计)有?(?:几|多少)(毫升|升|克|千克)$/.exec(clean[0]);
  if(!origin)return;
  const unit=origin[2];
  const count=number(origin[3]);
  if([origin[4],share[2]].some(u=>u.endsWith('升')!==unit.endsWith('升')))return;
  const scale=(u:string)=>u==='升'||u==='千克'?1000:1;
  const capacity=Number(origin[1])*scale(unit);
  let numerator=count*capacity,denominator=1;
  const ledger=[{numerator,denominator}];
  for(const t of clean.slice(1,-1)){
    const refill=/^一(?:个|杯|瓶|桶|罐|袋|盒|壶)(?:装)?满另(?:外)?一(?:个|杯|瓶|桶|罐|袋|盒|壶)(?:只有|只装|装)?(?:一半|半满|半)(?:呢|怎么算)?$/.test(t);
    const use=/^(?:再|然后)?(?:倒掉|用掉|取走|喝掉|消耗|去掉)(?:合计量|总量|余量|剩下|其中)?的?([一二三四五六七八九十1-9])分之([一二两三四五六七八九1-9])(?:余下|还剩|剩下)(?:几|多少)(毫升|升|克|千克)$/.exec(t);
    if(refill && count===2 && ledger.length===1){
      numerator=capacity*3;
      denominator=2;
    }else if(use && use[3].endsWith('升')===unit.endsWith('升')){
      const d=number(use[1]),n=number(use[2]);
      if(n>d || (ledger.length>1 && /总量/.test(t)))return;
      numerator*=d-n;
      denominator*=d;
    }else return;
    if(!Number.isSafeInteger(numerator))return;
    ledger.push({numerator,denominator});
  }
  const recipients=number(share[1]);
  const result=numerator/(denominator*recipients*scale(share[2]));
  if(!Number.isSafeInteger(result))return;
  return {answer:String(result)+(share[3]?'':share[2]),state:{ledger,unit:unit.endsWith('升')?'毫升':'克',recipients}};
}
