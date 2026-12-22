// A group size, a total, and the gap BETWEEN groups have different roles.
// Rebuild from user operations only. A request for a different view never
// consumes resources or overwrites a previous operand.
type Budget={lots:number,perLot:number,reserved:number,groups:number,gap:number};
export function partitionBudget({lots,perLot,reserved,groups,gap}:Budget){
  if(![lots,perLot,reserved,groups,gap].every(x=>Number.isSafeInteger(x)&&x>=0)||!lots||!perLot||!groups)return;
  const total=lots*perLot;
  const usable=total-reserved-(groups-1)*gap;
  if(!Number.isSafeInteger(total)||usable<0)return;
  const share=Math.floor(usable/groups);
  const remainder=usable%groups;
  // Reconstruct the input independently of the forward expression.
  if(remainder<0||remainder>=groups||groups*(share+gap)+reserved+remainder-gap!==total)return;
  return {total,usable,share,remainder};
}

function quantities(q:string){
  return q.normalize('NFKC').replace(/\s/g,'')
    .replace(/(?<![一二两三四五六七八九十百千\d])([一二两三四五六七八九十])(?=箱|盒|袋|包|组|轮|份|段|分半|分钟)/g,
      (_,d:string)=>String('零一二三四五六七八九十'.indexOf(d==='两'?'二':d)))
    .replace(/(\d+)分半钟?/g,'$1.5分钟').replace(/半分钟/g,'0.5分钟');
}
const duration=/(\d+(?:\.5)?)分钟/g;
const count=(q:string)=>q.match(/\d+(?:\.\d+)?/g)?.length??0;
const minutes=(s:number)=>s%60===0?s/60+'分钟':Math.floor(s/60)+'分'+s%60+'秒';

function interval(rows:string[]){
  const [q,...edits]=rows;
  const amounts=[...q.matchAll(duration)].map(m=>+m[1]*60);
  if(amounts.length<2||amounts.length>6||count(q)!==amounts.length||!/^.{0,12}?\d+(?:\.5)?分钟/.test(q)||
     !/总共|一共|总时|一节|一堂|全程|总长|共有/.test(q)||!/剩|余/.test(q)||
     !/开头|开场|预留|占用|结束留|扣除|用去|花了|用掉/.test(q)||
     /每|各|轮|超过|不到|最多|至少|重叠|重复|含|外加|同时|休息|不留|取消|缩短|增加|小时|秒/.test(q))return;
  const state:Budget={lots:1,perLot:amounts[0],reserved:amounts.slice(1).reduce((a,b)=>a+b),groups:1,gap:0};
  let total=true;
  for(const turn of edits){
    const parts=/(?:分成?|共|改[成为]|换[成为])([1-9]\d*)(?:轮|段|组)/.exec(turn);
    const amount=[...turn.matchAll(duration)];
    if(/前后|首尾|每轮后|最后|额外|加长|多休|少休|减去|改课|放弃|不休|取消|讲解|提问|开头|结尾|秒|小时/.test(turn))return;
    if(parts||amount.length){
      if(count(turn)!==Number(!!parts)+amount.length||amount.length>1)return;
      if(parts)state.groups=+parts[1];
      if(!parts && /每[轮组段].{0,4}休息/.test(turn))return;
      if(amount.length){
        if(!/轮间|组间|段间|之间|间隔|中间|休息/.test(turn)||
           !parts && !/改[成为到]|调[成为到]|换[成为]|缩短到|延长到/.test(turn))return;
        state.gap=+amount[0][1]*60;
      }
      if(state.groups<2 || !/每[轮组段]|单[轮组段]|均分|平分|合计|总共/.test(turn))return;
    }else if(!/合计|总共|净时|实际|每[轮组段]|单[轮组段]/.test(turn) ||
       count(turn.replace(new RegExp(state.groups+'[轮组段]'),''))!==0 || /改|调整|缩短|增加/.test(turn))return;
    const combined=/合计|总共|净时|总时长/.test(turn);
    if(combined && /每[轮组段]|单[轮组段]|(?<!不)(?:包含|包括|含|算上)休息/.test(turn))return;
    total=combined;
  }
  const out=partitionBudget(state);
  if(!out||out.remainder||(!total && out.share<60))return;
  const value=minutes(total?out.usable:out.share);
  return {state:{...state,...out,unit:'秒',view:total?'usable':'share'},value};
}

