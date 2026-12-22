import {sampleTurn} from './site_assistant_sample.js';
import {suppliedAverage} from './site_assistant_calculation.js';

// The identity is a source position. Derive views from this order, never
// mutate the ordered data when a user asks for a different statistic.
const numeral='零一二三四五六七八九十';
const integer=(s:string)=>/^\d+$/.test(s)?Number(s):numeral.indexOf(s.replace('两','二'));
const metric=/中位数|极差|均值|平均(?:数|值)?|总和/g;
function observations(text:string){
  // Bind units before removing punctuation. Collapse only a complete
  // homogeneous list. A different unit in one row invalidates projection.
  const measured=/(?:是|为|分别|依次|[:：])((?:\d{1,5}(?:分钟|次|秒|元|毫米|厘米|千米|米|个|人|克|分)(?:[、，,和与]\d{1,5}(?:分钟|次|秒|元|毫米|厘米|千米|米|个|人|克|分)){2,19}))(?=[，,。])/.exec(text);
  if(measured){
    const entries=[...measured[1].matchAll(/(\d+)(分钟|次|秒|元|毫米|厘米|千米|米|个|人|克|分)/g)];
    if(entries.some(m=>m[2]!==entries[0][2]))return;
    text=text.replace(measured[1],entries.map(m=>m[1]).join('、')+entries[0][2]);
  }
  const list=/(?:^|[为是:，,]|分别|依次|用了|耗时|花了)((?:\d{1,5}[、,，]){2,19}\d{1,5})(次|秒|个|分钟|分|元|毫米|厘米|千米|米|人|克)(?=[,，。])/.exec(text);
  if(list){
    const samples=list[1].split(/[、,，]/).map(Number);
    const before=text.slice(0,list.index);
    const count=/([一二两三四五六七八九十]|\d+)次(?=记录|练习|测量|称量|[^，。0-9]{0,10}(?:用了|耗时|花了)|[^，。\d]{0,10}(?:依次|分别))/.exec(before);
    if(count && integer(count[1])!==samples.length || /\d|前|后|去掉|还剩|总共|至少|不含/.test(before.replace(count?.[0]??'','')))return;
    return {samples,unit:list[2]};
  }
  const groups=[...text.matchAll(/(?:^|[,，、])(?:另有?|还有)?([一二两三四五六七八九十]|\d{1,2})(?:个|位|名|笔|组|件)(?:顾客|人|同学|商品|学生)?(?:各|都|每人)?(?:消费|花了|得|用|付了|是|为)?(\d{1,5})(元|秒|分|米|个)(?=[,，、。])/g)];
  if(groups.length<2 || groups[0].index!==0 || groups.some((m,i)=>m[3]!==groups[0][3] || i && m.index!==groups[i-1].index!+groups[i-1][0].length))return;
  const samples=groups.flatMap(m=>Array<number>(integer(m[1])).fill(Number(m[2])));
  if(samples.length>20 || samples.length<3)return;
  return {samples,unit:groups[0][3]};
}
// Outcomes keep the numerator and denominator separate. A switch from
// a rate to a count must select a column before doing the comparison.
export function outcomeComparison(requests:string[]){
  if(requests.length<2 || requests.length>6)return;
  const [source,...changes]=requests.map(t=>t.replace(/\s/g,''));
  const query=changes.pop()!;
  const items=source.split(/[，,；;。？?]/).filter(Boolean);
  if(items.length!==3 || !/^(?:谁|哪个|哪位|哪一方|哪一个|两人|比较|的|更|高|好|胜率|准确率|正确率|成功率|多少|相差|各|分别|是)+$/.test(items[2]))return;
  const rows=items.slice(0,2).map(v=>/^([甲乙丙丁ABCD])(?:选手|队|组)?(?:共|共计|一共|出战|做了?|参加了?|打了?|尝试了?)?(\d{1,5})(场|局|轮|道|次|题)(赢了?|胜|答对了?|做对了?|成功了?)(\d{1,5})\3$/.exec(v));
  const [a,b]=rows;
  if(!a || !b || a[1]===b[1] || a[3]!==b[3] || !+a[2] || !+b[2] || +a[5]>+a[2] || +b[5]>+b[2])return;
  const kind=(v:string)=>/胜|赢/.test(v)?'胜':/成功/.test(v)?'成功':/答对|做对|正确|准确/.test(v)?'正确':undefined;
  if(kind(a[4])!==kind(b[4]) || kind(a[4])!==kind(query) || kind(a[4])!==kind(items[2]))return;
  if(changes.some(q=>!/^(?:两人|双方|他们|那|的|呢|成功率|胜率|准确率|正确率|差|相差|几|多少|个百分点|[，,？?。])+$/.test(q)))return;
  if(!/谁|哪组|哪队|哪位/.test(query) || !/多(?!少)|相差/.test(query) ||
    !/^(?:那|谁|哪组|哪队|哪位|赢|胜|做对|答对|成功|的|数量|场|局|轮|道|题|次|数|更|多|相差|差|几|少|了|[，,。？?])+$/.test(query) ||
    [...query.replace(/场次/g,'场').matchAll(/[场局轮道次题]/g)].some(m=>m[0]!==a[3]))return;
  const delta=+a[5]-Number(b[5]),unit=a[3];
  const action=kind(a[4])==='胜'?'赢了':kind(a[4])==='成功'?'成功':'答对';
  const value=a[1]+action+a[5]+unit+'，'+b[1]+action+b[5]+unit+'，'+
    (delta===0?'两者相同。':(delta>0?a[1]:b[1])+'多'+Math.abs(delta)+unit+'。');
  return {value,state:{subject:[a[1],b[1]],counts:[+a[5],+b[5]],totals:[+a[2],+b[2]],unit}};
}

