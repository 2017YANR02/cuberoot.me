// Replay only unambiguous transactions. Keep the original order of accounts,
// the display order and the comparison direction independent.
type Entry={index:number,amount:number};
const sell='(?:发出?|卖出?|售出|剪去|用掉|取出|消耗|送出|拿走|减少)了?';
const buy='(?:补充|添|增加|购入|买入|进货|补进|新增|加入)了?';
const flow=new RegExp('('+sell+'|'+buy+')(\\d+)(杯|个|支|米|本|张|盒|件|朵|瓶|袋|块|套|包)');
const debit=new RegExp('^'+sell);
const scalarOnly=/(?:只|仅)(?:给|报|要|写|输出)(?:纯)?(?:数字|整数|数值)/;
export function balances(turns:string[]){
  const [source,...changes]=turns;
  if(turns.some(q=>/平均|比例|每人|分别卖|一半|之后再|同时|前后比较|合计|合起来|绝对值|多于|卖不掉|假如|原本|原先|几倍|减去|相减|多少元|售价|解释|单位换算/.test(q)))return;
  const [base,common]=source.replace(/(\d[杯个支米本张盒件朵瓶袋块套包]),(?=(?!各|两种|两色)[一-龥]{1,6}\d)/,'$1、').split(',');
  if(!common || !/各|每种/.test(common) || source.match(/\d+/g)?.length!==3)return;
  const op=flow.exec(common);
  if(!op)return;
  const unit=op[3];
  const prep=base.replace(/^.{0,8}?(?:里有|进了|买了|原有|现有|店有|购入|库存为|备有)/,'');
  const first=new RegExp('^(\\d+)'+unit+'([一-龥]{1,6})和(\\d+)'+unit+'([一-龥]{1,6})$').exec(prep);
  const after=new RegExp('^([一-龥]{1,6})(\\d+)'+unit+'(?:和|、|,)([一-龥]{1,6})(\\d+)'+unit+'$').exec(prep);
  const parallel=new RegExp('^([一-龥]{1,4})(和|、)([一-龥]{1,4}?)分别有?(\\d+)'+unit+'和(\\d+)'+unit+'$').exec(prep);
  const labels=first?[first[2],first[4]]:after?[after[1],after[3]]:parallel?[parallel[1],parallel[3].slice(0,parallel[1].length)]:undefined;
  if(!labels || labels.some((name,i)=>labels[1-i].includes(name)) || (parallel && !labels.every(x=>x.endsWith('色'))))return;
  const values=base.match(/\d+/g)!.map(Number);
  const entries:Entry[]=[{index:-1,amount:(debit.test(op[1])?-1:1)*Number(op[2])}];
  for(const q of changes){
    if(/两种都|各[自又]|取消|恢复|撤销|分别[增减]|换算|不要[增减]|没有[卖买]|改为各/.test(q))return;
    if(!/\d/.test(q)){
      if(flow.test(q)||/一[支个杯本米]|翻倍|减半|又卖|互换/.test(q))return;
      continue;
    }
    if(q.match(/\d+/g)?.length!==1)return;
    const operation=q.split(',')[0];
    const names=labels.map(s=>operation.includes(s));
    const update=flow.exec(operation)??flow.exec(labels.reduce((s,label)=>s.replace(label,''),operation));
    if(update && update[3]===unit && names[0]!==names[1] && !/改为|改成|记错/.test(q)){
      entries.push({index:names.indexOf(true),amount:(debit.test(update[1])?-1:1)*Number(update[2])});
      continue;
    }
    const correction=/(?:最后|刚才|上次)[^,0-9]{0,8}(?:应为|更正为|改成|改为)(\d+)(.)/.exec(q);
    if(!correction || correction[2]!==unit || entries.length<2 || names.some(Boolean))return;
    const last=entries.at(-1)!;
    last.amount=Math.sign(last.amount)*Number(correction[1]);
  }
  for(const {index,amount} of entries){
    for(let i=0;i<2;i++)if(index===-1 || index===i)values[i]+=amount;
    if(values.some(v=>!Number.isSafeInteger(v)||v<0))return;
  }
  const q=turns.at(-1)!;
  const gap=Math.abs(values[0]-values[1]);
  const leader=labels[Number(values[1]>values[0])];
  const state={labels,entries,values,gap};
  if(/各多少|分别还|在前列|两个库存|列一下|列出|按顺序|各剩|分别还有/.test(q)){
    const order=q.includes(labels[1]+'在前')?[1,0]:[0,1];
    return {state,value:order.map(i=>labels[i]+values[i]+unit).join('，')+'。'};
  }
  if(!/哪[个种款]|差|高出|库存更高|多几|多多少|比一下/.test(q) || /哪[个种款].{0,5}(?:少|短)|一共|总共/.test(q))return;
  if(scalarOnly.test(q))return {state,value:String(gap)};
  return {state,value:gap?leader+(unit==='米'?'长':'多')+gap+unit+'。':'两者相同，相差0'+unit+'。'};
}

