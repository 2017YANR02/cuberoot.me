// User-defined per-unit cost plus a fixed component. Reapply one transition
// at a time to immutable snapshots. Changing a projection cannot change units.
type Cost={count:number;rate:number;fixed:number};
const n='(\\d{1,5}|[一二两三四五六七八九十])';
const read=(s:string)=>/^\d+$/.test(s)?Number(s):'零一二三四五六七八九十'.indexOf(s.replace('两','二'));
const total=(v:Cost)=>v.count*v.rate+v.fixed;
const currency='(?:运费|邮费|快递费?|包装费|配送费|服务费|手续费)';
const fixedLabel=new RegExp(currency);
// Allow a product noun between the measure and price. Reject qualifiers
// that make the amount a discount, limit or variable charge.
const product='(?:(?!单价|收费|运费|邮费|高于|低于|起步|至少|至多|大约|不到|[约减满起加折优惠再共含另不超少多买每送省涨降免值一二三四五六七八九十两])[一-龥]){0,5}?';
const price=new RegExp('(?:每|一)([台支本张套箱件个天日份桶盒瓶袋包时])'+product+'(?:单价|售价|收|要|租金|是|为)?'+n+'元');

export function costProjection(requests:string[]){
  if(!requests.length || requests.some(q=>q.length>120 || /[.a-z%％]|\d{6}|[一二两三四五六七八九十]{2}|[折税角]|均摊|平分|全免|分开|分批|分别|逐|每人|每天.*每|退货|免邮|预算够|找零|利润|退款|小数|解释|过程|算式|列式|单位换算|现金|折扣|美元|欧元|每件.*运费也|(?:不|别|勿)(?:要)?(?:把|改|算|计|含|降|减|加|取消)|[+*/-]/i.test(q)))return;
  const [root,...edits]=requests.map(q=>q.replace(/\s/g,''));
  if(!edits.length && /怎么算/.test(root))return;
  const per=price.exec(root);
  if(/如何算|为什么|分别|每\S{0,3}再加|按件|按箱|免去|免除|两种|涨幅|一半/.test(requests.join('')))return;
  if(!per || !/总|合计|付|实花|花[了费]|多少钱|多少元|开支|支出|含运费多少|一共/.test(root) ||
    /减少|便宜|下调|优惠|减免|含|包含|已计入|另收.{0,6}每|按次|第二|赠|送一|增加/.test(root))return;
  const fixed=new RegExp(currency+'(?:一单|为|是)?'+n+'元').exec(root)??new RegExp(n+'元'+currency).exec(root);
  if(!fixed || /(?:每|按).{0,3}(?:加收|收取|计)[^，。]{0,3}(?:运费|邮费)/.test(root) || (root.match(/元/g)?.length??0)>3 || /每[^，。；]{0,4}(?:运费|配送费|包装费)\d+元/.test(root))return;
  const unit=per[1];
  const remainder=root.replace(per[0],'').replace(fixed[0],'');
  const count=new RegExp(n+unit).exec(remainder);
  if(!count || /\d|元(?![？?。]|$)/.test(remainder.replace(count[0],'')))return;
  const base:Cost={count:read(count[1]),rate:read(per[2]),fixed:read(fixed[1])};
  if(base.count<=0 || base.rate<=0 || base.fixed<0)return;
  let state=base,prior=base;
  let compare:Cost|undefined;
  for(const q of edits){
    compare=undefined;
    if(/(?:比|对照|相比|相差)/.test(q) && /多|少|增加|追加|减少|差|节省/.test(q)){
      if(/\d|改为|改成|再买|换成/.test(q))return;
      if(/最初|最开始|一开始|原始|没.{1,6}没/.test(q))compare=base;
      else if(/刚才|上轮|上次|上一/.test(q))compare=prior;
      else return;
      continue;
    }
    if(/^(?:那|现在|更新后|再算|重算|请|只给|只报|只要|总价|总额|合计|多少|数字|元|呢|[，。？?])+$/u.test(q))continue;
    if(/对比|变化|变动|比上|差几|多花|省了|差多少|多付|少付|每人|退|折|没有|不是|不变成|撤销|撤回|别改|改回/.test(q))return;
    const when=new RegExp('满'+n+unit+'(?:以后|后|起)?').exec(q);
    if(when && state.count<read(when[1]))return;
    const body=(when?q.replace(when[0],''):q).replace(/(?:运费|邮费|包装费|单价)(?:照旧|不变|不动)/g,'');
    const tokens=[...body.matchAll(new RegExp(n+'(元|'+unit+')','g'))];
    if(tokens.length!==1 || /\d/.test(body.replace(tokens[0][0],'')))return;
    const [,digits,measure]=tokens[0];
    const value=read(digits);
    if(value<0)return;
    const field=measure===unit?'count':fixedLabel.test(body)?'fixed':'rate';
    if(field==='rate' && !new RegExp('单价|每'+unit+'|日租|每天|一'+unit).test(body))return;
    if(field==='fixed' && /每|单价/.test(body))return;
    if(field==='count' && /免费|赠送|另付|另收|再付(?!一次)|运费也|邮费也/.test(body.replace('不用再付','')))return;
    const op=body.slice(0,tokens[0].index);
    const set=/改成|改到|改为|调整为|换成|降到|涨到|降至|变成|变为|更正为|改收/.test(op);
    const add=/涨[了价]?|追加|补[了买订]?|多买|加买|续[租了]?|增加|又买|再买|多订/.test(op);
    const subtract=/少买|便宜|减[少了去]?|降[了价]?|优惠|取消|少订/.test(op);
    if(!set && add===subtract)return;
    prior=state;
    state={...prior,[field]:set?value:prior[field]+(add?value:-value)};
    if(state.count<=0 || state.fixed<0 || state.rate<0)return;
  }
  const current=total(state),delta=compare?current-total(compare):undefined;
  const q=requests.at(-1)!;
  if(delta!==undefined && (delta<0 && /多花|追加|多付/.test(q) || delta>0 && /节省|少花/.test(q)))return;
  const result=delta===undefined?current:Math.abs(delta);
  return {state:{initial:base,current:state,compare,unit,total:current,delta},value:String(result)+(/只.{0,3}(数字|数值)/.test(q)?'':'元')};
}

