// Replay changes to a clock, not edits to a previously generated answer.
// Keep sampling and presentation rates independent. Never collapse a
// missing revision into the default speed or a frame count into endpoints.
export function samplingClock(rows:readonly string[]){
  const input=rows.join('\n');
  if(!/帧/.test(rows[0]) || /掉帧|丢帧|插帧|剪|跳|变帧|比较|分别|毫秒|四舍五入|保留|音频|慢动作拍|只给|仅输出|为什么|解释|如何|原理|误差|含首|算首|来回|倒放|重复|表格/.test(input))return;
  let rate=0,steps=0,speed=1;
  for(const [i,row] of rows.entries()){
    let s=row.replace(/\s/g,'');
    const before=[rate,steps,speed];
    const rates=[...s.matchAll(/(\d+)(?:帧(?:\/|每)秒|fps)|每秒(\d+)帧/gi)];
    if(rates.length>1)return;
    if(rates.length){
      rate=Number(rates[0][1]??rates[0][2]);
      s=s.replace(rates[0][0],'');
    }
    const pair=/第?(\d+)帧(?:到|至|与|和)第?(\d+)帧/.exec(s);
    const count=/(\d+)个?(?:帧间隔|帧周期)/.exec(s);
    if(pair && count)return;
    if(pair || count){
      steps=pair?Number(pair[2])-Number(pair[1]):Number(count![1]);
      s=s.replace((pair??count)![0],'');
    }
    const scale=/(半速|(?:速度|倍速|播放)(?:调到|改成|设为?|是|用|为)?一半)|([一二两三四五六七八九十半]|\d+(?:\.\d+)?)倍速/.exec(s);
    if(scale){
      speed=(scale[1] || scale[2]==='半') ? 0.5 : scale[2]==='两'?2:Number(scale[2])||'〇一二三四五六七八九十'.indexOf(scale[2]);
      s=s.replace(scale[0],'');
    }
    if(/\d|加速|减慢|回到|恢复|撤销|翻倍|另一个|改回/.test(s) || !Number.isSafeInteger(rate) || rate<=0 ||
      !Number.isSafeInteger(steps) || steps<1 || !(speed>0 && speed<1000))return;
    if(i && !rates.length && !pair && !count && !scale &&
       !/播放|观看|原片|实际|真实|原动作|素材|半速|倍速|原速/.test(row))return;
    if(!i && !pair && !count)return;
    if(i!==rows.length-1)continue;
    const playback=/看起来|播放|观看|倍速|半速/.test(row) && !/真实|实际|原动作|动作本身|原速/.test(row);
    if(!/多久|多少|几秒|耗时|时长|时间|变不变|变吗|呢|相隔|经过/.test(row))return;
    const seconds=steps/rate/(playback?speed:1);
    const value=Number(seconds.toFixed(6));
    if(!value || !Number.isFinite(seconds))return;
    const stable=i>0 && !playback && steps===before[1] && rate===before[0] && /变|仍|还是/.test(row);
    return {state:{rate,steps,speed,playback},value:(stable?'真实耗时不变，仍为':playback?'播放耗时为':'实际耗时为')+
      (value===seconds?'':'约')+value+'秒。'};
  }
}

