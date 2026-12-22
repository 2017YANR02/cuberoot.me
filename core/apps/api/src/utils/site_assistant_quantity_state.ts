// Projections over a bounded ledger of user-supplied quantities. A missing
// operand, fractional currency or an unrecognised edit invalidates replay.
// A result (including a formatted total) is never parsed back as input.
const digits='零一二三四五六七八九十';
const integer=(s:string)=>/^\d+$/.test(s)?Number(s):digits.indexOf(s.replace('两','二'));
const amount=/(?:\d+|[一二两三四五六七八九十])/;
const onlyValue=/(只|仅).{0,6}(数值|数字)|不要单位/;

function priceLedger([source,...changes]:string[]){
  const unitPrice=/每([盒箱份台本张件支袋个套包瓶])(?:单价|价格|售价|卖|要|为|是)?(\d+)元/.exec(source);
  const fixed=/(?:运费|邮费|配送费|服务费)(?:为|是)?(\d+)元/.exec(source)??/(\d+)元(?:运费|邮费|配送费|服务费)/.exec(source);
  const percent=/(?:原价|标价|定价)(\d+)元.*?(?:减去|减免|优惠|降低|下调)(\d+)%/.exec(source);
  if(/不免|不取消|免邮|免运|包邮|买一|每.{0,6}收.{0,6}费|满\d|至少|预算|找零|退款|退回|不含|另有|最多|单独|每人|平均|还剩|不算|原价多少|减了多少|节省/.test(source))return;
  if(!/合计|一共|总价|结账|应付|实付|共付/.test(source))return;
  const count=unitPrice && new RegExp('('+amount.source+')'+unitPrice[1]).exec(source)?.[1];
  if(percent){
    if(unitPrice || fixed || source.match(/\d+/g)?.length!==2 || +percent[2]>100)return;
  }else if(!count || !fixed || !unitPrice || source.match(/\d+/g)?.length!==(Number(count)?3:2))return;
  let quantity=count?integer(count):1,price=Number(unitPrice?.[2]??percent![1]);
  let fee=Number(fixed?.[1]??0),off=0,divisor=1,discountFirst=true;
  const rate=100-Number(percent?.[2]??0);
  const cents=()=> (quantity*price-(discountFirst?0:off))*rate+(fee-(discountFirst?off:0))*100;
  let previous=cents(),compare=false;
  for(const q of changes){
    if(compare || divisor!==1 || /不免|不能免|不取消|不再免|照收|不改价|一半|换成|分别|另加|过程|计算式|小数/.test(q))return;
    const values=q.match(/\d+/g)??[];
    previous=cents();
    if(percent){
      if(!off && values.length===1 && /(?:打完折|折后|之后).*减\d+元/.test(q))off=Number(values[0]);
      else if(off && discountFirst && values.length===2 && +values[0]===off && +values[1]===+percent[2] &&
              /先减\d+元.*再.*减.{0,10}\d+%/.test(q))discountFirst=false;
      else if(!discountFirst && !values.length && /比.*(?:调|换|改).*前/.test(q) && /多付|少付|差多少/.test(q)){
        discountFirst=true;previous=cents();discountFirst=false;compare=true;
      }else return;
    }else{
      const remove=new RegExp('('+amount.source+')'+unitPrice![1]+'(?:取消|不要了|去掉)').exec(q);
      const replace=/单价(?:调整|改|变|更正)(?:为|到|成)(\d+)元/.exec(q);
      const waive=/(?:免|免去|免除|取消)(?:运费|邮费|配送费)/.test(q);
      const share=/(?:均摊|平摊|平分)(?:给|到)?(\d+)人/.exec(q);
      if(waive){
        const delivery=/配送费/.test(source);
        if(/服务费/.test(source) || delivery!==/配送费/.test(q))return;
        fee=0;
      }
      if(share)divisor=+share[1];
      if(remove && !replace && !waive && !share && !/不取消|运费也/.test(q) && values.length===Number(/^\d/.test(remove[1])))quantity-=integer(remove[1]);
      else if(replace && values.length===1 && !remove && !share && !waive)price=+replace[1];
      else if(remove || replace || values.length!==Number(!!share) || !share && !waive || /服务费/.test(source))return;
    }
    if(quantity<=0 || !divisor || cents()<0)return;
  }
  const total=cents(),result=compare?total-previous:total/divisor;
  if(!Number.isSafeInteger(result))return;
  const bare=onlyValue.test(changes.at(-1)??source);
  if(bare && compare)return;
  return {state:{price,quantity,fee,rate,outOf:100,discountFirst,off,divisor,totalCents:total,compare,previousCents:previous},
    value:(compare?(result>0?'多付':result<0?'少付':'相差'):'')+String(Math.abs(result)/100)+(bare?'':'元')};
}