// Model a schedule as a start, a set of equal work intervals and the
// gaps BETWEEN them. Duration, clock and delta are views of the same state.
export function cycleProjection(requests:string[]){
  if(!requests.length || requests.some(s=>s.length>115 || /[.+*/-]|\d{5}|[一二两三四五六七八九十]{2}|小时|半|次日|跨|提前结束|不改|不要|除外|过程|解释|列式|为什么|分别|每隔|结束后|最后也/.test(s)))return;
  const [source,...edits]=requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')
    .replace(/[一二两三四五六七八九十](?=分钟|节|段|场|轮|组|次|首)/g,s=>String(read(s))));
  const startAt=/(\d\d?)(?:点|:)(\d\d)(?:分)?/.exec(source);
  const count=/(\d+)(节|场|段|轮|组|首)/.exec(source);
  if(!startAt || !count || +startAt[1]>=24 || +startAt[2]>=60 || +count[1]<2 ||
      !/几点|何时/.test(source) || !/结束|散场|下课|完工|收工/.test(source))return;
  const work=new RegExp('每'+count[2]+'(?:用时|长|为)?(\\d+)分钟').exec(source);
  const rest=/(?:中间|之间|间隔|课间|换曲)(?:各用|各|都|每次)?(?:休息|停留|停|休)?(\d+)分钟/.exec(source);
  if(!work || !rest || source.match(/\d+/g)?.length!==5)return;
  let start=+startAt[1]*60+Number(startAt[2]),minutes=+work[1],gap=+rest[1],gaps=+count[1]-1;
  const duration=()=>minutes*Number(count[1])+gap*gaps;
  const baseline=start+duration();
  let diff=false,extra=0;
  for(const text of edits){
    const q=text.replace(/[。?]/g,'');
    diff=false;
    if(/比|相比|对照/.test(q) && /最初|原来|原定|一开始/.test(q) && /早|晚|相差/.test(q) && !/\d/.test(q)){diff=true;continue;}
    if(/^(?:现在|那|最终|几点|何时|能|结束|散场|呢|重新算)+$/.test(q))continue;
    if(/^(?:去掉|取消)(?:最后|第1|第一)(?:一?个|一次)?(?:课间|休息|间隔)(?:,几点能?结束|,何时结束|呢)?$/.test(q)){
      if(gaps!==Number(count[1])-1)return;
      gaps--;continue;
    }
    const pause=/^(?:中途)?(?:另加|额外)(?:休息|停留)(?:(\d+)分钟|一刻钟)(?:,.*时间)?$/.exec(q);
    if(pause){extra+=Number(pause[1]??15);continue;}
    const each=new RegExp('^(?:只)?(?:改为|改成)每'+count[2]+'(\\d+)分钟(?:,散场时间呢|,几点结束)?$').exec(q);
    if(each){minutes=Number(each[1]);continue;}
    const delta=/(迟|晚|推迟|提前|延后)(?:了)?(\d+)分钟/.exec(q);
    const set=/(?:改为|改成|调到|变为)(\d+)分钟/.exec(q);
    if(q.match(/\d+/g)?.length!==1)return;
    if(delta && /开始|开场|开讲|开工|出发/.test(q) && !/结束|休息|间隔/.test(q))start+=(delta[1]==='提前'?-1:1)*Number(delta[2]);
    else if(set && /休息|间隔|课间/.test(q) && !/最后|第/.test(q))gap=Number(set[1]);
    else if(set && q.includes('每'+count[2]) && !/间隔|休息/.test(q))minutes=Number(set[1]);
    else return;
  }
  const end=start+duration()+extra,change=end-baseline;
  if(start<0 || end>=1440 || !minutes || baseline>=1440)return;
  const value=diff?(change>0?'晚':change<0?'早':'')+Math.abs(change)+'分钟':
    String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0');
  return {state:{baseline,start,duration:duration()+extra,end,change,minutes,gap,gaps},value};
}