export function observedValues(turns:readonly string[]){
  if(!turns.length || turns.some(q=>q.length>95 || /Ao\d|DNF|DNS|去头|计分|只给|只报|小数|保留|取整|解释|过程|去掉|加权|取舍|比赛|排除|来源|查询|时间段|标准差|排名|每分钟|每秒|撤销|换题|重新开始|分组|分别求|众数/i.test(q)))return;
  if(/工作日|周一到周五|周一至周五/.test(turns[0]) && /日均/.test(turns[0]) &&
     observations(turns[0])?.samples.length===5 && !/调休|周末|周六|周日|星期[六日天]/.test(turns.join(''))){
    turns=turns.map(q=>q.replace(/日均/g,'平均数').replace(/^(?:周|星期)([一二三四五])(?:那[趟次天])?/,'第$1次'));
  }
  const seed=turns[0];
  if(!seed.match(metric) || /高于|低于|不超过|最多|最少|多少个|是否|为什么|计算方法|平均速度|速度|小时|第几|一共|[+%＝=]/.test(seed))return;
  const root=observations(seed);
  if(!root || !/^(?:请|计算|算|求|求出)*(?:这组的?)?(?:普通)?(?:平均|均值|中位数|算术平均|极差|总和)/.test(seed.split(/[，,。]/).filter(Boolean).at(-1)!))return;
  const {samples,unit}=root;
  const original=samples.slice();
  let prior=samples.slice();
  // A read (including a comparison) never clears the last write.
  const metrics=seed.match(metric)!;
  const compare=/^(?:刚才|其中|刚刚|这次)?(?:变化的?是|改变的?是|变动的?是)?哪(?:一)?(?:项|个)(?:指标|数值|统计量)?(?:变了|变化了|发生变化|变化更大|变小更多|变大更多)?(?:[，,](?:少|多|相差|差)多少(?:毫米|厘米|千米|米|元|秒|分钟|次|个)?)?[?？。]?$/;
  for(const [i,text] of turns.entries()){
    if(!i)continue;
    // Strip a repeated unit only when it is the source unit, never
    // reinterpret a mismatched dimension as an index or a new value.
    if(compare.test(text) && metrics.length===2)continue;
    const offset=/^(?:如果|若)?(?:这|全部)?([一二三四五六七八九十两\d]+)次(?:读数|测量|记录)?(?:全部|均|都)(多|少)(?:读|记|量|算|写)了?(\d{1,5})(厘米|毫米|千米|米|秒|次|分钟|元|个)[，,](?:校正|修正|更正)(?:以后|之后|后)?(?:平均数|中位数|均值|极差|总和)(?:是多少|呢|为多少)?[。？?]?$/.exec(text);
    if(offset){
      if(integer(offset[1])!==samples.length || offset[4]!==unit)return;
      prior=samples.slice();
      for(let n=0;n<samples.length;n++){
        samples[n]+=(offset[2]==='多'?-1:1)*Number(offset[3]);
        if(samples[n]<0)return;
      }
      continue;
    }
    const normalized=text.replace(/^(?:末|最后一)(次|笔|个|项|条|轮)(?:记录|读数|数值)?(?=改|换|更正|修正|其实是|应为|实际是)/,'第'+samples.length+'$1').replace(/(第[一二两三四五六七八九十0-9]+(?:轮|次|笔|个|项|条))也?(?:修改|改动|调整)(?=为)/,'$1改').replace(/(\d+)(分钟|秒|分|元|毫米|厘米|千米|米|个|次)(?:那[天次笔项])?(?=改为|改成|换成|更正为|修正为)/g,
      (all,n,u)=>u===unit?n:all);
    const edit=/(第[一二两三四五六七八九十\d]+(?:轮|次|笔|个|项|条)(?:数值|值)?(?:记错了?[，,])?|最[大小高低](?:那|的)?(?:笔|数|项|一个)?|\d{1,5})(?:也|实际|其实|本应|应该)?(?:是|为|改为|改成|换成|更正为|修正为)(\d{1,5})(次|秒|分钟|分|元|毫米|厘米|千米|米|个|人|克)?/.exec(normalized);
    if(edit){
      prior=samples.slice();
      const [all,target,value,u]=edit;
      if(/^([毫厘千]米|秒|分钟|元|次|个|米)/.test(normalized.slice(edit.index+all.length)) || u && u!==unit || /\d|改成|减|再加|不要|不改|不算|恢复|[.+%-]/.test(normalized.replace(all,'')))return;
      let index:number;
      if(target.startsWith('第'))index=integer(target.replace(/记错了?[，,]$/,'').replace(/(?:数值|值)$/,'').slice(1,-1))-1;
      else{
        const old=target.startsWith('最')?(/[大高]/.test(target)?Math.max(...samples):Math.min(...samples)):Number(target);
        index=samples.indexOf(old);
        if(index!==samples.lastIndexOf(old))return;
      }
      if(index<0 || index>=samples.length)return;
      samples[index]=Number(value);
    }else if(/\d|改为|改成|换成|删|增|加|减|去掉|补|更正为|恢复|撤|变为|变成|替换|忽略|最初|原始/.test(text) ||
        !text.match(metric) && !/指标|适合|典型|描述/.test(text))return;
  }
  const last=turns.at(-1)!;
  const difference=metrics.length===2 && compare.test(last);
  const contrast=/^(?:现在|那么|那)?(平均数|均值|中位数|极差)比(平均数|均值|中位数|极差)(?:大还是小|高还是低)?[，,]?(?:相差|差)(?:几|多少)(分钟|次|秒|元|毫米|厘米|千米|米|个|人|克|分)?[?？。]?$/.exec(last);
  if(contrast){
    if(contrast[3] && contrast[3]!==unit)return;
    const names=contrast.slice(1,3);
    const vals=names.map(name=>Number(sampleTurn(samples.join('、')+'，求'+name+'，只给数字')?.answer));
    if(!vals.every(Number.isInteger))return;
    const gap=vals[0]-vals[1];
    return {state:{samples,unit,names,vals},value:names[0]+(gap?'比'+names[1]+(gap>0?'大':'小')+Math.abs(gap)+unit:'与'+names[1]+'相等，差为0'+unit)+'。'};
  }
  const q=difference?metrics.join('和')+'变化':last;
  // Refuse a partial projection even when one requested statistic is known.
  if(/分位|大于|小于|高于|低于|多少个|不低于|不超过|否|正确吗|说明|检验|验证|假设|不正确|数据表|计算过程|包括|不含|单独|除了|概率|频率|各占|比率|比例|图|原因|过程|建议|适合|哪个|还是|多[少远重]米|几人|方差|和谁|跳过|涨幅|[+%＝=]/.test(q))return;
  if(/影响|为什么|原因|是否适合|怎么理解|哪|谁|分别是几|排序|最大值|最小值|占比|前后|差距|倍|百分|算式|对比|同时|有没有用|能否说明|如何|哪个|是不是|步骤|相差|比较|意思|原来/.test(q))return;
  const fields=q.match(metric)??(/(?:这|那)(?:两个|两项)(?:指标|值|数)?(?:呢|是多少)?[?？。]?$/.test(q) &&
    seed.match(metric)?.length===2 ? seed.match(metric) : null);
  if(!fields?.length || fields.length>2)return;
  const names=fields.map(f=>f==='平均'?'平均数':f);
  const changed=/变[了化没]|变动|怎么变|有变|不同/.test(q);
  if(changed && prior.every((v,i)=>v===samples[i]))return;
  const read=(v:number[],name:string)=>sampleTurn(v.join('、')+'，求'+name+'，只给数字')?.answer;
  const values=names.map(name=>read(samples,name));
  const was=names.map(name=>read(prior,name));
  if(values.some(v=>!v || !/^\d+(?:\.\d+)?$/.test(v)) || changed && was.some(v=>!v))return;
  if(difference){
    if(new Set(names).size!==2 || changed===false || was.some(s=>!s || !/^\d+$/.test(s)) || values.some(s=>!s || !/^\d+$/.test(s)))return;
    const deltas=values.map((n,i)=>Number(n)-Number(was[i]));
    const bigger=last.includes('变大'),smaller=last.includes('变小');
    const sizes=deltas.map(d=>bigger?d:smaller?-d:Math.abs(d));
    if((bigger||smaller) && Math.max(...sizes)<=0 || /多少/.test(last) && (!last.endsWith(unit) && !last.replace(/[？?。]$/,'').endsWith(unit)))return;
    const value=names.map((name,i)=>name+(!deltas[i]?'不变':(deltas[i]>0?'增加':'减少')+Math.abs(deltas[i])+unit)).join('，')+'。'+
      (/更多|更大/.test(last)?(sizes[0]===sizes[1]?'变化幅度相同。':names[sizes[0]>sizes[1]?0:1]+'变化更大。'):'');
    return {value,state:{original,prior,samples,unit,names}};
  }
  const value=names.map((name,i)=>name+(changed?
    was[i]===values[i]?'不变，仍为'+values[i]+unit:'从'+was[i]+unit+'变为'+values[i]+unit
    :'为'+values[i]+unit)).join('，')+'。';
  return {value,state:{original,prior,samples,unit,names}};
}

