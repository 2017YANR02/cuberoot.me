import {articleLayout,assembleArticle,characters,continuationText,distinctParagraphs} from './site_assistant_article.js';
import {factualBasis,factualIssues} from './site_assistant_factual_basis.js';
import {SITE_ASSISTANT_ANSWER_MAX_LENGTH,type AssistantAnswer,type AssistantMessage} from '@cuberoot/shared/site-assistant';
import {curriculumAnswer,curriculumRequest} from './site_assistant_curriculum.js';

type Write=(system:string,context:unknown,signal:AbortSignal,task:'selection'|'reasoning'|'prose',maxTokens?:number)=>Promise<string|undefined>;
type Part=readonly [string,string];
const chapters:readonly Part[]=[
  ['如何判断问题','解释目标、适用条件和一个能观察到的常见误区。给出自测方法。'],
  ['如何动手练','围绕同一目标给出逐步可执行的练习，含一个完整例子和出错时的纠正动作。'],
  ['如何验证进步','说明如何在完整还原中复测，记录哪些指标，以及如何根据两种不同结果调整。']
];
const illustration=[
  '补充读者常见的困惑，以及为什么值得投入时间。承接开头，不作问候。',
  '延续唯一的假设场景，具体描述同一问题出现前后的观察和变化。',
  '补充练习的操作细节、容易忽略的错误及调整方法。不要引入新故事。',
  '在原有结尾之前加入追踪成效的具体做法，不要另写结语。'
];
const article:readonly Part[]=[
  ['开头','点明主题和对读者的实际意义，以一个值得思考的问题引出下文。只在演讲稿开篇称呼听众。'],
  ['具体场景','用一个假设的社团练习场景呈现问题，从可见细节讲到原因，不假托个人经历。'],
  ['行动方法','给出解决问题的具体动作、常见错误及纠正方法，不再引入第二个故事。'],
  ['结尾','从读者下次练习怎样检查成效切入，回扣主题，以一项行动收尾。']
];

// The short local writer is also used by general tasks and revisions. Keep its
// ordinary allowance unchanged, but leave room for the requested prose.
export function proseAllowance(question:string,deep:boolean){
  const base=deep?2048:650;
  const size=Number(/(?:^|[^0-9])(\d{3,5})\s*(?:个?字(?!符串)|words?\b)/i.exec(question)?.[1]);
  if(size)return Math.max(base,Math.min(16384,Math.ceil(size*1.6)+(deep?2048:384)));
  return /详细|完整|系统教|长文|讲义|演讲稿|经验分享|教程|深入分析|in.depth|detailed guide/i.test(question)?(deep?4096:2048):base;
}

