import type {AssistantAnswer, AssistantMessage} from '@cuberoot/shared/site-assistant';
import {practiceDestination} from './site_assistant_navigation.js';

// Consume the whole request. Unknown constraints, source requests, mixed goals
// and strict formats remain with the full planner, including on a revision.
const topics=['ZBLL','OLL','PLL','COLL'] as const;
type Topic=typeof topics[number];
type Focus='识别'|'执行'|'记忆'|'综合';
type Request={topic:Topic; unit:'月'|'周'; periods:number; days:number; minutes:number; hold:number; focus:Focus};
const digit='零一二三四五六七八九';
function numberOf(value:string):number{
  if(/^\d+$/.test(value))return Number(value);
  if(value==='两')return 2;
  if(value.includes('十')){
    const [a,b]=value.split('十');
    return (a?digit.indexOf(a):1)*10+(b?digit.indexOf(b):0);
  }
  return digit.indexOf(value);
}
const count='(\\d{1,3}|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])';
function parse(raw:string,base?:Request):Request|undefined{
  let text=raw.normalize('NFKC').replace(/[\s,。!?、]/gu,'').toUpperCase();
  if(!text || text.length>160 || /[0-9]1年|十[一二三四五六七八九]年/.test(text))return;
  const topic=text.match(/ZBLL|COLL|OLL|PLL/g);
  if(!base && (topic?.length!==1 || !/计划|规划|安排|方案|课表/.test(text)))return;
  if(base && (topic || !/改为|改成|调整|其他不变|其余不变|保留/.test(text)))return;
  const result:Request=base?{...base}:{topic:topic![0] as Topic,unit:'月',periods:0,days:5,minutes:45,hold:0,focus:'综合'};
  let changed=false;
  function take(pattern:string,apply:(n:number)=>void){
    text=text.replace(new RegExp(pattern),(_,n)=>{changed=true;apply(numberOf(n));return '';});
  }
  take('前'+count+'个?月(?:不学|不加|暂停学习)新公式',n=>{result.hold=n;});
  take('(?:每周|一周)(?:练习|训练|练|有)?'+count+'天',n=>{result.days=n;});
  take('(?:每天|每日|一天|每次)(?:只能|可以|能)?(?:练习|训练|练|有)?'+count+'分钟',n=>{result.minutes=n;});
  if(!base){
    text=text.replace('半年','六个月').replace('年度','一年').replace('一年','12个月').replace('1年','12个月');
    text=text.replace(new RegExp(count+'(个月|月|周)(?:内)?'),(_,n,u)=>{
      result.unit=u==='周'?'周':'月';result.periods=numberOf(n);return '';
    });
  }
  text=text.replace(/识别慢|认图慢|容易认错|执行慢|手速慢|记不住|容易忘|记忆差/,m=>{
    result.focus=/识别|认图|认错/.test(m)?'识别':/执行|手速/.test(m)?'执行':'记忆';changed=true;return '';
  });
  if(base&&!changed)return;
  text=text.replace(/其余内容保留|其他内容保留|其他不变|其余不变|调整为|改成|改为|帮我|请|麻烦|希望|我想要|我想|给我|为我|我要|我的|我|制定|设计|做|出|列出|列|写|安排|一份|一个|详细|具体|完整|系统|训练|学习|练习|计划书|计划|规划|方案|课表|三阶|掌握|学完|学会|练好|练|公式|在|用|的|ZBLL|COLL|OLL|PLL/g,'');
  const {days,minutes,hold,periods,unit}=result;
  if(text || periods<(unit==='周'?2:1) || periods>(unit==='周'?52:24) ||
    days<1||days>7||minutes<10||minutes>180||hold<0||hold>=periods||hold&&unit!=='月')return;
  return result;
}

