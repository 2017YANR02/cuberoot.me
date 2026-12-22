import {statisticalInterpretation} from './site_assistant_sample_state.js';
// These projections all require an unbroken sequence of understood edits.
// A partial match (including an unexplained operand) yields to the normal
// planner. A number in the preceding assistant message is never evidence.
const numbers=(s:string):string[]=>s.match(/\d+(?:\.\d+)?/g)??[];
const scalar=/(?:只|仅).{0,5}(?:数字|数值|整数)/;

function sample([root,...updates]:string[]){
  updates=updates.map(q=>q.replace(/均值(?!变化|变了)/g,m=>q.includes('中间两项')?m:'平均值')
    .replace(/^(?:若|如果)?(最后一|第[一二两三四五六七八九十0-9]+)(天|项|笔|次)(?:记错|有误|写错|录错)了?,?(?:应为|实为|实际(?:为|是|只有))/,'$1$2改成')
    .replace(/平均值变多少/,'平均值变成多少'));
  root=root.replace(/分别(?=为|是)/,'');
  if(/(?:中位数|平均值?).{0,3}(?:以外|除外|不算)/.test(root))return;
  if([root,...updates.map(q=>q.replace(/^保留新增值,/,''))].some(q=>/去掉|排除|移除|扣除|剔除|不包括|忽略|不计|替代|求差|方差|众数|极差|标准差|倒序|几倍|差多少|总和|不算|解释|列出|分别|保留|删除|合计|百分|平均.{0,5}中位数|中位数.{0,5}平均|增幅|变化率|加权|负数|倒数|[-/]/.test(q)))return;
  if(/速度|时速|解释|为什么|按顺序|排序后第/.test(root)||!/中位数|平均/.test(root) || /加权|速度|百分|负|[-/]|去掉|剔除/.test(root))return;
  const list=root.match(/\d+(?:\.\d+)?(?:[、,]\d+(?:\.\d+)?){2,19}/)?.[0];
  if(!list || numbers(root).length!==numbers(list).length)return;
  if(/(?:再加|加上|加入|增加|另加|加进|剔除|每次|各加|各减|翻倍|转换|换算|同时求|总和|总共)/.test(root))return;
  const items=numbers(list).map(Number);
  const unit=/^(分钟|小时|秒|元|分|米|件|本|千克|克|台|份|套|页)/.exec(root.split(list)[1])?.[1];
  const size=/([一二两三四五六七八九十])(?:次|组|项|个数|笔)/.exec(root);
  if(size && '零一二三四五六七八九十'.indexOf(size[1].replace('两','二'))!==items.length)return;
  const median=()=>{
    const sorted=items.slice().sort((a,b)=>a-b);
    return [sorted[Math.floor((items.length-1)/2)],sorted[Math.floor(items.length/2)]];
  };
  let prior=median(),editCount=0;
  // Record a correction at its original index, separate from appends.
  const patches:{index:number;before:number;last:boolean}[]=[];
  let metric=root.includes('中位数')?'median':'mean';
  const question=updates.at(-1)??root;
  for(const [step,q] of updates.entries()){
    if(/^(?:同一批|这|按目前的?)?([一二两三四五六七八九十]|[0-9]+)?(?:次|个|项)?[一-龥]{0,4},?(?:最长和最短|最大和最小)(?:相差|差)(?:多少|多久|几分钟)[?。]?$/.test(q)){
      const count=/(?:同一批|这)?([一二两三四五六七八九十]|[0-9]+)(?:次|个|项)/.exec(q)?.[1];
      if(step!==updates.length-1 || count && (Number(count)||'零一二三四五六七八九十'.indexOf(count.replace('两','二')))!==items.length)return;
      const spread=Math.max(...items)-Math.min(...items);
      if(!Number.isSafeInteger(spread))return;
      return {state:{items,spread},value:String(spread)+(unit??'')};
    }
    const undo=/^(?:保留新增值,)?(?:撤销|撤回|取消)(?:刚才|上次)?(?:对)?(末项|最后一(?:个数|项)|第[一二三四五六七八九十0-9]+项)的?(?:更正|改动|修改|修正),?(?:仍|再|重新)?(?:求|算)?(中位数|平均值?)[?。]?$/.exec(q);
    if(undo){
      const ordinal=undo[1].slice(1,-1);
      const index=Number(ordinal)||'零一二三四五六七八九十'.indexOf(ordinal);
      const matches=patches.filter(p=>undo[1].startsWith('第')?p.index===index-1:p.last);
      if(matches.length!==1 || patches.filter(p=>p.index===matches[0].index).length!==1)return;
      const change=matches[0];
      prior=median();
      items[change.index]=change.before;
      patches.splice(patches.indexOf(change),1);
      metric=undo[2]==='中位数'?'median':'mean';
      editCount++;
      continue;
    }
    if(/撤回|撤销|取消|保留新增值/.test(q))return;
    const extremes=/^(?:请)?(?:只|仅)?(?:给|报|要|写|输出|求|列出)(?:出)?(?:这([一二两三四五六七八九十]|\d+)(?:项|个数|次|笔)中?)?的?(最大值|最小值)(?:和|、|与|及)(最大值|最小值)(?:,按(?:这个|此)顺序)?[?。]?$/.exec(q);
    if(extremes && extremes[2]!==extremes[3]){
      const count=extremes[1];
      if(count && (Number(count)||'零一二三四五六七八九十'.indexOf(count.replace('两','二')))!==items.length)return;
      if(step<updates.length-1)continue;
      const order=extremes.slice(2);
      const values=order.map(label=>label==='最大值'?Math.max(...items):Math.min(...items));
      return {state:{items,order,values},value:order.map((label,i)=>label+values[i]+(unit??'')).join('，')};
    }
    if(/中位数|中间两项的均值/.test(q))metric='median';
    else if(/平均/.test(q))metric='mean';
    const pos=/第([一二三四五六七八九十]|\d+)(?:个|项|位|次)/.exec(q);
    const pair=/(\d+(?:\.\d+)?)(?:换|改|更正|订正|修正|纠正|替换)(?:为|成|到)(\d+(?:\.\d+)?)/.exec(q);
    if(!pair){
      // Normalise a recorded error and a corrected-series append into
      // separate typed edits before looking for a positional operand.
      const corrected=q.replace(/^(第[一二三四五六七八九十0-9]+(?:项|次|笔|个))(?:记错|录错|写错|有误)了?,?(?:应为|应该是|实际为)/,'$1改成')
        .replace(/^(?:按|用)(?:更正|修正|修改)(?:后|过)?的?数据,?再加(?=一[个次项笔])/,'再加入');
      // Index corrections replace exactly one observation. Appends change
      // the denominator. Do not treat a positional number as a new sample.
      const indexed=/^(?:请)?(?:把|将)?(最后|末|第[一二两三四五六七八九十0-9]+)(?:一)?(?:项|个|次|笔|位|天)(?:数据|数值|用时|数)?(?:改|更正|修正|调整|换)(?:成|为|到)(\d+(?:\.\d+)?)(分钟|小时|秒|元|分|米|件|本|千克|克|台|份|套|页)?(?=后|[,。?]|$)/.exec(corrected);
      const append=/^(?:在.{0,10}(?:数据|样本|基础|结果)上,?)?(?:再|又|另外)?(?:放入|加入|添加|追加|补入|补充|添|加上)(?:一[个笔项次])?(\d+(?:\.\d+)?)(分钟|小时|秒|元|分|米|件|本|千克|克|台|份|套|页)?(?=[,。?]|$)/.exec(corrected);
      const edit=indexed??append;
      if(edit){
        let tail=corrected.slice(edit[0].length).replace(/^后/,'');
        if(append && items.length%2===1)tail=tail.replace(/(?:这次)?取中间两项的均值/,'中位数');
        const measure=indexed?indexed[3]:append?.[2];
        if(measure && measure!==unit || tail && !/^[,。?]*(?:请|再|重新|重|求|算|新的?|现在|这组|的|算术|平均|数|值|中位数|变成|改成|只报|是|多少|几|只给数字|只要数字|只报数字|[?,。])*$/.test(tail))return;
        let i=items.length;
        if(indexed){
          // With repeated values, a bare ordinal can refer to an occurrence
          // or an absolute index. Require an explicit position or old value.
          if(indexed[0].includes('个') && new Set(items).size!==items.length)return;
          const n=indexed[1].slice(1).replace('两','二');
          i=indexed[1].startsWith('第')?(Number(n)||'零一二三四五六七八九十'.indexOf(n))-1:items.length-1;
          if(i<0 || i>=items.length || !Number.isInteger(i))return;
        }
        prior=median();
        if(indexed)patches.push({index:i,before:items[i],last:i===items.length-1});
        items[i]=Number(indexed?.[2]??append![1]);
        editCount++;
        continue;
      }
      if(pos || numbers(q).length || /添|追加|增加|加上|补|删除|替换|求和|翻倍|减半/.test(q) || !/中位数|平均|只.{0,4}数/.test(q))return;
    }else{
      const from=Number(pair[1]);
      const index=pos?(Number(pos[1])||'零一二三四五六七八九十'.indexOf(pos[1]))-1:items.indexOf(from);
      if(numbers(pos?q.replace(pos[0],''):q).length!==2 || items[index]!==from ||
        !pos && items.filter(x=>x===from).length!==1)return;
      editCount++;
      prior=median();
      patches.push({index,before:from,last:index===items.length-1});
      items[index]=Number(pair[2]);
    }
  }
  const mid=median();
  const result=metric==='mean'?items.reduce((a,b)=>a+b,0)/items.length:(mid[0]+mid[1])/2;
  if(!Number.isSafeInteger(result*1000000))return;
  const state={items,metric,middleAfter:mid,middleBefore:prior,result};
  if(/更正|改动|换掉|替换/.test(question) && /影响|变化|改变/.test(question) && metric==='median' && updates.length>1){
    if(editCount!==1||prior[0]!==mid[0]||prior[1]!==mid[1])return;
    return {state,value:'没有影响。排序后中间的'+(items.length%2?'数仍是'+mid[0]:'两个数仍是'+mid.join(' 和 '))+'，中位数仍为 '+result+'。'};
  }
  if(statisticalInterpretation(question))return;
  if(/为什么|原因|理由|影响|变化|比较|单位|最大|最小|总和|几分|分别(?!为|是)|还要|为何/.test(question))return;
  return {state,value:String(result)+(unit && !scalar.test(question)?unit:'')};
}

