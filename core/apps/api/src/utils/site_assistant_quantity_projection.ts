// Compile changes to dimensional quantities separately from changes of view.
// Require a fully consumed numeric ledger. Do not use assistant text as input.
type Projection = {state:Record<string,number|string>, value:string};

const digits='零一二三四五六七八九';
function normalize(text:string){
  return text.normalize('NFKC').replace(/\s/g,'').replace(/半分钟/g,'0.5分钟')
    .replace(/(?<![零一二两三四五六七八九十百千])([一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?=组|轮|分钟|整?[箱包袋盒件捆板套])/g,word=>{
      const [a,b]=word.replace('两','二').split('十');
      return String(b===undefined?digits.indexOf(a):(a?digits.indexOf(a):1)*10+digits.indexOf(b));
    });
}

function sessions(lines:string[]):Projection|undefined{
  const root=lines[0];
  const n=/(\d{1,3})(组|轮)/.exec(root);
  const work=/每([组轮])(\d+(?:\.\d{1,2})?)分钟/.exec(root);
  const rest=/(?:间歇|休息|间隔|歇)(\d+(?:\.\d{1,2})?)分钟/.exec(root);
  if(/(?:每次|每轮|每组)(?:后|之后|结束后)|最后.{0,3}也|另加|另外|前后|不休息|不间歇/.test(root))return;
  if(!n || !work || work[1]!==n[2] || !rest || !/组间|轮间|之间|最后.{0,4}不|末尾.{0,4}不/.test(root) ||
    !/多久|几分钟|多少分钟|总时长|总用时/.test(root) || root.match(/\d+(?:\.\d+)?/g)?.length!==3)return;
  let count=+n[1],pause=+rest[1];
  const duration=+work[2];
  for(const edit of lines.slice(1)){
    if(/增加|减少|再加|再减|每组|每轮|第|不含|不算|不计|取消|长了|短了|另|多练|少练|小时|秒/.test(edit))return;
    const nums=edit.match(/\d+(?:\.\d+)?/g)??[];
    const reps=/(\d{1,3})(组|轮)/.exec(edit);
    const interval=/(\d+(?:\.\d{1,2})?)分钟/.exec(edit);
    if(reps && reps[2]===n[2] && nums.length===1)count=+reps[1];
    else if(interval && nums.length===1 && /休息|歇|间隔/.test(edit))pause=+interval[1];
    else if(!nums.length && /恢复|改回|回到/.test(edit) && /组数|轮数/.test(edit) && !/(?:间隔|休息|间歇)也/.test(edit))count=+n[1];
    else return;
  }
  if(count>999 || !count || !duration || duration>1440 || pause>1440)return;
  const minutes=Math.round(duration*100)*count+Math.round(pause*100)*(count-1);
  if(minutes!==Math.round(((duration+pause)*count-pause)*100))return;
  return {state:{count,duration,pause,breaks:count-1,totalMinutes:minutes/100},value:minutes/100+' 分钟。'};
}

function packages(lines:string[]):Projection|undefined{
  const root=lines[0];
  const seed=/(\d{1,5})(箱|包|盒|袋|件|捆|板|套)[^\d]{0,10}每\2(?:有|装|含)?(\d{1,5})(瓶|本|张|件|支|块|个|包|袋)/.exec(root);
  const spent=/(?:用掉|消耗|发出|发走|卖出|用去|取走|领走|拿走|借出|售出)了?(\d{1,7})(.)/.exec(root);
  if(/(?:\d\.\d|没|不|另|百分|损耗|可能|计划|如果|假如)/.test(root))return;
  if(!seed || !spent || seed[2]===seed[4] || spent[2]!==seed[4] || !/剩|余/.test(root) || root.match(/\d+/g)?.length!==3)return;
  const size=+seed[3],opening=+seed[1]*size;
  let total=opening-Number(spent[1]),excluded=0,filtered=false,attribute='';
  if(!size || total<0)return;
  for(const edit of lines.slice(1)){
    if(/\d+\.\d|还要|如果|再去掉|又有|第|每|分别|百分|比原|多多少|少多少|能否|够不够/.test(edit))return;
    const nums=edit.match(/\d+/g)??[];
    const quantity=/(\d+)整?(.)/.exec(edit);
    if(nums.length===1 && quantity && quantity[2]===seed[4] && !attribute &&
        /其中|里面|当中/.test(edit) && /只算|不计入|排除|不算/.test(edit)){
      // Only allow explicit complementary partitions, never arbitrary subsets.
      const pair=[['开','未开'],['损坏','完好'],['破损','完好'],['借出','未借'],['过期','未过期']]
        .find(([yes,no])=>edit.includes(yes) && edit.includes(no) && edit.indexOf(yes)<edit.indexOf(no));
      if(!pair || !edit.slice(edit.indexOf('只算')+2).includes(pair[1]) || !edit.includes('只算'))return;
      attribute=pair[0];excluded=Number(quantity[1]);filtered=true;
      if(excluded>total)return;
    }else if(nums.length===1 && quantity && quantity[2]===seed[2] && /补进|补入|购入|新买|补充|购进|又买/.test(edit) &&
         (!attribute || /新|未开|完好/.test(edit))){
      total+=Number(quantity[1])*size;
    }else if(!nums.length && filtered && edit.includes(attribute) && /也算|也计入|包括|算上/.test(edit) &&
       !/不算|不包括|不计|不再/.test(edit))filtered=false;
    else return;
  }
  if(!Number.isSafeInteger(total))return;
  const included=total-excluded;
  if(included<0 || included+excluded!==total)return;
  return {state:{total,excluded,included,view:filtered?'subset':'all',unit:seed[4]},
    value:(filtered?included:total)+seed[4]+'。'};
}

// Distinguish an absolute clock reading from an elapsed duration. Keep
// both as integers on one timeline. Each user edit targets exactly one
// dimension. Reject unconsumed operands, new goals and ambiguous shifts.
// Compile an explicitly contiguous repeated interval into the same minute
// ledger as a single duration. Never assume that separate events have no gaps.
function consecutiveDurations(root:string,changes:string[]){
  const groups=/^(?:[一-龥]{0,8}从)?(\d{1,2}:\d{2})(?:开始|起),?(?:连播|连续|接连)([一二三四五六七八九两1-9])(段|场|节|组|轮)(?:各|每\3)(\d{1,3})分钟(?:的[一-龥]{1,5})?,(?:哪天)?几点结束[?。]?$/.exec(root);
  if(!groups || !Number(groups[4]) || /不从|不是从|并非|无需|取消|明天|昨天|中间|休息|间隔|提前|暂停|下午|晚上|夜里/.test(root))return;
  const ordinal=(s:string)=>Number(s)||digits.indexOf(s.replace('两','二'));
  const lengths=Array<number>(ordinal(groups[2])).fill(Number(groups[4]));
  const start=groups[1];
  for(const change of changes){
    const segment=/^第([一二三四五六七八九两1-9])(段|场|节|组|轮)要?(加长|延长|缩短|改为|改成)(\d{1,3})分钟$/.exec(change);
    if(!segment){
      if(!/^(?:开始|开场|起始)(?:时间|时刻)?(?:推迟|延后|提前)了?\d{1,3}分钟$/.test(change))return;
      continue;
    }
    const i=ordinal(segment[1])-1;
    if(i<0 || i>=lengths.length || segment[2]!==groups[3])return;
    const n=Number(segment[4]);
    lengths[i]=segment[3].startsWith('改')?n:lengths[i]+(segment[3]==='缩短'?-n:n);
    if(lengths[i]<=0)return;
  }
  return {start,total:lengths.reduce((a,b)=>a+b,0)};
}
function clockProjection([root,...changes]:string[]):Projection|undefined{
  if(!changes.length)return;
  changes=changes.map(q=>q.replace(/一刻钟/g,'15分钟').replace(/半小时/g,'30分钟')
    .replace(/^(?:再)?(?:把|将)(?=开场|开始|起始|出发|发车)/,'')
    .replace(/(?:呢|,?(?:改后|现在|会在)?(?:几点|何时|哪个时间点|结束时刻呢)(?:到站|抵达|结束|到达|完成)?)?[?。]?$/,''));
  const segments=consecutiveDurations(root,changes);
  if(segments){
    root=segments.start+'开始,持续'+segments.total+'分钟,几点结束?';
    changes=changes.filter(q=>!q.startsWith('第'));
  }
  const seed=/^(?:晚上|早上|上午|今晚|今天)?(\d{1,2})[:点时]([0-5]\d)分?(?:开始|开场|出发|发车|启程),?(?:途中|路上|全程|共|一共)?(?:用时|耗时|持续|历时|需要|要)(?:(\d{1,2})小时)?(?:(\d{1,3})分钟)?,(?:结束|到站|到达|抵达|完成)?(?:是|在)?(?:哪天)?(?:几点|何时)(?:结束|到站|到达|抵达|完成)?[?。]?$/.exec(root);
  if(!seed || +seed[1]>23 || /^(?:晚上|今晚)/.test(root) && +seed[1]<18 ||
     /^(?:上午|早上)/.test(root) && +seed[1]>12)return;
  let start=Number(seed[1])*60+Number(seed[2]);
  let duration=Number(seed[3]??0)*60+Number(seed[4]??0);
  if(!duration || duration>1440)return;
  const initialDuration=duration;
  for(const edit of changes){
    const shift=/^(?:出发|发车|开始|开场|起始)(?:时间|时刻)?(?:再|又)?(提前|推迟|延后)(?:了)?(\d{1,3})分钟$/.exec(edit);
    const span=/^(?:路上|途中|时长|总时长|耗时|全程|用时|车程)(?:又|再)?(?:比预计|比原来)?(多花|多用|少花|少用|延长|缩短|改为|改成)了?(\d{1,3})分钟$/.exec(edit);
    if(shift)start+=Number(shift[2])*(shift[1]==='提前'?-1:1);
    else if(span && (!/比原来|比预计/.test(edit) || duration===initialDuration)){
      const delta=Number(span[2]);
      duration=span[1].startsWith('改')?delta:duration+(/^(少|缩)/.test(span[1])?-delta:delta);
    }else return;
    if(start<0 || start>=1440 || duration<=0 || duration>1440)return;
  }
  const end=start+duration;
  const days=Math.floor(end/1440),hour=Math.floor(end/60)%24,minute=end%60;
  if(days*1440+hour*60+minute-start!==duration)return;
  const value=(days?'次日':'当天')+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
  return {state:{startMinutes:start,durationMinutes:duration,dayOffset:days},value};
}

export function quantityProjection(rows:readonly string[]){
  if(!rows.length || rows.length>8 || rows.some(q=>q.length>120))return;
  const lines=rows.map(normalize);
  const clock=clockProjection(lines);
  if(clock)return clock;
  // Reject numbers that cannot be represented by the selected grammar.
  // A suffix match (e.g. reading 1.75 as 75) would be a false proof.
  if(lines.some(s=>/\d{4,}(?=组|轮)|\d{6,}(?=[箱包盒袋件捆板套])|\d+\.\d{3,}分钟|[+-]\d|[一二两三四五六七八九十百千万]+(?:组|轮|分钟|箱|包|盒|袋)/.test(s)))return;
  if(lines.some(s=>/\d{4,}组|\d{4,}轮|\d+\.\d+组|\d+\.\d+轮|\d+分(?:钟)?半|\d+小时|\d+秒|每人|轮流|增加|减少|缩短了|多出|共需几|多少箱/.test(s)) || lines.some(q=>/新问题|话题|多少钱|花了|单价|售价|费用|价格|单独|只想知道|休息几|休息多久|休息多少|不含|不包含|(?<!多)少了|打折|分给|能否|可否|多余|[负减]\d|[-−]|解释|过程|列式|为什么|怎么|只[报给写要]|[+%％]|不到|大约|分别|至少|至多|多少组|多少轮|还要|几组|几轮|不够|多长时间休息/.test(q)))return;
  return sessions(lines)??packages(lines)??stopwatch(lines);
}

// Elapsed-time fields use mm:ss.f or hh:mm:ss.f. Never infer this convention
// for a wall clock, a timetable, or an unsuffixed ambiguous pair of integers.
function stopwatch(lines:string[]):Projection|undefined{
  if(lines.length!==1)return;
  const match=/^(?:我的)?(?:秒表|计时器|用时|耗时|成绩|计时)(?:上|里|显示|读数|读到|计时|是|为|:){0,5}(?:(\d{1,3}):)?(\d{1,3}):([0-5]\d)\.(\d{1,3})[。,;]?(?:这[个段次]?)?(?:用时|耗时|时长|读数|成绩)?(?:一共|合计|换算成|折合|折算成|总共|是|等于|有){0,3}(?:多少|几)(毫秒|秒)[?。]?$/.exec(lines[0]);
  if(!match)return;
  const [,hours,minutes,seconds,decimal,unit]=match;
  if(hours && +minutes>=60)return;
  const millis=(Number(hours??0)*3600+Number(minutes)*60+Number(seconds))*1000+Number(decimal.padEnd(3,'0'));
  const result=unit==='秒'?millis/1000:millis;
  return {state:{millis,unit},value:result+' '+unit+'。'};
}