// Keep the two ordered parts when a later turn switches the given
// quantity from a component to the whole, or projects one component.
function ratioLedger([source,...changes]:string[]){
  source=source.replace(/^[一-龥]{1,5}时/,'');
  const parts=/([一-龥]{1,6})(?:和|与)([一-龥]{1,6})按(?:重量|质量)?(\d+)比(\d+)配[,。]([一-龥]{1,6})(\d+)克/.exec(source);
  if(!parts || /合计|总量|一共|共多少|相差|比例是多少/.test(source) || source.match(/\d+/g)?.length!==3 || !/多少克/.test(source))return;
  const [,first,second,l,r]=parts;
  if(first.includes(second) || second.includes(first) || !+l || !+r || ![first,second].includes(parts[5]))return;
  const labels=[first,second],weights=[+l,+r];
  const component=(s:string)=>labels.findIndex(k=>s.includes(k));
  let scale=+parts[6]/weights[component(parts[5])];
  let view=1-component(parts[5]);
  if(!source.slice(parts.index+parts[0].length).includes(labels[view]))return;
  for(const q of changes){
    const amounts=q.match(/\d+/g)??[];
    if(amounts.length===1 && q.includes(amounts[0]+'克') && !/增加|减少|再加|剩余|翻倍|少用|多用/.test(q)){
      const total=/合计|总计|总共|一共|总量/.test(q);
      if(total && /各|分别|两[种样项者]|都报/.test(q) && !/差|比例改|改比例|分别增加|只报|仅报|只要/.test(q)){scale=+amounts[0]/(+l + +r);view=-1;}
      else if(!total && component(q)>=0 && labels.filter(x=>q.includes(x)).length===1 && /改|换/.test(q)){
        scale=+amounts[0]/weights[component(q)];view=1-component(q);
      }else return;
    }else if(!amounts.length && /只|仅/.test(q) && labels.filter(x=>q.includes(x)).length===1)view=component(q);
    else return;
  }
  const values=weights.map(w=>w*scale);
  if(!values.every(Number.isSafeInteger))return;
  const state={labels,weights,values,unit:'克',view};
  return {state,value:view<0?labels.map((k,i)=>k+values[i]+'克').join('，'):String(values[view])+(onlyValue.test(changes.at(-1)??source)?'':'克')};
}

// Treat elapsed minutes and distance as additive quantities. Changing
// the projection to one leg excludes stops outside that leg.
function tripLedger([source,...changes]:string[]){
  const leg=/(?:去程|单程)(\d+)(?:公里|千米)(?:用时|用了|耗时|花了)(\d+)分钟/.exec(source);
  if(!leg || !+leg[1] || !+leg[2] || source.match(/\d+/g)?.length!==2 ||
     !/均速|平均时速|平均速度/.test(source) || /往返|来回|休息|停车|不含|米每秒|每分钟/.test(source))return;
  const distance=+leg[1],outbound=+leg[2];
  let inbound=0,stop=0,returnOnly=false,decimal=false;
  for(const q of changes){
    if(returnOnly || /往返各|分别|为什么|多快了|差多少|推导|改成|多用|缩短|少用|快了|慢了|增加|米每秒|每分钟/.test(q))return;
    const tokens=q.match(/\d+/g)??[];
    const time=tokens.length===1 && q.includes(tokens[0]+'分钟')?Number(tokens[0]):0;
    decimal=/保留两位小数/.test(q);
    if(/保留/.test(q) && !decimal)return;
    if(!inbound && time && /返程|回程/.test(q) && /原路|同样的?路|同一路|等距|相同的?路/.test(q)
      && /往返|来回|全程/.test(q) && /均速|平均/.test(q) && !/休息|停车/.test(q))inbound=time;
    else if(inbound && !stop && time && /算上|计入|加上/.test(q) && /休息|停车/.test(q) && !/不|别|不要|除/.test(q))stop=time;
    else if(inbound && !tokens.length && /返程|回程/.test(q) && /单独|只看|只算|仅算/.test(q) &&
      !/全程|去程|总共|同时|算上/.test(q))returnOnly=true;
    else return;
  }
  const km=inbound && !returnOnly?2*distance:distance;
  const minutes=returnOnly?inbound:outbound+inbound+stop;
  const speed=km*60/minutes;
  if(!Number.isSafeInteger(speed*100))return;
  return {state:{distance,outbound,inbound,stop,returnOnly,km,minutes,speed},
    value:(decimal?speed.toFixed(2):String(speed))+(onlyValue.test(changes.at(-1)??source)?'':'公里/小时')};
}

