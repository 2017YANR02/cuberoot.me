import {allocationProjection} from './site_assistant_partition_budget.js';
import {versionedProjection} from './site_assistant_versions.js';
import {progressProjection,readingProjection,costProjection,cycleProjection,splitDuration} from './site_assistant_operand_ledger.js';
import {quantityState} from './site_assistant_quantity_state.js';
import {resourceProjection} from './site_assistant_resources.js';
import {projectMeasures} from './site_assistant_projections.js';
import {balances,occupancy,rateChanges,shareState,stockJournal} from './site_assistant_balances.js';
import type {TurnDecision} from './site_assistant_decision.js';

// Rebuild observable quantities from the active user branch. Units are
// separate from roles: a duration and the interval between repetitions can
// both use minutes. A projection never updates any of the input quantities.
type Amounts=Record<string,number>;
type Change={slot:string,operation:'set'|'add',amount:number};
type View='count-and-free'|'quotient'|'start'|'active'|'count'|'last'|'balanced'|'free'|'elapsed'|'end';
type State={values:Amounts,view:View,unit?:string,remainderUnit?:string};
type Rule={
  start:(q:string)=>State|undefined;
  update:(q:string,state:State)=>{changes:Change[],view:View}|undefined;
  project:(state:State)=>string|undefined;
};
const set=(slot:string,amount:number):Change=>({slot,amount,operation:'set'});
const add=(slot:string,amount:number):Change=>({slot,amount,operation:'add'});
const minutes=/(\d+)分钟/;
const interval=/之间停|暂停|休|课间|幕间|节间|间隔|间歇|中场|间隙|换场|换台/;
const elapsed=/时长|历时|总计|总分钟|共用|总共|共占|一共|多少分钟|几分钟|持续多久/;
const clock=/([01]?\d|2[0-3]):([0-5]\d)/;
const unit=/(\d+)(?:节|段|幕|轮|场|次|组|个节目|个环节)/;
const more=/再增|增加|多[出用加讲演花跑]|加[上了长时]?|延长|追加|补[上充]|新增|再来/;
const less=/少做|少用|减少|减少了|缩短|减掉|提前/;
const delta=(s:string)=>/改(?:为|成|至)|变[成为]|到\d|为\d|缩至|调到|调整至|实际|更正/.test(s)?0:less.test(s)?-1:more.test(s)?1:0;
const repeated:Rule={
  start(q){
    const at=clock.exec(q),n=unit.exec(q);
    const parts=[...q.matchAll(/(\d+)分钟/g)];
    if(!at || !n || parts.length!==2 || !interval.test(q) || !/每|各|一[节段场]/.test(q) ||
        !/几点|结束|何时|散场|多长|多少分钟|几分钟/.test(q))return;
    const head=q.slice(0,parts[0].index);
    const gap=q.slice(parts[0].index!+parts[0][0].length,parts[1].index);
    if(interval.test(head)||!interval.test(gap)||!Number(n[1]) || /开始前|结束后|最后也|末尾|不含|不计|除去/.test(q))return;
    const specified=/(\d+)次/.exec(gap);
    if(specified && +specified[1]!==+n[1]-1)return;
    if(q.replace(clock,'').replace(/(?:相邻)?2[节段场]之间|相邻2[节段场]/,'').match(/\d+/g)?.length!==(specified?4:3))return;
    return {values:{start:+at[1]*60+Number(at[2]),count:+n[1],duration:+parts[0][1],interval:+parts[1][1],extra:0},
      view:elapsed.test(q)&&!/几点|何时/.test(q)?'elapsed':'end'};
  },
  update(q,s){
    if(!/\d/.test(q.replace(/\d段休息/,'')) && /(?:不计|不含|去掉|扣除|不算).{0,6}(?:休息|幕间|课间|间隔)|只算.{0,5}(?:演出|表演|活动|影片|上课)/.test(q) && !/几点|时刻|结束时间/.test(q))return {changes:[],view:'active' as const};
    const view=elapsed.test(q)&&!/几点|何时|时刻|报到|结束时间|散场时间|到达时间/.test(q)?'elapsed':
      /几点|何时|时刻|结束|下课|散场/.test(q)?'end':s.view;
    if(/休息时间|开始时间|相比|相差|早了|晚了|不算|不计|不含|去掉|总共有几|多少次|多少节|取消|为什么/.test(q))return;
    const at=clock.exec(q);
    if(at && q.replace(clock,'').replace(/相邻2[节段场]/,'').match(/\d/))return;
    if(at && /结束|收工|散场|下课/.test(q) && /几点(?:开始|开工|开场)|开始时刻/.test(q) && !/提前|延迟|跨天/.test(q)){
      const v=s.values;
      const start=Number(at[1])*60+Number(at[2])-(v.duration*v.count+(v.count-1)*v.interval+v.extra);
      if(start<0)return;
      return {changes:[set('start',start)],view:'start'};
    }
    if(at && /开始|开场/.test(q))return {changes:[set('start',+at[1]*60+Number(at[2]))],view};
    const m=minutes.exec(q);
    if(m){
      if(/\d/.test(q.replace(minutes,'').replace(/每1(?=[段幕节场轮组])/,'每').replace(/第\d+|最后1个?/,'')))return;
      const change=delta(q);
      const single=/(?:第[一二三四五六七八九\d]+|最后[一1]?|首|末)(?:个)?(?:节|段|幕|轮|场|次|组|节目|环节)/.test(q);
      if(single && (!change || interval.test(q)))return;
      const role=single?'extra':interval.test(q)?'interval':/每1?[段幕节场轮组]|各[用讲]|节长/.test(q)?'duration':undefined;
      if(!role)return;
      return {view,changes:[change?add(role,change*Number(m[1])):set(role,Number(m[1]))]};
    }
    const n=unit.exec(q);
    if(n && Number(n[1])>0 && !/第\d|几次/.test(q)){
      const change=delta(q);
      return {view,changes:[change?add('count',change*Number(n[1])):set('count',+n[1])]};
    }
    if(!/\d/.test(q) && elapsed.test(q))return {view,changes:[]};
  },
  project({values:v,view}){
    if(v.count<1 || v.duration<1 || v.interval<0)return;
    const duration=v.count*v.duration+(v.count-1)*v.interval+v.extra;
    if(duration<=0 || duration>=1440)return;
    if(view==='start')return String(Math.floor(v.start/60)).padStart(2,'0')+':'+String(v.start%60).padStart(2,'0');
    if(view==='active')return String(v.count*v.duration+v.extra)+'分钟';
    if(view==='elapsed')return String(duration)+'分钟';
    return (v.start+duration>=1440?'次日':'')+String(Math.floor((v.start+duration)/60)%24).padStart(2,'0')+':'+String((v.start+duration)%60).padStart(2,'0');
  }
};

