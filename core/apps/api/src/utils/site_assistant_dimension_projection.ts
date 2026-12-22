// Keep dimension, quantity and operation separate. A question without
// enough information to choose one interpretation stays with the planner.
import {smallDurationCount} from './site_assistant_revision_state.js';
const clockUnit:Record<string,number>={'小时':3600,'分钟':60,'分':60,'秒':1};
const per=/每(小时|分钟|秒)(?:钟)?[一-龥]{0,4}?(\d{1,5})(拍|下|次|个|张|页|米|件|台|圈|公里|升|毫升|千米)/;
const span=/(\d{1,4})(小时|分钟|分|秒)/g;
const fmt=(n:number)=>String(n).padStart(2,'0');

function rateProduct(turns:string[]){
  const initial=per.exec(turns[0]);
  if(!initial || !/(?:多少|几|总共|一共|共计)/.test(turns[0]))return;
  let seconds=0,rate=0;
  const unit=initial[3];
  for(const [i,q] of turns.entries()){
    const r=per.exec(q);
    if(i && (!/改|换|调整/.test(q) || !/仍|保持|照旧|不变|照原|沿用|原来|同样/.test(q)))return;
    const rest=q.replace(per,'');
    const target=/(?:多少|几)(公里|千米|米|厘米|毫米|英里|毫升|升|拍|下|次|个|张|页|件|台|圈)/.exec(rest);
    if((target && target[1]!==unit) || /折合|换算|相当于|转换|能否|够吗|共多少时间|共多少时长/.test(rest))return;
    const parts=[...rest.matchAll(span)];
    if(/\d|还剩|几分|多久|多长|几秒|几小时|算式|相差|加上|一半|少了|多了|剩下|停|间歇|最早|平均|休息|前后|增加|减少|对比|后又|不算|翻倍|每/.test(rest.replace(span,'')))return;
    if(r){
      if(!Number(r[2]) || r[3]!==unit)return;
      rate=Number(r[2])/clockUnit[r[1]];
    }
    if(parts.length){
      let last=Infinity;
      seconds=0;
      for(const p of parts){
        const scale=clockUnit[p[2]];
        if(scale>=last || (last!==Infinity && Number(p[1])>=60))return;
        last=scale;
        seconds+=Number(p[1])*scale;
      }
    }
    if(!seconds || (!r && !parts.length))return;
  }
  const product=seconds*rate;
  if(!Number.isSafeInteger(product) || product<=0)return;
  return {value:product+unit,state:{seconds,perSecond:rate,unit,product}};
}

function elapsedClock(turns:string[]){
  const instant=/(\d{1,2})(?::([0-5]\d)|点整)/;
  if(!/到达|抵达|结束|几点完/.test(turns[0]) || !/出发|开始|发车|动身|开工/.test(turns[0]))return;
  // Store durations as ordered legs. An assignment replaces the only
  // duration in scope; subsequent legs add to that corrected value.
  let start=0,elapsed=0,deadline:number|undefined,legs=0;
  for(const [i,q]of turns.entries()){
    // Moving the origin does not edit accumulated elapsed time.
    const shift=/^(?:开工|出发|开始|发车|动身)(?:时刻|时间)?(提前|延后|推迟)(\d{1,3})分钟(?:[，,](?:用时|时长|持续时间)(?:沿用|延续|保持|不变|照旧)(?:刚才|原来|之前)?(?:版本)?)?[。？?]?$/.exec(q);
    if(i && shift){
      start+=Number(shift[2])*(shift[1]==='提前'?-1:1);
      if(start<0 || start>=1440)return;
      continue;
    }
    const extra=/^(?:再|额外|另外)?(?:多做|多走|增加|再加|多开|多用|加上|延长)(半小时|\d{1,3}分钟)(?:后|后呢|呢)?[。？?]?$/.exec(q);
    if(i && extra){
      legs++;
      elapsed+=extra[1]==='半小时'?30:parseInt(extra[1],10);
      continue;
    }
    if(i && legs===1){
      const assign=/^(?:(?:起点|开始|开始时间|出发时间|起始时间)(?:不变|不动|照旧),)?(?:用时|时长|耗时|持续时间)(?:改为|换成|改成|缩到|延至|调整为)(\d{1,3})分钟,?(?:几点结束|何时结束|什么时候结束|几点到达|几点到|结束时间呢)[?。]?$/.exec(q);
      if(assign){elapsed=Number(assign[1]);if(!elapsed)return;continue;}
    }
    if(i){
      const append=/^(?:然后|之后|接着|随后|再)?(?:休息|停留|休整|等待|暂停)(\d{1,3})分钟,(?:下(?:一)?(?:场|节|段|轮)|之后|接下来)(?:几点|何时|什么时候)(?:开始|开场|出发|继续)[?。]?$/.exec(q);
      if(append){elapsed+=Number(append[1]);legs++;continue;}
    }
    const at=instant.exec(q);
    const duration=/(\d{1,3})分钟/.exec(q);
    if(/\d|周|天|午|晚间|午夜|提前|延误|推迟|相差|不算|减|去掉|取消|不计|省|少|忽略|等了|每|第|间隔|原定|时区|小时|半|一刻/.test(q.replace(instant,'').replace(/\d{1,3}分钟/,'')))return;
    if(!i && (!at || !duration || at.index>duration.index))return;
    if(i && !!at===!!duration)return;
    if(at){
      const minutes=Number(at[1])*60+Number(at[2]??0);
      if(minutes>=1440)return;
      if(i && /最晚|倒推/.test(q) && /出发|动身|开始/.test(q) && i===turns.length-1)deadline=minutes;
      else if(!i || /出发|开始|发车|动身/.test(q) && /改成|改为|换成|换到|改到/.test(q))start=minutes;
      else return;
    }
    if(duration){
      if(i && (!/加上|另算|再加|另加|额外|还要/.test(q) || /改|换|代替/.test(q)))return;
      elapsed+=Number(duration[1]);legs++;
    }
  }
  const t=deadline===undefined?start+elapsed:deadline-elapsed;
  if(t<0 || elapsed>=1440 || !elapsed)return;
  return {value:(t>=1440?'次日':'')+fmt(Math.floor(t/60)%24)+':'+fmt(t%60),state:{start,elapsed,deadline}};
}