// Keep the source, exclusions and per-piece adjustments separate. Derive
// both projections each time, including after a display-only turn. Never
// reconstruct an input from a rounded or failed assistant response.
export function splitDuration(requests:string[]){
  if(!requests.length || requests.some(q=>q.length>140 || /[.％%+*/-]|\d{6}|[一二两三四五六七八九十]{2}|倍速|舍入|过程|算式|步骤|解释|(?<!头尾)分别|撤销|忽略|取消|不要|不再|之前|原版/.test(q)))return;
  const turns=requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')
    .replace(/[一二两三四五六七八九十](?=段|秒)/g,w=>String(read(w))).replace(/(段数改[为成])([一二两三四五六七八九十]|\d+)(?=[,。?!]|$)/g,(_,label:string,v:string)=>label+read(v)+'段'));
  // Canonicalize paired edits before replay. Both cuts still go through
  // the same duplicate, positivity and divisibility checks as individual ones.
  turns[0]=turns[0].replace(/^1段(?=音|素材|影片|视频)/,'')
    .replace(/头尾分别(剪掉|剪去|裁掉|裁去|去掉)(\d+)秒和(\d+)秒/,'片头$1$2秒,片尾$1$3秒');
  const input=/^(?:把|将)?(?:音轨|录音|音频|视频|影片|素材)?(?:总长|时长|长|共|为)?(\d+)分(?:钟)?(\d+)秒/.exec(turns[0]);
  if(!input || +input[2]>=60)return;
  const original=+input[1]*60+Number(input[2]);
  let head=0,tail=0,pieces=1,perEdit=0,view:'part'|'total'|'count'='total',mixed=false;
  // Retain edits as bounded ranges. A subtotal query cannot silently
  // assign the changed length to every segment or discard untouched ones.
  const ranges:{from:number;to:number;delta:number}[]=[];
  const length=()=> (original-head-tail)/pieces+perEdit;
  const positive=()=>[0,...ranges.flatMap(r=>[r.from,r.to])].every(i=>i>=pieces ||
    length()+ranges.reduce((n,r)=>n+(i>=r.from && i<r.to?r.delta:0),0)>0);
  for(const [index,turn] of turns.entries()){
    let text=index===0?turn.slice(input[0].length):turn;
    if(!text)return;
    if(!text.replace(/[,。;?!]/g,''))return;
    const seen=new Set<string>();
    for(const clause of text.split(/[,。;?!]/).filter(Boolean)){
      let c=clause.replace(/^(?:改成|改为)(?=均分|等分|平分)/,'')
        .replace(/^净长/,'总长').replace(/^(每段|各段)(?:长度)?用秒给$/,'$1几秒');
      if(pieces>1 && /^(每段|各段)呢$/.test(c))c='每段几秒';
      c=c.replace(/^(先|再)?(剪去|剪掉|裁去|裁掉|去掉)(片头|片尾)(\d+秒)$/,'$3$2$4')
        .replace(/^剩余/,'还剩').replace(/^(每段|各段)长(?=多少秒)/,'$1').replace(/^(合起来|合计|拼起来)还剩/,'$1');
      const resize=/^(?:总长|时长|总时长)不变(?:改为|改成|调整为|换成)?每段(\d+)秒$/.exec(c);
      if(resize){
        const span=Number(resize[1]);
        if(!span || ranges.length || perEdit || seen.size || (original-head-tail)%span)return;
        pieces=(original-head-tail)/span;
        if(pieces<1)return;
        seen.add('split');view='count';continue;
      }
      if(/^(?:共|需|需要|分成|可以分成|有)?(?:几|多少)段$/.test(c) && pieces>=1){
        if(seen.has('ask'))return;
        seen.add('ask');view='count';continue;
      }
      const range=/^(?:现在|再|将|把)?(前|头|末|最后)(\d+)段(?:每段|各|都)(?:再)?(剪掉|剪去|删掉|去掉?|缩短|减去|减少|延长|加上?|增加)(\d+)秒$/.exec(c);
      if(range){
        const count=Number(range[2]);
        if(pieces<2 || !count || count>pieces || seen.has('edit'))return;
        const from=/前|头/.test(range[1])?0:pieces-count;
        const delta=Number(range[4])*(/延长|加/.test(range[3])?1:-1);
        ranges.push({from,to:from+count,delta});
        seen.add('edit');view='total';continue;
      }
      const cut=/^(?:先|再)?(?:剪去|剪掉|裁去|裁掉|去掉)(\d+)秒(片头|片尾)|^(片头|片尾)(?:再)?(?:剪去|剪掉|裁去|裁掉|去掉)(\d+)秒/.exec(c);
      if(cut){
        const key=cut[2]??cut[3];
        if(seen.has(key)||pieces!==1||(key==='片头'?head:tail))return;
        seen.add(key);
        if(key==='片头')head=Number(cut[1]??cut[4]);else tail=Number(cut[1]??cut[4]);
        c=c.slice(cut[0].length);
      }
      const split=/^(?:平均分成|等分成?|均分为?|平分成?|拆成?|(?:只)?(?:把)?段数改[成为]|(?:总长不变)?现在拆)(\d+)段/.exec(c);
      if(split){
        if(seen.has('split') || perEdit || ranges.length || +split[1]<2 || pieces===1 && !/均|等分|平分/.test(split[0]))return;
        pieces=+split[1];view='part';seen.add('split');
        c=c.slice(split[0].length);
      }
      const edit=/^(?:若|如果)?(?:每|各)段(?:都)?(延长|增加|加上?|添|缩短|减少)(\d+)秒(?:静音)?/.exec(c);
      if(edit){
        if(pieces===1 || seen.has('edit'))return;
        seen.add('edit');
        perEdit+=(/缩短|减少/.test(edit[1])?-1:1)*Number(edit[2]);
        c=c.slice(edit[0].length);
      }
      const keep=/^仍(?:然)?(\d+)段$/.exec(c);
      if(keep && +keep[1]===pieces)continue;
      if(!c || /^(?:其他保留|其余不变|总长不变|其他不变)$/.test(c))continue;
      const ask=/^(?:这个|把|换算|只报|给我|请|现在|新)*(每段|各段|总时长|总长|还剩|合起来|整段拼回去|合计|拼起来)?(?:换算?成|用|共|有|是)?(几秒|多少秒|分秒|几分几秒|多长)(?:呢|给我)?$/.exec(c);
      if(!ask || seen.has('ask'))return;
      seen.add('ask');
      if(ask[1] && /每段|各段/.test(ask[1]) && pieces===1)return;
      if(ask[1])view=/每段|各段/.test(ask[1])?'part':'total';
      mixed=/分/.test(ask[2]);
    }
    if(!seen.size || index===0 && !head && !tail && pieces===1 || original<=head+tail || (original-head-tail)%pieces || !positive())return;
  }
  const part=length();
  if(part<=0 || view==='part' && ranges.length)return;
  const seconds=view==='part'?part:part*pieces+ranges.reduce((n,r)=>n+(r.to-r.from)*r.delta,0);
  return {state:{original,head,tail,pieces,perEdit,part,view,seconds,ranges},
    value:view==='count'?pieces+'段':mixed?Math.floor(seconds/60)+'分'+seconds%60+'秒':seconds+'秒'};
}