const capacity=/(?:每|一)([\u4e00-\u9fa5]{1,3}?)(?:只能|摆|最多|上限|可装|装|容纳|能装|可放|能放|放|坐|可坐|至多|不超过|可容纳)*(\d+)/;
const free=/补到满|装满.{0,9}(?:还要|还需|缺|差)|空位|空间|还差|差.{0,4}才满|还能|余位|空着|补.{0,8}满|需要补多少/;
const packing:Rule={
  start(q){
    // Identifiers and offsets are not counts. An aggregate declaration
    // cannot establish a per-container rate by matching 一 + noun alone.
    if(/编号|序号|号码|起始|起点|从\d+到|第\d+|标号/.test(q))return;
    // Separate amounts held by different containers are additive.
    // Do not interpret the first measurement as a uniform capacity.
    if(/(?:另[一1]|另[外有]|加起来|合计|总共|一共).{0,18}(?:几|多少)(?:毫升|升|千克|公斤|克|米|毫米|厘米)/.test(q))return;
    const cap=capacity.exec(q);
    // Division yields containers only if the supplied total is in items.
    // Never divide a number of containers by their per-container capacity.
    if(cap && /\d+个?([一-龥])/.exec(q.slice(0,cap.index))?.[1]===cap[1])return;
    if(cap && /共|合计|总计|已有|有|累计|总数/.test(cap[1]))return;
    if(cap && /^[箱盒袋筐桶包]$/.test(cap[1]) && /装满|满[箱盒袋筐桶包]/.test(q) &&
       /散的|零散|余下|剩余|还剩|余数/.test(q) && !/空位|补满|缺|至少|差几|不满|价格|元/.test(q)){
      const qty=/^(?:[一-龥]{0,10})?(\d+)([件本条颗块支只张个枚瓶])/.exec(q);
      if(qty && q.match(/\d+/g)?.length===2 && Number(cap[2])>0 && q.indexOf(qty[1])<cap.index)
        return {values:{total:Number(qty[1]),capacity:Number(cap[2])},view:'quotient',unit:cap[1]+qty[2]};
    }
    if(/(?:坐满|装满|满组|满箱|满盒).{0,6}(?:多少|几)|(?:散的|余下|剩余|零散|余数).{0,4}(?:多少|几)/.test(q))return;
    if(!cap || !/箱|盒|辆|行|排|组|叠|袋|包|车|筐|瓶|桶|页|桌|层|架|班|盘/.test(cap[1]) ||
       !/几|多少|最少|至少/.test(q) || /乘|每人|只坐满|只装满|最多装满|只算满|分钟|单价|元|少于|免费|正好|剩下|已经|拿走|用掉|卖掉|分掉|还留|送出|发出/.test(q))return;
    const values=q.match(/\d+/g);
    if(values?.length!==2 || !Number(cap[2]))return;
    const rest=q.slice(0,cap.index)+q.slice(cap.index+cap[0].length);
    const total=rest.match(/\d+/)?.[0];
    if(!total || /还有|已经|至少要装满|每[^，,。]{0,5}\d+/.test(rest))return;
    // A quantity plus a complement is a two-field projection.
    // Do not let a scalar solver silently consume half the request.
    const spare=/(?:还剩|空余|剩余|多出|多买|富余|多了)(?:下|出|了)?(?:多少|几)([件本条颗块支只张个枚瓶人位座])/.exec(rest);
    if(spare){
      if(!/(?:至少|最少|需要|要买|要用)/.test(rest) || !rest.includes(cap[1]) ||
         !rest.includes(total+spare[1]) || /满|另外|费用|价格|解释|原因|只给|只要/.test(q))return;
      return {values:{total:+total,capacity:+cap[2]},unit:cap[1],remainderUnit:spare[1],view:'count-and-free'};
    }
    if(/还剩|剩几|够不够|多出|多买|余下/.test(rest))return;
    return {values:{total:+total,capacity:+cap[2]},unit:/车/.test(cap[1])?'辆车':/^[箱盒袋桌排]$/.test(cap[1])?cap[1]:'组',view:free.test(q)?'free':'count'};
  },
  update(q){
    if(/最多能|剩下多少|多少钱|第\d|相差|多少个满|余数/.test(q))return;
    const view=/几(?:箱|盒|辆|组|车|排|袋|桌).{0,6}空(?:余|位|着)/.test(q)?'count-and-free':free.test(q)?'free':'count';
    if(/装了多少/.test(q) && !/(?:末|最后(?:一|这|那)?)[组箱辆排盒袋桌桶筐车瓶包]/.test(q))return;
    if(/退回|重新分|另外|增加了?多少|减少了?多少|没增加|不增加|不减少/.test(q))return;
    // An unchanged limit is a constraint, never the target of a debit.
    const incoming=/(?:再加|追加|新增)([1-9]\d{0,4}|[一二两三四五六七八九十])(?:个|块|本|张|人|位|件|台|把|只|支)/.exec(q);
    if(incoming && /(?:这个|相同|原来|同样的)容量|容量不变/.test(q) && !/不再加|每|减少|不够|\d/.test(q.replace(incoming[0],''))){
      const credit=Number(incoming[1])||'零一二三四五六七八九十'.indexOf(incoming[1].replace('两','二'));
      return {changes:[add('total',credit)],view};
    }
    const excluded=/^(?:其中|有)?([1-9]\d{0,4}|[一二两三四五六七八九十])(?:个|块|本|张|人|位|件|台|把|只|支)(?:不带|不去|不装|不运|不参加|请假|缺席)(?:了)?[,。]?(?:(?:不改(?:装箱)?(?:上限|容量)|(?:容量|上限)不变)[,。]?)?(?:还|现在|最少|至少|还最少)*(?:要|需|需要|用)?几(?:箱|盒|辆|组|车|排|袋|桌)[?。]?$/.exec(q);
    if(excluded){
      const debit=Number(excluded[1])||'零一二三四五六七八九十'.indexOf(excluded[1].replace('两','二'));
      return {changes:[add('total',-debit)],view:'count'};
    }
    if(/[一二两三四五六七八九十](?:个|件|块|台|人|本|支|张)(?:不带|不装|不去|不运|不参加)/.test(q))return;
    const matches=q.replace(/最后1组/g,'最后一组').match(/\d+/g)??[];
    if(!matches.length && /(?:末|最后(?:一|这|那)?)(?:个)?[组箱辆排盒袋桌桶筐车瓶包盘]/.test(q) &&
      /实际|实装|里面|放了|装有|装了|坐了|有几个/.test(q) && !free.test(q) && !/最多|平均|尽量|取出|拿走|倒出|多于|少于/.test(q))
      return {changes:[],view:'last'};
    if(!matches.length && /最后[这那一1][组箱辆排盒袋桌]/.test(q) && /前.{0,8}满/.test(q) && !free.test(q))
      return {changes:[],view:'last'};
    if(!matches.length && /每组人数|每组.{0,6}人|人数|这些组/.test(q) && /尽量.{0,4}一样多|尽量相同|尽可能平均|均衡|尽量平均|尽量均匀|尽量均分/.test(q))
      return {changes:[],view:'balanced'};
    if(!matches.length && (free.test(q)||/几[箱盒辆叠袋包车筐]|还要多少/.test(q)))return {changes:[],view};
    if(matches.length!==1)return;
    const amount=Number(matches[0]);
    if(/每|容量|上限/.test(q) && /(?:增[加大]|减[少小]|提高|降低|扩[充容]|缩小)(?:到|至|为)\d/.test(q) &&
      !/没|不|假设不|比较|原来|增加了多少|减少了多少/.test(q) && amount>0)
      return {changes:[set('capacity',amount)],view};
    if((/每|容量|上限/.test(q)||capacity.test(q) && /一(?:车|组|桌|箱)(?:最多|至多|能装|可坐)/.test(q)) && !/增加|减少|多装|少装|预留|留出|腾出|占用/.test(q))return {changes:[set('capacity',amount)],view};
    if(/又|再添|补进|新[增加]|追加|再多印/.test(q) && !/装满|多用|容量|售出|减少|拿走|卖|送出|丢|去掉/.test(q))return {changes:[add('total',amount)],view};
  },
  project({values:{total,capacity},view,unit,remainderUnit}){
    if(capacity<=0 || total<0)return;
    if(view==='count-and-free'){
      const groups=Math.ceil(total/capacity);
      if(remainderUnit)return '需要 '+groups+' '+unit+'，余量 '+(groups*capacity-total)+' '+remainderUnit+'。';
      return '需要 '+groups+' '+unit+'，空余 '+(groups*capacity-total)+' 个位置。';
    }
    if(view==='quotient' && unit)return '装满 '+Math.floor(total/capacity)+' '+unit[0]+'，剩余 '+total%capacity+' '+unit[1]+'。';
    if(view==='last' && total>0)return String(total%capacity || capacity);
    if(view==='balanced' && total>0){
      const groups=Math.ceil(total/capacity),small=Math.floor(total/groups),larger=total%groups;
      return (larger?larger+' '+unit+'各 '+(small+1)+' 人，':'')+(groups-larger)+' '+unit+'各 '+small+' 人。';
    }
    return String(view==='count'?Math.ceil(total/capacity):(capacity-total%capacity)%capacity);
  }
};