// The limit, new arrivals and withdrawals are different roles even
// when expressed with the same unit. Replace a correction in place.
export function occupancy([source,...changes]:string[]){
  // Normalize only quantities next to headcount units. The requested
  // group is hypothetical, so it must not enter the attendance ledger.
  const normalize=(text:string)=>text.normalize('NFKC').replace(/([一二两三四五六七八九十])(?=个?(?:名额|人|位))/g,
    (raw,n,offset)=>/[一二两三四五六七八九十]/.test(text[offset-1]??'')?raw:String('零一二三四五六七八九十'.indexOf(n.replace('两','二'))))
    .replace(/(\d+)个(?:名额|人)/g,'$1人');
  source=normalize(source);
  changes=changes.map(normalize);
  const first=/(?:可进|容纳|容量为|有|限额)(\d+)(?:个位置|个座位|人|位)/.exec(source);
  if(!first || !/签到|报名|入场|在场|进来/.test(source) || !/空位|还能|还剩|还可|空几|空多少|余位/.test(source))return;
  const limit=+first[1];
  type Flow={kind:'arrival'|'departure',value:number};
  const events:Flow[]=[];
  const movement=/(?:签到|报名|报了|进来|出去|退出|离开|退场|退报|入场|又来|另有|再来|再进|新增|已到|到场)/;
  for(const [index,q] of [source.replace(first[0],''),...changes].entries()){
    // A capacity check is a read, not an actual arrival. Never replay
    // hypothetical demand as occupancy in a subsequent headcount.
    if(index>0 && index<changes.length && /^(?:假如|如果|假设|倘若)/.test(q)){
      if(/差|缺|不足/.test(q) && /再来|再进|加入/.test(q) && /不算|先不|实际|原来/.test(changes.at(-1)!))continue;
      return;
    }
    if(index>0 && index===changes.length && /差|缺|不足/.test(q) &&
        !/退|取消|改|另有|还剩|同时|不够|足够|增加名额|还可|每|至少|分别/.test(q)){
      const demand=/(?:想|准备|还要|如果|再|计划)[^0-9]{0,12}(\d+)(?:人|位)/.exec(q);
      if(!demand || q.match(/\d+/g)?.length!==1 || !/加进|参加|加入|报名|入场|再来|再进/.test(q))return;
      const occupied=events.reduce((n,e)=>n+(e.kind==='arrival'?e.value:-e.value),0);
      if(occupied<0 || occupied>limit)return;
      const requested=Number(demand[1]);
      const short=Math.max(0,requested-(limit-occupied));
      const asksBoth=/能.*吗|坐得下|够不够/.test(q) && !/只给|只要|只写/.test(q);
      return {state:{limit,events,used:occupied,requested,free:limit-occupied},
        value:asksBoth?(short?'容纳不下，还缺'+short+'个位置。':'可以容纳，不缺位置。'):String(short)};
    }
    if(/每|全都|重复|等候|候补|取消资格|退费|一半|退又|分组|增加名额|至少|比例|预约|缺席/.test(q))return;
    const nums=[...q.matchAll(/(\d+)(?:人|位|名)/g)];
    if(nums.length!==(q.match(/\d+/g)??[]).length || !index && nums.length<1)return;
    let left=0;
    for(const [n,m] of nums.entries()){
      const end=m.index!+m[0].length;
      const before=q.slice(left,m.index);
      const after=q.slice(end,nums[n+1]?.index).split(/[,。又再]/)[0];
      left=end+after.length;
      const part=before+after;
      const kind=/退出|离开|出去|退场|退报/.test(part)?'departure':'arrival';
      const revision=/记错|改为|实际|更正|其实|改成/.test(part);
      if(revision){
        const prior=events.filter(e=>e.kind===kind);
        if(!prior.length || prior.length>1 && !/刚才|刚来|上一/.test(part))return;
        prior.at(-1)!.value=Number(m[1]);
      }else if(movement.test(part))events.push({kind,value:Number(m[1])});
      else return;
    }
  }
  const used=events.reduce((n,e)=>n+(e.kind==='arrival'?e.value:-e.value),0);
  if(used<0||used>limit)return;
  const q=changes.at(-1)??source;
  const free=/空位|空几|空多少|余位|剩余名额|还能|还剩|还可|剩几/.test(q);
  if(!free && !/在场|报名人数|已到|入场人数|实际坐/.test(q))return;
  return {state:{limit,events,used,free},value:String(free?limit-used:used)};
}