// An equal distribution has two independent inputs. Editing the total
// preserves the number of groups, while editing capacity preserves total.
// Resolve the requested field only after applying the latest transition.
function distribution([source,...updates]:string[]){
  const init=/(\d+)([个张本只支把件盒袋瓶颗枚辆份块])[^\d]{0,12}(?:平均分|均分|平分)(?:成|到|为|给)(\d+)([排组份人队袋箱班列堆层])/.exec(source);
  if(!init || source.match(/\d+/g)?.length!==2 || !source.includes('每'+init[4]))return;
  const unit=init[2],group=init[4];
  if(group===unit || /剩|余|取出|至少|至多|最多|分别|相差|各不|同时|不足|未满/.test([source,...updates].join('')))return;
  let total=Number(init[1]),count=Number(init[3]),size=total/count;
  if(!total || !Number.isSafeInteger(size))return;
  let field='size';
  for(const q of updates){
    const nums=q.match(/\d+/g)??[];
    if(nums.length>1 || /不再|原来|改回|还原|撤|一半|翻倍|倍数|[百分之]率/.test(q))return;
    const n=Number(nums[0]);
    const per='每'+group;
    const asksCount=new RegExp('(?:多少|几)'+group+'|'+group+'数(?:为|是)?(?:多少|几)').test(q);
    const asksSize=q.includes(per) && /多少|几|只报|仅报|只要|只给/.test(q) && !asksCount;
    if(nums.length){
      if(!n)return;
      if(/(?:总数|总量|总共|合计)(?:改为|改成|换为|换成|变为|调整到|变成|修正为)\d+/.test(q)){
        total=n;size=total/count;
      }else if(new RegExp(group+'数(?:改成|改为|换成|调整到)\\d+').test(q)){
        count=n;size=total/count;
      }else if(q.includes(per) && !/不变|不动|照旧/.test(q.split(per).at(-1)!) &&
         new RegExp(per+'.{0,6}(?:多|少|改成|换成|改为)(?:放|装|分|摆|排)?\\d+'+unit).test(q)){
        size=/多(?:放|装|分|摆|排)?\d+/.test(q)?size+n:/少(?:放|装|分|摆|排)?\d+/.test(q)?size-n:n;
        count=total/size;
      }else return;
    }else if(!asksSize && !asksCount)return;
    if(!Number.isSafeInteger(size) || size<=0 || !Number.isSafeInteger(count) || count<=0 || count*size!==total)return;
    field=asksCount?'count':asksSize?'size':field;
  }
  const number=field==='size'?size:count;
  return {state:{total,count,size,field},value:String(number)+(onlyValue.test(updates.at(-1)??source)?'':field==='size'?unit:group)};
}

export function quantityState(requests:string[]){
  if(!requests.length || requests.length>12 ||
    requests.some(q=>q.length>90 || /[.+\-*/]|[a-z]|\d{7}|步骤|解释|过程|列式|为什么|英文|外币|翻译|元钱以外|单位换算|加入|虚构|假设|如果|撤销|改回|人民币以外|公式|税|升值|利润|折合|四舍五入/i.test(q)))return;
  return distribution(requests)??priceLedger(requests)??ratioLedger(requests)??tripLedger(requests);
}

// A flat fee belongs to an order, not to each line item. Keep prices in
// cents until the final projection and decline unbound monetary changes.
export function orderBalance(rows:readonly string[]){
  const [root,...edits]=rows;
  if(!root || /[.％%负-]|平分|税|均摊|含运费|不含|退款|满减|封顶|美元|欧元|运费也|全单|整单|再打|取消|免不了|不能免|不免|别免|不要免|每件收/.test(rows.join(' ')))return;
  const m=/每([件本台盒套个瓶张包份袋支])(?:为|售价|单价)?(\d{1,5})元/.exec(root);
  const fee=/(?:运费|送货费|配送费|邮费|包装费)(?:为|是)?(\d{1,5})元/.exec(root);
  const budget=/预算(?:为|是)?(\d{1,6})/.exec(root);
  if(!m||!fee||!budget||/折|分摊|每.{0,2}运费/.test(root))return;
  const unit=new RegExp('([一二两三四五六七八九十]{1,3}|\\d{1,5})'+m[1],'g');
  const counts=[...root.matchAll(unit)];
  const read=(s:string)=>{
    const [tens,ones]=s.split('十');
    return ones===undefined?integer(s):(tens?integer(tens):1)*10+(ones?integer(ones):0);
  };
  if(counts.length!==1 || /\d/.test(root.replace(m[0],'').replace(fee[0],'').replace(budget[0],'').replace(counts[0][0],'')))return;
  let quantity=read(counts[0][1]),charge=Number(fee[1]),tenths=10;
  for(const q of edits){
    const count=[...q.matchAll(unit)];
    const discount=/(?:按|打|享受)([一二两三四五六七八九1-9])折/.exec(q);
    if(count.length>1 || /\d/.test(q.replace(unit,'').replace(discount?.[0]??'','')) ||
       /加订|多订|少订|增加|追加|再订|少买|退掉|多买|再买|改回|不打折|免去一半|免除一半/.test(q))return;
    if(count.length){
      if(!/改|调整|换|变为|实际/.test(q))return;
      quantity=read(count[0][1]);
    }
    if(discount){
      if(!/仅|只|商品|货款|原价|本身|运费照/.test(q))return;
      tenths=integer(discount[1]);
    }
    if(/免(?:除|去)?(?:运费|邮费|配送费|送货费|包装费)/.test(q))charge=0;
    else if(!discount && !count.length && !/预算|结算|应付|总共|合计|余额/.test(q))return;
  }
  if(quantity<=0 || tenths<=0)return;
  const goods=quantity*Number(m[2])*tenths*10;
  const total=goods+charge*100;
  return {quantity,unitPrice:Number(m[2]),goods:goods/100,fee:charge,total:total/100,budget:Number(budget[1]),balance:(Number(budget[1])*100-total)/100};
}