// Fixed offsets are durations. Subtract them on an unwrapped timeline
// and apply modulo only once, after calculating the day displacement.
export function localClock(requests:string[]){
  if(!requests.length || requests.length>9)return;
  const cities=/[甲乙丙丁ABCD]城/.test(requests[0]);
  if(cities && requests.some(q=>/[甲乙丙丁ABCD]地/.test(q)))return;
  const turns=requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')
    .replace(/([甲乙丙丁ABCD])城/g,'$1地')
    .replace(/(比[甲乙丙丁ABCD]地)(早|晚)(?=\d)/,(_,prefix:string,relation:string)=>prefix+(relation==='早'?'快':'慢'))
    .replace(/^同时(?=[甲乙丙丁ABCD]地)/,'同一时刻')
    .replace(/地呢,日期也写上[。?]?$/,'地呢')
    .replace(/^(?:由此|从此|再)?往前推/,'往前推')
    .replace(/推半小时/,'推30分钟'));
  const [source,...changes]=turns;
  if(turns.some(q=>q.length>115 || /实时|现在几点|时区|夏令|UTC|日期|换算过程|原因|仅|只|不要|另外|比较|分别|列出|步骤|推导|解释|同时|几个小时|多久|休息|提前|倒计时|小数|\d\.\d/.test(q)))return;
  const day=1440;
  const weekday='一二三四五六日';
  const format=(minutes:number)=>{
    const t=(minutes%day+day)%day;
    return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
  };
  const offsetPattern=/^([甲乙丙丁ABCD])地(?:的)?(?:时钟|时间)?(?:固定)?比([甲乙丙丁ABCD])地(?:的)?(?:时钟|时间)?(快|慢)(\d{1,2})(小时|分钟),([甲乙丙丁ABCD])地(?:时间)?(?:是|为)?(?:周|星期)([一二三四五六日天])([01]?\d|2[0-3]):([0-5]\d)(?:时|的时候)?,?([甲乙丙丁ABCD])地(?:的)?(?:是|为|时间|这时|此时|什么|几点|时候|星期几?|周几|时刻|和|多少|报|哪天|[?。])+$/;
  const m=offsetPattern.exec(source);
  if(m){
    const [,left,right,relation,amount,unit,anchor,d,h,min,first]=m;
    if(left===right)return;
    const difference=(relation==='快'?1:-1)*Number(amount)*(unit==='小时'?60:1);
    if(Math.abs(difference)>day)return;
    const offsets=new Map([[left,difference],[right,0]]);
    if(!offsets.has(anchor)||!offsets.has(first))return;
    let t=weekday.indexOf(d==='天'?'日':d)*day+Number(h)*60+Number(min)-offsets.get(anchor)!;
    let target=first;
    let previous=t+offsets.get(first)!,elapsed=0,zoneShift=0;
    for(const q of changes){
      const edit=/^(?:(?:再|又)?(?:等|过|等了|经过|过去|过了|往后推|往前推|往后走)(\d{1,4})(分钟|小时)|同一时刻|这时|此时|同一时间)(?:,|。)?(?:这回|改|换算成|换成|换|报|请|再|给|看|为){0,5}([甲乙丙丁ABCD])地(?:的|星期|几|和|时间|钟点|时刻|现在|当时|点|呢|是什么|[。?])*$/u.exec(q);
      if(!edit || !offsets.has(edit[3]))return;
      previous=t+offsets.get(target)!;
      elapsed=(q.startsWith('往前推')?-1:1)*Number(edit[1]??0)*(edit[2]==='小时'?60:1);
      zoneShift=offsets.get(edit[3])!-offsets.get(target)!;
      t+=elapsed;
      target=edit[3];
    }
    const local=t+offsets.get(target)!;
    return {value:target+(cities?'城周':'地周')+weekday[(Math.floor(local/day)%7+7)%7]+format(local),
      state:{anchor,target,difference,localMinutes:local,previous,elapsed,zoneShift}};
  }
  if(changes.length || /[+-]\d|每|开始前|倒推|已经|还有|原定|还剩|缩短|延长|提前|剩余|相差|间歇|之前|不算|不计|休眠|每隔|加上|多次|时差|快了|慢了/.test(source) || !/跨天|跨日|过午夜/.test(source) || !/开始|开机|开场|出发|启程|开工|上课/.test(source) ||
    !/结束|散场|抵达|到达|下课|完工|几点完/.test(source) ||
    /周|星期|年|月|半|暂停|延迟|间隔|之前|小时|秒|每|不含|最少|最多|最早|最晚|至少|大约|可能|预计|[上下]午/.test(source))return;
  const start=clock.exec(source),span=minutes.exec(source);
  if(!start || !span || /\d/.test(source.replace(clock,'').replace(minutes,'')) ||
     Number(span[1])>day || start.index>span.index)return;
  const origin=Number(start[1])*60+Number(start[2]),elapsed=Number(span[1]);
  const finish=origin+elapsed;
  return {value:(finish>=day?'会跨天，次日':'不会跨天，当天')+format(finish)+'。',state:{origin,elapsed,finish}};
}

// A complete product has two different units and an explicit requested
// dimension. Unmodelled exceptions must not be silently discarded.
// A replacement in a completely observed binary sample preserves its
// denominator. A new trial, an unknown outcome or a different population
// is not a replacement. Only emit exact percentages in this projection.
export function sampleRevision(initial:string,question:string){
  const clean=(s:string)=>s.normalize('NFKC').replace(/[\s,。?]/g,'');
  const count=(n:string)=>Number(n)||'零一二三四五六七八九十'.indexOf(n.replace('两','二'));
  const [observed,...qualifiers]=initial.split(/[，,。；;？?]/).filter(Boolean);
  // The previous user may ask about prediction. Only the explicitly
  // observed outcomes are operands. Never assume success for missing data.
  if(!observed || qualifiers.some((clause,index)=> !/^(?:能|可|会|是否|说明|意味着)/.test(clause)
    && !(index===0 && /^(?:全部|全|都)(?:成功|失败)/.test(clause))))return;
  const source=/^(?:全部|全|都)(?:成功|失败)/.test(qualifiers[0]??'') ? observed+qualifiers[0] : observed;
  const base=/^(?:我|这|一组|本组|练习|试验|训练|测试|共|只|有|做了|练了)*([1-9]\d{0,3}|[一二两三四五六七八九十])次(?:全部|全|都)(成功|失败)(?:了)?(?:(?:能|可以|说明|是否|意味着|会)(?![^\n]*(?:换成|又|改|加|扣|减|[\d一二三四五六七八九十]+次)).*)?$/.exec(clean(source));
  const edit=/^(?:现在|改|把|将|结果|这组|其中)*(?:改成|换成|改为|修正为|更正为)(?:有|仅有|只有)?([1-9]\d{0,3}|[一二两三四五六七八九十])次(失败|成功)(?:了)?(?:现在|这组|的|样本|求|算|计算)*(成功|失败)率(?:是多少|多少|呢)?$/.exec(clean(question));
  if(!base||!edit || base[2]===edit[2])return;
  const total=count(base[1]),changed=count(edit[1]);
  if(changed>total)return;
  const hits=edit[2]===edit[3]?changed:total-changed;
  if(hits*100%total!==0)return;
  return {state:{total,changed,outcome:edit[2],measure:edit[3],hits},
    answer:'样本'+edit[3]+'率为 '+hits+'/'+total+' = '+(hits*100/total)+'%。'};
}