// A target reading overwrites the previous observation. A signed change
// adds to it. A correction to the initial reading changes the net delta
// but cannot move an explicit intermediate observation.
export function readingProjection(requests:string[]){
  if(!requests.length || requests.length>8 || requests.some(q=>q.length>100 ||
    /(?:解释|如何|怎么|过程|算式|为什么|各是多少|分别|华氏|开尔文|不含|除外|不是|不要|负负|百分|%|[.])/i.test(q)))return;
  const [seed,...updates]=requests.map(q=>q.normalize('NFKC').replace(/\s/g,'').replace(/零下|负(?=\d)/g,'-'));
  const root=/^[一-龥]{0,10}(温度|气温|水温|读数|海拔|高度)从(-?\d{1,5})(摄氏度|度|°C|米)?,?(.+)$/i.exec(seed);
  if(!root)return;
  let start=Number(root[2]);
  const unit=root[3]??(/海拔|高度/.test(root[1])?'米':/温度|气温|水温/.test(root[1])?'摄氏度':'');
  if(!unit)return;
  const steps:{kind:'set'|'add';value:number}[]=[];
  let difference=false,signed=false;
  for(const [i,q] of [root[4],...updates].entries()){
    let asked=false;
    for(const part of q.split(/[,。?!;]+/).filter(Boolean)){
      if(i && /^(?:起点|初始值|初始读数|初温|起始)(?:改为|改成|改到)-?\d{1,5}$/.test(part)){
        start=Number(part.match(/-?\d+/)![0]);
        continue;
      }
      if(i && /^(?:其余|其他|后续|(?:峰值|最低点|终值|最高点)(?:和|与)(?:回落|回升|变化量))(?:都|各自)?不[改变]$/.test(part))continue;
      if(/^(?:带|保留|标出)(?:正负)?符号$/.test(part)){signed=true;continue;}
      if(/^(?:只给|只报|求)?(?:全程|总)?(?:净变化|净变化量|净增量)(?:多少|是多少)?$/.test(part)){difference=true;asked=true;continue;}
      if(/^(?:最终|最后|现在|终点)(?:是|为|还有)?(?:多少|几)(?:度|米|摄氏度)?$/.test(part)){difference=false;asked=true;continue;}
      const m=/^(?:又|再|然后|之后|接着)?(升|上升|升高|回升|升温|降|下降|回落|降低|降温|增加|减少)(至|到|了)?(-?\d{1,5})(米|度|摄氏度|°C)?$/i.exec(part);
      if(!m || (m[4] && (m[4]==='米')!==(unit==='米')))return;
      const set=m[2]==='到'||m[2]==='至';
      if(!set && Number(m[3])<0)return;
      steps.push({kind:set?'set':'add',value:Number(m[3])*(set||!/降|落|减少/.test(m[1])?1:-1)});
    }
    if(!asked || !steps.length)return;
  }
  const end=steps.reduce((v,s)=>s.kind==='set'?s.value:v+s.value,start);
  const result=difference?end-start:end;
  return {state:{start,steps,end,difference,unit},value:(signed&&result>0?'+':'')+result+(signed?'':unit)};
}

