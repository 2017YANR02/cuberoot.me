// Resolve references against the user's edits, not whatever happened to be
// rendered in the last answer. Never carry state across a new standalone task.
const newSubject=/^(?:新(?:问题|任务|话题)|换个(?:问题|话题)|重新开始|先不谈|另(?:一个问题|外问)|new (?:topic|question))/i;
const writing=/公告|通知|通告|简报|交接|消息|说明|招领|提醒|转达|转述|译成|翻成|简讯|导语|摘要|标语|文案|夸|肯定|表扬|鼓励|改写|转述|翻译/;
const inference=/能否|能拿|能说|能证明|据此|也就是说|说明了|能断定|可以推断|就能|是否|代表|意味着|对吗|成立吗|吗[？?]?$/;
const follow=/^(?:还|那|继续|再|只|仅|如果|假如|仍|这|算上|假设改|将其|把它|不用|请改|换成|切回|若|上|按|改|撤|回到)|原文|同样|原先|上文|沿用|照旧|不变|此前|前面|刚才|改为|改成|上一|其他不|不动|呢[？?]?$/;
// Only a presentation directive with no new subject can be carried
// through successive edits. A short question can still introduce a fact.
export function presentationEdit(request:string){
  const q=request.trim().normalize('NFKC')
    .replace(/(?:最后|刚刚|前面|上面)(?:的)?这?一?(?:问|题|个问题)/g,'上面的')
    .replace(/(?:,|。)?(?:别|不要|无需)重复(?:之前|前面|上次)(?:的)?(?:现象|内容|解释|问题|答案)[。!]?$/,'');
  if(!q || q.length>96 || /[“「"`]/.test(q))return false;
  // Restyling may constrain the number of examples without changing the example.
  const rest=q.replace(/(?:最后|刚才|上次)(?:这|那)?一?(?:点|项|条|句|个结论|个变化)(?=[。!?]?$)/,'')
    .replace(/(?:最后|刚才|最近|上次|上面)(?:一轮|一条|一句)?的?(?:结论|原因|变化|意思|例子|理由|答复|答案)/g,'')
    .replace(/(?:别|不要|不用)(?:说|讲|用)(?:术语|专业名词)/g,'')
    .replace(/浅显|只用|仅用/g,'')
    .replace(/^(?:把|将)?(?:上(?:一)?个|刚才的|前面的|上次的)(?:回答|答案|解释|例子|回复)/,'')
    .replace(/,?(?:仍然|仍|还是|依然)(?:只说|只写|只保留|只给)一(?:种|个|项)[。!]?$/,'')
    .replace(/请|帮我|麻烦|可以|能否|能不能|给我|把它|把这段|刚才的|上面的|上一条|上次的|再|只需|只要|仅|就|还是|换成|改成|改用|换个|换种|用|按|成|写成|让|给|向|对|适合|小朋友|小孩|孩子|小学生|初学者|外行|新手|听得懂的|听得懂|能听懂的?|能懂的?|通俗|口语化?|简单|简短|精简|简洁|简明|直白|易懂|精炼|一点|一些|点儿?|更|些|短|一句话|两句话|一句|一段话|一行|中英文|中文|英文|英语|汉语|分点|列表|表格|说法|版本|语言|语气|方式|表达|的话|话|来|得|为|概括|解释|重述|重写|改写|复述|重讲|说明|说|讲|写|翻译|一遍|一下|好吗|吧|吗|呢|[\s,。!?]/g,'');
  return !rest && /一句|一行|话|小朋友|孩子|小孩|学生|外行|初学者|新手|通俗|口语|简单|简短|精简|简洁|简明|直白|易懂|精炼|短|中英文|中文|英文|英语|汉语|分点|列表|表格|说法|重述|复述|改写|概括/.test(q);
}
export function standalone(q:string){
  if(newSubject.test(q.trim()))return true;
  if(presentationEdit(q))return false;
  if(/^(?:请)?(?:把|将)?\d+(?:\.\d+)?(?:换|改|替换|修正|更正)(?:成|为|到)\d/.test(q))return false;
  if(/^(?:将|把|用)?\d+(?:\.\d+)?(?:代替|替换掉?|替掉|取代|换掉)\d/.test(q))return false;
  if(follow.test(q) || /最初|原先|原有|原来|此前|前者|后者|当前|上一|刚才|这两|那两/.test(q))return false;
  return /^(?:请|帮我|请帮我|麻烦)?(?:给.{0,10}写|写一|翻译[“「"]|用.{0,10}解释|为什么|请问为什么|解释一下)/.test(q) ||
    (/^\D{0,16}\d/.test(q) && (q.match(/\d+(?:[.：:]\d+)?/g)?.length??0)>=2 &&
     /多少|几点|多长|相差|谁多|求|计算/.test(q) && !/增加|减少|更正|替换|修正|分别改|改到|再加|又|另外|此时|现在|其中|再进|再出|再买|多了|少了/.test(q));
}

export function materialTurn(source:string,q:string){
  return writing.test(source) && !standalone(q) &&
    /定稿|最终版|成稿|最新版|最终稿|由.{1,12}(?:负责|发放|提供|准备|代为)|译|改|调整|换|其余|确定|订正|纠正|更正|订为|修正|其[它他]|照旧|压缩|压成|保留|重写|一句|双语|英文|英语|中文|别提|去掉|删掉|仍然|提醒|据此|前面|上次|刚才|最新|改回|还原/.test(q);
}

type SpeechAct='praise'|'remind'|'describe'|'plan'|'report';
// An activity in a duration ledger can also be the name of a document.
// Only an explicit delivery verb may switch a calculation into rewriting.
export function measuredActivity(text:string){
  if(/^(?:若|要是|假如|假设|如果|改成)?交接(?:时间|用时|耗时)?(?:缩半|减半|加倍|缩短|延长|仍按|改为|改成|另算|耗时|用时)/.test(text) && !/写|文案|公告|通知|消息|草稿|报告/.test(text))return true;
  return /\d+(?:\.\d+)?\s*(?:秒|分[钟鐘]|小时|天|毫秒)/.test(text) &&
    /合计|一共|总共|总(?:时间|时长|用时|耗时)|多久|多长时间|多少秒|相差/.test(text) &&
    !/写|文章|说明|公告|简报|原文|翻译|转述|通知|文案|提醒|整理|报告|措辞|转达|交接单|发给/.test(text);
}

export function writingState(requests:string[]){
  if(measuredActivity(requests[0]??''))return;
  const root=requests[0];
  if(!writing.test(root) && !/告示|启事|值班表/.test(root))return;
  let act:SpeechAct='report',language:'en'|'zh'|undefined;
  let self=false,removeName=false;
  for(const q of requests){
    if(/给自己|自我|我自己|提醒自己/.test(q))self=true;
    if(/给他|给她|给对方|给同学/.test(q))self=false;
    if(/鼓励|一句.{0,25}(?:肯定|夸|赞扬|称赞)|(?<!能|可|以|敢|法|定|有|不)肯定.{0,8}(话|一句|他|她|自己)|表扬|夸(?:他|她|对方|同学)?一句|夸奖|只夸/.test(q.replace(/(?:别|不要|无需)(?:再)?(?:夸奖|表扬|鼓励)/g,'')))act='praise';
    // Encouraging a future action is a directive, not praise for an
    // observed act. Preserve its object without inventing past success.
    if(/鼓励(?:大家|对方|他|她|自己|学员|学生)?(?:先|再|去|尝试|试着|主动|多|继续|每天)/.test(q) && !/夸|表扬|做得/.test(q))act='remind';
    const edit=q.replace(/(?:最新|上(?:一|回)?|这|刚才的)(?:一?[句条版张])?(?:的)?(?:提醒|表扬|鼓励|计划)(?=语?译|翻译|翻成|改|写成)/g,'原稿');
    if(/提醒|叮嘱|提示语|简短提示|门口的提示|告示|标语/.test(edit) && !/(?:不要|无需|取消|不再).{0,4}提醒/.test(edit))act='remind';
    if(/过去时|昨天我|我昨天|昨天.{0,5}做过|改成陈述|改为陈述|描述.{0,8}事实|客观记录|只陈述/.test(q))act='describe';
    if(/(?:改成|改为|写成|换成|变成|说成|换成我|我准备).{0,18}计划|未来计划|将来时|(?:改成|换成|变成|写成).{0,6}我(?:们)?(?:下次|以后|将来|明天|明早|今晚|下周)?(?:会|要|将|打算|准备|计划)/.test(q))act='plan';
    if(/不提人名|去掉人名|别写名字|匿名|不要名字/.test(q))removeName=true;
    if(/带上名字|加回人名/.test(q))removeName=false;
    const lang=q.replace(/不要?(?:用|附|写|保留)|别(?:附|写|用)/g,'不要')
      .replace(/(?:不要|不带|无需|去掉)(?:中[文语]|英[文语])/g,'');
    if(/中英|双语/.test(lang))language=undefined;
    else if(/英语|英文|译英/.test(lang))language='en';
    else if(/中文|汉语|译中|回译/.test(lang))language='zh';
  }
  const current=requests.at(-1)!;
  const transform=/译成|翻成|翻译|帮我写|改成|改为|润色/.test(current);
  // Timing belongs to the action. A change of audience, tense or
  // language does not remove it. Let the writer handle compound edits.
  let timing:string|undefined;
  for(const q of requests){
    if(/删|省略|去掉|不(?:再)?(?:写|提|保留)|别提|不用写/.test(q) && /时候|时间|时机|之前|之后|前|后/.test(q)){
      timing=undefined;
      continue;
    }
    const anchors=q.match(/(?:提交|发送|出发|上课|开会|比赛|训练|上场|交卷|离开|下班|放学|复盘)之?[前后]/g);
    if(anchors)timing=anchors.length===1?anchors[0]:undefined;
  }
  return {act,self,removeName,language,...(timing && act!=='report'?{timing}:{}),question:!transform && inference.test(current)};
}

// An explicit number substitution binds to a source token. Do not cascade
// through unrelated equal numbers, date components or an ambiguous field.
export function reviseQuantities(source:string,changes:string[]){
  const number=/\d+(?:\.\d+)?/g;
  const fields=[...source.matchAll(number)].map(m=>({at:m.index!,original:m[0],value:m[0]}));
  for(const change of changes){
    const edits=[...change.matchAll(/(\d+(?:\.\d+)?)\s*(?:更正|纠正|修改|替换|改|换|调整)(?:为|成|至|到)\s*(\d+(?:\.\d+)?)/g)];
    const updates=new Map<number,string>();
    // Bind a named quantity before considering an implicit replacement.
    // Changing a value must not rename its field or alter equal neighbours.
    const named=/^(?:请|再|仅|只|把|将){0,3}([一-龥]{2,8}?)(?:更正|修正|修改|改|调整)(?:为|成|至|到)\s*(\d+(?:\.\d+)?)(人|个|位|件|份|名|本|张|元|台|页)?(?=[，,。！!]|$)/.exec(change);
    if(named){
      const hits=fields.filter(f=>source.slice(0,f.at).replace(/[为是：:\s]+$/,'').endsWith(named[1]) &&
        (!named[3] || source.slice(f.at+f.original.length).trimStart().startsWith(named[3])));
      if(hits.length===1)updates.set(hits[0].at,named[2]);
    }
    for(const [,from,to] of edits){
      const hits=fields.filter(f=>f.value===from);
      if(hits.length===1)updates.set(hits[0].at,to);
    }
    if(fields.length===1 && !edits.length && change.match(number)?.length===1){
      const implicit=/^(?:请)?(?:数字|数值|数量|人数|份数|数据)?(?:修正|更正|改|调整|订正)(?:为|成|至)(\d+(?:\.\d+)?)/.exec(change);
      if(implicit)updates.set(fields[0].at,implicit[1]);
    }
    for(const field of fields)field.value=updates.get(field.at)??field.value;
  }
  let text=source;
  for(const f of fields.slice().reverse())text=text.slice(0,f.at)+f.value+text.slice(f.at+f.original.length);
  return text;
}

export function writingGuide(state:ReturnType<typeof writingState>){
  if(!state)return '';
  if(state.question)return '本轮问能否推断，只判断并解释缺失条件。';
  const purpose={
    praise:'只肯定原文动作，直接沿用原文动词和对象，不能升级频率、推测品质、添加道具或效果。',
    remind:'若用户指定第一人称须显式使用我或 I，否则使用祈使句直接写动作，英文用动词原形开头而非 Remind myself，不要出现提醒自己这个动作，只写明确要求的动作，不加任何额外步骤。',
    describe:'第一人称陈述使用完整主谓结构，保留 I 或 We。陈述已发生的动作，注意时态，不再提醒或鼓励。',
    plan:'用第一人称表达将来的打算，不用祈使句。保留指定时间，不猜测效果。'+(state.language==='en'?'主语用 I 或 We。':'没有翻译要求时沿用原文语言。'),
    report:'只转述材料，不能擅加本学期、本月、今天等时间范围，无需标题、问候、后续安排或行动建议。'
  };
  return purpose[state.act]+(state.timing?'必须保留动作时机「'+state.timing+'」，英文也要包含对应的时间关系。':'')+'分清行为和写作指令，不能把鼓励、提醒、评价、翻译等指令当成要描述的动作。不要编造表现、心理或成效。'+(state.self?'对自己说。':'')+(state.removeName?'不写人名。':'')+
    (state.language==='en'?'只用英语。':state.language==='zh'?'只用中文。':'');
}

// A closed part/whole statement can be expressed as a percentage.
// Only derive an exact percentage from a single explicit pair of counts.
export function countFraction(source:string){
  if(!/百分比|百分数|百分率|百分之几|%/.test(source) ||
     /不要|不带|不用|比例尺|倍数|增加|比原来|至少|不到|大约|超过|少于|改成\d/.test(source))return;
  const rows=[...source.matchAll(/(\d{1,6}|[一二两三四五六七八九十]{1,3})(位|名|个|人|份|张|本|次|件|道|只|台|组)/g)];
  if(rows.length!==2 || rows[0][2]!==rows[1][2] ||
     !/^[一-龥]{0,8}(?:之中|当中|里|中)(?:共有|有|占了?|共)?$/.test(source.slice(rows[0].index!+rows[0][0].length,rows[1].index)))return;
  const parse=(s:string)=>{
    if(/^\d+$/.test(s))return Number(s);
    const digit=(x:string)=>'零一二三四五六七八九'.indexOf(x.replace('两','二'));
    const tens=/^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(s);
    return tens?(tens[1]?digit(tens[1]):1)*10+(tens[2]?digit(tens[2]):0):s.length===1?digit(s):NaN;
  };
  const [total,count]=rows.map(r=>parse(r[1]));
  if(!(total>0 && count>=0 && count<=total) || count*10000%total)return;
  return {total,count,percent:count*100/total};
}

export function checkMaterial(requests:string[],material:string,answer:string){
  const state=writingState(requests);
  if(!state || state.question)return [];
  const issues:string[]=[];
  if(state.act==='plan' && state.language==='en' && /我们/.test(requests.at(-1)!) && !/\bwe\b/i.test(answer))
    issues.push('计划中明确写出第一人称复数 We。');
  if(state.act==='describe' && state.language==='en' && /我昨天|昨天我/.test(requests.at(-1)!) &&
     !/\bI\b/i.test(answer) && !/省略|不用|不出现/.test(requests.at(-1)!))
    issues.push('保留第一人称主语，使用完整的过去时句子。');
  if(state.act==='plan'){
    if(requests.some(q=>/第一人称|我(?:们)?(?:准备|计划|打算)/.test(q)) &&
       !/省略|不写主语|不用第一人称|不要第一人称/.test(requests.at(-1)!) &&
       (!/我|\b(?:I|We)\b/i.test(answer) || /\bshould\b/i.test(answer)))
      issues.push('以第一人称表达打算做的事，不要改成义务或指令。');
    // In a replacement the old value identifies the slot, not a second
    // obligation. A pair of dates without an edit can denote a range.
    const turn=requests.at(-1)!;
    const times=turn.match(/明天|今晚|明早|后天|下周/g)??[];
    const due=times.length===1 || /(?:改|换|调整|推迟|提前)(?:成|为|到|至)/.test(turn)?times.at(-1):undefined;
    const translations:Record<string,RegExp>={明天:/明天|tomorrow/i,今晚:/今晚|tonight|this evening/i,
      明早:/明早|明天早上|tomorrow morning/i,后天:/后天|day after tomorrow/i,下周:/下周|next week/i};
    if(due && !/删除|不要|去掉|取消|不用|不写|删掉/.test(turn) && !translations[due].test(answer))
      issues.push('保留本轮指定的未来时间。');
  }
  if(state.act==='plan' && /下次|下一次/.test(requests.at(-1)!) && !/下次|下一次|next time|next occasion/i.test(answer))
    issues.push('明确写出下次这个时间条件，英文用 next time。');
  if(state.timing){
    const before=state.timing.endsWith('前');
    const expressed=before?/(?:之前|以前|事先|提前|先.{1,24}再|前|\bbefore\b|prior to|ahead of)/i:/(?:之后|以后|后|完再|\bafter(?:wards)?\b|\bonce\b|following)/i;
    if(!expressed.test(answer))issues.push('补回动作时机「'+state.timing+'」，保持先后顺序。');
  }
  if(state.act==='praise' && !/很棒|做得|真好|不错|可贵|值得|很好|点赞|很赞|好习惯|认真|细心|用心|踏实|很稳|靠谱|好样|欣赏|很到位|好做法|真赞|很有条理|真细致|真用心|坚持得|真认真|真棒|真是|很细|well done|great|nice|good|commendable|excellent|admire|love/i.test(answer))
    issues.push('明确肯定题中行为，不能仅作客观叙述。');
  if(state.act!=='report' && /夸|表扬|赞扬/.test(requests[0]) &&
      !/目的|为了|作用|效果|好处|所以|以免|避免|因为|这样|帮助|能够|从而/.test(requests.join(' ')) &&
      /(?:这样|从而|不仅|既.{1,20}也|避免了|有助于|让大家|so that |in order to |to prevent |to ensure )/i.test(answer))
    issues.push('原材料中没有交代行动目的或效果，不从先前回复引入这些事实。');
  const observed=/只(?:夸|说|写|评价|表扬)|不猜|别猜|别揣测|亲眼|看见|看到|具体行为/.test(requests[0]);
  if(state.act==='praise' && observed && /性格|品质|靠谱|是个|很有天赋|天生|真是个|很自律|的态度|态度很/.test(
     answer.replace(/(?:做法|习惯|方式|方法|步骤)(?:很|真|特别|十分|非常)?靠谱/g,'')) &&
     !/性格|品质|靠谱|天赋|自律/.test(material))issues.push('肯定行为本身，不评价人的品质或态度。');
  if(state.act!=='report' && /鼓励|表扬|夸/.test(requests[0]) &&
     /从头到尾|丝毫没有|没有跳过|没有漏|没漏|没有赶|without skipping|didn.t skip|from start to finish/i.test(answer) &&
     !/从头到尾|没有跳过|没漏|全程|不漏|不跳/.test(requests.join(' ')))issues.push('不要补写未经观察的行为、过程或完成质量。');
  if(state.act==='praise' && /每次(?:都)?|总是|一直都|always|every time/i.test(answer) &&
     !/每次|总是|一直|每回|每天|始终|从不|always|every time/i.test(material))issues.push('沿用原文的行为频率，不能推定每次都做。');
  if(state.act==='praise' && /每个.{0,8}都|从来没|总能|总是能|一次也没有/.test(answer) && !/每个|从来|总能|一次也没有/.test(material))
    issues.push('夸奖已给出的动作本身，不补充动作的质量或推测结果。');
  if((state.act==='remind'||state.act==='praise') && /归位|放回|放好|put (?:them |it )?back|return .* to /i.test(answer) &&
      !/归位|放回|放好|归还|还给|还回|return|put .*back/i.test(requests.join(' ')))issues.push('删掉未要求的后续动作。');
  if(state.act==='remind' && /^(?:我(?:刚|昨天|已经|方才|每天|每次|总是|会|在)|I (?:just|already|always|usually|will|have|am|do|[a-z]+ before))/i.test(answer))
    issues.push('直接提醒去做，用祈使句。');
  if(state.act!=='praise' && /鼓励|表扬|夸|肯定/.test(requests[0]) &&
     /做得好|做得很|你真|真棒|值得表扬|你很棒|做法很好|很不错|很赞|好习惯|well done|great job|nice work/i.test(answer))
    issues.push('目前不再表扬，删除所有评价，只写要求的提醒或事实。');
  if(state.act!=='report' && /鼓励自己一句|只说亲眼|夸奖自己|give yourself .{0,12}encouragement|most (?:errors|mistakes)|大多数错误/i.test(answer) &&
     !/鼓励自己|夸奖自己|多数错误|most (?:errors|mistakes)/i.test(material))issues.push('只保留原本动作，删除额外效果或写作要求。');
  if(state.act!=='report' && /不能保证|不要保证|不做保证/.test(requests.slice(1).join(' ')) &&
     !/写明|要提|保留.*保证|原样|逐字/.test(requests.join(' ')) && /不能保证|不保证|无法保证|guarantee/i.test(answer))
    issues.push('不保证效果是写作限制。只保留行为，不在成品中写保证或免责声明。');
  if(state.act==='praise' && /贴标签|不评|只夸|只说做法/.test(requests.join(' ')) &&
      /守信|负责任的|细心的|好孩子|你真是|你是个|trustworthy|reliable person/i.test(answer))
    issues.push('只肯定观察到的动作，不评价个人品质。');
  if(state.act==='remind' && state.language==='en' && /直接|祈使/.test(requests.at(-1)!) && !/记得|remember/i.test(requests.at(-1)!))
    if(/^(?:please )?remember to /i.test(answer))issues.push('用动作动词开头，不用 Remember to。');
  if(state.act==='remind' && /^remind myself\b/i.test(answer.trim()))issues.push('直接用英文祈使句表达要做的事。');
  if(state.act==='report' && !/示例|建议|想象|虚构|创作/.test(material) &&
     /转达|交接|公告|通告|简报|导语|通知|进展/.test(requests[0])){
    if(!/原因|因为|由于|天气|故障|冲突/.test(material.replace(/不添原因|不写原因|未说明原因/g,'')) &&
       /由于|因为|因故|因.{0,12}(?:调整|天气|安排|故障|冲突|原因)|due to|because of/i.test(answer))issues.push('未提供原因，不要补写。');
    // A salutation changes tone, not the obligations. Keep checking
    // instructions that add a new action or deadline.
    const directive=answer.replace(/请(?:大家|各位(?:同学|老师|同事|志愿者|成员|选手)?)(?=于|在|周|星期|明天|今天|下周|本周)/g,'');
    if(!/请|务必|注意|安排/.test(material) && /请(?:大家|各|相关|尽快|提前|及时|做好|务必)|务必做好|please (?:arrange|be sure|prepare)/i.test(directive))
      issues.push('删除自行添加的安排与要求。');
    if(!/其[他余它].{0,4}不变|转告|转发/.test(material) &&
       /其[他余它].{0,5}(?:不变|照旧)|转告|转发|other arrangements|spread the word/i.test(answer))issues.push('删除未经确认的安排和转告要求。');
    if(!/学期|学年|周|星期|今年|今天|本月|本季度|semester|this (?:term|year|week|month)/i.test(material) &&
      /本学期|本学年|本周|本月|本季度|今年|今天|this (?:semester|term|year|month|week)/i.test(answer))
      issues.push('删除未经材料支持的时间范围。');
    const last=requests.at(-1)!;
    if(!/还差|仍差|仍有|还需|剩余|缺口|待补|相当于|对应/.test(material) &&
       /还差|仍差|还需|剩余|缺口|待补|相当于|对应约|remaining|shortfall|still need/i.test(answer))
      issues.push('不跨单位推导未提供的剩余量。');
    if(!/删|省略|不提|不写|别写|只(?:给|写|要|提|保留).{0,8}(?:数字|时间|名称|地点|标题|日期|状态|原因)|大写|汉字|拼写|文字表示|不带数字/.test(requests.join(' '))){
      // Compare complete clock tokens, not the digits of hours and minutes
      // separately. Preserve all unrelated numeric constraints.
      const numbers=(s:string)=>s.replace(/(^|[^\d:])(0\d)(?=[:：][0-5]\d(?!\d)|点)/g,(_,before,h)=>before+Number(h))
        .match(/\d+(?:\.\d+)?/g)??[];
      const values=numbers(material);
      const output:string[]=numbers(answer);
      const ratio=countFraction(requests.join(' '));
      if(ratio && [...answer.normalize('NFKC').matchAll(/(-?\d+(?:\.\d+)?)\s*%/g)].some(m=>Number(m[1])===ratio.percent) && output.includes(String(ratio.total)))
        output.push(String(ratio.count));
      if(values.length && values.length<=6 && !/字数|[一二三\d]+[字句行段条]|[:：]\d|月|日|星期/.test(material) &&
         !/时间|推算|计算|换算|加上|去掉|另外|增加|删|差|总计/.test(last) &&
         values.some(v=>!output.includes(v)))issues.push('保留修订后材料的数字和对应单位，不得退回旧值。');
    }
  }
  return issues;
}

// Scope the evidence to the question being answered. The experimental
// design and the conclusion drawn from it have different proof obligations.
export function evidenceGuides(turns:string[]){
  return evidenceObligations(turns).map(rule=>rule.guide);
}

// A sample of measurements does not imply a recruitment channel.
export function concernsSamplingFrame(source:string){
  return /征集|抽样|受访|问卷|调查|全校|只问|民调|投票/.test(source) ||
    /样本/.test(source) && /抽取|选取|覆盖|入选|入样|受试|参加者|报名|人群|人数|选人|居民|学生|会员|志愿|回收|筛选|招募|随机|渠道/.test(source);
}
export function reasoningConstraints(turns:string[]){
  const source=turns.join('\n'),q=turns.at(-1)!;
  const obligations=evidenceGuides(turns);
  if(concernsSamplingFrame(source)){
    obligations.push('不要断言变量高度相关或自愿填答者态度强烈，不能把可能存在的偏差写成实际偏差。保留研究对象的范围和统计单位。指出覆盖不足、自选或重复计数，不从已参加者推断未参加者意见。没有数据不得断言偏差方向，也不能臆测哪个群体的平均值必定更低或更高。');
    if(/方法|办法|抽取|抽样|选人|随机/.test(q))obligations.push('抽样框覆盖全部目标对象，按唯一编号去重后随机抽取，姓名未必唯一。明确抽样框对应哪一群人。固定人数不放回抽样时入样机会相等但并非独立。');
  }
  if(/抽样|投票|调查|只问/.test(source)){
    const population=/(?:代表|推断|反映)((?:全体|全部|所有)[一-龥]{1,10}?)(?:吗|的|[，。？])/.exec(turns[0])?.[1];
    if(population)obligations.push('原定总体为「'+population+'」，未改总体时名单必须对应这一范围，不能换成更大群体。');
  }
  if(/抽样|投票|调查|样本|抽中/.test(source) && /没回|不回复?|不回|未回答|不参与/.test(q))
    obligations.push('若未回应者更支持，统计剩余回答会低估支持度。若他们更反对则高估。未给偏好就不判断方向。');
  if(/视差|栏杆|远山|观察点/.test(source))obligations.push('视差取决于视点的平移。演示时近远两物固定，左右移动头部，不能只转动眼球。');
  if(/凝结|起雾|水雾|水珠|结露/.test(source) && !/蒸发|饱和/.test(q))obligations.push('指出水的来源，水蒸气在较冷表面凝结成小水滴，不说空气本身变成水。表面低于周围空气的露点才容易结露，空气越干露点越低。');
  if(/传热|导热|保温/.test(source))obligations.push('水量不同时热容量不同，散失相同热量后水量多的温降更小。静止空气是热的不良导体。');
  if(/试验|实验|对照|公平|变量|比较.{0,16}快慢|验证.{1,32}影响/.test(source)){
    if(/怎么|怎样|如何|比较|判断/.test(q))obligations.push('判断方法必须说明指标增减的意义，保证比较基准一致。完整步骤给出独立样本重复，不能以同一样本重复读数代替。');
    if(/独立|重复测量/.test(q))obligations.push('说明独立实验单位的数量是否改变，不能无条件断言统计效力不变。');
    if(/吸水/.test(source) && /滴|沥/.test(q))obligations.push('取出后滴水是沥水阶段，时间影响残留水量。只改变沥水时长不改变浸泡时长，不能推断原先吸水量不同。');
    if(/时长|秒|分钟/.test(q))obligations.push('区分处理、等待和测量三个阶段，准确引用题中实际改变时长的动作，不能替换成相邻环节。');
    if(thermalDesign(q))obligations.push('必须明确保持各组初温相同，在相同时长后测末温。每组独立重复，比较平均温度变化。');
    if(experimentalPlan(q))obligations.push('写一个简短可操作的方案，不加任何数值示例或最低样本量。不显著或未见差异不足以证明没有效果。');
    else obligations.push('只答本轮判断和关键原因，控制不一致只说明混杂，不能把所有差异归于其中一个因素。无需举新例子或额外解释。');
    obligations.push('只问指标时只给量的定义或公式，不附加步骤；问如何测量才说明测量方法，不擅自指定数值或采样时间。只在设计时写分组和独立重复，实验中只改变自变量，控制起始状态、用量、尺寸、环境和时长，变化量要测前后差；用独立样本重复，定义可比较的指标。同一对象反复读数不增加独立样本量，测试本身可能改变对象。同一件物品换材料重测也不是新的物品样本，控制只能减少干扰。禁止保证所有条件完全一致。不同组使用不同初始材料时说明混杂即可，不臆断差异方向。');
    if(/擦拭|摩擦|橡皮|刷洗/.test(source))obligations.push('处理新样本时起始状态、接触压力、次数与行程相同。');
    if(/粘|黏|胶/.test(source))obligations.push('比较粘附时基材、接触面积、按压力与时长、剥离角度与速度都要相同。重复用新样品。只写独立重复，不杜撰次数和最低数量。力与单位面积的力不同，剥离力用牛顿计量。不要断言相关样本无法做任何统计分析。');
    if(/水分|湿|干燥|含水|吸水/.test(source))obligations.push('区分干重和水量，干燥比较要称重校准相同初始含水量、尺寸和材质；吸水比较要统一沥水方式和时间，称湿重减去干重。重复读数可检查测量稳定性。');
    if(/颜色|深浅/.test(source))obligations.push('比较颜色效果要用相同材质、厚度、面积和初温；比较同一时间段的变化量。');
    if(/初温|温度|起始/.test(q))obligations.push('初始条件不同也可能影响变化率，不能仅比较末值或作差来排除干扰。');
    if(/相同|一样|证明/.test(q))obligations.push('只说在本次条件下观测的平均值相同，不足以证明普遍等效。禁止写显著性结论。');
  }
  if(/蒸发|晾|饱和/.test(source))obligations.push('水原本就由分子组成，蒸发时水分子从液面进入空气；干燥取决于表面温度与空气湿度。同温饱和时蒸发与凝结动态平衡，无净蒸发。不要建议降温来促进晾干。没有阳光仍可能晾干，要求周围空气未饱和。');
  if(/金属|木质|木勺/.test(source))obligations.push('只比较导热快慢及趋势，不知道温度和时长不能断言已经烫手。');
  if(/导热|手温|皮肤温度|(?:碰|摸|触).{0,26}[凉冷热烫]/.test(source))obligations.push('只有在同一室内放置足够久才假设达到热平衡，此时两者温度相同。物体和皮肤的温差变号时热流方向反转，传热快的材料会由感觉更冷变成更热。只描述开始接触时，不能推断长期接触结果。若只问方向，覆盖全部被比较对象，只说从温度较高一方流向较低一方。');
  if(/投影|影子|阴影/.test(source) && /光源|灯/.test(source))obligations.push('点光源近似下沿同一直线，影长与物长之比等于光源到屏幕的距离除以光源到遮挡物的距离；分清光斑与阴影。灯和墙固定时，遮挡物越靠近灯影子越大。光源有面积，遮挡物贴近墙时半影更窄。理想点光源本身没有半影，光源本身的发散角不变，变化的是物体在光源处的张角。');
  if(/融化|熔化|冰块/.test(source) && /实验|试验|比较|测试/.test(source))
    obligations.push('相变时不能以温升衡量熔化质量。没有泄漏或蒸发时总质量守恒，不能靠总重区分冰和水。相同初温、起始冰量、环境和时长下分离称重，剩冰越多说明融化越少。');
  if(/融化|熔化|冰块|升华|结冰|冰箱|零下/.test(source))obligations.push('区分相变与升华。低于熔点通常保持固态，盘面干燥不说明空气湿度。没问升华不提升华。熔化吸热不一定升温，不说分子跑得更快。');
  if(/温差|散热|冷却|凉得/.test(source))obligations.push('区分温度与总热量，降温快不等于总散热多。用单位体积的散热面积解释降温快慢，不把体积当热量。材质不明不假定为金属，不能断言哪个散热途径占主导。同温只能排除净热传导。传导和对流是不同过程。只说明可能机制，不能靠是否加盖确定主因。');
  if(/只要|只有|如果.{1,30}就|前提|逆否/.test(source))obligations.push('明确前件及后件，先检查当前问的是原条件、补充后的条件还是反例。必要与充分的回答需说明谁是谁的条件。');
  if(/最初|原始|第一[句问]|一开始/.test(q))obligations.push('还原第一问原文的条件及方向，不用后来假设、否定形式或逆否命题代替。');
  return obligations;
}

// Check the draft against the user's actual observations before carrying it
// into a translation. A previous answer is never an independent source.
export function currentDraft(turns:string[],previous:string|undefined){
  const prior=turns.slice(0,-1);
  if(!previous || !prior.length)return;
  const purpose=writingState(prior);
  if(!purpose || purpose.act==='report')return previous;
  return checkMaterial(prior,prior.join(' '),previous).length ? undefined : previous;
}

// Use the same minimum controlled conditions in generation and validation.
// These are instructions for a proposed experiment, never assertions that
// the user already controlled the variables.
function experimentalPlan(q:string){
  return /实验|试验|对照|比较.{0,16}快慢|验证.{1,32}影响/.test(q) &&
    /怎样|怎么|如何|设计|方案|给一|安排/.test(q) && !/这样|刚才|上次|有没有问题|是否合理/.test(q);
}

export function thermalDesign(q:string){
  return /实验|试验|比较.{0,16}快慢|验证.{1,32}影响/.test(q) &&
    /怎样|怎么|如何|设计|方案|给一/.test(q) && /保温|温降|升温|降温|吸热/.test(q) &&
    !/初温不同|不同初温|不同.{0,4}起始温度|所需时[长间]|需要多久|加热到|降至|达到.{0,6}温度/.test(q);
}

// Compare the scope of a claim independently from the conclusion. An
// explicit reference to the specified condition can stand for its repetition.
export function fixedCondition(text:string,field:'温度'|'时间'|'湿度'|'气压'){
  const equivalent=new RegExp('(?<!不)(?:同一|相同|同样|一致)的?'+field+'|'+field+'(?:保持)?(?:相同|一致|相等|一样)|(?:该|这个|这一)'+field+'下');
  return equivalent.test(text) || (field==='温度' && /(?<!不)(?:同温|等温)/.test(text));
}
export function unsupportedInference(requests:string[],answer:string){
  const source=requests.join(' '),issues=evidenceObligations(requests).filter(rule=>rule.violated(answer)).map(rule=>rule.guide);
  if(/投票|抽样|样本|调查|问卷/.test(source) && /高估|偏高/.test(answer) && /低估|偏低/.test(answer) &&
    !/若|假如|如果|反之|可能.{0,6}也|也可能|不能确定|无法判断|分别|(?:不能|难以|无法|不能直接)(?:判定|判断|确定|断定|知道).{0,12}(?:高估|低估|偏高|偏低)/.test(answer))
    issues.push('结论与解释的偏差方向相反，核对未回答者的偏好。');
  if(/起雾|凝结|水珠/.test(source) && /热气.{0,20}(?:变成|凝成)/.test(answer) && !/水蒸气|水汽|水分/.test(answer))
    issues.push('具体说明水蒸气先从哪儿来，再在何处凝结。');
  if(/投影|影子|阴影/.test(source) && /点光源.{0,24}半影.{0,8}越小|光线发散角度.{0,5}(?:减小|变大|缩小)/.test(answer))issues.push('区分物体遮挡的角度与灯本身的发散角，半影来自有面积的光源。');
  // Qualify each claim separately: rejecting a quoted assertion is
  // different from making it, and an earlier hedge cannot cover a later claim.
  if(/抽样|调查|问卷|自愿|全校/.test(source) && answer.split(/[。！？；，,;\n]|但是|然而/).some(clause=>
    /高度相关|肯定偏|一定会偏|必然高|^会偏$/.test(clause) &&
    !/可能|未必|不一定|不能(?:据此)?(?:确定|断言|判定|推断|说|认定|推出|证明)|无法(?:判断|断言|认定|确定|证明|推出)|不足以|没有证据|没有依据|无依据|不支持|并非|不代表|不意味着|不等于/.test(clause)))
    issues.push('只表明存在偏差的风险，具体偏差和相关强度未知。');
  if(/反过来|相反|反转/.test(requests.at(-1)!) && /^(?:不会|不反|没有)/.test(answer) &&
     /更冷|更凉/.test(source) && /更烫|更热/.test(answer) && /手温/.test(source))issues.push('前后冷热比较相反，应明确说感觉会反过来。');
  if(/投影|影子|阴影/.test(source) && /点光源.{0,15}平行|靠近光源.{0,15}(?:更清晰|更清楚)/.test(answer) &&
     !/不是平行|并非平行/.test(answer))issues.push('点光源光线发散。缩小光源或让物体贴近屏幕，半影变窄。');
  if(/调查|抽样|问卷|全校|样本/.test(source) && /天然|必然|肯定|一定|明显|系统性拉高|大量缺席|普遍更/.test(answer) &&
    /高于|低于|偏向|拉高|高估|低估|支持率|偏好/.test(answer) && !/未必|不一定|不能断定|可能|无法判断/.test(answer))
    issues.push('无法核实偏差方向，去掉对总体态度的断言。');
  if(/实验|试验|对照|公平|变量|比较.{0,16}快慢|验证.{1,32}影响/.test(source) && /无显著|不显著|没有显著|未.{0,5}显著/.test(answer) && !/检验|显著性|置信/.test(source) &&
      !/不能|不足以|无法/.test(answer.split(/无显著|不显著|没有显著|未.{0,5}显著/)[0].slice(-10)))
    issues.push('没有统计检验，不能声称结果不显著。');
  const current=requests.at(-1)??'';
  const design=experimentalPlan(current);
  if(/调查|抽样|问卷/.test(source) && /(?:会明显|大概率|一定会|必定|必然)(?:偏|高于|低于)|结果依然是有偏/.test(answer)&&!/已知|确实|假设/.test(current) && !/不能|无法|未必|不一定|不可/.test(answer))
    issues.push('区分是否覆盖和偏差方向，不能断言某个人群的均值更高或更低。');
  if(/相关|因果|能证明/.test(source) && /观察期|观察时间|延长|期限/.test(current) &&
     /(?:相关|关联).{0,5}更(?:加)?稳定|样本量.{0,6}(?:更大|增加)|增加了?(?:数据量|样本数)/.test(answer) &&
     !/未必|不一定|可能|不能保证|无法保证/.test(answer))issues.push('增加观察时长本身不保证样本增加或相关更稳定。');
  if(/抽样|问卷|调查|只问/.test(source) && /(?:有问题|有偏差|有风险|有缺陷|有漏洞)吗/.test(current) &&
     /^不能[。，]/.test(answer) && /缺失|不足|风险|无法代表/.test(answer))issues.push('开头应直接说仍有风险，不能与后面的解释相反。');
  if(/晾|蒸发|干燥/.test(source) && /水.{0,6}变成.{0,8}小?分子/.test(answer) && !/并非|不是|不会变成/.test(answer))
    issues.push('水原本由水分子组成，蒸发是水分子从液面进入空气。');
  if(/阴影|影子|投影/.test(source) && /不是.{0,8}(灯|光源|手电筒).{0,8}(距离|远近)|(?:无关|不取决于).{0,5}灯距/.test(answer))
    issues.push('不要排除光源位置的影响，应先写清演示中哪些位置固定。');
  if(/初温|起始温度/.test(source) && /(?:作差|做差|相减).{0,3}消除初温/.test(answer) && !/(?:不能|无法|不足以).{0,6}(?:作差|做差|相减)/.test(answer))
    issues.push('不能把作差说成消除了初温影响。');
  if(/只.{0,6}(?:热量|流向|方向)/.test(current) && /手温|传热|导热/.test(source) &&
     /两(?:个|把|只|者)[^，,。！？]{0,6}都/.test(source) && !/都|两|二者|和|与|、|分别/.test(answer))
    issues.push('热流方向需要同时覆盖两个对象。');
  if(/抽样|问卷|全校|调查/.test(source)){
    if(/姓名去重|按姓名.{0,4}去重/.test(answer) && !/不能|不可|不宜|重名|同名/.test(answer))
      issues.push('使用唯一编号识别人，姓名不一定唯一。');
    if(/自愿|自己来|主动填/.test(source) && /意味着|必定|一定是/.test(answer) &&
        /态度更|更强烈|更关注/.test(answer) && !/可能意味着|并不意味着/.test(answer))
      issues.push('自选只说明参与方式，态度和参与意愿之间的关系只能是假设。');
  }
  if(/相关|因果|共同原因/.test(source) && /混杂因素.{0,26}(?:依然|仍然|仍旧)存在/.test(answer) &&
     !/已知|已确认|存在混杂/.test(source) && !/可能.{0,6}存在/.test(answer))issues.push('只能说未排除混杂，不能断言存在。');
  if(design && /(?:固定|相同|统一).{0,8}次数|次数(?:固定|相同|一致)/.test(answer) &&
     /(?:测量|比较|记录).{0,25}所需(?:的)?(?:摩擦|操作|循环|擦拭)?次数/.test(answer) && !/或者|两种方案|方案二|另一种|也可/.test(answer))
    issues.push('控制量和结果量不能相同。若固定操作次数，就比较操作前后的变化量。');
  if(design && /(?:至少|≥|>=).{0,5}[一二三四五六七八九十0-9]+.{0,4}(?:次|组|样品|样本|轮|块|个|只|份|批|条|件|张|片)/.test(answer) && !/至少|≥|>=|几次|次数|样本量/.test(source))
    issues.push('改用多次独立重复，不给缺乏依据的次数下限。');
  if(/影子|阴影/.test(source) && /一种|一个办法/.test(current) && /点光源|小光源/.test(answer) && /靠近|贴近|贴在/.test(answer))
    issues.push('只写一种操作，不添加第二项方法。');
  if(/粘|黏|胶/.test(source) && /剥离力.{0,8}单位面积/.test(answer))
    issues.push('剥离力是力，不是单位面积的力。');
  if(design && /同一只杯|同一只保温杯|倒掉后重新|同一个杯子/.test(answer) && /独立/.test(answer) && !/不算|不是|不能|不等于/.test(answer))
    issues.push('独立样本要用不同杯子，重新装水不增加独立杯子数。');
  if(thermalDesign(current)){
    if(!/初温|初始温度|起始温度|起点温度|开始温度|起始水温|初始水温/.test(answer) ||
       !/(?:相同|一致|同一|等长|一样|固定|统一|同样|等).{0,6}(?:时间|时长|分钟)|(?:时间|时长).{0,5}(?:相同|一样|等长|一致|固定|统一)/.test(answer))
      issues.push('明确两组初温相同，经过相同时长测量。');
    if(/测.{0,6}(?:初始温度|初温)/.test(answer) &&
       !/(?:相同|一样|同|一致|等)[^。，,！？]{0,8}(?:初温|初始温度)|(?:初温|初始温度)[^。，,！？]{0,8}(?:相同|一样|一致)/.test(answer))
      issues.push('测初温之外，还应明确保持相同初温。');
  }
  if(design && /粘|黏|胶/.test(current) && (!/面积|宽度|尺寸|同样大|等大/.test(answer)||!/压|施力/.test(answer)))
    issues.push('控制接触面积和按压力，并在相同基材上用新样本独立重复。');
  if(design && /颜色|深浅/.test(current) && /温度|升温|吸热|降温/.test(current) &&
      (!/材质|材料|同种|同款|纸质|质地/.test(answer)||!/厚/.test(answer)))
    issues.push('只改变颜色。控制样本材质和厚度。');
  if(/试验|实验|重复|样本/.test(source) && /(?:不能|无法|不可).{0,6}(?:统计分析|统计检验)/.test(answer) &&
    !/独立样本检验|当作独立|作为独立/.test(answer))issues.push('重复测量不能当成独立样本，但可以分析相关数据。');
  if(/蒸发|晾|干燥/.test(source) && /降低温度|得降温|tiny tiny/.test(answer) && !/不能|不建议/.test(answer))
    issues.push('请用自然中文，未饱和空气有利于晾干，不建议降温。');
  if(/调查|全校|抽样|问卷/.test(source) && /^(?:仍会|仍然会|会|一定会)(?:有)?偏(?:差|[。，！])/.test(answer))
    issues.push('应该说明存在偏差风险，不能断言必然有偏差。');
  if(/影子|投影/.test(source) && /发散角(?:度)?(?:相对|就|会|也|随之)?(?:越|更|变|增|减)/.test(answer))issues.push('固定灯和屏幕，说明手移近灯会挡住更大范围，灯本身的发散角不变。');
  if(/蒸发|晾|干燥/.test(source) && /饱和/.test(requests.at(-1)!) &&
     (!fixedCondition(answer,'温度') && !/分子/.test(requests.at(-1)!) ||
      !/净蒸发|平衡|速率相同|一样快/.test(answer) ||
      /分子.{0,6}(?:全都|都|完全)停止/.test(answer) && !/不会|并非|没有|不是/.test(answer)))
    issues.push('交代同温条件与动态平衡，不能说分子运动停止。');
  return issues;
}

// The order of mention is stable even when the order of execution differs.
// Resolve references from the user's terms. Explanatory terms in an answer
// never change the active card or introduce new subjects.
// Whole-layer alignment is a change of reference, not a permutation.
// Resolve an elliptical request from user-supplied conditions only.
export function alignmentOnly(requests:string[]){
  const q=requests.at(-1)!;
  if(!/PLL/i.test(requests.join(' ')) || /手顺|图解|步骤|为什么|公式|先做|盲拧|四阶|五阶|英文|只答|举例|同时|并且|分别|几个/.test(q))return;
  const complete=/顶面|顶层/.test(q) && /同色|一色|颜色统一/.test(q);
  if(complete && /六面|复原|还原/.test(q) && /一定|能确定|能保证|意味着|就能/.test(q) &&
     !/侧面|也对齐|只差|都对齐|不一定|肯定不|颜色不同|不是|没|不统一/.test(q))
    return '不一定。顶面同色只说明顶层朝向正确。还要检查侧面，可能需要 PLL，也可能仅需转动顶层对齐，或已经复原。';
  const repeat=/再做|重做|再来|重新做/.test(q) && /PLL|顶层排列/i.test(q);
  const condition=repeat && /这[一种个]|刚才|上面|那样/.test(q) && !/如果|若|另|新情况|不是|换/.test(q)?requests.at(-2):q;
  if(!condition || !/只有|只差|只是|仅差|只剩|就差/.test(condition) ||
     !/顶层|上面一层|最上层|U层/.test(condition) || !/整体|整层/.test(condition) ||
     !/偏|错开|差.{0,5}转/.test(condition) || !/四分之一圈|半圈|90度|180度|90°|180°/.test(condition) ||
     /棱|角块|交换|另外|还没|还要|不是|并非|除了|不只/.test(condition))return;
  return (repeat?'不需要重做 PLL。':'')+'只需转动顶层对齐（AUF），让四个侧面与各自的中心块对齐。';
}

export function termFocus(requests:string[]){
  const codes:string[]=[];
  let selected:string|undefined;
  for(const raw of requests){
    const q=raw.replace(/换手/g,' Regrip ').replace(/底十字/g,' Cross ');
    const normalized=codes.some(c=>c==='DNF'||c==='DNS')?q.replace(/没(?:有)?开始|未开始/g,' DNS ').replace(/没(?:有)?完成|未完成/g,' DNF '):q;
    const names=(normalized.match(/\b(?:PLL|OLL|F2L|CROSS|DNF|DNS|REGRIP)\b/ig)??[]).map(t=>t.toUpperCase());
    if(!codes.length && (!names.length || !/术语|词卡|中英|英语|英文|英文全称|含义|中文|前两层|停顿|插好|连贯|CFOP|定向|排列|区别|先后|十字|侧色|拼出|底色|配对|单练|慢练|练法|找不到|怎么做|怎么判断|分别|谁在先|在前|在后|顺序|目标|不同|阶段|如何练|怎么练|指什么|解释|做什么|主要解决|负责什么|有什么用|代号|标记/i.test(raw)))return;
    if(codes.length && !names.length && !follow.test(raw) && !/^(?:回到|切回|再|那|只|改|换|还|用|按|给|请|不|能|说|做|上|第|现|两|举|转|如果|怎样|如何|怎么|把|下|保留|同|这|它|此|前|后|刚)|[这那]个|上一|刚才|停顿|停下|一个指标|英文|问句|复盘|能否|第一项|第二项|第一步|第二步|槽|前者|后者|配对|这一步|哪两|侧色|[一两几]组|判断|每把|到[了这]|记录|前一项|后一项/.test(raw))return;
    for(const name of names)if(!codes.includes(name))codes.push(name);
    if(codes.length>3 || /换个话题|新问题|新任务|另一个问题/.test(raw))return;
    if(names.length)selected=names.length===1?names[0]:undefined;
    else if(/前者|前一[张项]|前面那|第一[个张项步]|^(?:切回|回到|说回)(?:最初|最早|开头|刚开始|一开始)/.test(q))selected=codes[0];
    else if(/后者|后面那|后一个|后一[张项]/.test(q))selected=codes.at(-1);
    else if(/第二[个张项步]/.test(q))selected=codes[1];
    else if(/两[个步项者]|都|分别|区别|对比/.test(q))selected=undefined;
  }
  const last=requests.at(-1)??'';
  const onlyExpansion=/(?:只|仅).{0,16}英文(?:全称|展开)|英文(?:全称|展开)单独/.test(last) && !/中文|含义|作用|顺序|小写|大写|字母|例子|造句|和|以及/.test(last.replace(/(?:别带|不要|不加|不带)中文/g,''));
  if(codes.length)return {codes,selected,onlyExpansion};
}

// A reminder may inherit the action from an earlier compliment, but never
// its evaluation. Strip only a standalone, unrequested appraisal, leaving
// the entire action and any conditions for the normal validators to check.
export function finishEdit(requests:string[],draft:string){
  const state=writingState(requests);
  if(state?.act==='remind' && !state.question && !/原样|逐字|字面|保留.{0,6}提醒/.test(requests.join(' ')))
    draft=draft.replace(/^Remind yourself to ([a-z])/i,(_,letter:string)=>letter.toUpperCase());
  if(state && (state.act==='remind' || state.act==='plan') && !state.question &&
     /不能保证|不做保证|不要保证/.test(requests.slice(1).join(' ')) && !/写明|要提|保留.*保证|原样|逐字|引用|警告|声明/.test(requests.join(' '))){
    draft=draft.replace(/^([^，,。.!?]{5,120})[,，]\s*(?:但|而|but |as )?[^，,。.!?]{0,25}(?:不能保证|无法保证|不保证|guarantee)[^，,。.!?]{0,60}([。.！!]?)$/i,'$1$2');
  }
  if(state?.act!=='remind' || state.question || !/鼓励|表扬|夸|肯定/.test(requests[0]) ||
     /保留.{0,6}(?:鼓励|表扬|评价)|原样|照抄|逐字|引号/.test(requests.join(' ')))return draft;
  if(!/必须包含|原样|保留.*提醒自己/.test(requests.at(-1)!))
    draft=draft.replace(/^提醒自己[，,:：]\s*/,'').replace(/[，,]\s*提醒自己[。！]?$/,'。');
  const match=/^([^。！？\n]{4,90})[，。！]\s*(?:这(?:个|种)?(?:做法|习惯|行为|方式|一点))?(?:真的?|非常|特别|很|太)(?:好|棒|赞|优秀|不错|用心|细心|靠谱)(?:了)?[！。]?$/.exec(draft);
  return match && /请|记得|记住|别忘|要|先|前|后/.test(match[1]) ? match[1]+'。' : draft;
}
// The same scoped rules explain an obligation before drafting and test
// the draft afterwards. Only apply a check where the premise is present.
type Obligation={guide:string,violated:(draft:string)=>boolean};
function evidenceObligations(turns:string[]):Obligation[]{
  const all=turns.join(' '),q=turns.at(-1)??'';
  const rules:Obligation[]=[];
  const require=(guide:string,violated:Obligation['violated'])=>rules.push({guide,violated});
  // A change in performance has no numeric sign without a metric.
  // Likewise, comparing methods does not imply distinct operators.
  if(/(?:平均|均值|成绩|表现).{0,5}(?:变好|改善|进步|提升)/.test(all) &&
     !/耗时|用时|秒|分数|得分|越[高低大小]|上升|下降|百分|正确率|成功率|速度/.test(all))
    require('指标方向未指定，沿用“表现改善”。区分样本和能力，不推定数值升降或方法相同。',
      s=>/(?:平均值?|均值)(?:明显|有所|已经|已经有|也)?(?:上升|下降|增加|减少|变大|变小)/.test(s) &&
        !/若|如果|假设|不能|并非|未必|不等于|不一定/.test(s));
  if(/手法|算法|手顺|练法|练习方法|操作方式/.test(all) &&
     /公平|干扰|对比|实测|控制条件|比较/.test(q) &&
     !/程序|代码|算力|复杂度|电脑|机器|程序员|两人|不同人|选手|各组|甲乙|分组/.test(all))
    require('比较对象是方法。用同一人交叉测试，先让各方法熟练度相近。交替顺序不能代替熟练度控制。不要罗列具体记号。',
      s=>/(?:两名|两位|两个|不同)(?:操作者|测试者|使用者|选手|人各)/.test(s) &&
        !/不能|避免|不要|交叉|每人都/.test(s));
  if(thermalDesign(q) && /保温杯|水杯|热水/.test(q)){
    require('各组用多个独立样品，水量、初温、环境、放置时间相同。比较平均温降，热水温降越小保温越好。',
      s=>!/等量|等体积|等质量|同量|同体积|同质量|相同.{0,5}水|水量.{0,4}(?:相同|一致|一样)/.test(s) ||
         /保温/.test(q) && !/越小|越少|较小|更小|较少|更少|降温慢|越慢|越高|更高/.test(s));
  }
  if(/温度|初温/.test(q) && /起[始点]|初温/.test(q) && /不同|不一样/.test(q) && /实验|升温|保温|温降/.test(all)){
    require('先统一初温再测。初温本身影响热传递速率，计算温差也不能消除该影响，不把温差当作替代办法。',
      s=>/(?:或|可改|(?<!不)应|建议).{0,6}比较.{0,5}(?:温差|温升|温降)|(?<!不能)(?<!无法)消除初始条件/.test(s) && !/不能替代|不能消除|无法消除|不应/.test(s));
  }
  if(/保温|升温|温降/.test(all) && /只有|同时|一组/.test(q) && !/测得|发现|实测/.test(q))
    require('只解释条件变化造成混杂，不判断未提供的实测结果。',s=>/整体散热|只能说明.{0,15}(?:更快|更好|更少|较小)/.test(s));
  if(/重复|反复|多次/.test(q) && /称|读数|测量|上秤/.test(q) && /独立|样本/.test(q))
    require('同一对象反复测量可以观察读数波动，但不是独立样本，不能确定误差来源。',s=>/只能.{0,8}仪器/.test(s) && !/不确定|不能确定|无法确定|不一定/.test(s));
  if(/乘客|读者|学生|用户|常坐|常去|每人|按人|同一人/.test(all) && /行程|多趟|多次|频繁|多回/.test(q) && /抽|问卷/.test(all))
    require('按事件抽样会让参与次数多的个人有更多入样机会。概率不等不代表有人根本无法入样，不能推断覆盖不足。只答个人入样机会。',s=>/代表.{0,6}单次|无法准确代表所有|(?:造成|产生|导致|属于).{0,5}覆盖(?:偏差|不足|误差)/.test(s));
  if(/问卷|抽样|调查/.test(all) && /只|仅/.test(q))
    require('不补列未经确认的群体或具体渠道，只指出原范围可能遗漏其他人。',s=>/例如|比如|如实体/.test(s) && !/举例|例子|比如/.test(q));
  if(/吸水|纸巾/.test(all) && /沥水|滴干/.test(q))
    require('沥水只能减少附着的多余水分，不能说只剩结合水。',s=>/(?:仅|只).{0,5}结合水/.test(s) && !/不能说|并非/.test(s));
  if(/问卷|样本|调查|抽样/.test(all) && /每个人|全都|都答|都问|问遍/.test(q))
    require('仍存在的是覆盖问题，不一定有实际的结果偏差。',s=>/仍(?:然)?(?:存在|有)(?:选择|抽样)?偏差[。，]/.test(s));
  if(/问卷|样本|调查|抽样/.test(all))
    require('随机抽样不能保证实际样本必有代表性。',s=>/保证.{0,16}代表性/.test(s) && !/不能保证|无法保证|不保证|不能确保/.test(s));
  if(/晾|蒸发|干燥/.test(all) && /风扇|通风/.test(q))
    require('换气能带走湿空气，有利于蒸发，不能保证蒸发速率不变。',s=>/蒸发不会慢|始终保持高速|保证.{0,3}蒸发速率/.test(s));
  if(/水雾|起雾|凝结|水珠|凝露/.test(all)){
    require('水汽是看不见的气体，水雾是小液滴。表面低于露点仍可凝结，超过露点后通常逐渐蒸发。同温下不同材质都可能结露，但表面性质可能影响水珠形态。',
      s=>/看不见的.{0,3}小?水滴|单调变|只会减少|材质无关|水珠.{0,5}更快/.test(s) && !/并非|不是|不一定/.test(s));
  }
  if(/影子|阴影/.test(all) && /清晰|清楚|锐利/.test(q))
    require('缩小光源或减小遮挡物和投影面的距离可减小半影。',s=>/正对|垂直/.test(s) && !/靠近|贴|距离|光源.{0,5}小/.test(s));
  if(/保温|降温|温降/.test(all) && !/升温|加热/.test(q))
    require('温降取正值，用初温减末温。',s=>/温降.{0,10}(?:末温|终温)\s*(?:减|-|−)\s*初温/.test(s));
  if(/擦拭|橡皮|摩擦/.test(all) && /实验|比较|公平/.test(all)){
    if(experimentalPlan(q) || /公平.{0,4}(?:安排|方案)/.test(q))
      require('每条新笔迹只分配给一块橡皮，两组压力、行程和次数相同，比较残留。不设样本数下限。',s=>!/压力|用力|施力|力度|力道/.test(s) || !/次数|同样多|同次数|[一二三四五六七八九十\d]次|遍数/.test(s) || /同一张纸.{0,6}相同位置|同一份.{0,6}字迹|每(?:段|条|处).{0,15}(?:各擦|都擦|轮流擦)|新笔尖/.test(s));
    if(/不同|软|硬/.test(q))require('只说难度可能不同，不为不同材料预设难度方向。',s=>/更难擦|更易擦|更容易擦|更难以擦/.test(s) && !/可能|未必|不一定/.test(s));
  }
  if(/融化|熔化|冰箱/.test(all))require('熔化时吸热用于改变状态，不用分子加速解释熔化。',s=>/分子.{0,15}(?:更快|更厉害|更剧烈|跑得更远)/.test(s));
  if(/同一/.test(all) && /称|读数|测量/.test(all) && /多次|几次|重复|几遍/.test(q))
    require('重复读数可检查稳定性，平均有助于减少随机波动，不能改变单次误差。',s=>/减[小少].{0,5}单次.{0,6}误差/.test(s));
  if(/部分|全部|所有/.test(all) && /断定|推[出断]|确定|肯定/.test(all))
    require('部分只说明存在，不能断言有例外。新增全称条件只保证条件内对象，不排除条件外对象。',
      s=>/至少.{0,5}(?:些|一).{0,6}(?:不提供|不满足|不符合)/.test(s) && !/不排除|未必|可能|不能/.test(s));
  if(/投票|问卷|调查|抽样|只问/.test(all))
    require('区分覆盖风险与实际偏差。调查完一个子群体仍未保证涵盖全体，用“可能遗漏”说明风险，不能断言其他人必定存在、态度不同或已产生偏差。',s=>
      /存在.{0,8}偏差|导致结果存在|覆盖不足问题|偏差依然存在|产生选择偏差|导致的覆盖偏差|远高于|而非抽样框/.test(s) && !/风险|可能|未必|不一定|潜在|不确定/.test(s));
  if(/温度|初温/.test(q) && /初温|起始温度/.test(q) && /不同|不一样/.test(q) && /保温|温升|实验/.test(all))
    require('应统一初温，比较温差不能消除初温不同的影响。',s=>/比较|应当|应该/.test(s) && !/统一|保持|相同|一致|无法消除|不能消除/.test(s));
  if(/声音|铃声|声波/.test(all) && /固体|液体|传过|振动|传递/.test(q) && !/听见|听到/.test(q))
    require('只判断介质能否传递振动，听到还取决于耦合、振幅和听觉条件。',s=>/会.{0,20}被听到|一定.{0,7}听[到见]/.test(s) && !/未必|可能|不能保证|不一定/.test(s));
  if(/彩虹/.test(q) && /怎么|为什么|原理|形成|原因/.test(q))
    require('说明阳光进入水滴折射与色散、水滴内反射、出射再折射。',s=>!/反射|(?:水滴|雨滴|水珠).{0,8}反弹/.test(s) ||
      !/色散|折射率|(?:分开|分成).{0,5}(?:种颜色|彩色光)|(?:光|颜色).{0,15}(?:分开|分成|散开|拐.{0,6}不同)/.test(s) ||
      !/折射|拐.{0,3}弯|弯折|改变方向/.test(s));
  if(/吸水|吸液/.test(all) && !/率|每克|单位|比例/.test(all)){
    if(experimentalPlan(q) || /公平比较|怎么算/.test(q))
      require('吸收总量用同一试样的湿重减干重，不除以干重。相同浸泡和沥水时长，多份独立重复并比较均值。',s=>
        /吸水率|吸液率|除以干重|[／/]\s*干重/.test(s) || !/独立|重复|多份|多块|多组|多个/.test(s));
    if(/拧|挤|沥|滴干/.test(q) && /公平|比较/.test(q))
      require('排水处理改变最终留存量，不能反推处理前的初始差异。',s=>/初始.{0,8}(?:不同|差异|不一致)/.test(s));
  }
  if(/露点|凝结|雾/.test(all) && /湿度.{0,3}(?:降低|调低|下降)/.test(q) && /不变|没变/.test(q) && !/只|仅|不提|别提|不要/.test(q))
    require('温度不变时相对湿度降低会使露点降低，从而更难在原表面凝结。',s=>!/露点/.test(s));
  if(/露点|凝结|雾/.test(all) && /湿度降低|湿度下降/.test(q) && /没变|不变|相同/.test(q))
    require('温度保持不变，湿度降低改变的是露点，并非物体与空气的温差。',s=>/温差.{0,3}(?:减小|变小|增大|变大)/.test(s) && !/露点与|与露点/.test(s));
  if(/露点|水汽|结露|雾|潮湿|镜片/.test(all) && /同温|一样热|温度相同|暖到/.test(q) && !/未饱和|干燥|不饱和/.test(q))
    require('同温时通常没有净凝结，不可断定一定蒸发消失。若说消散，须限定空气未饱和。',s=>
      /会.{0,10}(?:消[失散]|蒸发掉)/.test(s) && !/饱和|通常|一般|可能|不一定|未必/.test(s));
  if(/湿|晾|含水量/.test(all) && experimentalPlan(q) && /干得|干燥|晾干/.test(q))
    require('干燥实验各组必须同材质、同尺寸、相同初始水量，各自湿重减各自干重就是含水量，按此净差配平，不要求相同湿重。',s=>!/含水|水量|湿重/.test(s) || /同(?:样|一|等)?湿重|湿重相同/.test(s) && !/同干重|干重相同|干重一致/.test(s) || !/大小|尺寸|面积|规格|同款|相同/.test(s));
  if(/保温/.test(all) && /哪些|概括|总结/.test(q) && /条件/.test(q))
    require('检查初温、水量、环境和时长，不能漏掉环境。',s=>!/环境|室温|气温|同一位置/.test(s));
  if(/升温|凉得|干得|擦得|保温/.test(all) && /只有|只给|一组|各用/.test(q))
    require('条件同时改变，不能确定哪组表现更好或实际差距。',s=>/会明显|显著更|必然更/.test(s) && !/未必|不一定/.test(s));
  if(/充分条件|必要条件|只要.{1,24}就|只有.{1,24}才/.test(all))
    require('不要额外命名推理步骤。逆否必须交换前后件并同时否定，不能在逆否命题中改成可能。',s=>/逆否命题(?:为|是|即).{0,28}可能/.test(s));
  if(/调查|样本/.test(q) && /扩大|增加|加倍/.test(q) && /提高|改善|相关|因果/.test(all))
    require('增加观测数量不能排除其他解释。对精度和混杂只能说可能，勿断言混杂已存在。',s=>/(?:只能|仅能|一定|必然|可以)提高|因混杂因素导致/.test(s) && !/未必|可能|不一定/.test(s));
  if(/课外|观察|因果|相关|据此认定/.test(all) && /观察|样本|扩大/.test(q))
    require('样本扩大可能提高精度，不保证更稳定。只需指出不能排除混杂。',s=>/提高.{0,8}(?:稳定性|精度)|更稳定/.test(s) && !/可能|有助|未必|不一定|不保证|无法保证/.test(s));
  if(/升温|传导|汤温|降温|冷却|凉得/.test(all)){
    require('不把对流归为热传导。未提供的材质不要自行假定。没有实测依据不能排出散热机制的主次。',s=>/传导[（(](?:包?含|包括)对流/.test(s) ||
      /盖住|加盖/.test(q) && /主要(?:来自|是|靠|取决于|因素|原因)|主导/.test(s) && !/可能|无法|不一定/.test(s));
  }
  if(/影子|阴影/.test(all) && /手电|灯|光源/.test(all) && /大小|变大|变小/.test(q))
    require('示范时手电和墙分开，手电朝墙照射，把物体放在两者之间移动。物体越靠近灯影子越大，靠近墙越小。',s=>/手电筒?.{0,5}(?:固定|贴)在墙上|物体越远.{0,10}越大|物体越近.{0,10}越小|越靠近(?:灯|光源).{0,10}越小/.test(s));
  return rules;
}

// Conditions asserted by the user belong to the task. Prior questions
// about those conditions are not additional assumptions.
export function activePremises(turns:string[]):string[]|undefined{
  const current=turns.at(-1)??'';
  const retractLast=/(?:新增|追加|刚才|补充|上一条).{0,12}(?:撤回|撤掉|删除|删掉|取消)/.test(current) && !/不要|别|不撤|比较/.test(current);
  if(!turns.length || (!retractLast && /原来|最初|一开始|前后区别|改回|旧前提/.test(current)))return;
  const index=/按(?:照)?第([一二12])条规则/.exec(current)?.[1];
  if(index && turns.length>1){
    const rules=turns.slice(0,-1).filter(q=>/只要.{1,24}就|只有.{1,24}才/.test(q));
    const selected=rules[/一|1/.test(index)?0:1];
    return selected?activePremises([selected,'按题设判断']):undefined;
  }
  const premises:string[]=[];
  for(const turn of turns){
    const clauses=turn.split(/[，,。；;？?：:]/).map(s=>s.trim());
    if(/(?:撤销|取消|作废|撤回|撤掉|删掉|去掉)/.test(clauses[0]) && /新加|新增|刚才|补充|上一条/.test(clauses[0]) &&
       /规定|条件|规则|前提/.test(clauses[0]) && !/不取消|不撤/.test(clauses[0])){
      if(premises.length<2)return;
      premises.pop();
      continue;
    }
    // A retraction keyed by subject removes only a unique rule. An
    // ambiguous reference must be resolved from the full dialogue.
    const withdrawn=/^(?:撤销|撤回|取消|作废)([一-龥]{2,12})(?:那条|这条)(?:规则|规定|前提|条件)?$/.exec(clauses[0]);
    if(withdrawn){
      const matches=premises.filter(rule=>rule.includes(withdrawn[1]));
      if(matches.length!==1)return;
      premises.splice(premises.indexOf(matches[0]),1);
      continue;
    }
    const revised=/^(?:现在|这次)?(?:换一?条|更正|修正|修改|更新|改用|替换|换成|改成|改为)(?:这条|这句|以下|下面|原有|新)?(?:规则|前提|条件|规定|说法)?$/.test(clauses[0]);
    if(revised)clauses.shift();
    if(/^(?:再)?(?:(?:增加|补充|加上|追加|加)(?:一个|一条)?(?:前提|条件|规定|限制)|加一条|规定|(?:假如|假设|如果)?(?:再)?(?:补|添|加|增加)一条(?:规定|规则|前提|条件)?)$/.test(clauses[0])){
      // Conjunctive assumptions extend the active theory. A question or
      // rendering instruction following the premises is not a new fact.
      const facts=clauses.slice(1).filter(c=>c && !/吗$|哪|谁|能排除|能否|是否|再回答|请|只答|什么|怎么|为什么|判断|能确定/.test(c));
      if(facts.length)premises.push(...facts);
      continue;
    }
    let first=(clauses[0]??'').trim();
    const additive=premises.length && /^(?:另外|此外|再加|新增|补充|同时)/.test(first) && /都|均|一律/.test(first);
    if(additive)first=first.replace(/^(?:另外|此外|再加|新增|补充|同时)/,'补充').replace(/也都/,'都');
    if(revised && /^(?:只是|只有)?(?:有些|有的|部分|一些)/.test(first)){
      premises.splice(0,premises.length,first);
      continue;
    }
    if(/^[一-龥]{1,8}规定凡是/.test(first))first=first.slice(first.indexOf('凡是'));
    // Bind the implication itself, not a particular spelling of the
    // introductory clause. Never retain an old rule after a replacement
    // whose direction cannot be parsed.
    if(/^(?:再|又)(?:规定|补充|增加)/.test(first))first=first.slice(1);
    const marker=first.search(/只要|只有|凡是/);
    if(marker>0){
      const prefix=first.slice(0,marker);
      if(/换|改|替|新|重设/.test(prefix) && !/不|没|别|取消|假定原/.test(prefix)){
        if(/旧|最初|原来|恢复|回到|之前|原始|比较/.test(prefix))return;
        first='改为'+first.slice(marker);
      }
    }
    first=first.replace(/^(?:现在|若|把)?(?:前提|规则)(?=改为|改成|换成|改用)/,'');
    if(/^只要/.test(first))first=first.replace(/即(?:可|能)(?=[一-龥])/,'就可以');
    if(/只要|只有/.test(first) && !/就|才/.test(first)){
      if(!clauses[1] || !/就|才/.test(clauses[1]))continue;
      first+='，'+clauses[1];
    }
    const replace=revised || /^(?:若|如果|现在|那|这次|本次|本轮|这回|把前提)?(?:改成|换成|改为|改用)/.test(first);
    // Invalidate the previous implication even if the new form needs
    // unconstrained interpretation. A residual old premise is worse than none.
    // Changing an observation about one named subject does not replace
    // the universal premise. Explicit rule replacements still invalidate it.
    if(!revised && /^(?:改成|换成|改为)[一-龥]{1,5}(?:没|未|不曾|已经|已)/.test(first) &&
       !/规则|条件|前提|规定|所有|都|只有|只要|凡是|一律/.test(first))continue;
    if(replace && first && !/^(?:改成|换成|改为|改用)?(?:哪|什么)/.test(first))premises.length=0;
    // Universal adverbs can carry the quantifier after the subject.
    // Retain the clause only, never a follow-up question as a fact.
    if(!premises.length && /^[一-龥]{1,26}(?:全都|一律|无一例外)[一-龥]{1,24}$/.test(first) &&
       !/并非|不是|没|是否|能否|吗|难道|如果|听说/.test(first) && /推[出断]|认定|排除|断定/.test(turn)){
      premises.push(first);
      continue;
    }
    if(!additive && !/只要|只有|所有|全部|每一|一律|凡|均可|均为|的[一-龥]{1,8}(?:都|均)/.test(first))continue;
    if(!replace && !/^(?:已知|假设|只要|只有|若|如果|明确|规定|补充|凡|所有)/.test(first))continue;
    if(/是否|能否|吗$|会不会|能不能|不一定/.test(first))continue;
    premises.push(first.replace(/^补充/,'').replace(/^(?:若|如果|现在|那|这次|本次|本轮|这回|把前提)?(?:改成|换成|改为|改用|明确写|明确说)/,''));
  }
  return premises.length?premises:undefined;
}

// Compact methods are built from testable factors, controls and outcomes.
// A compound experiment, additional constraint or format request needs the
// regular writer. A reviewer still checks the projection in deep mode.
export function experimentOutline(question:string){
  // A difference in mass is an absolute quantity. Never reuse this
  // protocol for absorption rate, speed or a user-defined denominator.
  const baseline=/称量|称重|称出/.test(question) && /本身|自身|原重|初重|原有/.test(question) && /吸水|吸了.{0,5}水|吸液/.test(question);
  if(baseline && /怎么|怎样|如何/.test(question) && !/率|倍|速度|每克|每单位|不能|没有|详细|公式|英文|只|[0-9]/.test(question))
    return '先分别称每份样品的干重并做好标记。在相同条件下浸泡并用相同方式沥水，再称同一份样品的湿重。每份吸液量等于它自己的湿重减干重。';
  if(question.length<=55 && /实验|试验|公平比较|对照/.test(question) &&
     /比较|对比|设计|怎么测|怎样测/.test(question) && /吸水(?:量|更多|多|能力强|最多)/.test(question) &&
     /纸|布|海绵|毛巾|棉|材料/.test(question) &&
     !/每|单位|率|百分|倍|速度|快|时间|干燥|蒸发|已知|不同大小|无法|没有|只|不|限|解释|为何|为什么|字|句|表|英文|同时|另外|还要|[0-9]/.test(question)){
    const controls='每种材料各取多份独立、干燥且尺寸相同的样品，分别称干重。在相同水温下浸泡相同时长，取出后按同样方式沥水相同时间，再称湿重。';
    const metric='每份吸水量等于湿重减干重。';
    return controls+metric+'比较各组平均吸水量，均值越大，表示在该条件下吸水越多。';
  }
  // At fixed exposure measure material loss, not time to failure.
  if(question.length<=46 && /耐磨/.test(question) && /布料|织物|面料/.test(question) &&
     /实验|试验/.test(question) && /比较|设计|对照|对比/.test(question) &&
     !/时间|多久|次数|磨破|只|不能|没有|限制|单位|标准|评级|详细|步骤|表格|字|英文|为什么|另|还要|[0-9]/.test(question))
    return '每种材料各取多片同尺寸的独立样品，在相同环境下调湿后逐片称重。用相同规格的新砂纸，在相同接触面积、压力、行程、速度和摩擦次数下分别测试。按统一方法去掉浮屑，在原环境下调湿后复称。用初重减末重，比较各组平均质量损失，损失较小的组在该条件下更耐磨。';
  if(/毛巾|布料/.test(question) && /摊开|展开/.test(question) && /折叠|叠起/.test(question) &&
     /干得|晾干|干燥/.test(question) && /实验|试验/.test(question) && /比较|设计|怎么|怎样|如何/.test(question) &&
     question.length<=45 && !/不同|风|温|太阳|阳光|室内|含水|时间|不能|不用|限制|只有|步骤|表格|[0-9]|字|句|英文|为什么|解释|控制|另|还要|以外|详细/.test(question))
    return '取多块同材质、同尺寸的样品，逐块称干重，分别加水至湿重减干重的差值相同。随机分两组，一组摊开，另一组按同样方式折叠，保持温度、湿度、光照和风速一致。定时称重，记录每块达到同一预定剩余含水量所需的时间。比较两组平均用时，越短表示在这些条件下达到相同干燥程度越快。';

  if(question.length>65 || !/实验|试验|公平比较/.test(question) || !/比较|对比|设计|怎么|怎样|如何/.test(question) ||
     /家庭|家里|不能|不用|只有|具体|详细|解释|原因|注意|步骤|列出|字|表格|几次|几组|英文|句|数字|不要|同时|不一样|不同水量|初温不同|[0-9]/.test(question))return;
  const vessels=/保温杯/.test(question) || /杯子|水杯/.test(question) && /保温/.test(question) && /热水/.test(question),erasers=/橡皮擦/.test(question);
  if(vessels===erasers)return;
  if(vessels && thermalDesign(question) && !/冷水|冰|瓶|颜色|材料|杯盖|体积|形状|多种|三种|四种/.test(question)){
    const insulation=/杯套|隔热套|保护套|外套/.test(question);
    if(!insulation && (!/两种|两款|哪款|哪种/.test(question) || /敞口|开盖|不盖|不能盖|无盖|没盖|杯套厚度|降到|降至|固定温度/.test(question)))return;
    const groups=insulation?'将多只同款杯子随机分成两组，一组加杯套，另一组不加':'每种杯子各取多个独立样品';
    return groups+'。分别装入等量、初温相同的热水，盖好杯盖，在相同环境放置相同时长后测末温。用初温减末温，比较各组平均温降，温降较小的一组在本次条件下保温更好。';
  }
  if(erasers && /两款|两种/.test(question) && /擦得|擦除|干净/.test(question) && !/耐用|磨损|速度|材料|纸张|笔迹/.test(question))
    return '在同种纸上用同一支铅笔画出多组深浅、长度相同的线条，每组随机分给两款橡皮擦各一条。保持擦拭压力、行程和次数相同，在相同光照下拍摄擦前和擦后的线条。比较各组擦后相对空白纸的平均灰度差的绝对值，差越小，残留越少。';
}

// For a weakened universal premise, a countermodel needs two witnesses.
// Derive the predicate from the denied observation, not from a noun list.
// Do not use this projection for negative predicates or extra restrictions.
export function existentialWitness(turns:string[]){
  const q=turns.at(-1)??'';
  if(!/例子|反例|举例/.test(q) || !/不能排除|无法排除|仍可能/.test(q) ||
     /英文|不要|不能用|解释|分别|多个|两[种个]|[0-9]|翻译|几句|同时|假如|如果|除了|还要/.test(q))return;
  return existentialCountermodel(turns);
}

function existentialCountermodel(turns:string[]){
  const rules=activePremises(turns);
  if(rules?.length!==1)return;
  const some=/^(?:只是)?(?:有些|有的|部分)([一-龥]{3,20})$/.exec(rules[0])?.[1];
  if(!some || /并|或|不|未|没|且|也|只有|必须|一定|每|全|所有|才/.test(some))return;
  for(const prior of turns.slice(0,-1).reverse()){
    const denied=/(?:如果|假如|若)[一-龥]{1,8}?(?:没有|没|未)([一-龥]{2,10})[，,。？?]/.exec(prior)?.[1];
    if(!denied)continue;
    if(!some.endsWith(denied) || !/^(?:贴|佩戴|携带|获得|拿到|领取|参加|带有|具备|使用|提交|通过|填写)/.test(denied))return;
    const group=some.slice(0,-denied.length);
    if(group.length<2 || !turns[0].includes(group) || !turns[0].includes(denied))return;
    const negative=denied.replace(/^带有/,'带');
    return '例如，甲和乙都属于「'+group+'」，甲'+denied+'，乙没'+negative+'。这符合“有些'+some+'”，所以不能因为乙没'+negative+'就排除乙属于「'+group+'」。';
  }
}

// Project only literal, single-condition rules. In "only if A, B",
// observing not-B leaves both A and not-A possible. Negative observations
// must refer to the subject of the outcome, not the antecedent.
export function conditionalObservation(turns:string[]){
  const q=turns.at(-1)??'';
  // A statement about some members no longer implies that membership
  // can be excluded by denying the property. Require a matching witness.
  if(/排除/.test(q) && /成立|还行|仍能|还能/.test(q) && /有的|有些|部分/.test(q) &&
     !/英文|逐字|反例|举例|只答|还要|另外|同时|并且|除外|[0-9]/.test(q)){
    const example=existentialCountermodel(turns);
    if(example)return '原先的排除不再成立。'+example;
  }
  if(!/题设|前提|规则|已知|新规|规定/.test(q)||/英文|举例|符号|原先|最初|为什么|反例|前提改|解释|详细|否定之否定/.test(q))return;
  const rules=activePremises(turns);
  if(rules?.length!==1 || /或者|并且|除非|可能|不一定|同时|当且仅当|还要|有时|也会/.test(rules[0]))return;
  // A denied permission is different from an action not taken. Only bind
  // an elided object to the sole current permission; do not infer it when
  // another condition, actor or exception is present.
  const permission=/^(?:已知|假设)?(只要|只有)([一-龥]{2,15}?)(?:的人|者)?[，,]?(就|才)(?:可以|能|允许)([一-龥]{2,14})$/.exec(rules[0]);
  // Scope a named negative observation to the same person when
  // the question explicitly refers back to that subject.
  const named=/^(?:依照?|按照?|根据)(?:新规|新规定|新规则|上述规则)[，,]?(?:若|如果|假如)([一-龥]{1,5})(?:不能|不可以|不允许)([一-龥]{1,14})[，,](?:他|她|\1)([一-龥]{2,16})吗[？?]?$/.exec(q);
  const scopedObservation=named && !/未|没|不|和|或|都|还|也|同时/.test(named[1])?'按规则，不能'+named[2]+'的人'+named[3]+'吗':q;
  const denial=/^(?:按(?:照)?|根据|依照)[一-龥]{0,6}(?:规则|前提)[，,](?:不能|不可以|不允许)([一-龥]{1,14})的(?:人|学生|成员|用户)([一-龥]{2,16})吗[？?]?$/.exec(scopedObservation);
  if(permission && denial && !/未|没|无|不|且|才会|另|必须|均可|均为/.test(permission[2]+permission[4]) &&
      (permission[1]==='只要')===(permission[3]==='就') &&
      (permission[4]===denial[1] || permission[4].startsWith(denial[1]) && /^(进|出|进入|参加|使用|提交|报名|借阅|通行)$/.test(denial[1])) &&
      permission[2].replace(/过|了/g,'')===denial[2].replace(/过|了/g,''))
    return permission[1]==='只要'
      ? '没有。若满足「'+permission[2]+'」，按规则就可以'+permission[4]+'。既然不能'+permission[4]+'，就不满足该条件。'
      : '不能确定。「'+permission[2]+'」是必要条件。不能'+permission[4]+'，无法反推出是否满足该条件。';
  const rule=/^(?:已知|假设)?(只要|只有)([一-龥]{2,14}?)(?:时|[，,])([一-龥]{1,5})(就|才)(亮|响|闪|启动|运行|开启|关闭)$/.exec(rules[0]);
  if(!rule || (rule[1]==='只要')!==(rule[4]==='就'))return;
  const [,kind,condition,subject,,predicate]=rule;
  const negative=predicate==='亮'?'灭':predicate==='响'?'无声':undefined;
  const observation=q.match(/([一-龥]{1,5}?)(?:现在|此时)?(?:并?没(?:有)?|未|不)(亮|响|闪|启动|运行|开启|关闭)/);
  const mentions=predicate==='亮' && /灯$/.test(subject) && !/[红绿蓝白黄]灯/.test(q)?'灯':subject;
  if(/其他|另|并且|假如|故障|[和或]|没灭|不灭|没关|未关|只答|不能确定吗/.test(q))return;
  // An elided subject is safe only in a numbered rule with a single
  // matching consequent, never when another subject is supplied.
  const elided=/^按(?:照)?第[一二12]条规则[，,](?:没(?:有)?|未|不)(亮|响|闪|启动|运行|开启|关闭)(?:了)?(?:能|是否|说明|意味)/.exec(q);
  if(elided?.[1]!==predicate && !(observation && observation[1].endsWith(mentions) && observation[2]===predicate) &&
     !(negative && q.includes(mentions+negative)) && !(predicate==='响' && /(?:前提|条件|规则)[，,]安静(?:能|是否)/.test(q)))return;
  if(kind==='只有'){
    if(!/能否|是否|能不能|意味着|能确定|能断定|能说明|推[断出]/.test(q))return;
    return '不能确定。只有「'+condition+'」时才会出现「'+subject+predicate+'」，并不保证「'+condition+'」就会出现「'+subject+predicate+'」。';
  }
  if(!/确定什么|推出什么|说明什么|推断什么/.test(q))return;
  return '可以确定「'+condition+'」不成立。若它成立，就应当观察到「'+subject+predicate+'」，与已知情况矛盾。';
}

// Scope a change in a state variable to the mechanism established by the
// original question. Reject a second change, another object or a new goal.
export function phaseChange(turns:string[]){
  if(turns.length<2 || turns.length>6)return;
  const first=turns[0],q=turns.at(-1)!;
  if(q.length>38 || /原来|如果不|没饱和|未饱和|不饱和|分子数|温差|实验|解释|方法|举例|量化|另|英文|只|为什么|详细|同时|[0-9]/.test(q))return;
  if(/水雾|凝露|水珠|结露/.test(first) && /玻璃|杯|瓶/.test(first) && /冷|冰/.test(first) &&
     /换成|改成/.test(q) && /金属|塑料|玻璃|陶瓷/.test(q) && /同温|温度相同|一样冷|还是这么冷/.test(q) &&
     /也会|还能|还会/.test(q) && !/更快|更慢|多少|比较|同时|室外|湿度|气压|换个地方|真空|涂层|内部|里面/.test(q))
    return '也会。在同样的空气中，只要表面仍低于露点，空气中的水蒸气就可以在上面凝结。水珠的形态可能随表面性质改变，单凭材质无法判断哪边更快。';
  if(turns.length===2 && /热汤|热水|热茶|热饮|汤温/.test(first) && /冷却|凉|降温/.test(first) &&
      /加盖|盖上|盖住/.test(q) && /蒸发.{0,10}唯一(?:原因|因素|途径)(?:吗|么|呢)?[？?。]?$/.test(q) &&
      !/绝热|真空|密闭|密封|恒温|加热|阳光|保温|不盖|不加|怎么|多快|哪|对比|对照|比较|实验|假如不/.test(first+q))
    return '不能。加盖通常能减少蒸发散热，但只要周围更冷，热量仍可通过容器壁向外传递。仅凭加盖无法判断哪种方式散热更多。';
  if(/衣服|衣物|布料|毛巾/.test(first) && /晾|蒸发/.test(first) &&
     /^(?:那|若|如果|要是)?空气(?:中水汽)?(?:已经|达到|已|完全)?饱和(?:了|的话)?(?:呢|会怎样|会怎么样)?[？?。]?$/.test(q) &&
     !/升温|加热|降温|冰|冷凝|改变温度/.test(turns.join(' '))){
    return '如果水面和周围空气同温，空气已饱和，水分子离开和返回水面的速率相同，达到动态平衡，没有净蒸发。只吹来同温的饱和空气也很难晾干。';
  }
  if(/水珠|凝露|结露|起雾/.test(first) && /窗|玻璃/.test(first) && turns.length===2 &&
      /空气更干|湿度降低|湿度下降/.test(q) && /温度(?:都)?(?:没变|不变)/.test(q) &&
      /容易|更难|是否还/.test(q) && !/室外|外侧|换|加湿/.test(q))
    return '更不容易出现。温度不变时，空气越干，露点越低，玻璃表面温度就越不容易降到露点以下。';
}


// A neutral restatement of a reported association should preserve the
// observed direction, without inferring the inverse or a population mean.
export function restateObservation(turns:string[]){
  const current=turns.at(-1)??'';
  if(turns.length<2)return;
  const original=turns[0].split(/[，,。；;]/)[0];
  const request=current.replace(/(?:不要|无需|不加|不用|不写)(?:假设或)?(?:解释|说明|原因|推测|分析)/g,'');
  if(/描述|复述|重述|概括/.test(current) && /不夸大|客观|中性/.test(current) && /观察/.test(current) &&
     !/解释|原因|同时|英文|例子|翻译|标题|列出|[0-9]/.test(current) &&
     /^[一-龥]{4,38}[更较][高低多少早晚快慢]$/.test(original) && !/假设|导致|因为|使|造成|如果|猜|一定|就|能否/.test(original))
    return '在这次观察中，'+original+'。';
  if(/(?:仅|只|复述|重述|转述).{0,10}(?:原始?|最初|那条)的?观察/.test(request) &&
     !/翻译|英文|分点|标题|解释|原因|换个|假设|字|句式|同时|另|改成/.test(request) &&
     /^(?:数据显示|观察到|发现|调查显示|记录显示)/.test(original) &&
     /[更较越][多少高低快慢长短]/.test(original) && !/因为|导致|使得|证明|假设|如果|能否/.test(original))
    return original+'。';
  if(turns.length<2 || !/复述原观察|转述原观察|重述最初的观察/.test(current) ||
     !/中性|客观/.test(current) || /英文|翻译|标题|[0-9]|字|同时|再加|附上|解释|原因/.test(current))return;
  const pair=/^([一-龥]{5,45}(?:更|较)(?:高|低|多|少))[，,。](?:能否|能说|可以说|说明|能证明)/.exec(turns[0]);
  if(!pair || /证明|导致|使得|因此|因为|猜测|说明|如果|假设|听说/.test(pair[1]))return;
  return '在这次观察中，'+pair[1]+'。';
}

// One implication establishes one direction. Lack of a proof of its
// converse is not a proof that the converse is false.
export function qualifyConverse(turns:string[],draft:string){
  if(/当且仅当|充要|反例|双向|反之|不充分|非必要|举例|举个|改写|逐字|翻译|原样|引用|照抄|必须包含|假设相反/.test(turns.join(' ')))return draft;
  const rules=activePremises(turns);
  if(rules?.length!==1 || !/只要.{1,36}就|只有.{1,36}才|凡是.{1,36}都/.test(rules[0]) ||
    /同时|另外|除非|也可以|也能|也会|即使|反之|其他条件/.test(rules[0]))return draft;
  return draft.replace(/(充分|必要)条件([，,]?)(?:但|而)?(?:并)?(?:非|不是)(必要|充分)条件/g,
    (clause,known,separator,other)=>known===other?clause:known+'条件'+(separator||'，')+'但未必是'+other+'条件')
    .replace(/并非只有([^，。！？；]{1,13})这一条路/g,'未必只有$1这一条路');
}
