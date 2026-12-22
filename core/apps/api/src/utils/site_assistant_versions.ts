// Each edit operates on a previous user-defined value. Querying a different
// projection (e.g. a position or physical length) does not mutate that state.
const numbers='零一二三四五六七八九十';
const integer=(v:string)=>numbers.includes(v)?numbers.indexOf(v):v==='两'?2:Number(v);

function inclusiveDays([root,...edits]:string[]){
  const days='一二三四五六日';
  const m=/^(?:约定|从|假设)?(?:星期|周)([一二三四五六日天])(?:算|为|作为|是).*?第[一1]天,连续[一-龥]{0,5}(\d{1,5})天,?(?:最后|结束|末日|到期)(?:一天|那天|日)?是?(?:周|星期)几\??$/.exec(root);
  if(!m || !+m[2] || root.match(/\d+/g)?.length!==(root.includes('第1')?2:1) || /跳过|除去|不算|休息/.test(root))return;
  const initial=days.indexOf(m[1].replace('天','日'));
  let start=initial,length=+m[2];
  for(const original of edits){
    const q=original.replace(/(?:向|往)前挪/,'提前').replace(/(?:向|往)后挪/,'延后')
      .replace(/开班|开工|开课/,'开始').replace(/(总长|长度|时长|天数)变成/,'$1改为')
      .replace(/还原(?:开始|起始)那天/,'恢复原来开始日');
    if(/跳过|节假|调休|休息|不含|不计|周末|不挪|不移|别改|哪天结束前|提前结束|延后结束/.test(q))return;
    const delta=/(提前|推迟|延后|顺延)(\d{1,5}|[一二两三四五六七八九十])天/.exec(q);
    const count=/(增加到|调到|改成|改为|缩至|延至|增至|减少到|增加|减少)(\d{1,5})天/.exec(q);
    const reset=/(?:恢复|回到)(?:最初|原来|原定)的?(?:起点|开始日|起始日)/.test(q);
    if(+!!delta + +!!count + +reset!==1 || /不要|不再|哪天开始|结束日|总共|同时|日期|几月|多少|上班|工作日/.test(q))return;
    const remaining=q.replace(delta?.[0]??count?.[0]??'','').replace('仍是'+length+'天','')
      .replace(/从(?:改过|修改后|调整后)的?第[一1]天(?:开)?算/,'');
    if(/\d|周[一二三四五六日]|[一二两三四五六七八九十]天/.test(remaining))return;
    if(delta && /开始|起始|开头/.test(q))start+=(delta[1]==='提前'?-1:1)*integer(delta[2]);
    else if(reset)start=initial;
    else if(count)length=count[1]==='增加'?length+Number(count[2]):count[1]==='减少'?length-Number(count[2]):Number(count[2]);
    else return;
    if(length<1)return;
  }
  return {state:{initial,start,length},value:'周'+days[((start+length-1)%7+7)%7]};
}

function permute([root,...edits]:string[]){
  const list=/(?:依次|顺序|次序|顺位)(?:为|是|:)([\u4e00-\u9fffA-Za-z、]+)[,。;]/.exec(root);
  if(!list)return;
  const base=list[1].split('、');
  if(base.length<2 || base.length>10 || base.some(n=>!n||n.length>5) || new Set(base).size!==base.length)return;
  const stack=[base];
  let position:number|undefined;
  for(const q of [root.slice(list.index+list[0].length),...edits]){
    const undo=/取消|撤销/.test(q);
    const swap=/(?:交换|对调|互换)第?([一二三四五六七八九十]|\d+)(?:个|位|棒|名)?(?:和|跟|与)第?([一二三四五六七八九十]|\d+)(?:个|位|棒|名)?/.exec(q);
    if(/不换|不交换|不要|如果不|反过来|前一|两次|二次|再把|移到|原来|重新|倒序|还是|并且|同时|分别/.test(q))return;
    if(undo){
      if(swap || !/(?:取消|撤销)(?:最后|上)[一1]次交换/.test(q)||stack.length<2)return;
      stack.pop();
    }else if(swap){
      const next=stack.at(-1)!.slice(),a=integer(swap[1])-1,b=integer(swap[2])-1;
      if(!next[a] || !next[b])return;
      [next[a],next[b]]=[next[b],next[a]];
      stack.push(next);
    }else if(stack.length===1)return;
    const target=q.replace(swap?.[0]??'','').replace(/(?:取消|撤销)(?:最后|上)[一1]次交换/,'');
    if(/交换|对调|互换/.test(target))return;
    const ordinal=/第([一二三四五六七八九十]|\d+)/.exec(target);
    if(ordinal && /谁|哪人|哪位/.test(target) && !/第/.test(target.replace(ordinal[0],'')))position=integer(ordinal[1]);
    else if(!ordinal && /顺序|次序|完整|全体|全部/.test(target))position=undefined;
    else return;
  }
  const order=stack.at(-1)!;
  if(position!==undefined && !order[position-1])return;
  return {state:{order,position},value:position?order[position-1]:order.join('、')};
}