export function curriculumRequest(question:string,history:AssistantMessage[]){
  if(!history.length)return parse(question);
  // Rebuild from the user's own turns. Never read numbers out of model prose.
  let base:Request|undefined;
  for(const message of history){
    if(message.role==='user'){
      base=parse(message.content)??(base&&parse(message.content,base));
    }else if(!base || !message.content.includes(base.topic+' 分阶段训练计划'))return;
  }
  return base&&parse(question,base);
}

const guidance={
  识别:'随机改变顶层朝向，先说出判断依据再动手。每次认错，找一个最相似的案例并排看，写下能排除另一种情况的色块关系。',
  执行:'先用慢速找到最不顺的两步，连同前后各一步单练。连续三次不停顿再接回整条公式，比较换手前后的失误率。',
  记忆:'看图后先遮住答案，回忆起手和收尾，再凭记忆完整执行。想不起来时只看第一段，隔两个案例再回测。',
  综合:'轮流做只认图、给定案例执行和随机混练。把识别、回忆和执行失误分栏记录，下次先处理次数最多的一栏。'
};
const cues={
  ZBLL:'先确认前两层已完成、顶层四条棱均已定向。按角朝向找大组，再比对侧面角块和棱块的相对颜色。角也已定向时转入 PLL。棱未定向时先走熟悉的 OLL 和 PLL。',
  PLL:'先确认顶面已完整定向。观察同侧两个角的颜色和中间棱的关系，分清只换棱、只换角和角棱同时置换，练完检查最后的顶层调整。',
  OLL:'先看顶层棱的朝向，再看角贴纸分布。每次做完检查顶色是否统一、前两层是否保持，最后接 PLL 完成还原。',
  COLL:'在顶棱已经定向时，先认角的朝向，再比较侧面角贴纸的关系。做完检查顶层角是否归位、顶棱方向是否保留，最后处理剩余棱置换。'
};

// The shared trainer already owns the immutable case inventory. Load it only
// for a recognized curriculum, never cache a user's answers or timetable.
async function catalogue(topic:Topic){
  const data=await import('@cuberoot/shared/timer/trainer-scramble');
  const rows=data[(topic+'_CASES') as `${Topic}_CASES`];
  const groups=new Map<string,number>();
  for(const row of rows){
    const group=topic==='ZBLL' ? ('name' in row?row.name?.split(' ')[0]:'') : topic;
    if(!group||!row.solutionAlg.trim())throw Error('Invalid practice catalogue');
    groups.set(group,(groups.get(group)??0)+1);
  }
  return {groups,total:rows.length,pll:data.PLL_CASES.length};
}

type Inventory=Awaited<ReturnType<typeof catalogue>>;
export function schedule(request:Request,inventory:Inventory){
  const {periods,unit,hold,minutes,days}=request;
  const weeks=unit==='周'?periods:Math.floor(periods*52/12);
  const through=(i:number)=>Math.floor(i*weeks/periods);
  const reserve=weeks-through(hold)>=4?Math.max(1,Math.floor((weeks-through(hold))/10)):0;
  const end=weeks-reserve;
  const active=end-through(hold);
  const slots=Math.max(1,days-1);
  const learning=Math.max(5,Math.floor(minutes*0.4));
  const perDay=Math.floor(learning/5);
  if(!inventory.total||[...inventory.groups.values()].reduce((n,size)=>n+size,0)!==inventory.total)
    throw Error('Mismatched practice inventory');
  const target=Math.min(inventory.total,active*slots*perDay);
  const reached=(week:number)=>Math.ceil(target*Math.max(0,Math.min(week,end)-through(hold))/active);
  const rows=Array.from({length:periods},(_,i)=>{
    const first=through(i)+1,last=through(i+1),from=reached(first-1),to=reached(last);
    let offset=0;
    const ranges:string[]=[];
    for(const [name,size] of inventory.groups){
      const lo=Math.max(1,from-offset+1),hi=Math.min(size,to-offset);
      if(lo<=hi)ranges.push(name+' '+(lo===hi?lo:lo+'–'+hi));
      offset+=size;
    }
    return {first,last,count:to-from,to,ranges};
  });
  if(rows.at(-1)?.to!==target || rows.reduce((sum,r)=>sum+r.count,0)!==target ||
     rows.some(r=>r.count>0&&!r.ranges.length))throw Error('Invalid practice allocation');
  return {rows,weeks,end,active,slots,target,learning,perDay,start:through(hold)+1};
}