// Two proportional changes compose by multiplication. Decimal currency
// values are only projected when no rounding policy needs to be inferred.
export function rateChanges([seed,...edits]:string[]){
  const initial=/(?:原价|标价|初价|售价)(\d+)元/.exec(seed);
  const steps=[...seed.matchAll(/(涨|降|上调|下调|提高|降低)(?:价|幅)?(\d+)%/g)];
  if(!initial || !+initial[1] || steps.length!==2 || seed.match(/\d+/g)?.length!==3 ||
      !/价格|售价|多少元/.test(seed) || /股价|股票|投资|折扣券|原价的|每|四舍五入|分期|利率|补贴/.test(seed))return;
  const original=steps.map(m=>Number(m[2])*(/涨|上调|提高/.test(m[1])?1:-1));
  if(original[0]*original[1]>=0)return;
  let rates=original.slice(),view='price';
  for(const q of edits){
    if(/再加|另|优惠券|不涨|不降|取整|折算|满减|如果取消|手续费|额外|税|本金|同时/.test(q))return;
    const indexed=/第([一二])(?:次|步)(?:调价)?(?:改为|改成|调整为|换成)(涨|降|上调|下调)(?:价)?(\d+)%/.exec(q);
    const revision=/(涨|降|上调|下调)(?:幅|价)?(?:改为|改成|调整为|换成)(\d+)%/.exec(q);
    view='price';
    if(indexed && q.match(/\d+/g)?.length===1 && !/不改|没改|未改|不是|原先|之前|先后|撤回|何时|差多少|变化率|百分之几|幅度/.test(q)){
      const slot=indexed[1]==='一'?0:1;
      const sign=/涨|上调/.test(indexed[2])?1:-1;
      if(Math.sign(rates[slot])!==sign)return;
      rates[slot]=sign*Number(indexed[3]);
    }else if(revision && q.match(/\d+/g)?.length===1){
      const sign=/涨|上调/.test(revision[1])?1:-1;
      rates[rates.findIndex(n=>Math.sign(n)===sign)]=sign*Number(revision[2]);
    }else if(/\d/.test(q))return;
    else if(/交换|对调|颠倒/.test(q) && /顺序|先后/.test(q)){
      rates.reverse();view='order';
    }else if(/(?:原价|标价|初价).{0,5}(?:分母|基数|基准)/.test(q) && /降幅|涨幅|变化率|变化幅度/.test(q)){
      view='rate';
    }else if(/净变化|比例|百分之几|便宜|贵了|差几元/.test(q)){
      if(/最初|第一套|第一个方案|原方案/.test(q))rates=original.slice();
      view=/比例|百分之几|变化率/.test(q)?'rate':'difference';
    }else return;
  }
  if(rates.some(r=>r<=-100 || r>1000 || r===0))return;
  const factor=(100+rates[0])*(100+rates[1]);
  const scaled=Number(initial[1])*factor;
  if(!Number.isSafeInteger(scaled)||scaled%100)return;
  const price=scaled/10000,change=(factor-10000)/100;
  const state={original,rates,price,change,view};
  const q=edits.at(-1)??seed;
  const difference=Math.abs(scaled-Number(initial[1])*10000)/10000;
  const prefix=change===0?'不变':change<0?'降低':'提高';
  const result=view==='price'?price+'元':view==='order'?'结果不变。两次调价系数相乘，顺序不影响乘积，仍为'+price+'元。':
    view==='difference'?(difference===0?'不变':prefix+difference+'元'):/正负|符号/.test(q)?(change>0?'+':'')+change+'%':change===0?(/百分之几|变化率|降幅|涨幅/.test(q)?'不变，0%':'不变'):prefix+Math.abs(change)+'%';
  return {state,value:result};
}