// Count equal groups only when both the grouping key and the target
// dimension are explicit. No implicit rounding, capacities or leftovers.
function equalGroups(line:string){
  const pair=/^(?:(?![一二三四五六七八九十两每])[一-龥]{1,8}?(?:有|共|一共)?)?(\d{1,5})(排|行|列|箱|包|组|套|袋|盒|页|班|车),每\2(?:有|装|放|坐|含)?(\d{1,5})([个张份本件位支台名颗只]?[一-龥]{1,5}),((?:全[场班车部]|一共|总共|合计|总计|共|共有|能|可以|坐|容纳|有)*)(?:多少|几)([一-龥]{1,6})[?。]?$/.exec(line);
  if(!pair || /[二三四五六七八九十两半每各负约]|多于|多出|预留|加上/.test(line.split(/\d/,1)[0]) || /不|缺|少于|多于|每隔|各有|还剩|除去|大概|大约|余下|另有|大于|小于|不到|第|约|额外|最大|单独|其中|前[一二三四五六七八九十]|减|加|仅|只剩|另外/.test(line))return;
  const [,n,group,k,object,,asked]=pair;
  const noun=(s:string)=>s.replace(/^[个张份本件位支台名颗只](?=.)/,'');
  const seats=/^(?:个座位|座位|个席位|席位)$/.test(object) && /^(?:人|个人)$/.test(asked) && /坐|容纳/.test(pair[5]);
  if(!seats && (noun(object)!==noun(asked) || /[零一二三四五六七八九十百千万半余多来]/.test(object)))return;
  const total=Number(n)*Number(k);
  return {state:{groups:Number(n),group,perGroup:Number(k),object,asked,total},value:total+asked};
}
// Replay inventory transactions by identity. A correction replaces the
// most recent matching debit, never debits twice. A division is a read.
function groupedBalance(turns:string[]){
  const first=equalGroups(turns[0]);
  if(!first || turns.length===1)return first;
  const {object,asked,total}=first.state;
  if(object!==asked || !/^[张支本个件份颗只]/.test(object))return;
  const journal:number[]=[];
  let balance=total,divisor=1;
  for(const [i,line] of turns.slice(1).entries()){
    const share=/^(?:按(?:最新|现在|当前|上述)?(?:的)?(?:余量|余额|剩余数量|剩下的)?,)?(?:平均分给|平分给|均分给)(\d{1,4})(班|人|组|队|份),每\2(?:可|能)?(?:分|得|分到)?多少([一-龥]{1,6})[?。]?$/.exec(line);
    if(share){
      if(i!==turns.length-2 || !journal.length || share[3]!==object || !(+share[1]) || balance%+share[1])return;
      divisor=+share[1];
      continue;
    }
    const debit=/^(?:送给|发给|分给|卖给)(?:学生|同学|老师|顾客|客人|小朋友|大家)(\d{1,6})([一-龥]{1,6}),(?:现在|目前)?还?剩(?:下)?(?:多少|几)([一-龥]{1,6})[?。]?$/.exec(line);
    const replace=/^(?:刚刚|刚才|上次|上一笔)?(?:送出|发出|分出|卖出)的?(?:数量)?(?:修正|改|更正)(?:成|为)(\d{1,6})([一-龥]{1,6}),(?:不重复扣,)?还?剩(?:下)?(?:多少|几)([一-龥]{1,6})[?。]?$/.exec(line);
    const entry=debit??replace;
    if(!entry || entry[2]!==object || !object.startsWith(entry[3]))return;
    if(replace){
      if(journal.length!==1)return;
      balance+=journal.pop()!;
    }
    balance-=Number(entry[1]);
    if(balance<0)return;
    journal.push(Number(entry[1]));
  }
  return {state:{...first.state,journal,balance,divisor},value:(balance/divisor)+object};
}
export function unitProjection(requests:string[]){
  if(!requests.length || requests.length>8 || requests.some(s=>s.length>100 ||
    /[.％%+-]|[零一二三四五六七八九十两百千]分|总价|单价|打折|工资|费用|成本|分成|截断|取整|价格|是否|超过|达标|阈值|至少|最多|还差|过程|为什么|解释|分别|不要|仅|只要|只给|假设|原文|翻译|改写|列式|证明|联网|网页|网址|比赛|成绩|排名|公式|步骤|一共几种/.test(s)))return;
  const turns=requests.map(s=>s.normalize('NFKC').replace(/\s/g,''));
  return planeMeasurement(turns)??groupedBalance(turns)??rateProduct(turns)??elapsedClock(turns);
}