function linearScale([root,...edits]:string[]){
  const m=/^(?:[一-龥]{0,8})(\d+(?:\.\d+)?)厘米(?:表示|代表|对应)(?:实地|实际)?(\d+(?:\.\d+)?)(公里|千米|米)[,。](?:量到|图上|量得|纸上)?(\d+(?:\.\d+)?)厘米(?:对应|相当于|是)?(?:实地|实际)?(?:几|多少)\3\??$/.exec(root);
  if(!m || !+m[1] || !+m[2] || !/图|沙盘|模型|地图|纸/.test(root))return;
  const ratio=+m[2]/+m[1];
  let scale=1,world=+m[4]*ratio,drawing=false;
  for(const q of edits){
    const resize=/(?:放大|缩小|放|缩)(?:至|到|成|为)(?:原来|原图)?的?(一半|(?:\d+|[一二两三四五六七八九十])倍)/.exec(q);
    const measure=/(\d+(?:\.\d+)?)厘米/.exec(q);
    if(resize && !measure && /图|图纸|边|长度|模型/.test(q) && !/面积|平方|多长时间|实地多长/.test(q) &&
       /几厘米|多少厘米|图上多长|图上长度/.test(q) && !/\d/.test(q.replace(resize[0],''))){
      if(/原来|原图/.test(resize[0]))scale=1;
      scale*=resize[1]==='一半'?0.5:integer(resize[1].slice(0,-1));
      if(!scale)return;
      drawing=true;
    }else if(!resize && measure && !/\d|面积|平方|改变|改成|增加|减少|几厘米|多少厘米/.test(q.replace(measure[0],''))){
      const unit=/(公里|千米|米)/.exec(q.replace(measure[0],''));
      if(unit && unit[0]!==m[3] || !/几|多少|呢/.test(q))return;
      if(/原图|原先|最初|原来/.test(q))scale=1;
      if(scale===1 && /放大后|缩小后|新图/.test(q))return;
      world=+measure[1]*ratio/scale;
      drawing=false;
    }else return;
  }
  const amount=drawing?world*scale/ratio:world;
  const rounded=Number(amount.toFixed(6));
  if(!Number.isFinite(rounded) || Math.abs(amount-rounded)>1e-9)return;
  return {state:{ratio,scale,world,drawing},value:rounded+(drawing?'厘米':m[3])};
}

export function versionedProjection(requests:string[]){
  if(!requests.length || requests.length>12 || requests.some(q=>q.length>110 ||
     /列式|过程|原因|方法|解释|分别|英文|表格(?!共)|只(?:[报要]|给(?!\d+(?:秒|分钟)))|为什么|如何|几种|能否|能不能/.test(q)))return;
  const turns=requests.map(q=>q.normalize('NFKC').replace(/\s/g,''));
  return pairInventory(turns)??throughput(turns)??durationAllocation(turns)??successSamples(turns)??schedule(turns)??multiplicities(turns)??inclusiveDays(turns)??permute(turns)??linearScale(turns);
}

