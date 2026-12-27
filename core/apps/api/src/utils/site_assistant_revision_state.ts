import {fieldRollback} from "./site_assistant_branch.js";
// A question may change an operand, select a previous version, or only change
// the output. Keep those operations separate. No assistant text is executable.
export type Revision = {source:string;changes:string[];question:string};
const two=(v:number)=>String(v).padStart(2,'0');
const clock=(minutes:number)=>two(Math.floor(minutes/60))+':'+two(minutes%60);
const digit=(s:string)=>'零一二三四五六七八九十'.indexOf(s.replace('两','二'));
export {count as smallDurationCount};
const count=(s:string)=>{
  if(/^\d+$/.test(s))return Number(s);
  const parts=s.split('十');
  if(parts.length===1)return digit(s);
  return (parts[0]?digit(parts[0]):1)*10+(parts[1]?digit(parts[1]):0);
};
const timeToken=/(上午|早上|下午|晚上|傍晚|晚间|中午|凌晨)?(\d\d?|十[一二]|[一二两三四五六七八九十])(?::([0-5]\d)|点(半|\d\d?分?)?)(?:\s*([ap])\.?m\.?)?/gi;

// Normalize standalone meridiem names while preserving explicit clocks.
// Contradictory clocks are kept as two mentions for the validator.
function meridiem(text:string){
  return text.replace(/((?:周|星期|礼拜)[一二三四五六日天]|今|昨|明|后天)(早|晚)(?=[零一二两三四五六七八九十\d]{1,3}点)/g,'$1$2上')
    .replace(/([零一二两三四五六七八九十\d])点(零[一二三四五六七八九]|[一二三四五]?十[一二三四五六七八九]?)(?:分)?(?![一二三四五六七八九十\d])/g,
    (_,h,m)=>h+'点'+(m.startsWith('零')?'0'+digit(m[1]):count(m))+'分')
    .replace(/\b(noon|midnight)\b/gi,(word,index)=>{
    const hour=word.toLowerCase()==='noon'?'12:00':'00:00';
    const before=text.slice(0,index).trimEnd();
    if(before.endsWith(hour) && !/\d/.test(before.at(-6)??''))return '';
    return ' '+hour+' ';
  });
}

function times(text:string){
  text=meridiem(text);
  text=text.replace(/点([一三])刻(?:钟)?/g,(_,n)=>n==='一'?'点15分':'点45分');
  const values:number[]=[];
  if(/(?:点钟|点半)前|[十百]?[一二三四五六七八九]点[一二三四五六七八九十]/.test(text))return;
  const normal=text.normalize('NFKC').replace(/\b(\d{1,2})\s*([ap]\.?m\.?)\b/gi,(all,h,suffix,offset)=>text[offset-1]===':'?all:h+':00'+suffix);
  if(/\d{1,2}:([6-9]\d|\d{3})/.test(normal))return;
  for(const m of normal.matchAll(timeToken)){
    let h=m[2]==='十一'?11:m[2]==='十二'?12:count(m[2]);
    const min=m[3]?+m[3]:m[4]==='半'?30:parseInt(m[4]??'0',10);
    if(m[1]==='中午' && h!==12)return;
    if(h<0 || h>23 || min>59 || m[5] && (h<1 || h>12))return;
    if(m[5]?.toLowerCase()==='p' || /下午|晚上|傍晚|晚间|中午/.test(m[1]??'')){
      if(h<12)h+=12;
    }else if(h===12 && (m[5] || m[1]==='凌晨'))h=0;
    values.push(h*60+min);
  }
  return values;
}

export function omitConfirmedClock(text:string,expected?:string){
  if(!expected)return text;
  text=meridiem(text).replace(/(?<![\d:])\b(1[0-2]|[1-9])\s*([ap]\.?m\.?)(?![a-z])/gi,'$1:00$2');
  return text.replace(timeToken,(raw,...parts)=>{
    const offset=parts.at(-2);
    if(/[\d:]/.test(text[offset-1]??'') || /[\d:]/.test(text[offset+raw.length]??''))return raw;
    const parsed=times(raw);
    return parsed?.length===1 && clock(parsed[0])===expected?' ':raw;
  });
}

