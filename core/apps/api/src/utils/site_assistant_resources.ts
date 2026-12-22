// Fixed point quantities. Only bind a turn if every number has one
// unambiguous role and the request is for one supported projection.
const number=/\d+(?:\.\d+)?/g;
const units='米|升|千克|公斤|克|元';
const amount=new RegExp('^(\\d+(?:\\.\\d{1,4})?)('+units+')');
const pieces='段|份|张|瓶|盒|块|件|套|袋|箱|包|个';
function scaled(text:string){
  const [whole,part='']=text.split('.');
  return Number(whole+part.padEnd(4,'0'));
}

function stockAndRate(turns:string[]){
  const [source,...edits]=turns;
  const values=source.match(number);
  if(values?.length!==3 || !/还剩|余下|剩余|余额|余量/.test(source))return;
  const given=new RegExp('(?:有|共|总长|总计|带了|重|长)'+values[0].replace('.','\\.')+'('+units+')').exec(source);
  const countMatch=new RegExp('(?:分|裁|买|用|切|装|取|截)(?:了|出|走)?(\\d+)('+pieces+')').exec(source);
  if(!given || !countMatch || countMatch[1]!==values[1] || !source.includes('每'+countMatch[2]+values[2]+given[1]))return;
  const unit=given[1],piece=countMatch[2];
  const total=scaled(values[0]);
  let count=Number(values[1]),rate=scaled(values[2]),quotient=false;
  for(const q of edits){
    const nums=q.match(number)??[];
    quotient=/(?:还|再|可|够).{0,8}(?:几|多少)(?:整|个完整的?)?/.test(q) && q.includes(piece) && /余|剩|还/.test(q);
    if(!nums.length && quotient)continue;
    if(!/改|换|调|更正|实际|修正|应为/.test(q) || /加|减少|多了|少了|同时|翻倍|一半|取消|不再|撤回/.test(q))return;
    const countEdit=q.includes(piece+'数') || /数量|个数/.test(q);
    if(nums.length===2 && countEdit && Number(nums[0])===count && /从?\d+(?:换|调|改)[为到成]\d+/.test(q))nums.shift();
    if(nums.length!==1)return;
    const value=nums[0];
    const per=q.includes('每'+piece);
    const parsed=amount.exec(q.slice(q.indexOf(value)));
    if(per && !countEdit && parsed?.[2]===unit)rate=scaled(value);
    else if((q.includes(value+piece) || countEdit && !parsed) && !value.includes('.'))count=Number(value);
    else return;
  }
  const last=turns.at(-1)!;
  if(!quotient && (!/剩|余|重算|不变|照旧/.test(last) || /用掉|总共|共用|一共|花费|差多少/.test(last)))return;
  const left=total-count*rate;
  if(!rate || left<0 || ![count,rate,total,left].every(Number.isSafeInteger))return;
  const result=quotient?Math.floor(left/rate):left/10000;
  return {state:{total:total/10000,count,rate:rate/10000,unit,piece,quotient},value:result+(quotient?piece:unit)};
}

function capacity(turns:string[]){
  const [source,...edits]=turns;
  const limit=/(?:有|共|容纳|容量为)(\d+)(?:个)?(?:座位|位置|席位|名额)/.exec(source);
  if(!limit || !/还能|剩|余/.test(source))return;
  const total=Number(limit[1]);
  let remaining=total,initial=total,compare=false;
  for(const [i,q] of [source.replace(limit[0],''),...edits].entries()){
    compare=/比.{0,12}(?:最初|起初|最先|第一|原来)/.test(q) && /多|少|相差|差多少/.test(q);
    const matches=[...q.matchAll(/(\d+)(?:张|席|位|个|人|份)/g)];
    if(!matches.length && compare && !/\d/.test(q))continue;
    if(!matches.length || matches.length!==(q.match(number)?.length??0) || /改|不含|没(?:有)?卖出\d|每|取消|原价|单价|\./.test(q))return;
    for(const m of matches){
      const clause=q.slice(0,m.index).split(/[,。;]/).at(-1)!;
      const after=q.slice(m.index!+m[0].length).split(/[,。;]/)[0];
      const release=/解锁|恢复|释放|退回/.test(clause+after);
      const consume=/售出|卖出|锁|封|预留|占用/.test(clause) && !/解锁/.test(clause);
      if(consume===release)return;
      remaining+=(release?1:-1)*Number(m[1]);
      if(remaining<0 || remaining>total)return;
    }
    if(i===0)initial=remaining;
  }
  const last=turns.at(-1)!;
  if(!Number.isSafeInteger(total)|| !compare && !/余|剩|还能|还可/.test(last))return;
  const delta=remaining-initial;
  if(compare && (/少了/.test(last)&&delta>0 || /多了/.test(last)&&delta<0))return;
  if(compare && /最初总|最初容量|开售前|原始容/.test(last))return;
  const n=compare?Math.abs(delta):remaining;
  const bare=/只.{0,4}(?:整数|数字|数值)/.test(last);
  return {state:{total,remaining,initial,compare},value:bare?String(n):
    (compare?(delta===0?'相差':delta>0?'多':'少'):'')+n+(/票|张/.test(source)?'张':'个')};
}

export function resourceProjection(requests:string[]){
  const turns=requests.map(t=>t.normalize('NFKC').replace(/\s/g,''));
  if(!turns.length || turns.some(q=>q.length>98 || /解释|算式|步骤|过程|原因|列表|英文|百分|折扣|预算外|至少|小数|取整|[负%+-]|\d+\.\d{5}|\d{9}/.test(q)))return;
  return stockAndRate(turns)??capacity(turns);
}