// A table is not a list of distinct subjects. A correction moves people
// between multiplicity buckets; it does not create another submission.
function multiplicities([root,...changes]:string[]){
  // Normalize the unit and subject independently of the later edit.
  root=root.replace(/^([一-龥]{0,8})(?:整理|收到|收集到|收集|统计了)(\d+)(行|条|份)(?:答卷|问卷|记录|报名表|申请表|表单),/,'共$2$3,');
  changes=changes.map(q=>q.replace(/^若一人只留/,'若每人只留')
    .replace(/总(份|行|条)数没变/,'总数不变').replace(/总份数/,'总数').replace(/再算人数/,'重算人数'));
  const m=/^[一-龥]{0,10}共(?:有)?(\d{1,7})(行|条|份),其中有?(\d+)(?:人|位|名)(?:各|每人)(?:提交|填|交|填写)了?([一二两三四五六七八九十]|\d+)次,(?:其余|其他)人(?:只|都只|均只|各|均)(?:提交|填|交|填写)了?[一1]次,?(?:有|共|总共|合计|不同|一共|实际|多少|几|个|位|名|人|提交者|填表者){1,12}\??$/.exec(root);
  if(!m || !+m[1] || !+m[3] || integer(m[4])<2 || !/多少|几/.test(root))return;
  const total=Number(m[1]),counts=new Map([[integer(m[4]),Number(m[3])]]);
  let excess=Number(m[3])*(integer(m[4])-1),remove=false,unit='人';
  if(excess+Number(m[3])>total)return;
  for(const q of changes){
    const revision=/^(?:若|如果)?其中([一二两三四五六七八九十]|\d+)(?:位|名|个|人)(?:重复者|重复提交者)?(?:实际|其实|改成|改为)(?:各)?(?:交|提交|填写|填)了?([一二两三四五六七八九十]|\d+)次,([^?。]+)/.exec(q);
    if(revision){
      const [,n,bucket,tail]=revision;
      const size=integer(n),mult=integer(bucket);
      if(!size || !mult || counts.size!==1 || !/人数|多少人|几人/.test(tail) ||
         !/^(?:总行数|总条数|总数)(?:仍是|还是|仍为|不变)/.test(tail) ||
         !/^(?:总行数|总条数|总数)(?:仍是|还是|仍为|不变)(?:\d+)?(?:行|条|份)?,(?:重算|现在|共|有|人数|多少人|几人|是|多少)+$/.test(tail) ||
         /\d/.test(tail) && Number(tail.match(/\d+/)?.[0])!==total)return;
      const [before,group]=[...counts][0];
      if(size>group || before===mult)return;
      counts.set(before,group-size);
      counts.set(mult,size);
      excess+=size*(mult-before);
      if(excess+group>total)return;
      remove=false;unit='人';
    }else if(/^(?:现在|只|若|按)*(?:保留每人|每人只留|每人保留)[一1](?:次|行|条|份),?(?:应|需|要|删|去掉|删除|多少|几)+(?:行|条|份)\??$/.test(q)){
      remove=true;
    }else if(/^(?:去重后|去重之后)(?:留下|保留|剩下)?的?(?:是|有)?(?:几|多少)(行|条|份)\??$/.test(q) && q.includes(m[2])){
      remove=false;unit=m[2];
    }else return;
  }
  return {state:{total,buckets:Object.fromEntries(counts),excess},value:remove?excess+m[2]:(total-excess)+unit};
}