const relations:Record<string,(value:number,bound:number)=>boolean>={
  '不超过':(x,y)=>x<=y,'不高于':(x,y)=>x<=y,'不低于':(x,y)=>x>=y,'不少于':(x,y)=>x>=y,
  '少于':(x,y)=>x<y,'低于':(x,y)=>x<y,'小于':(x,y)=>x<y,'高于':(x,y)=>x>y,'超过':(x,y)=>x>y,'至少':(x,y)=>x>=y,
  '大于':(x,y)=>x>y,'至多':(x,y)=>x<=y,
};
const predicate=new RegExp('('+Object.keys(relations).join('|')+')(\\d{1,6}(?:\\.\\d{1,6})?)(厘米|毫米|分钟|小时|公斤|千克|米|岁|分|元|秒|个|件)?');
const probe=/(\d{1,6}(?:\.\d{1,6})?)(厘米|毫米|分钟|小时|公斤|千克|米|岁|分|元|秒|个|件)?/;
export function thresholdDecision(turns:string[]){
  if(!turns.length || turns.length>6 ||
    !/条件|门槛|条款|规定|要求|限|标准|及格|达标|合格/.test(turns[0]) ||
    !/能|可以|吗|呢|符合|怎样|合格|达标|再判|沿用|等号|门槛改/.test(turns.at(-1)!))return;
  let relation='',unit='',bound:number|undefined,value:number|undefined;
  for(const [i,s] of turns.entries()){
    let q=s.normalize('NFKC').replace(/\s/g,'');
    // Keep separate registers for the bound and the observed value.
    // A bound-only revision inherits the comparator, never the other way round.
    if(/(?<!\d)\.|\.(?!\d)|\d+\.\d+\.|不含|不带|排除|去掉|取消|加上|包含|改符号|换方向|改成严格|不是|[<>≤≥]/.test(q))return;
    if(i && relation && !predicate.test(q)){
      const change=/(?:门槛|上限|下限|界线|阈值|限值|标准|线)(?:改到|调到|改成|调整为|改为|换成)(?=\d)/.exec(q);
      if(change){
        if(/上限/.test(change[0]) && relations[relation](2,1) || /下限/.test(change[0]) && relations[relation](1,2))return;
        q=q.replace(change[0],'改为'+relation);
      }
    }
    if(q.length>86 || /不(?:小于|大于|高过)|不?等于|并非|无须|不必|无需|多少|说明|原理|原因|给出过程|分析|人数|分别|改回|换回|恢复|或许|几分|问题|英文|英语|[％%+\-]|或|而且|同时|并且|否则|但|之外|除外|违反|不符合|不是|不到|不算|不允许|不能|不可以|禁止|不得|未满|未达|不合格|不达标|译|重写|解释|只|查|最新|联网|法规|法律|官方|比赛|排名|成绩|药|健康|危险|赔|银行|投资|医疗|诊断|贷款|保险|系统|网页|链接|价格|多少|差几|几次|举例/.test(q))return;
    const rule=predicate.exec(q);
    if(i && rule && !/修改|改为|换为|变成|改成|换成|调整/.test(q))return;
    const rest=q.replace(predicate,'');
    const observation=probe.exec(rest);
    if(predicate.test(rest) || /\d|不超过|至少|以下|以上|不低于|超过|低于|高于|千米|公里|斤|个月/.test(rest.replace(probe,'')))return;
    if(i && !rule && !/条款|条件|修订|按原|改成|改为|换成|那|如果|若|呢|能过|合格|达标/.test(q))return;
    if(!rule && !observation || observation && !observation[2] && !/正好|恰好|刚好|刚满/.test(rest))return;
    for(const u of [rule?.[3],observation?.[2]]){
      if(!u)continue;
      if(unit && unit!==u)return;
      unit=u;
    }
    if(rule){relation=rule[1];bound=Number(rule[2]);}
    if(observation)value=Number(observation[1]);
    if(bound===undefined || value===undefined || !unit)return;
  }
  if(value===undefined || bound===undefined)return;
  const valid=relations[relation](value,bound);
  return {value:'按给出的条件，'+value+unit+(valid?'符合':'不符合')+'“'+relation+bound+unit+'”的要求。',state:{relation,unit,value,bound,valid}};
}

// Ranking method is a view over one multiset. Switching views cannot
// change the population or discard repeated values.
export function ordinalProjection(turns:string[]){
  if(!turns.length || turns.length>8 || turns.some(t=>t.length>110 ||
    /[.％%+\-]|平均|淘汰|去除|换掉|少了|移除|退出|删除|改分|规则是什么|为什么|解释|各组|排名差|分差|奖金|积分榜|WCA|世界|官网|链接|仅|只给|第\d/.test(t)))return;
  const seed=turns[0];
  const series=/(\d+(?:[、，,]\d+){2,})(秒|分)/.exec(seed);
  if(!series || /\d/.test(seed.replace(series[0],'')) || !/排名|名次/.test(seed))return;
  const ascending=series[2]==='秒';
  if(turns.some(t=>ascending?/从高到低|从大到小|越大越好|用时越长|降序/.test(t):/从低到高|从小到大|越小越好|越低越好|升序/.test(t)))return;
  const list=series[1].split(/[、，,]/).map(Number);
  if(list.length>30 || list.some(x=>x<=0 || x>99999))return;
  let dense:boolean|undefined;
  for(const [i,q] of turns.entries()){
    if(/稠密|密集/.test(q)){
      if(/标准|竞赛排名/.test(q))return;
      dense=true;
    }else if(/标准竞赛|标准排名/.test(q))dense=false;
    if(dense===undefined)return;
    if(!i)continue;
    const add=/(?:增加|加入|新增|再来|再加|多来)(?:一[位名人个])?(\d{1,5})(秒|分)/.exec(q);
    if(/\d|同分|减|更正|修正|而非|别用|原本|不要|之前|假如|两[位名]|个人|[甲乙丙丁]/.test(q.replace(add?.[0]??'','')))return;
    if(add){
      if(add[2]!==series[2] || Number(add[1])<=0)return;
      list.push(Number(add[1]));
    }else if(!/排名|名次|稠密|密集|标准竞赛|最慢|末位|最后一名/.test(q))return;
  }
  const order=list.slice().sort((a,b)=>ascending?a-b:b-a);
  const ranked=dense?[...new Set(order)]:order;
  const result=list.map(n=>ranked.indexOf(n)+1);
  const q=turns.at(-1)!;
  if(/最快|最慢/.test(q) && !ascending || /最低|最高/.test(q) && ascending || /人数|几人|多少人|差多少|是否|一样|时长|速度差/.test(q))return;
  const value=/最慢|最低|末位|最后一名/.test(q)?'第'+Math.max(...result)+'名':
    /最快|最高/.test(q)?'第1名':'按输入顺序，名次为 '+result.join('、')+'。';
  return {value,state:{list,ascending,dense,result}};
}