const timestamp=/([01]?\d|2[0-3]):([0-5]\d)/g;
function interval([root,...edits]:string[]){
  if(/上午|下午|晚上|凌晨|中午|点半|点整/.test(root))return;
  root=root.replace(/(?<!\d)([01]?\d|2[0-3])点([0-5]?\d)分(?!钟)/g,(_,h,m)=>h+':'+m.padStart(2,'0'));
  const times=[...root.matchAll(timestamp)];
  if(times.length!==2 || numbers(root).length!==4 || !/多少分钟|几分钟|时长/.test(root) ||
     /休息|间隔|时区|扣|暂停|额外|折算|工作日|跨月/.test(root))return;
  const weekdays=[...root.matchAll(/周([一二三四五六日天])/g)].map(m=>'一二三四五六日'.indexOf(m[1].replace('天','日')));
  const clock=(m:RegExpMatchArray)=>Number(m[1])*60+Number(m[2]);
  let start=clock(times[0]),end=clock(times[1]);
  if(weekdays.length===2){
    if((weekdays[1]-weekdays[0]+7)%7!==(start>end?1:0))return;
  }else if(start>end && !/次日|第二天|翌日|隔天|跨夜|次晨/.test(root))return;
  if(end<start)end+=1440;
  let excluded=0;
  for(const edit of edits){
    const q=edit.replace(/(?:出发|到达|开始|结束|起点|终点|起始|截止|开头|结尾)(?:时间|时刻)?(?:保持)?不变/g,'');
    const wait=/(?:等了|等待|停留|休息)(\d+)分钟/.exec(q);
    if(wait && !excluded && numbers(q).length===1 && /只算(?:移动|行驶|行走)/.test(q)){
      excluded=Number(wait[1]);
      continue;
    }
    if(excluded && /包括|总共|全程|恢复|等|停留|休息|合计|算上/.test(q))return;
    const values=numbers(q);
    if(!values.length && /时长|换成|换算|小时|分钟/.test(q)&&!/点|延|挪|提前|一半|分成|[一二两三四五六七八九十半](?:小时|分钟)|扣|加|减|休息|之前|改回/.test(q))continue;
    const from=/开始|起始|起点|开头|出发/.test(q);
    const to=/结束|终点|截止|结尾|到达/.test(q);
    const role=from===to?undefined:from?'start':'end';
    if(!role||/各|同时|都|日期|延至次日/.test(q))return;
    const base=role==='start'?start:end;
    let value:number;
    const delta=/(\d+)分钟/.exec(q);
    const exact=q.matchAll(timestamp).next().value;
    const hour=/凌晨([一二两三四五六七八九十])点整/.exec(q);
    if(delta && values.length===1 && /前|后|延|推迟|晚|早/.test(q)){
      if(/不再|不要|不提|不推|最晚|最早|晚点多久/.test(q))return;
      value=base+(/提前|早|往前|向前/.test(q)?-1:1)*Number(delta[1]);
    }else if(exact && values.length===2 && /换|改|更正/.test(q))value=clock(exact)+1440*Math.floor(base/1440);
    else if(hour && !values.length && /换|改|更正/.test(q))value=60*'零一二三四五六七八九十'.indexOf(hour[1].replace('两','二'))+1440*Math.floor(base/1440);
    else return;
    if(role==='start')start=value;
    else end=value;
  }
  const minutes=end-start-excluded,q=edits.at(-1)??root;
  if(minutes<=0||minutes>=1440||/何时|几点|哪个|什么时候|对比|秒/.test(q))return;
  if(/小时/.test(q) && (!/分/.test(q)||scalar.test(q)))return;
  const value=/小时/.test(q)?Math.floor(minutes/60)+'小时'+minutes%60+'分钟':String(minutes)+(scalar.test(q)?'':'分钟');
  return {state:{start,end,minutes,excluded},value};
}