// Store time in absolute minutes and project day/clock only when requested.
// A duration change applies independently of a start-time revision.
function schedule([root,...edits]:string[]){
  const anchor=/([01]?\d|2[0-3]):([0-5]\d)/;
  const at=anchor.exec(root);
  if(!at || !/开场|开始/.test(root) || !/结束|几点|何时/.test(root) ||
     /每|各|反复|倒推|提前|下午|晚上|明天|往返|中途有|星期|休息不计/.test(root)||
     /\d/.test(root.replace(anchor,'').replace(/\d+分钟/g,'')))return;
  const spans=[...root.matchAll(/(上课|休息|正片|演出|讲座|播放|用时|时长|间隔|中场|广告)(\d+)分钟/g)];
  if(!spans.length || root.match(/\d+分钟/g)?.length!==spans.length || /没[有]?(?:休息|广告)\d/.test(root))return;
  const parts=spans.map(m=>({label:m[1],duration:Number(m[2])}));
  let start=+at[1]*60+Number(at[2]);
  const finish=()=>start+parts.reduce((a,b)=>a+b.duration,0);
  const original=finish();
  let view:'clock'|'compare'|'active'|'day'=/跨日|跨天/.test(root)?'day':'clock';
  for(const edit of edits){
    if(/不再|不要|为什么|过程|同时|分别|延后到|取消/.test(edit))return;
    const shift=anchor.exec(edit);
    const durations=edit.match(/\d+分钟/g)??[];
    if(shift && /开场|开始/.test(edit) && !/\d|结束|下午|晚上/.test(edit.replace(anchor,''))){
      start=+shift[1]*60+Number(shift[2]);
      view='clock';
    }else if(!shift && durations.length){
      const changes=new Set<number>();
      for(const piece of edit.split(/[,。?]/).filter(Boolean)){
        if(!/\d/.test(piece)){
          if(!/^(?:课时沿用修改版|时长不变|其余不变|几点结束|结束会跨日吗|会跨天吗|何时结束|会跨日吗)$/.test(piece))return;
          continue;
        }
        const ordinal=/^第([一二三四五六七八九十]|\d+)(节|段)(多|少)(?:上|用|讲|放)?(\d+)分钟$/.exec(piece);
        const absolute=/^(?:只|把|将)*(休息|上课|正片|广告|中场|讲座)(?:缩为|改为|延至|改成)(\d+)分钟$/.exec(piece);
        const extra=/^(?:这版|在|开头|中途|前面|末尾|再|额外)*加(?:上)?(\d+)分钟(广告|休息|中场)(?:的话)?$/.exec(piece);
        if(extra){parts.push({label:extra[2],duration:+extra[1]});continue;}
        const matches=parts.filter(p=>ordinal?ordinal[2]==='段'||p.label==='上课':absolute && p.label===absolute[1]);
        const item=ordinal?matches[integer(ordinal[1])-1]:matches.length===1?matches[0]:undefined;
        if(!item || changes.has(parts.indexOf(item)))return;
        changes.add(parts.indexOf(item));
        if(ordinal)item.duration+=(ordinal[3]==='多'?1:-1)*Number(ordinal[4]);
        else if(absolute)item.duration=Number(absolute[2]);
        else return;
        if(item.duration<0)return;
      }
      view=/跨日|跨天/.test(edit)?'day':'clock';
    }else if(!/\d/.test(edit) && /第一版|最初|原始/.test(edit) && /早|晚|差几分钟/.test(edit))view='compare';
    else if(!/\d/.test(edit) && /不算休息|扣除休息/.test(edit) && /上课/.test(edit) && parts.every(p=>/休息|上课/.test(p.label)))view='active';
    else return;
  }
  const end=finish();
  if(end-start>=1440 || !Number.isSafeInteger(end))return;
  const delta=end-original;
  const clock=String(Math.floor(end/60)%24).padStart(2,'0')+':'+String(end%60).padStart(2,'0');
  const value=view==='compare'?(delta===0?'没有变化。':(delta>0?'晚':'早')+Math.abs(delta)+'分钟'):
    view==='active'?parts.filter(p=>p.label==='上课').reduce((a,p)=>a+p.duration,0)+'分钟':
    (view==='day'?(end>=1440?'会跨日，次日':'不跨日，当天'):end>=1440?'次日':'')+clock;
  return {value,state:{start,parts,original,end,view}};
}

