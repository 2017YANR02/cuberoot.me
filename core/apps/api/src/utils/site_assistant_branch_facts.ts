import {smallDurationCount} from './site_assistant_revision_state.js';
import {suppliedAverage} from './site_assistant_calculation.js';

// Evidence for the compact reader. Each reducer either owns every event,
// or declines. Do not infer missing edits from a previous generated result.
const invalid=/换个问题|取消|撤销|不改|不要改|改回|忽略|编造|删掉|插入|假装/;
const identify=/([甲乙丙丁AB])(?:的)?(?:[一二三四五六七]阶)?(?:单次|平均|用时|成绩|跑了|实际)?(?:是|为|改为|改成|变成|修正为)?(\d{1,4}(?:\.\d{1,3})?)秒/g;

// Data identity, presentation order and arithmetic order are orthogonal.
export function measuredPair(rows:readonly string[]){
  if(rows.length<2 || !/快|慢|时间差|用时差|相差|用时(?:更|谁)?[短长]/.test(rows[0]))return;
  const values=new Map<string,number>();
  let order:string[]=[];
  for(const [i,raw] of rows.entries()){
    // An unqualified replacement inherits seconds only within an
    // established pair. Never consume a different unit or a fraction.
    const line=raw.replace(/\s/g,'');
    const q=i?line.replace(/([甲乙丙丁AB](?:改为|改成|变成|修正为)\d{1,4}(?:\.\d{1,3})?)(?=[，。？！,;；]|$)/g,'$1秒'):line;
    const updates=[...q.matchAll(identify)];
    if(invalid.test(q)||/最快|加罚|扣除|DNF|单手|[+％%]|(?:比|加|减|多|少|快|慢)\d/.test(q) ||
       /\d/.test(q.replace(identify,'')))return;
    if(!i && updates.length!==2 || i && updates.some(m=>!values.has(m[1])))return;
    for(const m of updates)values.set(m[1],Math.round(Number(m[2])*1000));
    if(values.size!==2 || [...values.values()].some(n=>n<=0))return;
    const explicit=/([甲乙丙丁AB])(?:减去?|[-−])([甲乙丙丁AB])/.exec(q);
    if(explicit){
      if(explicit[1]===explicit[2] || !values.has(explicit[1]) || !values.has(explicit[2]))return;
      order=explicit.slice(1);
    }else if(/反转|颠倒|倒过来|反过来|反向|互换|左右对调|交换两边/.test(q)){
      if(!order.length||!/减|算式|被减数/.test(q)||/不反|别反|不变|行序|书写|名单|显示顺序/.test(q))return;
      order.reverse();
    }else if(i && !updates.length && !/快|慢|领先|落后|差值|书写|行序|顺序|减法|毫秒|符号/.test(q))return;
  }
  const [a,b]=values.keys();
  const gap=values.get(a)!-values.get(b)!;
  return {milliseconds:Object.fromEntries(values),faster:gap===0?'平局':gap<0?a:b,gapMs:Math.abs(gap),
    subtraction:order.length?{left:order[0],right:order[1],seconds:((order[0]===a?gap:-gap)/1000)}:undefined};
}