// Only a single unambiguous clock may be carried forward automatically.
// Don't treat an arrival lead, a time range or a second session as a shift.
export function currentClock(frame:Revision){
  const revisions=[frame.source,...frame.changes];
  if(frame.changes.length || frame.source!==frame.question)revisions.push(frame.question);
  let current:number|undefined;
  for(const row of revisions){
    // Editing a non-time field cannot revoke an independent clock.
    const text=row.replace(/(自然|简短|活泼|简洁|正式|口语|客气|随意|友好|温和|轻松|礼貌)(?:一些|一点儿?)(?=[，,。！？?!]|$)/g,'$1').replace(/(?:原|旧)?(?:地名|地址|场地|地点)(?:请)?(?:删掉|删除|去掉)/g,'').replace(/(?:同一(?:个)?|原来(?:的)?|相同的?)(?:钟点|时刻)(?![\d一二三四五六七八九十])/g,'原时刻')
      .replace(/(?:不要|不用|别)(?:再)?(?:补|加|写)(?:上|入)?(?:其[他它]|别的|额外)(?:内容|安排|信息|要求|说明)/g,'')
      .replace(/^(?:回到|切回)(?:中文|英文|汉语|英语)[，,]?/,'')
      .replace(/还是(?:用)?(?:英语|英文|中文|汉语)[。?？]?$/,'')
      .replace(/往([前后])改(?=[半一二三四五六七八九十\d]+个?(?:小时|分钟|刻钟))/g,'往$1挪');
    if(/时区|分别|或者|还是(?![你我](?:接|送|联系|提醒|负责))|如果|原定|回到|之前的|取消|不用提|省略|删掉|不要|不再|只译|只翻|有变|改天|暂定|点到点|小时后|小时内|提前到场|之前到|迟到|提早到/.test(text.replace(/算(?:不算)?迟到(?:吗|呢)?[?？]$/,'')))return;
    const found=times(text);
    // A partial spoken edit inherits the period of a single appointment.
    // An explicit clock (including HH:mm) always supplies its own period.
    if(current!==undefined && current>=720 && found?.length===1 && found[0]<720 &&
       found[0]>=60 && !/上午|早上|凌晨|中午|下午|晚上|晚间|傍晚|[：:]|[ap]\.?m/i.test(text) &&
       /(?:改|换|移|挪|调整|定)(?:到|为|成|至)\s*(?:[一二两三四五六七八九十]|[1-9])点/.test(text))
      found[0]+=720;
    // A single timestamp can occur both in a rule and a question
    // about its endpoint. Do not merge different instants or ranges.
    const absolute=found && found.length===2 && found[0]===found[1] &&
      /[，,].*(?:整|正好|恰好|刚好).*(?:算|可以|允许)/.test(text)?found.slice(0,1):found;
    if(!absolute || absolute.length>1)return;
    if(absolute.length===1){
      if(current!==undefined && !/改|定|调整|换|挪|现在|推迟到|提早到|延至/.test(text))return;
      current=absolute[0];
    }
    const change=/(提前|提早|延后|推迟|顺延|后移|往后挪|往前挪|向后推|后推)(?:了|再)?(半|\d{1,3}|[一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?:个)?(小时|分钟|刻钟)/g;
    const shifts=[...text.matchAll(change)];
    if(shifts.length){
      if(current===undefined || absolute.length || shifts.length!==1 ||
        /到场|抵达|至少|以前|之前|留出|报到|早到|不变|半小时\d|小时\d|分钟到|小时到|可以|尽量|希望/.test(text))return;
      const [,operation,amount,unit]=shifts[0];
      const scale=unit==='小时'?60:unit==='刻钟'?15:1;
      const delta=(amount==='半'?.5:count(amount))*scale;
      if(!Number.isSafeInteger(delta) || delta<=0)return;
      current+=(/提前|提早|往前/.test(operation)?-1:1)*delta;
      if(current<0 || current>=1440)return;
    }else if(!absolute.length && /时间待定|还没定|时间未定/.test(text)){
      current=undefined;
    }else if(!absolute.length && /几点|早\d|晚\d|分钟|小时|刻钟|钟点|改期/.test(text.replace(/钟点(?:保持)?(?:不动|不变|照旧)/g,'')))return;
  }
  return current===undefined?undefined:clock(current);
}

// Writer and verifier use the same location aliases. A field mention
// licenses the label only, never an invented value.
export const locationLabel=/地点|位置|地址|场地|原地|展厅|会场|场馆|教室|房间|会议室|礼堂|楼[层号0-9]|venue|location|room/i;

// Unknowns are attached to fields. Resolving a clock cannot resolve a
// pending venue, participant, or any other independent field.
// The author and validator share a visibility operation. Suppressing a
// field changes publication, never the value retained for restoration.
export function publicationVisibility(clause:string){
  const edit=/^(?:请|再|现在|只|暂时|暂且|先)*(不要提及?|不提及?|不写|不要写|别写|别提及?|省略|去掉|删除|恢复|保留|补上|加上|写明|重新写)(?:任何|有关)?(地点|场地|地址|会场|教室|房间|楼层|时间|日期|费用|原因|人数|名单|报名(?:办法|方式|方法|渠道)?)(?:的)?(?:信息)?$/.exec(clause.trim());
  if(!edit)return;
  const field=edit[2].replace(/会场|场地|地址/,'地点');
  const fields=field==='地点'?['地点','教室','房间','楼层','楼栋']:
    field==='报名'?['报名','报名办法','报名方式','报名方法','报名渠道']:[field];
  return {fields,show:/恢复|保留|补上|加上|写明|重新写/.test(edit[1])};
}

// An explicit assignment is a single transition, shared by the draft
// renderer, pending-slot ledger and validation. Never use an entity in
// the assigned value as the field name, or a question as a confirmation.
export function confirmedProperty(clause:string){
  const match=/^(?:请)?(?:补充|写明|注明|加上|确认|更新|改为|补上)?(时间|日期|日程|教室|会场|场地|地点|房间|地址|位置|费用|金额|价格|人数|名额|主题|负责人)(?:已经|已)?(?:确定|确认|落实|敲定|定)?(在|为|是)([一-龥0-9A-Za-z]{1,24}?)了?$/.exec(clause.trim());
  if(!match || /不|没有|待|未|取消|另外|以及|之后|改成|照旧|其他|删除|去掉|保留|沿用|或|还是|暂|预计|再加|并且|翻译|改写|可能|如果|假设|据说|[吗呢吧]|是否|能否|还没/.test(match[3]))return;
  const [,field,verb,value]=match;
  return {field,verb,value};
}

// Pending status may precede or follow a property. Only isolate an
// entire clause. Embedded descriptions belong to the original prose.
export function pendingProperty(clause:string){
  const input=clause.trim();
  const field=input.replace(/^(?:暂时?|目前|尚|还|仍然?)?(?:未确定|不确定|未确认|没定下|没定|待确认)(?=.)/,'')
    .replace(/(?:暂时?|目前|尚|还|仍然?)?(?:未确定|不确定|未定|待定|待确认|未确认|没定)$/,'');
  if(input!==field && /^(?:地点|场地|地址|会场|教室|位置|房间|费用|时间|日期|日程|金额|价格|人数|名额|名单|主题|负责人|报名(?:方式|方法|办法|渠道)?)$/.test(field))return field;
}

export function unresolvedFields(rows:readonly string[]){
  const slots=new Set<string>();
  // Publication visibility is independent of factual resolution. Hiding
  // a pending field does not assign it a value. Re-showing it must
  // recover its original status, including across language edits.
  const omitted=new Set<string>();
  for(const row of rows){
    for(const clause of row.split(/[，,。；;！!]/)){
      const edit=publicationVisibility(clause);
      if(edit){
        for(const field of edit.fields){
          if(edit.show)omitted.delete(field);
          else omitted.add(field);
        }
        continue;
      }
      if(!clause || /[？?]|是否|如果|假设|能否|不要提|别提|不能出现|不要写|仍保留原/.test(clause))continue;
      // Referring to removed wording does not create a new pending field.
      // Only a positive value may clear the earlier one.
      if(/^(?:删[除掉]|去掉|移除|不再写|取消).{0,12}(?:未定|待定|未确认)(?:的?(?:说法|表述|说明|字样))?$/.test(clause.trim()))continue;
      // Track user-defined attributes alongside known calendar slots.
      // Only a positive assertion about the same named field resolves it.
      // A question, conditional or an update to a sibling stays read-only.
      const named=/^([一-龥a-zA-Z]{2,10}?)(?:现在|目前|已经|暂时|尚|还|仍|仍然|已|也|确定)?(?:没定|未定|待定|未确定|没确定|未确认|待确认|定了|定为|定在|定下|确定为|确认为|已定|敲定|改为|改成)/.exec(clause.trim());
      const assigned=confirmedProperty(clause);
      const pending=pendingProperty(clause);
      const field=assigned?.field??pending??clause.match(/报名渠道|几点|何时|日子|哪天|几号|楼层|楼栋|展厅|会场|场馆|平台|渠道|费用|联系人|钟点|时间|时刻|日期|星期|周几|地点|教室|房间|场地|地址|人数|人选|名单|名额|原因/)?.[0]??named?.[1];
      // A floor, room or building may be pending independently of the venue.
      const key=field?.replace(/几点|何时|钟点|时刻/,'时间').replace(/日子|哪天|几号|星期|周几/,'日期').replace(/展厅|会场|场馆|场地|地址/,'地点');
      if(assigned && key){
        slots.delete(key);
        continue;
      }
      if(pending || /待确认|未确认|没确定|待定|暂时不知道|还不知道|还没选好|没定(?!价)|尚未选定|仍空着|另行通知|另行确定|还没(?:有)?(?:定|敲定|确定|决定)|未(?:确定|敲定|决定|定)|暂时没定|待确认/.test(clause)){
        slots.add(key??'unknown');
      }else if(!/不确定|未能|不能|还是/.test(clause) &&
        (named && /(?:定了|定下|确认为)(?:是|为)?[^，,。？?]+/.test(clause) ||
        key && clause.startsWith(key) && /^(?:已)?定(?:在|为|于)?(?:[一二三四五六七八九十0-9]+(?:层|楼|号|点|元|人|室|区|栋))/.test(clause.slice(key.length)) ||
        /已定|已敲定|改定|明确(?:为|了)|定在|确定(?=为|了|是|(?:在)?(?:上午|下午|早上|晚上|中午)?(?:\d|[一二三四五六七八九十]))|敲定|定为|定于|改为|改成|改到|调整为/.test(clause))){
        const clock=/(?:\d{1,2}[:：点]|[一二三四五六七八九十]点)/.test(clause);
        const date=/周[一二三四五六日天]|星期|[号日]$/.test(clause);
        if(clock)slots.delete('时间');
        if(date)slots.delete('日期');
        // Changing the weekday leaves the hour unresolved and vice versa.
        if(key && !(key==='时间' && date && !clock) && !(key==='日期' && clock && !date))slots.delete(key);
        if(!key && !clock && !date && slots.size===1 && /已定|已敲定|改定|明确为|定在|确定为|敲定为/.test(clause))
          slots.clear();
        if(slots.size===1 && slots.has('unknown') && /已定|已敲定|确定为|敲定为/.test(clause))slots.clear();
      }
    }
  }
  for(const field of omitted)slots.delete(field);
  return slots;
}

export function pendingClock(source:string){
  return /(?:时间|几点|钟点|时刻|何时|开场|开始时间)(?:还|仍然?|暂时|尚|也|暂|都|还没有|还没)?(?:待定|未定|没定|还没定|未确定|没确定)/.test(source);
}

export function revisionIssues(frame:Revision,answer:string){
  const value=currentClock(frame);
  if(!value || /前后对比|原时间和|旧版和|改前和|原来和|两个版本|分别写/.test(frame.question) || /只.{0,6}(?:地点|人数|参加人|姓名|星期|日期|条件)(?:[。！?？]|$)/.test(frame.question))return [];
  const mentions=times(answer);
  if(!mentions?.length || mentions.some(n=>clock(n)!==value))return ['当前唯一确定的时刻是'+value+'。修订已经生效，不能重复平移，也不要省去时刻。'];
  if(pendingClock(frame.source) && !/(?:地点|场地|房间|人选|名单|人数|名额).{0,4}(?:待定|未定|没定|未确定)/.test(frame.source) &&
    /还没定|未确定|未定|待定|undetermined|not yet|to be (?:decided|announced|confirmed|determined)|unspecified|\bTBD\b/i.test(answer))
    return ['时间已经确定。不能把旧版待定状态转移到另一个事项。'];
  return [];
}

// Resolve the nearest *question* separately from assertions. The mention of
// a proposition in a question must never promote it to a user-supplied fact.
export function followUpFocus(turns:string[]){
  if(turns.length<2)return;
  const last=turns.at(-1)!.trim(),prior=turns.at(-2)!.trim();
  if(last.length>128 || prior.length>280 || !prior ||
     /回到|回看|最初|上上|第一版|重新开始|新问题|换个话题|另外问|最早|原问题/.test(last) ||
     !/^(如果|假如|只有|要是|再|那么|那|若|现在|只|仍|这个|那个|这时|改成|改为|补充|增加|此时|同样)|[呢吗][?？]?$|上一问|上个问题/.test(last))return;
  if(!/[？?]|能否|是否|怎么|怎样|如何|可能|可以|能不能|有没有/.test(prior))return;
  return {priorQuestion:prior,scope:'仅用于还原本轮省略的判断对象或所问指标，先应用本轮变更。上一问的假设只在该假设下讨论，不能当成事实。'};
}

// Reconstruct the active branch from user events. Keep unresolved edits as
// text; a matching dimension alone cannot identify one of several quantities.
export function revisionJournal(requests:readonly string[]){
  const initial=requests[0]??'';
  const quantities=/(?<![.\d+-])(\d+(?:\.\d+)?)\s*(小时|分钟|千米|公里|厘米|毫米|千克|毫升|秒|米|克|升|元|件|张|人|天|页|份|轮|个|次|本|辆|箱|组|瓶|支|套|趟|圈|%)/g;
  const cells=Array.from(initial.matchAll(quantities),m=>({
    unit:m[2],original:m[1],current:m[1],offset:m.index!,turn:1
  }));
  const actions=requests.map((text,index)=>{
    const kind=!index?'source':fieldRollback(text)?'restore':
      /互换|交换|对调/.test(text)?'exchange':
      /改为|改成|换成|实际|其实|更正|调整|替换|不再|写错|改到|换为|改用|换作/.test(text)?'replace':
      /额外|又|再[多加添来]|继续|另[加有]|增加|再来|减少|拿走|延长|缩短/.test(text)?'accumulate':
      /原[本来先始]|最初|开始/.test(text)?'reference':'query';
    return {index,kind,values:text.match(/[+-]?\d+(?:\.\d+)?%?/g)??[]};
  });
  let resolved=!!cells.length && cells.length<=12 && !/[%％]|\d+\s*[-~至]/.test(initial);
  for(const {index,kind,values} of actions.slice(1)){
    if(!resolved)break;
    const text=requests[index];
    if(kind==='query' && !values.length && !/换|减|增|撤|多|少|再|翻|倍|折|退|原|加|去掉|改|不算|另|剩下|拿|半|走|来|离开|[零一二三四五六七八九十两]/.test(text))continue;
    const hits=Array.from(text.matchAll(quantities));
    if(kind!=='replace' || hits.length!==1 || values.length!==1 ||
       !/(?:改为|改成|换成|更正为|改到|换为|改用|换作)\s*$/.test(text.slice(0,hits[0].index)) ||
       /不改|没改|不要|增加|减少|多|少|提前|延后|另外|又|各|每个|翻倍|撤销/.test(text)){
      resolved=false;break;
    }
    const candidates=cells.filter(c=>c.unit===hits[0][2]);
    if(candidates.length!==1){resolved=false;break;}
    Object.assign(candidates[0],{current:hits[0][1],turn:index+1});
  }
  const bindings=resolved?cells.filter(c=>c.turn>1).map(({offset,...binding})=>binding):[];
  return {actions,bindings};
}

// Decode simultaneous edits field by field. An utterance can both replace
// one quantity and add to another. Preserve clause boundaries, and attach
// the annotation only when an explicit operator precedes a measurement.
export function quantityEdits(text:string){
  const edits=[];
  for(const clause of text.normalize('NFKC').split(/[。,;！？!?]/)){
    if(/不要|不再|不改|不用|没有|不是|翻译|引用|相差|相比|多少|几倍/.test(clause))continue;
    const data=/^(.*?)(改成|换成|调整为|改为|更正为|调到|缩到|缩成|降到|增加到|减少到|延长到|加到|变成|提前|推迟|推后|延长|顺延|增加|缩短|减少|追加|多跑|再加|扣除|退回|拿走)(一刻钟|半小时|\d+(?:\.\d+)?(?:分钟|小时|千米|公里|千克|毫升|秒|米|克|升|人|元|件|天|张|页|分|圈|轮|次|把|组|个|盒|支|趟|本|份))(?:了|后|呢)?$/.exec(clause.trim());
    if(!data)continue;
    const [,subject,op,amount]=data;
    const action=/提前|缩短|扣除|退回|拿走|^减少$/.test(op)?'subtract':
      /到|为|成/.test(op)?'set':'add';
    edits.push({subject,action,amount:amount==='一刻钟'?'15分钟':amount==='半小时'?'30分钟':amount});
  }
  return edits;
}

// A schedule is an ordered collection of named fields, not a bag of
// interchangeable durations. Commit a revision only when every operand
// resolves to one distinct field. Never read a previous generated time.
export function scheduleProjection(requests:string[]):{state:{timeline:{start:number;parts:{name:string;minutes:number}[]}[];delta?:number;finish?:number;deadline?:number};value:string}|undefined{
  if(!requests.length || requests.length>20 ||
    requests.some(q=>q.length>140 || /[.+%负~约]|同时|并行|交替|重叠|不含|不算|不计|取消|休息时间另|跨天|次日|凌晨|时区|至少|最多|大约|提前结束|解释|过程|只给|只要|翻译|改写|不要|不改|排除/.test(q)))return;
  const [root,...changes]=requests.map(q=>q.normalize('NFKC').replace(/\s/g,'')
    .replace(/一刻钟/g,'15分钟').replace(/半小时/g,'30分钟')
    .replace(/(?<![零一二两三四五六七八九十百千万0-9])(?:[一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?=分钟)/g,n=>String(count(n))));
  // An intermediate milestone is an end-of-prefix projection. Only
  // extend that prefix while all edits identify a unique interval.
  const milestone=/^([一-龥]{0,12})(\d{1,2})(?:点|:)(\d\d?)分?(?:开始|开场|出发),先(.+?),(?:请问)?([一-龥]{1,6})几点(?:开始|出发|开场)[?。]?$/.exec(root);
  if(milestone && !/每天|昨天|明天|昨晚|明晚|推迟|提前|改|大约|不是|如果|往返/.test(root)){
    const [,heading,hour,minute,steps,name]=milestone;
    const period=/(上午|早上|下午|晚上)$/.exec(heading)?.[0];
    if(/中午|凌晨|夜里|半夜/.test(heading) || +hour===12 && period)return;
    const offset=(period==='下午' || period==='晚上') && +hour<12?12:0;
    if(+hour>23 || +minute>=60 || period && (+hour>12 || !+hour) || offset && !+hour)return;
    const start=(+hour+offset)*60 + Number(minute);
    const query=changes.at(-1);
    const tail=query && /^([一-龥]{1,8}?)(\d{1,3})分钟,(?:离|距|距离)(?:中午|上午|下午|晚上)?(\d\d?)(?:点|:)(?:(\d\d?)分?)?(?:还剩|还有|相差)(?:几分钟|多少分钟|多久)[?。]?$/.exec(query);
    const remaining=tail?changes.slice(0,-1):changes;
    const input=[clock(start)+'开始,先'+steps+',几点结束?',...remaining.map(q=>q
      .replace(/^(?:把|将)/,'').replace(/,(?:其[他余](?:照旧|不动|不变),)?(?:报一下|请问)?([一-龥]+?)(?:几点(?:开始|开场|开|出发)|开始时间)[?。]?$/,
       (match,part)=>part===name?',几点结束?':match))];
    const prefix=scheduleProjection(input);
    if(!prefix || !tail)return prefix;
    if(!tail[1].startsWith(name) || /提前|延|改|再|多|少|不|还剩|相差/.test(tail[1]) || /相差/.test(query!))return;
    const limit=times(query!);
    if(limit?.length!==1 || !prefix.value.includes(':'))return;
    const [h,m]=prefix.value.split(':').map(Number);
    const finish=h*60+m+Number(tail[2]);
    if(finish>=1440 || finish>limit[0] || !Number.isFinite(finish))return;
    return {state:{...prefix.state,finish,deadline:limit[0]},value:(limit[0]-finish)+'分钟'};
  }
  const m=/^(?:[一-龥]{1,10}?从)?(\d{1,2})(?:点|:)(\d{1,2})分?(?:开始|开场|出发)?[,;]?先(.+?)[,;]?(?:结束几点|几点结束|何时结束|结束时间|几点完成)[?。]?$/.exec(root);
  if(!m || +m[1]>23 || +m[2]>59 || /上午|下午|晚上|中午|每天|隔天/.test(root))return;
  const start=Number(m[1])*60+Number(m[2]);
  const segments=m[3].split(/[,;]?(?:然后|接着|再)/);
  if(segments.length<2 || segments.length>10)return;
  const parts:{name:string;minutes:number}[]=[];
  for(const raw of segments){
    const match=/^([一-龥]{1,8}?)(?:用时|用|持续)?(\d{1,3})分钟$/.exec(raw);
    if(!match || /[每共只不比减加]|一共|包含|提前|延迟/.test(match[1]) || parts.some(p=>p.name===match[1]))return;
    parts.push({name:match[1],minutes:+match[2]});
  }
  const end=(s:{start:number;parts:typeof parts})=>s.parts.reduce((a,p)=>a+p.minutes,s.start);
  const timeline=[{start,parts}];
  if(end(timeline[0])>=1440)return;
  const subject=root.match(/^([一-龥]{1,10})从/)?.[1];
  for(const [idx,line] of changes.entries()){
    const last=timeline.at(-1)!;
    const compare=/^(?:现在|这次|本次|这)?比(最初|最开始|原先|上次|上一版)(?:的)?(?:安排|计划)?(?:[早晚]结束几分钟|早还是晚,?差几分钟)[?。]?$/.exec(line);
    if(compare){
      if(idx!==changes.length-1)return;
      const base=/上/.test(compare[1])?timeline.at(-2):timeline[0];
      if(!base)return;
      const delta=end(last)-end(base);
      return {state:{timeline,delta},value:delta===0?'结束时间相同。':(delta>0?'晚':'早')+Math.abs(delta)+'分钟。'};
    }
    const next={start:last.start,parts:last.parts.map(p=>({...p}))};
    const used=new Set<number>();
    let modified=false;
    for(const clause of line.split(/[,;。?]/).filter(Boolean)){
      if(/^(?:(?:其他|其余|各段|两段|其余各段)(?:时长|时间)?(?:不变|照旧|沿用改后)|(?:现在|当前|新的?)?(?:重新|再|重)?(?:报|算|算一下|给出)?(?:结束时刻|结束时间|几点结束|何时结束|结束几点)呢?)$/.test(clause))continue;
      const startField=/^(?:开场|开始|起点|开工|出发)(?:时间|时刻)?$/;
      if(startField.test(clause.replace(/(?:不动|不变|照旧)$/,'')) && /不动|不变|照旧/.test(clause))continue;
      // A named invariant is a constraint on the current snapshot,
      // not another edit. Verify references to prior increases/decreases.
      const retained=/^([一-龥]{1,8}?)(?:时长|时间)?(?:不动|不变|照旧|按(延长|缩短)后的算)$/.exec(clause);
      if(retained){
        const index=next.parts.findIndex(p=>p.name===retained[1]);
        if(index<0 || used.has(index))return;
        if(retained[2]){
          const delta=last.parts[index].minutes-parts[index].minutes;
          if(retained[2]==='延长'?delta<=0:delta>=0)return;
        }
        used.add(index);
        continue;
      }
      const [edit]=quantityEdits(clause);
      if(!edit || !/^\d{1,3}分钟$/.test(edit.amount))return;
      let key=edit.subject.replace(/^(?:再)?(?:把|将)?(?:整个)?/,'').replace(/再$/,'');
      if(subject && key.startsWith(subject) && startField.test(key.slice(subject.length)))key=key.slice(subject.length);
      const origin=startField.test(key);
      const possible=next.parts.map((p,i)=>key===p.name || key.startsWith(p.name) && /^(解|部分|环节|阶段|时间|时长)$/.test(key.slice(p.name.length))?i:-1).filter(i=>i>=0);
      if(!key || possible.length+Number(origin)!==1)return;
      const index=origin?-1:possible[0];
      if(used.has(index) || origin && edit.action==='set')return;
      used.add(index);
      modified=true;
      const before=origin?next.start:next.parts[index].minutes;
      const n=parseInt(edit.amount,10);
      const after=edit.action==='set'?n:before+(edit.action==='add'?n:-n);
      if(after<0)return;
      if(origin)next.start=after;
      else next.parts[index].minutes=after;
    }
    if(!modified || end(next)>=1440)return;
    timeline.push(next);
  }
  return {state:{timeline},value:clock(end(timeline.at(-1)!))};
}

// Replay named, non-overlapping durations as a ledger. An exclusion is
// a read filter, never a destructive edit to a duration. A late question
// about the clock still needs the excluded time. Reject ambiguous writes.
export function durationLedger(rows:readonly string[]){
  if(rows.length<2 || rows.length>8 || rows.some(s=>s.length>100 ||
    /[+%-]|秒|小时|每天|每次|各自|同时|并行|约|最多|至少|另一个|撤销|改回|恢复|原先|假设|时区|跨天|先后顺序|分别|过程|解释|格式|只[报给要]|相差|超过|不到|一共几段/.test(s)))return;
  const [seed,...rest]=rows.map(s=>s.normalize('NFKC').replace(/\s/g,'').replace(/[。?]$/,'')
    .replace(/(?<![百千零一二两三四五六七八九十])([一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?=点|分钟|分开始|刻钟|段)/g,
      (_,raw)=>String(count(raw)))
    .replace(/([1-3])刻钟/g,(_,n)=>Number(n)*15+'分钟'));
  if(!seed.includes('分钟') || !/总共|不重叠|总时长|几点|何时|合计|一共/.test(seed))return;
  const parts=seed.split(/[,、。;]/);
  const start=/^(?:(?:[一-龥]{1,6})?从|我)?(?:早上|上午|下午|晚上)?\d{1,2}(?:点(?:\d{1,2}分?|半)?|:\d\d)(?:开始(?:做|进行)?[一-龥]{0,4}|出发|出门|启程|上课|开会|开工)$/.test(parts[0])
    ? times(parts.shift()!)?.[0]:undefined;
  const slots=new Map<string,number>();
  for(const part of parts){
    if(/^(?:这[一二两三四五六七八九\d]段)?不重叠$/.test(part) ||
      /^(?:一共|合计|总共|几点|何时|总时长)[^0-9]{0,10}$/.test(part))continue;
    const field=/^(?:上午|下午|先|然后|接着|再)?([一-龥]{1,8}?)(?:了|用时|耗时)?(\d{1,3})分钟$/.exec(part);
    if(!field || /等于|缩短|增加|减少|改|去掉|不含|比|每|总(?!结)|合计|共|一半/.test(field[1]))return;
    const tag=slots.has(field[1])?field[1]+'#'+slots.size:field[1];
    slots.set(tag,Number(field[2]));
  }
  if(slots.size<2 || start===undefined && !/不重叠|先.{1,16}再/.test(seed) || seed.replace(/不重叠/g,'').includes('重叠'))return;
  const state=[Object.fromEntries(slots)];
  const match=(name:string)=>{
    const ordinal=/^第([1-9])段$/.exec(name);
    if(ordinal){
      const keys=[...slots.keys()].filter(k=>slots.get(k)!>0);
      if(keys.length!==slots.size)return;
      return keys[Number(ordinal[1])-1];
    }
    const keys=[...slots.keys()].filter(k=>name===k || name.startsWith(k) || k.startsWith(name) || k.endsWith(name));
    return keys.length===1?keys[0]:undefined;
  };
  let excluded:string|undefined;
  for(const event of rest){
    excluded=undefined;
    // Normalize relative insertion to a named pair only when its two
    // neighbours are unambiguous. Never guess between three or more.
    const insertion=/^(?:在)?(?:这?[两二])?(?:个)?(?:环节|项|段|步)?(?:中间|之间)(?:另|还要|再|又)?(?:插入|插|穿插|加入|加上|加|算上|安排)(?:一次|一个)?(\d{1,3})分钟(?:的)?([一-龥]{1,6})(?=,|$)/;
    const current=event.replace(/(缩短|增加|延长|减少)(?:到|至)(?=\d+分钟)/,'改为');
    const normalized=slots.size===2 && ![...slots.values()].includes(0)
      ?current.replace(insertion,(_,n,name)=>[...slots.keys()].join('和')+'之间,再加'+name+n+'分钟'):current;
    const [first,...tail]=normalized.replace(/之间(?=再|又|另|额外)/,'之间,').split(/[,。;]/);
    // A relative insertion must identify two adjacent stages. Insert
    // between them so later ordinal edits still target the right stage.
    const between=/^([一-龥]{1,8}?)[和与]([一-龥]{1,8}?)之间$/.exec(first);
    const change=between?tail.shift():first;
    if(!change)return;
    if(tail.some(t=>/不含|不算|取消|休息除外|再多|再少|倍数|\d|倍|再加|扣除|删|改为|减去|调整为|缩短|延长|不计/.test(t)))return;
    const patch=/^(?:把|将)?(第[1-9]段|[一-龥]{1,8}?)(?:这段|那段|临时)?(延长|加长|多用|缩短|减少|增加|少用|快|慢|改为|改成)(?:了)?(\d+分钟|一倍)$/.exec(change);
    const added=/^(?:[一-龥]{1,4}[前后])?(?:额外|又|再|另)(?:加|新增)?([一-龥]{1,6}?)(?:了)?(\d{1,3})分钟$/.exec(change);
    const omit=/^(?:如果)?(?:扣掉|扣除|不算|不计|除去)([一-龥]{1,6}?)(?:的?时间)?$/.exec(change);
    const cancel=/^(?:取消|去掉)(?:中间的)?([一-龥]{1,6})$/.exec(change);
    if(between){
      const a=match(between[1]),b=match(between[2]);
      const ordered=[...slots.keys()];
      if(!a || !b || !added || slots.has(added[1]) || ordered.indexOf(a)+1!==ordered.indexOf(b))return;
      const tailKeys=ordered.slice(ordered.indexOf(b));
      slots.set(added[1],Number(added[2]));
      for(const key of tailKeys){
        const value=slots.get(key)!;
        slots.delete(key);
        slots.set(key,value);
      }
    }else if(cancel){
      const key=match(cancel[1]);
      if(!key)return;
      slots.set(key,0);
    }else if(patch){
      const key=match(patch[1]);
      if(!key)return;
      const minutes=slots.get(key)!;
      const op=patch[2];
      if(patch[3]==='一倍' && !/延长|加长|增加/.test(op))return;
      const amount=patch[3]==='一倍'?minutes:parseInt(patch[3],10);
      const next=/改/.test(op)?amount:minutes+(/缩短|减少|少用|快/.test(op)?-amount:amount);
      if(next<0 || next>=1440)return;
      slots.set(key,next);
    }else if(added && !slots.has(added[1]))slots.set(added[1],Number(added[2]));
    else if(omit){
      excluded=match(omit[1]);
      if(!excluded)return;
    }else if(!/^(?:现在|目前|新|总共|实际|总时长|合计|几点|最新|那)[^0-9]{0,12}$/.test(change) ||
        /变|改|加|减|扣|多了|少了|延|快|慢|缩|不算|取消/.test(change))return;
    state.push(Object.fromEntries(slots));
  }
  const last=rest.at(-1)!;
  const sum=[...slots].reduce((n,[k,v])=>n+(k===excluded?0:v),0);
  const arrival=/几点|(?:抵达|到达|结束)(?:时间|时刻)|什么时候结束/.test(last);
  if(arrival && (start===undefined || excluded || start+sum>=1440) ||
     !arrival && !/(?:总共|总时长|合计|一共|加起来|用掉).{0,8}(?:分钟|多久|多少|时长|总时长$)|(?:^|,)更新.{0,4}总时长$/.test(last))return;
  return {value:arrival?clock(start!+sum):sum+'分钟',state:{start,state,excluded}};
}

// Translating a block and extending its duration are independent edits.
// Only consume a single, unambiguous start and non-overlapping extensions.
export function intervalState(turns:readonly string[]){
  if(!turns.length || turns.length>8 || turns.some(s=>s.length>90 ||
    /约|预计|至少|不算|不计|不含|包含|重叠|同时|时区|跨天|解释|比较|只给|只要|翻译|英文|列式|过程|提前结束|改回|若|假如|每天/.test(s)))return;
  const rows=turns.map(t=>t.normalize('NFKC').replace(/\s/g,'').replace(/半个?小时/g,'30分钟')
    .replace(/(?<=点)([一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(?=分(?!钟))/g,n=>String(count(n))));
  const first=/^(?:[一-龥]{0,8})?(?:开课|开场|开始|开工|上课|出发|开会)(?:时间)?(?:是|为|在)?((?:上午|下午|早上|晚上)?[一二两三四五六七八九十\d]{1,2}(?:点(?:\d{1,2}分|半)?|:\d\d)),(?:时长|课长|会长|持续|历时|全程)(\d{1,3})分钟,(?:请问)?(?:几点|何时)结束[?。]?$/.exec(rows[0]);
  if(!first)return;
  const parsed=times(first[1]);
  if(parsed?.length!==1)return;
  let start=parsed[0],duration=+first[2],elapsed=false;
  for(const row of rows.slice(1)){
    elapsed=false;
    const shift=/^(?:整场|整体|全程|全体|开始时间|开场|起点)?(?:往后挪|推迟|后移|提前|往前挪)(\d{1,3})分钟(?:,(?:新的?|现在的?)?(?:结束时间|几点结束|何时结束)呢?)?[?。]?$/.exec(row);
    const extra=/^(?:起点不动,|开始时间不变,)?(?:再|额外)?(?:增加|追加|加上|延长)(?:一段)?(\d{1,3})分钟(?:的[一-龥]{1,6})?(?:,算在原[一-龥]{1,4}外|,几点结束|,何时结束)?[?。]?$/.exec(row);
    if(shift)start+=(/提前|往前/.test(row)?-1:1)*Number(shift[1]);
    else if(extra)duration+=Number(extra[1]);
    else if(/^(?:从开始到[一-龥]{0,6}结束)?(?:总时长|全程|总共|一共)(?:是|有|用)?多少分钟[?。]?$/.test(row))elapsed=true;
    else return;
    if(start<0 || start+duration>=1440)return;
  }
  if(start+duration>=1440)return;
  return {state:{start,duration,elapsed},value:elapsed?'合计'+duration+'分钟。':clock(start+duration)+'结束。'};
}

// Inverse scheduling uses independent slots. Reverting a meeting does not
// revert a revised trip duration or the required arrival margin.
// A stated departure and a required arrival are opposite ends of a trip.
// Never infer a deadline by reading the first clock without its predicate.
const arrivalQuestion=/(?:几[点时]|什么时间|什么时候|何时)(?:钟)?(?:能|会|可以|才能)?(?:抵达|到达|到)(?:目的地|现场|场馆|家|学校|车站)?[。？?]?$|(?:到达|抵达)(?:的)?时间(?:是|为)?几点[。？?]?$/;
export function arrivalState(rows:readonly string[]){
  const root=rows[0];
  if(!root || !arrivalQuestion.test(root) || !/(?:出发|动身|出门)/.test(root) ||
    /跨天|明天|昨天|时区|换乘|提前到|至少|最晚|最早|[多减少增]花|小时|或者|分别|以及|还要|途中|休息|再等|之前|如果|假如|假设|可能|大约/.test(rows.join(' ')))return;
  const initial=times(root);
  const durations=[...root.matchAll(/(\d{1,3}|[一二三四五六七八九十两]{1,3})分钟/g)];
  if(initial?.length!==1 || durations.length!==1 ||
    !/(?:车程|行程|路程|路上|耗时|需要|用时|通勤|骑车|步行|要|坐车)\s*(?:为|是)?\s*$/.test(root.slice(0,durations[0].index)))return;
  const travelMinutes=count(durations[0][1]);
  let departure=initial[0];
  if(!(travelMinutes>0) || departure+travelMinutes>=1440)return;
  for(const line of rows.slice(1)){
    if(!arrivalQuestion.test(line))return;
    const edit=/^(?:现在|又|再)?(?:出发|出门|动身)(?:时间)?(?:比计划|比原来)?(推迟|延后|晚|提前|早)了?(\d{1,3})分钟[,，]?(?:其他条件不变|其余不变|其他照旧|路程不变)?[,，]?(?:那|现在|预计)?$/.exec(line.replace(arrivalQuestion,''));
    if(!edit)return;
    departure+=(/早|提前/.test(edit[1])?-1:1)*Number(edit[2]);
    if(departure<0||departure+travelMinutes>=1440)return;
  }
  return {departure:clock(departure),travelMinutes,arrival:clock(departure+travelMinutes)};
}
export function departureState(rows:readonly string[]){
  if(rows.some(line=>arrivalQuestion.test(line)))return;
  const [source]=rows;
  if(!source || !/出发|动身|出门/.test(source) || !/最晚|几点|倒推/.test(source) ||
    /小时|换乘|时区|跨天|分钟后|几趟|分别|路上再|多花|少花|增加|减少|改乘|推迟了|晚点/.test(rows.join(' ')))return;
  let deadline:number|undefined,trip:number|undefined,margin=0;
  for(const [i,line] of rows.entries()){
    const clocks=times(line);
    if(!clocks || clocks.length>1)return;
    if(clocks.length)deadline=clocks[0];
    const normalized=line.replace(/([一二三两])刻钟/g,(_,n)=>String(count(n)*15)+'分钟');
    const spans=[...normalized.matchAll(/(\d{1,3}|[一二三四五六七八九十两]{1,3})分钟/g)];
    if(i && !clocks.length && !spans.length && !/原|恢复|最初|几点|出发|出门|动身|时刻/.test(line))return;
    for(const match of spans){
      const n=count(match[1]);
      const prefix=normalized.slice(0,match.index).split(/[，。；,]/).at(-1)!;
      if(/提前|预留|留出|之前|前$/.test(prefix))margin=n;
      else if(/路|车程|行程|过去|到达|耗时|走|通勤|骑|坐车|用时|花费/.test(prefix))trip=n;
      else return;
    }
    if(i && /最初|原定|改回|一开始/.test(line)){
      if(!/(?:最初|原定|改回|一开始).{0,5}(?:时间|时刻|预约|开场|开始|出发前的安排)/.test(line))return;
      deadline=times(source)?.[0];
    }
    if(deadline===undefined || trip===undefined || trip<=0 || deadline<trip+margin)return;
  }
  if(deadline===undefined || trip===undefined)return;
  return {deadline:clock(deadline),travelMinutes:trip,earlyMinutes:margin,latestDeparture:clock(deadline-trip-margin)};
}