type Decide=(system:string,input:unknown)=>Promise<string|undefined>;
export async function curriculumAnswer(request:Request,decide:Decide,signal:AbortSignal):Promise<AssistantAnswer|undefined>{
  const {topic,periods,unit,minutes,days,focus,hold}=request;
  const [inventory,raw]=await Promise.all([catalogue(topic),decide(
    '你是魔方训练教练。结合项目、周期、频率、课时和自述弱项，选择最合适的首要干预。从识别、记忆、执行、综合中选一项。自述弱项明确时必须优先处理该弱项。再选一种复习次序：易混对照、间隔回忆、限速慢练、随机交错。只输出两项，用逗号分隔。',
    {项目:topic,周期:periods+unit,每周天数:days,每天分钟:minutes,暂缓新公式月数:hold,自述弱项:focus==='综合'?'未说明':focus}
  )]);
  signal.throwIfAborted();
  const drills={
    易混对照:'从错题中找两个外观相似的案例，按甲、乙、乙、甲对照，再打乱顺序盲认。',
    间隔回忆:'把最易忘的案例放在开头，穿插其他情况后再回到原题。两次都能独立完成才移出错题。',
    限速慢练:'先把转速降到能连贯完成的程度，逐次加速。一旦出现停顿，退回上一次顺畅的速度。',
    随机交错:'每练过一个新案例就混入一个不同的已学案例，遮住组名测试能否独立判断。'
  };
  const [choice,drill,...extra]=(raw??'').trim().replace(/[。.!！]$/,'').split(/\s*[,，、]\s*/) as [Focus,keyof typeof drills,...string[]];
  if(extra.length||!Object.hasOwn(drills,drill))return;
  if(!Object.hasOwn(guidance,choice))return;
  const intervention=focus==='综合'?choice:focus;
  const {rows,weeks,end,active,slots,target,learning,start,perDay}=schedule(request,inventory);
  const {total,groups,pll}=inventory;
  const review=Math.floor(minutes*0.3),test=Math.max(1,Math.floor(minutes*0.1));
  const minimum=Math.ceil(total/(slots*active));
  const intro=topic==='ZBLL'
    ? '计时器中非 PLL 的 '+total+' 个案例按 '+Array.from(groups,([name,n])=>name+' 组 '+n+' 个').join('、')+'分组。另有 '+pll+' 个 PLL 案例，两部分合计 '+(pll+total)+' 个。下面单排非 PLL 部分，PLL 放入基础自测和复习。'
    : '以站内计时器的 '+total+' 个 '+topic+' 案例为范围。';
  const pacing=target<total
    ? '按当前时间只能安排 '+target+' 个，剩余 '+(total-target)+' 个留到下个周期。若要覆盖全部，每个新学日至少要容纳 '+minimum+' 个，建议延长周期或增加课时。'
    : '目标是覆盖全部 '+target+' 个案例，再通过延迟复测确认掌握。学完一遍不等于能在实战中稳定用出。';
  const firstBlock=rows[hold];
  const firstDays=(Math.min(end,firstBlock.last)-firstBlock.first+1)*slots;
  const example=Array.from({length:slots},(_,i)=>Math.floor(firstBlock.count/firstDays)+Number(i<firstBlock.count%firstDays));
  const table=rows.map(({first,last,count,to,ranges},i)=>{
    const week=first===last?first:first+'–'+last;
    const task=i<hold?'只复习旧案例':count?ranges.join('、'):'跨组复测';
    return '| '+(unit==='月'?'第 '+(i+1)+' 个月，':'')+'第 '+week+' 周 | '+task+' | '+count+' | '+to+' |';
  });
  const actions=['/recognize/'+topic.toLowerCase(),'/alg/3x3/'+topic.toLowerCase()+'/select']
    .map(path=>practiceDestination(path,'zh')).filter(a=>a!==undefined);
  const startingPoint=topic==='ZBLL'?'例如 H 组先确认角朝向，再挑两个侧面配色相近的案例做对照。不要仅凭顶面形状出手。':'';
  const answer=[
    '## '+topic+' 分阶段训练计划',
    '按 '+periods+(unit==='月'?' 个月（约 '+weeks+' 周）':' 周')+'、每周 '+days+' 天、每天 '+minutes+' 分钟安排。未指定的时间参数可调整。'+pacing,
    '### 先做一次摸底',
    cues[topic]+intro,
    '第一天先随机抽取熟悉的情况，不看提示执行，分别记下认错、忘记和手误。'+(topic==='ZBLL'?'如果 PLL 仍容易混淆，先把它练稳，顺延新组。':'')+'已会的案例通过复测即可跳过，腾出的时间用于错题。',
    '**'+(intervention==='综合'?'综合练习':'优先练'+intervention)+'**。'+guidance[intervention]+drills[drill]+startingPoint,
    '### 分阶段进度',
    '序号从每组第 1 个开始，按计时器案例顺序计数，作为个人清单序号。周次从开始训练算起。',
    ['| 周期 | 练习范围 | 新增 | 累计 |','| --- | --- | ---: | ---: |',...table].join('\n'),
    '### 每周怎么安排',
    (hold?'前 '+hold+' 个月不学新公式。':'')+(target?'第 '+(start===end?end:start+'–'+end)+' 周安排新学，共 '+active+' 周。每周前 '+slots+' 天可学新案例，以每个约 5 分钟估算，每天最多 '+perDay+' 个。将表中新增数均分到该阶段可用的新学日，余数在前几天各多学一个。':'当前课时优先复习，每个新案例建议预留至少 5 分钟。')+
      (days>1?'每周最后一个训练日只做随机复测，其他空余日休息。':'每周唯一的训练日用最后一段时间复测。')+(end<weeks?'第 '+(end+1===weeks?weeks:(end+1)+'–'+weeks)+' 周停止新增，打乱分组和朝向做跨组测试。':''),
    '例如，第 '+start+' 周按训练日依次新增 '+example.join('、')+' 个案例'+(days>1?'，最后一天只复测':'')+'。先从清单开头挑一个案例，在识别训练中说出依据，再去公式训练固定一套顺手的做法。下次训练先盲认上次的案例，答错就回到对照练习。',
    '### 每次 '+minutes+' 分钟',
    '1. **复习 '+review+' 分钟**。按第 1、3、7、14、30 天回看学过的案例，错题优先。\n'+
    '2. **专项 '+learning+' 分钟**。看图判断，再慢做、遮住公式回忆，最后换一个顶层朝向验证。没有新增任务时用这段时间交替练最容易混淆的两种情况。\n'+
    '3. **混练 '+(minutes-review-learning-test)+' 分钟**。把新旧案例混在一起，先认后做，随后接入完整还原。时间到就停，不为赶数牺牲准确率。\n'+
    '4. **记录 '+test+' 分钟**。写下案例、首次判断、是否独立完成、失误原因和下次复测日。',
    '### 复测和调整',
    '建议每周统计无提示首次成功次数和总尝试次数。每满四周从已学案例中随机抽 20 次，分两天完成也可以。至少 18 次首次正确且没有反复认错同一案例，再保持原进度。未达标时下周新增减半，连续两周未达标就暂停新增，先重练错题。',
    '期末隔 7 天做两轮独立盲抽，每轮至少 18/20，并核对清单中每个案例都有跨日成功记录。整套还原中仍会停顿的案例单独标记，下个周期优先复测。'
  ].join('\n\n');
  return {answer,actions,sources:actions.map(a=>({...a,read:false}))};
}