// Inclusive intervals operate in weekday space unless an actual calendar
// date was supplied. Duration and start each have an independent baseline.
export function weekdayInterval(turns:string[]){
  const weekdays='一二三四五六日';
  if(!turns.length || turns.length>8 || !/第[1一]天|当天算|算上当天|当天计/.test(turns[0]) ||
      !/结束|最后|末日|截止|周几|星期几/.test(turns[0]))return;
  const following=/^(?:结束|最后一?天)(?:的)?(?:次日|第二天)(?:(?:休整|休息)|(?:安排|举行)([一-龥]{2,6})[，,]\1)?[，,]?(?:那天)?是?(?:周几|星期几)[？?。]?$/.test(turns.at(-1)!);
  const source=following?turns.slice(0,-1):turns;
  if(!source.length)return;
  let first=0,length=0,initialDay=0,initialLength=0;
  for(const [i,raw] of source.entries()){
    const q=raw.replace(/(?<!最后|[第十百零一二两三四五六七八九])([一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])天/g,(_,v:string)=>smallDurationCount(v)+'天');
    if(q.length>100 || /工作日|休息日|周末|假日|假期|之前|不算|不计|算不算|算[作成]?第[二2]|[年月号]|[0-9]日|几号|日期|明天|今天|同时|解释|周第|每周|下周|暂停|中断|不含|隔天|推导|时区|小时|分钟|分别/.test(q))return;
    const start=/(?:周|星期)([一二三四五六日天])/.exec(q);
    const days=/(?<![第.\d])(\d{1,3})天/.exec(q);
    const shift=/(往后推|往前推|往后挪|往前挪|推迟|延后|提前)([1-9一二两三四五六七八九])天/.exec(q);
    if(/\d|星期[一二三四五六日天]|周[一二三四五六日天]/.test(q.replace(/第1天/,'').replace(start?.[0]??'','').replace(days?.[0]??'','')))return;
    if(!i){
      if(!start || !days || !Number(days[1]) || shift)return;
      first=initialDay=weekdays.indexOf(start[1].replace('天','日'));
      length=initialLength=Number(days[1]);
      continue;
    }
    if(/恢复|还原/.test(q)){
      // A keep clause constrains the edit but is not itself a reset.
      const clauses=q.split(/[，,。；;]/).filter(Boolean);
      if(clauses.some(t=>!/恢复|还原|继续|照旧|保持|保留|沿用|仍|不变/.test(t)))return;
      const fields=clauses.filter(t=>/恢复|还原/.test(t)).join('');
      const anchor=/起点|首日|开始日|开幕日|起始日/.test(fields);
      const duration=/天数|为期|时长/.test(fields);
      if(anchor===duration || start || days || shift)return;
      if(anchor)first=initialDay;
      else length=initialLength;
    }else if(shift && !start && /整段|整体|开幕|开始|起点|起始日/.test(q)){
      const n=Number(shift[2])||'零一二三四五六七八九'.indexOf(shift[2].replace('两','二'));
      first=(first+(/前/.test(shift[1])?-n:n)+14)%7;
    }else if(start && !days && /改从|改为|换成|开始|起点|开幕|改到/.test(q)){
      first=weekdays.indexOf(start[1].replace('天','日'));
    }else if(days && Number(days[1]) && !start && !shift && /缩到|改成|变成|改为|调整为|延长到|缩短到/.test(q)){
      length=Number(days[1]);
    }else return;
  }
  const end=(first+length-1+Number(following))%7;
  return {value:'周'+weekdays[end],state:{start:'周'+weekdays[first],days:length,inclusive:true,...(following?{offset:1}:{})}};
}