// Bind an average format separately from its invalid-attempt count.
// The same timer reducer computes the status for definitions and edits.
// Decline rankings, actual solve lists and rulings requiring sources.
export function averageSemantics(turns:readonly string[]){
  const q=turns.at(-1)?.replace(/\s/g,'');
  if(!q || q.length>75 || /[0-9]秒|\d\.|[+%]|公式|网址|举例|表格|条款|引用|规定|比赛|官方|记录|成绩单|排名|资格|罚|超时|成绩表|计时器|只[要给写]|原因|详细|以及|分别|最多|至少|如果没有|另外|过程|[{}<>]/.test(q))return;
  const format=/ao5|[五5](?:次|把)(?:的|去尾)?平均|平均.{0,5}[五5](?:次|把)/i;
  const scope=turns.slice(-4).map(s=>s.replace(/\s/g,''));
  let start=scope.length-1;
  while(start>=0 && !format.test(scope[start]))start--;
  if(start<0 || scope.slice(start).some(s=>/mo3|[三3](?:把|次)平均|普通平均|算术平均|练习记录|项目排名|新问题|换个话题|Ao(?!5)\d/i.test(s) ||
      !/平均|DN[FS]|五把|单次/i.test(s)))return;
  const state={format:'Ao5',discardBest:1,discardWorst:1,kept:3};
  if(format.test(q) && /三阶|速拧|ao5|去尾|一轮/i.test(q) && /除以[五5]|去尾怎么算/.test(q) &&
     !/DN[FS]|不[是用]|不该|还是|[零一二两三四六七八九01-46-9]/i.test(q.replace(/一轮|三阶/g,'')))
    return {state,value:'五次去尾平均会去掉一次最好成绩和一次最差成绩，剩下三次的总和除以 3。'};
  if(/单次/.test(q) && /有效/.test(q) && /最快|最[好佳]/.test(q) &&
     /仍|还|这[种个]/.test(q) && !/计入|判|取消|排名|纪录|无效|作废|DNF|DNS/.test(q) &&
     scope.slice(start,-1).some(s=>/DN[FS]/i.test(s)))
    return {state,value:'仍然有效。平均成绩为 DNF 并不会使已经有效的单次失效，最快单次取有效成绩中的最好一次。'};
  if(!/平均/.test(q) || !/有效|还有吗|能算|算得出|有成绩/.test(q) ||
     /第|不算|不是|加上|又有|再多|另一|多[少久]|[零六七八九06-9]|无效|都算|一半|或|为何|为什么/.test(q))return;
  const normalized=q.replace(/([一二两三四五1-5])([把次个])(?:是|为)?(DN[FS])/ig,'$1$2$3');
  const count=normalized.match(/[一二两三四五1-5][把次个]DN[FS]/ig);
  if(count?.length!==1 || normalized.match(/DN[FS]/ig)?.length!==1)return;
  const edit=/改成|改为|换成/.test(q) && scope.slice(start,-1).some(s=>/DN[FS]/i.test(s));
  if(!edit && !/其余|剩下|其他|只有|仅有/.test(q))return;
  const result=validityProjection(['Ao5',normalized+(edit?'，其余有效':'')]);
  return result && {...result,state:{...result.state,...state}};
}

