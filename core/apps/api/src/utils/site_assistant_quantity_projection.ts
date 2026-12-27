import {inventoryProjection} from './site_assistant_inventory.js';
import {belowHundred,binaryRateProof,digits} from './site_assistant_observed_rate.js';

// Compile changes to dimensional quantities separately from changes of view.
// Require a fully consumed numeric ledger. Do not use assistant text as input.
type Projection = {state:Record<string,number|string>, value:string};

function normalize(text:string){
  return text.normalize('NFKC').replace(/\s/g,'').replace(/半分钟/g,'0.5分钟')
    .replace(/(?<![零一二两三四五六七八九十百千])([一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?=组|轮|分钟|整?[箱包袋盒件捆板套])/g,belowHundred);
}

// Allocate a fixed training window. Recompute from the original budget on
// each change. Never compound a transfer by debiting an already reduced slot.
function allocation(lines:string[]):Projection|undefined{
  const [root,...edits]=lines.map(q=>q.replace(/[?。!]$/,''));
  const seed=/^(?:我)?(?:把|将)?(\d{1,4})分钟(?:的)?(?:训练|练习)?(?:时间)?(?:拆成|分成|分为|,?先用|,?先练)(\d{1,3})分钟(?:准备|热身)(?:和|,剩下(?:的)?(?:时间)?(?:均分为|分成))(?:时长相同的|等长的?)?(\d{1,2})(轮|组),每\4(?:有|练|分到)?(?:几|多少)分钟$/.exec(root);
  if(!seed)return;
  const total=+seed[1],count=+seed[3],unit=seed[4];
  let prep=+seed[2],extra=0,donors=0,delta=false;
  if(count<2||prep>=total)return;
  for(const edit of edits){
    const transfer=/^最后1([轮组])(?:想|要)?(?:多练|增加|延长)(\d{1,3})分钟,前(\d{1,2})\1(?:都)?(?:需要|得|要)?(?:各|每\1)(?:少练|缩短)(?:几|多少)分钟$/.exec(edit);
    const redistribute=/^(?:如果)?(?:我)?只(?:压缩|缩短)前(\d{1,2})([轮组])(?:来)?给最后1\2腾时间,前\1\2(?:现在)?每\2(?:练|有)?(?:多久|几分钟|多少分钟)$/.exec(edit);
    const reset=/^(?:恢复|回)到(?:最初|原来)的?等长安排,但(?:准备|热身)(?:环节)?(缩短|延长)(\d{1,3})分钟,每([轮组])(?:变成|有|练)?(?:几|多少)分钟$/.exec(edit);
    if(transfer && transfer[1]===unit && !extra){
      extra=+transfer[2];donors=+transfer[3];delta=true;
    }else if(redistribute && redistribute[2]===unit && extra){
      donors=+redistribute[1];delta=false;
    }else if(reset && reset[3]===unit){
      prep=+seed[2]+(reset[1]==='缩短'?-1:1)*Number(reset[2]);
      donors=extra=0;delta=false;
    }else return;
    if(prep<0 || prep>=total || donors>=count || extra && (!donors || extra*count>=(total-prep)*donors))return;
  }
  const baseline=(total-prep)/count, debit=extra/(donors||1);
  const answer=delta?debit:baseline-debit;
  if(!Number.isInteger(baseline*100)||!Number.isInteger(debit*100))return;
  return {state:{view:'allocation',unit:'分钟',total,prep,count,baseline,extra,donors,debit,output:delta?'减少量':'每轮时长'},
    value:Number(answer.toFixed(2))+' 分钟。'};
}

// An edit to k groups replaces k contributions, preserving the rest.
// A subset (successes, valid attempts, etc.) changes the requested view,
// not the denominator of the next question.
function trainingVolume([first,...rest]:string[]):Projection|undefined{
  if(!rest.length)return;
  const root=/^(?:我|某次|本次|今天)?(?:训练|练习)?(?:一共|共|共有|有)?(\d{1,3})(组|轮),?每\2(?:要|需)?(?:做|练|完成)?(\d{1,4})(把|次),?(?:不含热身)?(?:一共|共|总共|合计|总计)(?:是|做|练|有|完成)?(?:几|多少)\4[?。]?$/.exec(first);
  if(!root)return;
  const groups=+root[1],per=+root[3];
  if(!groups||!per)return;
  let total=groups*per,subset:number|undefined,subsetLabel:string|undefined,segments=0,changed=false;
  const contributions=[total];
  let result=total,unit=root[4],view='总次数';
  for(const raw of rest){
    const step=raw.replace(/[?。!]$/,'');
    const change=/^(?:把|将)?(?:其中|前|最后)?(\d{1,3})(组|轮)(?:的)?(?:次数|把数)?(?:改为|改成了?|调整为)(?:各|每\2)?(\d{1,4})(次|把),(?:其余|其他|其它)(?:不变|照旧),(?:一共|总共|合计|总计)(?:有|是|做|练)?多少(?:次|把)?$/.exec(step);
    const share=/^(?:其中|如果|如果其中|最终总把数里有)(\d{1,6})(把|次)(是左手单手|达标|成功|有效|没完成|未完成|完成|失败),(?:按新总数算,?)?(占比|占|成功率|达标率|比例)(?:是|为)?百分之几$/.exec(step);
    // An explicit complement is meaningful only for the corresponding subset.
    const remainder=step.replace(/^(未达标|不达标|未成功|未完成|无效|失败)/,label=>{
      if(label==='未达标'||label==='不达标')return subsetLabel==='达标'?'剩下':label;
      if(label==='无效')return subsetLabel==='有效'?'剩下':label;
      if(label==='未完成')return subsetLabel==='完成'?'剩下':label;
      return subsetLabel==='成功'?'剩下':label;
    });
    const split=/^(?:剩下|其余|剩余|余下)(?:的)?(?:那些|次数|把数)?(?:平均|均匀|等量|等额)?(?:拆|分)(?:成|为)(\d{1,4})(段|份|组|轮),[1每一]\2(?:有|分到)?(?:几|多少)(把|次)$/.exec(remainder);
    if(change && !changed && subset===undefined && change[2]===root[2] && change[4]===root[4]){
      const k=+change[1],updated=+change[3];
      if(!k||k>groups||!updated)return;
      changed=true;
      contributions.splice(0,1,(groups-k)*per,k*updated);
      result=total=contributions[0]+contributions[1];
    }else if(share && subset===undefined && share[2]===root[4]){
      subset=+share[1];subsetLabel=share[3];
      if(share[4]==='成功率'&&subsetLabel!=='成功'||share[4]==='达标率'&&subsetLabel!=='达标')return;
      if(subset>total||(subset*10000)%total)return;
      result=subset*100/total;unit='%';view='占比';
    }else if(split && subset!==undefined && !segments){
      segments=+split[1];
      if(!segments||(total-subset)%segments)return;
      result=(total-subset)/segments;unit=split[3];view='余量均分';
    }else return;
  }
  return {state:{view:'volume',unit,groups,per,contributions:contributions.join('+'),total,subset:subset??'',segments,output:view},
    value:String(result)+(unit==='%'?'':' ')+unit+'。'};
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
  root=root.replace(/^(?:比赛|讲座|活动|训练|课程)从(?=\d)/,'').replace(/,预计(?=持续|用时|耗时)/g,',')
    .replace(/,预计(?=几点|何时)/,',');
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
  return {state:{view:'clock',unit:'时刻',startMinutes:start,durationMinutes:duration,dayOffset:days},value};
}

// Group completion is an absolute count. Queries about the remaining
// repetitions and their duration retain the original per-group quantity.
function repetitionProgress([first,...edits]:string[]):Projection|undefined{
  const repeatText=first.replace(/(?<![零一二两三四五六七八九十百千])([一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?=次|把|个)/g,belowHundred);
  const repeats=/^(?:我)?(?:1轮(?:训练|练习)做|连续|(?:本次|今天)?(?:训练|练习)?(?:一共|共|有)?)(\d{1,4})(组|轮)(?:训练|练习)?,每\2(?:做|练习?|完成)?(\d{1,4})(次|把|个),?(?:一共|共|合计|总共|总计|整轮)(?:练习|练|做|完成)?了?(?:几|多少)\4[?。]?$/.exec(repeatText);
  if(!repeats || repeatText.includes('整轮') && !(repeatText.startsWith('1轮') && repeats[2]==='组'))return;
  const groups=+repeats[1],perGroup=+repeats[3],groupUnit=repeats[2],item=repeats[4];
  if(!groups || !perGroup)return;
  let completed:number|undefined,seconds=0,unit=item,value=groups*perGroup;
  for(const line of edits){
    const q=line.replace(/[?。!]$/,'');
    const done=/^(?:目前|现在|如果|第一天|截至现在|到休息时|到现在)?(?:只|已|已经)?(?:完成|做完|练完)了?(?:其中)?(\d{1,4})(组|轮)(?:后|时)?,(?:已|已经|一共|共|累计)?(?:做|练|完成)了?(?:几|多少)(次|把|个)$/.exec(q);
    // A reference to the original target only selects a view. Never infer a
    // correction from it or accept a new number, unit or changed schedule.
    const plan=/^(?:按照?|根据|对照|保留|(?:要)?完成)(?:(?:前面|最初|开头|一开始|之前|原先|原来|上述|原定|本次|今日|今天)(?:定下|制定|安排)?的?)?(?:训练|练习)?(?:计划|安排|总量|总目标|目标),/;
    const left=/^(?:(?:距离(?:整轮|全部)完成|现在),?|(?:(?:要)?按计划(?:完成|练完)|(?:接着)?完成今天的安排|离原计划|要做完|要完成原计划|(?:到|距离)目标|按这个进度|要全部练完),)?(?:还差|还剩|还要做|还需完成|还要练|还需再练|剩下|还有)(?:几|多少)(次|把|个)$/.exec(q.replace(plan,''));
    const cost=/^(?:若|如果|按|假设)?(?:剩余|余下|剩下)?的?(?:每|每一|一|1)(次|把)(?:练习|训练)?(?:要|花|用时?|需|耗时)(\d{1,4})秒,(?:剩余部分|(?:做完|练完|完成)(?:全部)?(?:余量|剩下的|余下的|剩余的))(?:共|一共|总共)?(?:要|需|用|需要)?(?:几|多少)(分钟|秒)$/.exec(q);
    if(done && done[2]===groupUnit && done[3]===item && completed===undefined && +done[1]<=groups){
      completed=+done[1];
      value=completed*perGroup;
    }else if(left && left[1]===item && completed!==undefined && !seconds){
      value=(groups-completed)*perGroup;
    }else if(cost && cost[1]===item && completed!==undefined && !seconds && +cost[2]>0){
      seconds=+cost[2];unit=cost[3];
      const total=(groups-completed)*perGroup*seconds;
      if(unit==='分钟' && total*100%60)return;
      value=unit==='分钟'?total/60:total;
    }else return;
  }
  return {state:{view:'repeats',unit,groups,perGroup,completed:completed??'',seconds},value:value+' '+unit+'。'};
}

// Powers of an explicitly supplied fraction remain exact until the
// final conversion to a percentage. Independence is a required premise.
function independentProbability(q:string):Projection|undefined{
  const m=/^(?:若|如果|假设)?每次(成功|失败)(?:率|的概率)(?:是|为)([一二两三四五六七八九十]|\d{1,2})分之([一二两三四五六七八九十]|\d{1,2}),?(?:且|并且)?(?:各次|每次)(?:相互|彼此)?独立,(?:连续)?([两二三四五2-5])次(?:都|均)?(成功|失败)的概率(?:是|为)?百分之(?:几|多少)[?。]?$/.exec(q);
  if(!m)return;
  const number=(s:string)=>/^\d+$/.test(s)?+s:+belowHundred(s);
  const denominator=number(m[2]),given=number(m[3]),attempts=number(m[4]);
  if(!denominator||given>denominator)return;
  const numerator=m[1]===m[5]?given:denominator-given;
  const scale=denominator**attempts,percent=100*numerator**attempts;
  if(percent*100%scale)return;
  return {state:{view:'probability',unit:'%',numerator,denominator,attempts},value:percent/scale+'%。'};
}

// A read of the median or range does not replace the underlying times.
// Bind each correction to a unique original measurement and reject extra
// conditions, including a named position or a second sample.
function timeSeries(lines:readonly string[]):Projection|undefined{
  // A label may describe the recording, never a filter or a correction.
  const root=/^(?:训练时记下|(?:我|教练)?(?:在)?(?:今天|刚才|刚刚|昨日|连续)?(?:在)?(?:计时器|日志|手记|训练表)?(?:里|中|里的|中的)?(?:看到|记下|记录|记|测)?了?(?:这)?(?:[三3](?:次|把|条)(?:练习|复原|训练)?)?(?:计时|用时|成绩|时间)?(?:分别|依次)?(?:是|为|用时|耗时|花了)?[:]?)?(\d{1,4}秒、\d{1,4}秒、\d{1,4}秒),(?:请给出|求)?(?:中位数|中间那档成绩)(?:是|为)?(?:多少秒|几秒)?[?。]?$/.exec(lines[0]);
  if(!root){
    const sample=/^(?:五条计时|五次复原用时|五次用时为|我的五次训练成绩是)?((?:\d{1,4}、){4}\d{1,4})秒,(?:求|请给出)?中位数(?:是|为)?(?:多少秒|几秒)?[?。]?$/.exec(lines[0]);
    if(lines.length!==1||!sample)return;
    const values=sample[1].split('、').map(Number).sort((a,b)=>a-b);
    if(!values[0])return;
    return {state:{view:'timeSeries',unit:'秒',metric:'中位数',sample:sample[1]},value:values[2]+' 秒。'};
  }
  let corrected=false;
  const times=root[1].split('、').map(x=>parseInt(x,10));
  if(times.some(t=>!t))return;
  let result:Projection={state:{view:'timeSeries',unit:'秒',metric:'中位数',sample:root[1]},
    value:times.slice().sort((a,b)=>a-b)[1]+' 秒。'};
  for(const raw of lines.slice(1)){
    let line=raw.replace(/[?。]$/,'');
    const change=/^(?:将|把)?(\d{1,4})秒(?:那次|这条|那一把)?(?:更正|修改|改)(?:为|成)(\d{1,4})秒,/.exec(line);
    if(change){
      const from=Number(change[1]),to=Number(change[2]);
      if(!to||!times.includes(from)||times.indexOf(from)!==times.lastIndexOf(from))return;
      corrected=true;
      times[times.indexOf(from)]=to;line=line.slice(change[0].length);
    }
    // A reference to an already-applied correction selects a version.
    // It must not consume a new operation or silently change sample size.
    if(corrected){
      // Allow a version reference on either side of the sample label.
      // Consume the entire clause. A different size, filter or value must
      // never be mistaken for a reference to this corrected sample.
      const scope=/^([^,]{2,22}),/.exec(line);
      if(scope){
        const label=scope[1].replace(/^(?:把|将|用|按照|按|采用|根据|基于|依据|依照)/,'')
          .replace(/^(?:以上|上述|前面|刚才|刚刚|刚|本次|这次|这组|这)的?/,'');
        const version=label.replace(/(?:(?:这|那|本|该|[一1])组|[三3][条把次])?(?:成绩|计时|数据|记录|数值|用时|时间)|[三3][条把次]/g,'');
        if(/^(?:最新|新|(?:已|完成|重新)?(?:改过|改好|订正|更正|修改|修正|修订|调整|更新|核对|改完|更改完|替换))(?:值替换原)?(?:[之以]?后|过)?的?(?:代入|计算)?后?$/.test(version)){
          line=line.slice(scope[0].length);
        }
      }
    }
    line=line.replace(/^(?:(?:这次|本次|完成|重新)?(?:核对|修订|更正|修正|修改|调整|改完|更新)(?:[以之]?后|过)|按(?:新|最新|更正后的|修改后的)(?:记录|数据)(?:计算)?|改过|刚改好|重新记录)的?,?/,'');
    const view=/^(?:这组三次|这组|这些|这?三(?:次|条|项|个|把))?(?:记录|计时|用时|时间|成绩|复原时间|数值)?的?(中位数|算术平均|平均用时|平均|极差值?|最大值与最小值之差|最快和最慢之差)(?:是|为|等于|有)?(?:多少|几)秒$/.exec(line);
    if(!view)return;
    const [low,median,high]=times.slice().sort((a,b)=>a-b);
    const metric=view[1];
    const value=metric==='中位数'?median:metric.includes('平均')?(low+median+high)/3:high-low;
    if(!Number.isInteger(value))return;
    result={state:{view:'timeSeries',unit:'秒',metric,sample:times.join(',')},value:value+' 秒。'};
  }
  return result;
}

// Two independently reported groups may have different denominators.
// Reconstruct the population and numerator on every change of view.
function groupOutcomes(lines:readonly string[]):Projection|undefined{
  const [seed,...rest]=lines.map(q=>q.replace(/[?。!]$/,''));
  const root=/^([甲乙丙丁ABCD红蓝黄绿东西南北])([组队班])(\d{1,5})人,(\d{1,5})人(达标|合格|通过|完赛|晋级),([甲乙丙丁ABCD红蓝黄绿东西南北])\2(\d{1,5})人,(\d{1,5})人\5[。,](.+)$/.exec(seed);
  if(!root||root[1]===root[6])return;
  const [,first,group,sizeA,countA,outcome,second,sizeB,countB,initial]=root;
  const data=new Map([[first+group,[+sizeA,+countA]],[second+group,[+sizeB,+countB]]]);
  if([...data.values()].some(([size,count])=>!size||count>size))return;
  let result:Projection|undefined;
  for(const q of [initial,...rest]){
    let size=+sizeA + +sizeB, count=+countA + +countB;
    const request=q.replace(/^(?:再算一下|接着算|请给出|那|换成)/,'');
    const label=request.slice(0,2);
    const local=data.get(label);
    if(local)[size,count]=local;
    const body=local?request.slice(2).replace(/^的/,''):request;
    // normalize() converts 两组 to 2组. Resolve group references before
    // matching the aggregation operation. 分组 applies to teams and classes too.
    if(!body.includes(outcome)||(!local&&/[队班组]/.test(body.replaceAll('分组','').replaceAll(group,''))))return;
    const normalized=body.replaceAll(outcome,'达标').replaceAll(group,'组')
      .replace(/(?:这)?(?:两|2)个?(?:分组|组)/g,'两组');
    // Parse the requested population independently of the rate. In particular,
    // merging the observed counts is not averaging two subgroup percentages.
    const aggregate=/^(?:(?:两组|两边|双方)(?:一起算|合并计算)|把(?:两组|两边|双方|所有记录)(?:的数据)?(?:合并?起来看?|合并(?:以后|后)?)|按(?:两组总人数|合并后的总人数|所有人|实际人数|总人数)(?:来算|计算|合并|汇总)(?:以后|后)?|汇总这?(?:两组|两边|双方)的结果)$/;
    const parts=normalized.split(',');
    const percent=local?/^达标率,?(?:请用百分数|用百分比表达|(?:占|是|为)?百分之(?:几|多少))$/.test(normalized):
      parts.length===2 && aggregate.test(parts[0]) && /^(?:总体|合计|整体|总)?达标率(?:是|为)?百分之(?:几|多少)$/.test(parts[1]);
    if(!percent && (local||!/^(?:两边|两组|双方|全部人中|所有人中)(?:合计|总计|一共|总共|合起来|合并后|算到一起|加在一起)?有多少人达标$/.test(normalized)))return;
    if(percent && count*10000%size)return;
    const unit=percent?'%':'人';
    result={state:{view:'groupOutcomes',unit,size,count,subject:local?label:'合计',outcome},value:(percent?count*100/size:count)+unit+'。'};
  }
  return result;
}

// A change of edge length invalidates both area and volume. Keep the
// dimension of each view explicit, and never infer lengths across topics.
function solidCube(lines:readonly string[]):Projection|undefined{
  let edge=0,result:Projection|undefined;
  for(const raw of lines){
    const q=raw.replace(/[?。]$/,'');
    const units=/^用棱长为?1厘米的小方块拼成棱长为?(\d{1,3})厘米的实心正方体,(?:总共要用多少块|需要多少个小方块|一共用了几块|用了几个单位方块|需要几块积木)$/.exec(q)
      ?? /^将棱长为?(\d{1,3})厘米的正方体切成棱长为?1厘米的小正方体,能得到几块$/.exec(q);
    const changed=/^(?:若|如果|现在|把)?大?正方体棱长(?:变为|改成|增加到|缩短到)(\d{1,3})厘米,新的体积为多少立方厘米$/.exec(q);
    const explicit=/^(?:此时|刚才|现在|那|对于|按)?(?:棱长|边长)[为是]?(\d{1,3})厘米的正方体,(六个面总面积|表面积|全部表面积|外表面积|一个面的面积|体积)(?:是|为)?多少(平方厘米|立方厘米)$/.exec(q);
    const face=/^(?:棱长(?:调整|增加)后|变大后|改动后|现在|调整后|此时|按(?:现在的|新)(?:尺寸|棱长)(?:计算)?)(?:这个大正方体|正方体|大方块|新正方体|拼成的大方块)(?:的一个面|每个面|顶面|底面|一个侧面|的前面)面积为多少平方厘米$/.test(q);
    if(!units&&!changed&&!explicit&&!face)return;
    if(explicit && (explicit[2]==='体积')!==(explicit[3]==='立方厘米'))return;
    const previous=edge;
    edge=Number(units?.[1]??changed?.[1]??explicit?.[1]??edge);
    if(!edge||previous&&(/增加到/.test(q)&&edge<=previous||/缩短到/.test(q)&&edge>=previous))return;
    const power=units||changed||explicit?.[2]==='体积'?3:2;
    const multiplier=power===2&&!face&&explicit?.[2]!=='一个面的面积'?6:1;
    const unit=units?'块':power===3?'立方厘米':'平方厘米';
    result={state:{view:'solidCube',edge,unit,power,multiplier},value:String(multiplier*edge**power)+unit+'。'};
  }
  return result;
}

// Frame indices describe instants, not inclusive frame counts.
function frameInterval(q:string):Projection|undefined{
  const match=/^(?:视频复盘|复盘视频|视频)?[,：:]?(?:起点在|从)第(\d{1,8})帧(?:,终点在|到)第(\d{1,8})帧,按?每秒(\d{1,4})帧,(?:这?两帧|起终点)?(?:相隔|相差|间隔|时长为)多少秒[?。]?$/.exec(q);
  if(!match)return;
  const [,start,end,fps]=match.map(Number);
  if(end<start||fps<=0||((end-start)*1000)%fps)return;
  const seconds=(end-start)/fps;
  return {state:{view:'frameInterval',unit:'秒',start,end,fps,seconds},value:seconds+' 秒。'};
}

export function quantityProjection(rows:readonly string[]){
  if(!rows.length || rows.length>30 || rows.some(q=>q.length>120))return;
  const lines=rows.map(normalize);
  const records=inventoryProjection(lines)??dailyDurations(lines);
  if(records||rows.length>8)return records;
  const reps=repetitionProgress(lines)??timeSeries(lines)??groupOutcomes(lines)??solidCube(lines);
  if(reps)return reps;
  if(lines.length===1){
    const probability=frameInterval(lines[0])??independentProbability(lines[0]);
    if(probability)return probability;
    const rate=binaryRateProof(rows);
    if(rate){
      const {population,numerator}=rate.state;
      if(numerator*10000%population===0)
        return {state:{view:'binaryRate',unit:'%',...rate.state},value:(numerator*100/population)+'%。'};
    }
    const offset=minuteOffset(lines[0]);
    if(offset)return offset;
  }
  const amounts=lines.map(line=>line.replace(/(?<=满|减)([一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])(?=元|减|的|优惠)/g,belowHundred));
  const clock=distributedItems(lines)??lengthPartition(lines)??trainingVolume(lines)??purchaseBalance(amounts)??elapsedRead(lines)??participation(lines)??clockProjection(lines)??activityDuration(lines)??twoGroups(lines)??pieceTotal(lines);
  if(clock)return clock;
  // Reject numbers that cannot be represented by the selected grammar.
  // A suffix match (e.g. reading 1.75 as 75) would be a false proof.
  if(lines.some(s=>/\d{4,}(?=组|轮)|\d{6,}(?=[箱包盒袋件捆板套])|\d+\.\d{3,}分钟|[+-]\d|[一二两三四五六七八九十百千万]+(?:组|轮|分钟|箱|包|盒|袋)/.test(s)))return;
  if(lines.some(s=>/\d{4,}组|\d{4,}轮|\d+\.\d+组|\d+\.\d+轮|\d+分(?:钟)?半|\d+小时|\d+秒|每人|轮流|增加|减少|缩短了|多出|共需几|多少箱/.test(s)) || lines.some(q=>/新问题|话题|多少钱|花了|单价|售价|费用|价格|单独|只想知道|休息几|休息多久|休息多少|不含|不包含|(?<!多)少了|打折|分给|能否|可否|多余|[负减]\d|[-−]|解释|过程|列式|为什么|怎么|只[报给写要]|[+%％]|不到|大约|分别|至少|至多|多少组|多少轮|还要|几组|几轮|不够|多长时间休息/.test(q)))return;
  return allocation(lines)??sessions(lines)??packages(lines)??stopwatch(lines);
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

// A duration belongs to its activity. Replacing a value and excluding it
// from the requested total are independent transitions.
function activityDuration([root,...edits]:string[]):Projection|undefined{
  const declared=/^(?:我的?)?(?:训练|练习)(?:共|分成?|有)([一二两三四五六七八九]|\d{1,2})项[:,]/.exec(root);
  const cardinal=(word:string)=>Number(word)||digits.indexOf(word.replace('两','二'));
  const clauses=root.slice(declared?.[0].length??0).replace(/^(?:我的?)?(?:一次(?:练习|训练)|(?:训练|练习)计划)[:,]?/,'').replace(/[。?]$/,'').split(/[,、]/);
  if(clauses.length<3||!/(?:合起来|合计|总共|总时长|一共|加起来|总计)/.test(clauses.at(-1)!))return;
  if(!/^(?:合起来|合计|总共|总时长|一共|加起来|总计)(?:需要|要|用|是|有|为)?(?:多久|几分钟|多少分钟)$/.test(clauses.pop()!))return;
  if(declared && cardinal(declared[1])!==clauses.length)return;
  const activity='十字|底层|配对|最后层|顶层|前两层|F2L|OLL|PLL|复盘|录像|录视频|热身|休息|拉伸|观察|慢拧|对练|计时|记忆|执行';
  const initial=new RegExp('^(?:我)?(?:先|再|然后|接着|最后)?(?:用|练了)?(?:(\\d{1,3})分钟(?:练习?|做)?('+activity+')|(?:练习?|做)?('+activity+')(?:用时?|练习?了?|花了?)?(\\d{1,3})分钟)$','i');
  const change=new RegExp('^(?:只)?(?:把|将)?(?:练习?)?('+activity+')(?:的?时间)?(调整为|调整到|改为|改成|延长|加长|缩短|增加|减少)(\\d{1,3})分钟$','i');
  const exclude=new RegExp('^('+activity+')(不算|不计入|算入|计入)(?:训练|总时长)了?$','i');
  const durations=new Map<string,number>(), excluded=new Set<string>();
  for(const clause of clauses){
    const m=initial.exec(clause);
    if(!m)return;
    const name=(m[2]??m[3]).toUpperCase();
    const minutes=Number(m[1]??m[4]);
    if(!minutes||durations.has(name))return;
    durations.set(name,minutes);
  }
  const total=()=>[...durations].reduce((sum,[name,n])=>sum+(excluded.has(name)?0:n),0);
  let target:number|undefined,split=false;
  for(const edit of edits){
    const line=edit.replace(/[。?]$/,'');
    const goal=/^(?:如果|若)?(?:要|想)?(?:把|将)?(?:训练|练习|总时间|总时长)(?:时间)?(?:压进|控制在|缩短到|压缩到|压到)(\d{1,3})分钟(?:内|以内)?,?(?:还)?(?:需要?|要)?(?:削减|减少|少练|缩短)(?:多少|几)分钟$/.exec(line);
    if(goal && target===undefined && +goal[1]>0 && +goal[1]<=total()){
      target=+goal[1];continue;
    }
    const evenly=/^(?:把|将)?(?:这部分|差额|要减的时间)?(?:从|在)?([一二两三四五六七八九]|\d{1,2})(?:个)?(?:项目|环节|部分)(?:各减一样多|平均分摊|平均减少),每(?:一)?(?:个)?(?:项|环节|部分)(?:需要?|要)?(?:减|少练|减少)(?:几|多少)分钟$/.exec(line);
    if(target!==undefined){
      const count=durations.size-excluded.size;
      if(!evenly||split||!count||cardinal(evenly[1])!==count||(total()-target)%count)return;
      const cut=(total()-target)/count;
      if([...durations].some(([name,n])=>!excluded.has(name)&&n<cut))return;
      split=true;continue;
    }
    const retained=/[,，](?:另外|其余)([一二两三四五六七八九]|\d{1,2})项(?:照旧|不变)/.exec(line);
    if(retained && cardinal(retained[1])!==durations.size-1)return;
    const [command,...rest]=line.replace(retained?.[0]??',其余照旧',',其余不变').replace(/,更新后的(?=总)/,',').split(',');
    if(!rest.length||!rest.every(x=>/^(?:其[他它]照旧|其余不变|其他不变|(?:再算|求|算|计算)?(?:训练)?(?:净用时|净时长|总用时|总时长|合计)(?:还有|是)?(?:几分钟|多少分钟|多久|呢)?)$/.test(x)))return;
    const set=change.exec(command), filter=exclude.exec(command);
    if(!set&&!filter)return;
    const name=(set??filter)![1].toUpperCase(),before=durations.get(name);
    if(before===undefined)return;
    if(set){
      const value=Number(set[3]);
      const next=/^改|^调整/.test(set[2])?value:before+(/缩短|减少/.test(set[2])?-value:value);
      if(next<0)return;
      durations.set(name,next);
    }else if(filter![2].startsWith('不'))excluded.add(name);
    else excluded.delete(name);
  }
  const minutes=total();
  if(target!==undefined){
    const count=durations.size-excluded.size;
    const reduction=(minutes-target)/(split?count:1);
    return {state:{...Object.fromEntries(durations),view:'reduction',minutes,target,count,split:split?1:0,unit:'分钟'},
      value:reduction+' 分钟。'};
  }
  return {state:{...Object.fromEntries(durations),excluded:[...excluded].join(','),view:'duration',unit:'分钟',minutes},
    value:minutes+' 分钟。'};
}

// A transfer preserves the population. New members change the denominator.
// Only bind two explicitly exhaustive groups and one operation per turn.
function twoGroups(lines:readonly string[]):Projection|undefined{
  const parts=lines.map(q=>q.replace(/[。?]$/,'')
    .replace(/([一二两三四五六七八九])(?=个?(?:人|新人|同学))/g,d=>String(digits.indexOf(d.replace('两','二')))));
  const root=/^(?:(?:一个|某个?)?(?:魔方)?(?:社团|班级|小组|班|队伍))?(?:一共|共有|共|有)?(\d{1,4})个?人(?:参加(?:训练|练习|比赛))?,其中(\d{1,4})个?人(?:用|选|选择)([红黄蓝绿白橙]底|[甲乙AB]组),其余(?:的?人)?都?(?:用|选|选择)([红黄蓝绿白橙]底|[甲乙AB]组)[。;,](.+)$/.exec(parts[0]);
  if(!root||root[3]===root[4]||root[3][1]!==root[4][1]||+root[1]<1||+root[2]>+root[1])return;
  const counts=new Map([[root[3],+root[2]],[root[4],+root[1]-+root[2]]]);
  let result:Projection|undefined;
  for(const [index,line] of parts.entries()){
    let request=index?line:root[5];
    if(index){
      const add=/^(?:另有|又有|新增|又来了?)(\d{1,4})个?(?:新人|人|同学)(?:加入)?,?(?:全部|全|都)(?:是|用|选|选择)(..),(.+)$/.exec(line);
      const move=/^(?:如果|若|把)?(..)(?:的|里)(\d{1,4})个?人(?:改用|改选|转入|转到)(..),(.+)$/.exec(line);
      if(add && counts.has(add[2])){
        counts.set(add[2],counts.get(add[2])!+Number(add[1]));
        request=add[3];
      }else if(move && move[1]!==move[3] && counts.has(move[1]) && counts.has(move[3])){
        if(counts.get(move[1])!<+move[2])return;
        counts.set(move[1],counts.get(move[1])!-Number(move[2]));
        counts.set(move[3],counts.get(move[3])!+Number(move[2]));
        request=move[4];
      }
    }
    const total=counts.get(root[3])!+counts.get(root[4])!;
    request=request.replace(/^(?:按这(?:个)?新条件,|现在|目前)/,'');
    const number=/^(总|..)(?:人数)?(?:是|有)?(?:多少|几)人?$/.exec(request);
    const share=/^(..)占总人数的?几分之几$/.exec(request);
    const view=number?.[1]??share?.[1];
    if(!view || view!=='总'&&!counts.has(view))return;
    const amount=view==='总'?total:counts.get(view)!;
    let a=amount,b=total;
    while(b)[a,b]=[b,a%b];
    const unit=share?'比例':'人';
    result={state:{...Object.fromEntries(counts),total,view,unit},value:share?amount/a+'/'+total/a:amount+' 人。'};
  }
  return result;
}


// Reconstruct the named categories from the questions. An answer containing
// just a number does not identify a category, a puzzle, or a unit.
function pieceTotal(rows:readonly string[]):Projection|undefined{
  if(rows.length<3||rows.length>4||!/^(?:标准|普通)?(?:三阶|3[x×]3)/i.test(rows[0]))return;
  const layer=/([顶底])层/.exec(rows[0])?.[0];
  const count=layer?new Map([['角块',4],['棱块',4],['中心块',1]]):new Map([['角块',8],['棱块',12],['中心块',6]]);
  const scope=(q:string)=>layer?q.replace(layer+'的','').replace(layer,''):q;
  const selected=new Set<string>();
  for(const [index,line] of rows.slice(0,-1).entries()){
    const subject=scope(index?line:line.replace(/^(?:标准|普通)?(?:三阶|3[x×]3)(?:魔方)?(?:在完全复原时|复原后)?的?/i,''));
    if(layer&&index&&!line.includes(layer)&&!/也|那|其中/.test(line))return;
    const m=/^(?:一共)?(?:有?几个)?(?:颜色)?(中心块|角块|棱块)(?:的?数量)?(?:有?几个|有?多少个?)?[?,。]?(?:也?只(?:报|答|给|写)(?:阿拉伯)?数字|数字即可)?[?。]?$/.exec(subject);
    if(!m||selected.has(m[1]))return;
    selected.add(m[1]);
  }
  const query=/^(?:把)?(?:不(?:包括|算|含)(中心块|角块|棱块),?)?(?:上述|前面|这)([两二三23])(?:种|类)(?:块)?(?:合计|相加|加起来|一共|总共)有?(?:几|多少)(?:个|块)[?。]?$/.exec(scope(rows.at(-1)!));
  if(!query)return;
  if(query[1])selected.delete(query[1]);
  if(selected.size!==(/[三3]/.test(query[2])?3:2))return;
  const total=[...selected].reduce((n,k)=>n+count.get(k)!,0);
  return {state:{view:(layer??'整颗')+[...selected].join(','),unit:'块',total},value:total+' 块。'};
}

function minuteOffset(q:string):Projection|undefined{
  const m=/^(?:(?:周|星期)[一二三四五六日天])?(上午|早上|下午|晚上)?(\d{1,2})(?:点(半|[0-5]?\d分?)?|:([0-5]\d)),?(往后推|向后推|推迟|延后|提前|往前推|向前推)(\d{1,4})分钟(?:是|到)?几点[?。]?$/.exec(q);
  if(!m || +m[2]>23 || m[1]&&(+m[2]>12||+m[2]===0) || +m[6]>1440)return;
  const hour=m[1]?+m[2]%12+(/下午|晚上/.test(m[1])?12:0):Number(m[2]);
  if(m[1] && (/晚上/.test(m[1]) && hour<18 || /上午|早上/.test(m[1]) && +m[2]===12))return;
  const start=hour*60+(m[3]==='半'?30:parseInt(m[3]??m[4]??'0',10));
  const delta=(m[5].includes('前')?-1:1)*Number(m[6]);
  const end=(start+delta+1440)%1440;
  const day=Math.floor((start+delta)/1440);
  const value=(day<0?'前一天':day>0?'次日':'')+String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0');
  return {state:{view:'clock',unit:'时刻',start,delta,day},value};
}

// Keep the displayed precision until after applying the penalty and comparing.
// A clock with no fractional part is ambiguous and belongs to another reader.
function elapsedRead([root,...edits]:string[]):Projection|undefined{
  const start=/^(?:我的?|单次)?(?:计时器|秒表)(?:读数|显示|是|为|:){1,3}(\d{1,3}):([0-5]\d)\.(\d{1,3}),?(?:请)?(?:换成|换算成|转换为|折算成)(毫秒|秒)[?。]?$/.exec(root);
  if(!start)return;
  const raw=(Number(start[1])*60+Number(start[2]))*1000+Number(start[3].padEnd(3,'0'));
  let unit=start[4],penalty=0,limit:number|undefined;
  for(const row of edits){
    if(limit!==undefined)return;
    const convert=/^(?:沿用该读数,|那|再)?(?:以|换算成|换成)(毫秒|秒)(?:为单位)?(?:是多少)?[?。]?$/.exec(row);
    if(convert){unit=convert[1];continue;}
    const change=/^(?:如果|若)?(?:判罚|加罚|罚时|罚)(?:加)?(?:两|二|2)秒,?(?:最后|最终)?(?:成绩)?(?:是)?多少(毫秒|秒)[?。]?$/.exec(row);
    if(change&&!penalty){penalty=2000;unit=change[1];continue;}
    const compare=/^(?:那|这样|现在|最终成绩)?(?:会|是否)?超过(\d{1,5})(分钟|秒|毫秒)(?:吗|了吗)?[?。]?$/.exec(row);
    if(!compare)return;
    limit=Number(compare[1])*(compare[2]==='分钟'?60000:compare[2]==='秒'?1000:1);
  }
  const ms=raw+penalty;
  const value=limit===undefined?(unit==='秒'?ms/1000:ms)+' '+unit+'。':
    (ms>limit?'超过':'没有超过')+'。'+ms/1000+' 秒'+(ms===limit?'等于':ms>limit?'大于':'小于')+limit/1000+' 秒。';
  return {state:{view:'elapsed',raw,penalty,unit,ms,...(limit===undefined?{}:{limit})},value};
}

// Membership of the subset can change independently of the class size.
// Reject transfers and incomplete edits instead of guessing the denominator.
function participation([root,...edits]:string[]):Projection|undefined{
  const m=/^(?:一个班|全班|班里|班级)(?:一共|共有|有)?(\d{1,5})人,(\d{1,5})人(?:报名|参加)(?:[一-龥]{1,8}社|活动|比赛)?,占(?:全班|总)(?:人数)?的?(?:百分之几|多少)[?。]?$/.exec(root);
  if(!m||!Number(m[1])||Number(m[2])>Number(m[1]))return;
  const total=Number(m[1]);
  let count=Number(m[2]),format='percent';
  for(const edit of edits){
    const [delta,ask,...extra]=edit.replace(/[?。]$/,'').split(',');
    const add=/^(?:又有|再有|新增|又增加)(\d{1,5}|[一二两三四五六七八九])(?:位|名|人)(?:同班)?(?:同学|学生)?(?:报名|参加)$/.exec(delta);
    const leave=/^(?:之后|后来|随后)?(?:有)?(\d{1,5}|[一二两三四五六七八九])(?:位|名|人)(?:报名的)?(?:同学|学生)?(?:退出|取消报名)$/.exec(delta);
    if(!add&&!leave){
      if(!/^(?:剩下的|目前的|现在的)?报名人数占全班多少,?(?:请)?(?:写成|用)最简分数(?:表示)?[?。]?$/.test(edit))return;
      format='fraction';continue;
    }
    if(extra.length||!ask)return;
    const n=(add??leave)![1].replace('两','二');
    count+=(add?1:-1)*(/^\d+$/.test(n)?Number(n):digits.indexOf(n));
    if(count<0||count>total)return;
    if(/^(?:目前|现在)?报名(?:人数)?(?:还有|有)?(?:几人|多少人)$/.test(ask))format='count';
    else if(/^(?:目前|现在)?报名比例(?:是|为)?多少$/.test(ask))format='percent';
    else return;
  }
  let a=total,b=count;
  while(b)[a,b]=[b,a%b];
  if(format==='percent'&&count*1000000%total)return;
  const value=format==='fraction'?count/a+'/'+(total/a):format==='count'?count+' 人':count*100/total+'%';
  return {state:{view:'participation',unit:'人',total,count,format},value:value+'。'};
}

// Sum complete, priced line items before subtracting from the tendered
// amount. An addition without its opening line is not an order.
function purchaseBalance([root,...rows]:string[]):Projection|undefined{
  if(!rows.length)return;
  const first=/^(?:我)?(?:今天|刚才)?(?:购买|买)了?(\d{1,4})(支|本|盒|个|件|张|袋|瓶|包|套)(?:(?![零一二两三四五六七八九十百千每减折送免])[一-龥]){1,5},每\2(?:售价|价格|单价)?(?:为|是)?(\d{1,4})元[。,](?:结账|合计|总共|一共|实际)(?:应付|要付|要|是)?多少(?:钱|元)[?。]?$/.exec(root);
  if(!first)return;
  const costs=[+first[1]*+first[3]];
  let paid=0,discount=0;
  for(const row of rows){
    if(paid)return;
    const coupon=/^(?:这时|现在|还)?(?:用|使用)了?满(\d{1,5})元?减(\d{1,5})元?的?(?:优惠)?券,(?:现在|实际|最后)?(?:应付|支付|要付)多少(?:元|钱)[?。]?$/.exec(row);
    if(coupon){
      const subtotal=costs.reduce((n,v)=>n+v,0);
      if(discount||!+coupon[2]||subtotal<+coupon[1]||+coupon[2]>=subtotal)return;
      discount=+coupon[2];
      continue;
    }
    const same=/^(?:又|再)?(?:加购|买)了?(\d{1,4})(支|本|盒|个|件|张|袋|瓶|包|套)同款,(?:现在|目前)?(?:账单)?(?:一共|总共|合计)多少(?:元|钱)[?。]?$/.exec(row);
    if(same && !discount && same[2]===first[2] && costs.length===1){
      costs.push(+same[1]*+first[3]);continue;
    }
    const item=/^(?:另加|又买了?|再买了?|再加)(\d{1,4})(?:支|本|盒|个|件|张|袋|瓶|包)单价(?:为|是)?(\d{1,4})元的(?:(?![零一二两三四五六七八九十百千每减折送免])[一-龥]){1,5},(?:按原价)?(?:现在|总共|一共|合计)?(?:要付|要|应付|支付)?多少(?:钱|元)?[?。]?$/.exec(row);
    if(item && !discount){costs.push(+item[1]*+item[2]);continue;}
    const payment=/^(?:最后)?(?:拿|给(?:了)?(?:店员|收银员)?|支付了?|付了?)(?:一张)?(百|一百|\d{1,6})元(?:钞票|现金|纸币)?(?:结账)?,(?:应该|应|要)?(?:找回|找零|找给我)多少(?:元|钱)[?。]?$/.exec(row);
    if(!payment)return;
    paid=payment[1].endsWith('百')?100:Number(payment[1]);
    if(!paid)return;
  }
  const sum=costs.reduce((a,b)=>a+b)-discount;
  if(costs.includes(0)||paid&&paid<sum)return;
  return {state:{view:'purchase',unit:'元',items:costs.join('+'),discount,sum,paid},value:(paid?paid-sum:sum)+' 元。'};
}

export function packagedCount(question:string){
  return question.length<=120 && !!distributedItems([normalize(question)]);
}

// Inventory, withdrawals and allocations have different units. A later
// subset of recipients must reuse the exact allocation, never a prior answer.
function distributedItems(lines:string[]):Projection|undefined{
  if(!lines.length||lines.length>4)return;
  const [initial,debit,distribution,subset]=lines.map(q=>q.replace(/[?。!]$/,''));
  const root=/^(?:我有|共有|一共|有|社团有|我收到|老师有|训练营准备了|刚买了)(\d{1,4})(袋|包|箱|盒)([一-龥]{1,5}),每\2(?:有|装)?(\d{1,5})(枚|张|个|本|支|件),(?:合计|总共|一共)有?(?:几|多少)\5([一-龥]{1,5})?$/.exec(initial);
  if(!root||!+root[1]||!+root[4]||root[6]&&root[6]!==root[3]||/[数少多约几不]/.test(root[3]))return;
  const total=+root[1]*+root[4],unit=root[5];
  if(lines.length===1)return {state:{view:'distribution',unit,total},value:total+' '+unit+'。'};
  const take=/^(?:拿出|取出|抽出|用掉|分出|先留出|抽走)(?:其中的?)?(\d{1,6})(枚|张|个|本|支|件)(?:做演示|作为奖品|备用|留用|不发)?,(?:可以发的|能发出去的|剩下的|没(?:有)?(?:拿出|取出|用掉)的|其余|余下|剩下)(?:还)?(?:有|剩)?(?:几|多少)\2$/.exec(debit);
  if(!take||take[2]!==unit||+take[1]>total)return;
  const remaining=total-Number(take[1]);
  const people=(v:string)=>/^\d+$/.test(v)?Number(v):Number(belowHundred(v));
  let recipients=0,selected=0,value=remaining;
  if(distribution!==undefined){
    const split=/^(?:把|将)?(?:没(?:有)?(?:拿出|取出|用掉)的|其余的?|余下的?|剩下的?|剩余的|可以发的|能发的)([一-龥]{1,5}?)?(?:平均分|均分|平分)给([一二两三四五六七八九十]|\d{1,4})个?人,每个?人(?:分到|拿到|得到)?(?:几|多少)(枚|张|个|本|支|件)$/.exec(distribution);
    if(!split||split[1]&&split[1]!==root[3]||split[3]!==unit)return;
    recipients=people(split[2]);
    if(!recipients||remaining%recipients)return;
    value=remaining/recipients;
  }
  if(subset!==undefined){
    const part=/^按(?:这个|上述|上面的|原来的)分法,([一二两三四五六七八九十]|\d{1,4})个?人[里中]的([一二两三四五六七八九十]|\d{1,4})个?人(?:合计|一共|总共)(?:可以|能)?(?:分到|拿到|得到)(?:几|多少)(枚|张|个|本|支|件)$/.exec(subset);
    const relative=/^(?:这样分|(?:按|照)(?:这个|上述|刚才的|此)分法),其中([一二两三四五六七八九十]|\d{1,4})个?人(?:合计分得|总共分到|合起来有|一共拿到)(?:几|多少)(枚|张|个|本|支|件)$/.exec(subset);
    if(part&&part[3]===unit&&people(part[1])===recipients)selected=people(part[2]);
    else if(relative&&relative[2]===unit)selected=people(relative[1]);
    else return;
    if(!selected||selected>recipients)return;
    value*=selected;
  }
  return {state:{view:'distribution',unit,total,remaining,recipients,selected},value:value+' '+unit+'。'};
}

// Keep the remaining length distinct from each piece and a selected
// subset. Bind the unit at the source and reject fractional cuts that
// would need a rounding policy.
function lengthPartition(lines:readonly string[]):Projection|undefined{
  const numeral=(s:string)=>/^\d+$/.test(s)?Number(s):Number(belowHundred(s));
  const start=/^(?:一[条根段])?长?(\d{1,6})(厘米|毫米|米)的?(?:线|绳子?|丝带|木条|铁丝),?剪[掉去下]([一二两三四五六七八九十]|\d{1,3})分之([一二两三四五六七八九十]|\d{1,3}),?还?剩(?:几|多少)\2[?。]?$/.exec(lines[0]);
  if(!start)return;
  const length=Number(start[1]),unit=start[2],denominator=numeral(start[3]),numerator=numeral(start[4]);
  if(!length||!numerator||numerator>=denominator||length*numerator%denominator)return;
  let remaining=length-length*numerator/denominator,pieces=0,selected=0;
  for(const row of lines.slice(1)){
    if(selected)return;
    const cut=/^再剪[掉去下](\d{1,6})(厘米|毫米|米)后?,?(?:余下长度为|还剩|剩下)(?:几|多少)(?:\2)?[?。]?$/.exec(row);
    if(cut&&!pieces&&cut[2]===unit){
      remaining-=Number(cut[1]);
      if(remaining<=0)return;
      continue;
    }
    const split=/^把(?:余下|剩下|剩余)的?(?:部分)?(?:等分成|平均分成)([一二两三四五六七八九十]|\d{1,4})(段|截|份),每\2(?:多长|(?:长)?(?:几|多少)(厘米|毫米|米))[?。]?$/.exec(row);
    if(split&&!pieces&&(!split[3]||split[3]===unit)){
      pieces=numeral(split[1]);
      if(!pieces||remaining%pieces)return;
      continue;
    }
    const join=/^其中([一二两三四五六七八九十]|\d{1,4})(?:截|段|份)(?:拼在一起|合起来|加起来),?(?:不计损耗,?)?(?:一共|共|合计)?(?:几|多少)(厘米|毫米|米)[?。]?$/.exec(row);
    if(!join||!pieces||join[2]!==unit)return;
    selected=numeral(join[1]);
    if(!selected||selected>pieces)return;
  }
  const value=pieces?remaining/pieces*(selected||1):remaining;
  return {state:{view:'lengthPartition',unit,length,denominator,numerator,remaining,pieces,selected},value:value+' '+unit+'。'};
}

// Daily entries are source quantities. A question about their mean only
// changes the projection. Count distinct dates, never previous answers.
function dailyDurations(lines:readonly string[]):Projection|undefined{
  const seed=/^(?:练习|训练)?前[二两2]天分别(?:复原|练习?|做|完成)了?(\d{1,5})(次|把)?[和、](\d{1,5})(次|把),/.exec(lines[0]);
  if(seed?.[2] && seed[2]!==seed[4])return;
  if(!seed&&!/(?:周|星期)[一二三四五六日天]/.test(lines[0]))return;
  const unit=seed?.[4]??lines[0].match(/(?:周|星期)[一二三四五六日天](?:累计|总共|共)?(?:的|练习?了?|训练了?)?\d+(分钟|次|把)/)?.[1]??'分钟';
  const log=new Map<string,number>();
  const day=(token:string)=>token==='天'?'日':token;
  const count=(word:string)=>Number(word)||digits.indexOf(word.replace('两','二'));
  let result:Projection|undefined;
  for(const [index,line] of lines.entries()){
    let body=line.replace(/星期/g,'周').replace(/[。?]$/,'');
    if(seed){
      if(!index){
        log.set('1',+seed[1]);log.set('2',+seed[3]);
        body=body.slice(seed[0].length);
      }
      const add=/^第([三四五六七3-7])天(?:又|再)?(?:复原|练习?|做|完成)了?(\d{1,5})(次|把),/.exec(body);
      if(add){
        if(!index||count(add[1])!==log.size+1||add[3]!==unit)return;
        log.set(String(log.size+1),+add[2]);body=body.slice(add[0].length);
      }
      if(body.includes(',')||!body.endsWith(unit))return;
    }
    const fields=(index?body:body.replace(/^(?:这周|本周)?(?:训练时间|训练记录|练习魔方|训练)?,?/,'')).split(',');
    // Bind a training-day count before stripping the wording. Unnumbered
    // references cover the active ledger, never an inferred calendar interval.
    const view=fields.pop()!
      .replace(/^统计(?:一下)?/,'')
      .replace(/([两一二三四五六七1-7])(?:个)?(?:训练日|练习日)/g,'$1天')
      .replace(/^(?:合并|按|依照)?(?:刚刚这|前面|上面|上述|前|这连续|这)([一二三四五六七1-7]天)(?:的(?:数据|记录)后?|计算)?/,'这$1')
      .replace(/^这(?:段时间|几天|几日)(?=平均|日均|算下来)/,'')
      .replace(/合起来(?=平均|日均|算下来)/,'').replace(/算下来平均/,"平均").replace(/平均到每天/,"平均每天");
    for(const field of fields){
      const edit=/^(?:把|将)?周([一二三四五六日天])(?:的记录|的次数|的时长)?(?:改为|更正为|改成)(\d{1,4})(分钟|次|把)$/.exec(field);
      if(edit){
        const key=day(edit[1]);
        if(!index||!log.has(key)||edit[3]!==unit||+edit[2]>1440)return;
        log.set(key,+edit[2]);continue;
      }
      const row=/^(加上|再加|算上)?周([一二三四五六日天])(又)?(?:累计|总共|共)?(?:的|练习?了?|训练了?)?(\d{1,4})(分钟|次|把)$/.exec(field);
      if(!row||row[5]!==unit||index>0&&!row[1]&&!row[3]||log.has(day(row[2]))||Number(row[4])>1440)return;
      log.set(day(row[2]),Number(row[4]));
    }
    if(log.size<2)return;
    const total=[...log.values()].reduce((a,b)=>a+b,0);
    const scope=/^(?:之前|这)?([两一二三四五六七1-7])天/.exec(view);
    if(scope&&count(scope[1])!==log.size)return;
    const operation=view.slice(scope?.[0].length??0);
    if(!seed&&!operation.endsWith(unit)&&!(unit==='分钟'&&/分钟(?:练习|训练)$|多长时间$|多久$/.test(operation)))return;
    const diff=seed?/^第([一二三四五六七1-7])天比这([两一二三四五六七1-7])天的(?:日均|平均)(?:次数|把数|值)?(多|少)(?:几|多少)(?:次|把)$/.exec(operation):
      /^周([一二三四五六日天])比(?:这|前面|上述|那)?(?:([两一二三四五六七1-7])天的?|段时间的|几[日天]的|刚才算的)(?:日均值?|平均(?:每天|每日|数|值|时长)?|每[天日]的?平均值)(多|少)(?:练了?)?(?:多少|几)(?:分钟|次|把)$/.exec(operation);
    let value=total,metric='sum';
    if(diff){
      const actual=log.get(seed?String(count(diff[1])):day(diff[1]));
      if(actual===undefined||diff[2]&&count(diff[2])!==log.size)return;
      value=(actual-total/log.size)*(diff[3]==='多'?1:-1);
      if(value<0)return;
      metric='difference';
    }else if(seed?/^(?:平均每一?天|日均|平均)(?:复原|做|练习?)?了?(?:多少|几)(?:次|把)$/.test(operation):
      /^(?:平均(?:每?一?天)?|日均)(?:用|练习?|训练|有)?了?(?:多少|几)(?:分钟|次|把)(?:练习|训练)?$/.test(operation)){
      value=total/log.size;
      metric='mean';
    }else if(seed?!/^(?:一共|共计|合计|累计|总共)(?:复原|练习?|做)?了?(?:多少|几)(?:次|把)$/.test(operation):
      !/^(?:合起来|加起来|合计|共计|累计|总共|总时长|一共)(?:练了?|是|为)?(?:(?:多少|几)(?:分钟|次|把)|多长时间|多久)$/.test(operation))return;
    if(!Number.isInteger(value))return;
    result={state:{view:seed?'dailyCounts':'dailyDurations',unit,metric,total,days:log.size,...Object.fromEntries(log)},value:value+' '+unit+'。'};
  }
  return result;
}