export function countProduct(q:string){
  // Bind the container noun on both sides of the rate. Require an explicit
  // target unit and consume the entire utterance to exclude residual clauses.
  const normalized=q.normalize('NFKC').replace(/\s/g,'')
    .replace(/^(?:现在|这次|目前|这回)(?:改成|改为|换成|变为|是|为)(?=我?(?:每|一))/,'');
  // Repetition rates bind an action as well as units. Do not generalise
  // "sessions x people" into a count of unique people.
  const repetitions=/^(?:现在|换为|换成|改为|改成|这次)?我?(?:每|一)(天|次|周|轮|组|节|趟|小时|分钟)(练习|练|完成|做|打乱|还原|重复|跳|跑|读|写)(\d{1,6})(组|把|次|轮|遍|题|圈|页|个|步),(?:连续|一(?:天|周|月|年|小时))?(?:一共|总共|共|合计)?(?:练|做|持续|进行)?(\d{1,6})\1,?(?:一共|总共|共|总计|合计|加起来)(?:有|\2)?(?:多少|几)\4[?。]?$/.exec(normalized);
  if(repetitions && repetitions[1]!==repetitions[4]){
    const [,unit,action,size,item,groups]=repetitions;
    return {value:String(Number(groups)*Number(size)),state:{groups:Number(groups),unit,size:Number(size),item,action,expression:'groups*size'}};
  }
  const rate=/^(?:现在|换为|改为|改成|这次)?我?(?:每|一)个?(小组|组|班级|班|队伍|队|箱|盒|袋|包|排|桌|车|本|页|层|架|盘)(?:装满|装有|有|装|含|放)?(\d{1,6})(张|名学生|人|本|件|条|颗|支|只|枚|个[一-龥]{0,4}|瓶|袋|块|台|辆|箱|盒|页),?(?:一共|总共|共|合计)?(?:有|买了|装满|准备了)?(\d{1,6})个?\1,?(?:一共|总共|共|合计|加起来)(?:有|是)?(?:多少|几)\3[?。]?$/.exec(normalized);
  if(rate && rate[1]!==rate[3] && !/剩|不足|短缺|最多|空|坏|少了|不满|除去|只有|减|多余/.test(rate[3])){
    const [,unit,size,item,groups]=rate;
    return {value:String(Number(groups)*Number(size)),state:{groups:Number(groups),unit,size:Number(size),item,expression:'groups*size'}};
  }
  const match=/^(?:一共|原有|现有|有|共)?(\d{1,6})个?([箱盒辆行排组叠袋包车筐瓶桶页桌层架班盘])[一-龥]{0,5}[，, ]?每\2(?:装满|装有|有|装|含)?(\d{1,6})([张名本件条颗支人只枚个瓶袋块台辆箱盒])[，, ]?(?:现在|原来)?(?:一共|总共|共|合计|加起来)?(?:有|可以装|可装|能装)?(?:多少|几)\4[？?。]?$/.exec(normalized);
  if(!match || match[2]===match[4] || /剩|不足|短缺|最多|空|坏|少了|不满|除去|只有|减|多余/.test(q))return;
  const [,groups,unit,size,item]=match;
  return {value:String(Number(groups)*Number(size)),state:{groups:Number(groups),unit,size:Number(size),item,expression:'groups*size'}};
}
export function replayMeasures(d:TurnDecision){
  if(d.requests.length===1){
    const product=countProduct(d.requests[0]);
    if(product)return product;
  }
  const projection=allocationProjection(d.requests)??versionedProjection(d.requests)??localClock(d.requests)??itinerary(d.requests.map(q=>q.normalize("NFKC").replace(/\s/g,"")))??rankedRows(d.requests)??progressProjection(d.requests)??readingProjection(d.requests)??costProjection(d.requests)??cycleProjection(d.requests)??splitDuration(d.requests)??d.partition??stockJournal(d.requests)??equalGroups(d.requests)??projectMeasures(d.requests)??shareState(d.requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')));
  if(projection)return projection;
  if(!d.quantitative || !d.selfContained || !d.requests.length)return;
  const intervalResult=quantityState(d.requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')))??intervalProjection(d.requests)??resourceProjection(d.requests);
  if(intervalResult)return intervalResult;
  if(d.requests.every(q=>q.length<=100 && !/过程|列式|算式|单位|只要数字|翻译|英文|解释|步骤/.test(q))){
    const added=additiveProgress(d.requests);
    if(added)return added;
    const rates=rateChanges(d.requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')));
    if(rates)return rates;
  }
  if(d.requests.every(q=>q.length<=120 && !/[a-z.％%]|步骤|思路|过程|算式|还要|另外/i.test(q))){
    const balance=balances(d.requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')));
    if(balance)return balance;
  }
  if(d.requests.some(q=>q.length>130 ||
    /(?:[一二三四五六七八九]十|十[一二三四五六七八九])|\d{8}|负数|多长时间|(?:以及|并且|分别|还要给|再给)|翻译|英文/.test(q) ||
    /[.]\d|小数|百分|%|日期|解释|写出|步骤|思路|列式|多少个满|还剩几件|不要算|吗.{1,10}还|几箱装满|至少能装|不够装|详|原因|为什么|分别|过程|折扣|最多可坐多少|[A-Za-z]/.test(q)))return;
  const turns=d.requests.map(q=>q.normalize('NFKC').replace(/\s/g,''));
  const pair=occupancy(turns)??transfer(turns)??equalShare(turns)??signedPair(turns)??allocation(turns)??weightedCounts(turns);
  if(pair)return pair;
  if(d.requests.some(q=>/小时|秒/.test(q)))return;
  const normalized=d.requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')
    .replace(/[一二两三四五六七八九十](?=节|段|幕|轮|场|次|组|个节目|个环节|分钟)/g,
      n=>String(n==='两'?2:'零一二三四五六七八九十'.indexOf(n))));
  for(const rule of [repeated,packing]){
    const state=rule.start(normalized[0]);
    if(!state)continue;
    for(const q of normalized.slice(1)){
      if(state.remainderUnit)return;
      const step=rule.update(q,state);
      if(!step)return;
      for(const op of step.changes)state.values[op.slot]=op.operation==='add'?state.values[op.slot]+op.amount:op.amount;
      state.view=step.view;
    }
    const value=rule.project(state);
    if(!value)return;
    const expression=state.view==='count-and-free'?'groups=ceil(total/capacity), free=groups*capacity-total':state.view==='count'?'ceil(total/capacity)':state.view==='last'?'total%capacity || capacity':
      state.view==='balanced'?'distribute total evenly across ceil(total/capacity) groups':'(capacity-total%capacity)%capacity';
    const projection=rule===packing?{...state,expression}:state;
    return {state:projection,value:/只.{0,4}(?:数字|整数|数值)/.test(normalized.at(-1)!)?value.replace(/分钟$/,''):value};
  }
}

// Two named observations. A presentation permutation never changes the
// subtraction operands. Resolve both labels before accepting a delta.
function signedPair(turns:string[]){
  const seed=turns[0];
  if(!/减/.test(seed)||/绝对|倍|比例|加上|合计|平均|分别/.test(seed))return;
  const match=/([\p{Script=Han}]{1,8})减([\p{Script=Han}]{1,6})/u.exec(seed);
  const data=[...seed.matchAll(/(\d+(?:\.\d+)?)(公里|千米|分钟|小时|秒|米|分|元|个|件|本|克|千克|张|支|箱|人|次|台)/g)];
  if(!match||seed.match(/\d+/g)?.length!==2||data.length!==2||data[0][2]!==data[1][2])return;
  const context=[seed.slice(0,data[0].index),seed.slice(data[0].index!+data[0][0].length,data[1].index)];
  const label=(s:string,left:boolean)=>{
    for(let n=Math.min(6,s.length);n>=1;n--){
      const word=left?s.slice(-n):s.slice(0,n);
      const found=context.map(t=>t.includes(word));
      if(found[0]!==found[1] && !/按|用|算|的|和|再|请|比|求/.test(word))return {name:word,index:found[0]?0:1};
    }
  };
  const l=label(match[1],true),r=label(match[2],false);
  if(!l||!r||l.index===r.index)return;
  const values=[Number(data[l.index][1]),Number(data[r.index][1])];
  const unit=data[0][2];
  let direction=1,order=l.index===0?1:-1;
  const labels=[l.name,r.name];
  const operands=()=>{
    const [i,j]=direction===1?[0,1]:[1,0];
    return {from:labels[i],a:values[i],subtract:labels[j],b:values[j]};
  };
  let previous:ReturnType<typeof operands>|undefined;
  for(const q of turns.slice(1)){
    previous=operands();
    const a=q.indexOf(l.name),b=q.indexOf(r.name);
    const first=a>=0&&(b<0||a<b)?1:b>=0?-1:0;
    const nums=q.match(/\d+(?:\.\d+)?/g)??[];
    if(nums.length>1||/绝对|比例|乘|除|相加|平均|倍|同时|原来|恢复/.test(q))return;
    if(nums.length){
      if(!first||a>=0&&b>=0||!q.includes(unit)||/不再|不要|没有|原本/.test(q))return;
      if(/卖|售|送|掉|退|走了|损失|用掉|付出|领走/.test(q))return;
      const index=first===1?0:1;
      const sign=/改为|变为|到|缩至|改成/.test(q)?0:/缩短|(?<!多)少|减少|减去|扣|降/.test(q)?-1:/增加|加|补|增|延长|多|又/.test(q)?1:0;
      if(sign)values[index]+=sign*Number(nums[0]);
      else if(/改为|变为|实际|改成/.test(q))values[index]=Number(nums[0]);
      else return;
    }
    const show=/展示|摆|位置|排在|排前|放前|写前|写第一|放第一|先列|换行|行序/.test(q);
    const keep=/不动|不[要]?换|保持|不变|照旧|沿用|仍按|还按|原方向|维持|继续按/.test(q);
    if(show)order=first||-order;
    const explicit=q.includes(l.name+'减'+r.name)?1:q.includes(r.name+'减'+l.name)?-1:0;
    if(explicit && !/不(?:要|再)|改掉/.test(q))direction=explicit;
    else if(!keep && /反过来|反向|相反|颠倒|反转|倒过来|换个方向/.test(q) && /方向|减|算|差/.test(q))direction*=-1;
    else if(!keep && !nums.length)return;
  }
  if(values.some(v=>!Number.isSafeInteger(v)||v<0))return;
  const state={left:l.name,right:r.name,values,direction,order,unit,previous,subtraction:operands()};
  const diff=(values[0]-values[1])*direction;
  const signed=diff>0?'+'+diff:String(diff);
  const q=turns.at(-1)!;
  if(/(?:只|仅).{0,7}(?:数字|数值|结果|整数)|纯数字|带符号数字即可/.test(q))return {state,value:signed};
  const pair=[l.name,r.name];
  const display=order===1?[0,1]:[1,0];
  const value=display.map(i=>pair[i]+values[i]+unit).join('，')+'。'+pair[direction===1?0:1]+'减'+pair[direction===1?1:0]+'为'+signed+unit+'。';
  return {state,value};
}

// An issuance consumes stock for everyone present at that point. A
// counterfactual may replace the last issuance, never the initial allocation.
function allocation(requests:string[]){
  if(requests.some(q=>/人/.test(q))&&requests.some(q=>/小组|个组/.test(q)))return;
  const [seed,...edits]=requests.map(q=>q.replace(/(\d+)个(?:小)?组/g,'$1人').replace(/小组|所有组/g,'所有人'));
  const row=/(\d+)(?:名|人)[^\d]{0,8}(?:各|每人)(?:发|领|拿|分)(\d+)([张个支只本件袋份罐])/.exec(seed);
  const stock=/(?:手头|库存|共[有备]|备有|备了)(\d+)([张个支只本件袋份罐])/.exec(seed);
  if(!row || !stock || stock[2]!==row[3] || seed.match(/\d+/g)?.length!==3 || !/剩|余/.test(seed))return;
  const unit=row[3],original=Number(row[1]),rate=Number(row[2]),total=Number(stock[1]);
  if(!original||!rate||total<original*rate)return;
  let extra=0;
  const issues=[original*rate];
  for(const q of edits){
    if(/共用|退|拿回|收回|增加库存|最多|比例|每组|减|之前|总共|(?<!只给)最初|一共/.test(q))return;
    const numbers=q.match(/\d+/g)??[];
    const people=/(?:来|增加|新增)(\d+)(?:个)?人/.exec(q);
    if(people&&/领|发|拿|分/.test(q)){
      if(extra || issues.length>1 || !(numbers.length===1&&/同样|相同|同标准|照旧/.test(q) ||
        numbers.length===2&&q.includes(rate+unit)&&/每人|各/.test(q)))return;
      extra=Number(people[1]);
      issues.push(extra*rate);
      continue;
    }
    if(!extra||!/补发|再.{0,3}[补发领拿]|再各/.test(q))return;
    const amount=Number(numbers[0]??(/一[张个支只本件袋份罐]/.test(q)?1:0));
    const initial=/只给.{0,4}(?:最早|最初|原来|原有)/.test(q);
    const subset=initial||/只给.{0,4}(?:后来|新来|新增)/.test(q);
    if(subset && /这一次|这次|若|改为|改成|呢|只给/.test(q)){
      if(issues.length!==3)return;
      const last=issues.pop()!/(original+extra);
      if(amount && (!q.includes(amount+unit) && !(amount===1&&q.includes('一'+unit))) || numbers.length>1)return;
      issues.push((amount||last)*(initial?original:extra));
    }else if(!subset && /所有人|全体|每个人/.test(q) && /各|每人|每个|所有人再领/.test(q) &&
        amount && numbers.length<=1 && (q.includes(amount+unit)||amount===1&&q.includes('一'+unit))){
      issues.push((original+extra)*amount);
    }else return;
  }
  const q=requests.at(-1)!;
  const left=total-issues.reduce((a,b)=>a+b);
  if(!Number.isSafeInteger(left)||!/剩|余|够|缺|差几|采购几/.test(q))return;
  const value=left<0?'不够，还差'+(-left)+unit+'。':(/够/.test(q)?'够，':'')+'剩'+left+unit+'。';
  return {state:{original,rate,total,extra,issues},value};
}

function linearExtensions(nodes:string[],edges:[string,string][]){
  if(nodes.length>6 || !nodes.length)return [];
  const valid:string[][]=[];
  function extend(prefix:string[]){
    if(prefix.length===nodes.length){valid.push(prefix);return;}
    for(const n of nodes){
      if(prefix.includes(n)||edges.some(([a,b])=>b===n&&!prefix.includes(a)))continue;
      extend([...prefix,n]);
    }
  }
  extend([]);
  return valid;
}

// An incomplete order still proves individual positions. Each revision
// is a transaction on directed edges. Asking a question does not add an
// edge and removing an assertion does not remove its participants.
export function precedenceRead(turns:readonly string[]){
  if(!turns.length || turns.length>10 || turns.some(s=>s.length>100))return;
  const edges:[string,string][]=[];
  let nodes:string[]=[];
  let baseline=0;
  let read:'first'|'last'|'count'|'order'|undefined;
  for(const [index,turn] of turns.entries()){
    read=undefined;
    const parts=turn.trim().replace(/[?？。]$/,'').split(/[，,。;；]/);
    for(const part of parts){
      if(!part)return;
      if(index && !read && /^(?:如果|假如)?(?:去掉|撤回|删除|删掉|撤销)(?:上次|最新|刚补|刚加|刚才|最后)(?:的)?(?:一条|那条)?(?:条件|要求|约束)$/.test(part)){
        if(edges.length<=baseline)return;
        edges.pop();
        continue;
      }
      if(index && !read && /^(?:补|加|增加|再加|补充|追加)(?:一?[个条])?条件$/.test(part))continue;
      const pair=/^(?:再加|增加|补充|加上)?([一-龥A-Za-z]{1,4}?)(?:比([一-龥A-Za-z]{1,4}?)(先|早|晚|迟|后)|(先于|早于|晚于|迟于)([一-龥A-Za-z]{1,4}?))(?:到达|到|到场|抵达)?$/.exec(part);
      if(pair){
        const [,a,right,suffix,prefix,object]=pair;
        const b=right||object;
        if(read || a===b || /不|未|没|非|若|也|比|假|则|又|或|和|同时/.test(a+b) ||
           index && (!nodes.includes(a)||!nodes.includes(b)))return;
        edges.push(/晚|后|迟/.test(suffix||prefix)?[b,a]:[a,b]);
        continue;
      }
      if(/^(?:还)?能(?:够)?确定吗$/.test(part) && read)continue;
      if(/^(?:假定|假设)?(?:不同刻|无并列|时间不同|没有并列)$/.test(part))continue;
      if(read)return;
      if(/^(?:原条件下|最初条件下)/.test(part))edges.length=baseline;
      const query=part.replace(/^(?:原条件下|最初条件下|现在|这样|此时)/,'');
      if(/^(?:还?能确定)?(?:谁(?:最早|最先|最后|最晚)|(?:最早|最先|最后|最晚)(?:到的?)?是?谁)吗?$/.test(query))
        read=/最先|最早/.test(query)?'first':'last';
      else if(/^(?:能|可以)?有?(?:几|多少)种(?:先后)?(?:次序|顺序|排序|排法)$/.test(query))read='count';
      else{
        const seq=/^(?:([三四五六3-6])人)?(?:排一下|列出顺序|怎么排|排个序|按先后排序)$/.exec(query);
        if(!seq || seq[1] && (Number(seq[1])||'零一二三四五六'.indexOf(seq[1]))!==new Set(edges.flat()).size)return;
        read='order';
      }
    }
    if(!read)return;
    if(!index){
      nodes=[...new Set(edges.flat())];
      baseline=edges.length;
      if(nodes.length<3 || nodes.length>6 || edges.length<2)return;
    }
  }
  const orders=linearExtensions(nodes,edges);
  if(!orders.length || !read)return;
  let answer:string;
  if(read==='count')answer=orders.length+' 种（按到达时间互不相同计算）。';
  else if(read==='order'){
    if(orders.length>8)return;
    answer=orders.map(row=>row.join('、')).join('\n');
  }else{
    const choices=[...new Set(orders.map(row=>row[read==='first'?0:row.length-1]))];
    answer=choices.length===1?choices[0]:'无法唯一确定，可能是'+choices.join('或')+'。';
  }
  return {answer,state:{nodes,edges,read},task:'每条边从较早者指向较晚者。逐条核对当前有效约束，只判断所问位置或顺序。'};
}

// Strict precedence constraints. Keep the edge ordinal separate from the
// output position, and prove uniqueness by enumerating all extensions.
export function orderProjection(messages:string[]){
  const [seed,...changes]=messages;
  if(!seed || messages.length>12 || seed.length>100 ||
    /不是|没有比|如果|假如|不比|不在|并非|同时|英文|为什么|原因|理由|解释|证明|分别|然后|表格|JSON|倒序|还要|并给|从后/.test(seed))return;
  type Edge=[string,string];
  const pieces=seed.split(/[，,。；;]/);
  const header=/^(三|四|五|六|[3-6])(?:件|位|个|人|名)[一-龥]{0,8}?(?:到达|出场|排队|上场|比赛|到场|出发)(?:先后不同|先后|无并列)?$/.exec(pieces[0]);
  if(header)pieces.shift();
  else if(!/次序|排序|顺序|先后|最后一名|第[一二三](?:名|位)/.test(seed) || !/无并列|没有并列|不同时间|先后/.test(seed))return;
  const edges:Edge[]=[];
  for(const part of pieces){
    const m=/^([一-龥]{1,4}?)(?:又|也)?(比|先于|早于|晚于|排在|在)([一-龥]{1,4}?)(之前|之后|前面|后面|前|后|先|晚)?(?:到|上船|出发|到达)?$/.exec(part);
    if(!m){if(edges.length<2 || /先于|早于|晚于|在.{1,5}(?:前|后)/.test(part))return;continue;}
    const [,a,relation,b,suffix]=m;
    if((/^(?:在|排在|比)$/.test(relation))!==!!suffix || /不|又|也|除|如果|但/.test(a+b))return;
    edges.push(relation==='晚于'||/后|晚/.test(suffix??'')?[b,a]:[a,b]);
  }
  const nodes=[...new Set(edges.flat())];
  const expected=header?(Number(header[1])||'零一二三四五六'.indexOf(header[1])):3;
  if(nodes.length!==expected || edges.length!==expected-1 ||
     pieces.slice(edges.length).some(t=>nodes.some(n=>t.includes(n))))return;
  const baseCount=edges.length;
  for(const q of changes){
    if(/^(?:撤销|撤掉|去掉|删除|删掉|取消)(?:最近|刚才|刚刚|新增|最后|新加)的?(?:那|一|这)条(?:限制|条件|约束)?[，,。]/.test(q)){
      if(edges.length<=baseCount || /于|之前|之后|反转|为什么|解释|再加/.test(q))return;
      edges.pop();
      continue;
    }
    if(q.length>60 || /撤销|回到|恢复|不改|不要|原先|最初|并列|解释|为何|为什么|依据|英文|假设|加入|增加(?!条件)/.test(q))return;
    const constraint=/^(?:再|又)?(?:限定|增加条件|新增|加上?|补充|已知)([一-龥]{1,4}?)(早于|晚于|先于)([一-龥]{1,4})(?=[，。,.]|$)/.exec(q);
    if(constraint){
      const [,a,relation,b]=constraint;
      if(!nodes.includes(a)||!nodes.includes(b)|| /不|假|晚于|早于|先于/.test(q.slice(constraint[0].length)))return;
      edges.push(relation==='晚于'?[b,a]:[a,b]);
      continue;
    }
    if(/倒着|逆序|从后往前/.test(q) && /顺序|次序|排序/.test(q) && !/早于|晚于|翻转|改|换/.test(q))continue;
    if(/反过来|反一下|倒过来|翻转|反转|颠倒/.test(q)){
      const refs=nodes.filter(n=>q.includes(n));
      const selected=refs.length===2?edges.find(edge=>edge.every(name=>refs.includes(name))):
        /(?:第一|前一?)(?:条|项|个条件|个关系)/.test(q)?edges[0]:/(?:第二|后一?)(?:条|项|个条件|个关系)/.test(q)?edges[1]:undefined;
      if(!selected || refs.length===1 || /都反|全反|两条/.test(q))return;
      selected.reverse();
    }else if(!/谁|确定|能定|顺序|次序|排序|排法|合法排序|首位|最先|最后/.test(q)||/修改|去掉|如果|取消|交换|改|换|不是|早于|晚于/.test(q))return;
  }
  const valid=linearExtensions(nodes,edges);
  if(!valid.length)return;
  const q=messages.at(-1)!;
  const names='一二三四五六';
  const targets=nodes.map((_,i)=>new RegExp('第['+names[i]+(i+1)+'](?!条|项)'+
    (i===0?'|最先|首位':'')+(i===nodes.length-1?'|最后(?!一条|那条)|末位':'')));
  const pos=targets.findIndex(re=>re.test(q));
  if(targets.filter(re=>re.test(q)).length>1 || /名字以外|还要|同时|分别/.test(q))return;
  const state={edges,valid};
  const subject=nodes.filter(n=>q.includes(n+'的位置') || q.includes(n+'排第几'));
  if(subject.length===1 && pos<0){
    const ranks=[...new Set(valid.map(v=>v.indexOf(subject[0])))].sort();
    const label=ranks.map(i=>'第'+names[i]).join('或');
    return {state,value:ranks.length===1?subject[0]+'排在'+label+'。':'不能唯一确定，可能排在'+label+'。'};
  }
  if(pos<0){
    if(!/次序|排序|顺序|排法|先后/.test(q)||valid.length>12)return;
    const order=/倒着|逆序|从后往前/.test(q)?valid.map(row=>[...row].reverse()):valid;
    return {state,value:order.map(row=>row.join('、')).join('\n')};
  }
  const choices=[...new Set(valid.map(row=>row[pos]))];
  if(choices.length>1)return {state,value:'不能唯一确定，可能是'+choices.join('或')+'。'};
  return {state,value:/只|仅/.test(q)?choices[0]:(pos===nodes.length-1?'最后':'第'+names[pos])+'是'+choices[0]+'。'};
}

// Equal initial quantities, different capacities. Keep a snapshot for
// comparisons, independent of the working counts on the selected branch.
function weightedCounts(turns:string[]){
  const [seed,...edits]=turns;
  const start=/^([一-龥]{1,5})(?:坐|装|容纳)(\d+)(人|件|本|个),([一-龥]{1,5})(?:坐|装|容纳)(\d+)\3,各(\d+)(?:桌|辆|个|箱|袋|排|组|架)(?:都满了|都装满|坐满|全满),?(?:一?共|合计|总共)(?:有|能坐|能装)?多少\3\??$/.exec(seed);
  if(!start || start[1]===start[4])return;
  const labels=[start[1],start[4]],rates=[+start[2],+start[5]];
  const counts=[+start[6],+start[6]];
  const total=()=>counts[0]*rates[0]+counts[1]*rates[1];
  const original=total();
  if(!Number.isSafeInteger(original))return;
  let view='total';
  for(const q of edits){
    if(/不要|不再|改为|改成|每|平均|能否|比例|换成|一半|坐不满|空出|还剩下|之前|上一/.test(q))return;
    if(labels.every(n=>q.includes(n)) && /各有几|各几|各有多少/.test(q) &&
      !/\d|加|减|撤|增|移|拿|搬|比|座位|多少人/.test(q)){view='counts';continue;}
    const op=/^(?:若|如果|又|再|现在)?(加|增加|添|撤走|去掉|搬走|减少)(\d+|[一两二三四五六七八九十])(?:张|辆|个|箱|袋|排|组|架)?([一-龥]{1,5}),([^,\d]+)$/.exec(q);
    if(!op)return;
    const index=labels.indexOf(op[3]);
    if(index===-1)return;
    const amount=Number(op[2]) || '零一二三四五六七八九十'.indexOf(op[2].replace('两','二'));
    if(amount<=0)return;
    counts[index]+=(/加|添/.test(op[1])?1:-1)*amount;
    if(counts[index]<0 || !Number.isSafeInteger(total()))return;
    if(/比(?:最初|起初|原来|原先)/.test(op[4]) && /座位|容量|能坐|能装|人|件|本/.test(op[4]))view='difference';
    else if(/^(?:现有座位|现在|目前|一共|共|总共)?(?:能坐|能装|有|可坐|可装)?(?:多少|几)(?:人|件|本|个|个座位)\??$/.test(op[4]))view='total';
    else return;
  }
  const diff=total()-original;
  const value=view==='counts'?labels.map((n,i)=>n+counts[i]).join('，'):
    view==='difference'?diff===0?'与最初相同，差值为0。':'比最初'+(diff>0?'多':'少')+Math.abs(diff)+start[3]+'。':String(total());
  return {state:{labels,rates,counts,original,total:total(),view},value};
}

// Neither a correct difference obtained with the wrong operands nor a
// reversed pair with matching values is sufficient evidence.
export function matchesSubtraction(expected:{from:string,a:number,subtract:string,b:number},raw?:string){
  if(!raw || raw.length>256)return false;
  try{
    const proof=JSON.parse(raw);
    return proof?.from===expected.from && proof.subtract===expected.subtract &&
      proof.a===expected.a && proof.b===expected.b && proof.difference===expected.a-expected.b;
  }catch{return false;}
}

// Intervals have stable identities, including when waiting and riding
// occur between two walking legs. The initial estimate is immutable.
function itinerary([source,...edits]:string[]){
  if(!source || [source,...edits].some(q=>/解释|详细|单位|表格|步骤|过程|只给|只要|倒推|分米|英文|为什么|分别|列式|[.\d]\./.test(q)))return;
  let start=clock.exec(source);
  const duration=!start && /合计|总共|共需|总计|总时长/.test(source) && /几分钟|多少分钟/.test(source);
  if(!duration && (!start || !/几点|何时|时刻/.test(source) || !/出门|出发|离家|动身/.test(source)) ||
    /每|各|多次|提前|往返|缩短|延长|之前/.test(source))return;
  const role=/(步行|走路|上坡|下坡|等车|候车|等船|骑行|坐船|坐车|乘车|休息|歇|走|开车)(\d+)分钟/g;
  const legs=[...source.matchAll(role)].map(m=>({name:m[1],time:+m[2]}));
  if(legs.length<2 || source.replace(clock,'').replace(role,'').match(/\d/))return;
  const total=()=>legs.reduce((sum,l)=>sum+l.time,0);
  const original=total();
  let view:'clock'|'walk'|'difference'|'duration'=duration?'duration':'clock';
  for(const q of edits){
    if(/往返|重复|同时|原地|折返|改道|出发时间|不变的是|每[次段]|翻倍|一半/.test(q))return;
    const at=clock.exec(q);
    if(at && !/\d|提前|推迟|下午|晚上|明天/.test(q.replace(clock,'')) &&
        /出门|离家|出发|动身/.test(q) && /几点到|何时到/.test(q)){
      start=at;
      view='clock';
      continue;
    }
    // An atomic edit group can change multiple independent legs. Resolve all
    // roles and bounds before mutating any of them.
    if((duration || (q.match(/\d+分钟/g)?.length??0)>1) && /缩短|延长|改成|改为|调整为|增加|减少|[多少]\d/.test(q)){
      const parts=q.split(/[,。?]/).filter(Boolean);
      const changes=new Map<number,number>();
      for(const part of parts){
        const patch=/^(?:先|再|只|仅|把|将)*([一-龥]{1,3}?)(缩短|延长|多|少|改成|改为|调整为|增加|减少)(\d+|零)(?:分钟)?$/.exec(part);
        if(!patch){
          if(/^(?:现在|目前|新的|总共|合计|总时长|几分钟|多少分钟|到达时间|变成|几点|呢|是)+$/.test(part))continue;
          return;
        }
        const [,key,op,n]=patch;
        const indices=legs.flatMap((l,i)=>l.name===key?[i]:[]);
        const i=indices[0];
        if(indices.length!==1 || changes.has(i))return;
        const num=n==='零'?0:Number(n);
        const next=/改|调整/.test(op)?num:legs[i].time+(/缩短|少|减少/.test(op)?-num:num);
        if(next<0 || !Number.isSafeInteger(next))return;
        changes.set(i,next);
      }
      if(changes.size){
        for(const [i,n] of changes)legs[i].time=n;
        view=/(?:合计|总时长|分钟数)/.test(q)?'duration':/几点|到达时间/.test(q)?'clock':view;
        continue;
      }
    }
    const n=minutes.exec(q);
    if(!n){
      if(/\d/.test(q))return;
      if(/原来|原估计|最初|原定/.test(q) && /晚|早|差/.test(q))view='difference';
      else if(/步行|走路/.test(q) && /分钟|多久/.test(q))view='walk';
      else return;
      continue;
    }
    view='clock';
    if(q.match(/\d+/g)?.length!==1)return;
    if(/(?:后|下车|靠岸).{0,6}(?:多走|再走|步行|走了)/.test(q)){
      legs.push({name:'步行',time:+n[1]});continue;
    }
    const norm=(s:string)=>s.replace(/等车/g,'候车').replace(/歇/g,'休息');
    const matches=/末段|最后一段/.test(q)?legs.slice(-1):legs.filter(l=>norm(q).includes(norm(l.name)));
    if(matches.length!==1)return;
    const leg=matches[0];
    if(/改为|改成|改到|实际|更正/.test(q))leg.time=+n[1];
    else if(/缩短|延长/.test(q))leg.time+=(q.includes('缩短')?-1:1)*Number(n[1]);
    else return;
    if(leg.time<0)return;
  }
  if(view==='duration')return {state:{original,legs,view},value:total()+'分钟'};
  if(!start)return;
  const end=Number(start[1])*60+Number(start[2])+total();
  if(end>=1440)return;
  const diff=total()-original;
  const value=view==='difference'?(diff<0?'早':diff>0?'晚':'相差')+Math.abs(diff)+'分钟':
    view==='walk'?legs.filter(l=>/走|坡|步行/.test(l.name)).reduce((s,l)=>s+l.time,0)+'分钟':
    String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0');
  return {state:{original,legs,view,end},value};
}

function transfer([source,...edits]:string[]){
  const m=/第一杯(\d+)毫升,?第二杯(\d+)毫升,从第一杯倒(\d+)毫升给第二杯,哪杯多多少/.exec(source);
  if(!m || source.match(/\d+/g)?.length!==3)return;
  let move=+m[3],back=0,view='gap';
  for(const q of edits){
    const revised=/^改成倒(\d+)毫升,重算/.exec(q);
    const reversed=/从第二杯倒(\d+)毫升(?:回去|给第一杯),各多少/.exec(q);
    if(revised && !back){move=+revised[1];continue;}
    if(reversed && !back){back=+reversed[1];view='balances';continue;}
    if(!/\d/.test(q) && /只给|只报/.test(q) && /差/.test(q) && /不写单位|数字/.test(q)){view='scalar';continue;}
    return;
  }
  if(move>+m[1] || back>+m[2]+move)return;
  const a=+m[1]-move+back,b=+m[2]+move-back;
  const value=view==='scalar'?String(Math.abs(a-b)):view==='balances'?'第一杯'+a+'毫升，第二杯'+b+'毫升。':
    a===b?'两杯一样多。':(a>b?'第一杯':'第二杯')+'多'+Math.abs(a-b)+'毫升。';
  return {state:{move,back,a,b,view},value};
}

// The independent variables may change between turns. Never treat an
// adjustment to the per-group quantity as the whole group size.
function equalGroups(requests:string[]){
  if(!requests.length || requests.some(q=>q.length>100))return;
  const [source,...edits]=requests.map(q=>q.normalize('NFKC').replace(/\s/g,'').replace(/[?。!]+$/,''));
  const m=/^(?:[一-龥]{1,6}有|总共|共)?(\d{1,6})([个件瓶本张份只包])[一-龥]{0,4}?,?(?:均分到|均分成|均分为|平分成|均装|匀装|平均分到|平均装入)(\d{1,5})([箱排组袋盒行包桌]),每\4(?:装|放|有|分到)?(?:多少|几)\2$/.exec(source);
  if(!m || !+m[1] || !+m[3] || +m[1]%+m[3] || /多|约|剩|除|不|少|再|另|每|拿|走|加|减/.test(source.split(/均|匀|平/)[0]))return;
  const [,amount,unit,size,group]=m;
  let total=+amount, groups=+size, capacity=total/groups, result=capacity, label=unit;
  const snapshot=()=>({total,groups,capacity});
  const ledger=[snapshot()];
  for(const raw of edits){
    const q=raw.replace(/[?。,]只(?:报|给|要|写)(?:数字|数值)$/,'');
    const change=/^(?:总[一-龥]{0,3}?(?:改成|调整为|改为)|改成总共|总共改为)(\d+)([一-龥]?),([一-龥]+)(\d*)([一-龥]?)呢?$/.exec(q);
    const resize=/^每([一-龥])(?:在最新结果上|比刚才|比原来|在此基础上)?(再加|多放|增加|少放|减少)(\d+)([一-龥]),(?:总数不变,|总量不变,|(\d+)([一-龥])[一-龥]{0,4}?)(?:算|正好|刚好)?(?:需要|是|用)?(?:几|多少)([一-龥])$/.exec(q);
    if(change && (!change[2] || change[2]===unit) &&
       ([group+'数保持',group+'数不变'].includes(q.split(',')[1]) ||
       /^(?:仍然|仍是|还是)$/.test(change[3]) && +change[4]===groups && change[5]===group)){
      total=+change[1];
      if(!Number.isSafeInteger(total) || !total || total%groups)return;
      result=capacity=total/groups;label=unit;
    }else if(resize && resize[1]===group && resize[4]===unit && resize[7]===group &&
        (!resize[5] || +resize[5]===total && resize[6]===unit)){
      capacity+=(/少|减/.test(resize[2])?-1:1)*Number(resize[3]);
      if(!Number.isSafeInteger(capacity) || capacity<=0 || total%capacity)return;
      result=groups=total/capacity;label=group;
    }else if(q.replace(/^(刚才|现在)?新?/,'')===group+'数比开始时少多少' && groups<=ledger[0].groups){
      result=ledger[0].groups-groups;label=group;
    }else return;
    ledger.push(snapshot());
  }
  const bare=/只(?:报|给|要|写)(?:数字|数值)$/.test(edits.at(-1)??'');
  return {state:{ledger,group,unit},value:String(result)+(bare?'':label)};
}

function equalShare([source,...edits]:string[]){
  const m=/^(\d+)个[一-龥]{1,5}平均分给(\d+)位[一-龥]{1,5},每人最多几([只个件]),还余几\3/.exec(source);
  if(!m)return;
  let amount=+m[1],count=+m[2],view='both';
  for(const q of edits){
    const size=/人数变成(\d+)/.exec(q);
    const removed=/拿走(\d+)个后还是这(\d+)人分/.exec(q);
    if(size && q.match(/\d+/g)?.length===1 && /不变/.test(q))count=+size[1];
    else if(removed && +removed[2]===count && /每人/.test(q)){amount-=Number(removed[1]);view='each';}
    else if(!/\d/.test(q) && /只报|只给/.test(q) && /剩余|余数/.test(q))view='rest';
    else return;
  }
  if(amount<0 || !count)return;
  const each=Math.floor(amount/count),rest=amount%count;
  return {state:{amount,count,each,rest,view},value:view==='both'?'每人'+each+m[3]+'，余'+rest+m[3]+'。':String(view==='each'?each:rest)};
}

// Replay additive measurements in base units. A target is a separate
// quantity, never an extra contribution. Decline unsupported or mixed edits.
function additiveProgress(requests:string[]){
  const units:Record<string,[string,number]>={
    米:['米',1],千米:['米',1000],公里:['米',1000],克:['克',1],千克:['克',1000],公斤:['克',1000],
    毫升:['毫升',1],升:['毫升',1000],分钟:['分钟',1],小时:['分钟',60],
  };
  const quantities=/(\d{1,7}|[一二两三四五六七八九十])(千米|公里|米|千克|公斤|克|毫升|升|小时|分钟)(?![每长宽高深厚]|[²³\/])/g;
  const value=(m:RegExpMatchArray)=>units[m[2]][1]*(Number(m[1])||'零一二三四五六七八九十'.indexOf(m[1].replace('两','二')));
  const turns=requests.map(q=>q.normalize('NFKC').replace(/\s/g,''));
  if(!turns.length || turns.some(t=>t.length>88 || /各|每|[\.％%]|[A-Za-z]|平均|速度|按比例|负|折|半|几倍|平方|分钟后|小时后|换算|分别|只|不|没|单位|解释|怎么算|过程|算式|步骤|多远以外|预计|计划|往返|回来|还要.*再|减半|翻倍|至少|至多|多于|少于|[一二三四五六七八九十百千万]{2}/.test(t.replace(/[一二三四五六七八九十]千米/g,''))))return;
  const [source,...edits]=turns;
  const initial=[...source.matchAll(quantities)];
  if(initial.length<2 || initial.length>5 || !/一共|合计|总共|总计|加起来/.test(source) ||
    /[0-9]|比|减|剩|差|去掉|用掉|取出|少了|卖|返|损|实际|还要|还需|同时|相距|回头|重叠|重复|不足|先后到达|最高|最多|只剩|约|大概|丢失|打折/.test(source.replace(quantities,'')))return;
  const unit=initial[0][2];
  if(units[unit][1]!==1 || initial.some(m=>m[2]!==unit || !/^\d+$/.test(m[1])) ||
    !source.endsWith('多少'+unit+'?') && !source.endsWith('多少'+unit))return;
  let total=initial.reduce((s,m)=>s+value(m),0);
  let target:number|undefined;
  const ledger=[total];
  for(const t of edits){
    if(/恢复|重新|改成|改为|变成|更换|另一个|差多少倍|原来一共|前后|哪个|百分|多了多少|比之前|还差多少[千公]|几[千公]/.test(t))return;
    const matches=[...t.matchAll(quantities)];
    if(!matches.length || matches.length>2 || /\d/.test(t.replace(quantities,'')))return;
    let changed=false;
    for(const m of matches){
      if(units[m[2]][0]!==unit || value(m)<=0)return;
      const prefix=t.slice(0,m.index);
      if(/(?:到|达到|满|离|凑够|凑到|目标是|目标为)$/.test(prefix)){
        if(!/还差|差多少|还有多远|还要|还需/.test(t))return;
        target=value(m);
      }else{
        if(changed || m[2]!==unit)return;
        const sign=/(?:少|短|减少|扣除)了?$/.test(prefix)?-1:
          /(?:多|增加|追加|新增|延长)了?$/.test(prefix) || /(?:又|再|另)(?:走|跑|铺|修|读|骑|做|放|加|收|倒入|完成)了?$/.test(prefix)?1:0;
        if(!sign || sign<0 && initial.every(row=>value(row)<value(m)))return;
        total+=sign*value(m);
        changed=true;
      }
    }
    if(total<0 || target!==undefined && total>target || !/一共|合计|总共|总计|加起来|还差|差多少|还有多远|还要|还需/.test(t))return;
    const asksGap=/还差|差多少|还有多远|还要|还需/.test(t);
    if(asksGap && (target===undefined || /合计|总共|总计|一共|加起来/.test(t)))return;
    if(!asksGap)target=undefined;
    ledger.push(total);
  }
  return {state:{unit,progress:ledger,target},value:String(target===undefined?total:target-total)+unit};
}

// A clock reading is an instant, not an elapsed quantity. Reduce an
// ordered stream of changes to start and duration independently, retaining
// the first end time as a baseline. Decline mixed units and partial parses.
export function intervalProjection(requests:string[]){
  const [source,...edits]=requests.map(q=>q.normalize('NFKC').replace(/\s/g,''));
  if(!source || requests.some(q=>q.length>110 || /[.年月日]|小时|秒|半|休息|时区|跨天|间隔|至少|最多|过程|算式|步骤|原因|为什么|分别|同时|提前到|推迟到|不计|不算|并且|只报数字/.test(q)))return;
  const at=clock.exec(source),span=minutes.exec(source);
  if(!at || !span || !/开始|开场|出发|启程|开工|上课/.test(source) ||
     !/结束|散场|抵达|到达|下课|完工|几点完/.test(source) ||
     /\d/.test(source.replace(clock,'').replace(minutes,'')))return;
  let start=Number(at[1])*60+Number(at[2]),duration=Number(span[1]);
  const baseline=start+duration;
  if(!duration || baseline>=1440)return;
  let compare=false;
  for(const q of edits){
    compare=/比原|相比|原定.{0,8}(?:早|晚|相差)/.test(q) && /几分钟|多少分钟|相差多久/.test(q);
    if(compare && !/\d/.test(q))continue;
    // Holding the original deadline fixes duration, not the revised start.
    if(!/\d|提前|延长|缩短|推迟|延后|顺延|不想|不再|无需|不用|不要|改变|改到|更改/.test(q) &&
       /(?:保持|维持|赶上|按)(?:最初|原定|原来)(?:的)?(?:结束|散场|完工|下课)(?:时刻|时间)?/.test(q) &&
       /多久|多少分钟|几分钟|多长时间/.test(q) && !/还差|还需|早了|晚了|相差|少了|多了/.test(q)){
      duration=baseline-start;
      if(duration<=0 || q!==edits.at(-1))return;
      return {state:{baseline,start,duration,end:baseline,change:0},value:duration+'分钟'};
    }
    const value=minutes.exec(q);
    if(!value || /\d/.test(q.replace(minutes,'')) || /算错|原来|不要|并非|不是|没有|取消|撤销|不再|为什么|时长多少|还需|最晚|至少/.test(q))return;
    const amount=Number(value[1]);
    const op=/(?:延后|推迟|顺延|延迟|提前)(?:了)?\d+分钟/.exec(q);
    const shift=/(?:加长|延长|增加|缩短|减少|删去|减去|缩减)(?:了)?\d+分钟/.exec(q);
    if(op && /开始|开场|出发|启程|开工|上课/.test(q.slice(0,op.index)))start+=(op[0].startsWith('提前')?-amount:amount);
    else if(shift)duration+=/加长|延长|增加/.test(shift[0])?amount:-amount;
    else if(/(?:时长|用时|历时|片长|长度).{0,4}(?:改为|改成|改到|变为)\d+分钟/.test(q))duration=amount;
    else return;
    if(duration<=0 || start<0 || start+duration>=1440)return;
  }
  const end=start+duration,change=end-baseline;
  const last=requests.at(-1)!;
  if(compare && (change<0 && /晚了/.test(last) || change>0 && /早了/.test(last)))return;
  if(!compare && !/结束|散场|抵达|到达|下课|完工|几点完|重算|照旧|按.{0,8}算/.test(last))return;
  const value=compare?(change?(change>0?'晚':'早')+Math.abs(change)+'分钟':'没有变化，0分钟'):
    String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0');
  return {state:{baseline,start,duration,end,change},value};
}

// Identity, ordinal rank and the mutable presentation order are independent.
// Parse both interleaved cells and parallel columns into the same relation.
export function rankedRows(messages:string[]){
  if(!messages.length || messages.length>10 || messages.some(q=>q.length>180 ||
    /并列|重排|为什么|解释|理由|分别|得分|积分|改名|去掉|删除|不算|不要|别换|取消|恢复|第几名.*第几行/.test(q)))return;
  const [seed,...changes]=messages.map(q=>q.replace(/\s/g,''));
  let rows:{name:string;rank:number}[]=[];
  let query='';
  const columns=/(?:从上到下|展示顺序|行序|名单顺序|登记顺序|注册顺序)(?:是|为|[:：])?([一-龥A-Za-z、]+)[，,](?:对应|完赛)?名次(?:依次|对应)?(?:为|是|[:：])?((?:第?\d{1,2}名?、)+第?\d{1,2}名?)[，,。；;]/.exec(seed);
  if(columns){
    const names=columns[1].split('、'),ranks=columns[2].match(/\d+/g)!;
    if(names.length<2 || names.length!==ranks.length || names.some(n=>!n || n.length>8))return;
    rows=names.map((name,i)=>({name,rank:Number(ranks[i])}));
    query=seed.slice(columns.index+columns[0].length);
  }else{
    const block=/(?:^|[，,。；;：:])((?:[一-龥A-Za-z]{1,8}第\d{1,2}名[，,、；;。]){2,})/.exec(seed);
    if(!block || /第\d+名/.test(seed.slice(0,block.index)))return;
    rows=[...block[1].matchAll(/([一-龥A-Za-z]{1,8})第(\d+)名/g)].map(([,name,n])=>({name,rank:Number(n)}));
    query=seed.slice(block.index+block[0].length);
  }
  if(rows.length>20 || new Set(rows.map(r=>r.name)).size!==rows.length || new Set(rows.map(r=>r.rank)).size!==rows.length ||
    rows.some(r=>!r.rank || r.rank>rows.length))return;
  const original=rows.slice();
  let result;
  let previous:string|undefined;
  for(let q of [query,...changes]){
    const swap=/(?:把|只)?(?:互换|交换|对调)首尾(?:展示)?位置[，,]/;
    const flip=/(?:把|将)?(?:展示顺序|行序)(?:反过来|倒过来|颠倒|倒序)[，,]/;
    if(swap.test(q)){
      const end=rows.length-1;
      [rows[0],rows[end]]=[rows[end],rows[0]];
      q=q.replace(swap,'');
    }else if(flip.test(q)){
      rows.reverse();
      q=q.replace(flip,'');
    }
    q=q.replace(/^(?:不问|不看)(?:展示)?(?:行序|顺序|名次)了?[，,]/,'')
      .replace(/(行)(?:的人|的选手)?是第几名/,'$1排第几名');
    q=q.replace(/冠军|亚军|季军/g,t=>['第一名','第二名','第三名'][['冠军','亚军','季军'].indexOf(t)]);
    const same=/^(?:和|与|跟)(第[一二三四五六七八九十0-9]+[名行])(?:是|是不是)?(?:同一个|同一人|同一位|一样)(?:人|选手)?(?:吗|么)?[?？。]?$/.exec(q);
    if(same && !previous)return;
    if(same)q=same[1];
    const ref=/^(?:那|我要|我现在想知道|请问|只看|改问|换成|改成|看|按原表|原表|原本|表中|这次|再看|不管怎样排版|按成绩|现在|从最?上面?数|[，,])*(?:第([一二三四五六七八九十]|\d{1,2})|最后一)(行|名|位|个)(.*)$/u.exec(q);
    if(!ref)return;
    const index=ref[1]?Number(ref[1])||'零一二三四五六七八九十'.indexOf(ref[1]):rows.length;
    const key=ref[2]==='名'?'rank':'row';
    if(/位|个/.test(ref[2]) && !/从最?上面?数/.test(q))return;
    const row=key==='row'?(/原本|原表/.test(q)?original:rows)[index-1]:rows.find(r=>r.rank===index);
    if(!row)return;
    const suffix=ref[3].replace(/[，,。?？]/g,'');
    const value=/^(?:是|的|写|选手|名字|姓名|哪位|谁|呢|呀|了|又|只给名字|只要名字|单独报一下)*$/.test(suffix)?row.name:
      /^(?:去了|在)第几行$/.test(suffix)?'第'+(rows.indexOf(row)+1)+'行':
      /^(?:是什么名次|排第几名)$/.test(suffix)?'第'+row.rank+'名':undefined;
    if(!value)return;
    const answer=same?(previous===row.name?'是，都是'+row.name+'。':'不同，前者是'+previous+'，后者是'+row.name+'。'):value;
    result={state:{original,rows,key,index},value:answer};
    previous=row.name;
  }
  return result;
}