// Invalid attempts are outcomes, not zeros or absent rows. Execute the
// same trimming policy as the timer, never infer it from model text.
export function validityProjection(turns:readonly string[]){
  const q=turns.at(-1)??'';
  if(!q || q.length>70 || !/DNF|DNS/i.test(q) || !/Ao5|五次平均|五把平均/i.test(turns.slice(-2).join(' ')) ||
     /举例|规则|比赛|公式|链接|算式|过程|只|分别|换成三(?:次|把)平均|去掉|[0-9]秒|另外一组|跟|还是|具体|为何|为什么|Ao(?!5)\d/.test(q.replace('只有','')) ||
     /DNF.*DNS|DNS.*DNF|至少|最多|超过|不到|不止|不是|取消|没出现|没有|不算|第[一二三四五\d]/i.test(q))return;
  const count=/([一二两三四五1-5])(?:次|把|个)(DNF|DNS)/i.exec(q.replace(/\s/g,''));
  if(!count || !/其余|其他|另外|剩下|只有|仅有/.test(q) || !/有效|正常/.test(q))return;
  const invalid=integer(count[1]);
  const others=/(?:另(?:外)?|其余|剩下)([一二两三四五1-5])(?:把|次|个)/.exec(q);
  if(others && integer(others[1])+invalid!==5 || /原因|还有几|还要|哪|分别|计入|算作|会影响|多[少久]|步骤|能否提交|处罚|怎么判|其他项目|均值|最快|最慢|一次.*两次|最差/.test(q))return;
  const valid=Number.isFinite(suppliedAverage(Array.from({length:5},(_,i)=>i<invalid?count[2].toUpperCase():'1'),5));
  const value=valid?'Ao5 有效。去掉唯一的无效成绩和最快的一把，取其余三把的平均。':
    'Ao5 为 DNF。去掉最好和最差各一把后，计入平均的三把中仍有无效成绩。';
  return {value,state:{invalid,valid,format:'Ao5'}};
}