// Two independent periodic processes. Keep the origin, inclusion policy
// and horizon in the same unit, even when a later turn edits one rate.
function integer(token:string){
  if(/^\d+$/.test(token))return Number(token);
  const n=(c:string)=>c==='两'?2:'零一二三四五六七八九'.indexOf(c);
  if(token.length===1 && token!=='十')return n(token);
  const m=/^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(token);
  return m?(m[1]?n(m[1]):1)*10+(m[2]?n(m[2]):0):NaN;
}
function gcd(a:number,b:number):number{return b?gcd(b,a%b):a;}
export function periodicClock(rows:readonly string[]){
  if(!rows.length || !/班|每|间隔|周期|一次/.test(rows[0]) || !/同时|一起|同步|同发|重合/.test(rows[0]) ||
    /交替|分别列|只给数字|毫秒|不同时|不同步|三台|三辆|三班|第三|末班|推迟|提前|取消|除外|停运|晚点|延后|解释|为什么|至少|最多|概率|误差|证明|过程|方法|跨天|明天/.test(rows.join('')))return;
  const periods:number[]=[];
  let start=0,clock=false,until:number|undefined,origin=true,end=true;
  for(const [i,row] of rows.entries()){
    const time=(m:RegExpMatchArray)=>integer(m[1])*3600+(m[3]?1800:integer(m[2]||'0')*60);
    const q=row.replace(/\s/g,'').replace(/中午/g,'')
      .replace(/(\d+)([和与、])(\d+)(分钟|秒|小时)/g,'$1$4$2$3$4');
    const clocks=[...q.matchAll(/(\d{1,2}|[一二三四五六七八九十两]{1,3})(?:[:：](\d{2})|点(半)?)/g)];
    if(/\d[.,，]\d|[-−]\d|非整|半分钟|半秒|点\d|点(?!一起)[一二三四五六七八九十]|下午|上午.*下午/.test(q))return;
    if(i && !clock && clocks.length || clocks.some(m=>Number(m[2])>=60))return;
    if(!i && clocks.length===1){
      start=time(clocks[0]);clock=true;
    }else if(i && clock && clocks.length){
      if(clocks.length>2 || clocks.length===2 && time(clocks[0])!==start)return;
      until=clocks.length===1 && time(clocks[0])===start && /起算|算起|开始/.test(q)?undefined:time(clocks.at(-1)!);
      end=!/前|不含终点/.test(q);
    }else if(clocks.length)return;
    const quantities=[...q.matchAll(/(\d+|[一二三四五六七八九十两]+)(分钟|秒|小时)/g)];
    for(const m of quantities){
      const amount=integer(m[1])*(m[2]==='秒'?1:m[2]==='分钟'?60:3600);
      if(!Number.isSafeInteger(amount)||amount<1 || amount>86400)return;
      const pre=q.slice(0,m.index).split(/[，,。；]/).at(-1)!;
      if(i && /^(内|里|之内|期间)/.test(q.slice(m.index!+m[0].length))){
        until=start+amount;end=true;
      }else if(!i)periods.push(amount);
      else if(/改|换|调|更正|变/.test(pre) && /第一|第二|甲|乙/.test(pre))periods[/第一|甲/.test(pre)?0:1]=amount;
      else return;
    }
    if(periods.length!==2 || !Number.isInteger(start) || start>=86400 || until!==undefined &&
        (!Number.isInteger(until)||until<start||until>=86400))return;
    const exclude=/(?:起点|开始|首次|头一次|头回|第一次|零秒|最初).{0,5}(?:不算|不计|排除)|去掉最初那次|不含起点|不含第一次/.test(q);
    const include=/(?<!不)含起点|(?<!不)含第一次|包括首次|(?:起点|首次|零秒|开始那).{0,5}(?:也算|都算|算进去|计入)/.test(q);
    if(include && exclude)return;
    if(exclude || include)origin=include;
    if(i && !clocks.length && !quantities.length && !exclude && !include && !/只列|列出|这些时刻|这几个时刻/.test(q))return;
    if(i!==rows.length-1)continue;
    const cycle=periods[0]/gcd(periods[0],periods[1])*periods[1];
    const stamp=(seconds:number)=>Math.floor(seconds/3600)+':'+String(seconds/60%60).padStart(2,'0');
    const state={periods,start,until,origin,end,cycle};
    if(clock && cycle%60)return;
    if(until===undefined){
      if(!/再同时|下回|下一次|下次|首次再|多久/.test(q)||start+cycle>=86400)return;
      return {state,value:clock?stamp(start+cycle):cycle+'秒'};
    }
    const count=Math.max(0,Math.floor((until-start-(end?0:1))/cycle)+(origin?1:0));
    if(/列|时刻/.test(q)){
      if(!clock || count>48 || !count)return;
      const list=Array.from({length:count},(_,n)=>stamp(start+(n+(origin?0:1))*cycle));
      return {state,value:list.join('，')+(/几次|多少次/.test(q)?'，共'+count+'次。':'')};
    }
    if(/次数|几次|多少次|算进去|计入|起点/.test(q))return {state,value:count+'次'};
  }
}

// Fixed-duration and fixed-deadline schedules have different invariants.
// Resolve an edit against the previous endpoints before applying breaks.
export function elapsedClock([root,...changes]:string[]){
  if(!root || !changes.length || [root,...changes].some(q=>
    /跨天|次日|每天|时区|另外一|多久以前|重复|至少|提前结束|大约|凌晨|比较|相差|解释|只给数字|多少小时/.test(q)))return;
  const base=/^[一-龥]{0,12}?(\d{1,2}):(\d\d)(?:开始|起|开场|出发)?[，,]?(?:共计?|时长|持续|连续|历时|用时)?(?:(\d+)小时)?(?:(\d+)分(?:钟)?)?[，,](?:几点|何时|多久|什么时间)(?:结束|完成|到达)[?？。]?$/.exec(root);
  if(!base || /不|昨|明天|提前|推迟|从前/.test(root) || +base[2]>=60 || +base[1]>=24)return;
  let start=+base[1]*60+Number(base[2]);
  let finish=start+Number(base[3]||0)*60+Number(base[4]||0);
  if(finish<=start || finish>=1440)return;
  let breaks=0,view:'finish'|'duration'='finish';
  const timeline=[{start,finish,breaks}];
  for(const raw of changes){
    const q=raw.replace(/\s/g,'').replace(/半小时/,'30分钟').replace(/一刻钟/,'15分钟');
    const shift=/^(?:开始|开场|出发|起始)(?:时间|时刻)?(推迟|延迟|延后|提前)(\d+)分钟[，,]?(时长不变|结束时间不变|其他不变|几点结束)?[。?？]?$/.exec(q);
    const fix=/^(?:结束|截止)(?:时间|时刻)?(?:保持|固定|不变|照旧)(?:在刚算出的那个)?[，,](?:若|如果)?(\d{1,2}):(\d\d)(?:才开|才开始|开始|出发)[，,](?:还|可|能|可以|剩下){0,2}(?:用|持续)?(?:多久|多少分钟)[。?？]?$/.exec(q);
    const pause=/^(?:再|还要|需要)?(?:扣掉|扣除|去掉|减去)(?:中间|其中)?(\d+)分钟(?:休息|停电|中断|暂停)?[，,]?(?:可用时间|还能用多久|实际时长)?[。?？]?$/.exec(q);
    if(shift){
      const delta=Number(shift[2])*(shift[1]==='提前'?-1:1);
      start+=delta;
      if(shift[3]!=='结束时间不变')finish+=delta;
      view=shift[3]==='结束时间不变'?'duration':'finish';
    }else if(fix && +fix[2]<60 && !breaks){
      start=Number(fix[1])*60+Number(fix[2]);
      view='duration';
    }else if(pause){
      breaks+=Number(pause[1]);
      view='duration';
    }else return;
    if(start<0 || finish>=1440 || finish-start<breaks)return;
    timeline.push({start,finish,breaks});
  }
  const value=view==='finish'?Math.floor(finish/60)+':'+String(finish%60).padStart(2,'0'):(finish-start-breaks)+'分钟';
  return {value,state:{timeline,view}};
}