// Project either count or normalized rate from the same integer observations.
// Compare rational values before rounding; row order does not indicate who won.
function successSamples([source,...edits]:string[]){
  const pattern=/([甲乙丙丁])(?:练|做|试|投|尝试)?(?:了)?(\d{1,5})(?:把|次|球)(?:中)?(?:成功|命中)(\d{1,5})(?:把|次|球)?/g;
  const matches=[...source.matchAll(pattern)];
  if(matches.length!==2 || !/成功率|命中率/.test(source) ||
     !/^[,。]*(?:谁|哪个|哪位|的|成功率|命中率|高|更|比较|两人|哪边|[?。])+$/.test(source.replace(pattern,'')))return;
  const rows=matches.map(([,name,total,hits])=>({name,total:+total,hits:+hits}));
  if(rows[0].name===rows[1].name || rows.some(r=>!r.total || r.hits>r.total))return;
  let view:'hits'|'rate'='rate';
  for(const q of edits){
    const delta=/^([甲乙丙丁])(?:再|又)(?:做|投|试|练)?(\d{1,5}|[一二两三四五六七八九十])(把|次|球)(全成功|全命中|全失败|全没中)[,。]?/.exec(q);
    if(delta){
      const row=rows.find(r=>r.name===delta[1]);
      if(!row)return;
      const count=integer(delta[2]);
      row.total+=count;
      if(/成功|命中/.test(delta[4]))row.hits+=count;
    }
    const target=q.replace(delta?.[0]??'','');
    if(!/^(?:如果|现在|那|按|改看|改为|改比|看|比较|成功次数|命中次数|成功数|命中数|成功率|命中率|比|谁|呢|多|少|更|哪边|高|几把|几次|几球|[,。?])+$/.test(target))return;
    if(/少|低|比值|多少比|比是|倍/.test(target))return;
    if(/成功率|命中率/.test(target))view='rate';
    else if(/成功次?数|命中次?数/.test(target))view='hits';
    else return;
  }
  const [a,b]=rows;
  const diff=view==='hits'?a.hits-b.hits:a.hits*b.total-b.hits*a.total;
  const winner=diff>0?a:b;
  const metric=view==='hits'?'成功次数':'成功率';
  const figures=rows.map(r=>r.name+(view==='hits'?r.hits+'次':r.hits+'/'+r.total+'（'+Number((100*r.hits/r.total).toFixed(4))+'%）')).join('，');
  const result=!diff?metric+'相同':winner.name+(view==='hits'?'多'+Math.abs(diff)+'次':'更高');
  return {state:{rows,view},value:metric+'为'+figures+'，'+result+'。'};
}

// For bounded calendars, let the model review the user's requested edit.
// Do not ask a second planner to reconstruct a day offset from a display
// clock (which has lost whole days), or to add a shift a second time.
export function timelineReview(requests:string[],answer:string){
  const current=versionedProjection(requests)?.state;
  if(!current)return;
  const prev=requests.length>1?versionedProjection(requests.slice(0,-1))?.state:undefined;
  if('initial' in current){
    const names='一二三四五六日';
    const weekday=(day:number)=>'周'+names[(day%7+7)%7];
    const day=names.indexOf(answer.slice(1));
    if(!/^周[一二三四五六日]$/.test(answer) || (day-current.start+1-current.length)%7!==0)return;
    const summary=(s:typeof current)=>({第一天:weekday(s.start),连续天数:s.length});
    return {
      previous:prev && 'initial' in prev?summary(prev):undefined,
      proposed:summary(current),
      task:'核对本轮是否正确更新起点和天数，没改的字段保持原值。末日由程序按含第一天计算，不需另算。'
    };
  }
  if(!('parts' in current))return;
  const {start,original,end,view,parts}=current;
  if(parts.reduceRight((left,p)=>left-p.duration,end)!==start)return;
  if(view==='compare'){
    const offset=/^(早|晚)(\d+)分钟$/.exec(answer);
    if(!offset ? answer!=='没有变化。'||original!==end :
        end+(offset[1]==='早'?1:-1)*Number(offset[2])!==original)return;
  }else if(view==='active'){
    if(!/^\d+分钟$/.test(answer) ||
       parseInt(answer,10)+parts.filter(p=>p.label==='休息').reduce((a,p)=>a+p.duration,0)!==end-start)return;
  }else{
    const match=/^(会跨日，次日|不跨日，当天|次日)?(\d\d):(\d\d)$/.exec(answer);
    if(!match || (view==='day')!==!!match[1]?.includes('跨日') ||
       Number(match[2])*60+Number(match[3])+(match[1]?.endsWith('次日')?1440:0)!==end)return;
  }
  const snapshot=(s:typeof current)=>({
    开始:Math.floor(s.start/60)+':'+String(s.start%60).padStart(2,'0'),
    各段分钟:s.parts.map(p=>p.label+p.duration).join('，')
  });
  return {
    previous:prev && 'parts' in prev?snapshot(prev):undefined,
    proposed:snapshot(current),
    target:({day:'是否跨日',compare:'与最初版本比较结束时间',active:'仅上课时长',clock:'结束时刻'})[view],
    task:'核对这次变更和查询目标。未改动的字段保持原值，单纯提问不修改状态。时刻及差值已由程序核算。'
  };
}