// Evaluate before/after and immediate-neighbour constraints independently.
// Enumerating up to five named items bounds search to 120 permutations.
function precedence([root,...edits]:string[]){
  if([root,...edits].some(q=>/理由|说明|解释|为何|几种|多少|列式|推理|相隔|倒数|除了|排除/.test(q)))return;
  if(!/顺序|次序|排序/.test(root) || /不能|不在|或|除外|不排|分别|紧挨|恰好|隔|相邻/.test(root))return;
  const names=[...new Set(root.match(/[甲乙丙丁戊]/g))];
  if(names.length<3)return;
  const relations=[...root.matchAll(/([甲乙丙丁戊])(?:又|则)?(?:排)?在([甲乙丙丁戊])([前后])/g)];
  if(relations.length<names.length-1||relations.length*2!==root.match(/[甲乙丙丁戊]/g)?.length)return;
  const edges=relations.map(([,a,b,d])=>d==='前'?[a,b]:[b,a]);
  const adjacent:string[][]=[];
  let view='all';
  for(const q of edits){
    if(/不在|并非|不要|只给|排除|不能|相隔|倒数/.test(q))return;
    const flip=/反转|翻转|交换|对调|颠倒/.test(q);
    const neighbour=/([甲乙丙丁戊])紧(?:挨|跟|接)在?([甲乙丙丁戊])([前后])/.exec(q);
    const labels=q.match(/[甲乙丙丁戊]/g)??[];
    if(labels.some(x=>!names.includes(x)))return;
    if(flip){
      if(labels.length!==2||labels[0]===labels[1])return;
      const hit=edges.filter(e=>labels.every(x=>e.includes(x)));
      if(hit.length!==1)return;
      hit[0].reverse();
    }else if(neighbour && labels.length===2){
      const [,a,b,d]=neighbour;
      adjacent.push(d==='后'?[b,a]:[a,b]);
    }else if(labels.length)return;
    if(/最靠前|第一位|谁.{0,5}在最前/.test(q))view='first';
    else if(/所有|可能的|次序|顺序/.test(q))view='all';
    else return;
  }
  const orders:string[]=[];
  function visit(order:string){
    if(order.length<names.length){
      for(const x of names)if(!order.includes(x))visit(order+x);
    }else if(edges.every(([a,b])=>order.indexOf(a)<order.indexOf(b)) &&
      adjacent.every(([a,b])=>order.indexOf(a)+1===order.indexOf(b)))orders.push(order);
  }
  visit('');
  if(!orders.length || orders.length>12 || view==='first' && orders.some(o=>o[0]!==orders[0][0]))return;
  return {value:view==='first'?orders[0][0]:orders.map(o=>[...o].join('、')).join('\n'),state:{edges,adjacent,view,orders}};
}