// Named counters retain their role across a change of view. A transfer
// must conserve the sum, whereas a correction replaces one input. Reject
// partial consumption and ambiguous edits before committing any update.
export function partitionState(requests:string[]){
  const [root,...changes]=requests.map(t=>t.normalize('NFKC').replace(/\s/g,''));
  if(!root || changes.length>16 || requests.some(q=>/英文|翻译|改写成|举例|解释|详细|算式|原因|标题|格式|列表|必须|逐字|百分|变动|每|不到|超过|大约|至少|约\d/.test(q)))return;
  const match=/已([一-龥]{1,4}?)(\d{1,8})([箱件份本个项张册笔台块包批组条封页座人]),(?:另有|还有|剩余|另|仍有)?(\d{1,8})\3待\1[。.]?$/.exec(root);
  if(!match || !/消息|交接|简报|通知|进度|汇报/.test(root) || root.match(/\d+/g)?.length!==2)return;
  const [,action,start,unit,pending]=match;
  let done=+start,left=+pending;
  const ledger=[{done,left}];
  for(const q of changes){
    const numbers=q.match(/\d+/g)??[];
    const replace=/(\d+)(?:更正|改|换|修正)(?:成|为|到)(\d+)/.exec(q);
    const advance=/(?:又|再|新|已)(?:完成|处理|办好|办完|做完)了?(\d+)([一-龥])/.exec(q);
    if(/取消|撤销|不算|增补|反过来|退回|调换|没有?完成|未完成|不再|同时|明天|计划|假如|假设|如果|\d[.，]\d/.test(q))return;
    if(replace && numbers.length===2){
      const from=+replace[1],to=+replace[2];
      if((done===from)===(left===from) || !Number.isSafeInteger(to))return;
      if(from===done)done=to;
      else left=to;
    }else if(advance && numbers.length===1 && advance[2]===unit && +advance[1]<=left){
      done+=+advance[1];
      left-=+advance[1];
      if(left+done!==ledger.at(-1)!.done+ledger.at(-1)!.left)return;
    }else if(numbers.length || !/待|还[剩有]|已完成|已办|剩下/.test(q))return;
    if(!Number.isSafeInteger(done+left))return;
    ledger.push({done,left});
  }
  if(changes.length===0)return;
  const q=changes.at(-1)!;
  const one=/几|多少|只[写报给要]/.test(q);
  const remaining=/待|还[剩有]|剩下/.test(q);
  if(one && remaining===/已完成|已办/.test(q))return;
  if(!one && !/更新|重发|重写|改成|改为|交接|消息|简报|进度/.test(q))return;
  const value=one?String(remaining?left:done)+(/数字|数值/.test(q)?'':unit):
    '已'+action+done+unit+'，另有'+left+unit+'待'+action+'。';
  return {state:{ledger,action,unit},value};
}