// Model a fixed time budget as a collection of named reservations plus
// interchangeable equal slots. Edits replace just one named duration or the
// number of slots. Mixed units are resolved once, before any division.
function durationAllocation(turns:string[]){
  const total=/^[一-龥]{0,8}(?:总共|共计|一共|总计|总时长)(\d{1,5})(小时|分钟|秒),/.exec(turns[0]);
  if(!total || /不含|至少|最多|少于|超过|大约|预计|可能|不足|不计|约|不算/.test(turns[0]))return;
  const seconds=(amount:string,unit:string)=>Number(amount)*(unit==='小时'?3600:unit==='分钟'?60:1);
  const budget=seconds(total[1],total[2]);
  const fixed=new Map<string,{seconds:number;unit:string}>();
  // Accept a shortened label only when it refers to exactly one slot.
  // Never merge two distinct labels on the initial turn.
  const resolve=(name:string)=>{
    if(fixed.has(name))return name;
    if(name.length<2)return;
    const matches=[...fixed.keys()].filter(key=>key.endsWith(name));
    return matches.length===1?matches[0]:undefined;
  };
  let count=0,format='';
  for(const [i,turn] of turns.entries()){
    const clauses=(i===0?turn.slice(total[0].length):turn)
      .replace(/分成相等的/,'等分为').replace(/每段还有多久/,'每段多久').split(/[,。;?]/).filter(Boolean);
    const seen=new Set<string>();
    let changed=false;
    for(const raw of clauses){
      const clause=raw.replace(/^重算单段$/,'每段多久').replace(/^单段换成秒数呢?$/,'每段多少秒')
        .replace(/^(?:剩下的时间|其余|剩余)?改为([一二两三四五六七八九十]|\d+)等份$/,'改为等分$1段')
        .replace(/^(?:现在)?改[成为](?=[一二两三四五六七八九十\d]+段$)/,'改为等分')
        .replace(/^(其他|其余)照第([一二两三四五六七八九十]|\d+)版$/,(_,subject:string,version:string)=>integer(version)===i?subject+'不变':raw);
      // A relative edit is applied exactly once to a known reservation.
      // The number of parts is a separate field, never a duration.
      const delta=i>0 && /^(?:只把|把|将)?([一-龥]{1,6}?)(?:时间)?(?:再)?(加|增加|减少|减|缩短|延长)(\d{1,5})(秒|分钟|小时)(?:后(均分|平分|等分)(?:为|成)?([一二两三四五六七八九十]|\d+)段)?$/.exec(clause);
      if(delta){
        const name=resolve(delta[1]);
        if(!name || seen.has(name))return;
        const slot=fixed.get(name)!;
        const offset=seconds(delta[3],delta[4])*(/减|缩/.test(delta[2])?-1:1);
        if(slot.seconds+offset<0)return;
        slot.seconds+=offset;
        seen.add(name);changed=true;
        if(delta[6]){
          if(seen.has('split') || integer(delta[6])<2)return;
          count=integer(delta[6]);seen.add('split');
        }
        continue;
      }
      const split=/^(?:现在)?(?:其余|剩余|剩下的?|再|改成|改为)?(?:等分|均分|平分)[为成]?([一二两三四五六七八九十]|\d{1,4})段$/.exec(clause);
      if(split){
        if(seen.has('split') || integer(split[1])<2)return;
        seen.add('split');
        count=integer(split[1]);changed=true;
        continue;
      }
      const ask=/^(?:报|只报|请问)?每段(多长|多久|几分几秒|几分钟|多少秒|几秒)$/.exec(clause);
      if(ask){
        if(seen.has('ask'))return;
        seen.add('ask');format=ask[1];
        continue;
      }
      if(i>0 && /不变$/.test(clause)){
        const literal=clause.slice(0,-2);
        const name=/^(其余|其他)$/.test(literal)?literal:resolve(literal);
        if(!name || seen.has(name))return;
        seen.add(name);continue;
      }
      const slot=(i===0?/^([一-龥]{1,6}?)(?:占|用时|要用)?(\d{1,5})(小时|分钟|秒)?$/:
        /^(?:只把|把|将)?([一-龥]{1,6}?)(?:改成|改为|延至|缩至|缩到|调整为)(\d{1,5})(小时|分钟|秒)?$/).exec(clause);
      if(!slot || /每|多|少|增加|再|不|原来|另|各|减|倍|改|至少|最多|合计|总|比/.test(slot[1]))return;
      const name=i===0?slot[1]:resolve(slot[1]);
      if(!name || seen.has(name))return;
      const old=fixed.get(name);
      if(!!old!==(i>0))return;
      const unit=slot[3]??old?.unit??total[2];
      seen.add(name);changed=true;
      fixed.set(name,{seconds:seconds(slot[2],unit),unit});
    }
    if(!count || !fixed.size || !format || !changed && !seen.has('ask'))return;
  }
  const remaining=budget-[...fixed.values()].reduce((sum,f)=>sum+f.seconds,0);
  if(remaining<=0 || remaining%count)return;
  const part=remaining/count;
  if(format==='几分钟' && part%60)return;
  const value=format==='几秒'||format==='多少秒'?part+'秒':
    format!=='几分几秒' && part%60===0?part/60+'分钟':Math.floor(part/60)+'分'+part%60+'秒';
  return {value,state:{budget,reservations:Object.fromEntries(fixed),count,secondsPerSlot:part}};
}