// One balance, multiple transactions. Corrections mutate a unique entry;
// a later comparison selects a view without appending another transaction.
function ledgerProjection([source,...turns]:string[]){
  if(!turns.length || !/现在|现有|还剩|剩下|目前|还有/.test(source) ||
      !/几|多少/.test(source) || [source,...turns].some(t=>/每|各|分别|一半|倍|分配|百分|比例|平均|大约|约有|至少|至多|没有|不|[.%+-]|[一二两三四五六七八九十]+[本张件个篇份袋箱]/.test(t)))return;
  const clauses=source.split(/[,。]/);
  const start=/^[一-龥]{0,10}?(?:收到|收|有|购入|买入|准备|入库|到货)了?(\d+)(篇|本|件|张|份|个|袋|箱)[一-龥]{0,6}$/.exec(clauses.shift()!);
  if(!start || !clauses.length)return;
  const initial=Number(start[1]),unit=start[2],changes:{action:string,sign:number,amount:number}[]=[];
  const add=(s:string)=>{
    const m=/^(?:后来|随后|接着|之后)?(?:又|再|另)?(?:(收到|收|增加|加入|购入|买入|入库|退回|退还|退掉|用掉|减少|送出|卖出|取走)了?(\d+)(.)|(\d+)(.)(退回|退还|退掉|用掉|减少|送出|卖出|取走))$/.exec(s);
    if(!m || (m[3]??m[5])!==unit)return false;
    const action=m[1]??m[6];
    changes.push({action,sign:/^(?:收|增加|加入|购入|买入|入库)/.test(action)?1:-1,amount:Number(m[2]??m[4])});
    return true;
  };
  if(!new RegExp('^(?:现在|目前|现|还)?(?:还剩|还有|有|剩下|剩)?(?:几|多少)'+unit+'[?]?$').test(clauses.pop()!) || !clauses.every(add))return;
  let view='balance';
  for(const t of turns){
    view='balance';
    const [edit,...tail]=t.replace(/[。?]$/,'').split(',');
    const comparison=/^(?:跟|与|比|相较于)(?:最初|原来|起初|原先)(?:收到|有|购入|准备|入库)?的?(\d+)(.)(?:相比)?,?(?:目前|现在)?(多|少|相差)了?(?:几|多少)(.)$/.exec(t.replace(/[。?]$/,''));
    if(comparison){
      if(Number(comparison[1])!==initial || comparison[2]!==unit || comparison[4]!==unit)return;
      view=comparison[3];
      continue;
    }
    if(tail.length>1 || tail.length && !new RegExp('^(?:只|仅)(?:报|给|要|写|输出)(?:'+unit+'数|数字|数值|数量)$').test(tail[0]))return;
    const update=/^([一-龥]+?)(?:数量|数|量)?(?:改|更正|调整|修正)(?:成|为|到)(\d+)(.)$/.exec(edit);
    if(update){
      const matches=changes.filter(e=>e.action===update[1]);
      if(matches.length!==1 || update[3]!==unit)return;
      matches[0].amount=Number(update[2]);
    }else if(!add(edit))return;
  }
  let total=initial;
  for(const entry of changes){
    total+=entry.sign*entry.amount;
    if(total<0 || !Number.isSafeInteger(total))return;
  }
  const diff=total-initial;
  if(view==='多' && diff<0 || view==='少' && diff>0)return;
  const result=view==='balance'?total:Math.abs(diff);
  return {state:{initial,changes,total,view,unit,result},value:String(result)+(scalar.test(turns.at(-1)!)?'':unit)};
}

export function projectMeasures(requests:string[]){
  if(!requests.length||requests.some(q=>q.length>130 || /\d{8}|[a-z]|翻译|原因|列式|步骤|写出过程|精确到|举例|删除|移除|另加|英文|四舍五入|分别计算|证据|来源|联网|最新消息|排名|原样(?:抄|输|写|复)|对错|哪里错|正确吗/i.test(q)))return;
  const normalized=requests.map(q=>q.normalize('NFKC').replace(/\s/g,''));
  const specialized=submitters(normalized)??journey(normalized)??sample(normalized)??ledgerProjection(normalized);
  if(specialized)return specialized;
  if(normalized.some(q=>/为什么|为何|推导|理由|详细|说明|另外|同时求|列出算式/.test(q)))return;
  const clipped=duration(normalized);
  if(clipped)return clipped;
  if(normalized.some(q=>/去掉|扣除|别算|还要|同时求|并求|不需要算/.test(q)))return;
  return draws(normalized)??interval(normalized)??precedence(normalized)??ratio(normalized);
}

// A projection can change the requested precision or the display unit
// without changing either operand. Use integer ratios until formatting.
function displayRatio(part:number,total:number,format:string){
  if(!Number.isSafeInteger(part)||!Number.isSafeInteger(total)||part<0||part>total||total<=0)return;
  if(/(?<!百)分数/.test(format)){
    let a=part,b=total;
    while(b)[a,b]=[b,a%b];
    return part/a+'/'+total/a;
  }
  const digits=/保留([01234零一二两三四])位/.exec(format)?.[1];
  if(/小数/.test(format) && !digits)return;
  if(!digits && part*10000%total)return;
  const n=digits?(/\d/.test(digits)?Number(digits):'零一二三四'.indexOf(digits.replace('两','二'))):2;
  const scale=10**n;
  if(!Number.isSafeInteger(part*200*scale+total))return;
  const rounded=Math.floor((part*200*scale+total)/(2*total))/scale;
  return (digits?rounded.toFixed(n):String(rounded))+'%';
}
function ratio([root,...updates]:string[]){
  if(!/占|比例|转化率|百分|浓度/.test(root)||numbers(root).length!==2||/负|[.\-/]|约为|大约|分别|几倍|相差/.test(root))return;
  const liquid=/(?:糖水|盐水|溶液).{0,5}?(\d+)克.{0,8}?(糖|盐|溶质).{0,4}?(\d+)%/.exec(root);
  const people=/(\d+)人(到场|出席|参加).{0,10}其中(\d+)人(报名|注册|通过|合格|完成|购买)/.exec(root);
  if(!liquid && !people)return;
  let total=Number((liquid??people)![1]);
  const name=liquid?.[2];
  let part=liquid?total*Number(liquid[3])/100:Number(people![3]);
  let format=root,view=liquid && /多重|多少克|重多少/.test(root)?'mass':'ratio';
  if(!Number.isSafeInteger(part)||total<=0||part>total)return;
  for(const q of updates){
    if(/多加|不加|改变比例|还要|分别|再加一|几倍|总重多少|多少人|重量多少|多少克水|蒸发率|少了多少|多了多少|相差|说明|换掉|(?:兑入|加进|加了?|倒入|加入).{0,8}(糖水|盐水|溶液)|浓度不变|是否正确/.test(q))return;
    const operands=numbers(q.replace(/保留\d位/,''));
    if(operands.length>1)return;
    if(operands.length){
      const amount=Number(operands[0]);
      if(!Number.isSafeInteger(amount))return;
      if(liquid){
        const water=/(兑入|加进|加了?|倒入|加入|蒸掉|蒸发掉?|蒸发了)(\d+)克(?:清|白|纯)?水/.exec(q);
        if(!water||Number(water[2])!==amount||/损失/.test(q.replace(/没有损失|没有.{1,3}损失|没损失.{0,2}|无损失/g,'')))return;
        total+=water[1].startsWith('蒸')?-amount:amount;
        view='ratio';
      }else if(people){
        const slot=q.slice(0,q.indexOf(operands[0]));
        if(!/更正|实际|应是|改为|改成|原来是|实为/.test(slot)||!q.includes(operands[0]+'人'))return;
        if(slot.includes(people[2])===slot.includes(people[4]))return;
        if(slot.includes(people[2]))total=amount;
        else part=amount;
      }
    }else if(!/比例|百分|分数|浓度|占比|换成/.test(q))return;
    if(total<=0||part>total)return;
    if(/分数|百分|保留/.test(q))format=q;
    if(/浓度|百分|比例|占/.test(q))view='ratio';
    if(liquid && /重变|多重|质量变|质量有|多少克/.test(q))view='mass';
  }
  const q=updates.at(-1)??root;
  const value=view==='mass' ? (/变/.test(q)?'没有变化，'+name+'仍为 ':'')+part+' 克' : displayRatio(part,total,format);
  if(!value || scalar.test(q))return;
  return {state:{total,part,view,format},value};
}