// Preserve completed work separately from the target. A new goal changes
// the residual and any later fraction of it, never a completed installment.
export function progressProjection(requests:string[]){
  if(!requests.length||requests.length>12||requests.some(q=>q.length>95 ||
    /[.％%]|分别|过程|为什么|单位|算式|只报|只给|不算|取消|撤销|不足|多于|少于|折扣|折合|最多|至少|[负+-]/.test(q)))return;
  const [first,...rest]=requests.map(q=>q.normalize('NFKC').replace(/\s/g,'').replace(/[?。!]$/,''));
  const m=/^[一-龥]{0,9}每(天|周|次|轮)(读|做|写|完成|练|跑|走|生产|加工)(\d{1,5})(页|题|字|组|米|件|个),?(?:连续|坚持)?\2?(?:了|满)?(\d{1,4})\1(?:以后|后)?,?(?:距|距离|离|到)(?:目标)?(\d{1,8})\4还差(?:几|多少)\4$/.exec(first);
  if(!m||/如果|除|除了|多|少|不到|不含|剩余|已经/.test(first.slice(0,first.indexOf('每'))))return;
  const [,period,verb,amount,unit,periods,goal]=m;
  let total=Number(periods)*Number(amount),target=Number(goal),gap=true;
  if(total>target || !total)return;
  const ledger=[{total,target}];
  const progress=new RegExp('^(?:今天|本周|第([一二两三四五六七八九十]|[0-9]+)'+period+')?(?:又|再|额外|另外)?'+verb+'(?:了)?([0-9]{1,6})'+unit+'$');
  for(const update of rest){
    const parts=update.split(',');
    const view=parts.pop()!;
    gap=/^(?:余量|还差多少|还差几|剩下多少|还剩多少)/.test(view);
    if(view.replace(unit,'').replace(/数|是|多少/g,'').match(/^(?:累计|合计|总共|余量|还差几?|剩下|还剩)$/)===null)return;
    let edits=0;
    for(const clause of parts){
      const preserve=new RegExp('^前([一二两三四五六七八九十]|[0-9]+)'+period+'的?(?:安排|计划)(?:保持|不变)$').exec(clause);
      if(preserve && read(preserve[1])===Number(periods) || clause===verb+'过的都算' || clause==='其余不变')continue;
      const revision=new RegExp('^(?:把)?目标(?:改为|改成|改到|调到)([0-9]{1,8})'+unit+'$').exec(clause);
      const extra=progress.exec(clause);
      if(revision)target=Number(revision[1]);
      else if(extra && (!extra[1]||read(extra[1])===Number(periods)+1 && ledger.length===1))total+=Number(extra[2]);
      else if(new RegExp('^(?:今天|本周|又|再)?(?:把)?(?:余下|剩下|剩余)的一半(?:'+verb+'|看|完成|做)(?:了)?$').test(clause))total+=(target-total)/2;
      else return;
      if(++edits>1 || total>target || !Number.isSafeInteger(total))return;
    }
    ledger.push({total,target});
  }
  return {state:{ledger,unit,gap},value:String(gap?target-total:total)+unit};
}