// Ranking by points requires an explicit direction. Keep adjustments
// keyed by name, and reject ties and compound edits we cannot certify.
export function scoreProjection(turns:readonly string[]){
  const fields=turns[0].split(/[，,、。?？]/).filter(Boolean);
  const values=new Map<string,number>();
  while(fields.length){
    const row=/^([一-龥A-Za-z]{1,5})\s*(\d{1,5})分$/.exec(fields[0]);
    if(!row)break;
    if(values.has(row[1]))return;
    values.set(row[1],Number(row[2]));
    fields.shift();
  }
  if(values.size<2 || values.size>16 || fields.length!==2)return;
  const direction=/^(?:分|得分|积分)(?:数)?([高低])的?(?:排|在)(?:在)?前(?:面)?$/.exec(fields[0]);
  if(!direction)return;
  const actions=new RegExp('^('+[...values.keys()].join('|')+')(?:被)?(加|扣|补回|扣掉|加上)([一二两三四五六七八九十]|\\d{1,5})分$');
  let query=fields[1];
  let value='';
  for(const [i,row] of turns.entries()){
    if(i){
      const parts=row.replace(/[。?？]$/,'').split(/[，,]/);
      if(parts.length>2)return;
      query=parts.pop()!;
      if(parts.length){
        const op=actions.exec(parts[0]);
        if(!op)return;
        const [,name,verb,amount]=op;
        values.set(name,values.get(name)!+(verb.startsWith('扣')?-1:1)*integer(amount));
      }
    }
    const order=[...values].sort((a,b)=>(direction[1]==='高'?-1:1)*(a[1]-b[1]));
    if(new Set(values.values()).size!==values.size)return;
    const rank=/^(?:现在)?第([一二两三四五六七八九十]|\d{1,2})名(?:是谁|是哪(?:支|队|位)|呢)?$/.exec(query);
    if(rank && order[integer(rank[1])-1])value=order[integer(rank[1])-1][0];
    else if(/^(?:名次)?(?:重新|再)?排(?:一下|序|名次|名|个序)$/.test(query))
      value=order.map(([name,points])=>name+points+'分').join('、');
    else return;
  }
  return {value,state:{direction:direction[1],scores:Object.fromEntries(values),query}};
}

// A ratio is a pair of quantities, not a percentage attached to the last
// mentioned object. An edit changes exactly one field in one named row.
// Preserve every denominator until a user explicitly replaces it.
export function measuredFractions(turns:readonly string[]){
  const [root]=turns;
  if(!root || turns.some(t=>t.length>120 || /合格|加权|等权|平均|权重|只|不计|不算|排除|撤销|如果|假设|为什么|解释|过程|四舍五入|取整|小数|正确吗|百分之|占比|最低|至少|不超过|比率之和/.test(t)))return;
  const columns=[...root.matchAll(/(第[一二三四五]|[甲乙丙丁])([场次项科])满分(\d{1,5})分?[,，]?(?:实际)?得(?:了|分)?(\d{1,5})分?/g)];
  if(columns.length<2 || columns.length>5 || columns.length*2!==root.match(/\d+/g)?.length ||
     !columns.every(m=>m[2]===columns[0][2]) || !/得分率/.test(root))return;
  const rows=columns.map(m=>({name:m[1]+m[2],earned:Number(m[4]),max:Number(m[3])}));
  if(new Set(rows.map(r=>r.name)).size!==rows.length || rows.some(r=>!r.max || r.earned>r.max))return;
  const target=new RegExp('^('+rows.map(r=>r.name).join('|')+')(?:的)?(满分|得分|成绩)?(?:实际是|改成|改为|换成|更正为|是)([0-9]{1,5})分?$');
  let value='';
  for(const [i,request] of turns.entries()){
    const fields=request.replace(/[？?。]$/,'').split(/[,，。]/);
    const q=fields.pop()!;
    if(i){
      if(fields.length>1)return;
      if(fields.length){
        const change=target.exec(fields[0]);
        if(!change)return;
        const row=rows.find(r=>r.name===change[1])!;
        if(change[2]==='满分')row.max=Number(change[3]);
        else row.earned=Number(change[3]);
        if(!row.max || row.earned>row.max)return;
      }
    }
    const hits=rows.reduce((a,r)=>a+r.earned,0),total=rows.reduce((a,r)=>a+r.max,0);
    if(/^(?:现在|新的?|更新后|修改后|两[场次科项]|合计|合并|总)*得分率(?:变成|是|为)?(?:多少|呢)?$/.test(q)){
      if(hits*10000%total)return;
      value=hits+' ÷ '+total+' = '+hits*100/total+'%。';
    }else if(/^(?:改完之后|现在|改后|这时)?哪[次场科项]得分率(?:更|最)高$/.test(q)){
      const ranked=rows.slice().sort((a,b)=>b.earned*a.max-a.earned*b.max);
      if(ranked[0].earned*ranked[1].max===ranked[1].earned*ranked[0].max)return;
      value=ranked[0].name;
    }else if(rows.length===2 && /^(?:两[场次项科])?(?:得分率)?相差(?:多少|几)个百分点$/.test(q)){
      const [a,b]=rows,delta=Math.abs(a.earned*b.max-b.earned*a.max);
      if(delta*10000%(a.max*b.max))return;
      value=delta*100/(a.max*b.max)+'个百分点';
    }else return;
  }
  return {value,state:{rows}};
}

