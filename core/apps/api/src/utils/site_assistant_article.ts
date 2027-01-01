// Additional subtopics are independent. Introductions, the concrete scene,
// the method and the conclusion always come from the four required chapters.
const details=[
  [2,'用可观察的动作区分原因和表象，给出一个最小检查。'],
  [1,'澄清一个容易误解的术语，并说明适用条件。'],
  [3,'给出能在下一次练习中复查的记录方法和判断依据。'],
  [2,'保持其他条件不动，解释怎样只改变一个变量进行对照。'],
  [1,'说明开始前要具备哪些基础，不满足时如何准备。'],
  [3,'讨论怎样把单项练习迁移到完整还原。'],
  [2,'解释怎样观察停顿，区分做决定和执行动作的时间。'],
  [3,'列出停止加速、退回基础动作的信号。'],
  [1,'解释训练环境与现场环境的差别，避免假定具体赛制。'],
  [2,'从错误发生前的最后一个正确判断反推，示范排错思路。'],
  [3,'解释如何请搭档提供具体反馈，以及怎样回应。'],
  [2,'拆解一个看似省时却容易带来失误的习惯，给出替代动作。'],
  [1,'比较新手和熟练者的注意力分配，避免给出固定成绩门槛。'],
  [2,'说明如何分辨真正掌握与因重复顺序产生的熟悉感。'],
  [3,'给出隔日复测的步骤和判读，说明怎样避免只看最好成绩。'],
  [1,'说明怎样给练习设定可核对的小目标，避免模糊承诺。'],
  [2,'从观察者角度说明如何回看一段练习，抓住关键瞬间。'],
  [3,'说明怎样在有限时间内安排轻量复习，不增加新的任务。'],
  [2,'比较两种纠错顺序，解释优先级和取舍。'],
  [3,'回答练习遇到平台期时如何调整难度。']
] as const;

export function articleLayout(size:number){
  const count=Math.min(details.length,Math.max(0,Math.ceil(size/360)-4));
  return {parts:details.slice(0,count),target:Math.ceil(size/(count+4))};
}

export function characters(text:string){
  return Array.from(text.replace(/\s/gu,'')).length;
}

function fingerprint(text:string){
  return text.toLowerCase().replace(/[\p{P}\s]/gu,'');
}

export function distinctParagraphs(parts:readonly string[]){
  const seen=new Set<string>();
  for(const part of parts){
    for(const line of part.split(/\n+/)){
      const key=fingerprint(line);
      if(key.length<28)continue;
      if(seen.has(key))return false;
      seen.add(key);
    }
  }
  return true;
}

type Detail={before:number;body:string};

// A subset sum on character counts is bounded by the answer limit. Enumerating
// every combination of optional examples grows exponentially for long answers.
export function assembleArticle(required:readonly string[],details:readonly Detail[],target:number){
  if(required.length!==4 || required.some(x=>!x.trim()) || !distinctParagraphs(required))return;
  const core=required.reduce((n,x)=>n+characters(x),0);
  const limit=Math.floor(target*1.15)-core;
  if(limit<0)return;
  const valid:Detail[]=[];
  const used=new Set(required.flatMap(text=>text.split(/\n+/).map(fingerprint)));
  for(const item of details){
    const keys=item.body.split(/\n+/).map(fingerprint).filter(k=>k.length>=28);
    if(!item.body.trim()||item.before<1||item.before>3||keys.some(k=>used.has(k))||new Set(keys).size!==keys.length)continue;
    valid.push(item);
    for(const key of keys)used.add(key);
  }
  const previous=new Int32Array(limit+1).fill(-1);
  previous[0]=-2;
  let best=0;
  for(const [i,entry] of valid.entries()){
    const size=characters(entry.body);
    for(let n=limit;n>=size;n--){
      if(previous[n]!==-1||previous[n-size]===-1)continue;
      previous[n]=i;
      if(Math.abs(core+n-target)<Math.abs(core+best-target))best=n;
    }
  }
  const selection=new Set<number>();
  while(best>0){
    const i=previous[best];
    selection.add(i);
    best-=characters(valid[i].body);
  }
  return required.flatMap((text,index)=>[
    ...valid.filter((entry,i)=>entry.before===index&&selection.has(i)).map(x=>x.body),text
  ]).join('\n\n');
}

// Only remove a salutation in generated continuation prose. Quoted dialogue,
// user text and the real opening never pass through this normalization.
export function continuationText(text:string){
  return text.replace(/^(?:尊敬的|亲爱的)?(?:各位|亲爱的)(?:家长朋友|家长|同学|队员|朋友|老师|志愿者|教练|社员|选手|伙伴|魔友|同学和老师)们?[，,：:！!]\s*/u,'')
    .replace(/^大家好[，,。！!]\s*/u,'')
    .trimStart();
}