// Check only direct, exact unit equivalences. Do not treat derived quantities,
// quoted examples or the first part of a compound duration as an equality.
const scales:Record<string,[string,number]>={
  瓦时:['energy',1],千瓦时:['energy',1000],度电:['energy',1000],瓦:['power',1],千瓦:['power',1000],
  秒:['time',1],分钟:['time',60],小时:['time',3600],
  毫米:['length',1],厘米:['length',10],米:['length',1000],千米:['length',1000000],公里:['length',1000000],
  克:['mass',1],千克:['mass',1000],公斤:['mass',1000],
  毫升:['volume',1],升:['volume',1000],
};
const equality=/(?:^|[，,。；;：:\n]|用时|时长|距离|合计|需要|共计)(\d{1,8}(?:\.\d{1,6})?)([一-龥]{1,3}?)(?:[，,]?换算(?:为|成)(?:[一-龥]{1,2}(?:即|为|是))?|[，,]?(?:也就是|即|等于)|=)(\d{1,8}(?:\.\d{1,6})?)([一-龥]{1,3})(?=$|[。；;，,！!\n])/g;
// A supplied scale is a relationship between two different objects.
// Only exempt the declared operands and only in a scale statement.
function scaleEquality(a:string,left:string,b:string,right:string,inputs:readonly string[]){
  if(scales[left]?.[0]!=='length' || scales[right]?.[0]!=='length')return false;
  return inputs.some(line=>{
    const source=line.normalize('NFKC').replace(/\s/g,'');
    if(!/图上|图中|图纸|比例尺|模型|地图|示意图/.test(source))return false;
    return [...source.matchAll(/(\d+(?:\.\d+)?)(毫米|厘米|米|公里|千米)(?:代表|对应|相当于)(?:实际|实地|现实中)?(\d+(?:\.\d+)?)(毫米|厘米|米|公里|千米)/g)]
      .some(([,n,x,m,y])=>n===a && x===left && m===b && y===right);
  });
}