// Keep the conserved dimension explicit. Updating the throughput alone
// cannot decide whether elapsed time or delivered work should stay fixed.
// All intermediate values use seconds. Reject ambiguous or rounded results.
function throughput([root,...changes]:string[]){
  const seed=/^[一-龥]{0,8}每分钟(?:能|可)?(?:印|生产|加工|打印|完成)?(\d{1,5})(页|拍|台|件|张|份|个),持续(?:工作|运行)?(\d{1,4})分(?:钟)?(?:(\d{1,2})秒)?(?:一共|共|合计|总计)(?:几|多少)(页|拍|台|件|张|份|个)\??$/.exec(root);
  if(!seed || seed[2]!==seed[5] || /最多|少于|超过|大约|至少|不满|只能|至多/.test(root))return;
  const unit=seed[2],originalSeconds=+seed[3]*60+Number(seed[4]??0);
  const originalWork=originalSeconds*(+seed[1])/60;
  if(!originalWork || !Number.isSafeInteger(originalWork) || Number(seed[4])>=60)return;
  let seconds=originalSeconds,work=originalWork,rate=+seed[1];
  let view:'work'|'time'|'saving'|'rate'='work';
  let previousSeconds=seconds;
  for(const q of changes){
    const revise=/^(?:升级|提高|降低|换|改|调整)(?:成|为|到)每分钟(\d{1,5})(页|拍|台|件|张|份|个),(.+?)[。?]?$/.exec(q);
    const duration=/^(?:若|如果)?(?:只给|限时|只用|改为)(\d{1,5})(秒|分钟),?(?:最少|至少)?(?:要|应)?(?:调到|达到)?(?:多少|几)(页|拍|台|件|张|份|个)每分(?:钟)?\??$/.exec(q);
    if(revise && revise[2]===unit && +revise[1]){
      previousSeconds=seconds;
      rate=+revise[1];
      if(/^(?:保持|沿用)(?:这个|相同|原来|同样的)?(?:时间|时长)$/.test(revise[3])){
        work=seconds*rate/60;
        view='work';
      }else if(/^(?:印|完成|做|生产)(?:同样多|相同数量|同样的量)(?:还)?(?:需|要)(?:几|多少)分钟$/.test(revise[3])){
        seconds=work*60/rate;
        view='time';
      }else return;
    }else if(/^(?:新机|现在|这样)?(?:节省|省|少用|缩短)了?多少秒\??$/.test(q) && view==='time' && previousSeconds>=seconds){
      view='saving';
    }else if(q.includes(unit) && /^(?:要|若)?保持(?:最初|原来)的?(?:页|拍|台|件|张|份|个)数,按(?:现在|当前)的?(?:速度|效率)要(?:几|多少)分钟\??$/.test(q)){
      previousSeconds=originalSeconds;
      work=originalWork;
      seconds=work*60/rate;
      view='time';
    }else if(duration && duration[3]===unit && +duration[1]){
      previousSeconds=seconds;
      seconds=+duration[1]*(duration[2]==='分钟'?60:1);
      rate=work*60/seconds;
      view='rate';
    }else return;
    if(![work,seconds,rate,work*60].every(Number.isSafeInteger) || work*60!==rate*seconds)return;
  }
  const value=view==='time'?seconds/60+'分钟':view==='rate'?rate+unit+'/分钟':
    view==='saving'?(previousSeconds-seconds)+'秒':work+unit;
  if(view==='time' && seconds%3)return;
  return {state:{rate,work,seconds,unit,previousSeconds,view},value};
}