// The duration ledger retains the source length, exclusions and divisor.
// A change in display unit must never discard a split or round a cut.
function duration([root,...updates]:string[]){
  root=root.replace(/起首(?=的?\d+秒)/g,'开头');
  const parsed=/(?:长|时长|共|录音|音频|视频)(\d+)分(?:钟)?(\d+)秒/.exec(root);
  if(!parsed || /几分钟|各多少|每.{0,2}秒|多少秒后|加速|倍速|原速/.test(root) || numbers(root).length!==4 || Number(parsed[2])>=60 ||
     !/剪|去掉|扣|裁|删/.test(root))return;
  const seconds=Number(parsed[1])*60+Number(parsed[2]);
  const cuts:Record<string,number>={};
  let divisor=1,unit='mixed';
  for(const request of [root,...updates]){
    const q=request.replace(/起首(?=的?\d+秒)/g,'开头').replace(/(片尾|开头|片头|结尾)(?:还要)?再剪掉/g,'$1再剪');
    // Read the edited side independently of the clause preserving the
    // opposite cut. A conflicting or extra instruction needs the writer.
    const relative=/^(?:把)?(开头|片头|末尾|结尾|片尾|尾部)(?:比(?:刚才|之前|上次))?(?:再)?(多留|少剪|多剪|再剪)(\d+)秒(.*)$/.exec(q);
    const keep=relative && /头/.test(relative[1])?'(?:尾部|片尾|结尾|末尾)':'(?:开头|片头)';
    const unchanged=new RegExp('^'+keep+'(?:照旧|不改|不动|不变)$');
    const cutDelta=relative && relative[4].replace(/呢[。?？]?$/,'').split(/[,。?？]/).every(clause=>
      !clause || unchanged.test(clause) || /^(?:(?:算算|重算|算一下|求|报|给出)?(?:新的?|现在的?)?(?:净时长|剩余时长|余下时长)|其他不动|其余不变|改完多长|还有多长|净时长|现在多长|还剩多少秒|还剩多长)$/.test(clause))?relative:undefined;
    if(cutDelta && q!==root && divisor===1){
      const side=cutDelta[1].includes('头')?'start':'end';
      cuts[side]+=Number(cutDelta[3])*(/多留|少剪/.test(cutDelta[2])?-1:1);
      if(cuts[side]<0)return;
      if(/多少秒/.test(q))unit='seconds';
      continue;
    }
    if(/还要|再减|再剪|多剪|\.|负|各剪|各去|恢复|之前|原本|撤销|少剪|不用剪|取消|增加|提前|多出|合并|改回|两倍|一半/.test(q))return;
    const matches=[...q.matchAll(/(开头|片头|前端|末尾|结尾|片尾|末端)(?:的|实际|其实|应为|要|改成|改为|剪掉|剪去|扣掉|去掉|删掉|了|是|为)*(\d+)秒/g)];
    const split=/(?:分成|等分为?|均分为?|平分成?)([两二三四五六七八九十]|\d+)段/.exec(q);
    if(split && (!/均|等分|平分|等长|相同|一样长/.test(q)||divisor!==1))return;
    if(q===root && matches.length!==2 || q!==root && matches.length && !/其实|实际|改为|改成|应为/.test(q))return;
    if(numbers(q).length!==matches.length+(q===root?2:0)+(split && /\d/.test(split[1])?1:0))return;
    if(!matches.length && !split && !/^(?:请|那|再|只|仅|用|报|给|出|回|写成|写|结果|时长|我|把|的|换算成|换成|改用|表达|每段|一段|各|多少秒|几秒|分和秒|几分几秒|分秒|[。?？,])+$/u.test(q))return;
    for(const [,label,num] of matches)cuts[/头|前/.test(label)?'start':'end']=Number(num);
    if(Object.keys(cuts).length!==2)return;
    if(split)divisor=Number(split[1])||'零一二三四五六七八九十'.indexOf(split[1].replace('两','二'));
    if(/分和秒|分秒|几分几秒/.test(q))unit='mixed';
    else if(/多少秒|几秒/.test(q))unit='seconds';
  }
  const result=(seconds-cuts.start-cuts.end)/divisor;
  if(!Number.isSafeInteger(result)||result<=0)return;
  const last=updates.at(-1)??root;
  if(/一共|合计|总共|总时长|加起来|几分钟|过程|解释/.test(last) && updates.length || scalar.test(last))return;
  const value=unit==='seconds'||result<60?result+'秒':Math.floor(result/60)+'分'+(result%60?result%60+'秒':'钟');
  return {state:{seconds,cuts,divisor,unit,result},value};
}