// Each correction is a transfer, not an additional attempt. The neutral
// class may have an unknown starting count only when its weight is zero.
// Keep the original snapshot for comparisons, never read back a draft total.
type Outcome='correct'|'wrong'|'blank';
const outcome=(s:string):Outcome=>/没|未|空/.test(s)?'blank':s.includes('对')?'correct':'wrong';
// Count transfers and weight changes are distinct operations. Keep the
// category identity on both sides of a correction, independent of word
// order. Reject an incomplete ledger rather than guessing the other side.
export function weightedOutcomes(turns:readonly string[]){
  if(!turns.length || turns.length>10 || turns.some(q=>q.length>150 ||
    /如果|假设|撤回|取消|比较|推导|解释|只给|只要|分别|不是|不要|最低|最高|(?:多少|几)场|几次|排名/.test(q)))return;
  const [root,...rest]=turns.map(q=>q.replace(/[，。、,；;？?\s]/g,''));
  type Key='胜'|'平'|'负';
  const weight=new Map<Key,number>(), counts=new Map<Key,number>();
  const scored=root.replace(/([胜平负])(?:局|场|一场|1场)?(?:算|积|加|记|得|扣)?(-?\d{1,3})分/g,
    (token,k:Key,n:string)=>{
      if(weight.has(k))return token;
      weight.set(k,token.includes('扣')?-Number(n):Number(n));
      return '';
    });
  const label=scored.replace(/([一二三四五六七八九十两]|\d{1,4})([胜平负])/g,(token,n:string,k:Key)=>{
    if(counts.has(k))return token;
    counts.set(k,integer(n));
    return '';
  });
  if(weight.size!==3 || counts.size!==3 ||
     !/^(?:[一-龥]{0,5}赛)?(?:[一-龥]{1,4}队)?(?:的)?(?:总?积分|总?得分|总分)(?:是|有|为)?(?:多少|几)分?$/.test(label))return;
  const result=(x:string):Key=>/平/.test(x)?'平':/[胜赢]/.test(x)?'胜':'负';
  const query=/(?:现在|目前)?(?:积分|总分|得分)?(?:变成|合计|一共|共|为|是)?(?:多少|几)分?$|(?:按[一-龥]{0,6}战绩)?重算(?:积分|总分)?$/;
  for(const row of rest){
    const q=row.replace(query,'');
    const move=/^(?:其中|将|把)?([一二三四五六七八九十两]|\d+)场([胜负平])局?(?:改判为|改成|判为|改为)([胜负平])局?$/.exec(q);
    const add=/^(?:接着|然后|之后|又|再|新|又有)*(胜|赢|平|负|输)了?([一二三四五六七八九十两]|\d+)场$/.exec(q);
    const rate=/^(?:从(?:头|赛季初)开始)?每([胜负平])(?:一场)?(?:只|改为|改成)?(?:算|得|记|积)?(\d{1,3})分$/.exec(q);
    if(move){
      const n=integer(move[1]),from=result(move[2]),to=result(move[3]);
      if(from===to || n>counts.get(from)!)return;
      counts.set(from,counts.get(from)!-n);
      counts.set(to,counts.get(to)!+n);
    }else if(add){
      const key=result(add[1]);
      counts.set(key,counts.get(key)!+integer(add[2]));
    }else if(rate)weight.set(result(rate[1]),Number(rate[2]));
    else return;
  }
  const rows=Array.from(weight,([kind,points])=>({kind,points,count:counts.get(kind)!}));
  if(rows.some(r=>r.count<0 || !Number.isSafeInteger(r.count)))return;
  const total=rows.reduce((sum,r)=>sum+r.points*r.count,0);
  return {state:{rows,total},value:rows.map(r=>r.count+' × '+(r.points<0?'('+r.points+')':r.points)).join(' + ')+' = '+total+' 分。'};
}