// Recover two integer quantities from independent constraints. A request
// for the adjustment needed to equalize them is a projection, not a sale.
function pairInventory([seed,...edits]:string[]){
  const pair=/^(?:[一-龥]{1,6}(?:里|中))?只有([一-龥]{1,5})和([一-龥]{1,5}),共(?:有)?(\d{1,7})([个枚本件张支颗]),([一-龥]{1,5})比([一-龥]{1,5})(多|少)(\d{1,7})\4,([^,?]+)\??$/.exec(seed);
  if(!pair)return;
  const [,a,b,total,unit,left,right,op,delta,query]=pair;
  const labels=[a,b];
  if(a.includes(b)||b.includes(a)||left===right||!labels.includes(left)||!labels.includes(right))return;
  const gap=(op==='多'?1:-1)*(left===a?1:-1)*Number(delta);
  const counts=[(+total+gap)/2,(+total-gap)/2];
  if(counts.some(n=>n<0||!Number.isInteger(n)))return;
  let value='';
  for(let q of [query,...edits]){
    q=q.replace(/[?。]$/,'');
    const change=/^(?:又|再|现在)?(放进|放入|增加|取出|拿走|减少)(\d{1,7})([个枚本件张支颗])([一-龥]{1,5}),(.+)$/.exec(q);
    if(change){
      const i=labels.indexOf(change[4]);
      if(i<0||change[3]!==unit)return;
      counts[i]+=(/取出|拿走|减少/.test(change[1])?-1:1)*Number(change[2]);
      if(counts[i]<0)return;
      q=change[5];
    }
    const diff=Math.abs(counts[0]-counts[1]);
    const projection=/^(?:现在)?(?:总共)?(?:还)?(?:需要|要|得)?(加|补|增加|拿走|取出|减少)(?:几|多少)([个枚本件张支颗])([一-龥]{1,5}?)(?:才|能|就能|才能)?(?:一样多|相等|追平)$/.exec(q)
      ?? /^(?:如果|若)?(?:这次)?(?:改为|改成)(拿走|取出|减少|增加|加|补)()([一-龥]{1,5}?)来?追平呢?$/.exec(q);
    if(projection){
      const i=labels.indexOf(projection[3]);
      if(i<0 || (projection[2] && projection[2]!==unit))return;
      const direction=/拿走|取出|减少/.test(projection[1])?-1:1;
      if(counts[i]+direction*diff!==counts[1-i])return;
      value=diff+unit;
      continue;
    }
    const ask=/^([一-龥]{1,5}?)(?:还剩|有|剩下|剩)?(?:几|多少)([个枚本件张支颗])$/.exec(q);
    if(ask && labels.includes(ask[1]) && ask[2]===unit)value=counts[labels.indexOf(ask[1])]+unit;
    else if(/^(?:现在)?(?:两种|两色|两者)?相?差(?:几|多少)([个枚本件张支颗])$/.test(q) &&
      (q.endsWith(unit)||('个枚颗'.includes(unit)&&/[个枚颗]$/.test(q))))value=diff+q.slice(-1);
    else return;
  }
  return {value,state:{labels,counts,unit,gap:Math.abs(counts[0]-counts[1])}};
}