// Conditional draws update both the favourable and total counts. A change
// in replacement policy replays the known first draw from the initial bag.
function draws([root,...updates]:string[]){
  if(!/等可能|随机|均匀/.test(root)||!/概率|几率/.test(root)||numbers(root).length!==2)return;
  const colors='红蓝绿黄白黑紫橙';
  const groups=[...root.matchAll(new RegExp('(\\d+)(?:个|颗|只)?(['+colors+'])色?球','g'))];
  if(groups.length!==2 || groups[0][2]===groups[1][2] || !/(?:摸|抽|取)(?:出|到)?一[个颗只]/.test(root))return;
  const target=groups.find(g=>root.slice(groups[1].index!+groups[1][0].length).includes(g[2]));
  if(!target || /两次|两颗|两个球|不等|连续|再摸|不均匀|抽两|取两|摸两/.test(root) || [root,...updates].some(q=>/至少|至多|不是|以外|百分|小数|解释|为什么|写出|分别|多少个|三次|第三|再加|取走|多放|先后|相反|不同色|或|没有放回/.test(q)))return;
  const other=groups.find(g=>g!==target)!;
  const total=Number(target[1])+Number(other[1]),part=Number(target[1]);
  if(!part||part===total||root.slice(groups[1].index!+groups[1][0].length).includes(other[2]))return;
  let first:string|undefined,replaced:boolean|undefined,both=false;
  for(const q of updates){
    if((q.match(/放回/g)??[]).length>1||/不再|没有|改回|并非|也不|还是不|未放|同时|反而|第三|一次都|再摸两|换为|不把|不将/.test(q))return;
    if(numbers(q).length||q.includes(other[2])||!/(?:再|第二|下一|两次|连续)/.test(q))return;
    if(q.includes('放回'))replaced=!q.includes('不放回');
    const known=/第?一[颗次个只].{0,6}?(红|蓝|绿|黄|白|黑|紫|橙)/.exec(q);
    if(known && /假设|若|已知|确实|已经|如果/.test(q))first=known[1];
    both=/两次都/.test(q);
    if(replaced===undefined || !both && (first!==target[2] || /是不是|是否/.test(q)) || both && !q.includes(target[2]))return;
  }
  const loss=replaced===false?1:0;
  const numerator=(part-loss)*(both?part:1);
  const denominator=(total-loss)*(both?total:1);
  if(!Number.isSafeInteger(denominator)||!denominator)return;
  const value=displayRatio(numerator,denominator,'分数');
  if(value)return {state:{part,total,first,replaced,both,numerator,denominator},value};
}

// Average over equal distances uses the harmonic mean. The arithmetic
// mean applies only after the user changes the weights to equal durations.
function journey([root,...updates]:string[]){
  if(/去掉|去除|剔除|忽略|扣除|为什么|为何|一半时间|按时间|各用/.test(root)||!/平均时速|平均速度/.test(root) || !/往返同一|前半程.{1,20}后半程/.test(root) ||
     !/时速/.test(root) || numbers(root).length!==2 ||
     [root,...updates].some(s=>/停车|停留|休息|休整|风速|逆风|时间差|单程用时|米每秒|英里|换算|分之|求和|增加|加速|减速|大约|保留|途中|实际|多久|相差|路程多少|多长|[.%]/.test(s)))return;
  const values=[...root.matchAll(/(\d+)(?:公里|千米)/g)];
  if(values.length!==2)return;
  const [a,b]=values.map(m=>Number(m[1]));
  if(!a||!b || !Number.isInteger(2*a*b*1000/(a+b)))return;
  const equalDistance=2*a*b/(a+b),equalTime=(a+b)/2;
  let basis='distance',compared=false,why=false;
  for(const q of updates){
    if(numbers(q).length||/公里|千米|先后|交换|倒过来|差几|同时/.test(q))return;
    why=/为何|为什么|为啥|原因/.test(q);
    if(why){
      if(!compared||!/两个|两次|不同|不一样/.test(q)||a===b)return;
    }else if(/各(?:骑|用|行驶|跑|走)?(?:半|一|两|相同|同样)(?:个?小时|时间)|等时(?:长|间)/.test(q)){
      basis='time';compared=true;
    }else if(/同一路段|等距|等路程|原本|最初/.test(q) && /时速|速度|重报|结果/.test(q))basis='distance';
    else return;
  }
  const state={a,b,equalDistance,equalTime,basis,why};
  const last=updates.at(-1)??root;
  if(/解释|过程|推导|算式|列式|步骤|说明/.test(last)&&!why)return;
  if(why)return {state,value:'平均速度看总路程除以总时间。走同样远的两段，慢的那段用时更久，把平均速度拉低了。两段用时一样长时，快慢两段对平均速度的影响才一样大。'};
  return {state,value:String(basis==='time'?equalTime:equalDistance)+(scalar.test(last)?'':' 公里/小时')};
}