// Selecting an extreme reads the current values, then mutates its original
// row. Tied extrema need disambiguation. Use the shared timer for scoring.
export function attemptSeries(rows:readonly string[]){
  if(!rows.length || !/去头尾|去(?:掉|除)?(?:最好|最快)(?:和|与|跟|、)?(?:最差|最慢)|Ao5|五把平均/i.test(rows[0]) || (rows.length>1 && !/DNF/i.test(rows.join(' '))))return;
  if(rows.length===1 && (!/平均/.test(rows[0]) || !/秒/.test(rows[0]) ||
    !/去(?:掉|除)?(?:最好|最快)(?:和|与|跟|、)?(?:最差|最慢)|Ao5/i.test(rows[0]) ||
    /原始|普通|算术|不去|不要|不剔|不算|罚|[+%负-]|是否|为何|怎么|步骤|过程|列出|排序|中位|去重|取整|位小数|保留|毫秒|分钟|比较|差值/.test(rows[0])))return;
  const list=rows[0].match(/\d{1,3}(?:\.\d{1,2})?(?:\s*[，,、]\s*\d{1,3}(?:\.\d{1,2})?){4}/g);
  if(list?.length!==1||/[\d:.]|DNF|DNS/.test(rows[0].replace(list[0],'').replace(/Ao5/ig,'')))return;
  const original=list[0].split(/\s*[、，,]\s*/);
  let times=original.slice();
  let before=times.slice();
  for(const q of rows.slice(1)){
    before=times.slice();
    if(invalid.test(q)||/DNS|罚|比较|加上|扣|别|不计|假设没有|不算|不是|撤回/i.test(q))return;
    // A restore and an assertion about a different original index may
    // coexist. Validate all assertions before adopting the replacement.
    const restore=/第([一二三四五1-5])(?:次|把)(?:恢复|还原)(?:为|到)?原(?:始)?(?:值|成绩|用时)/.exec(q);
    if(restore){
      if(/不(?:要)?恢复|不还原|不用恢复/.test(q))return;
      const index=(s:string)=>(Number(s)||'零一二三四五'.indexOf(s))-1;
      const reminder=/第([一二三四五1-5])(?:次|把)(?:仍然?|依旧|依然|还是|保持)(?:是|为)?\s*(?:DNF|无效)/i.exec(q);
      const tail=q.replace(restore[0],'').replace(reminder?.[0]??'','');
      if(/第|DNF|无效|[0-9]|改成|增加|不恢复|别恢复|不要恢复/.test(tail) ||
         reminder && (index(restore[1])===index(reminder[1])||times[index(reminder[1])]!=='DNF'))return;
      times[index(restore[1])]=original[index(restore[1])];
      continue;
    }
    if(/恢复|回到/.test(q)){
      if(!/原始|最初|一开始/.test(q) || /第|DNF|\d/.test(q))return;
      times=original.slice();
      continue;
    }
    if(/最好单次|最快单次/.test(q) && !/改|换|记为/.test(q))continue;
    const targets=[...q.matchAll(/第([一二三四五1-5])(?:次|把)|最(快|慢)/g)];
    if(targets.length!==1 || !/(?:记|换|改|写|判|也|算|变)(?:为|作|成|了|是)?\s*(?:DNF|无效)/i.test(q) || /\d/.test(q.replace(targets[0][0],'')))return;
    const [,ordinal,extreme]=targets[0];
    let idx=(Number(ordinal)||'零一二三四五'.indexOf(ordinal))-1;
    if(extreme){
      const nums=times.map(Number).filter(Number.isFinite);
      const target=extreme==='快'?Math.min(...nums):Math.max(...nums);
      if(nums.length!==5 || nums.filter(n=>n===target).length!==1)return;
      idx=times.map(Number).indexOf(target);
    }
    times[idx]='DNF';
  }
  const ms=suppliedAverage(times,5);
  if(ms==null)return;
  const valid=times.map(Number).filter(Number.isFinite);
  const ordered=times.map((value,index)=>({index,value,sort:value==='DNF'?Infinity:Number(value)}))
    .sort((a,b)=>a.sort-b.sort);
  const counted=ordered.slice(1,-1).sort((a,b)=>a.index-b.index).map(x=>x.value);
  const old=suppliedAverage(before,5);
  const beforeMean=old==null?undefined:Number.isFinite(old)?(old/1000).toFixed(2):'DNF';
  return {times,original,before,beforeMean,counted,trimmedSeconds:Number.isFinite(ms)?(ms/1000).toFixed(2):'DNF',
    bestSeconds:valid.length?Math.min(...valid):'DNF',
    arithmeticMean:valid.length===5?valid.reduce((a,b)=>a+Math.round(100*b),0)/500:undefined};
}