// Preserve numerator and denominator separately. Percentage point
// differences are computed from exact fractions, not rounded percentages.
export function shareState([source,...edits]:string[]){
  // A counted subset is not a partition. Bind corrections to their roles
  // and compare with a unique prior snapshot, never with rounded answers.
  const count=/(\d{1,6})([份件个包本台张笔次名人])[^,，。；\d]{0,12}[,，。；]其中(\d{1,6})\2([一-龥]{1,6})[,，。；]/.exec(source);
  if(count && !/未|没|不含|以外|排除|其他|剩余|各自|分别/.test(source) && source.match(/\d+/g)?.length===2 && source.includes(count[4]+'率') &&
     !/不合计|未计|分别|详细|过程|解释|保留|小数|约|至少|最多|超过|不足|[.％%+-]/.test(source)){
    const [,size,unit,subset,metric]=count;
    let total=Number(size),part=Number(subset);
    if(!total || total<part)return;
    const ledger=[{part,total}];
    for(const q of edits){
      if(/百分点/.test(q))break;
      const correction=q.replace(metric,'');
      const change=/(更正|修订|调整|改|修正)(?:为|到|成|至)(\d{1,6})([一-龥])/.exec(correction);
      if(!change || change[3]!==unit || q.match(/\d+/g)?.length!==1 || /[.％%+-]|保留|分别|解释|过程|原来|最初|恢复/.test(q))return;
      const clause=q.split(/[,，。；]/).find(c=>c.replace(metric,'').includes(change[0]));
      if(!clause)return;
      const denominator=/总[一-龥]{0,3}(?:数|量)|总计/.test(clause);
      const numerator=clause.includes(metric);
      if(denominator===numerator)return;
      if(denominator)total=+change[2];else part=+change[2];
      if(!total || part>total)return;
      ledger.push({part,total});
    }
    const state={part,total,ledger};
    const last=edits.at(-1)??source;
    if(ledger.length===edits.length && last.includes('百分点')){
      const ref=last.match(/\d+/g)??[];
      const previous=ledger.slice(0,-1);
      const from=ref.length===1 && last.includes(ref[0]+unit) && /那[次轮版]/.test(last)
        ?previous.filter(x=>x.part===Number(ref[0]) || x.total===Number(ref[0]))
        :!ref.length && /上[轮次一]|刚才/.test(last)?previous.slice(-1):[];
      if(from.length!==1 || /正负|符号|数值|只[报给要写]|解释|原因/.test(last))return;
      const base=from[0];
      const delta=100*(part*base.total-base.part*total)/(total*base.total);
      if(!Number.isInteger(delta))return;
      return {state,value:delta===0?'不变，0 个百分点':(delta>0?'增加':'减少')+Math.abs(delta)+' 个百分点'};
    }
    if(ledger.length!==edits.length+1 || !Number.isInteger(100*part/total) || /几件|多少[个份包人件]|差|比较|另|数字|几倍|百分点|换算/.test(last))return;
    return {state,value:100*part/total+'%'};
  }
  const seed=/(\d{1,6})(?:个)?(?:座位|席位|名额|床位|车位|工位|位置).{0,9}?(\d{1,6})(?:个|席|位|人|名)/.exec(source);
  if(!seed || source.match(/\d+/g)?.length!==2 || !/占用率|使用率|上座率|入住率/.test(source) ||
      !/已|占用|坐|使用|入住/.test(source) || /空|剩|未|没|解释|保留|分别/.test(source))return;
  let total=+seed[1],part=+seed[2];
  const valid=()=>total>0 && part>=0 && part<=total;
  if(!valid())return;
  const ledger=[{part,total}];
  for(const q of edits){
    if(/保留\d|没|未|空余|空位|解释|分别|原先|假设|最初|增加到|减少到|一共|同时|不计|不占/.test(q))return;
    const input=q.match(/\d+/g)??[];
    if(input.length===1 && input[0].length<=6){
      const amount=Number(input[0]);
      const capacity=/(?:总量|总数|总共|容量|名额|总座位)(?:调|改|变|更正|更新|调整)(?:为|成|至|到)\d/.test(q);
      const out=/(?:走|离开|退出|减少|退场|退房)了?\d/.test(q);
      const enter=/(?:进|来|新增|增加|入住|入场|坐下)了?\d/.test(q);
      if([capacity,out,enter].filter(Boolean).length!==1)return;
      if(capacity)total=amount;
      else part+=out?-amount:amount;
      if(!valid())return;
      ledger.push({part,total});
    }else if(input.length || !/占比|比例|百分点|百分比|百分数/.test(q))return;
  }
  const last=edits.at(-1)??source;
  const state={part,total,ledger};
  if(last.includes('百分点')){
    const before=ledger.at(-2);
    if(!before || !/上[轮次一]|刚才|之前|变化|相差/.test(last))return;
    const delta=100*(part*before.total-before.part*total)/(total*before.total);
    if(!Number.isInteger(delta) || delta>0 && /少|降/.test(last.replace('多少','')) || delta<0 && /升|增加/.test(last))return;
    return {state,value:String(Math.abs(delta))+' 个百分点'};
  }
  if(!Number.isInteger(100*part/total) || /差|下降|增长|提高|多了|少了|分数|几人|数字|比较/.test(last))return;
  return {state,value:100*part/total+'%'};
}

