// One action with a time allowance is not a request to fill a timetable.
// Keep corrections, mixed goals, special formats and non-cubing domains on
// the general route, which retains those additional requirements.
const topics=/^(?:魔方|速拧|三阶魔方|二阶魔方)?(?:减少|降低|改善|提高|加快)?(?:十字(?:规划|到第一组F2L的衔接)?|F2L(?:找块|观察|预判|衔接)?|[OP]LL(?:识别|判断)?|[左右]手指法|换手|单手(?:转动|速拧)?|停顿|控制转速|转速|盲拧(?:记忆)?|[二三四五]阶(?:观察|起手|预判|复原)|复盘|手指协调|慢拧|连贯性|棱块配对)$/i;
export function singleDrill(question:string){
  if(question.length>140)return;
  const text=question.normalize('NFKC').replace(/\s/g,'');
  if(!/(?:一句话|一句说清)/.test(text))return;
  const m=/^(?:(?:我|本人)?(?:最近|目前|现在)?(?:在练习?|想练习?|想改善|最?想提升|需要加强|希望提高|想加强|想提高|想减少|想学|想改进|练习)?)?([^,。?!]{2,24}),?(?:(?:我|我每天|每天|课后|一天|今天)?(?:只有|能抽出|可用|有|能练|可以练|最多|空出)?(\d{1,3})分钟,?)?(.{4,64})[。!?]?$/.exec(text);
  if(!m||!topics.test(m[1])||m[2]&&Number(m[2])<1)return;
  const tail=m[3];
  if(!/(?:练|训练|动作)/.test(tail)||!/^(?:请|怎么|如何|怎样|一个|一条|练习|动作|直接|建议|给|出|个|具体|能|可|以|只|用|要|帮|我|吗|的|练法|练|训练|立即|照做|限|一句话|回答|说明|说清楚|[?。,!])+$/.test(tail))return;
  return {skill:m[1],exercise:practiceExercise(m[1]),constraints:practiceConstraints(m[1]),availableMinutes:m[2]?Number(m[2]):undefined};
}

// Pair a reproducible starting state with an observable measurement.
// A fixed move sequence is meaningful only for the same scramble.
function practiceExercise(topic:string){
  if(/盲拧记忆/.test(topic))return {
    action:'打乱魔方后按自己的编码顺序记住棱块，再闭眼复述并录音',
    check:'睁眼对照原局面逐项核对，记录漏记、错记和顺序错误的个数'
  };
  if(/转速/.test(topic))return {
    action:'从复原状态按同一条打乱重新打乱，跟着固定节拍慢拧复原，每拍转一步',
    check:'每把只记录抢拍或漏拍的次数，比较前后两组相同把数的平均失拍次数'
  };
  if(/三阶起手/.test(topic))return {
    action:'每次重新打乱三阶，观察四条十字棱并规划好再闭眼执行十字',
    check:'睁眼核对底色和四个侧面中心是否对齐，记录一次成功的比例'
  };
  if(/停顿|连贯性/.test(topic))return {
    action:'用同一条打乱慢拧复原，完成当前一组时提前观察下一组',
    check:'逐把记录找块时的停顿次数，比较等量两组的每把平均停顿次数'
  };
  if(/手指协调/.test(topic))return {
    action:'固定魔方下两层，右手食指和中指依次拨动顶层各四分之一圈',
    check:'每组检查两次拨动后顶层是否恰好转过半圈且下两层保持不动'
  };
}

type Drill=NonNullable<ReturnType<typeof singleDrill>>;
function requiredHand(skill:string){
  return skill.match(/左手|右手|单手/)?.[0];
}
export function drillFallback({exercise,availableMinutes,skill}:Drill){
  const hand=requiredHand(skill);
  if(hand){
    const allowance=availableMinutes?'在'+availableMinutes+'分钟内，':'';
    const action=hand==='单手'?'只用一只手握住魔方并用同一只手拨动顶层':'用'+hand+'食指拨动顶层';
    return allowance+action+'，每次转四分之一圈再反向拨回，检查魔方是否回到原位且没有带动其他层。';
  }
  if(!exercise)return;
  const allowance=availableMinutes?'在'+availableMinutes+'分钟内，':'';
  return allowance+exercise.action+'，'+exercise.check+'。';
}

// A leading total is an upper bound on the following allocations. Do
// not add it to those allocations again or ignore an overlong first block.
function exceedsTime(text:string,minutes:number){
  const total=/^(?:每天|今天|课后|建议|本次)?(?:在|用|最多用|共用|限时|总共用|共)?(?:这)?(\d+(?:\.\d+)?)\s*分钟(?:内|以内|为上限|[^。；，,]{0,24}[：:])/.exec(text);
  if(total&&Number(total[1])>minutes)return true;
  const parts=total?text.slice(text.indexOf('分钟')+2):text;
  return [...parts.matchAll(/(\d+(?:\.\d+)?)\s*分钟/g)].reduce((s,m)=>s+Number(m[1]),0)>minutes;
}