export function outcomeLedger(turns:readonly string[]){
  const scored=weightedOutcomes(turns);
  if(scored)return scored;
  if(!turns.length || turns.length>10 || turns.some(t=>t.length>130 || /分别|说明|解释|过程|步骤|算式|百分|只|比率|及格|题数|几道|总共多少题|多少道|哪|假如|如果|可能|不是|不再|不要|撤回|撤销|取消|翻倍|至少|最多|换题/.test(t)))return;
  const clean=(s:string)=>s.replace(/[\s，,。？?、；;]/g,'').replace(/未作答|未答|空着|没作答/g,'没答');
  const root=/^(?:训练赛|答题|测验|(?:知识)?竞答|竞赛|测试|考试|计分规则|每)?答对(?:一|1)(?:题|道)(?:加|积|得|记)(\d{1,3})分答错(?:一|1)(?:题|道)(?:扣|减)(\d{1,3})分没答(?:记|得|算)?(?:0分|零分|不得分|不计分)答对(\d{1,5})题答错(\d{1,5})题(?:没答(\d{1,5})题)?(?:共|一共|总共|总分|得分|能得|得|计|是|为)*(?:几|多少)分?$/.exec(clean(turns[0]));
  if(!root)return;
  const weight={correct:+root[1],wrong:-root[2],blank:0};
  const counts={correct:+root[3],wrong:+root[4],blank:root[5]?+root[5]:null};
  const original={...counts};
  const total=()=>counts.correct*weight.correct+counts.wrong*weight.wrong;
  const initial=total();
  let before=initial,delta=0;
  for(const turn of turns.slice(1)){
    const q=clean(turn);
    if(/^(?:相比|比|跟|和)(?:刚开始|原先|最初|最早|一开始|原来|第一次(?:统计)?的?)(?:还没改|没改前|还没更正)?(?:的时候|时)?(?:一共|总共|总分)?(?:相比)?(?:多|少|涨|降|增加|减少|变化|相差|提升)(?:了)?(?:多少|几)分$/.test(q)){
      delta=total()-initial;
      continue;
    }
    const change=/^(?:有|现在|再|又|把|将)*([一二两三四五六七八九十]|\d{1,4})(?:道|题)(?:原本|原来)?(没答|答对|答错|错|对)(?:题|的)?(?:现在|这次|又)?(?:算作|算|改为|改判为|判为|改成|改算|更正为)了?(答对|答错|对|错|没答)(?:其他照旧|其余不变|重算|重新计分|现在|总分|得分|积分|一共|共|得|是|为|几分|多少分|呢)*$/.exec(q);
    if(!change)return;
    const n=integer(change[1]),from=outcome(change[2]),to=outcome(change[3]);
    const available=counts[from],dest=counts[to];
    if(n<=0 || from===to || (available!==null && available<n))return;
    before=total();
    if(available!==null)counts[from]=available-n;
    if(dest!==null)counts[to]=dest+n;
    if(total()-before!==n*(weight[to]-weight[from]))return;
  }
  const comparison=/^(?:相比|比|跟|和)/.test(clean(turns.at(-1)!));
  const value=comparison?'与最初相比，'+(delta===0?'分数不变，差 0 分':(delta>0?'增加 ':'减少 ')+Math.abs(delta)+' 分')+'。':
    counts.correct+' × '+weight.correct+' - '+counts.wrong+' × '+(-weight.wrong)+' = '+total()+' 分。';
  return {value,state:{weight,original,counts,initial,before,total:total()}};
}