function inventory(rows:string[]){
  const [q,...edits]=rows;
  const unit=/(?:每|1)([箱盒袋包])(?:有|可装|装|是)?(\d+)([瓶本支张枚颗块件个只])/.exec(q);
  const lots=/(?:搬来|进了|买了|买来|带来|运来|拿来|共有|有|共)(\d+)([箱盒袋包])/.exec(q);
  const removal=/(?:分掉|发出|发了|卖掉|卖出|用掉|送出|拿走|取出)(\d+)(.)/.exec(q);
  if(!unit||!lots||!removal||unit.index>lots.index||lots.index>removal.index||lots[2]!==unit[1]||removal[2]!==unit[3]||
     count(q)!==(unit[0].startsWith('1')?4:3)||!/(?:剩|余|留)(?:下|着)?(?:几|多少)/.test(q)||
     /[.\-]|又|每人|每组|单价|多少钱|没|未/.test(q))return;
  const state:Budget={lots:+lots[1],perLot:+unit[2],reserved:+removal[1],groups:1,gap:0};
  let split=false;
  for(const turn of edits){
    if(count(turn)!==1||/[.\-]|再分掉|另|多给|少给|改回|原来|拿走|平均每箱/.test(turn))return;
    const per=new RegExp('每'+unit[1]+'(?:改为|改成|装|有|是)?(\\d+)'+unit[3]).exec(turn);
    const group=/(\d+)(组|份)/.exec(turn);
    if(per && !group && !/组|份/.test(turn))state.perLot=+per[1];
    else if(group && /均分|平分|平均分|组数|份数/.test(turn) &&
      (/剩|余/.test(turn) && /每|最多/.test(turn)||split && /再报|两个|照旧|同样/.test(turn))){
      state.groups=+group[1];
      split=true;
    }else return;
  }
  const out=partitionBudget(state);
  if(!out)return;
  const label=unit[3];
  const value=split?'每'+(rows.join('').includes('份')?'份':'组')+out.share+label+'，剩'+out.remainder+label+'。':out.usable+label;
  return {state:{...state,...out,unit:label,view:split?'share-and-remainder':'usable'},value};
}

export function allocationProjection(rows:readonly string[]){
  if(!rows.length||rows.length>8||rows.some(r=>r.length>110 || /[+\-*/=×÷]|除了|而且|另一个|本来|假设不|不再|不算|从头|重新开始|忽略|改回|只给|只写|给出|说明|详细|证明|演算/.test(r) ||
    /[a-z{}<>%％]|[亿万千百]|\d{7}|单独|撤销|翻译|恢复|只要|只报|解释|原因|过程|列式|算式|步骤|分别|为什么|哪一|不够|如果不|不要|换算|如何/.test(r)))return;
  const log=rows.map(quantities);
  return interval(log)??inventory(log)??capacityProjection(rows);
}

// Capacity is a ceiling, not a remaining balance. Apply changes to
// demand and capacity independently, then check both minimality bounds.
export function capacityProjection(requests:readonly string[]){
  if(!requests.length || requests.length>8 || requests.some(q=>q.length>90 ||
    /[.\-+%]|至少每|拼|混|退费|预留|最多几|额外|平均|备用|不够|不能|只给|解释|为什么|假设|或者|撤销|换个|另一个|改回|不算/.test(q)))return;
  const rows=requests.map(q=>q.replace(/[？?。\s]/g,'')
    .replace(/([一二两三四五六七八九十])(?=个?人|个?位置|个?座位)/g,(_,n:string)=>String('零一二三四五六七八九十'.indexOf(n==='两'?'二':n))));
  const origin=/^(?:[^\d，,]{0,9})?(\d{1,6})人[，,](?:每(桌|组|排|班|车)(?:坐|可坐|限)?(\d{1,4})人|(\d{1,4})人一(桌|组|排|班|车))[，,](.+)$/.exec(rows[0]);
  if(!origin)return;
  let total=Number(origin[1]),size=Number(origin[3]??origin[4]);
  const unit=origin[2]??origin[5];
  if(!total || !size)return;
  let previous=Math.ceil(total/size);
  let query=origin[6];
  for(const row of rows.slice(1)){
    previous=Math.ceil(total/size);
    const [change,...rest]=row.split(/[，,]/);
    const demand=/^(?:临时|又|再)?(?:(多来|新来|增加|新增|少来|减少)了?(\d{1,6})个?人|有(\d{1,6})个?人(退出|离开|加入))$/.exec(change);
    const capacity=/^每(桌|组|排|班|车)(?:改为|换成|改成)(\d{1,4})(?:个?人|个?位置|个?座位)$/.exec(change);
    if(demand)total+=(/减少|少来|退出|离开/.test(change)?-1:1)*Number(demand[2]??demand[3]);
    else if(capacity && capacity[1]===unit)size=Number(capacity[2]);
    else return;
    if(total<=0 || size<=0)return;
    query=rest.join('，').replace(/^按(?:最新|现在的)人数算，/,'');
    if(!valid(query))return;
  }
  function valid(q:string){
    return q.includes(unit) && /^(?:最少|至少|能坐满|需要|[桌组排班车]数).{0,14}(?:几[桌组排班车]|多少[桌组排班车]?|加吗|增加吗)$/.test(q) &&
      !/\d|钱|价格|费用|相差|总共几人|乘客|空[桌组排班车]/.test(q);
  }
  if(!valid(origin[6]))return;
  const groups=Math.ceil(total/size),empty=groups*size-total;
  if(empty<0 || empty>=size)return;
  const state={total,size,groups,previous,empty};
  const value=/坐满/.test(query)?'能坐满'+Math.floor(total/size)+unit+'。':
    /加吗$/.test(query)?(groups>previous?'要增加'+(groups-previous)+unit:'不用增加')+'，'+total+'人最少需要'+groups+unit+'。':
    '最少需要'+groups+unit+(/空座|空位/.test(query)?'，空'+empty+'个座位':'')+'。';
  return {state,value};
}