// A repeated activity has two independent rates: work per item and delay
// per boundary. Re-derive the number of boundaries after every change in
// cardinality. Only accept a fully specified, unambiguous uniform schedule.
export function repeatedDuration(rows:string[]){
  if(!rows.length || rows.length>24 || rows.some(s=>s.length>128 ||
    /[.+:：~%负半-]|小时|各不|单独|除外|前后|第\d|额外|提前|推迟|每隔|轮流|每两|至少|最多|约|不计|不含|不算|不包括|改回|原来|撤销|相差|分别|过程|解释|列式|几点|举例|假设|总共休息|休息总|耗时比|对比|重复\d+次/.test(s)))return;
  const [root,...edits]=rows.map(q=>q.normalize('NFKC').replace(/\s/g,'')
    .replace(/(?<![一二两三四五六七八九十])[一二两三四五六七八九十](?=分钟|秒|轮|组|场|节|段|趟)/g,s=>String(read(s))));
  const count=/(?<!每)(\d{1,4})(轮|组|场|节|段|趟)/.exec(root);
  if(!count || !/总|共|合计|多久|多少|几分|几秒/.test(root))return;
  const each=new RegExp('每'+count[2]+'(?:用时|耗时|持续|用|长|为|演示|操作|工作|练习|训练)?(\\d+)(分钟|秒)').exec(root);
  const rest=/(?:之间|间隔|轮间|组间|场间|中间|课间|段间|趟间)(?:都|各|每次|只)?(?:间隔|休息|停留|停|休|换人|换场|过渡)?(\d+)(分钟|秒)/.exec(root);
  if(!each || !rest || root.match(/\d+/g)?.length!==3)return;
  const seconds=(n:string,u:string)=>Number(n)*(u==='分钟'?60:1);
  // Work items and intervening gaps have different multiplicities.
  // Only include a terminal gap on an explicit affirmative instruction.
  const terminal=/(?:最后|末轮|末场|末组)(?:一[场轮组])?(?:结束)?(?:也|还)(?:要|需|留|算|计|有|安排)*(?:一次)?(?:休息|停留|换人|换场|过渡|间隔)/;
  const timeline=[{count:+count[1],work:seconds(each[1],each[2]),pause:seconds(rest[1],rest[2]),terminal:terminal.test(root)}];
  for(const raw of edits){
    const next={...timeline.at(-1)!};
    // A restated unchanged multiplicity is a consistency assertion,
    // not a second replacement. Reject any disagreement.
    const retained=/[,;](?:仍为?|还是|仍然是)(\d+)(轮|组|场|节|段|趟)(?=[,。;?]|$)/.exec(raw);
    if(retained && (Number(retained[1])!==next.count || retained[2]!==count[2]))return;
    const edit=(retained?raw.replace(retained[0],''):raw)
      .replace(new RegExp('(改为|改成|调整为)每'+count[2]+'(?=\\d)'), '每'+count[2]+'$1');
    if(terminal.test(edit) && !/\d|不要|不用|取消|不计|改为|改成|吗/.test(edit)){
      next.terminal=true;
      timeline.push(next);
      continue;
    }
    const amendment=edit.match(/(?:改为|改成|换为|换成|调到|调整为|改到|变为)(\d+)(轮|组|场|节|段|趟|分钟|秒)/);
    if(amendment){
      if(edit.match(/\d+/g)?.length!==1)return;
      const [,amount,measure]=amendment;
      if(measure===count[2])next.count=+amount;
      else if(measure==='分钟'||measure==='秒'){
        const subject=edit.slice(0,amendment.index);
        const pause=/休息|间隔|停留|间歇/.test(subject);
        if(pause===(subject.includes('每'+count[2]) || /演示|操作|工作|练习|训练/.test(subject)))return;
        next[pause?'pause':'work']=seconds(amount,measure);
      }else return;
    }else if(!/^(?:那|请|改用|换算成|用|现在|总共|一共|总时长|合计|多少|几|分钟|秒|分|和|表示|呢|只给|只写|[?,。])+$/.test(edit))return;
    timeline.push(next);
  }
  if(timeline.some(v=>!Number.isSafeInteger(v.work)||!Number.isSafeInteger(v.pause)||v.count<1||v.count>9999))return;
  const {count:n,work,pause}=timeline.at(-1)!;
  const gaps=timeline.at(-1)!.terminal?n:n-1;
  const duration=n*work+gaps*pause;
  const last=rows.at(-1)!;
  if(!Number.isSafeInteger(duration)||/只.{0,3}数字|不要单位|为什么|节省|不休息|也休息|也要休|结束后|额外|去掉|取消|加上|再加|减少|增加|至少|算上|每次都|翻倍|改成不|改为不|各自/.test(rows.join('')))return;
  const minSec=/几分几秒|分(?:钟)?和?秒/.test(last);
  if(!minSec && /多少分钟|几分钟|用分钟|按分钟/.test(last) && duration%60)return;
  const value=minSec?Math.floor(duration/60)+'分'+duration%60+'秒':
    /多少分钟|几分钟|用分钟|按分钟/.test(last)?duration/60+'分钟':duration+'秒';
  return {state:{timeline,gaps,seconds:duration},value};
}