// A single inventory is an ordered, signed journal. A correction changes
// one transaction, not the opening balance or the running total. Only
// project exact, homogeneous units with a unique transaction binding.
export function stockJournal(requests:readonly string[]){
  if(!requests.length || requests.some(q=>q.length>128 || /[.％%]|每|分别|至少|至多|一共用|共用|大约|可能|各|用完|一半|过程|算式|解释|为什么|步骤|同时|另外|以及|[a-z]/i.test(q)))return;
  const lines=requests.map(q=>q.normalize('NFKC').replace(/\s/g,'').replace(/[?。!]+$/,''));
  const [source,...edits]=lines;
  if(/未|没有|并非|不曾|假设|否认/.test(source))return;
  const start=/^[一-龥]{0,8}?(?:原来有|开始有|原有|现有|库存为|共有|备有)(\d{1,7})([张只本件个瓶棵支盒袋份套块包台枚])[一-龥]{0,6}?,(.+)$/.exec(source);
  if(!start)return;
  const unit=start[2],opening=Number(start[1]);
  const action='(?:'+sell+'|'+buy+'|取走|领走|发放|调出|借出|取用|运走|放回|运入|调入|归入|收回)';
  const debitEntry=new RegExp('^(?:'+sell+'|取走|领走|发放|调出|借出|取用|运走)$');
  const movement=new RegExp('^(?:又|再|然后|随后)?('+action+')(\\d{1,7})('+unit+')?$');
  const slots:{action:string;delta:number}[]=[];
  const initial=start[3].split(/[,;。]|(?=再)/);
  const query=initial.pop();
  if(!query || !initial.length || !/^(?:现在|最后)?(?:还剩|剩下|剩|还有|还余|结余|余下|有)(?:下)?(?:多少|几)/.test(query) ||
     !['',unit].includes(query.replace(/^(?:现在|最后)?(?:还剩|剩下|剩|还有|还余|结余|余下|有)下?(?:多少|几)/,'')))return;
  const delta=()=>slots.reduce((n,s)=>n+s.delta,0);
  for(const line of initial){
    const m=movement.exec(line);
    if(!m || !Number(m[2]))return;
    slots.push({action:m[1].replace(/了$/,''),delta:(debitEntry.test(m[1])?-1:1)*Number(m[2])});
    if(opening+delta()<0)return;
  }
  let view:'balance'|'loss'|'gain'='balance';
  for(const edit of edits){
    const cleaned=edit.replace(/,?(?:只|仅)(?:给|报|要|写|输出)(?:纯)?(?:数字|整数|数值)$/,'');
    if(/净减|少了|还少|净增|多了/.test(cleaned)){
      const change=/^(?:(?:回到|按|恢复|沿用)?(?:最初|原来|开始|一开始|现在|当前)(?:两笔|这两笔|的)?(?:变动|记录|数据|情况|数量)?,?)?(?:现在|总共|一共)?(净减少?|净增加?|少了|多了|还少)(?:几|多少)(.)?$/.exec(cleaned);
      if(!change || change[2] && change[2]!==unit || /最初|原来|开始/.test(cleaned) && edits.length>1)return;
      view=/减|少/.test(change[1])?'loss':'gain';
      continue;
    }
    const parts=cleaned.split(',');
    const label=parts.shift()!;
    const m=new RegExp('^(?:改的是)?('+action+')(?:的)?(?:数量|量|数)?(?:改为|更正为|调至|改成|换成|调整为|改到)?(\\d{1,7})?('+unit+')?$').exec(label);
    if(!m)return;
    const flowName=m[1].replace(/了$/,'');
    const matched=slots.filter(s=>s.action===flowName);
    if(matched.length!==1)return;
    const before=matched[0];
    let amount=Number(m[2]);
    if(!m[2]){
      const from=/^从(\d{1,7})(?:调到|改为|改成|调整到)(\d{1,7})(.)?$/.exec(parts.shift()??'');
      if(!from || from[3] && from[3]!==unit || Number(from[1])!==Math.abs(before.delta))return;
      amount=Number(from[2]);
    }else if(!/改为|更正为|调至|改成|换成|调整为|改到/.test(label))return;
    if(!amount || parts.some(s=>!/^([一-龥]{0,4})(没变|不变|照旧)$/.test(s)))return;
    before.delta=Math.sign(before.delta)*amount;
    let balance=opening;
    for(const entry of slots)if((balance+=entry.delta)<0)return;
  }
  const result=view==='balance'?opening+delta():view==='loss'?-delta():delta();
  if(result<0)return;
  return {state:{opening,slots,unit,view},value:String(result)+(scalarOnly.test(lines.at(-1)!)?'':unit)};
}