// A count of records alone is not a count of distinct authors. Bounds
// become available only after the user specifies the mapping explicitly.
function submitters([root,...edits]:string[]){
  if(!/意见|反馈|建议|留言/.test(root) || !/人/.test(root) ||
     !/其中|里面/.test(root) || /每人|匿名|联名|不足|约有|超过|至少|最多|重复|分别|一人一|每条/.test(root))return;
  const entries=[...root.matchAll(/(\d+)条/g)].map(m=>Number(m[1]));
  // A proposed number in a yes/no question is a hypothesis, not a
  // third input. Do not use it to infer a one-to-one mapping.
  const hypothesis=/(?:能说|可以说|代表|说明|就有|能认为)有?(\d+)个?人.{0,10}吗[?]?$/u.exec(root);
  if(entries.length!==2 || !entries[0] || !entries[1] || entries[1]>entries[0] ||
     numbers(root).length!==(hypothesis?3:2) || hypothesis && Number(hypothesis[1])!==entries[1])return;
  if(!edits.length && hypothesis)return {state:{entries},value:'不能确定。'+entries[1]+' 条记录不等于 '+entries[1]+' 个不同的人。同一个人可能多次提交，一条也可能由多人共同提交，需要按提交人去重。'};
  let single=false,repeat=false;
  for(const [i,q] of edits.entries()){
    if(/不同人|不重复|不允许|不能|限制|上限为|每人|分组|解释|为什么|各自|分别|举例|不超过|改成|如果不|联名/.test(q))return;
    if(i===edits.length-1 && /条数|记录数/.test(q) && /占比|比例/.test(q) && /百分|分数/.test(q) &&
      !/人|其他|剩余|未提|不提|之外|除去|反过来|别的|非|小于/.test(q) && !numbers(q.replace(/保留[0-4]位/,'')).length){
      const subject=/提到([一-龥]{2,12})[。,]/.exec(root)?.[1];
      if(!subject || !q.includes(subject))return;
      const value=displayRatio(entries[1],entries[0],q);
      if(value)return {state:{entries,part:entries[1],total:entries[0]},value};
      return;
    }
    if(numbers(q).length || /百分/.test(q))return;
    if(/每条(?:只有|仅有|仅|只对应)(?:一个|一名|一位)(?:提交人|作者|提交者|反馈人)/.test(q))single=true;
    if(/允许同一(?:个)?人重复提交/.test(q))repeat=true;
    if(!single || !/最少|最多/.test(q) || /总共|一共|全体|全部/.test(q))return;
  }
  const q=edits.at(-1);
  if(!q)return;
  const minimum=q.includes('最少');
  if(minimum===q.includes('最多') || minimum && !repeat)return;
  const count=minimum?1:entries[1];
  return {state:{entries,single,repeat,minimum},value:scalar.test(q)?String(count):(minimum?'最少':'最多')+count+'人。'};
}

// Keep calibration and application separate. Revising a calibration
// changes the rate; using that rate on a new quantity changes only the
// operand. Exact, same-unit changes need no rounded intermediate results.
export function proportionalProjection(rows:readonly string[]){
  if(rows.length<3 || rows.length>8 || rows.some(q=>q.length>105 ||
    /往返|停|休息|逆风|顺风|上坡|下坡|加速|减速|不同速度|再加|不足|倒推|约|至少|最多|只给|原来的|解释|过程|假设|不按|不要|忽略|[{}<>]/.test(q)))return;
  const root=rows[0];
  if(!/匀速|恒速|速度不变|平均速度|效率不变|每分钟/.test(root))return;
  const base=/(?<![.\d-])(\d{1,6})(公里|千米|米|件|页|份|个|升|张|箱)(?:路程)?(?:一共|总共|共)?(?:用时|用了|用|耗时|花了|需要)(\d{1,5})分钟/.exec(root);
  if(!base || root.match(/\d+/g)?.length!==2 || !+base[1] || !+base[3])return;
  const unit=(s:string)=>/公里|千米/.test(s)?'米':s;
  const amount=(n:string,s:string)=>Number(n)*(/公里|千米/.test(s)?1000:1);
  const quantity=amount(base[1],base[2]);
  let minutes=Number(base[3]),work:number|undefined;
  let calibrated=1;
  const log:string[]=[];
  for(const [i,raw] of rows.entries()){
    if(!i)continue;
    const q=raw.replace(/\s|[。？?]$/g,'');
    const edit=/^(?:如果|那么|若)?(?:只|仅)?(?:把|将)?(?:用时|所需时间|时间)(?:换成|调为|改为|改成|变为)(\d{1,5})分钟(?:[，,](?:折算成|换成|改成|求)?(?:米|公里|千米|件|页|份|个|升|张|箱)每(?:分钟|小时)(?:呢)?)?$/.exec(q);
    const revised=/^(?:总)?(?:数量|件数|张数|路程|距离|页数)不变[，,](?:实际|更正)(?:为|是|用时|用了)(\d{1,5})分钟(?:才)?(?:完成|做完|印完|走完|跑完)?(?:[，,]重新算(?:速度|效率))?$/.exec(q);
    if(revised && work===undefined && +revised[1]>0){
      minutes=Number(revised[1]);
      calibrated=i+1;
      continue;
    }
    if(edit && work===undefined && Number(edit[1])>0){
      minutes=Number(edit[1]);
      calibrated=i+1;
      continue;
    }
    const same=/^(?:还|再|仍)?(?:维持|保持|按|用|以|沿用)(?:这个|上面|刚才|该|同样|修正后|更正后|更新后|第([一二三四五六七八1-8])(?:轮|问))的?(?:速度|效率|速率)[，,]?/.exec(q);
    if(same && same[1] && (Number(same[1])||'零一二三四五六七八'.indexOf(same[1]))!==calibrated)return;
    const reference=same??/^(?:如果|若)?(?:这批|本批|当前|这段)(?:纸)?/.exec(q);
    if(!reference)return;
    const action=q.slice(reference[0].length);
    const apply=/^(?:骑|骑行|行驶|走|跑|加工|制作|处理|完成|打印|印|读|生产|装|做)?(\d{1,6})(公里|千米|米|件|页|份|个|升|张|箱)(?:需要|用|要|得)?(?:多久|多长时间|多少分钟|几分钟)$/.exec(action);
    if(same && apply && unit(apply[2])===unit(base[2])){
      work=amount(apply[1],apply[2]);
      log.push('用量='+work+unit(base[2]));
      continue;
    }
    const scale=/^(距离|路程|数量|工作量|总量|张数|件数|页数)(?:翻倍|翻一倍|加倍|变为原来的两倍|减半)(?:后|的话)?[，,]?(多用|少用|总共用|一共要|需要|要用)(?:几|多少)分(钟|多少秒)$/.exec(action);
    if(!scale || work===undefined || i!==rows.length-1 ||
       (/距离|路程/.test(scale[1]) && unit(base[2])!=='米'))return;
    if(/^[张件页]数$/.test(scale[1]) && scale[1][0]!==base[2])return;
    const next=work*(action.includes('减半')?.5:2);
    const delta=scale[2]==='多用'?next-work:scale[2]==='少用'?work-next:next;
    const seconds=delta*minutes*60/quantity;
    if(delta<=0 || !Number.isSafeInteger(delta*minutes*60) || !Number.isSafeInteger(seconds) ||
       (seconds%60 && scale[3]==='钟') || !Number.isInteger(next))return;
    const result=scale[3]==='钟'?seconds/60+'分钟':Math.floor(seconds/60)+'分'+seconds%60+'秒';
    return {state:{quantity,unit:unit(base[2]),minutes,log,work,next,requested:scale[2]},
      value:scale[2]+result+'。'};
  }
}