// Pooling observations and averaging per-group rates are different reads
// over the same ledger. An edit changes a cell, not the aggregation.
export function groupedRate(rows:readonly string[]){
  if(!rows.length || rows.length>7 || rows.some(q=>q.length>100 || /[.%+*/=]|只给|只报|假设|保留|四舍五入|表格|去掉|不含|撤销|忽略|排除|删除|换题|时间|排名/.test(q)))return;
  const number=(n:string)=>String('零一二三四五六七八九十'.indexOf(n.replace('两','二')));
  const first=rows[0].replace(/\s/g,'').replace(/^([二两三四五六七八九十])(次|轮|组|批)(?:考试|测验|小测|练习|测试)?分别(?:是|为)([^，,。]+)/,
    (raw,count:string,unit:string,source:string)=>{
      const blocks=source.split(/[、和与]/);
      if(blocks.length!==Number(number(count)) || !blocks.every(b=>/^\d+题(?:里|中)?(?:做|答)对\d+题$/.test(b)))return raw;
      return blocks.map((b,i)=>'第'+'一二三四五六七八九十'[i]+unit+b.replace(/里|中/,'')).join('，');
    });
  const pieces=first.split(/[，,；;。？?]/).filter(Boolean);
  const query=pieces.pop()??'';
  const population=/通过率|过关率|合格率|达标率/.test(query);
  if(!(population || /正确率|准确率/.test(query)) || !/合|共|总体|整体|总的|全体/.test(query) || /分别|各|多少人|几题|平均|\d|为什么/.test(query))return;
  const groups=new Map<string,{total:number;hits:number}>();
  let status='';
  for(const part of pieces){
    if(population){
      const row=/^([甲乙丙丁戊己庚辛壬癸A-Z]组|第[一二三四五六七八九十\d]+组)(?:共|有)?(\d{1,5})人(?:中|里|当中)?(?:有)?(\d{1,5})人(通过|过关|合格|达标)$/.exec(part);
      if(!row || groups.has(row[1]) || !+row[2] || +row[3]>+row[2] || status && status!==row[4])return;
      status=row[4];
      groups.set(row[1],{total:+row[2],hits:+row[3]});
      continue;
    }
    const m=/^(?:练习|测试)?(第[一二两三四五六七八九十\d]+[天轮组次日批])(?:共|一共)?(?:做了?|有|答了?)?(\d{1,5})(?:道题?|题)(?:答对了?|做对了?|对了?)(\d{1,5})(?:道题?|题)$/.exec(part);
    if(!m || groups.has(m[1]) || !+m[2] || +m[3]>+m[2])return;
    groups.set(m[1],{total:+m[2],hits:+m[3]});
  }
  if(groups.size<2 || new Set([...groups.keys()].map(k=>k.at(-1))).size!==1)return;
  let equal=false,switched=false,explain=false,compare=false;
  for(const turn of rows.slice(1)){
    const change=population?/^(?:若|如果)?([甲乙丙丁戊己庚辛壬癸A-Z]组|第[一二三四五六七八九十\d]+组)(通过|过关|合格|达标|总)人数(?:上调|下调|调整|改|换|变|更正|修正)(?:为|成|到)(\d{1,5})人[，,]/.exec(turn):/^(?:若|如果)?(第[一二两三四五六七八九十\d]+[天轮组次日批])(?:实际|其实|更正为)?(做了|共做|答对|做对)(?:了|改成|改为)?(\d{1,5})(?:道题?|题)[，,]/.exec(turn);
    const q=turn.slice(change?.[0].length??0);
    if(change){
      const g=groups.get(change[1]);
      if(!g)return;
      if(population && change[2]!=='总' && change[2]!==status)return;
      if(population?change[2]!=='总':/对/.test(change[2]))g.hits=+change[3];else g.total=+change[3];
      if(!g.total || g.hits>g.total)return;
    }
    if(/\d|不要|除外|不再|不算|相差|几个|分别|还是|差多少|绝对|百分点|而非|合格(?!率)|加权|不是|取消|未通过|不合格|未达标|没过/.test(q))return;
    compare=/不同|一样|相同/.test(q) && /题数|合并|汇总|合起来/.test(q);
    explain=/为什么|为何|怎么会/.test(q) && /两种|差别|不同|不一样/.test(q);
    if(explain){
      if(!switched || change)return;
      continue;
    }
    const byGroup=/同等权重|等权|再取平均|再平均|权重相同|权重相等|算术平均/.test(q);
    const pooled=/合并|合起来|总体|整体|总正确率|按题数|加总|全体|按总人数/.test(q);
    if(byGroup===pooled || !compare && !(population && /按(?:全体人|总人)数统计/.test(q)) && !/率|平均|等权/.test(q))return;
    switched ||= byGroup!==equal;
    equal=byGroup;
  }
  const data=[...groups.values()];
  const total=data.reduce((s,g)=>s+g.total,0),hits=data.reduce((s,g)=>s+g.hits,0);
  const pooled=hits/total,mean=data.reduce((s,g)=>s+g.hits/g.total,0)/data.length;
  const pct=(n:number)=>Number((n*100).toFixed(8))+'%';
  const state={groups:Object.fromEntries(groups),hits,total,equal,explain};
  if(population){
    if(compare || [pooled,mean].some(x=>Math.abs(x*10000-Math.round(x*10000))>1e-8))return;
    if(explain){
      if(Math.abs(pooled-mean)<1e-9)return;
      return {state,value:'全体按人数加权，'+hits+' ÷ '+total+' = '+pct(pooled)+'。直接平均时各组等权，得到'+pct(mean)+'。各组人数和比例都有差异，所以结果不同。'};
    }
    return {state,value:equal?'各组等权的算术平均为'+pct(mean)+'。':'共'+total+'人，'+hits+'人'+status+'，比例为'+pct(pooled)+'。'};
  }
  if(compare){
    if(!switched || Math.abs(pooled-mean)>1e-9 || Math.abs(pooled*10000-Math.round(pooled*10000))>1e-8)return;
    return {state,value:'相同，合并正确率和各组正确率的算术平均都是'+pct(pooled)+'。'};
  }
  if(explain){
    if(Math.abs(pooled-mean)<1e-9)return;
    return {state,value:'合并时每道题权重相同，题量大的组影响更大。直接平均各组正确率时每组权重相同。各组题量和正确率都有差异，所以两种结果不同。'};
  }
  const rate=equal?mean:pooled;
  if(Math.abs(rate*10000-Math.round(rate*10000))>1e-8)return;
  return {state,value:equal?'各组等权，平均正确率为'+pct(rate)+'。':'合计答对'+hits+'题，共'+total+'题，正确率为'+pct(rate)+'。'};
}