// Only split self-contained educational pieces with an agreed outline.
// Narratives, exact formats, citations and proofs keep a single author.
const lesson=/^(?:请|帮我|给我)*(?:写|做|提供|整理)?(?:一份|一篇|一个)?(?:关于)?([一-龥A-Za-z0-9]{2,20}?)(?:训练|练习)?的?(?:详细|完整|系统)(?:教学|教程|训练指南|练习指南|指南)[。！!]?$/i;
// A timed handout has one clock. Writers never set or subdivide it.
const handout=/^(?:请)?(?:面向|给|为)([一-龥]{1,16}(?:者|队|教练|新人|家长|学生|学员|同学|新生|选手)|家长|校队)[,，]?(?:请|帮我)?(?:写|做|整理|提供)(?:一篇|一份|一个)?(?:关于)?([一-龥A-Za-z0-9]{2,20})的(?:讲义|教案|教程)[,，](?:举例|给出例子)(?:并|并且)(?:设计|安排)(?:一个|一项)?([1-9]\d?)分钟的?(?:小)?练习[。！!]?$/i;
function timedChapters(minutes:number):readonly Part[]{
  const warm=Math.max(1,Math.floor(minutes/4));
  const check=Math.max(1,Math.floor(minutes/5));
  return [
    ['目标和示例','从读者现有水平解释目标和前提。用一个从起点到结果的具体例子示范判断过程，解释容易误会的地方。'],
    [`准备和观察（${warm} 分钟）`,'交代所需材料、起始状态、该看什么以及开始动手之前的自检方法。'],
    [`分步练习（${minutes-warm-check} 分钟）`,'把练习拆成几个能照做的连续动作，说明如何重复，出现典型错误时如何退一步纠正。'],
    [`独立复测（${check} 分钟）`,'给出独立复测的动作和可记录的通过标准，分别说明通过和未通过时下一次怎样练。']
  ];
}
function formatHandout(topic:string,minutes:number,outline:readonly Part[],sections:readonly string[]){
  const heading=minutes?`## ${topic}讲义和 ${minutes} 分钟练习\n\n`:'';
  return heading+outline.map(([title],i)=>'### '+title+'\n\n'+sections[i]).join('\n\n');
}
const essay=/^(?:请|帮我)?以([一-龥A-Za-z0-9]{2,20})为主题[,，](?:给|面向)([一-龥A-Za-z0-9]{2,16})写一篇约(\d{3,5})字的(演讲稿|经验分享|长文|比赛前动员稿)(?:[,，]包含开头、一个具体场景和结尾)?[。！!]?$/i;
// Keep approximate length explicit. Exact counts and any trailing instructions
// go to the general writer so the outline cannot silently drop constraints.
function articleRequest(text:string){
  const direct=essay.exec(text);
  if(direct)return direct;
  const match=/^(?:请)?(?:帮我)?(?:(?:给|为|面向)([一-龥A-Za-z0-9]{2,16}))?写一篇(?:约|大约)(\d{3,5})字的?(?:关于|介绍)?([一-龥A-Za-z0-9]{2,20}?)的?(演讲稿|经验分享|长文|比赛前动员稿)[。!]?$/i.exec(text);
  if(match)return [text,match[3],match[1]??'魔方爱好者',match[2],match[4]] as const;
}
const topicPattern=/^(?:三阶|魔方)?(?:F2L|PLL|OLL|ZBLL|CFOP|十字|顶层|盲拧|单手|四阶|二阶|比赛|慢拧|减少换手|配色|手法|复盘|计时器)(?:面先法|降阶|记忆|预判|复测|转动|观察|识别|训练|转体|心态|前热身)?$/i;
function teachingFacts(topic:string){
  const facts=/十字/.test(topic)?[]:factualBasis([topic])??[];
  if(topic.includes('二阶面先法'))facts.push('二阶 Ortega 面先法先完成一个同色面，侧色可以不齐。再用 OLL 定向对面，最后 PBL 同时处理上下两层角块排列。没有棱块和固定中心块。');
  if(/顶层|PLL|OLL/i.test(topic))facts.push('三阶 CFOP 在前两层完成后处理顶层。OLL 解决朝向，PLL 解决排列，最后检查顶层调整。练习从对应阶段开始。');
  if(/F2L/i.test(topic))facts.push('三阶 F2L 处理四组角棱对。预判下一对时要考虑当前插入动作对其他块的影响。');
  if(/ZBLL/i.test(topic))facts.push('前两层已还原、顶棱已定向时，ZBLL 一次完成顶层。');
  if(/单手/.test(topic))facts.push('单手还原中只能用同一只手操作魔方，另一只手不能扶、接或转动魔方。选择舒适姿势，疼痛就停止。');
  if(/十字/.test(topic))facts.push('三阶十字的四枚棱块不仅底色一致，各自的侧色还要与相应的侧面中心匹配。换手只改变握法，不能让棱块归位。');
  if(/四阶降阶/.test(topic))facts.push('四阶常规降阶先拼中心，再配对棱，按三阶处理，并留意特殊情况。');
  return facts;
}
// Share a reversible, reproducible setup instead of inventing unrelated
// sticker positions or conflicting hand choices across parts.
// Only the coaching note is free prose. The setup, orientation and checks are
// one unit, exercised against the same cube engine as verify_cube_moves.
const crossExercise=[
  '十字预判要在动手前想好棱块的路线。先用一枚棱练习，把“我觉得会回去”变成能说清的预测。三阶十字完成时，四枚底棱的底色都朝下，各自的侧色也要对准侧面中心。只看底面会漏掉位置错误。\n\n拿一只还原好的三阶，白底朝下，绿色中心朝前。把前面转半圈，记作 F2。此时白绿棱从下前来到上前，白朝上，绿仍朝前。再做一次 F2，它回到下前，白朝下，绿仍朝前。前面转动时，这枚棱上的绿色贴纸始终留在前面，另外三枚底棱不动。',
  '从还原状态做一次 F2 作为准备。保持整颗魔方朝向不变，先指认白绿棱，再找它应该回去的位置。对照白色和绿色两个中心，分别说出两张贴纸的目标朝向。最后看一遍其余三枚底棱，记住哪几枚不需要动。',
  '先把手停住，说出下一步、白绿棱的落点和两张贴纸的朝向。说完再做 F2，先对照预测，再核对十字的四个侧色。每一轮都从还原状态重新做一次 F2 来准备。\n\n如果能做对却说不出落点，下一轮先用手指指出目标再转。如果预测正确但实际没有到位，检查是否只转了四分之一圈，或中途转动了整个魔方。先恢复起始状态，再单独练出错的那一步。',
  '盖住例子，独立完成三轮。每轮在转动前写下预测，转动后分别记录“预测正确”和“四个侧色对齐”。两项都通过才算这一轮成功。\n\n三轮都成功后，下次从还原状态改用右面转半圈作准备，自己找出受影响的底棱，再预判如何归位。若有失误，保留原例，标出第一次判断错的位置，重新做一轮并比较前后记录。'
] as const;
function practiceExample(topic:string){
  if(/单手/.test(topic))return "只用同一只手，全程另一只手不接触魔方。在还原好的三阶上做右层顺时针四分之一圈 R，再做反向的 R' 回到起点。以从右面正对该面观看为准。";
}
function sound(topic:string,content:string,minLength=60){
  if(/十字/.test(topic) && /(?:需要|通过|只需|必须)换手(?:调整|使|让|将|来)/.test(content))return false;
  if(topic.includes('二阶面先法') && /先.{0,10}六个面|(?:找到|还原|移动|转动|交换|观察)(?:两个|一个|四个)?(?:棱块|中心块)/.test(content))return false;
  return content.length>=minLength && /[。？！][”」]?$/.test(content) &&
    !/https?:|\[\[|^#|[·•‧]|作为AI|上一节|下一节|无法回答|^\s*[{<]/mu.test(content) && !factualIssues([topic],content).length;
}
// Every required chapter stays complete. Select only whole, independently
// readable illustrations to meet an approximate length without cutting text.
export function fitArticle(parts:readonly string[],length:number){
  const candidates=parts.map(part=>part.split(/\s*<例>\s*/));
  if(candidates.length!==article.length||candidates.some(p=>p.length>2||!p[0]))return;
  let best:string|undefined;
  let distance=Infinity;
  for(let mask=0;mask<1<<candidates.length;mask++){
    const prose=candidates.map(([core,extra],i)=>!extra || !(mask&(1<<i))?core:
        i===candidates.length-1?extra+'\n\n'+core:core+'\n\n'+extra).join('\n\n');
    const delta=Math.abs(prose.replace(/\s/g,'').length-length);
    if(delta<distance && prose.length<=SITE_ASSISTANT_ANSWER_MAX_LENGTH){
      best=prose;
      distance=delta;
    }
  }
  return best;
}
// Limit fan-out across overlapping turns in a worker. Ordinary generation
// remains available under load, including when a request leaves the queue late.
let running=0;
let activeParts=0;
const maxParts=32;
export async function longFormAnswer(question:string,history:AssistantMessage[],signal:AbortSignal,
  remaining:()=>number,write:Write,deep=false,scope:'curriculum'|'all'='all'):Promise<AssistantAnswer|undefined>{
  signal.throwIfAborted();
  if(!history.length&&!/ZBLL|COLL|PLL|OLL|讲义|教案|教程|教学|指南|演讲稿|分享|长文|动员稿/i.test(question))return;
  const plan=curriculumRequest(question,history);
  if(plan)return curriculumAnswer(plan,(system,input)=>write(system,input,signal,'selection'),signal);
  // A curriculum requires just one coaching decision. Other prose may fan out
  // to multiple authors and needs separate provider validation.
  if(scope==='curriculum')return;
  if(history.length || remaining()<2600 || running>=2 || question.length>160)return;
  const text=question.normalize('NFKC').replace(/\s/g,'');
  const draft=articleRequest(text);
  const timed=handout.exec(text);
  const minutes=Number(timed?.[3]);
  if(timed && (minutes<5||minutes>90))return;
  const topic=draft?.[1]??timed?.[2]??lesson.exec(text)?.[1];
  if(!topic||!topicPattern.test(topic))return;
  const length=Number(draft?.[3]??0);
  if(draft&&(length<500||length>10000||!/^(?:[一-龥]{0,10})(?:者|队|社|教练|新人|搭档|家长|学生|团|学员|选手|同学)$/.test(draft[2])))return;
  const outline=draft?article:timed?timedChapters(minutes):chapters;
  const layout=articleLayout(length);
  const expanded=draft && layout.parts.length>0;
  const cross=timed&&/十字/.test(topic);
  const slots=cross?1:outline.length+layout.parts.length+Number(deep);
  if(activeParts+slots>maxParts)return;
  const facts=teachingFacts(topic);
  const cancel=new AbortController();
  const child=AbortSignal.any([signal,cancel.signal]);
  running++;
  activeParts+=slots;
  try{
    const shared={主题:topic,已核实要点:facts,读者:draft?.[2]??timed?.[1],体裁:timed?'讲义':draft?.[4],
      ...(timed?{练习总分钟:minutes,统一示例:practiceExample(topic),约束:'分段时长由标题统一给出，正文不得另定时长。全程围绕同一个入门动作，不要求读者具备未说明的基础。'}:{}),
      ...(draft?{统一设定:'同一场社团练习，学员独立尝试后与搭档核对。以读者为听众，不假设其成绩、性别或姓名。只有场景段叙事。'}:{})};
    if(cross){
      const note=await write('只解决这一个复测问题。用两句通俗中文给读者具体办法并解释原因。一次判断，直接写建议。',
        {读者:timed[1],复测问题:'十字练习中如何用事先写下的预测区分独立判断与事后记忆？'},child,deep?'reasoning':'prose',384);
      signal.throwIfAborted();
      const feedback=note?.trim();
      const include=feedback && sound(topic,feedback,36) && /判|预测|结果|答案|回忆/.test(feedback) &&
        !/分钟|小时|朝|换手|转动|[A-Za-z<>]|贴纸|颜色|[红橙黄绿蓝白]/.test(feedback);
      // Keep a complete drill if a redundant note conflicts with the setup.
      // A deep turn must preserve a valid native reasoning result.
      if(!include&&deep)return;
      return {answer:formatHandout(topic,minutes,outline,crossExercise.map((text,i)=>
        i===3&&include?text+'\n\n'+feedback:text)),sources:[]};
    }
    const extra=expanded?layout.parts:[];
    const segments:readonly Part[]=[...outline,...extra.map(([,task],i)=>['专项分析'+(i+1),task] as const)];
    // One native reasoning pass owns the central inference across chapters.
    // Other writers supply expository text and cannot replace its conclusion.
    const reasoning=deep?write(
      '你负责整篇的核心论证。核对题意、适用前提和最易混淆的一点，给出一个关键判断、依据、可执行的纠错动作。输出可直接嵌入行动方法的中文正文，约120字。禁止标题、称呼、链接和虚构数据。一次推理完成。',
      {...shared,任务:question,结构:outline,写作位置:'行动方法前'},child,'reasoning'):undefined;
    const jobs=segments.map(async ([title,task],index)=>{
      const voice=index===0?'只有本段可以简短问候。':
        '这是已开场的稿件中间段。第一句直接写具体动作或判断，禁止称呼听众、介绍话题或重述定义。不要出现各位、大家好、今天想、这一节等开场语。不重复社团练习设定。';
      const style=draft?voice:timed?'只写当前任务，切合读者水平，不另行分配时间。若有统一示例，首节先示范，其他节直接沿用其动作，不复述原理，不另造情形。':'';
      if(expanded){
        const main=index<outline.length;
        const size=Math.ceil(layout.target*(main?0.84:1.22));
        const context={...shared,本节:title,任务:task,目标字数:size,自然段数:Math.max(2,Math.round(size/145))};
        const raw=await write(voice+'协作撰写中文稿件。只写指定部分，严格控制自身字数，段落衔接自然。全篇只由开头称呼读者、由结尾收束。不要标题、段号、章节提示、链接或虚构数据。独立分析必须紧扣魔方主题，不能另起故事。采用术语换手，句末用中文标点。',
          context,child,'prose',1280);
        const text=index?continuationText(raw?.trim()??''):raw?.trim();
        if(text&&sound(topic,text)&&!/<\/?例>/.test(text)&&distinctParagraphs([text]))return text;
        return;
      }
      const context={...shared,目录:outline.map(c=>c[0]),本节:title,任务:task,
        ...(draft?{本节正文字数:Math.ceil((length-(deep?120:0))*0.21),可选例子字数:Math.ceil(length*0.08)}:timed?{}:{体裁:'魔方训练教程'})};
      const lengthGuide=draft?'写足本节正文字数，正文和例子均以句号、问号或感叹号结束，正文必须独立完整。另用 <例> 作分隔，补写一段可独立插入的具体细节，长度遵守可选例子字数。去掉细节也要通顺。结尾的细节会放在结语之前。':timed?'本节约一百八十字，解释清楚操作细节，结尾用中文句号。':'本节约三百字，练习步骤要具体。';
      const raw=await write(style+lengthGuide+'为同一篇中文稿件撰写指定章节。其余章节由他人撰写。仅写本节完整正文，用具体、自然的段落，不输出标题、链接、章节号或未验证的数据。不要臆测读者的成绩。仅在涉及改变握法时使用术语换手。专业知识用于核对，避免照抄无关内容。不得声称有个人经历。只讲本节，不重复其他章节。不要重复开场或提前收尾。',
        context,child,'prose',timed?640:1536);
      const content=draft&&index?continuationText(raw?.trim()??''):raw?.trim();
      // Interpret the private delimiter before checking for injected markup.
      // A delimiter on its own line is valid and must never reach the UI.
      const [body,example,...rest]=(content??'').replace(/<\/例>\s*$/,'').split(/\s*<例>\s*/);
      if(!content || rest.length || !sound(topic,body,draft&&length<650?40:60) || /<\/?例>/.test(body))return;
      if(!draft)return example===undefined?body:undefined;
      return example && sound(topic,example,12) && !/<\/?例>/.test(example)?body+'<例>'+example:body;
    });
    // Attach rejection handlers to speculative requests immediately. Only the
    // four required chapters and explicit reasoning can veto a complete draft.
    const pending=new Map(jobs.slice(outline.length).map((job,i)=>[i,job.then(
      body=>({i,body}),()=>({i,body:undefined})
    )]));
    const [sections,analysis]=await Promise.all([Promise.all(jobs.slice(0,outline.length)),reasoning]);
    signal.throwIfAborted();
    if(deep){
      const central=analysis?.trim();
      const action=draft||timed?2:1;
      if(!central||!sound(topic,central)||/<\/?例>/.test(central)||!sections[action])return;
      sections[action]=central+'\n\n'+sections[action];
    }
    if(expanded){
      const required=sections.filter((s):s is string=>!!s);
      if(required.length!==outline.length)return;
      const details=extra.map(([before])=>({before,body:''}));
      let available=required.reduce((n,text)=>n+characters(text),0);
      while(pending.size){
        const {i,body}=await Promise.race(pending.values());
        signal.throwIfAborted();
        pending.delete(i);
        if(!body)continue;
        details[i].body=body;
        available+=characters(body);
        if(available<length || !pending.size)continue;
        const full=assembleArticle(required,details,length);
        if(full && Math.abs(characters(full)-length)<=length*0.02 && full.length<=SITE_ASSISTANT_ANSWER_MAX_LENGTH)
          return {answer:full,sources:[]};
      }
      const answer=assembleArticle(required,details,length);
      if(!answer)return;
      if(Math.abs(characters(answer)-length)<=length*0.15 && answer.length<=SITE_ASSISTANT_ANSWER_MAX_LENGTH)
        return {answer,sources:[]};
      // Hold on to accepted sections if even all the examples fall short.
      sections.splice(0,sections.length,...required.map((body,i)=>[
        ...details.filter(d=>d.before===i && d.body && answer.includes(d.body)).map(d=>d.body),body
      ].join('\n\n')));
    }
    const valid=sections.filter((s):s is string=>!!s);
    if(valid.length!==outline.length||!distinctParagraphs(valid)||new Set(valid.map(s=>s.split('<例>')[0].trim())).size!==outline.length)return;
    // Correct a short article in one bounded wave, keeping the existing
    // opening, scene, instructions and ending. Do not restart the whole draft
    // for a missing example, or cut required content to satisfy a target.
    if(length){
      const fitted=fitArticle(valid,length);
      if(!fitted)return;
      const gap=length-fitted.replace(/\s/g,'').length;
      if(Math.abs(gap)<=length*0.15)return {answer:fitted,sources:[]};
      if(gap<0)return;
      for(let i=0;i<sections.length;i++){
        const [body,example]=valid[i].split(/\s*<例>\s*/);
        if(example)sections[i]=(i===sections.length-1?[example,body]:[body,example]).join('\n\n');
      }
      const missing=length-sections.join('').replace(/\s/g,'').length;
      const count=Math.min(outline.length,Math.max(1,Math.ceil(missing/500)));
      const size=Math.ceil(missing/count);
      const indices=[2,1,3,0].slice(0,count);
      const additions=await Promise.all(indices.map(i=>write(
        '只补写指定内容。保持上下文语气，不复述原段，不写标题，按目标字数分段写足。每段约150字。只输出新增正文。',
        {主题:topic,已核实要点:facts,读者:draft?.[2],体裁:draft?.[4],相邻正文:sections[i],
          任务:illustration[i],目标字数:size,段数:Math.ceil(size/150)},child,'prose')));
      signal.throwIfAborted();
      const expanded=sections.map(s=>s??'');
      for(const [j,i] of indices.entries()){
        const addition=additions[j]?.trim();
        if(!addition||addition.includes('<例>')||!sound(topic,addition)||sections.includes(addition))continue;
        expanded[i]=sections[i]+'<例>'+addition;
      }
      const repaired=fitArticle(expanded,length);
      if(repaired&&distinctParagraphs([repaired])&&Math.abs(characters(repaired)-length)<=length*0.15)return {answer:repaired,sources:[]};
      return;
    }
    if(timed && valid.some(body=>/分钟|小时|\d+\s*min\b/i.test(body)))return;
    const answer=formatHandout(topic,timed?minutes:0,outline,valid);
    if(answer.length<=SITE_ASSISTANT_ANSWER_MAX_LENGTH)return {answer,sources:[]};
  }catch(error){
    signal.throwIfAborted();
    if(!cancel.signal.aborted)throw error;
  }finally{
    cancel.abort();
    activeParts-=slots;
    running--;
  }
}