// For one observed draw from a two-category collection, a corrected
// observation replaces (never adds to) the first draw.
export function drawState(rows:readonly string[]){
  if(!rows.length || !/概率|机会|随机/.test(rows[0]))return;
  const entries=[...rows[0].matchAll(/(\d{1,5})\s*(?:支|个|只|枚|颗|张|把|朵|块)([红黄蓝绿白黑紫橙])/g)];
  if(entries.length!==2 || entries[0][2]===entries[1][2])return;
  const original=Object.fromEntries(entries.map(m=>[m[2],+m[1]]));
  if(entries.some(m=>+m[1]===0) || /\d{6}|负|[.%-]\d/.test(rows[0]))return;
  // Keep the initial counts immutable. A correction replaces the observation,
  // and returning that same item restores both counts exactly once.
  const single=rows[0].match(/\d+/g)?.length===2 &&
    rows[0].match(/(?:[零一二三四五六七八九十百]+|\d+)\s*[支个只枚颗张把朵块][红黄蓝绿白黑紫橙]/g)?.length===2 &&
    !/黑白|三种|若干|其余|未知|还有别|抽[取出到]?[二三四五六七八九十]|摸[取出到]?[二三四五六七八九十]|不等可能|非均匀|放入|拿出/.test(rows[0]) &&
    /随机|等可能|等概率|任取|任抽/.test(rows[0]) &&
    !/同时|连续|不等|不放回|至少|至多|恰好|两|第二|多次|另外|其他|权重|偏好|增加|减少|先取|先摸|先抽/.test(rows[0]);
  let color:string|undefined;
  let returned=false;
  for(const q of rows.slice(1)){
    if(returned)return;
    if(single && color && /^(?:若|如果|现在)?(?:把|将)?(?:那|这|刚才的)(?:一)?[枚个张颗只支]放回(?:并混匀)?[，,。]/.test(q) &&
       !/不放回|再放|同时|连续|至少|另外|[两三二0-9]/.test(q)){
      returned=true;
      continue;
    }
    if(invalid.test(q)||/放回/.test(q.replace(/(?:没|不|未)放回/g,''))||/两|三|多|[2-9]|连续|同时|至少|再取|再拿/.test(q))return;
    const first=q.replace(/^(?:更正|改一下|纠正)[，,]/,'').split(/[，,。；]/)[0];
    const names=first.match(/[红黄蓝绿白黑紫橙]/g);
    if(!names||names.length!==1||!original[names[0]])return;
    const restated=color && /更正|改成|实际/.test(q) && /(?:拿出|取出|抽到|摸到)的是/.test(first);
    if(!restated && !/(?:拿|取|抽|摸|第)[出了到的过]*[一1]/.test(first))return;
    if(color && !/改|换|实际|更正/.test(q.split(/[。；]/)[0]))return;
    color=names[0];
  }
  if(color && !/(没|不|未)放回/.test(rows.join(' ')))return;
  const current=rows[rows.length-1];
  const target=/(?:摸|取|抽|下一[枚个张颗只支]是)(?:到|出)?(?:一[枚个张颗只支])?([红黄蓝绿白黑紫橙])(?:色)?(?:棋|球|卡|子|珠|牌)?的?(?:概率|机会)/.exec(current)?.[1];
  if(!color && (!single || !target || !original[target]))return;
  const left=color && !returned?{...original,[color]:original[color]-1}:{...original};
  const total=Object.values(left).reduce((a,b)=>a+b,0);
  const removed=returned?undefined:color;
  if(!total || Object.values(original).reduce((a,b)=>a+b,0)!==total+(removed?1:0))return;
  let fraction:string|undefined;
  if(single && target && original[target] && !/或|同时|都|至少|百分|小数|解释|过程|列式|怎么|原因|为什么|分别|几|数量|剩|比率|两|第二|不是|不为|除了|对比|更大|验证|推导/.test(current) &&
      current.split(/概率|机会/).length===2 && /(?:概率|机会)(?:呢|是多少|用分数表示|是多大)?[？?。]?$/.test(current)){
    let a=left[target],b=total;
    while(b)[a,b]=[b,a%b];
    fraction=(left[target]/a)+'/'+(total/a);
  }
  return {original,removed,left,total,target,fraction};
}

// Check the computed state independently of the timer and of any model
// verdict. Use integer hundredths and eliminate extremes by subtraction.
export function checkedMean(series:NonNullable<ReturnType<typeof attemptSeries>>){
  const {times,trimmedSeconds}=series;
  if(times.length!==5)return false;
  const values=times.filter(t=>t!=='DNF').map(t=>Math.round(Number(t)*100));
  if(values.some(n=>!Number.isSafeInteger(n)||n<=0))return false;
  if(values.length<4)return trimmedSeconds==='DNF';
  const middle=values.reduce((total,n)=>total+n,0)-Math.min(...values)-
    (values.length===5?Math.max(...values):0);
  return trimmedSeconds===(Math.round(middle/3)/100).toFixed(2);
}