// Compare endpoints on the elapsed-time axis. Reducing either clock to
// a time of day first reverses the sign when a revision crosses midnight.
export function relativeFinish(rows:readonly string[]){
  if(rows.length<3 || rows.length>8)return;
  const [start,...edits]=rows.map(row=>row.replace(/\s|[。？?]$/g,''));
  const query=edits.pop()!;
  if(!/^(?:与|比起|相比|和|比)(?:最初|起初|原来|原定)(?:没改过)?的?(?:安排|计划|结束时间)?[，,]?(?:相比)?(?:早晚|早还是晚|相差|差)(?:差|了)?(?:几|多少)分钟$/.test(query))return;
  const base=/^(?:今晚|明天|今天|昨天)?([01]?\d|2[0-3])[:：]([0-5]\d)开始([\u4e00-\u9fa5]{1,5})[，,]([\u4e00-\u9fa5]{0,4})(\d{1,3})分钟[，,]几点结束$/.exec(start);
  if(!base || !+base[5] || !base[3].includes(base[4]))return;
  const baseline=+base[1]*60+ +base[2]+ +base[5];
  let end=baseline;
  for(const edit of edits){
    const move=/^(?:如果|若)?开始(?:时间|时刻)?(?:改早|改晚|提前|推迟|延后)(\d{1,3})分钟(?:[，,][\u4e00-\u9fa5]{0,4}时长(?:照旧|不变)呢?)?$/.exec(edit);
    if(move){end+=(/改早|提前/.test(edit)?-1:1)*Number(move[1]);continue;}
    const pause=/^(?:中间|中途)(?:暂停|停|休息)(\d{1,3})分钟[^，,\d]{0,6}[，,](?:之后|然后)?补足[\u4e00-\u9fa5]{0,4}时长[，,](?:最后)?几点(?:结束)?$/.exec(edit);
    if(!pause || /不|取消|撤销|减少|只有/.test(edit))return;
    end+=Number(pause[1]);
  }
  const change=end-baseline;
  return {state:{baseline,end,change},value:change===0?'结束时间不变，相差0分钟。':'比原计划'+(change>0?'晚':'早')+Math.abs(change)+'分钟。'};
}


// Keep the sign on each measurement. A correction replaces one leg,
// never a running total; do not combine readings from different axes.
export function displacement(rows:readonly string[]){
  if(!rows.length || rows.length>8 || rows.some(q=>q.length>100 || /[.+\-]|然后返回|除了|撤销|不算|只要|解释|几个|分别列|速度|每秒|每分|画图/.test(q)))return;
  const [source,...tail]=rows.map(q=>q.replace(/\s|[。？?]$/g,''));
  if(!/路程|位移/.test(source))return;
  const parts=source.split(/[，,]/);
  let query=parts.pop()!;
  if(!parts.length || /\d/.test(query))return;
  const legs:number[]=[];
  const dimensions=['东西','北南','右左','前后','上下'];
  let axis='';
  function leg(s:string){
    const token=/^(?:再|接着|然后|先)?(?:向|往|朝)([东西南北左右前后上下])(?:走|移动|行驶|行|走了|跑)?(\d{1,6})米$/.exec(s);
    if(!token || +token[2]===0)return;
    if(!axis)axis=dimensions.find(d=>d.includes(token[1]))??'';
    if(!axis.includes(token[1]))return;
    return (axis[0]===token[1]?1:-1)*Number(token[2]);
  }
  for(const [index,part] of parts.entries()){
    const n=leg(!index?part.replace(/^[^\d向往朝]{0,8}先(?=[向往朝])/,''):part);
    if(n===undefined)return;
    legs.push(n);
  }
  for(const q of tail){
    const clauses=q.split(/[，,]/);
    query=clauses.pop()!;
    const edit=/^第([一二三四五六七八九1-9])段(?:我)?(?:量错了|写错了|改为|改成|应为|应是|更正为)(.*)$/.exec(clauses[0]??'');
    if(edit){
      const i=(Number(edit[1])||'零一二三四五六七八九'.indexOf(edit[1]))-1;
      const corrected=leg(edit[2]||clauses[1]?.replace(/^(应为|应是|应该是|改为)/,'')||'');
      if(i>=legs.length || corrected===undefined || clauses.length!==(edit[2]?1:2))return;
      legs[i]=corrected;
    }else if(clauses.length===1 && /^(再|然后|接着)/.test(clauses[0])){
      const n=leg(clauses[0]);
      if(n===undefined)return;
      legs.push(n);
    }else return;
  }
  if(!/^(?:此时|现在|最终|那么)?位移(?:的)?(?:方向和大小|大小和方向|大小及方向|方向及大小)(?:呢|是多少|是什么|各是多少)?$/.test(query))return;
  const net=legs.reduce((a,b)=>a+b,0);
  return {state:{axis,legs,net},value:net?'位移向'+axis[net>0?0:1]+'，大小为'+Math.abs(net)+'米。':'位移为0米，没有方向。'};
}