function practiceConstraints(topic:string){
  if(/盲拧记忆/.test(topic))return '用编码复述和原局面的逐项比对核实记忆准确性，记录遗漏或错序，不能由转动速度或停顿推断记忆效果。';
  if(/PLL/i.test(topic))return '必须说明只用已完成前两层和顶面定向的 PLL 训练局面，观察侧面贴纸判断排列。';
  if(/OLL/i.test(topic))return '必须说明使用前两层已完成的 OLL 训练局面，结合顶面和侧面顶色判断朝向。';
  if(/F2L/i.test(topic))return '从十字已完成或即将完成的局面开始，保持视野，定位同组的角块和棱块。';
  if(/十字/.test(topic))return '先确认底色与侧面中心配色，再规划四条棱块，步数因局面而异。';
  if(/换手/.test(topic))return '先挑选熟悉且可以不换手完成的一段，固定握法，比较多余换手次数。';
  if(/协调|指法|单手/.test(topic))return '选能实际执行的单层拨动，手指轮流发力，不同时转动相交的层。复原状态只能作为起点或拨回后的检查点。分组短练，避免长时间持续训练。';
  if(/二阶/.test(topic))return '先练观察和规划第一面，不要求整颗盲拧。';
  return '在魔方复原过程中做针对性练习，给出一个可观察的改进标准。';
}

export function drillAnswer(raw:string,minutes?:number,skill?:string){
  const value=raw.trim();
  if(value.length<10||value.length>200||/[<>{}\[\]\n]|https?:|[。?!？！].+|演讲|演奏|朗读|弹琴|口语|说话/.test(value))return;
  if(minutes&&exceedsTime(value,minutes))return;
  if(skill&&/盲拧记忆/.test(skill)&&(!/打乱/.test(value)||!/核对|对照|比对/.test(value)||
      !/错|漏|准确|正确/.test(value)||/停顿|转速|转动速度/.test(value)))return;
  if(skill&&/转速/.test(skill)&&(!/节拍|每拍|一拍/.test(value)||!/打乱/.test(value)||
      !/失拍|漏拍|抢拍|错拍|脱拍/.test(value)||!/次数/.test(value)||
      /倒序|抄写|摆成|最长停顿|刻意停|停半秒|次数.{0,8}时长|时间.{0,6}次数/.test(value)))return;
  const hand=skill&&requiredHand(skill);
  if((hand||skill&&/手指协调/.test(skill))&&
    /(?:保持|维持)(?:整[个颗])?(?:魔方)?(?:始终|一直)?(?:为|在|处于)?(?:已|完全)?(?:复原|还原)(?:状态|不变)/.test(value))return;
  if(hand==='单手'&&(!/单手|同一只手|只用一只手|一手握/.test(value)||/双手|两只手/.test(value)))return;
  if((hand==='左手'||hand==='右手')&&!value.includes(hand))return;
  if(skill&&/三阶起手/.test(skill)&&(!/打乱/.test(value)||!/十字/.test(value)||
      /只剩|十字已|十字完成的局面|同一套起手|固定.{0,6}动作/.test(value)))return;
  if(skill&&/手指协调/.test(skill)&&(!/指/.test(value)||!/顶层|上层|拨动魔方/.test(value)))return;
  if(skill&&/停顿|连贯性/.test(skill)&&(!/魔方|复原|还原|慢拧|找块|F2L/i.test(value)||
      /停顿总数|总次数.{0,8}第一次|读出|朗诵|说完/.test(value)))return;
  if(skill&&/PLL|OLL/i.test(skill)&&/随机打乱|打乱后/.test(value)&&
      !/前两层|前二层|完成.{0,8}顶面|只剩|到[OP]LL|[OP]LL(?:训练|专项)?(?:局面|状态|案例|打乱)/i.test(value))return;
  if(skill&&/F2L/i.test(skill)&&/遮住顶层|挡住顶层/.test(value))return;
  return value;
}

export const drillGuide='你是速拧教练。直接用一句简洁的中文给出一种魔方专项练习，写清具体动作与自检信号。时间是可用上限，不用排满或拆成时间段。有 exercise 时沿用其动作、起始局面与检查标准，比较停顿用同等样本的平均值。遵守 constraints 里的局面前提，告诉用户如何准备起始局面。只谈用户指定的目标，区分减少某个动作和练熟该动作，避免反向建议。停顿指复原中的停顿，复盘指回看还原过程。勿列点、勿引用来源或编造用户数据。只输出这句话。';