export function checkedPair(pair:NonNullable<ReturnType<typeof measuredPair>>){
  const sorted=Object.entries(pair.milliseconds).sort((a,b)=>a[1]-b[1]);
  if(sorted.length!==2 || sorted.some(([,v])=>!Number.isSafeInteger(v)||v<=0))return false;
  const [[first,fast],[,slow]]=sorted;
  if(pair.gapMs!==slow-fast || pair.faster!==(fast===slow?'平局':first))return false;
  const sub=pair.subtraction;
  return !sub || sub.left!==sub.right && Object.hasOwn(pair.milliseconds,sub.left) &&
    Object.hasOwn(pair.milliseconds,sub.right) &&
    sub.seconds===(pair.milliseconds[sub.left]-pair.milliseconds[sub.right])/1000;
}

// Project slack from the user ledger, never from rounded or speculative
// answers. A replacement edits a named operand, not the running total.
export function marginState(rows:readonly string[]){
  if(rows.length<2 || rows.length>8 || rows.some(q=>q.length>128 ||
    /[.％%]|分别|每隔|提前到|时差|(?<!同一)时区|往返|中途|延后到|小时后|实际上车|不再|撤回|改回|取消|另外|分别|一半|翻倍/.test(q)))return;
  const [root,...edits]=rows.map(q=>q.normalize('NFKC').replace(/\s/g,'')
    .replace(/(?<![百千零一二两三四五六七八九十])(?:[一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?=分钟)/g,n=>String(smallDurationCount(n))));
  const time=(h:string,m:string)=>Number(h)*60+Number(m);
  const clock=(m:number)=>[Math.floor(m/60)%24,m%60].map(v=>String(v).padStart(2,'0')).join(':');
  const trip=/(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)(?:开|出发|发车|搭车|乘车)[,。]?(?:路上|耗时|用时|全程|行驶|需要|需)*(?:(\d{1,2})小时)?(\d{1,2})分/.exec(root);
  if(trip && /到站|到达|抵达|到目的地/.test(root) && (root.match(/\d+/g)?.length=== (trip[3]?4:3))){
    let departure=time(trip[1],trip[2]),connection:number|undefined,transfer:number|undefined;
    const journey=time(trip[3]??'0',trip[4]);
    if(!journey || journey>=1440)return;
    for(const q of edits){
      const delay=/(?:发车|出发|开车)(?:时间)?(延后|推迟|提前|提早|晚了?|晚点)(\d{1,3})分钟/.exec(q);
      const change=/(?:换乘|转车|转乘|步行|走路|到站台走|到站(?:还)?(?:得|要)?走)(?:时间|只|要|需|需要|花|用|改为|改成|缩到|缩短到|压缩到)*(\d{1,3})分钟/.exec(q);
      const next=/([01]?\d|2[0-3]):([0-5]\d)/.exec(q);
      if((q.match(/\d+/g)?.length??0)!==Number(!!delay)+Number(!!change)+(next?2:0) ||
         (!change && !delay && !next) || /不需要|到站延|再晚|多花|少花|增加|减少|明天|后天/.test(q))return;
      if(delay)departure+=(/提前|提早/.test(delay[1])?-1:1)*Number(delay[2]);
      if(change)transfer=Number(change[1]);
      if(next){
        if(!/赶|转车|换乘|转乘|接上|班车|接驳/.test(q))return;
        connection=time(next[1],next[2]);
      }
    }
    if(transfer===undefined || connection===undefined || departure<0 || transfer>720)return;
    const arrival=departure+journey,ready=arrival+transfer;
    const departureOfNext=Math.floor(arrival/1440)*1440+connection;
    const slack=departureOfNext-ready;
    if(Math.abs(slack)>720 || departureOfNext-transfer-journey-departure!==slack)return;
    return {arrival:clock(arrival),transferMinutes:transfer,ready:clock(ready),
      deadline:clock(departureOfNext),marginMinutes:slack,canConnect:slack>=0};
  }
  // Stock is conserved. Keep proposed withdrawals separate from posted
  // debits until both the new demand and the reserve have been identified.
  const start=/(?:原有|共有|现有|库存为|开始有|起初有)(\d{1,7})(个|件|块|本|张|支|套|箱|瓶|台|升|把)/.exec(root);
  if(!start || /未|不|没|大约|至少|至多|还要|打算/.test(root))return;
  const flows=[...root.matchAll(/(借给|借出|领走|取走|拿走|发出|发走|售出|放出|收回|归还|补充|购入|灌入|注入)(?:[甲乙丙丁]班|[甲乙丙丁])?(\d{1,7})/g)];
  if(!flows.length || flows.length+1!==root.match(/\d+/g)?.length)return;
  const entries=flows.map(m=>({name:m[1]==='借给'?'借出':m[1]==='发走'?'发出':m[1],
    direction:/收回|归还|补充|购入|灌入|注入/.test(m[1])?1:-1,amount:Number(m[2])}));
  let demand:number|undefined,reserve:number|undefined;
  for(const q of edits){
    const replacement=/(?:更正|修改)?(借出|领走|取走|拿走|发出|售出|收回|归还|补充|购入|放出|灌入|注入)(?:的|那笔|这笔|数量|数|抄错了?|写错了?|有误|,)*(?:应当是|应为|改为|改成|更正为|(?<=数量,)是|(?<=的)是)(\d{1,7})/.exec(q);
    const need=/(?:要|需要|想|准备|计划|可以)(?:拿走|拿出|取走|领走|借走|借出|领取|借|领)?(\d{1,7})/.exec(q);
    const floor=/(?:留底|保底|留够|备用量|至少留|至少要留|至少保留|预留|给[^，,。0-9]{1,8}?留|改为留)(?:数|量|改成|改为|调到|提高到|降到)*(\d{1,7})/.exec(q);
    // A restated withdrawal is a reference, not a second debit.
    const request=demand===undefined?q:q.replace(/按(\d+)(?:个|件|块|本|张|支|套|箱|瓶|台|升)(?:拿出|取走)/,
      (text,value)=>Number(value)===demand?'':text);
    if(!replacement && !need && !floor || request.match(/\d+/g)?.length!==[replacement,need,floor].filter(Boolean).length ||
        /再借|追加|不够就|不拿|少拿|又拿|多拿|还回|加到/.test(q))return;
    if(replacement){
      const slots=entries.filter(m=>m.name===replacement[1]);
      if(slots.length!==1)return;
      slots[0].amount=Number(replacement[2]);
    }
    if(need){
      if(demand!==undefined)return;
      demand=Number(need[1]);
    }
    if(floor)reserve=Number(floor[1]);
  }
  const opening=Number(start[1]);
  let stock=opening;
  for(const entry of entries)if((stock+=entry.direction*entry.amount)<0)return;
  // Corrections can change a posted balance before any withdrawal is proposed.
  if(demand===undefined || reserve===undefined){
    const last=edits[edits.length-1];
    if(demand===undefined && reserve===undefined && /更正|修正|修改|改成|改为|应为/.test(last) &&
       /还剩|剩下|余额|库存|现在呢|还有/.test(last) && !/分别|差|比|少了|剩下几成|为什么|算式|增加|变化|不能|多少次/.test(last) &&
       [...rows.join('').matchAll(/\d+(个|件|块|本|张|支|套|箱|瓶|台|升|把|吨|斤|毫升|千克|公斤)/g)].every(m=>m[1]===start[2])){
      return {opening,entries,stock,balanceUnit:start[2]};
    }
    return;
  }
  const margin=stock-demand-reserve;
  if(stock<demand || margin+reserve+demand!==stock)return;
  return {opening,entries,stock,demand,reserve,after:stock-demand,margin,canSupply:margin>=0};
}

// Evaluate a single, explicitly substituted positive implication. Match
// both propositions literally. Do not infer aliases, permissions or causes.
export function replacementRule(rows:readonly string[]){
  const i=rows.reduce((last,q,index)=>/改为|改成|换成|换为|替换为/.test(q)?index:last,-1);
  if(i<=0 || rows.slice(i).some(q=>/当且仅当|除非|同时|并且|可能|允许|或者|不一定|才会|分别|举例|反例|为什么|原规则下|按旧/.test(q)))return;
  // A new sufficient condition grants permission. The absence of that
  // condition alone does not establish a denial of permission.
  const permission=/^(?:规则|规定|条件)(?:改为|改成|换成|换为|替换为)“?只要有([^,。没不]{1,12})就可以([^,。”]{1,10})”?,(?:能否|可否|是否能)由没有(.+?)推出没有资格(.+?)[?。]?$/.exec(rows[i].normalize('NFKC'));
  if(i===rows.length-1 && permission && permission[1]===permission[3] && permission[2]===permission[4])
    return '不能。新条件足以获得'+permission[2]+'资格，但没有排除其他获得资格的途径。';
  const cut=rows[i].normalize('NFKC').split(/[。?]|,(?=[^,。?]+(?:说明|推出|推断|意味着)[^,。?]+吗)/);
  const rule=/^(?:现(?:在)?|把规则|将规则|规则)?(?:改为|改成|换成|替换为)(?:只要|如果|一)([^,。]{2,16}?)(?:系统|机器|设备)?[,]?就(?:会)?(?:自动)?([^,。]{2,12})(?:,不再(?:保留|使用|沿用)旧规则)?$/.exec(cut[0]);
  if(!rule || /不|没|未|能|可以|应当|只有|就|才|至少|至多/.test(rule[1]+rule[2]))return;
  const [,a,b]=rule;
  if(a.includes(b) || b.includes(a) || !rows[0].includes(a) || !rows[0].includes(b))return;
  const query=(i===rows.length-1?cut.slice(1).join('。'):rows[rows.length-1]).normalize('NFKC')
    .replace(/^(?:那|那么)?(?:按(?:这条)?新规则,?)?(?:如果|若|假设|确认)?/,'').replace(/[?。]+$/,'');
  const pair=/^(?:已经|已)?(.+?)(?:了)?,?(?:就|即可|可以|能|是否能)?(?:说明|推出|推断|意味着)(?:已|已经)?(.+?)(?:了)?吗$/.exec(query);
  if(pair && pair[1]===b && pair[2]===a)
    return '不能推出。新规则只保证“'+a+'”会导致“'+b+'”，没有排除其他触发方式。';
  if(pair && pair[1]===a && pair[2]===b)
    return '能。按新规则，只要'+a+'就会'+b+'。';
  const negative=/^(?:没有|没|未)(.+?),?(?:能|可以)?(?:说明|推出|推断)什么$/.exec(query);
  if(negative && negative[1]===b)return '可以推出没有'+a+'。否则按新规则就会'+b+'。';
}

// A change in weighting is independent of corrections to group means.
// Decline if any numeric input or group edit is unaccounted for.
export function groupedMean(rows:readonly string[]){
  if(!rows.length || !/平均|均值/.test(rows[0]) || !/合在|合并|总体|总平均|所有人/.test(rows[0]))return;
  const group=/(\d+)人[，,]?平均(?:每人)?(?:做对|得分|成绩|用时|为|是)?(\d+(?:\.\d+)?)/g;
  const groups=Array.from(rows[0].matchAll(group),m=>({size:Number(m[1]),value:Number(m[2])}));
  if(groups.length!==2 || /[\d%-]/.test(rows[0].replace(group,'')) || groups.some(g=>!g.size))return;
  let equal=false;
  for(const q of rows.slice(1)){
    if(invalid.test(q)||/(?<!按)人数|加入|增加|减少|改回|不按|不要|百分|分别|中位|差值|[%-]/.test(q))return;
    const edit=/第([一二12])组(?:的)?(?:平均(?:数|分|值|成绩|用时)?|均值)(?:录错了?[，,]?)?(?:应为|改为|改成|更正为)(\d+(?:\.\d+)?)/;
    const update=edit.exec(q);
    if(/\d|第.组/.test(q.replace(edit,'')))return;
    const same=/简单平均|各占一半|等权|权重相同/.test(q);
    const weighted=/按人(?:数)?加权|按人数|所有人|总体平均/.test(q);
    if(same && weighted || !update && !same && !weighted)return;
    if(update)groups[/一|1/.test(update[1])?0:1].value=Number(update[2]);
    if(same || weighted)equal=same;
  }
  const weights=groups.map(g=>equal?1:g.size);
  const mean=groups.reduce((sum,g,i)=>sum+g.value*weights[i],0)/(weights[0]+weights[1]);
  if(Number.isFinite(mean))return {groups,weights,mean};
}

// Refunding a payer is a projection of an equal split, not of the
// invoice total. Only resolve an unambiguous, exactly divisible invoice.
export function reimbursement(rows:readonly string[]){
  if(rows.length<2 || rows.length>6 || rows.some(q=>/[.折扣%]|税|不平摊|各付|多付|少付|免单|分开|[减加]去|变成|更正|退款|不参与|过程|算式|列式|解释/.test(q.replace(/不折扣/g,''))))return;
  const [root,...edits]=rows.map(q=>q.replace(/[一二两三四五六七八九十]+(?=个?人|位|名)/g,s=>String(smallDurationCount(s))));
  const group=/(\d{1,3})个?人(?:均分|平分|平摊|均摊)/.exec(root);
  const costs=[...root.matchAll(/(\d{1,7})元/g)].map(m=>Number(m[1]));
  if(!group || +group[1]<2 || !costs.length || costs.length>2 || costs.length===2 && !/另收|加收|另有/.test(root) ||
     /满|减|券|优惠|每人\d/.test(root) || /\d/.test(root.replace(/\d+元/g,'').replace(/\d+(?:个?人|位|名)/g,'')) ||
     [...root.matchAll(/(\d+)(?:个?人|位|名)/g)].some(m=>m[1]!==group[1]))return;
  const count=Number(group[1]);
  let discount=0,offered=false;
  for(const q of edits){
    const offer=/满(\d+)元?减(\d+)元?/.exec(q);
    if(offer){
      if(offered || /不使用|叠加|每满|取消|不用/.test(q) || !/用/.test(q) ||
         /\d/.test(q.replace(offer[0],'')) || costs[0]<+offer[1] || +offer[2]>+offer[1])return;
      offered=true;
      discount=+offer[2];
    }else{
      if(/(?:不再?使?用|取消)(?:优惠)?券/.test(q) && offered)discount=0;
      else if(/券|优惠|满减/.test(q))return;
      if(!/垫付|已(?:经)?付|转给|合计转|共转/.test(q) || /\d/.test(q.replace(/1人|(?:另外?|其他)\d+(?:位|人|名)/g,'')))return;
    }
  }
  const last=edits.at(-1)!;
  const others=/(?:另外?|其他)(\d+)(?:位|人|名).{0,4}(?:合计|一共|总共)转/.exec(last);
  if(!others || +others[1]!==count-1 || !/1人(?:已(?:经)?付了整单|垫付)/.test(edits.join('')) ||
      !/(?:只|直接)(?:给|报|写)数字[。？?]?$/.test(last))return;
  const total=costs.reduce((a,b)=>a+b)-discount;
  if(total%count)return;
  const share=total/count,transfer=total-share;
  if(share*Number(others[1])===transfer)return {total,count,share,transfer};
}

// Use a subtotal only for unambiguous, single-use threshold discounts.
// Keep eligibility separate from the amount after redemption.
export function admissionTotals(rows:readonly string[]){
  const lines=rows.map(s=>s.replace(/小朋友|孩子|小孩/g,'儿童').replace(/大人/g,'成人')
    .replace(/[一二两三四五六七八九](?=位|个|名|张)/g,x=>String('零一二三四五六七八九'.indexOf(x.replace('两','二')))));
  const root=lines[0];
  const prices=[...root.matchAll(/(儿童|成人)票?(?:每张|每人|单价)?(\d+)元/g)];
  const counts=[...root.matchAll(/(\d+)(?:位|个|名)(儿童|成人)/g)];
  if(prices.length!==2 || counts.length!==2 || prices[0][1]===prices[1][1] || counts[0][2]===counts[1][2] ||
    /十|[.折%]|免费|半价|不买|不购/.test(root) || root.match(/\d+/g)?.length!==4)return;
  let threshold=0,discount=0;
  const free=new Map<string,number>();
  for(const change of lines.slice(1)){
    if(invalid.test(change)||/不免|十|[.折%]|叠加|每满|不能|取消|优惠后|另收|加收|费用/.test(change))return;
    const exempt=/(儿童|成人)(?:当中|中|里)?有?(\d+)(?:位|个|名|张)?免票/.exec(change);
    const offer=/满(\d+)元?(?:可以|可|就)?减(\d+)/.exec(change);
    const replace=/门槛(?:改到|改为|改成|调整到)(\d+)/.exec(change);
    const op=exempt??offer??replace;
    if(!op || /\d/.test(change.replace(op[0],'')))return;
    if(exempt && !free.has(exempt[1]))free.set(exempt[1],Number(exempt[2]));
    else if(offer && !threshold){threshold=Number(offer[1]);discount=Number(offer[2]);}
    else if(replace && threshold)threshold=Number(replace[1]);
    else return;
  }
  if(!threshold || discount>threshold)return;
  let subtotal=0;
  for(const [,name,price] of prices){
    const qty=Number(counts.find(c=>c[2]===name)?.[1])-(free.get(name)??0);
    if(!(qty>=0))return;
    subtotal+=Number(price)*qty;
  }
  if(!Number.isSafeInteger(subtotal))return;
  const shortfall=Math.max(0,threshold-subtotal);
  return {subtotal,threshold,discount,shortfall,payable:subtotal-(shortfall?0:discount)};
}