// Never publish a scale as a physical equality. Re-express only a
// literal user-supplied correspondence, not a calculated conversion.
export function renderScale(text:string,inputs:readonly string[]){
  if(!inputs.some(s=>/图上|地图|比例尺|模型|图纸|示意图/.test(s)) ||
     /[“”"\x60]|换算|对吗|是否|错误|引文|翻译|抄写|引用/.test(inputs.at(-1)??'') ||
     /[“”"\x60]|错误|不等|反例/.test(text))return text;
  return text.replace(/(^|[，,。；;：:\n])(\d+(?:\.\d+)?)\s*(毫米|厘米|米|公里|千米)\s*=\s*(\d+(?:\.\d+)?)\s*(毫米|厘米|米|公里|千米)(?=$|[。；;，,\n])/g,
    (match,prefix,a,x,b,y)=>scaleEquality(a,x,b,y,inputs)?prefix+a+x+'对应'+b+y:match);
}
export function conversionError(answer:string,inputs:readonly string[]=[]){
  if(/约|近似|舍入|保留|取整|大概|错误|误写|不对|不成立|不是|“|”|["`]/.test(answer))return false;
  const text=answer.normalize('NFKC').replace(/[ \t*]/g,'');
  if(/(?:耗电量|用电量|耗电|电能|电量|耗能)(?:为|是|共|从|约为)?\d+(?:\.\d+)?(?:千瓦|瓦)(?=[，。；,]|降至|升至|$)/.test(text) && /(?:\d度|瓦时)/.test(text))return true;
  for(const match of text.matchAll(equality)){
    const [,a,left,b,right]=match;
    if(inputs.length && /(?:比例尺|图上|图中|图纸|地图|模型|示意图)[^，,。；;\n]{0,12}$/.test(text.slice(Math.max(0,match.index-22),match.index)) &&
       scaleEquality(a,left,b,right,inputs))continue;
    const from=scales[left],to=scales[right];
    if(!from || !to || left===right)continue;
    if(from[0]!==to[0]){
      if([from[0],to[0]].sort().join(',')==='energy,power')return true;
      continue;
    }
    const x=Number(a)*from[1],y=Number(b)*to[1];
    if(Math.abs(x-y)>Number.EPSILON*Math.max(x,y)*4)return true;
  }
  return false;
}

// A position is a pair of counts, not an immutable ordinal. Insertions and
// removals affect just one side. Unknown edits invalidate the projection.
export function positionProjection(turns:string[]){
  if(!turns.length || turns.length>8 || !/排|队|从前数|从后数/.test(turns[0]) ||
     turns.some(q=>q.length>85 || /名次|积分|同分|比赛|换|交换|改变顺序|退到|从头来|假如|超过|排成|圆|分别|只|解释|按比例|第几排|[.+%\-]/.test(q)))return;
  const source=turns[0];
  const size=/(?:有|共|总计|一列)(\d{1,5})(?:个)?[人位名]/.exec(source);
  const rank=/(从前数|从后数|正数|倒数|从头数|从尾数)第(\d{1,5})/.exec(source);
  if(!size || !rank || /\d|加入|离队|走了|增加|减少|又|后来/.test(source.replace(size[0],'').replace(rank[0],'')))return;
  const subject=/(?:^|[，,])([一-龥]{2,4}?)(?:排在(?:全队)?)?(?:从前数|从后数|正数|倒数|从头数|从尾数)第/.exec(source)?.[1];
  const total=Number(size[1]),n=Number(rank[2]);
  if(n<1 || n>total)return;
  let front=/后|尾|倒/.test(rank[1])?total-n:n-1,back=total-front-1;
  const actions=[];
  for(const q of turns.slice(1)){
    const named=/(?:排在|此刻|现在|这时候)([一-龥]{2,4}?)(?:之前|之后|前面|后面)/.exec(q)?.[1];
    if(named && named!==subject && named!=='排在'+subject && !/^(?:排在)?(?:他|她|自己|我)$/.test(named))return;
    const side=/(前面|队首|前方|队头|末尾|后面|后方|队尾)/.exec(q);
    const change=/(添|增加|加进|加入|进来|来了|站到|离开|走了|离队|减少|退出)/.exec(q);
    const count=/(?<![\d十百零一二两三四五六七八九])(\d{1,4}|[一二两三四五六七八九十])(?:个)?[人位名]/.exec(q);
    if(change || count){
      if(!change || !count || !side || /不确定|可能|没|不|再加上|各|都|除|\d|[一二两三四五六七八九十][个位人名]|队尾|前面|后面|队首/.test(q.replace(count[0],'').replace(side[0],'')))return;
      const amount=Number(count[1])||'零一二三四五六七八九十'.indexOf(count[1].replace('两','二'));
      if(amount<1)return;
      const delta=/离开|走了|离队|减少|退出/.test(change[1])?-amount:amount;
      const before=/前|首|头/.test(side[1]);
      if(before)front+=delta;else back+=delta;
      if(Math.min(front,back)<0)return;
      actions.push({before,delta});
    }else if(!/^(?:此刻|现在|这时候|这时|那么|那)?(?:排在)?(?:[一-龥]{1,4})?(?:之前|之后|前面|后面|前方|后方|正数|倒数|从前数|从后数)(?:的|有|共|总共|是|第|排|还)*(?:几人|几个人|几位|多少人|几|呢)[？?。]?$/.test(q))return;
  }
  const end=turns.at(-1)!.split(/[，,。；;]/).filter(Boolean).at(-1)!;
  const fromBack=/倒数|倒着数|从后数|从尾数/.test(end);
  const fromFront=/正数|从前数|从头数/.test(end);
  const countFront=/前面|之前|前方/.test(end),countBack=/后面|之后|后方/.test(end);
  if([fromBack,fromFront,countFront,countBack].filter(Boolean).length!==1)return;
  if(!countFront && !countBack && !/几|位|呢|变|数|算/.test(end))return;
  const count=countFront||countBack;
  if(count && !/几人|几个人|多少人/.test(end))return;
  const side=fromBack||countBack?back:front;
  let value=count?side+'人':'第'+(side+1)+'位';
  if(/变|算|怎么/.test(end)){
    const last=actions.at(-1);
    if(!last || count)return;
    const changed=last.before===fromFront;
    value=(changed?'位置改变，':'位置不变，')+(fromFront?'从前':'从后')+'数'+value+'，前方'+front+'人，后方'+back+'人。';
  }
  return {value,state:{front,back,actions,total:front+back+1,
    view:count?'仅计对应一侧人数':fromBack?'倒数位次为后方人数加一':'正数位次为前方人数加一',
    frontRank:front+1,backRank:back+1}};
}

// For metered use, the rate, exposure per day, number of days and optional
// tariff have distinct lifetimes. A change of tariff must not erase the
// baseline. Keep all products integral until formatting the requested unit.
export function usageProjection(turns:string[]){
  if(!turns.length || turns.length>6 || !/每天|每日/.test(turns[0]))return;
  const number='(?:[1-9]\\d{0,3}|[一二两三四五六七八九十])';
  const read=(s:string)=>Number(s)||'零一二三四五六七八九十'.indexOf(s.replace('两','二'));
  const power=new RegExp('('+number+')(千瓦|瓦)(?!时)');
  const duration=new RegExp('('+number+')小时');
  const period=new RegExp('('+number+')(?:个)?(天|周)');
  const price=/每(?:千瓦时|度电?)(?:(\d+(?:\.\d{1,2})?|[一二两三四五六七八九十])元)?(?:([一二两三四五六七八九1-9])[角毛])?/;
  let baseline=0,current=0,hours=0,days=0,cents:number|undefined;
  for(const [i,raw] of turns.entries()){
    const q=raw.replace(/\s+/g,'');
    if(q.length>80 || /[+\-/%]|不含|收费标准|查询|另|一共几盏|几台|工作日|休息日|分时|阶梯|效率|误差|至少|超过|算式|过程|分别|只给|只写|解释|为什么|恢复|改回|原来|费用差|电压|额外|同时|各|几天|多久|两种|多少钱一|每周|小时数|调低|调高|减少到|减去|变化率|折扣|翻倍|加倍|几倍|哪个|百分|相差多少天|改为每天|多长时间|为何|给出|保留|取整|几位|约为|大约|轮流|交替|停用|另外|设备数|免费|单独|分别|功率因数/.test(q))return;
    const rate=power.exec(q),span=duration.exec(q),interval=period.exec(q),tariff=price.exec(q);
    if(!i && (/省|少用|改用|换成|比较/.test(q) || !rate || !span || !interval || !/几度|多少度|多少千瓦时/.test(q)))return;
    // Decline additional operands, partial number words and equipment
    // counts other than one; never infer a missing multiplier.
    const periodEdit=!!i && !!interval && /(?:天数|时间|周期)减半为/.test(q);
    if(periodEdit && (interval[2]!=='天'||read(interval[1])*2!==days))return;
    const residual=q.replace(price,'').replace(power,'').replace(duration,'').replace(period,'').replace(/(?:几|多少)千瓦时/,'')
      .replace(/^(?:1|一)(?:个|台|盏|只)/,'')
      .replace(/减半为/g,m=>periodEdit?'':m).replace(/再算一遍/,'再算');
    if(/[\d零一二两三四五六七八九十百千万半.]|瓦|小时|每度|[角毛]/.test(residual))return;
    if(!i){
      if(!rate || !span || !interval)return;
      baseline=current=read(rate[1])*(rate[2]==='千瓦'?1000:1);
      hours=read(span[1]);
      if(hours>24 || tariff)return;
    }else if(rate){
      if(current!==baseline || span || tariff || !/换|改/.test(q) || !/省|少用/.test(q) ||
         !/几度|多少度|多少千瓦时/.test(q))return;
      current=read(rate[1])*(rate[2]==='千瓦'?1000:1);
      if(current>=baseline)return;
    }else if(span){
      if(current!==baseline || interval || tariff || !/每天|每日/.test(q) || !/改为|改成|调整到|调整为/.test(q) ||
         !/几度|多少度|多少千瓦时/.test(q) || read(span[1])>24)return;
      hours=read(span[1]);
    }else if(!tariff && !(interval && cents!==undefined && /电费/.test(q)))return;
    if(interval)days=read(interval[1])*(interval[2]==='周'?7:1);
    if(tariff){
      if(!i || current===baseline && (!/电费/.test(q) || /省|节约|少付/.test(q)) || !(tariff[1] || tariff[2]) || /几度|多少度|几千瓦时/.test(q))return;
      if(cents!==undefined && !/改|换|调整/.test(q))return;
      const yuan=tariff[1]?read(tariff[1]):0;
      if(!(yuan>=0 && yuan<100))return;
      cents=Math.round(yuan*100)+(tariff[2]?read(tariff[2])*10:0);
    }
    if(cents!==undefined){
      if(current===baseline){
        if(!/电费/.test(q)||/省|节约|少付|差额|减少|增加/.test(q))return;
      }else if(!/省|节约|其余|其他/.test(q) || /实际|现在用|还需|多付/.test(q))return;
    }
  }
  const wattHours=(current===baseline?current:baseline-current)*hours*days;
  if(!Number.isSafeInteger(wattHours) || wattHours<=0)return;
  const cost=cents===undefined?undefined:wattHours*cents;
  if(cost!==undefined && !Number.isSafeInteger(cost))return;
  return {state:{baselineWatts:baseline,currentWatts:current,hoursPerDay:hours,days,centsPerKWh:cents,wattHours},
    value:cost===undefined?wattHours/1000+(/千瓦时/.test(turns.at(-1)!)?'千瓦时':'度电'):cost/100000+'元'};
}
// A group count is a multiplier only when the action distributes over
// each group. A return is a credit to the pool of prior debits.
export function inventoryLedger(rows:readonly string[]){
  if(rows.length<2 || rows.length>8)return;
  const [seed,...edits]=rows.map(s=>s.normalize('NFKC').replace(/\s/g,''));
  const n=(v:string)=>Number(v)||'零一二三四五六七八九十'.indexOf(v.replace('两','二'));
  const base=/^(?:有|共有)?([一二两三四五六七八九十]|\d{1,4})(层|组|排|箱|袋|行|盒|包)(?:[一-龥]{1,4})?,每\2(?:已经|都)?(?:放|有|装|摆|摆放|放入)了?(\d{1,5})(本|支|件|个|张|颗|袋|枚)(?:[一-龥]{1,3})?,(?:一共|合计|总共)(?:有)?多少\4[?。]?$/.exec(seed);
  if(!base || /少|多|不|有余|部分|除|各|空/.test(seed.split(',').slice(0,-1).join('')))return;
  const groups=n(base[1]),capacity=Number(base[3]),unit=base[4];
  if(!groups || !capacity)return;
  let taken=0;
  for(const q of edits){
    const removed=/^(?:其中)?([一二两三四五六七八九十]|\d{1,4})(层|组|排|箱|袋|行|盒|包)各(?:拿走|移走|取出|拿出|卖出|用掉)了?(\d{1,5})(本|支|件|个|张|颗|袋|枚)(?:[一-龥]{1,3})?,(?:其余(?:层|组|排|箱|袋|行|盒|包)?不动,)?(?:现在|还剩|剩下)?(?:一共|合计|总共)?(?:还剩|还有|剩)?多少(?:[一-龥])?[?。]?$/.exec(q);
    const returned=/^(?:又|再)?(?:归还|放回|退回)了?(?:(?:刚才|之前)?(?:拿走|取出|卖出|拿出)的(?:[一-龥]{1,3})?中的?)?(\d{1,5})(本|支|件|个|张|颗|袋|枚)(?:[一-龥]{1,3})?,(?:现有|现在|还有|一共|合计|剩下|剩|还剩)+多少(?:[一-龥])?[?。]?$/.exec(q);
    if(!q.endsWith(unit+'?') && !/多少[?。]?$/.test(q))return;
    if(removed && !taken && removed[2]===base[2] && removed[4]===unit && n(removed[1])<=groups && Number(removed[3])<=capacity){
      taken=n(removed[1])*Number(removed[3]);
    }else if(returned && returned[2]===unit && Number(returned[1])<=taken){
      taken-=Number(returned[1]);
    }else return;
  }
  return {state:{groups,capacity,taken},value:(groups*capacity-taken)+unit};
}

// Evaluate a measurement from the latest dimensions, not the previous
// displayed scalar. Every clause must be consumed. An unknown operator,
// ambiguous factor, or conversion invalidates this projection as a whole.
export function planeMeasurement(rows:readonly string[]){
  if(!rows.length || rows.length>8 || rows.some(row=>row.length>90))return;
  const axes=new Map<string,number>();
  const mm:Record<string,number>={毫米:1,厘米:10,分米:100,米:1000};
  const length=(v:string,label:string)=>Math.round(Number(v)*1000)*mm[label]/1000;
  let unit='',result='',metric='',display='';
  const committed:number[][]=[];
  for(const [i,row] of rows.entries()){
    let text=row.normalize('NFKC').replace(/\s/g,'').replace(/、/g,',').replace(/[?。]$/,'')
      .replace(/^(?:按|以)(?:当前|现在|修改后|最新)的?尺寸,/, '');
    // Read and write dimensions in integer millimetres. A display-only
    // operation may change units, never the committed dimensions.
    const scalar=/,(?:只|仅)(?:给|要|写|输出|报)(?:数值|数字|数)$/.test(text);
    if(scalar)text=text.slice(0,text.lastIndexOf(','));
    const change=/^(?:(?:把|将)(?:上次|刚才|刚刚|上轮)?的?(周长|面积))?(?:改用|换算成|换算为|改成|用)((?:平方)?(?:毫米|厘米|分米|米))(?:表示|写|给出)?(?:(?:刚刚|刚才|之前|上轮)的?(周长|面积))?$/.exec(text);
    if(change && i){
      if(change[1] && change[3] && change[1]!==change[3])return;
      text='求'+(change[1]||change[3]||metric)+change[2];
    }
    text=text.replace(/剩下(?:的|这块)?四边(?:缝|围|绕)一圈,?(?:一共|共)?(?=几|多少)/,'周长')
      .replace(/,剩下的(?=面积|周长)/,',');
    const target=/(?:请|求|算|求出|计算|算出)?(?:(?:现在|当前|最新|修改后|调整后|这时|结果|新)的?)?(周长|面积)(?:是|为|变为|变成|剩|还剩)?(?:多少|几)?((?:平方)?(?:毫米|厘米|分米|米))?呢?$/.exec(text);
    if(!target || !change && !/[?？]|求|算|多少|几|呢/.test(row))return;
    text=text.slice(0,target.index).replace(/,$/,'');
    if(!i){
      const shape=/^(?:一个|一块|一张)?(?:长方形|矩形)(?:的)?(?:布料?|纸板|纸片|纸张|地板|木板|花坛)?(?:的|,)?长(?:是|为)?(\d{1,6}(?:\.\d{1,3})?)(毫米|厘米|分米|米),?宽(?:是|为)?(\d{1,6}(?:\.\d{1,3})?)(毫米|厘米|分米|米)$/.exec(text);
      if(!shape || (shape[2]!==shape[4] && !target[2]))return;
      axes.set('长',length(shape[1],shape[2]));
      axes.set('宽',length(shape[3],shape[4]));
      unit=shape[2];
    }else{
      text=text.replace(/^(?:现在|那么|然后|接着|再)/,'').replace(/^把/,'');
      const cut=/^(?:沿着?[长宽]边方向)?(?:剪去|裁掉|切掉|剪掉)(长|宽)(\d{1,6}(?:\.\d{1,3})?)(毫米|厘米|分米|米),?(长|宽)(?:与原来相同|不变|同原(?:布|纸|板|图形))(?:的一条)?$/.exec(text);
      if(cut && cut[1]!==cut[4])text=cut[1]+'减少'+cut[2]+cut[3];
      const scale=/^(?:长和宽|长宽|两个维度)(?:都|各|同时|分别)?(?:扩大到|放大到|变为|变成)(?:原来|原先)的(\d{1,3}|[一二两三四五六七八九十])倍$/.exec(text);
      const explicit=/^(?:长和宽|长宽)(?:都|各|同时|分别)?(?:扩大|放大)(\d{1,3}|[一二两三四五六七八九十])倍,(?:即|也就是)(?:各|都)?(?:变为|变成)原来的\1倍$/.exec(text);
      const factor=scale?.[1]??explicit?.[1];
      if(factor){
        const multiplier=Number(factor)||'零一二三四五六七八九十'.indexOf(factor.replace('两','二'));
        for(const [axis,n] of axes)axes.set(axis,n*multiplier);
      }else if(text && !/^按(?:现在|当前|调整后|剪完|修改后|刚才)的?尺寸$/.test(text)){
        const seen=new Set<string>();
        for(const clause of text.split(',')){
          const op=/^(长|宽)(不变|保持不变|剪去|减去|减少|缩短|增加|加上|加长|改为|改成|变为)(?:(\d{1,6}(?:\.\d{1,3})?)(毫米|厘米|分米|米))?$/.exec(clause);
          if(!op || seen.has(op[1]))return;
          const [,axis,action,value,label]=op;
          seen.add(axis);
          if(action.endsWith('不变') && !value)continue;
          if(!value || label!==unit && !target[2] && !cut || action.endsWith('不变'))return;
          const delta=length(value,label);
          axes.set(axis,/改为|改成|变为/.test(action)?delta:axes.get(axis)!+(/增加|加上|加长/.test(action)?delta:-delta));
        }
      }
    }
    const a=axes.get('长')!,b=axes.get('宽')!,area=target[1]==='面积';
    const requested=target[2];
    if(requested && requested.startsWith('平方')!==area)return;
    display=requested?.replace(/^平方/,'') || (metric===target[1]?display:unit);
    metric=target[1];
    const suffix=(area?'平方':'')+display;
    if(a<=0 || b<=0 || !Number.isSafeInteger(a) || !Number.isSafeInteger(b) || !Number.isSafeInteger(a*b))return;
    const value=area?a*b:2*(a+b);
    if(!Number.isSafeInteger(value))return;
    const divisor=area?mm[display]**2:mm[display];
    const written=String(value/divisor);
    if(written.includes('e') || Math.round(Number(written)*divisor)!==value)return;
    committed.push([a,b]);
    result=written+(scalar?'':suffix);
  }
  return {value:result,state:{unit:'毫米',metric,display,dimensions:committed,current:committed.at(-1)}};
}