// Conservation over a bounded observation period. Store the two stocks
// separately from departures; a correction replaces one slot, never the
// total. Do not infer a missing independent flow from silence.
export function populationFlow(requests:readonly string[]){
  const [seed]=requests;
  if(!seed || !/人/.test(seed) || !/来|到达|进入/.test(seed) ||
    !/无人|没有|没人|无其他/.test(seed) ||
    /返回|重复|来回|至少|至多|大约|多于|少于|比例|平均|分别|为什么|解释|过程|列式|只给数字|[.％%+-]/.test(requests.join('')))return;
  const amounts=new Map<string,number>();
  let total=false;
  for(const [i,q] of requests.entries()){
    const clauses=q.replace(/^(?:若|如果|假设)/,'').split(/[,，。；;？?]/).map(x=>x.trim()).filter(Boolean);
    const changed=new Set<string>();
    for(const clause of clauses){
      const values=clause.match(/\d+/g)??[];
      if(values.length>1)return;
      if(!values.length){
        if(/最初|原来|起初/.test(clause) && /也算|也计入|包括/.test(clause))total=true;
        else if(/^(?:起初|一开始|原来|最初)(?:没人|无人)$/.test(clause))amounts.set('start',0);
        else if(!/^(?:其他|其余|重算|无人|没人|没有|无其他)|(?:多少|几)(?:位|个|人|名)/.test(clause))return;
        continue;
      }
      const n=Number(values[0]);
      if(!Number.isSafeInteger(n) || n>1e7)return;
      const role=/离开|走了|离队|退出|退场/.test(clause)?'left':
        /上车|带走|接走|入场|上船|登车|放行/.test(clause)?'served':
        /最后|末尾|剩|结束|最终/.test(clause)?'end':
        /原先|起初|原有|最初|原来|开始/.test(clause)?'start':undefined;
      if(!role || changed.has(role) || (i>0 && amounts.has(role) && !/其实|更正|改为|实际|改成/.test(clause)))return;
      amounts.set(role,n);
      changed.add(role);
    }
    if(i && !changed.size && !total)return;
  }
  const start=amounts.get('start'),end=amounts.get('end'),served=amounts.get('served');
  const left=amounts.get('left')??0;
  if(start===undefined || end===undefined || served===undefined || end+served+left<start)return;
  return {state:{start,end,served,left,total},value:(end+served+left-(total?0:start))+'人'};
}
